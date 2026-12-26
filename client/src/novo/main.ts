// Entrada do novo Ashoria: decide qual tela aparece e mantém o jogo em dia.
import { clearSession, gameAction, getToken, readGame, setToken } from "../api/client.js";
import { bagTab } from "./bag.js";
import { createBattle, type Battle } from "./battle.js";
import { setupChest } from "./chest.js";
import { setupChoice } from "./choose.js";
import { byId, onAction, paint } from "./dom.js";
import { clearFeed, renderFeed } from "./feed.js";
import { forgeTab, setForgeOpener } from "./forge.js";
import { whole } from "./format.js";
import { heroesTab } from "./heroes.js";
import { handleHunt, renderHunts, typeFloor } from "./hunts.js";
import { setupLogin } from "./login.js";
import { createScene } from "./scene.js";
import { createStore, type Status } from "./store.js";
import { essenceIcon, goldIcon, say, type Tab } from "./ui.js";

const TABS: { name: string; tab: Tab }[] = [
  { name: "Heróis", tab: heroesTab },
  { name: "Mochila", tab: bagTab },
  { name: "Forja", tab: forgeTab },
];

const store = createStore(
  { read: readGame, act: gameAction },
  { setTimeout: (fn, ms) => window.setTimeout(fn, ms), clearTimeout: (id) => window.clearTimeout(id as number) }
);

let openTab = 0;
let battle: Battle | null = null;
let playing = false;
let lastFrame = 0;

function playBattle(time: number): void {
  if (!store.view) {
    playing = false;
    return;
  }
  battle!.tick((time - lastFrame) / 1000);
  lastFrame = time;
  requestAnimationFrame(playBattle);
}

/** Começa a encenar quando a tela do jogo já está visível, para medir a largura certa. */
function updateBattle(): void {
  battle ??= createBattle(createScene(byId<HTMLCanvasElement>("scene"), matchMedia("(prefers-reduced-motion: reduce)").matches), Math.random);
  if (!playing) {
    playing = true;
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

function renderTabs(): void {
  paint(byId("tabs"), TABS.map(({ name }, i) => `<button role="tab" id="tab-${i}" aria-controls="panel" aria-selected="${i === openTab}" tabindex="${i === openTab ? 0 : -1}" data-key="tab-${i}" data-do="tab" data-tab="${i}">${name}</button>`).join(""));
  byId("panel").setAttribute("aria-labelledby", `tab-${openTab}`);
}

function renderPanels(): void {
  renderTabs();
  renderHunts(byId("zones"), byId("floors"), store);
  TABS[openTab].tab.render(byId("panel"), store);
}

function showTab(index: number): void {
  openTab = index;
  say("");
  renderPanels();
  byId("panel").scrollTop = 0;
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
    return clearFeed();
  }
  renderBar();
  renderPanels();
  renderFeed(byId("feed"), store.report);
  updateBattle();
}

async function handlePanel(action: string, data: DOMStringMap): Promise<void> {
  await TABS[openTab].tab.handle(action, data, store);
  if (store.view) renderPanels();
}

async function handleSide(action: string, data: DOMStringMap): Promise<void> {
  await handleHunt(action, data, store);
  if (store.view) renderPanels();
}

const updateChest = setupChest(store);
setForgeOpener(() => showTab(TABS.findIndex(({ tab }) => tab === forgeTab)));
onAction(byId("panel"), (action, data) => void handlePanel(action, data));
onAction(byId("zones"), (action, data) => void handleSide(action, data));
onAction(byId("floors"), (action, data) => void handleSide(action, data));
onAction(byId("tabs"), (_action, { tab }) => showTab(Number(tab)));
byId("tabs").addEventListener("keydown", (event) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  showTab((openTab + step + TABS.length) % TABS.length);
  byId(`tab-${openTab}`).focus();
});
byId("panel").addEventListener("input", (event) => {
  const field = event.target as HTMLInputElement;
  TABS[openTab].tab.input?.(field.dataset.key ?? "", field.value, store);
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
