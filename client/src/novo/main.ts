// Entrada do novo Ashoria: decide qual tela aparece e mantém o jogo em dia.
import type { ClassId, Tier } from "../../../shared/catalog.js";
import type { ClosedChest } from "../../../shared/chests.js";
import { clearSession, gameAction, getToken, readGame, readMarket, readMarketBook, readMarketMine, readRanking, setToken } from "../api/client.js";
import { pickAbility, resetPick } from "./abilities.js";
import { resetGrade } from "./alchemy.js";
import { openBagWith, openBagWithChest, openBagWithWands, resetBag, showHero } from "./bag.js";
import { setupChest } from "./chest.js";
import { announceChests, setupLoot } from "./boss-loot.js";
import { setupCrown } from "./crown.js";
import { byId, focusFirst, onAction, showInside } from "./dom.js";
import { isSaving, toggleSaving } from "./energy.js";
import { showChief } from "./bosses.js";
import { MONSTERS } from "../../../shared/dungeons.js";
import type { GameView } from "../../../shared/view.js";
import { createFightView } from "./fight-view.js";
import { createHallScene } from "./hall-scene.js";
import { resetForge } from "./forge.js";
import { resetGate } from "./gate.js";
import { renderGroup } from "./hud.js";
import { isPastBoss, leftChief, ONE_COLUMN, renderHunting, showVitals, toggleWide } from "./hunting.js";
import { followFloorOrders, orderHunt } from "./hunts.js";
import { isFolded, renderLive, toggleFold } from "./live.js";
import { setupLogin } from "./login.js";
import { labelOf, renderMenu, renderProfile } from "./menu.js";
import { receiveMail, resetMarket, setMarketReader } from "./market.js";
import { setNavigator, type Screen } from "./nav.js";
import { PLACES } from "./places.js";
import { showHuntTab } from "./hunt-bag.js";
import { useSupply } from "./supply-use.js";
import { followDrag, showOrderWait } from "./hunt-heroes.js";
import { orderWait } from "../../../shared/state.js";
import { resetRanking, setRankingReader } from "./ranking.js";
import { ASLEEP_MS } from "./rest.js";
import { pathOf, screenAt } from "./routes.js";
import { resetShop } from "./shop.js";
import { createStore, type Status } from "./store.js";
import { setupTips } from "./tips.js";
import { equipPiece } from "./gear.js";
import { followGearDrag } from "./gear-drag.js";
import { enterScreen, popIn } from "./transitions.js";
import { forgetNews, openDialog, say, sayNews, send, TITLE, type After } from "./ui.js";
import { createVillage, roomOf } from "./village.js";
import { createVillageScreen, phasesOf, type VillageScreen } from "./village-screen.js";
import { busyAt, resetCount, tickWork } from "./workshop.js";

const store = createStore(
  { read: readGame, act: gameAction },
  { setTimeout: (fn, ms) => window.setTimeout(fn, ms), clearTimeout: (id) => window.clearTimeout(id as number) }
);

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Abaixo disto as caixas ficam em uma coluna e a página rola. */
const oneColumn = matchMedia(ONE_COLUMN);
/** Intervalo entre duas perguntas ao servidor quando a cena já saiu do boss e ele ainda não. */
const BOSS_SYNC_MS = 1500;
/** Intervalo entre duas escritas da vida no painel da Caçada. */
const VITALS_MS = 250;
/** F5 e link direto abrem a tela do endereço; o endereço principal, o login e o reino novo, a vila. */
let screen: Screen = screenAt(location.pathname);
history.replaceState(null, "", pathOf(screen));
let shownPage = "";
let village: VillageScreen | null = null;
/** A visão desenhada por último, para notar o que mudou na nova. */
let lastView: GameView | null = null;

/** A luta só é desenhada quando alguém pode vê-la: na Caçada ou no quadro da vila. */
function showsBattle(): boolean {
  if (!store.view?.ruler || store.view.activity !== "dungeon" || isSaving()) return false;
  return screen === "battle" || (screen === "village" && !isFolded());
}
const fight = createFightView(calm, showsBattle, () => store.now());
const hall = createHallScene(byId("hall"), calm);

function pageOf(status: Status): string {
  if (status === "signedOut") return "login";
  if (store.view) return store.view.ruler ? "game" : "crown";
  if (status !== "ready") return "loading";
  return "crown";
}

// ---------- telas ----------
function renderVillage(): void {
  const view = store.view!;
  village ??= createVillageScreen(createVillage(busyAt(view), phasesOf(view)), calm, (place) => openScreen(roomOf(place)));
  village.show(view, isSaving());
  renderGroup(byId("group"), view);
  renderLive(view);
  fight.show("live-view", view, store.report);
}

function renderBattle(): void {
  const view = store.view!;
  renderHunting(store, !showsBattle(), fight.shown());
  fight.show("battle-view", view, store.report);
  showVitals(view, fight.shown());
  tickOrder();
}

function tickOrder(): void {
  const { view } = store;
  if (view?.ruler && screen !== "village") showOrderWait(byId(screen === "battle" ? "dock" : "panel"), orderWait(view, store.now()));
}

/** Troca dois heróis de lugar. */
async function swapPlaces(from: ClassId, to: ClassId): Promise<void> {
  const { team } = store.view!;
  const order = team.map((cls) => (cls === from ? to : cls === to ? from : cls));
  if (await send(store, "/order", { order })) say("Ordem trocada. A próxima troca libera em 60 s.", "good");
}

/** Mostra uma tela por vez: a vila, a luta ou um prédio. */
function renderGame(): void {
  const panel = byId("panel");
  byId("village").hidden = screen !== "village";
  byId("battle").hidden = screen !== "battle";
  panel.hidden = screen === "village" || screen === "battle";
  document.title = `${labelOf(screen)} · Ashoria`;
  renderMenu(byId("menu"), screen, store.view!.bossChests.length + store.view!.wandChests.reduce((sum, count) => sum + count, 0));
  announceChests(store.report);
  renderProfile(store.view!);
  if (screen !== "village") village?.hide();
  if (screen === "village") renderVillage();
  else if (screen === "battle") renderBattle();
  else {
    const { tab } = PLACES[screen];
    panel.className = `screen ${tab.layout}`;
    tab.render(panel, store);
    tickOrder();
  }
  tickWork(store);
}

/** A entrada da tela que acabou de abrir. */
function animateScreen(): void {
  enterScreen(document.querySelectorAll("#game > :not([hidden]) .box, #game > :not([hidden]) .stage, #dock > *"));
  popIn(byId("menu").querySelector("[aria-current] .art"), 0.6);
}

/** Traz para a vista o que está escolhido em cada lista que rola. */
function showChosen(): void {
  const menu = byId("menu");
  const current = menu.querySelector<HTMLElement>("[aria-current]");
  if (current) showInside(menu, current);
  for (const list of byId("panel").querySelectorAll<HTMLElement>("[data-scroll],[data-part]")) {
    const chosen = list.scrollHeight > list.clientHeight ? list.querySelector<HTMLElement>('[aria-pressed="true"]') : null;
    if (chosen) showInside(list, chosen);
  }
}

/** O mapa recebe as setas do teclado. No modo energia ele some, e o foco vai para o título. */
function focusTitle(): void {
  const title = screen === "village" ? byId(isSaving() ? "village-title" : "village-map") : screen === "battle" ? byId("battle-title") : byId("panel").querySelector<HTMLElement>(TITLE);
  title?.focus({ preventScroll: true });
}

/** Troca de tela pedida no jogo: o endereço acompanha e entra no histórico do navegador. */
function openScreen(next: Screen): void {
  if (pathOf(next) !== location.pathname) history.pushState(null, "", pathOf(next));
  showScreen(next);
}

/** Voltar e avançar do navegador: o endereço já mudou, falta a tela. */
function followAddress(): void {
  const next = screenAt(location.pathname);
  if (next === screen) return;
  if (!store.view?.ruler) {
    screen = next;
    return;
  }
  for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close();
  showScreen(next);
}

function showScreen(next: Screen): void {
  screen = next;
  say("");
  resetGate();
  resetPick();
  resetGrade();
  resetCount();
  renderGame();
  dispatchEvent(new Event("resize")); // o desenho pode ter ficado escondido enquanto a tela mudava
  focusTitle();
  scrollTo({ top: 0 });
  showChosen();
  animateScreen();
}

/** Quem sai da conta ou ainda não tem reino recomeça pela vila. */
function goHome(): void {
  screen = "village";
  history.replaceState(null, "", pathOf(screen));
}

function forgetAccount(): void {
  fight.reset();
  village?.hide();
  village = null;
  resetBag();
  resetForge();
  resetShop();
  resetRanking();
  resetMarket();
  forgetNews();
  for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) dialog.close();
}

/** Entrar, criar o reino, jogar: cada página nova recebe o foco no título. */
function followPage(page: string): void {
  if (page === shownPage) return;
  const first = shownPage === "" || shownPage === "loading";
  shownPage = page;
  if (page === "game") {
    showChosen();
    animateScreen();
  }
  if (first || page === "loading" || document.querySelector("dialog[open]")) return;
  if (page === "game") focusTitle();
  else byId(`${page}-title`).focus({ preventScroll: true });
}

/** Acabou a luta com um chefe e o time não estava caçando: a tela da luta dá lugar à dos Chefes. */
function backToChiefs(before: GameView): void {
  const { boss, difficulty } = before.hunt.summon!;
  showChief(boss, difficulty);
  openScreen("bosses");
  if (store.report?.losses) say(`O time perdeu para ${MONSTERS[boss]}. A invocação não foi gasta.`, "bad");
}

/** O aviso do mercado, em qualquer tela. Com um quadro aberto ele espera fechar: atrás do quadro ninguém leria. */
function tellNews(text: string): void {
  const tell = (): void => {
    if (store.view) sayNews(text);
  };
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (dialog) dialog.addEventListener("close", tell, { once: true });
  else tell();
}

function render(): void {
  const news = receiveMail(store.mail); // antes do desenho: o mercado aberto já pede as linhas novas
  const page = pageOf(store.status);
  const before = lastView;
  lastView = store.view;
  for (const id of ["login", "crown", "game", "loading"]) byId(id).hidden = id !== page;
  document.body.dataset.page = page;
  hall.show(page === "login");
  if (page !== "game") document.title = "Ashoria";
  document.body.toggleAttribute("data-saving", isSaving());
  byId("offline").hidden = store.status !== "offline";
  byId("signout").hidden = page !== "crown";
  for (const id of ["menu", "purse", "profile"]) byId(id).hidden = page !== "game";
  byId("energy").setAttribute("aria-pressed", String(isSaving()));
  byId("energy").textContent = isSaving() ? "Ligado" : "Desligado";
  if (page === "login") setToken(null);
  if (page !== "crown") updateChest();
  // Enquanto carrega não há o que esquecer: a tela do endereço espera o jogo chegar.
  if (page === "login" || page === "crown") goHome();
  if (!store.view) forgetAccount();
  else if (page === "game" && screen === "battle" && leftChief(before, store.view)) backToChiefs(before!);
  else if (page === "game") renderGame();
  followPage(page);
  if (news) tellNews(news);
}

// ---------- ações ----------
/** Com o teclado o foco segue para a próxima ação. Em uma coluna, a página vai até a ficha. */
function follow(after: After | void, keyboard: boolean): void {
  if (!after) return;
  const panel = byId("panel");
  if (after.reveal && oneColumn.matches) panel.querySelector(after.reveal)?.scrollIntoView({ behavior: calm || isSaving() ? "auto" : "smooth" });
  if (keyboard && after.focus) focusFirst(panel, after.focus);
}

async function handlePanel(action: string, data: DOMStringMap, keyboard: boolean): Promise<void> {
  if (screen === "village" || screen === "battle") return;
  const from = screen;
  const after = await PLACES[screen].tab.handle(action, data, store);
  if (!store.view || screen !== from) return;
  renderGame();
  follow(after, keyboard);
}

/** Botões da barra, da vila e da Caçada. */
async function handleGame(action: string, data: DOMStringMap): Promise<void> {
  if (action === "open") {
    if (data.cls) showHero(data.cls as ClassId);
    return openScreen(data.screen as Screen);
  }
  if (useSupply(store.view!, action, data)) return;
  if (action === "change") return openScreen("gate");
  if (action === "watch") return openScreen("battle");
  if (action === "pick") {
    openBagWith(Number(data.kind), Number(data.tier) as Tier, Number(data.plus ?? 0));
    return openScreen("depot");
  }
  if (action === "pick-chest") {
    openBagWithChest({ from: data.from as ClosedChest["from"], level: Number(data.level) });
    return openScreen("inventory");
  }
  if (action === "pick-wand-chest") {
    openBagWithWands(Number(data.size));
    return openScreen("inventory");
  }
  if (action === "fold") toggleFold();
  else if (action === "widen") toggleWide();
  else if (action === "hunt-tab") showHuntTab(data.tab!);
  else if (action === "kit") await pickAbility(store, data);
  else if (action === "tally") await send(store, "/tally", {});
  else if (action === "auto-potions") await send(store, "/auto", { cls: data.cls, on: data.on === "true" });
  else if (action === "auto-elixir") await send(store, "/elixir", { on: data.on === "true" });
  else if (action === "move") {
    const { team } = store.view!;
    await swapPlaces(data.cls as ClassId, team[team.indexOf(data.cls as ClassId) + Number(data.step)]);
  }
  else await orderHunt(action, data, store);
  if (store.view) renderGame();
  if (action === "widen") dispatchEvent(new Event("resize")); // a área da luta mudou de tamanho
}

/** Digitar ou escolher em um campo muda a tela na hora. */
function readField(event: Event): void {
  const { dataset, value } = event.target as HTMLInputElement | HTMLSelectElement;
  if (screen !== "village" && screen !== "battle" && PLACES[screen].tab.input?.(dataset.key ?? "", value, store)) renderGame();
}

/** Enter em um campo aperta o botão dele. Esc, sem diálogo aberto, volta à vila. */
function readKey(event: KeyboardEvent): void {
  if (!store.view?.ruler || document.querySelector("dialog[open]")) return;
  if (event.key === "Escape" && screen !== "village") return openScreen("village");
  const { confirm } = (event.target as HTMLElement).dataset;
  if (event.key !== "Enter" || !confirm) return;
  const button = byId("game").querySelector<HTMLButtonElement>(`[data-key="${confirm}"]`);
  button?.focus(); // sai do campo antes de enviar, para ele poder ser redesenhado
  button?.click();
}

function signIn(): void {
  void store.sync();
}

function signOut(): void {
  clearSession();
  store.signOut();
}

const updateChest = setupChest(store);
setupLoot(store);
setNavigator(openScreen);
setRankingReader(readRanking);
setMarketReader({ index: readMarket, book: readMarketBook, mine: readMarketMine });
onAction(byId("panel"), (action, data, keyboard) => void handlePanel(action, data, keyboard));
for (const id of ["menu", "group", "live", "battle"]) onAction(byId(id), (action, data) => void handleGame(action, data));
byId("game").addEventListener("input", readField);
addEventListener("keydown", readKey);
addEventListener("popstate", followAddress);
store.subscribe(render);
oneColumn.addEventListener("change", () => { if (store.view?.ruler) renderGame(); });
followFloorOrders((view) => fight.jump(view));
followGearDrag(byId("panel"), (action, data) => void handlePanel(action, data, false));
followDrag(byId("dock"), (from, to) => void swapPlaces(from, to).then(() => { if (store.view) renderGame(); }));
setInterval(() => { if (!document.hidden) tickOrder(); }, 1000);
setInterval(() => { if (!document.hidden) tickWork(store); }, 1000);
setInterval(() => { if (screen === "battle" && !document.hidden && store.view?.ruler) showVitals(store.view, fight.shown()); }, VITALS_MS);
// A luta com o boss acabou na cena: o que ela rendeu aparece logo, sem esperar a próxima sincronização.
setInterval(() => { if (!document.hidden && store.view && (isPastBoss(store.view, fight.shown()) || fight.shown()?.foreseen || fight.shown()?.over)) void store.sync(); }, BOSS_SYNC_MS);
setupTips(() => store.view, (data) => void equipPiece(store, data).then(() => { if (store.view) renderGame(); }));
setupLogin(signIn);
setupCrown(store);
byId("energy").addEventListener("click", () => {
  toggleSaving();
  render();
});
byId("profile").addEventListener("click", () => openDialog(byId<HTMLDialogElement>("profile-card")));
byId("signout").addEventListener("click", signOut);
byId("profile-signout").addEventListener("click", signOut);
let leftAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) leftAt = performance.now();
  // Uma saída curta não pede nada: a cena nem parou, e redesenhar os painéis custaria um quadro.
  else if (performance.now() - leftAt > ASLEEP_MS && store.status !== "signedOut") void store.sync();
});

if (getToken()) signIn();
else store.signOut();
