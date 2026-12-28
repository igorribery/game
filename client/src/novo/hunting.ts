// Tela Caçada: os quadros sobre a luta, os heróis embaixo dela e, ao lado, o inventário, os elementos e os acontecimentos.
import { CLASSES, ELEMENTS, MAX_TEAM } from "../../../shared/catalog.js";
import { weaknessOf } from "../../../shared/defenses.js";
import { FLOORS, foeOf, huntById, WING_STARTS, type WingFoe } from "../../../shared/dungeons.js";
import { FALLS_TO_RETREAT, openFloor } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { BOSS_STAGE } from "../../../shared/waves.js";
import type { Hud, Shown } from "./battle.js";
import { byId, paint } from "./dom.js";
import { percent } from "./format.js";
import { renderFeed } from "./feed.js";
import { backdrop, guardOf } from "./foes.js";
import { huntBag } from "./hunt-bag.js";
import { heroCard, showHeroes, writeText } from "./hunt-heroes.js";
import { floorMap } from "./floor-map.js";
import { hasHeavyAir } from "./hunts.js";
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
function floorNote({ floor, home, locked, wins, need, falls, challenge }: GameView["hunt"]): string {
  if (challenge) return "Luta com o boss. Sair ou trocar de masmorra agora perde a chave.";
  const progress = locked && floor === home ? `O grupo fica no andar ${home}.` : need > 1 ? `O grupo desceu. ${wins} de ${need} capitães para subir.` : floor === FLOORS ? "Último andar." : "Vença o capitão para subir.";
  return falls ? `${progress} Caiu ${falls} de ${FALLS_TO_RETREAT} vezes seguidas.` : progress;
}

export function huntFrame(view: GameView): string {
  const { hunt, activity } = view;
  if (activity === "training") return "<h3>O time está treinando</h3><small>As maestrias sobem, mas ninguém ganha XP, ouro nem itens.</small>";
  const def = huntById(hunt.id);
  const noAir = hasHeavyAir(def) && !hunt.shielded;
  return `<h3>${def.name}</h3><p data-stage></p><small>${floorNote(hunt)} Aberto até o andar ${openFloor(view, hunt.id)}.</small>
    ${noAir ? `<p class="need">Sem elixir para o andar ${hunt.floor}: metade do dano</p>` : ""}`;
}

/** A visão com o andar da luta encenada, para o mapa e o texto do quadro andarem junto com a cena. */
export function onScene(view: GameView, staged: Shown | null): GameView {
  if (!staged || staged.stage === BOSS_STAGE || view.activity === "training") return view;
  const { id } = view.hunt;
  const cleared = Math.max(view.cleared[id] ?? 0, staged.beaten);
  return { ...view, hunt: { ...view.hunt, floor: staged.pin }, cleared: { ...view.cleared, [id]: cleared } };
}

export function huntControls(view: GameView): string {
  const { hunt, activity } = view;
  const button = (action: string, label: string, look = "", more = "") => `<button class="btn sm ${look}" data-key="${action}" data-do="${action}" ${more}>${label}</button>`;
  const size = toggle(wide, wide ? "Reduzir" : "Expandir", "widen", "widen", 'title="Mostrar a luta na largura toda, sem o inventário"');
  if (activity === "training") return size + button("return", `${art("dungeon", true)}Entrar: ${huntById(hunt.id).name}`, "go") + button("change", "Escolher outra masmorra");
  const locked = `Travado no andar ${hunt.home}`;
  const off = hunt.challenge ? "disabled" : "";
  // O mapa vem depois dos botões: toma uma linha inteira, embaixo deles.
  return `${size}
    ${hunt.locked ? button("lock", "Travado", "go", `aria-pressed="true" title="${locked}" aria-label="${locked}" ${off}`) : button("lock", "Travar", "", `aria-pressed="false" title="Ficar neste andar" ${off}`)}
    ${button("change", "Trocar de masmorra")}${button("train", "Sair", "", 'title="Sair da masmorra"')}
    ${floorMap(view, huntById(hunt.id), hunt.challenge ? "boss" : hunt.floor)}`;
}

// ---------- painéis ----------
const freeSpot = '<button class="free" data-key="free" data-do="open" data-screen="depot">Espaço livre</button>';

function wingNote(label: string, foe: WingFoe, view: GameView): string {
  const { guardian, inTeam, taken } = guardOf(foe.element, view);
  const { name } = CLASSES[guardian];
  const weak = weaknessOf(foe.takes);
  return `<p><small class="mut">${label}</small> ${foe.name}, fraco a ${elementIcon(weak)} ${ELEMENTS[weak].name} (${percent(foe.takes[weak])})<small class="${inTeam ? "up" : "down"}">${inTeam ? `${name} protege` : `sem ${name}`} (${taken})</small></p>`;
}

/** O elemento de agora e o da próxima ala, para o jogador se preparar. */
export function wingNotes(view: GameView): string {
  const def = huntById(view.hunt.id);
  const { floor } = view.hunt;
  const next = WING_STARTS.find((first) => first > floor);
  return `${wingNote(view.activity === "training" ? `No andar ${floor}:` : "Agora:", foeOf(def, floor), view)}${next ? wingNote(`No andar ${next}:`, foeOf(def, next), view) : ""}`;
}

export const huntDock = (view: GameView): string =>
  teamOf(view).map((hero) => heroCard(hero, view.activity === "training")).join("") + freeSpot.repeat(MAX_TEAM - view.team.length);

// ---------- vida, recargas e onda ----------
const stageOf = ({ floor, stage, waves }: Hud): string =>
  stage === BOSS_STAGE ? "Boss" : `Andar ${floor} de ${FLOORS} · ${stage >= waves ? "capitão" : `onda ${stage + 1} de ${waves}`}`;

function paintFrame(view: GameView): void {
  paint(byId("hunt-frame"), huntFrame(view));
  paint(byId("hunt-controls"), huntControls(view));
}

/** Escreve a vida, as recargas e a onda da luta encenada; sem ela, as que o servidor mandou. Só mexe no que mudou. */
export function showVitals(view: GameView, staged: Shown | null): void {
  if (view.activity === "training") return;
  if (staged) paintFrame(onScene(view, staged)); // antes do texto da onda, que é escrito dentro do quadro
  writeText(byId("hunt-frame").querySelector("[data-stage]"), staged ? stageOf(staged) : view.hunt.challenge ? "Boss" : `Andar ${view.hunt.floor} de ${FLOORS} · ${stageName(view.hunt).toLowerCase()}`);
  showHeroes(byId("dock"), staged?.lives ?? livesOf(view), staged?.waits);
}

/** `still`: sem a luta desenhada, porque o time treina ou o modo energia está ligado. */
export function renderHunting(store: Store, still: boolean, staged: Shown | null): void {
  const view = store.view!;
  const area = byId("battle-still");
  byId("battle").classList.toggle("wide", wide);
  byId("battle-view").hidden = still;
  area.hidden = !still;
  area.setAttribute("style", backdrop(view.hunt.id));
  if (still) paint(area, view.activity === "training" ? trainingList(view, 1.3) : dungeonNumbers(view));
  paintFrame(onScene(view, still ? null : staged));
  paint(byId("dock"), huntDock(view));
  huntBag(byId("hunt-bag"), view);
  paint(byId("wings"), wingNotes(view));
  renderFeed(byId("feed"));
}
