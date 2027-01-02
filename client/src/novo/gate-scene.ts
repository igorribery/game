// Caçada com o time na vila: os heróis de um lado, os monstros da masmorra do outro e a entrada no meio.
import { FLOORS, huntById } from "../../../shared/dungeons.js";
import type { GameView } from "../../../shared/view.js";
import { teamOf } from "./live.js";
import { IDLE_FRAMES, menuFileOf, sheetOf, sizeOf } from "./sheets.js";
import { art } from "./icons.js";
import { button } from "./ui.js";

/** Os monstros grandes encolhem até os três caberem no lado deles. */
const FOES_ROOM = 250;
const FOES_SCALE = 0.8;
/** Folga de cada lado do corpo, em pontos do cenário: as armas não se atravessam. */
const GAP = 14;

/** Um boneco parado, na folha dos menus. As medidas saem em pontos do cenário; o CSS as multiplica pelo tamanho da tela. */
function figure(name: string, scale: number): string {
  const { width, height, foot, half } = sheetOf(name);
  const k = sizeOf(name) * scale;
  // As folhas têm muita borda vazia: os vizinhos avançam sobre ela até sobrar um passo entre os corpos.
  const side = Math.min(0, half + GAP - width / 2) * k;
  return `<i style="--w:${width * k};--h:${height * k};--side:${side};--foot:${foot * k};background-image:url(/assets/novo/${menuFileOf(name, false)});background-size:${IDLE_FRAMES * 100}% 100%"></i>`;
}

export function gateScene(view: GameView): string {
  const { id, floor } = view.hunt;
  const { name, pack } = huntById(id);
  const foes = [pack.small, pack.brute, pack.ranged];
  const room = foes.reduce((sum, foe) => sum + (sheetOf(foe).half + GAP) * 2 * sizeOf(foe), 0);
  const scale = Math.min(FOES_SCALE, FOES_ROOM / room);
  // Quem vai na frente fica do lado dos monstros.
  const team = teamOf(view).reverse().map((hero) => figure(hero.cls, 1)).join("");
  return `<div class="gate">
    <div class="gate-side" aria-hidden="true">${team}</div><div class="gate-side foes" aria-hidden="true">${foes.map((foe) => figure(foe, scale)).join("")}</div>
    <div class="gate-card"><h3>${name}</h3><p>Andar ${floor} de ${FLOORS}</p>
      ${button("Entrar", "return", "return", { kind: "main", wide: true })}
      <div class="row">${button(`${art("dungeon")}Escolher outra masmorra`, "change", "change")}${button("Treinar", "train", "train")}</div></div>
  </div>`;
}
