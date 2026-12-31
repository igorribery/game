// A luta desenhada: um canvas só, que fica na Caçada ou no quadro da vila, e o ciclo de quadros dele.
import type { Report } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { createBattle, type Battle, type Shown } from "./battle.js";
import { byId } from "./dom.js";
import { createScene, type Scene } from "./scene.js";

export interface FightView {
  /** Põe a luta na tela pedida. Começa a encenar com ela visível, para medir a largura certa. */
  show(home: "live-view" | "battle-view", view: GameView, report: Report | null): void;
  /** O que a cena mostra agora. Nulo quando ela está parada. */
  shown(): Shown | null;
  jump(view: GameView): void;
  /** Saiu da conta: esquece a luta. */
  reset(): void;
}

/** Sem quadros por mais que isto, a aba do navegador dormiu. */
const ASLEEP_MS = 2000;

/** `visible`: alguém pode ver a luta agora. Fora disso ela para de ser desenhada, mas segue no servidor. `serverNow`: o relógio dele. */
export function createFightView(calm: boolean, visible: () => boolean, serverNow: () => number): FightView {
  let scene: Scene | null = null;
  let battle: Battle | null = null;
  let playing = false;
  let lastFrame = 0;
  let seen: GameView | null = null;

  /** Segundos desde que a luta em curso começou no servidor. */
  const elapsed = (view: GameView): number => Math.max(0, (serverNow() - view.clock) / 1000);

  function play(time: number): void {
    if (!visible()) {
      playing = false;
      battle!.reset(); // na volta, a cena entra na luta no ponto em que ela está
      return;
    }
    if (time - lastFrame > ASLEEP_MS && seen) {
      battle!.reset();
      battle!.setView(seen, null, elapsed(seen));
      lastFrame = time;
    }
    battle!.tick((time - lastFrame) / 1000);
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
        lastFrame = performance.now();
        requestAnimationFrame(play);
      }
      seen = view;
      battle.setView(view, report, elapsed(view));
    },
    shown: () => (playing ? battle!.shown() : null),
    jump: (view) => battle?.jump(view),
    reset() {
      seen = null;
      battle?.reset();
    },
  };
}
