// Criaturas do andar na ficha das Masmorras: os cartões, os números, os elementos e o que o bicho escolhido solta.
import { bonusOf } from "../../../shared/buildings.js";
import { BOSS_WORTH, captainPieceChance, dropFalloff, extractChance, GOLDEN_GOLD, GOLDEN_PIECES, KEY_CHANCE, materialChance } from "../../../shared/advance.js";
import { matchup, mob } from "../../../shared/balance.js";
import { BOSS_SKILLS, secondsOf, SUMMONED, type BossKit } from "../../../shared/boss-skills.js";
import { ELEMENTS, ITEM_LEVELS, type Element } from "../../../shared/catalog.js";
import { LIGHT_ON_DARK } from "../../../shared/defenses.js";
import { bossEssence, FLOORS, floorWaves, foeOf, GOLDEN_RATE, goldenName, HUNT_TYPES, monsterIn, MONSTERS, powerOn, rankIn, wingAt, wingFoe, type HuntDef, type WingFoe } from "../../../shared/dungeons.js";
import { extractOf, MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { openFloor, payOf } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { ROLES, type Role } from "../../../shared/waves.js";
import { decimal, odds, percent, whole } from "./format.js";
import { art, elementVariant, figure, keyIcon, type IconId } from "./icons.js";
import { elementIcon, materialIcon } from "./ui.js";

/** Uma criatura da ficha: a função dela na onda, o dourado ou o boss. */
export type Kind = Role | "golden";

/** As criaturas que o andar mostra, na ordem dos cartões. */
export function kindsOn(hunt: HuntDef, floor: number): Kind[] {
  const waves = floorWaves(hunt, floor);
  const roles = (Object.keys(ROLES) as Role[]).filter((role) => role === "captain" || waves.some((wave) => wave.includes(role)));
  return [...roles, "golden"];
}

interface Creature {
  kind: Kind;
  role: Role;
  title: string;
  label: string;
  drawing: (move: "idle" | "still") => string;
}

function creatureOf(foe: WingFoe, kind: Kind): Creature {
  const golden = kind === "golden", role = golden ? "common" : kind;
  const monster = monsterIn(foe, role);
  return {
    kind, role,
    title: golden ? goldenName(monster) : MONSTERS[monster],
    label: golden ? "Dourado" : ROLES[role].name,
    drawing: (move) => figure(monster, null, move, golden ? "-dourado" : elementVariant(monster, foe.element)),
  };
}

function card(creature: Creature, chosen: Kind): string {
  const { kind, title, label, drawing } = creature, on = kind === chosen;
  const about = kind === "golden" ? `Paga ${GOLDEN_GOLD} vezes o ouro.` : ROLES[kind].about;
  return `<button class="creature ${kind}" data-key="mob-${kind}" data-do="creature" data-kind="${kind}" aria-pressed="${on}" title="${about}"><b>${title}</b>${drawing(on ? "idle" : "still")}<span class="role ${kind}">${label}</span></button>`;
}

/** O XP não tem desenho na folha de ícones: é uma estrela. */
const statIcon = (icon: IconId | "xp"): string => (icon === "xp" ? `<span class="star" aria-hidden="true">★</span>` : art(icon, true));
const stat = (icon: IconId | "xp", label: string, value: string): string => `<div><dt>${statIcon(icon)}${label}</dt><dd data-label="${label}">${value}</dd></div>`;

/** O que o bicho paga em ouro e essência não se repete aqui: já está no loot. */
function statBlock(hunt: HuntDef, floor: number, { kind, role }: Creature, view: GameView): string {
  const { hp, atk, xp } = mob(powerOn(hunt, floor), hunt.defense);
  const { hp: life, atk: power, worth } = ROLES[role];
  const blow = kind === "boss" ? wingFoe(hunt, wingAt(FLOORS)).boss!.atk : 1;
  const earned = stat("xp", "XP", decimal(xp * HUNT_TYPES[hunt.type].xp * (kind === "boss" ? BOSS_WORTH : worth) * payOf(view) * (1 + bonusOf(view, "gate"))));
  return `<dl class="mob-stats">${stat("life", "Vida", whole(hp * life))}${stat("attack", "Ataque", `${decimal(atk * power * blow)}/s`)}${stat("defense", "Defesa", `${Math.round(hunt.defense * 100)}%`)}${earned}</dl>`;
}

/** Quanto do golpe de cada elemento entra, com a palavra: a cor nunca é a única pista. */
function elementCell(element: Element, foe: WingFoe): string {
  const part = matchup(element, foe);
  const [mood, word] = part > 1 ? ["weak", "Fraco"] : part === 0 ? ["immune", "Imune"] : part < 1 ? ["resist", "Resiste"] : ["plain", "Normal"];
  return `<li class="${mood}" style="--v:${Math.round((part * 1e4) / LIGHT_ON_DARK)}%">${elementIcon(element)}<span>${ELEMENTS[element].name}</span><b>${percent(part)}</b><small>${word}</small><i></i></li>`;
}

export const elementBlock = (foe: WingFoe): string =>
  `<h3>Elementos</h3><ul class="elements">${(Object.keys(ELEMENTS) as Element[]).map((element) => elementCell(element, foe)).join("")}</ul>`;

/** As habilidades do boss, cada uma com o que muda de um para outro: os segundos ou quantos vêm. */
export const skillBlock = ({ skills, might }: BossKit): string =>
  `<h3>Habilidades</h3><ul class="boss-skills">${skills.map((id) => {
    const { name, about } = BOSS_SKILLS[id];
    const size = id === "summon" ? `${SUMMONED} monstros` : id === "push" ? "" : `${decimal(secondsOf(id, might))} s`;
    return `<li title="${about}"><b>${name}</b><span>${about}</span>${size ? `<em class="tag">${size}</em>` : ""}</li>`;
  }).join("")}</ul>`;

// ---------- loot ----------
const inside = (icon: string, name: string, chance: string): string => `${icon}<b>${name}</b><small>${chance}</small>`;
const drop = (tip: string, ...parts: [string, string, string]): string => `<li title="${tip}">${inside(...parts)}</li>`;

/** O baú é um botão: abre a lista das peças. */
const chest = (hunt: HuntDef, chance: string): string =>
  `<li><button data-key="loot-chest" data-do="chest" title="Peças prontas. Clique para ver quais caem e com que raridade.">${inside(art("chest"), `Peça de nível ${ITEM_LEVELS[rankIn(hunt)]}`, chance)}</button></li>`;

/** Chance de o bicho soltar peça pronta. O dourado sempre solta. */
export function pieceChance(hunt: HuntDef, kind: Kind, left: number, view: GameView): number {
  if (kind === "golden") return 1;
  return kind === "captain" ? captainPieceChance(hunt, bonusOf(view, "gate")) * left : GOLDEN_RATE * ROLES[kind].worth;
}

function lootBlock(hunt: HuntDef, floor: number, { kind, role }: Creature, view: GameView): string {
  if (kind === "boss") return `<h3>Loot possível</h3><ul class="mob-loot">${drop("Paga a cada vitória.", art("gold"), "Ouro", decimal(mob(powerOn(hunt, floor), hunt.defense).gold * HUNT_TYPES[hunt.type].gold * BOSS_WORTH * payOf(view)))}${drop("Paga a cada vitória.", art("essence"), "Essência", whole(bossEssence(hunt)))}${chest(hunt, odds(1))}</ul>`;
  const left = dropFalloff(hunt, floor, openFloor(view, hunt.id));
  const { worth } = ROLES[role], captain = role === "captain", golden = kind === "golden";
  const gold = mob(powerOn(hunt, floor), hunt.defense).gold * HUNT_TYPES[hunt.type].gold * worth * (golden ? GOLDEN_GOLD : 1) * payOf(view);
  // O chefe sorteia cada material várias vezes: a chance mostrada é a de cair ao menos um.
  const atLeastOne = (chance: number): number => (captain ? 1 - (1 - chance * left) ** worth : chance * worth * left);
  const bonus = bonusOf(view, "gate");
  const materials: [MaterialId, number][] = [...hunt.materials.map((id): [MaterialId, number] => [id, materialChance(hunt, bonus)]), [extractOf(foeOf(hunt, floor).element), extractChance(bonus)]];
  const items = [
    drop("Ouro de cada abate.", art("gold"), "Ouro", decimal(gold)),
    ...materials.map(([id, chance]) => `<li data-material="${id}"${captain ? ` data-goes="O chefe sorteia ${worth} vezes."` : ""}>${inside(materialIcon(id), MATERIALS[id].name, odds(atLeastOne(chance)))}</li>`),
    drop("Abre o boss desta masmorra. Uma por tentativa.", keyIcon(wingFoe(hunt, 0).element), "Chave do boss", odds(KEY_CHANCE * worth * left)),
    chest(hunt, odds(pieceChance(hunt, kind, left, view))),
  ];
  return `<h3>Loot possível</h3><ul class="mob-loot">${items.join("")}</ul>`;
}

/** Os cartões e a ficha do escolhido, com os elementos entre os números e o loot. */
export function creatureSheet(hunt: HuntDef, floor: number, view: GameView, chosen: Kind | "boss"): string {
  const boss = chosen === "boss";
  const foe = foeOf(hunt, boss ? FLOORS : floor);
  const kinds: Kind[] = boss ? ["boss"] : kindsOn(hunt, floor);
  const kind = kinds.includes(chosen as Kind) ? (chosen as Kind) : kinds[0];
  const creature = creatureOf(foe, kind);
  return `<div class="creatures" role="group" aria-label="Criaturas">${kinds.map((other) => card(creatureOf(foe, other), kind)).join("")}</div>
    <h3>${creature.title}</h3>${statBlock(hunt, floor, creature, view)}${boss ? skillBlock(foe.boss!) : ""}${elementBlock(foe)}${lootBlock(hunt, floor, creature, view)}`;
}
