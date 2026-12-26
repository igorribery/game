// Entrada do novo Ashoria: decide qual tela aparece e mantém o jogo em dia.
import { clearSession, gameAction, getToken, readGame, setToken } from "../api/client.js";
import { createBattle, type Battle, type BattleScene } from "./battle.js";
import { setupChoice } from "./choose.js";
import { byId, paint } from "./dom.js";
import { setupLogin } from "./login.js";
import { createScene } from "./scene.js";
import { createStore, type Status } from "./store.js";

const store = createStore(
  { read: readGame, act: gameAction },
  { setTimeout: (fn, ms) => window.setTimeout(fn, ms), clearTimeout: (id) => window.clearTimeout(id as number) }
);

let scene: BattleScene | null = null;
let battle: Battle | null = null;
let lastFrame = 0;

function playBattle(time: number): void {
  if (!store.view) {
    battle = null; // saiu da conta: a próxima luta começa do zero
    return;
  }
  battle!.tick((time - lastFrame) / 1000);
  lastFrame = time;
  requestAnimationFrame(playBattle);
}

/** Começa a encenar quando a tela do jogo já está visível, para medir a largura certa. */
function updateBattle(): void {
  if (!store.view) return;
  if (!battle) {
    scene ??= createScene(byId<HTMLCanvasElement>("scene"), matchMedia("(prefers-reduced-motion: reduce)").matches);
    battle = createBattle(scene, Math.random);
    requestAnimationFrame(playBattle);
  }
  battle.setView(store.view, store.report);
}

function screenOf(status: Status): string {
  if (status === "signedOut") return "login";
  if (store.view) return "game";
  return status === "ready" ? "choose" : "loading";
}

function render(): void {
  const screen = screenOf(store.status);
  for (const id of ["login", "choose", "game", "loading"]) byId(id).hidden = id !== screen;
  byId("offline").hidden = store.status !== "offline";
  byId("signout").hidden = screen === "login";
  if (screen === "login") setToken(null);
  if (store.view) paint(byId("bar"), `<span>Andar <b>${store.view.hunt.floor}</b></span><span><b>${Math.floor(store.view.gold)}</b> ouro</span>`);
  updateBattle();
}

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
