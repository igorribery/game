// Tela Caçada: os quadros sobre a luta, os heróis embaixo dela e, ao lado, o inventário, os elementos e os acontecimentos.
import { WING_FLOORS } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS, MAX_TEAM } from "../../../shared/catalog.js";
import { foeOf, huntById, type WingFoe } from "../../../shared/dungeons.js";
import { FALLS_TO_RETREAT } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import type { Hud, Shown } from "./battle.js";
import { byId, paint } from "./dom.js";
import { renderFeed } from "./feed.js";
import { backdrop, guardOf } from "./foes.js";
import { huntBag } from "./hunt-bag.js";
import { heroCard, showHeroes, writeText } from "./hunt-heroes.js";
import { floorField, hasHeavyAir } from "./hunts.js";
import { art } from "./icons.js";
import { dungeonNumbers, livesOf, stageName, teamOf, trainingList } from "./live.js";
import type { Store } from "./store.js";
import { elementIcon, toggle } from "./ui.js";

/** A luta toma a largura toda e o inventário some. */
let wide = false;
export function toggleWide(): void {
  wide = !wide;
}

// ---------- quadros ----------
function floorNote({ floor, home, locked, wins, need, falls }: GameView["hunt"]): string {
  const progress = locked && floor === home ? `O grupo fica no andar ${home}.` : need > 1 ? `O grupo desceu. ${wins} de ${need} chefes para subir.` : "Vença o chefe para subir.";
  return falls ? `${progress} Caiu ${falls} de ${FALLS_TO_RETREAT} vezes seguidas.` : progress;
}

export function huntFrame({ hunt, record, activity }: GameView): string {
  if (activity === "training") return "<h3>O time está treinando</h3><small>As maestrias sobem, mas ninguém ganha XP, ouro nem itens.</small>";
  const def = huntById(hunt.id);
  const noAir = hasHeavyAir(def) && !hunt.shielded;
  return `<h3>${def.name}</h3><p data-stage></p><small>${floorNote(hunt)} Recorde: andar ${record}.</small>
    ${noAir ? `<p class="need">Sem elixir para o andar ${hunt.floor}: metade do dano</p>` : ""}`;
}

export function huntControls({ hunt, record, activity }: GameView): string {
  const button = (action: string, label: string, look = "", more = "") => `<button class="btn sm ${look}" data-key="${action}" data-do="${action}" ${more}>${label}</button>`;
  const size = toggle(wide, wide ? "Reduzir" : "Expandir", "widen", "widen", 'title="Mostrar a luta na largura toda, sem o inventário"');
  if (activity === "training") return size + button("return", `${art("dungeon", true)}Entrar: ${huntById(hunt.id).name}`, "go") + button("change", "Escolher outra masmorra");
  const locked = `Travado no andar ${hunt.home}`;
  return `${size}${floorField("floor", hunt.floor, record, "go")}${button("go", "Ir")}
    ${hunt.locked ? button("lock", "Travado", "go", `aria-pressed="true" title="${locked}" aria-label="${locked}"`) : button("lock", "Travar", "", 'aria-pressed="false" title="Ficar neste andar"')}
    ${button("change", "Trocar de masmorra")}${button("train", "Sair", "", 'title="Sair da masmorra"')}`;
}

// ---------- painéis ----------
const freeSpot = '<button class="free" data-key="free" data-do="open" data-screen="heroes">Espaço livre</button>';

function wingNote(label: string, foe: WingFoe, view: GameView): string {
  const { guardian, inTeam, taken } = guardOf(foe.element, view);
  const { name } = CLASSES[guardian];
  return `<p><small class="mut">${label}</small> ${foe.name}, fraco a ${elementIcon(foe.weak!)} ${ELEMENTS[foe.weak!].name}<small class="${inTeam ? "up" : "down"}">${inTeam ? `${name} protege` : `sem ${name}`} (${taken})</small></p>`;
}

/** O elemento de agora e o da próxima ala, para o jogador se preparar. */
export function wingNotes(view: GameView): string {
  const def = huntById(view.hunt.id);
  const { floor } = view.hunt;
  const nextFloor = floor + WING_FLOORS - ((floor - 1) % WING_FLOORS);
  return `${wingNote(view.activity === "training" ? `No andar ${floor}:` : "Agora:", foeOf(def, floor), view)}${wingNote(`No andar ${nextFloor}:`, foeOf(def, nextFloor), view)}`;
}

export const huntDock = (view: GameView): string =>
  teamOf(view).map((hero) => heroCard(hero, view.activity === "training")).join("") + freeSpot.repeat(MAX_TEAM - view.team.length);

// ---------- vida, recargas e onda ----------
const stageOf = ({ floor, stage, waves }: Hud): string => `Andar ${floor} · ${stage >= waves ? "chefe" : `onda ${stage + 1} de ${waves}`}`;

/** Escreve a vida, as recargas e a onda da luta encenada; sem ela, as que o servidor mandou. Só mexe no que mudou. */
export function showVitals(view: GameView, staged: Shown | null): void {
  if (view.activity === "training") return;
  writeText(byId("hunt-frame").querySelector("[data-stage]"), staged ? stageOf(staged) : `Andar ${view.hunt.floor} · ${stageName(view.hunt).toLowerCase()}`);
  showHeroes(byId("dock"), staged?.lives ?? livesOf(view), staged?.waits);
}

/** `still`: sem a luta desenhada, porque o time treina ou o modo energia está ligado. */
export function renderHunting(store: Store, still: boolean): void {
  const view = store.view!;
  const area = byId("battle-still");
  byId("battle").classList.toggle("wide", wide);
  byId("battle-view").hidden = still;
  area.hidden = !still;
  area.setAttribute("style", backdrop(view.hunt.id));
  if (still) paint(area, view.activity === "training" ? trainingList(view, 1.3) : dungeonNumbers(view));
  paint(byId("hunt-frame"), huntFrame(view));
  paint(byId("hunt-controls"), huntControls(view));
  paint(byId("dock"), huntDock(view));
  huntBag(byId("hunt-bag"), view);
  paint(byId("wings"), wingNotes(view));
  renderFeed(byId("feed"));
}
