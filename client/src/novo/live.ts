// O que o grupo está fazendo agora: o quadro no canto da vila e os números que substituem a animação.
import { skillCost } from "../../../shared/balance.js";
import { CLASSES, SKILLS, type ClassId } from "../../../shared/catalog.js";
import { foeNow } from "../../../shared/bosses.js";
import { huntById, stagesOn } from "../../../shared/dungeons.js";
import { trainedSkills, type Hero, type Hunt } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { trainedBy } from "../../../shared/wands.js";
import type { Lives } from "./battle.js";
import { byId, paint } from "./dom.js";
import { isSaving } from "./energy.js";
import { art, figure } from "./icons.js";
import { bar, portrait, button } from "./ui.js";

let folded = false;
export const isFolded = (): boolean => folded;
export function toggleFold(): void {
  folded = !folded;
}

export const teamOf = ({ heroes, team }: GameView): Hero[] => team.map((cls) => heroes.find((hero) => hero.cls === cls)!);
const wavesIn = ({ id, floor }: Hunt): number => stagesOn(huntById(id), floor);
export const stageName = (hunt: Hunt): string => (hunt.challenge ? "Boss" : hunt.wave >= wavesIn(hunt) ? "Chefe" : `Onda ${hunt.wave + 1} de ${wavesIn(hunt)}`);

/** Um ponto por onda e o último para o chefe. O boss é um ponto só. */
const stageDots = (hunt: Hunt): string => `<span class="stages" role="img" aria-label="${stageName(hunt)}">${Array.from({ length: hunt.challenge ? 1 : wavesIn(hunt) + 1 }, (_, i) =>
  `<i class="${i < hunt.wave ? "done" : i === hunt.wave ? "now" : ""}"></i>`).join("")}</span>`;

/** Vida de cada herói ao começar a luta, na ordem da frente. */
export const livesOf = (view: GameView): Lives => Object.fromEntries(teamOf(view).map(({ cls }, i) => [cls, view.hunt.vitals[i]?.life ?? 1]));

/** Onda e vida em números, para quando a animação está desligada. */
export function dungeonNumbers(view: GameView): string {
  const { hunt } = view;
  return `<div class="numbers"><div class="row apart"><b>${stageName(hunt)}</b>${stageDots(hunt)}</div>
    ${Object.entries(livesOf(view)).map(([cls, life]) => `<div><div class="row apart"><span>Vida de ${CLASSES[cls as ClassId].name}</span><b>${life ? `${Math.ceil(life * 100)}%` : "caiu"}</b></div>${bar(life, "--good")}</div>`).join("")}</div>`;
}

/** Os heróis do grupo treinando, com as maestrias que estão subindo. */
export function trainingList(view: GameView, zoom: number): string {
  return `<ul class="trainees">${teamOf(view).map((hero) => {
    const boosted = hero.wand ? trainedBy(hero.wand) : [];
    const active = [...new Set([...trainedSkills(hero), ...boosted])];
    return `<li>${isSaving() ? portrait(hero.cls) : figure(hero.cls, zoom, "attack")}<div><b>${CLASSES[hero.cls].name}</b>${active.map((id) => {
      const { level, points } = hero.skills[id]!;
      return `<span class="row apart"><span>${SKILLS[id].name}${boosted.includes(id) ? ' <em class="boost">cargas</em>' : ""}</span><b>${level}</b></span>${bar(points / skillCost(level), "--skill")}`;
    }).join("")}</div></li>`;
  }).join("")}</ul>`;
}

/** O quadro da vila. O canvas da luta entra em `live-view` quando há animação. */
export function renderLive(view: GameView): void {
  const training = view.activity === "training";
  const { name } = huntById(view.hunt.id);
  const title = training ? "Treinando" : view.hunt.summon ? `Chefe: ${foeNow(view.hunt).name}` : `${name}, ${view.hunt.challenge ? "boss" : `andar ${view.hunt.floor}`}`;
  byId("live").hidden = view.activity === "idle"; // nada acontecendo, nada a mostrar
  byId("live").classList.toggle("folded", folded);
  paint(byId("live-head"), `<h2>${title}</h2>
    ${button(folded ? "Abrir" : "Recolher", "fold", "fold", { size: "small", attrs: `aria-expanded="${!folded}"` })}`);
  byId("live-view").hidden = folded || training || isSaving();
  byId("live-body").hidden = folded;
  if (folded) return;
  paint(byId("live-body"), training
    ? `${trainingList(view, 0.62)}<div class="row">${button(`${art("dungeon")}Ir para a masmorra`, "live-hunt", "return", { kind: "main" })}${button("Ver o treino", "live-watch", "watch")}</div>`
    : `${isSaving() ? dungeonNumbers(view) : ""}<div class="row">${button(`${art("battle")}Ver a caçada`, "live-watch", "watch", { kind: "main" })}${button("Sair da masmorra", "live-train", "train", { kind: "danger" })}</div>`);
}
