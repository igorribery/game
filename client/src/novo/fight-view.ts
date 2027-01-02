// A luta desenhada: um canvas só, que fica na Caçada ou no quadro da vila, e o ciclo de quadros dele.
import type { Report } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { createBattle, type Battle, type Shown } from "./battle.js";
import { byId } from "./dom.js";
import { ASLEEP_MS, createRest } from "./rest.js";
import { createScene, type Scene } from "./scene.js";
import { closeIdleSheets } from "./sheet-store.js";

export interface FightView {
  /** Põe a luta na tela pedida. Começa a encenar com ela visível, para medir a largura certa. */
  show(home: "live-view" | "battle-view", view: GameView, report: Report | null): void;
  /** O que a cena mostra agora. Nulo quando ela está parada. */
  shown(): Shown | null;
  jump(view: GameView): void;
  /** Saiu da conta: esquece a luta. */
  reset(): void;
}

/** Fora da tela por mais que isto, a luta devolve a memória dos desenhos. */
const REST_MS = 30_000;

/** Segura a última imagem da luta por cima da cena, ou a dissolve na luta que já anda embaixo: a passagem é do CSS. */
function holdFrame(on: boolean): void {
  const hold = byId<HTMLCanvasElement>("scene-hold");
  if (on && !hold.classList.contains("held")) {
    const scene = byId<HTMLCanvasElement>("scene");
    hold.width = scene.width;
    hold.height = scene.height;
    hold.getContext("2d")!.drawImage(scene, 0, 0);
    hold.ontransitionend = () => { hold.width = hold.height = 0; }; // devolve a memória da imagem
  }
  hold.classList.toggle("held", on);
}

/** `visible`: alguém pode ver a luta agora. Fora disso ela para de ser desenhada, mas segue no servidor. `serverNow`: o relógio dele. */
export function createFightView(calm: boolean, visible: () => boolean, serverNow: () => number): FightView {
  let scene: Scene | null = null;
  let battle: Battle | null = null;
  let playing = false;
  let lastFrame = 0;
  let seen: GameView | null = null;
  /** Quando a visão mais nova chegou. */
  let seenAt = 0;
  let resting: ReturnType<typeof setTimeout> | undefined;
  let dozing: ReturnType<typeof setTimeout> | undefined;
  const rest = createRest(holdFrame);

  document.addEventListener("visibilitychange", () => {
    clearTimeout(dozing);
    if (document.hidden) dozing = setTimeout(() => { if (playing) rest.doze(); }, ASLEEP_MS);
  });

  /** Segundos desde que a luta em curso começou no servidor. */
  const elapsed = (view: GameView): number => Math.max(0, (serverNow() - view.clock) / 1000);

  /** Entra na luta no ponto em que ela está no servidor. */
  function wake(view: GameView, report: Report | null): void {
    battle!.reset();
    battle!.setView(view, report, elapsed(view));
    rest.warm(performance.now());
  }

  function play(time: number): void {
    if (!visible()) {
      playing = false;
      rest.clear();
      battle!.reset(); // na volta, a cena entra na luta no ponto em que ela está
      resting = setTimeout(closeIdleSheets, REST_MS);
      return;
    }
    const turn = rest.frame(time, lastFrame, document.hidden, seenAt);
    if (turn === "wake" && seen) wake(seen, null);
    else if (turn === "play") battle!.tick((time - lastFrame) / 1000);
    lastFrame = time;
    requestAnimationFrame(play);
  }

  /** Diz à cena até onde os quadros da página cobrem a luta. No celular eles ficam abaixo dela e não cobrem nada. */
  function measureFrames(): void {
    if (byId("battle").hidden) return scene?.setFrames(null);
    const { top, bottom } = byId("battle-view").getBoundingClientRect();
    const covers = [...byId("frames").children].map((frame) => frame.getBoundingClientRect()).filter((frame) => frame.top < bottom);
    scene?.setFrames(Math.max(0, ...covers.map((frame) => frame.bottom - top)));
  }
  addEventListener("resize", measureFrames);

  return {
    show(home, view, report) {
      const canvas = byId("scene-view");
      const moved = canvas.parentElement !== byId(home);
      if (moved) byId(home).append(canvas);
      if (!visible()) return;
      scene ??= createScene(byId<HTMLCanvasElement>("scene"), calm);
      battle ??= createBattle(scene, Math.random, { hitstop: !calm });
      if (moved) dispatchEvent(new Event("resize"));
      measureFrames();
      if (!playing) {
        playing = true;
        clearTimeout(resting);
        lastFrame = performance.now();
        requestAnimationFrame(play);
      }
      const fresh = view !== seen;
      if (fresh) seenAt = performance.now();
      seen = view;
      if (!rest.waiting) battle.setView(view, report, elapsed(view));
      else if (fresh) wake(view, report);
    },
    shown: () => (playing ? battle!.shown() : null),
    jump: (view) => battle?.jump(view),
    reset() {
      seen = null;
      rest.clear();
      battle?.reset();
    },
  };
}
