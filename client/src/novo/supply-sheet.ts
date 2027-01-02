// A ficha de material, elixir, poção, chave e varinha: onde cai, onde serve e o que dá para criar.
// É o padrão de ficha do jogo (design/ux/interaction-patterns.md). A janelinha do mouse usa a versão curta.
import { CLASSES, ELEMENTS, PIECES, SKILLS, TIERS, type Tier, type WandId } from "../../../shared/catalog.js";
import { extractElement, MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { POTIONS, type PotionId } from "../../../shared/potions.js";
import { materialPrice } from "../../../shared/prices.js";
import { FLOORS, huntById, type HuntId } from "../../../shared/dungeons.js";
import { bestLevel, isInDungeon } from "../../../shared/state.js";
import { SECONDS_PER_CHARGE, trainedBy, trainerName, WAND_SIZES, wandName } from "../../../shared/wands.js";
import type { GameView } from "../../../shared/view.js";
import { canCraft, elixirRecipe, HORN_FROM_GRADE, LOT_DOSES, pieceRecipe, PIECE_RECIPES, type Recipe } from "../../../shared/work.js";
import { MAX_GRADE, spotRow, spotsOf } from "./elixir-info.js";
import { OPEN_WAND } from "./bag-stock.js";
import { duration, whole } from "./format.js";
import { flask, keyIcon, wandIcon } from "./icons.js";
import { AIR_LOSS, amountOf, POTION_TIME, potionIcon, takersOf } from "./potion-info.js";
import { itemIcon } from "./slots.js";
import { materialIcon, tierName } from "./ui.js";
import { costTile, goldTile, huntsWith } from "./workshop.js";

/** Masmorras e linhas demais não cabem no painel sem rolar. */
const SPOTS = 3;
const ROWS = 4;

const head = (icon: string, name: string, ...about: string[]): string =>
  `<div class="piece-head">${icon}<div><b>${name}</b><br>${about.map((text) => `<span class="tag">${text}</span>`).join(" ")}</div></div>`;
/** O que a Loja paga por um. */
const worth = (id: MaterialId): string => `Vale ${whole(materialPrice(id))} de ouro`;
const section = (title: string, body: string): string => `<div class="supply-part"><h3>${title}</h3>${body}</div>`;
const where = (spots: string): string => `<div class="where">${spots}</div>`;
const uses = (rows: readonly string[]): string => `<ul class="uses">${rows.join("")}</ul>`;
const use = (icon: string, name: string, about: string, value: string, short = false, card = ""): string =>
  `<li class="${short ? "short" : ""}" ${card}>${icon}<span><b>${name}</b><small>${about}</small></span><em>${value}</em></li>`;
const stat = (label: string, value: string, unit: string, bad = false): string =>
  `<div class="${bad ? "bad" : ""}"><small>${label}</small><b>${value}</b><small>${unit}</small></div>`;

// ---------- material ----------
/** As peças do time que levam o material, cada uma na raridade mais baixa que o pede. */
function pieceRows(view: GameView, id: MaterialId): string[] {
  const team = new Set(view.team);
  const best = bestLevel(view);
  const found = PIECES.flatMap(({ cls, level }, kind) => {
    if (!team.has(cls)) return [];
    const tier = PIECE_RECIPES.findIndex((_, one) => canCraft(kind, one as Tier) && pieceRecipe(kind, one as Tier).materials[id]) as Tier | -1;
    return tier < 0 ? [] : [{ kind, tier: tier as Tier, level, need: pieceRecipe(kind, tier as Tier).materials[id]! }];
  });
  // Primeiro o que já dá para usar; dentro disso, a raridade mais baixa e o nível mais alto.
  found.sort((a, b) => Number(a.level > best) - Number(b.level > best) || a.tier - b.tier || b.level - a.level);
  return found.slice(0, ROWS).map(({ kind, tier, level, need }) => use(`<span class="slot" style="--c:${TIERS[tier].color}">${itemIcon(kind, tier)}</span>`,
    PIECES[kind].name, `${tierName(tier)} · nível ${level} · ${CLASSES[PIECES[kind].cls].name}`, `${whole(view.materials[id])} / ${whole(need)}`,
    view.materials[id] < need, `data-item="${kind}:${tier}"`));
}

/** Os graus de elixir que este material paga: os dois mais altos que o rei já faz, ou o primeiro deles. */
function elixirRows(view: GameView, id: "slime" | "horn"): string[] {
  const grades = Array.from({ length: MAX_GRADE }, (_, i) => i + 1).filter((grade) => (grade < HORN_FROM_GRADE) === (id === "slime"));
  const { level } = view.work.skills.alchemy;
  const open = grades.filter((grade) => elixirRecipe(grade).level <= level);
  return (open.length ? open.slice(-2) : grades.slice(0, 1)).map((grade) => {
    const need = elixirRecipe(grade).materials[id]!;
    const lots = Math.floor(view.materials[id] / need);
    const locked = elixirRecipe(grade).level > level;
    return use(flask(null, "elixir", grade), `Elixir grau ${grade}`, `${need} por lote`,
      locked ? `<i>alquimia ${elixirRecipe(grade).level}</i>` : `${whole(lots)} ${lots === 1 ? "lote" : "lotes"}<i>${whole(lots * LOT_DOSES)} doses</i>`,
      locked || !lots, `data-elixir="${grade}"`);
  });
}

/** Uma linha por tamanho (ou por uso, no extrato): o que leva e o nível de alquimia. */
function potionRow(view: GameView, id: PotionId, about: string, name: string = POTIONS[id].name): string {
  const { level, materials } = POTIONS[id];
  const locked = view.work.skills.alchemy.level < level;
  const most = Math.min(...Object.entries(materials).map(([one, need]) => Math.floor(view.materials[one as MaterialId] / need)));
  return use(potionIcon(id), name, about, locked ? `<i>alquimia ${level}</i>` : `${whole(most)}<i>dá para criar</i>`, locked || !most);
}

function materialUses(view: GameView, id: MaterialId): string[] {
  const element = extractElement(id);
  if (element) return (["attack", "guard"] as const).map((one) => potionRow(view, `${one}_${element}_0`, "extrato + muco", `${one === "attack" ? "Poção de" : "Poção contra"} ${ELEMENTS[element].name}`));
  if (id === "slime") return [...elixirRows(view, id), potionRow(view, "guard_fogo_0", "1 muco + extrato", "Poções Menores"), potionRow(view, "guard_fogo_1", "1 muco + 2 extratos", "Poções Médias")];
  if (id === "horn") return [...elixirRows(view, id), potionRow(view, "guard_fogo_2", "1 pó + 3 extratos", "Poções Fortes")];
  if (id === "scale") {
    return TIERS.flatMap(({ fuseScales }, tier) => (fuseScales ? [use(materialIcon(id), `Fusão para ${TIERS[tier + 1].name}`, `peças de raridade ${TIERS[tier].name}`,
      `${whole(view.materials.scale)} / ${whole(fuseScales)}`, view.materials.scale < fuseScales)] : []));
  }
  return pieceRows(view, id);
}

/** O Coração não cai em masmorra e só faz uma coisa: a ficha diz o que a Poção de XP dá e o que ela pede. */
function heartSheet(view: GameView): string {
  const { level } = POTIONS.xp;
  return `${head(materialIcon("heart"), MATERIALS.heart.name, "Material de alquimia", worth("heart"))}
    ${section("Faz a Poção de XP", `<div class="supply-stats">${stat("Ganha", amountOf("xp"), "de XP")}${stat("Dura", POTION_TIME, "de caçada")}${stat("Por herói", "1", "por dia")}</div>`)}
    ${section("Para criar uma", ingredients(view, POTIONS.xp))}
    <div class="row"><span class="tag">Alquimia ${level}</span></div>
    ${section("Onde cai", `<div class="row"><span class="tag">Chefes</span></div>`)}`;
}

function materialSheet(view: GameView, id: MaterialId, brief: boolean): string {
  if (id === "heart") return heartSheet(view);
  const hunts = huntsWith(id);
  const open = hunts.filter((hunt) => hunt.level <= bestLevel(view));
  // As abertas mais fortes; sem nenhuma, a primeira que solta.
  const shown = open.length ? open.slice(-SPOTS) : hunts.slice(0, 1);
  const kind = id === "slime" || id === "horn" || extractElement(id) ? "Material de alquimia" : id === "scale" ? "Material de fusão" : "Material de forja";
  const rows = brief ? [] : materialUses(view, id);
  return `${head(materialIcon(id), MATERIALS[id].name, kind, worth(id))}
    ${section("Onde cai", where(spotRow(shown.map((hunt) => ({ id: hunt.id, name: hunt.name, note: `nível ${hunt.level}` })))))}
    ${rows.length ? section("O que você cria com ele", uses(rows)) : ""}`;
}

// ---------- elixir e poção ----------
function ingredients(view: GameView, { materials, gold }: Pick<Recipe, "materials" | "gold">): string {
  const tiles = (Object.entries(materials) as [MaterialId, number][]).map(([id, need]) =>
    costTile(materialIcon(id), MATERIALS[id].name, view.materials[id], need, `data-material="${id}"`)).join("");
  return `<ul class="cost">${tiles}${goldTile(view.gold, gold)}</ul>`;
}

function elixirSheet(view: GameView, grade: number, brief: boolean): string {
  return `${head(flask(null, "elixir", grade), `Elixir de Proteção ${grade}`, "Bebido sozinho na caçada")}
    <div class="supply-stats">${stat("Sem ele", `−${AIR_LOSS.split(" ")[0]}`, "de dano", true)}${stat("Cada dose", "1 andar", "o time todo")}</div>
    ${section("Onde serve", where(spotsOf(view, grade)))}
    ${brief ? "" : section(`Um lote faz ${LOT_DOSES} doses`, ingredients(view, elixirRecipe(grade)))}`;
}

function potionSheet(view: GameView, id: PotionId, brief: boolean): string {
  const potion = POTIONS[id];
  const { use: kind, element, name, closed } = potion;
  const effect = kind === "xp" ? "de XP" : kind === "attack" ? `de dano de ${ELEMENTS[element!].name}` : `recebido de ${ELEMENTS[element!].name}`;
  const takers = takersOf(view.heroes.filter(({ cls }) => view.team.includes(cls)), id);
  return `${head(potionIcon(id), name, "Vale para quem beber")}
    <div class="supply-stats">${stat(kind === "guard" ? "Dano" : "Ganha", amountOf(id), effect)}${stat("Dura", POTION_TIME, "de caçada")}</div>
    ${brief ? "" : section("Quem do time aproveita", `<p class="takers">${takers.length ? takers.map(({ cls }) => `<span class="tag">${CLASSES[cls].name}</span>`).join("") : "Ninguém do time"}</p>`)}
    ${brief || closed ? "" : section("Para criar mais uma", ingredients(view, potion))}`;
}

// ---------- chave e varinha ----------
function keySheet(view: GameView, id: HuntId): string {
  const hunt = huntById(id), slain = view.slain[id] ?? 0;
  const ready = (view.cleared[id] ?? 0) >= FLOORS;
  return `${head(keyIcon(hunt.wings[0][1]), `Chave do boss: ${hunt.name}`, "1 chave por luta", ready ? (slain ? `Boss vencido: ${whole(slain)}` : "Boss ainda não vencido") : `Vença o andar ${FLOORS}`)}
    ${section("Onde serve", where(spotRow([{ id, name: hunt.name, note: `nível ${hunt.level}` }])))}`;
}

/** `size`: o tamanho da fechada, ou `OPEN_WAND` na que já tem cargas gastas. */
function wandSheet(view: GameView, id: WandId, size: string): string {
  const open = size === OPEN_WAND;
  const charges = open ? view.heroes.reduce((sum, hero) => sum + (hero.charges[id] ?? 0), 0) : WAND_SIZES[Number(size)].charges;
  const users = view.heroes.filter(({ cls }) => CLASSES[cls].skills.includes(id));
  const using = users.filter(({ wand }) => wand === id);
  return `${head(wandIcon(id, open ? 0 : Number(size)), open ? trainerName(id) : wandName(id, Number(size)), "Varinha de treino", open ? "Já aberta" : "Fechada", ...using.map(({ cls }) => `Em uso: ${CLASSES[cls].name}`))}
    <div class="supply-stats">${stat("Cargas", whole(Math.ceil(charges)), open ? "que sobraram" : "cada uma")}${stat("Dura", duration(charges * SECONDS_PER_CHARGE), "de treino")}</div>
    ${section(`Treina ${trainedBy(id).map((skill) => SKILLS[skill].name).join(" e ")}`, `<p class="takers">${users.map(({ cls }) => `<span class="tag">${CLASSES[cls].name}${isInDungeon(view, cls) ? ": está na masmorra" : ""}</span>`).join("")}</p>`)}`;
}

/** A ficha do suprimento pelos atributos `data-*` do espaço. `brief`: sem as listas, para a janelinha do mouse. */
export function supplySheet(view: GameView, data: Readonly<Record<string, string | undefined>>, brief = false): string {
  if (data.material) return materialSheet(view, data.material as MaterialId, brief);
  if (data.elixir) return elixirSheet(view, Number(data.elixir), brief);
  if (data.keyOf) return keySheet(view, data.keyOf as HuntId);
  if (data.wand) {
    const [id, size] = data.wand.split(":");
    return wandSheet(view, id as WandId, size);
  }
  return potionSheet(view, data.potion as PotionId, brief);
}
