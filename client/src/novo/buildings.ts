// Tela Construções: o nível de cada prédio da vila, o bônus que ele dá e o que custa evoluir.
import { ITEM_LEVELS } from "../../../shared/catalog.js";
import { bonusAt, buildCost, CONFIRM_BUILDING, FAMILY_NAMES, MAX_BUILDING, missingToBuild, phaseOf, stockFor, type BuildCost } from "../../../shared/buildings.js";
import { materialOf } from "../../../shared/materials.js";
import { bestLevel } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { paint } from "./dom.js";
import { percent, whole } from "./format.js";
import { art } from "./icons.js";
import type { Store } from "./store.js";
import { confirmed, justPaid, materialIcon, pay, say, screenTitle, tags, type Tab } from "./ui.js";
import { PLACE_IDS, type PlaceId } from "./village.js";
import { PHASE_ROWS, PLACE_SPOTS } from "./village-data.js";
import { costTile, goldTile } from "./workshop.js";

/** Nome e o que o bônus melhora. */
const BUILDINGS: Readonly<Record<PlaceId, { name: string; bonus: string }>> = {
  gate: { name: "Masmorras", bonus: "XP, materiais e peças do capitão" },
  temple: { name: "Templo central", bonus: "Abates para invocar chefes" },
  forge: { name: "Forja", bonus: "Chance de fusão" },
  training: { name: "Centro de Treinamento", bonus: "Pontos de maestria" },
  alchemy: { name: "Alquimia", bonus: "Chance de sair em dobro" },
  depot: { name: "Depósito", bonus: "Essência ao desmontar" },
};

const phaseName = (id: PlaceId, level: number): string => PLACE_SPOTS[id].names[phaseOf(level)];
const drawing = (id: PlaceId, level: number): string =>
  `<span class="phase" style="background-position:${phaseOf(level) * 50}% ${PHASE_ROWS.indexOf(id) * 20}%"></span>`;

/** Próximo nível em que o desenho muda. */
function nextLook(level: number): number | null {
  for (let next = level + 1; next <= MAX_BUILDING; next++) if (phaseOf(next) !== phaseOf(level)) return next;
  return null;
}

function costList(view: GameView, cost: BuildCost): string {
  const have = stockFor(view.materials, cost), id = materialOf(cost.family, cost.rank), best = bestLevel(view);
  const from = `${FAMILY_NAMES[cost.family]} de nível ${ITEM_LEVELS[cost.rank]}+`;
  return `<ul class="cost">${costTile(art("heroes"), "Herói", best, cost.level, `title="Nível do herói mais forte: ${best}"`, `Nível ${cost.level}`)}${goldTile(view.gold, cost.gold)}
    ${costTile(materialIcon(id), from, have, cost.material, `data-material="${id}" aria-label="${FAMILY_NAMES[cost.family]} de masmorras de nível ${ITEM_LEVELS[cost.rank]} ou mais: ${whole(have)} de ${whole(cost.material)}"`)}
    ${cost.essence ? costTile(art("essence"), "Essência", view.essence, cost.essence) : ""}</ul>`;
}

function card(view: GameView, id: PlaceId): string {
  const { name, bonus } = BUILDINGS[id], level = view.buildings[id];
  const cost = buildCost(id, level), missing = missingToBuild(view, id), look = nextLook(level);
  const now = `<b>+${percent(bonusAt(id, level))}</b>`;
  return `<section><header class="row apart"><h3>${name}</h3><span class="tag">Nível ${level} de ${MAX_BUILDING}</span></header>
    <div class="built">${drawing(id, level)}<div><b>${phaseName(id, level)}</b><span>${bonus}</span>
      <p class="gain">${now}${cost ? `<i aria-hidden="true">›</i><b class="up" aria-label="no próximo nível, ${percent(bonusAt(id, level + 1))}">+${percent(bonusAt(id, level + 1))}</b>` : ""}</p></div></div>
    ${cost ? `${costList(view, cost)}
    <div class="row"><button class="btn go" data-key="build-${id}" data-do="build" data-id="${id}" ${missing ? "disabled" : ""} aria-label="Evoluir ${name} para o nível ${level + 1}">${art("village", true)}Evoluir</button>
      ${missing ? `<span class="missing">${missing}</span>` : look ? tags(`Muda no nível ${look}`) : ""}</div>` : tags("Máximo")}</section>`;
}

/** O nível que o jogador vê vai junto: um clique repetido não paga o seguinte. */
async function raise(store: Store, id: PlaceId): Promise<void> {
  const { name } = BUILDINGS[id], from = store.view!.buildings[id], cost = buildCost(id, from);
  if (!cost || justPaid(`build-${id}`)) return;
  const dear = from >= CONFIRM_BUILDING;
  const price = [`${whole(cost.gold)} de ouro`, `${whole(cost.material)} de ${FAMILY_NAMES[cost.family].toLowerCase()}`, ...(cost.essence ? [`${whole(cost.essence)} de essência`] : [])].join(", ");
  if (dear && !(await confirmed(`Evoluir ${name} para o nível ${from + 1}? Custa ${price}.`, "Obra cara"))) return;
  if (!(await pay(store, `build-${id}`, "/build", { id, from, ...(dear ? { confirm: true } : {}) }))) return;
  const changed = phaseOf(from) !== phaseOf(from + 1);
  say(`${name} chegou ao nível ${from + 1}.${changed ? ` Agora é ${phaseName(id, from + 1)}.` : ""}`, "good");
}

export const buildingsTab: Tab = {
  layout: "temple",
  render(root, store) {
    const view = store.view!;
    paint(root, `<section class="box"><header>${screenTitle("Construções")}</header><div class="in"><div class="phases">${PLACE_IDS.map((id) => card(view, id)).join("")}</div></div></section>`);
  },
  async handle(action, data, store) {
    if (action === "build") await raise(store, data.id as PlaceId);
  },
};
