// Entrada do novo Ashoria: decide qual tela aparece e mantém o jogo em dia.
import { clearSession, gameAction, getToken, readGame, setToken } from "../api/client.js";
import { createBattle, type Battle } from "./battle.js";
import { setupChest } from "./chest.js";
import { setupChoice } from "./choose.js";
import { byId, onAction, paint } from "./dom.js";
import { clearFeed, renderFeed } from "./feed.js";
import { setForgeOpener } from "./forge.js";
import { whole } from "./format.js";
import { handleHunt, renderHunts, typeFloor } from "./hunts.js";
import { setupLogin } from "./login.js";
import { createScene } from "./scene.js";
import { GATE, huntStatus, PLACES } from "./places.js";
import { createStore, type Status } from "./store.js";
import { essenceIcon, goldIcon, say } from "./ui.js";
import { artOf, createVillage, PLACE_IDS, type PlaceId } from "./village.js";
import { createVillageScreen, type VillageScreen } from "./village-screen.js";

const store = createStore(
  { read: readGame, act: gameAction },
  { setTimeout: (fn, ms) => window.setTimeout(fn, ms), clearTimeout: (id) => window.clearTimeout(id as number) }
);

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Prédio aberto. Nulo: andando pela vila. */
let place: PlaceId | null = null;
let village: VillageScreen | null = null;
let battle: Battle | null = null;
let playing = false;
let lastFrame = 0;

function playBattle(time: number): void {
  if (!store.view || place !== GATE) {
    playing = false;
    return;
  }
  battle!.tick((time - lastFrame) / 1000);
  lastFrame = time;
  requestAnimationFrame(playBattle);
}

/** Começa a encenar quando a tela do jogo já está visível, para medir a largura certa. */
function updateBattle(): void {
  battle ??= createBattle(createScene(byId<HTMLCanvasElement>("scene"), calm), Math.random);
  if (!playing) {
    playing = true;
    lastFrame = performance.now();
    requestAnimationFrame(playBattle);
  }
  battle.setView(store.view!, store.report);
}

function screenOf(status: Status): string {
  if (status === "signedOut") return "login";
  if (store.view) return "game";
  return status === "ready" ? "choose" : "loading";
}

function renderBar(): void {
  const { gold, essence, record, kills } = store.view!;
  paint(byId("bar"), `<span>${goldIcon}<b>${whole(gold)}</b> ouro</span><span>${essenceIcon}<b>${whole(essence)}</b> essência</span>
    <span>Recorde: andar <b>${record}</b></span><span><b>${whole(kills)}</b> abates</span>`);
}

function renderVillage(): void {
  village ??= createVillageScreen(createVillage(), calm, openPlace);
  village.show(store.view!);
  paint(byId("hunt-status"), huntStatus(store.view!));
}

function renderPlace(): void {
  const { name, about, tab } = PLACES[place!];
  paint(byId("place-head"), `<img src="/assets/novo/vila/${artOf(place!)}.png" alt=""><div><h2 id="place-title" tabindex="-1">${name}</h2><p>${about}</p></div>
    <button class="btn go" data-key="leave" data-do="leave">Voltar à vila</button>`);
  tab?.render(byId("panel"), store);
  if (place !== GATE) return;
  renderHunts(byId("zones"), byId("floors"), store);
  renderFeed(byId("feed"), store.report);
  updateBattle();
}

/** Mostra a vila ou o prédio aberto, nunca os dois. */
function renderGame(): void {
  byId("village").hidden = place !== null;
  byId("place").hidden = place === null;
  byId("gate-room").hidden = place !== GATE;
  byId("panel").hidden = place === GATE;
  if (place === null) return renderVillage();
  village?.hide();
  renderPlace();
}

function openPlace(id: PlaceId): void {
  place = id;
  say("");
  renderGame();
  dispatchEvent(new Event("resize")); // a cena da luta pode ter ficado escondida enquanto a tela mudava
  byId("place-title").focus({ preventScroll: true });
  scrollTo({ top: 0 });
}

function backToVillage(): void {
  place = null;
  renderGame();
  byId("village-map").focus({ preventScroll: true });
}

function render(): void {
  const screen = screenOf(store.status);
  for (const id of ["login", "choose", "game", "loading"]) byId(id).hidden = id !== screen;
  byId("offline").hidden = store.status !== "offline";
  byId("signout").hidden = screen === "login";
  if (screen === "login") setToken(null);
  updateChest();
  if (!store.view) {
    battle?.reset();
    village?.hide();
    village = null;
    place = null;
    return clearFeed();
  }
  renderBar();
  renderGame();
}

async function handlePanel(action: string, data: DOMStringMap): Promise<void> {
  await PLACES[place!].tab!.handle(action, data, store);
  if (store.view) renderGame();
}

async function handleSide(action: string, data: DOMStringMap): Promise<void> {
  await handleHunt(action, data, store);
  if (store.view) renderGame();
}

const updateChest = setupChest(store);
setForgeOpener(() => openPlace("forge"));
onAction(byId("panel"), (action, data) => void handlePanel(action, data));
onAction(byId("zones"), (action, data) => void handleSide(action, data));
onAction(byId("floors"), (action, data) => void handleSide(action, data));
onAction(byId("place-head"), backToVillage);
paint(byId("places"), PLACE_IDS.map((id) => `<button data-key="place-${id}" data-do="open" data-place="${id}">${PLACES[id].name}</button>`).join(""));
onAction(byId("places"), (_action, data) => openPlace(data.place as PlaceId));
addEventListener("keydown", (event) => {
  if (event.key === "Escape" && place && store.view && !document.querySelector("dialog[open]")) backToVillage();
});
byId("panel").addEventListener("input", (event) => {
  const field = event.target as HTMLInputElement;
  PLACES[place!].tab?.input?.(field.dataset.key ?? "", field.value, store);
});
byId("floors").addEventListener("input", (event) => typeFloor((event.target as HTMLInputElement).value));
byId("floors").addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || (event.target as HTMLElement).id !== "floor-input") return;
  // Sai do campo antes de enviar, para ele poder ser redesenhado.
  byId("floors").querySelector<HTMLButtonElement>('[data-do="go"]')!.focus();
  void handleSide("go", {});
});
store.subscribe(render);
setupLogin(() => void store.sync());
setupChoice(store);
byId("signout").addEventListener("click", () => {
  clearSession();
  store.signOut();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && store.status !== "signedOut") void store.sync();
});

if (getToken()) void store.sync();
else store.signOut();
