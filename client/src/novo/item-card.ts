// A janelinha que abre com o mouse em cima de um item: peça, material, elixir, arma de treino ou habilidade.
import type { BossId, Difficulty } from "../../../shared/bosses.js";
import type { ChoiceId } from "../../../shared/abilities.js";
import { isInDungeon } from "../../../shared/state.js";
import { abilityCard } from "./abilities.js";
import { bossChestCard } from "./boss-chest.js";
import { CLASSES, PIECES, SKILLS, TIERS, type ClassId, type Kind, type Tier, type WandId } from "../../../shared/catalog.js";
import { ownedOf } from "../../../shared/items.js";
import { piecePrice } from "../../../shared/prices.js";
import type { GameView } from "../../../shared/view.js";
import { trainedBy, WAND_SIZES, wandName } from "../../../shared/wands.js";
import { heroIn } from "./classes.js";
import { whole } from "./format.js";
import { equipButton } from "./gear.js";
import { wandIcon } from "./icons.js";
import { pieceStats } from "./piece-info.js";
import { itemIcon, plusText } from "./slots.js";
import { tierName, tags } from "./ui.js";
import { supplySheet } from "./supply-sheet.js";

/** Os elementos que abrem uma janelinha. */
export const CARD_TARGETS = "[data-item],[data-material],[data-elixir],[data-potion],[data-wand],[data-chest],[data-kit]";

const head = (icon: string, name: string, about: string): string =>
  `<div class="piece-head">${icon}<div><b>${name}</b><br><small>${about}</small></div></div>`;

/** A peça guardada é comparada com a que o herói da classe usa no mesmo espaço. `equips`: com o botão de vestir ali mesmo. */
function pieceCard(view: GameView, kind: Kind, tier: Tier, plus = 0, equips = false): string {
  const { cls, name, level, slot } = PIECES[kind];
  const hero = heroIn(view, cls);
  const worn = hero?.gear[slot];
  const inUse = worn?.kind === kind && worn.tier === tier && (worn.plus ?? 0) === plus;
  const owned = ownedOf(view, { kind, tier, plus });
  return `${head(`<span class="slot" style="--c:${TIERS[tier].color}">${itemIcon(kind, tier)}</span>`, name + plusText(plus), `${tierName(tier)} · nível ${level} · ${CLASSES[cls].name}`)}
    ${pieceStats({ kind, tier, plus }, inUse ? undefined : hero)}
    ${tags(inUse ? `Em uso: ${CLASSES[cls].name}` : "", `Guardadas: ${whole(owned)}`, `Vale ${whole(piecePrice(kind, tier))} de ouro`, !inUse && hero ? `Comparado com o ${CLASSES[cls].name}` : "")}
    ${equips && owned && !inUse ? equipButton(view, { kind, tier, plus }, true) : ""}`;
}

function wandCard(view: GameView, id: WandId, size: number): string {
  const trains = trainedBy(id).map((skill) => SKILLS[skill].name).join(" e ");
  return `${head(wandIcon(id, size), wandName(id, size), `${whole(WAND_SIZES[size].charges)} cargas`)}
    ${tags(`Treina ${trains}`, `Você tem ${whole(view.wands[id][size])}`, "Usada em Treino")}`;
}

/** O conteúdo da janelinha para os atributos `data-*` do elemento. Nulo se ele não é um item. `equips`: a peça guardada pode ser vestida dali. */
export function cardFor(view: GameView, data: DOMStringMap, equips = false): string | null {
  const { item, material, elixir, potion, wand, goes, chest, kit } = data;
  if (kit) {
    const [cls, id] = kit.split(":") as [ClassId, ChoiceId];
    return abilityCard(heroIn(view, cls)!, id, isInDungeon(view, cls));
  }
  if (chest) {
    const [boss, difficulty] = chest.split(":");
    return bossChestCard(view, boss as BossId, difficulty as Difficulty);
  }
  if (item) {
    const [kind, tier, plus] = item.split(":").map(Number);
    return pieceCard(view, kind as Kind, tier as Tier, plus, equips);
  }
  // Material, elixir e poção usam a mesma ficha do painel, sem as listas.
  if (material || elixir || potion) return supplySheet(view, data, true) + (goes ? tags(`Clique: ${goes}`) : "");
  if (wand) {
    const [id, size] = wand.split(":");
    return wandCard(view, id as WandId, Number(size));
  }
  return null;
}
