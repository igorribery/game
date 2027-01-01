// O ar pesado na ficha: o "!" onde o time vai causar menos dano, a etiqueta do elixir e a janelinha que resolve.
import { forceOf } from "../../../shared/balance.js";
import { clearFloor } from "../../../shared/combat.js";
import { FLOORS, foeOf, powerOn, type HuntDef } from "../../../shared/dungeons.js";
import { elixirFor, fighters } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { gradeFor as gradeOfPower } from "./elixir-info.js";
import { whole } from "./format.js";
import { hasHeavyAir, isThere } from "./hunts.js";
import { flask } from "./icons.js";
import { AIR_LOSS } from "./potion-info.js";
import { tags, button } from "./ui.js";

/** O primeiro e o último andar, entre `first` e `last`, em que o time sofre o debuff. Nulo: em nenhum. */
export interface AirGap { first: number; last: number }

export function airGap(view: GameView, hunt: HuntDef, first: number, last = first): AirGap | null {
  if (!hasHeavyAir(hunt)) return null;
  const shielded = (floor: number): boolean => isThere(hunt, view) && !view.hunt.challenge && view.hunt.floor === floor && view.hunt.shielded;
  const bare = Array.from({ length: last - first + 1 }, (_, i) => first + i)
    .filter((floor) => !shielded(floor) && (!view.autoElixir || elixirFor(view.elixirs, powerOn(hunt, floor)) === null));
  return bare.length ? { first: bare[0], last: bare.at(-1)! } : null;
}

const floorsText = ({ first, last }: AirGap): string => (first === last ? `no andar ${first}` : `nos andares ${first} a ${last}`);
export const gradeFor = (hunt: HuntDef, floor: number): number => gradeOfPower(powerOn(hunt, Math.min(floor, FLOORS)));

/** Os graus que os andares sem elixir pedem, como a Alquimia os mostra. */
function gradesText(hunt: HuntDef, { first, last }: AirGap): string {
  const low = gradeFor(hunt, first), high = gradeFor(hunt, last);
  return low === high ? `grau ${low}` : `graus ${low} ${high - low > 1 ? "a" : "e"} ${high}`;
}

/** A frase curta, para o balão do cartão e o leitor de tela. */
export function airSummary(view: GameView, hunt: HuntDef, gap: AirGap): string {
  const fix = !view.autoElixir && elixirFor(view.elixirs, powerOn(hunt, gap.first)) !== null
    ? "O elixir automático está desligado." : `Falta o Elixir de Proteção de ${gradesText(hunt, gap)}.`;
  return `Ar pesado ${floorsText(gap)}: o time causa ${AIR_LOSS}. ${fix}`;
}

/** A janelinha de quem está sem elixir: explica o debuff, mostra o frasco e deixa usar ou fazer. */
function gapPopover(view: GameView, hunt: HuntDef, gap: AirGap, key: string): string {
  const lowest = elixirFor(view.elixirs, powerOn(hunt, gap.first));
  const highest = elixirFor(view.elixirs, powerOn(hunt, gap.last));
  const canUse = !view.autoElixir && lowest !== null;
  const grade = !view.autoElixir && highest !== null ? highest : gradeFor(hunt, gap.last);
  return `<div class="air-pop bad"><b class="need">Ar pesado ${floorsText(gap)}: ${AIR_LOSS}</b>
      ${tags("Beba o Elixir de Proteção", "1 dose = 1 andar, time todo", view.autoElixir ? "" : "Elixir automático desligado")}
      ${elixirItem(view, grade)}
      <div class="row">${canUse ? button("Usar elixir", `air-use-${key}`, "auto-elixir", { kind: "main", size: "small", attrs: 'data-on="true"' }) : ""}${highest === null ? button("Criar na Alquimia", `air-make-${key}`, "use-elixir", { kind: canUse ? undefined : "main", size: "small", attrs: `data-grade="${gradeFor(hunt, gap.last)}"` }) : ""}</div></div>`;
}

const elixirItem = (view: GameView, grade: number): string =>
  `<div class="air-item">${flask(null, "elixir", grade)}<span><b>Elixir grau ${grade}</b><small>Você tem ${whole(view.elixirs[grade] ?? 0)} doses</small></span></div>`;

/** O balão do "!" do cartão: toda masmorra de ar pesado pede elixir; diz também se falta. Vazio nas outras. */
export function airNeed(view: GameView, hunt: HuntDef): string {
  if (!hasHeavyAir(hunt)) return "";
  const gap = airGap(view, hunt, 1, FLOORS);
  if (gap) return airSummary(view, hunt, gap);
  const [low, high] = [gradeFor(hunt, 1), gradeFor(hunt, FLOORS)];
  return `Precisa do Elixir de Proteção ${low === high ? `de grau ${low}` : `de ${gradesText(hunt, { first: 1, last: FLOORS })}`}. Você tem o que os andares pedem.`;
}

/** O "!" com a janelinha. */
export function airWarning(view: GameView, hunt: HuntDef, gap: AirGap, key: string): string {
  return `<button type="button" class="air-mark" data-key="air-${key}" aria-label="${airSummary(view, hunt, gap)}">!</button>
    ${gapPopover(view, hunt, gap, key)}`;
}

/** Quanto o time gasta por hora: a média dos andares de `first` a `last`, porque em cada um a luta leva um tempo. */
function perHourText(view: GameView, hunt: HuntDef, first: number, last: number): string {
  const team = fighters(view);
  const rates = Array.from({ length: last - first + 1 }, (_, i) => 3600 / clearFloor(forceOf(team, foeOf(hunt, first + i)), first + i).seconds);
  const mean = whole(rates.reduce((sum, rate) => sum + rate, 0) / rates.length);
  return first === last ? `No andar ${first} o time gasta cerca de ${mean} doses por hora.` : `Nos andares ${first} a ${last} o time gasta em média cerca de ${mean} doses por hora.`;
}

/** A etiqueta ao lado das alas: vermelha se falta elixir entre `first` e `last`, verde com o estoque do andar `floor`. */
export function airLabel(view: GameView, hunt: HuntDef, floor: number, first = floor, last = floor): string {
  if (!hasHeavyAir(hunt)) return "";
  const gap = airGap(view, hunt, first, last);
  if (gap) {
    const off = !view.autoElixir && elixirFor(view.elixirs, powerOn(hunt, gap.first)) !== null;
    return `<span class="wing"><button type="button" class="air-label bad" data-key="air-label" aria-label="${airSummary(view, hunt, gap)}">${off ? "Elixir desligado" : `Falta elixir ${gradesText(hunt, gap)}`}</button>${gapPopover(view, hunt, gap, "label")}</span>`;
  }
  const grade = elixirFor(view.elixirs, powerOn(hunt, floor));
  if (grade === null) return "";
  const doses = whole(view.elixirs[grade]);
  const spent = perHourText(view, hunt, first, last);
  return `<span class="wing"><button type="button" class="air-label ok" data-key="air-label">${flask(null, "elixir", grade)}${doses} doses</button>
    <div class="air-pop ok"><b>Elixir pronto: sem debuff</b>${elixirItem(view, grade)}<p>${spent}</p></div></span>`;
}
