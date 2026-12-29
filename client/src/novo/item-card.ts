// A janelinha que abre com o mouse em cima de um item: peça, material, elixir ou arma de treino.
import { CLASSES, PIECES, SKILLS, TIERS, type Kind, type Tier, type WandId } from "../../../shared/catalog.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import type { GameView } from "../../../shared/view.js";
import { trainedBy, WAND_SIZES, wandName } from "../../../shared/wands.js";
import { FLOORS_PER_GRADE } from "../../../shared/work.js";
import { heroIn } from "./classes.js";
import { whole } from "./format.js";
import { art, wandIcon } from "./icons.js";
import { pieceStats } from "./piece-info.js";
import { itemIcon } from "./slots.js";
import { materialIcon, tierName } from "./ui.js";
import { sourcesOf } from "./workshop.js";

/** Os elementos que abrem uma janelinha. */
export const CARD_TARGETS = "[data-item],[data-material],[data-elixir],[data-wand]";

const head = (icon: string, name: string, about: string): string =>
  `<div class="piece-head">${icon}<div><b>${name}</b><br><small>${about}</small></div></div>`;
const note = (text?: string): string => (text ? `<p class="mut">${text}</p>` : "");

/** A peça guardada é comparada com a que o herói da classe usa no mesmo espaço. */
function pieceCard(view: GameView, kind: Kind, tier: Tier): string {
  const { cls, name, level, slot } = PIECES[kind];
  const hero = heroIn(view, cls);
  const worn = hero?.gear[slot];
  const inUse = worn?.kind === kind && worn.tier === tier;
  const owned = view.bag[kind][tier];
  const about = inUse ? `Em uso: ${CLASSES[cls].name}. Guardadas: ${whole(owned)}.`
    : `Guardadas: ${whole(owned)}.${hero ? ` Comparado com o que o ${CLASSES[cls].name} usa.` : ""}`;
  return `${head(`<span class="slot" style="--c:${TIERS[tier].color}">${itemIcon(kind, tier)}</span>`, name, `${tierName(tier)} · nível ${level} · ${CLASSES[cls].name}`)}
    ${pieceStats(kind, tier, inUse ? undefined : hero)}${note(about)}`;
}

function materialCard(view: GameView, id: MaterialId, extra?: string): string {
  const { name, use } = MATERIALS[id];
  return `${head(materialIcon(id), name, use)}<p>Você tem <b>${whole(view.materials[id])}</b></p>${note(sourcesOf(view, id))}${note(extra)}`;
}

function elixirCard(view: GameView, grade: number, extra?: string): string {
  return `${head(art("alchemy"), `Elixir de Proteção, grau ${grade}`, `Protege até o andar ${grade * FLOORS_PER_GRADE}`)}
    <p>Você tem <b>${whole(view.elixirs[grade] ?? 0)}</b> doses</p>
    ${note("Nas masmorras de XP, sem elixir o time causa metade do dano. Cada dose vale um andar e é bebida sozinha.")}${note(extra)}`;
}

function wandCard(view: GameView, id: WandId, size: number): string {
  const trains = trainedBy(id).map((skill) => SKILLS[skill].name).join(" e ");
  return `${head(wandIcon(id, size), wandName(id, size), `${whole(WAND_SIZES[size].charges)} cargas`)}
    <p>Treina ${trains}. Você tem <b>${whole(view.wands[id][size])}</b></p>${note("Use na tela Treino.")}`;
}

/** O conteúdo da janelinha para os atributos `data-*` do elemento. Nulo se ele não é um item. */
export function cardFor(view: GameView, data: DOMStringMap): string | null {
  const { item, material, elixir, wand, goes } = data;
  if (item) {
    const [kind, tier] = item.split(":").map(Number);
    return pieceCard(view, kind as Kind, tier as Tier);
  }
  if (material) return materialCard(view, material as MaterialId, goes);
  if (elixir) return elixirCard(view, Number(elixir), goes);
  if (wand) {
    const [id, size] = wand.split(":");
    return wandCard(view, id as WandId, Number(size));
  }
  return null;
}
