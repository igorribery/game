// Tela Caçada: os quadros sobre a luta e o painel de baixo, com os heróis, os elementos e os acontecimentos.
import { life, WING_FLOORS, xpToNext } from "../../../shared/balance.js";
import { CLASSES, ELEMENTS, MAX_TEAM, type ClassId } from "../../../shared/catalog.js";
import { foeOf, huntById, type WingFoe } from "../../../shared/dungeons.js";
import { FALLS_TO_RETREAT, toFighter, type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import type { Hud, Lives } from "./battle.js";
import { byId, paint } from "./dom.js";
import { renderFeed } from "./feed.js";
import { backdrop, guardOf } from "./foes.js";
import { whole } from "./format.js";
import { floorField, hasHeavyAir } from "./hunts.js";
import { art } from "./icons.js";
import { dungeonNumbers, livesOf, stageName, teamOf, trainingList } from "./live.js";
import type { Store } from "./store.js";
import { bar, elementIcon, portrait } from "./ui.js";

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
  if (activity === "training") return button("return", `${art("dungeon", true)}Entrar: ${huntById(hunt.id).name}`, "go") + button("change", "Escolher outra masmorra");
  const locked = `Travado no andar ${hunt.home}`;
  return `${floorField("floor", hunt.floor, record, "go")}${button("go", "Ir")}
    ${hunt.locked ? button("lock", "Travado", "go", `aria-pressed="true" title="${locked}" aria-label="${locked}"`) : button("lock", "Travar", "", 'aria-pressed="false" title="Ficar neste andar"')}
    ${button("change", "Trocar de masmorra")}${button("train", "Sair", "", 'title="Sair da masmorra"')}`;
}

// ---------- painel de baixo ----------
/** A vida entra depois, em `showVitals`: ela muda junto com a luta. */
function heroCard(hero: Hero, training: boolean): string {
  const { cls, level, xp } = hero;
  return `<div class="m" data-hero="${cls}" data-total="${life(toFighter(hero))}">${portrait(cls)}<div><div class="row apart"><b>${CLASSES[cls].name}</b><small>Nível ${level}</small></div>
    ${training ? "" : bar(1, "--good", "data-life")}${bar(xp / xpToNext(level), "--xp", "data-xp")}<small class="mut" data-vital>${training ? "Treinando na vila" : ""}</small></div></div>`;
}
const freeSpot = '<button class="free" data-key="free" data-do="open" data-screen="heroes">Espaço livre</button>';

function wingNote(label: string, foe: WingFoe, view: GameView): string {
  const { guardian, inTeam, taken } = guardOf(foe.element, view);
  const { name } = CLASSES[guardian];
  return `<p><small class="mut">${label}</small> ${foe.name}, fraco a ${elementIcon(foe.weak!)} ${ELEMENTS[foe.weak!].name}<small class="${inTeam ? "up" : "down"}">${inTeam ? `${name} protege` : `sem ${name}`} (${taken})</small></p>`;
}

/** O elemento de agora e o da próxima ala, para o jogador se preparar. */
function wingNotes(view: GameView): string {
  const def = huntById(view.hunt.id);
  const { floor } = view.hunt;
  const nextFloor = floor + WING_FLOORS - ((floor - 1) % WING_FLOORS);
  return `<div class="wings-now">${wingNote(view.activity === "training" ? `No andar ${floor}:` : "Agora:", foeOf(def, floor), view)}${wingNote(`No andar ${nextFloor}:`, foeOf(def, nextFloor), view)}</div>`;
}

export const huntDock = (view: GameView): string =>
  `${teamOf(view).map((hero) => heroCard(hero, view.activity === "training")).join("")}${freeSpot.repeat(MAX_TEAM - view.team.length)}${wingNotes(view)}`;

// ---------- vida e onda ----------
const stageOf = ({ floor, stage, waves }: Hud): string => `Andar ${floor} · ${stage >= waves ? "chefe" : `onda ${stage + 1} de ${waves}`}`;

function writeText(target: HTMLElement | null, text: string): void {
  if (target && target.textContent !== text) target.textContent = text;
}

function showLives(lives: Lives): void {
  for (const card of byId("dock").querySelectorAll<HTMLElement>("[data-hero]")) {
    const part = lives[card.dataset.hero as ClassId] ?? 1;
    const total = Number(card.dataset.total);
    card.classList.toggle("fallen", part <= 0);
    card.querySelector<HTMLElement>("[data-life]")?.style.setProperty("--v", `${Math.ceil(part * 100)}%`);
    writeText(card.querySelector("[data-vital]"), part > 0 ? `Vida ${whole(Math.min(total, Math.ceil(total * part)))} de ${whole(total)}` : "Caiu");
  }
}

/** Escreve a vida e a onda da luta encenada; sem ela, as que o servidor mandou. Só mexe no que mudou. */
export function showVitals(view: GameView, staged: Hud | null): void {
  if (view.activity === "training") return;
  writeText(byId("hunt-frame").querySelector("[data-stage]"), staged ? stageOf(staged) : `Andar ${view.hunt.floor} · ${stageName(view.hunt).toLowerCase()}`);
  showLives(staged?.lives ?? livesOf(view));
}

/** `still`: sem a luta desenhada, porque o time treina ou o modo energia está ligado. */
export function renderHunting(store: Store, still: boolean): void {
  const view = store.view!;
  const area = byId("battle-still");
  byId("battle-view").hidden = still;
  area.hidden = !still;
  area.setAttribute("style", backdrop(view.hunt.id));
  if (still) paint(area, view.activity === "training" ? trainingList(view, 1.3) : dungeonNumbers(view));
  paint(byId("hunt-frame"), huntFrame(view));
  paint(byId("hunt-controls"), huntControls(view));
  paint(byId("dock"), huntDock(view));
  renderFeed(byId("feed"));
}
