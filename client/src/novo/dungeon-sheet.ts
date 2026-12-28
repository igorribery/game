// Ficha de uma masmorra: o que ela paga, as alas, os monstros e as ondas do andar, e a entrada.
import { GOLDEN_GOLD, BOSS_PIECE_CHANCE, GOLDEN_PIECES } from "../../../shared/advance.js";
import { forceOf, mob, MOB_GROWTH, WING_FLOORS } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS, ITEM_LEVELS } from "../../../shared/catalog.js";
import { MATERIALS } from "../../../shared/materials.js";
import { clearFloor } from "../../../shared/combat.js";
import { floorWaves, foeOf, GOLDEN_RATE, HUNT_TYPES, monsterIn, nameOf, rankIn, wingAt, wingFoe, type HuntDef, type WingFoe } from "../../../shared/dungeons.js";
import { bestLevel, elixirFor, fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { ROLES, type Role, type Wave } from "../../../shared/waves.js";
import { FLOORS_PER_GRADE } from "../../../shared/work.js";
import { typeChip } from "./dungeon-cards.js";
import { areaNote, guardOf, isImmune, times, uselessNames } from "./foes.js";
import { decimal, whole } from "./format.js";
import { floorField, hasHeavyAir, isOpen, isThere, reachIn, typedFloor } from "./hunts.js";
import { elementVariant, figure } from "./icons.js";
import { elementTag, materialIcon, portrait, toggle } from "./ui.js";

/** O que a ficha mostra do andar. */
export type FloorTab = "monsters" | "waves";

/** Andar da ficha: o digitado, o de agora ou, na masmorra fechada, o de quem costuma chegar nela. */
export const floorShown = (hunt: HuntDef, view: GameView): number =>
  isOpen(hunt, view) ? Math.max(1, Math.min(view.record, Math.floor(typedFloor() ?? view.hunt.floor))) : hunt.usualFloor;

export function dungeonBanner(hunt: HuntDef, foe: WingFoe): string {
  const { about, xp, gold } = HUNT_TYPES[hunt.type];
  return `<div class="t"><h2>${hunt.name}</h2><div class="pay">${typeChip(hunt.type)}<span>Nível <b>${hunt.level}</b></span><span>XP <b>${times(xp)}</b></span><span>Ouro <b>${times(gold)}</b></span>${hunt.materials.map((id) => `<span>${materialIcon(id)} ${MATERIALS[id].name}</span>`).join("")}</div>
    <small>${about}</small></div>${figure(foe.monster, null, "idle", elementVariant(foe.element))}`;
}

// ---------- alas ----------
function guardCell(foe: WingFoe, view: GameView): string {
  const { guardian, inTeam, owned, taken } = guardOf(foe.element, view);
  const where = inTeam ? "No time" : owned ? "Fora do time" : "Não recrutado";
  return `<span class="guard">${portrait(guardian)}<span>${CLASSES[guardian].name}<small class="${inTeam ? "up" : "down"}">${where}: recebe ${taken}</small></span></span>`;
}

function wingRow(hunt: HuntDef, wing: number, current: number, view: GameView): string {
  const foe = wingFoe(hunt, wing);
  const first = wing * WING_FLOORS + 1, next = first + 3 * WING_FLOORS;
  const area = areaNote(foe), useless = uselessNames(foe, view);
  return `<tr class="${wing === current ? "now" : ""}"><td class="m">${figure(foe.monster, null, wing === current ? "idle" : "still", elementVariant(foe.element))}</td>
    <td class="who"><b>${foe.name}</b><small class="mut">Andares ${first} a ${first + WING_FLOORS - 1}, ${next} a ${next + WING_FLOORS - 1}…</small>${area ? `<small>${area}</small>` : ""}${useless ? `<small class="down">Não causa dano aqui: ${useless}</small>` : ""}</td>
    <td data-label="Fraco a">${elementTag(foe.weak!)}</td><td data-label="${isImmune(foe) ? "Imune a" : "Resiste a"}">${elementTag(foe.resist!)}${isImmune(foe) ? "" : '<small class="mut wide-only">só resiste</small>'}</td><td data-label="Quem protege">${guardCell(foe, view)}</td></tr>`;
}

export const wingTable = (hunt: HuntDef, floor: number, view: GameView): string =>
  `<table class="wings"><tr><th colspan="2">Alas: mudam a cada ${WING_FLOORS} andares</th><th>Fraco a</th><th>Imune a</th><th>Quem protege o time</th></tr>${hunt.wings.map((_, i) => wingRow(hunt, i, wingAt(floor), view)).join("")}</table>`;

// ---------- andar ----------
type Kind = Role | "golden";
/** Tamanho do desenho na ficha, em partes do comum. */
const SIZES: Partial<Record<Kind, number>> = { small: 0.75, brute: 1.1, boss: 1.25 };

function noteOf(hunt: HuntDef, kind: Kind): string {
  const level = ITEM_LEVELS[rankIn(hunt)];
  if (kind === "boss") return `${ROLES.boss.about} Tenta soltar material ${ROLES.boss.worth} vezes e, 1 vez em ${whole(1 / BOSS_PIECE_CHANCE)}, uma peça pronta de nível ${level}.`;
  if (kind !== "golden") return ROLES[kind].about;
  const quality = HUNT_TYPES[hunt.type].maxTier === 1 ? "sempre Incomuns" : "Incomuns ou melhores";
  return `Raro: 1 em ${whole(1 / GOLDEN_RATE)}. Solta ${GOLDEN_PIECES} peças prontas de nível ${level}, ${quality}.`;
}

function monsterRow(hunt: HuntDef, foe: WingFoe, floor: number, kind: Kind): string {
  const pays = HUNT_TYPES[hunt.type];
  const { hp, atk, xp, gold } = mob(floor, hunt.defense);
  const golden = kind === "golden", role = golden ? "common" : kind;
  const { name, hp: life, atk: power, worth } = ROLES[role];
  const monster = monsterIn(foe, role);
  const title = golden ? `${nameOf(monster, "fisico")} dourado` : nameOf(monster, foe.element);
  const cell = (label: string, value: string) => `<td class="r" data-label="${label}">${value}</td>`;
  return `<tr class="${kind}"><td class="m" style="--k:${SIZES[kind] ?? 1}">${figure(monster, null, "still", golden ? "-dourado" : elementVariant(foe.element))}</td>
    <td class="who"><b>${title}</b>${golden ? "" : ` <span class="role ${role}">${name}</span>`}<small class="mut">${noteOf(hunt, kind)}</small></td>
    ${cell("Vida", whole(hp * life))}${cell("Ataque", `${decimal(atk * power)}/s`)}${cell("Defesa", `${Math.round(hunt.defense * 100)}%`)}${cell("XP", decimal(xp * pays.xp * worth))}${cell("Ouro", decimal(gold * pays.gold * worth * (golden ? GOLDEN_GOLD : 1)))}</tr>`;
}

function monsterTable(hunt: HuntDef, foe: WingFoe, floor: number, waves: readonly Wave[]): string {
  const roles = (Object.keys(ROLES) as Role[]).filter((role) => role === "boss" || waves.some((wave) => wave.includes(role)));
  return `<table class="monsters"><tr><th colspan="2">Monstros</th><th class="r">Vida</th><th class="r">Ataque</th><th class="r">Defesa</th><th class="r">XP</th><th class="r">Ouro</th></tr>${[...roles, "golden" as const].map((kind) => monsterRow(hunt, foe, floor, kind)).join("")}</table>`;
}

/** Uma onda em uma linha: quantos vêm de cada função. */
function waveRow(foe: WingFoe, wave: Wave, index: number): string {
  const roles = [...new Set(wave)].map((role) => `${wave.filter((other) => other === role).length}× ${nameOf(monsterIn(foe, role), "fisico")} ${ROLES[role].name.toLowerCase()}`);
  return `<li><b>Onda ${index + 1}:</b> ${roles.join(", ")}</li>`;
}

const waveList = (hunt: HuntDef, foe: WingFoe, waves: readonly Wave[]): string => `<ul class="waves">${waves.map((wave, i) => waveRow(foe, wave, i)).join("")}<li><b>Por último:</b> ${nameOf(foe.monster, foe.element)} chefe</li></ul>
  <p class="mut">A vida do grupo não volta entre as ondas, só com cura. A cada andar mudam as ondas, e os monstros ganham ${decimal((MOB_GROWTH - 1) * 100)}% de vida e de ataque. ${hunt.materials.map((id) => `${MATERIALS[id].name} serve para: ${MATERIALS[id].use.toLowerCase()}.`).join(" ")}</p>`;

export function floorPanel(hunt: HuntDef, floor: number, tab: FloorTab): string {
  const foe = foeOf(hunt, floor), waves = floorWaves(hunt, floor);
  const button = (id: FloorTab, label: string) => toggle(tab === id, label, `floor-${id}`, "show", `data-tab="${id}"`);
  return `<div class="row apart"><h3>Andar ${floor}: ${waves.length} ondas e o chefe</h3><div class="row" role="group" aria-label="Mostrar">${button("monsters", "Monstros")}${button("waves", "Ondas")}</div></div>
    ${tab === "monsters" ? monsterTable(hunt, foe, floor, waves) : waveList(hunt, foe, waves)}`;
}

// ---------- entrada ----------
/** Estoque de elixir das masmorras de ar pesado, ou o aviso de que ele falta. */
export function airNote(hunt: HuntDef, view: GameView, floor: number): string {
  if (!hasHeavyAir(hunt)) return "";
  const grade = elixirFor(view.elixirs, floor);
  if (grade === null) return `<p class="need">Sem elixir para o andar ${floor}: metade do dano. Faça o grau ${Math.ceil(floor / FLOORS_PER_GRADE)} na Alquimia.</p>`;
  const perHour = 3600 / clearFloor(forceOf(fighters(view), foeOf(hunt, floor)), floor).seconds;
  return `<p class="need fine">Elixir de grau ${grade}: <b>${whole(view.elixirs[grade])}</b> doses, cerca de <b>${whole(perHour)}</b> por hora.</p>`;
}

export function enterRow(hunt: HuntDef, view: GameView, floor: number): string {
  const best = reachIn(view, hunt);
  const reach = best ? `Seu time vence até o andar <b>${best}</b>${hasHeavyAir(hunt) ? ", com elixir" : ""}` : "Seu time ainda não vence aqui";
  if (!isOpen(hunt, view)) return `<span>Exige um herói no nível <b>${hunt.level}</b>. O seu mais forte está no <b>${bestLevel(view)}</b>.</span>`;
  const staying = isThere(hunt, view) && floor === view.hunt.floor;
  return `<span>${reach}</span><span class="row">${floorField("enter-floor", floor, view.record, "enter-go")}<small class="mut">de 1 a ${view.record}</small></span>
    <button class="btn go" data-key="enter-go" data-main data-do="${staying ? "watch" : "enter"}" data-id="${hunt.id}">${staying ? "Ver a caçada" : "Entrar"}</button>`;
}
