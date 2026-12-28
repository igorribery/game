// Ficha de uma masmorra: o que ela paga, as alas, os monstros e as ondas do andar, e a entrada.
import { GOLDEN_GOLD, BOSS_PIECE_CHANCE, GOLDEN_PIECES } from "../../../shared/advance.js";
import { forceOf, mob, MOB_GROWTH } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS, ITEM_LEVELS } from "../../../shared/catalog.js";
import { MATERIALS } from "../../../shared/materials.js";
import { clearFloor } from "../../../shared/combat.js";
import { bossEssence, curveOf, FLOORS, floorWaves, foeOf, GOLDEN_RATE, HUNT_TYPES, monsterIn, nameOf, powerOn, rankIn, WING_STARTS, wingAt, wingFoe, type HuntDef, type WingFoe } from "../../../shared/dungeons.js";
import { bestLevel, elixirFor, fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { ROLES, type Role, type Wave } from "../../../shared/waves.js";
import { FLOORS_PER_GRADE } from "../../../shared/work.js";
import { typeChip } from "./dungeon-cards.js";
import { floorMap } from "./floor-map.js";
import { areaNote, guardOf, isImmune, times, uselessNames } from "./foes.js";
import { decimal, whole } from "./format.js";
import { canChallenge, hasHeavyAir, homeFloor, isFighting, isOpen, isThere, pickedChoice, reachIn, type Choice } from "./hunts.js";
import { elementVariant, figure } from "./icons.js";
import { elementTag, materialIcon, portrait, toggle } from "./ui.js";

/** O que a ficha mostra do andar. */
export type FloorTab = "monsters" | "waves";

/** O que a ficha mostra: o escolhido no mapa, a luta em curso, o andar do time ou, na masmorra fechada, o primeiro. */
export const choiceShown = (hunt: HuntDef, view: GameView): Choice =>
  pickedChoice() ?? (isFighting(hunt, view) ? "boss" : isOpen(hunt, view) ? homeFloor(hunt, view) : 1);
/** O boss mora na última ala: a ficha dele mostra o andar 10 em volta. */
export const floorOf = (choice: Choice): number => (choice === "boss" ? FLOORS : choice);

/** O nome, o que paga e, embaixo, o mapa dos andares, tudo sobre o cenário da masmorra. */
export function dungeonBanner(hunt: HuntDef, view: GameView, choice: Choice): string {
  const { about, xp, gold } = HUNT_TYPES[hunt.type];
  return `<div class="t"><h2>${hunt.name}</h2><div class="pay">${typeChip(hunt.type)}<span>Nível <b>${hunt.level}</b></span><span>XP <b>${times(xp)}</b></span><span>Ouro <b>${times(gold)}</b></span>${hunt.materials.map((id) => `<span>${materialIcon(id)} ${MATERIALS[id].name}</span>`).join("")}</div>
    <small>${about}</small></div>${floorMap(view, hunt, choice, true)}`;
}

// ---------- alas ----------
function guardCell(foe: WingFoe, view: GameView): string {
  const { guardian, inTeam, owned, taken } = guardOf(foe.element, view);
  const where = inTeam ? "No time" : owned ? "Fora do time" : "Não recrutado";
  return `<span class="guard">${portrait(guardian)}<span>${CLASSES[guardian].name}<small class="${inTeam ? "up" : "down"}">${where}: recebe ${taken}</small></span></span>`;
}

function wingRow(hunt: HuntDef, wing: number, current: number, view: GameView): string {
  const foe = wingFoe(hunt, wing);
  const first = WING_STARTS[wing], last = (WING_STARTS[wing + 1] ?? FLOORS + 1) - 1;
  const area = areaNote(foe), useless = uselessNames(foe, view);
  return `<tr class="${wing === current ? "now" : ""}"><td class="m">${figure(foe.monster, null, wing === current ? "idle" : "still", elementVariant(foe.element))}</td>
    <td class="who"><b>${foe.name}</b><small class="mut">Andares ${first} a ${last}</small>${area ? `<small>${area}</small>` : ""}${useless ? `<small class="down">Não causa dano aqui: ${useless}</small>` : ""}</td>
    <td data-label="Fraco a">${elementTag(foe.weak!)}</td><td data-label="${isImmune(foe) ? "Imune a" : "Resiste a"}">${elementTag(foe.resist!)}${isImmune(foe) ? "" : '<small class="mut wide-only">só resiste</small>'}</td><td data-label="Quem protege">${guardCell(foe, view)}</td></tr>`;
}

export const wingTable = (hunt: HuntDef, floor: number, view: GameView): string =>
  `<table class="wings"><tr><th colspan="2">Alas</th><th>Fraco a</th><th>Imune a</th><th>Quem protege o time</th></tr>${hunt.wings.map((_, i) => wingRow(hunt, i, wingAt(floor), view)).join("")}</table>`;

// ---------- andar ----------
type Kind = Role | "golden";
/** Tamanho do desenho na ficha, em partes do comum. */
const SIZES: Partial<Record<Kind, number>> = { small: 0.75, brute: 1.1, captain: 1.25, boss: 1.4 };

function noteOf(hunt: HuntDef, kind: Kind): string {
  const level = ITEM_LEVELS[rankIn(hunt)];
  if (kind === "captain") return `${ROLES.captain.about} Tenta soltar material e a chave ${ROLES.captain.worth} vezes e, 1 vez em ${whole(1 / BOSS_PIECE_CHANCE)}, uma peça pronta de nível ${level}.`;
  if (kind !== "golden") return ROLES[kind].about;
  const quality = HUNT_TYPES[hunt.type].maxTier === 1 ? "sempre Incomuns" : "Incomuns ou melhores";
  return `Raro: 1 em ${whole(1 / GOLDEN_RATE)}. Solta ${GOLDEN_PIECES} peças prontas de nível ${level}, ${quality}.`;
}

function monsterRow(hunt: HuntDef, foe: WingFoe, floor: number, kind: Kind): string {
  const pays = HUNT_TYPES[hunt.type];
  const { hp, atk, xp, gold } = mob(powerOn(hunt, floor), hunt.defense);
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
  const roles = (Object.keys(ROLES) as Role[]).filter((role) => role === "captain" || waves.some((wave) => wave.includes(role)));
  return `<table class="monsters"><tr><th colspan="2">Monstros</th><th class="r">Vida</th><th class="r">Ataque</th><th class="r">Defesa</th><th class="r">XP</th><th class="r">Ouro</th></tr>${[...roles, "golden" as const].map((kind) => monsterRow(hunt, foe, floor, kind)).join("")}</table>`;
}

/** Uma onda em uma linha: quantos vêm de cada função. */
function waveRow(foe: WingFoe, wave: Wave, index: number): string {
  const roles = [...new Set(wave)].map((role) => `${wave.filter((other) => other === role).length}× ${nameOf(monsterIn(foe, role), "fisico")} ${ROLES[role].name.toLowerCase()}`);
  return `<li><b>Onda ${index + 1}:</b> ${roles.join(", ")}</li>`;
}

const waveList = (hunt: HuntDef, foe: WingFoe, waves: readonly Wave[]): string => `<ul class="waves">${waves.map((wave, i) => waveRow(foe, wave, i)).join("")}<li><b>Por último:</b> ${nameOf(foe.monster, foe.element)} capitão</li></ul>
  <p class="mut">A vida do grupo não volta entre as ondas, só com cura. A cada andar mudam as ondas, e os monstros ganham ${decimal((MOB_GROWTH ** curveOf(hunt).step - 1) * 100)}% de vida e de ataque. A chave do boss cai destes monstros, mais nos andares altos. ${hunt.materials.map((id) => `${MATERIALS[id].name} serve para: ${MATERIALS[id].use.toLowerCase()}.`).join(" ")}</p>`;

export function floorPanel(hunt: HuntDef, floor: number, tab: FloorTab): string {
  const foe = foeOf(hunt, floor), waves = floorWaves(hunt, floor);
  const button = (id: FloorTab, label: string) => toggle(tab === id, label, `floor-${id}`, "show", `data-tab="${id}"`);
  return `<div class="row apart"><h3>Andar ${floor} de ${FLOORS}: ${waves.length} ondas e o capitão</h3><div class="row" role="group" aria-label="Mostrar">${button("monsters", "Monstros")}${button("waves", "Ondas")}</div></div>
    ${tab === "monsters" ? monsterTable(hunt, foe, floor, waves) : waveList(hunt, foe, waves)}`;
}

// ---------- boss ----------
export function bossPanel(hunt: HuntDef, view: GameView): string {
  const foe = foeOf(hunt, FLOORS);
  const { hp, atk } = mob(powerOn(hunt, FLOORS), hunt.defense);
  const { about, hp: life, atk: power } = ROLES.boss;
  const slain = view.slain[hunt.id] ?? 0;
  const cell = (label: string, value: string) => `<td class="r" data-label="${label}">${value}</td>`;
  return `<div class="row apart"><h3>O boss: ${hunt.name}</h3><small class="mut">${slain ? `Vencido ${whole(slain)} ${slain === 1 ? "vez" : "vezes"}` : "Ainda não vencido"}</small></div>
    <table class="monsters"><tr><th colspan="2">Monstro</th><th class="r">Vida</th><th class="r">Ataque</th><th class="r">Defesa</th><th class="r">Essência</th></tr>
      <tr class="boss"><td class="m" style="--k:${SIZES.boss}">${figure(monsterIn(foe, "boss"), null, "still", elementVariant(foe.element))}</td>
        <td class="who"><b>${nameOf(monsterIn(foe, "boss"), foe.element)}</b> <span class="role boss">${ROLES.boss.name}</span><small class="mut">${about}</small></td>
        ${cell("Vida", whole(hp * life))}${cell("Ataque", `${decimal(atk * power)}/s`)}${cell("Defesa", `${Math.round(hunt.defense * 100)}%`)}${cell("Essência", whole(bossEssence(hunt)))}</tr></table>
    <p class="need fine">Enfrentar gasta 1 chave, vencendo ou não. Vencendo, paga só a essência. A chave cai dos monstros desta masmorra.</p>`;
}

// ---------- entrada ----------
/** Estoque de elixir das masmorras de ar pesado, ou o aviso de que ele falta. */
export function airNote(hunt: HuntDef, view: GameView, floor: number): string {
  if (!hasHeavyAir(hunt)) return "";
  const needed = powerOn(hunt, floor);
  const grade = elixirFor(view.elixirs, needed);
  if (grade === null) return `<p class="need">Sem elixir para o andar ${floor}: metade do dano. Faça o grau ${Math.ceil(needed / FLOORS_PER_GRADE)} na Alquimia.</p>`;
  const perHour = 3600 / clearFloor(forceOf(fighters(view), foeOf(hunt, floor)), floor).seconds;
  return `<p class="need fine">Elixir de grau ${grade}: <b>${whole(view.elixirs[grade])}</b> doses, cerca de <b>${whole(perHour)}</b> por hora.</p>`;
}

const goButton = (action: string, id: string, label: string, off = false): string =>
  `<button class="btn go" data-key="enter-go" data-main data-do="${action}" data-id="${id}" ${off ? "disabled" : ""}>${label}</button>`;

export function enterRow(hunt: HuntDef, view: GameView, choice: Choice): string {
  if (!isOpen(hunt, view)) return `<span>Exige um herói no nível <b>${hunt.level}</b>. O seu mais forte está no <b>${bestLevel(view)}</b>.</span>`;
  const best = reachIn(view, hunt);
  const reach = best ? `Seu time vence até o andar <b>${best}</b>${hasHeavyAir(hunt) ? ", com elixir" : ""}` : "Seu time ainda não vence aqui";
  const note = isFighting(hunt, view) ? "O time está enfrentando o boss. Sair agora perde a chave." : reach;
  if (isFighting(hunt, view) && choice === "boss") return `<span>${note}</span>${goButton("watch", hunt.id, "Ver a caçada")}`;
  if (choice === "boss") return `<span>${note}</span>${goButton("challenge", hunt.id, "Enfrentar o boss (1 chave)", !canChallenge(hunt, view))}`;
  const staying = isThere(hunt, view) && !view.hunt.challenge && choice === view.hunt.floor;
  return `<span>${note}</span>${goButton(staying ? "watch" : "enter", hunt.id, staying ? "Ver a caçada" : "Entrar")}`;
}
