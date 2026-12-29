// Recrutamento do primeiro herói: a lista de vocações e a ficha da que está em destaque.
import { ABILITIES, abilitiesOf } from "../../../shared/abilities.js";
import { damage, STARTING_SKILL } from "../../../shared/balance.js";
import { CLASS_IDS, CLASSES, type ClassId } from "../../../shared/catalog.js";
import { abilityList } from "./abilities.js";
import { classRow, ROLES } from "./classes.js";
import { chosenRuler } from "./crown.js";
import { byId, onAction, paint } from "./dom.js";
import { art, figure } from "./icons.js";
import type { Store } from "./store.js";
import { bar } from "./ui.js";

let chosen: ClassId = "warrior";

const singleOf = (cls: ClassId): number => damage({ cls, level: 1, attack: 0, health: 0, skills: Object.fromEntries(CLASSES[cls].skills.map((id) => [id, STARTING_SKILL])) });
/** O que a melhor habilidade de área causa por segundo em cada monstro além do alvo. */
const areaOf = (cls: ClassId): number => CLASSES[cls].damage * Math.max(...abilitiesOf(cls).map((id) => {
  const { splash = 0, burn, cooldown, cast } = ABILITIES[id];
  return (splash + (burn ? burn.splash * burn.seconds : 0)) / (cooldown + cast);
}));
const lifeOf = (cls: ClassId): number => CLASSES[cls].life;

/** Barra que compara a vocação com a melhor das sete. */
function rating(label: string, icon: Parameters<typeof art>[0], valueOf: (cls: ClassId) => number, color: string): string {
  const part = valueOf(chosen) / Math.max(...CLASS_IDS.map(valueOf));
  return `<li>${art(icon, true)}<span>${label}</span>${bar(part, color)}</li>`;
}

function render(): void {
  const { name } = CLASSES[chosen];
  paint(byId("choose-list"), CLASS_IDS.map((cls) => classRow(cls, { action: "pick", current: cls === chosen })).join(""));
  paint(byId("choose-sheet"), `<div class="podium">${figure(chosen, null, "attack")}</div>
    <div class="info"><h2>${name}</h2><p>${ROLES[chosen]}</p>
      <ul class="ratings">${rating("Dano em um alvo", "attack", singleOf, "--life")}${rating("Dano em área", "battle", areaOf, "--gold")}${rating("Vida", "life", lifeOf, "--good")}</ul>
      <h3>Quatro habilidades e uma passiva: duas vão para a luta</h3>${abilityList(chosen)}</div>`);
  byId("choose-start").textContent = `Recrutar ${name}`;
}

export function setupChoice(store: Store): void {
  render();
  onAction(byId("choose-list"), (_action, { cls }) => {
    chosen = cls as ClassId;
    render();
  });
  byId("choose-start").addEventListener("click", async () => {
    byId("choose-error").textContent = "";
    try {
      await store.act("/start", { cls: chosen, ...chosenRuler() });
    } catch (err) {
      byId("choose-error").textContent = (err as Error).message;
    }
  });
}
