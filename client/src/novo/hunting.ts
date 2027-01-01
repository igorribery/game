// Tela Caçada: os quadros sobre a luta, os heróis embaixo dela e, ao lado, o inventário e o analisador.
import { MAX_TEAM } from "../../../shared/catalog.js";
import { FLOORS, huntById, powerOn } from "../../../shared/dungeons.js";
import { elixirFor, FALLS_TO_RETREAT, openFloor } from "../../../shared/state.js";
import { whole } from "./format.js";
import type { GameView } from "../../../shared/view.js";
import { foeNow } from "../../../shared/bosses.js";
import { BOSS_STAGE } from "../../../shared/waves.js";
import type { Hud, Shown } from "./battle.js";
import { byId, paint } from "./dom.js";
import { analyzer } from "./analyzer.js";
import { bossAnalyzer } from "./boss-analyzer.js";
import { backdrop } from "./foes.js";
import { huntBag } from "./hunt-bag.js";
import { heroCard, showHeroes, writeText } from "./hunt-heroes.js";
import { floorMap } from "./floor-map.js";
import { gateScene } from "./gate-scene.js";
import { hasHeavyAir } from "./hunts.js";
import { gradeFor } from "./air-warning.js";
import { art, flask, orderIcon } from "./icons.js";
import { AIR_LOSS } from "./potion-info.js";
import { dungeonNumbers, livesOf, stageName, teamOf, trainingList } from "./live.js";
import type { Store } from "./store.js";
import { toggle, tags, button, type ButtonLook } from "./ui.js";

/** A luta toma a largura toda e o inventário some. */
let wide = false;
export function toggleWide(): void {
  wide = !wide;
}

// ---------- quadros ----------
function floorNote({ floor, home, locked, wins, need, falls, challenge, repeat, summon }: GameView["hunt"]): string {
  if (summon) return "Luta com um chefe. A invocação só é gasta se vencer.";
  if (challenge) return `Luta com o boss. ${repeat ? "O time repete até acabarem as chaves." : `Depois dela, o time volta ao andar ${FLOORS}.`}`;
  const progress = locked && floor === home ? `O grupo fica no andar ${home}.` : need > 1 ? `O grupo desceu. ${wins} de ${need} chefes para subir.` : floor === FLOORS ? "Último andar." : "Vença o chefe para subir.";
  return falls ? `${progress} Caiu ${falls} de ${FALLS_TO_RETREAT} vezes seguidas.` : progress;
}

export function huntFrame(view: GameView): string {
  const { hunt, activity } = view;
  if (activity === "idle") return "";
  if (activity === "training") return `<h3>O time está treinando</h3>${tags("Maestrias sobem", "Sem XP, ouro nem itens")}`;
  const def = huntById(hunt.id);
  const noAir = hasHeavyAir(def) && !hunt.shielded;
  if (hunt.summon) return `<h3>${foeNow(hunt).name}</h3><p data-stage></p><small>${floorNote(hunt)}</small>`;
  return `<h3>${def.name}</h3><p data-stage></p><small>${floorNote(hunt)}${hunt.challenge ? "" : ` Aberto até o andar ${openFloor(view, hunt.id)}.`}</small>
    ${noAir ? `<p class="need">Sem elixir para o andar ${hunt.floor}: ${AIR_LOSS}</p>` : ""}`;
}

/** A visão com a caçada encenada, para o mapa e o texto do quadro andarem junto com a cena, também na entrada e na saída do boss. */
export function onScene(view: GameView, staged: Shown | null): GameView {
  if (!staged || view.activity === "training") return view;
  const { id } = staged.hunt;
  const cleared = Math.max(view.cleared[id] ?? 0, staged.beaten);
  return { ...view, hunt: { ...staged.hunt, floor: staged.pin }, cleared: { ...view.cleared, [id]: cleared } };
}

/** A luta com um chefe acabou, ou o jogador saiu dela, e o time não tem caçada para onde voltar. */
export const leftChief = (before: GameView | null, now: GameView): boolean =>
  before?.activity === "dungeon" && !!before.hunt.summon && now.activity === "training";

/** A cena já voltou do boss e o servidor ainda não contou o fim da luta. */
export const isPastBoss = (view: GameView, staged: Shown | null): boolean =>
  staged !== null && view.activity === "dungeon" && view.hunt.challenge && !staged.hunt.challenge;

/** O botão do elixir diz o que importa: as doses que restam ou o dano que se perde sem uma. */
function elixirButton({ hunt, elixirs, autoElixir }: GameView): string {
  const def = huntById(hunt.id);
  const grade = elixirFor(elixirs, powerOn(def, hunt.floor));
  const doses = grade === null ? 0 : elixirs[grade];
  const state = !doses ? "Sem elixir" : autoElixir ? `Elixir: ${whole(doses)} doses` : hunt.shielded ? "Elixir: desligado" : "Desligado";
  const loss = hunt.shielded ? "" : ` · <b class="loss">−20%</b>`;
  // Sem dose não há o que ligar: o botão apaga, mesmo com o automático ligado.
  return toggle(autoElixir && doses > 0, `${flask(null, "elixir", grade ?? gradeFor(def, hunt.floor))}${state}${loss}`, "auto-elixir", "auto-elixir", `data-on="${!autoElixir}" title="${doses ? "Ligado, o time bebe sozinho uma dose do Elixir de Proteção por andar" : "Sem Elixir de Proteção para este andar. Crie na Alquimia."}"`, { off: !doses });
}

/** Trava o andar. Na luta com o boss dá lugar ao Repetir, que gasta uma chave por luta até acabarem. */
function stayButton({ hunt, keys }: GameView, frozen: boolean): string {
  if (hunt.challenge) {
    const left = keys[hunt.id] ?? 0, count = `${whole(left)} ${left === 1 ? "chave" : "chaves"}`;
    return toggle(hunt.repeat === true, `${orderIcon("repeat")}Repetir: ${count}`, "repeat", "repeat", `title="${hunt.repeat ? "Ligado: cada luta gasta uma chave, até acabarem" : "Desligado: só esta luta"}"`);
  }
  const label = hunt.locked ? `Travado no andar ${hunt.home}` : "Ficar neste andar";
  return toggle(hunt.locked, `${orderIcon(hunt.locked ? "locked" : "unlocked")}${hunt.locked ? "Travado" : "Travar"}`, "lock", "lock", `title="${label}"${hunt.locked ? ` aria-label="${label}"` : ""}`, { off: frozen });
}

/** `frozen`: no servidor a luta com o boss ainda não acabou, e uma ordem agora perderia a chave. */
export function huntControls(view: GameView, frozen = false): string {
  const { hunt, activity } = view;
  const order = (action: string, label: string, look: ButtonLook = {}) => button(label, action, action, look);
  const size = toggle(wide, wide ? `${orderIcon("narrow")}Reduzir` : `${orderIcon("widen")}Expandir`, "widen", "widen", 'title="Mostrar a luta na largura toda, sem o inventário"');
  // Na vila os botões ficam no meio da cena, junto da entrada da masmorra.
  if (activity === "idle") return "";
  if (activity === "training") return size + order("return", `${art("dungeon")}Entrar: ${huntById(hunt.id).name}`, { kind: "main" }) + order("change", `${art("dungeon")}Escolher outra masmorra`);
  if (hunt.summon) return `${size}${order("train", `${orderIcon("leave")}Sair`, { kind: "danger", attrs: 'title="Sair da luta"' })}`;
  const cost = hunt.challenge ? ": a chave desta luta se perde" : "";
  const air = hasHeavyAir(huntById(hunt.id)) ? elixirButton(view) : "";
  // O mapa vem depois dos botões: toma uma linha inteira, embaixo deles.
  return `${size}
    ${stayButton(view, frozen)}
    ${order("change", `${art("dungeon")}Trocar de masmorra`)}${air}${order("train", `${orderIcon("leave")}Sair`, { kind: "danger", attrs: `title="Sair da masmorra${cost}"` })}
    ${floorMap(view, huntById(hunt.id), hunt.challenge ? "boss" : hunt.floor, { frozen })}`;
}

// ---------- painéis ----------
const freeSpot = '<button class="free" data-key="free" data-do="open" data-screen="depot">Espaço livre</button>';

/** Abaixo disto a tela tem uma coluna só. */
export const ONE_COLUMN = "(max-width:1099px)";

/** Na ordem da fila: o primeiro, que vai na frente, fica à esquerda (ou no alto, em uma coluna). */
export function huntDock(view: GameView): string {
  const stacked = globalThis.matchMedia?.(ONE_COLUMN).matches ?? false;
  const cards = teamOf(view).map((hero, rank) => heroCard(hero, view.activity, rank, view.team.length, stacked));
  const free = freeSpot.repeat(MAX_TEAM - view.team.length);
  return cards.join("") + free;
}

// ---------- vida, recargas e onda ----------
const stageOf = ({ floor, stage, waves }: Hud): string =>
  stage === BOSS_STAGE ? "Boss" : `Andar ${floor} de ${FLOORS} · ${stage >= waves ? "chefe" : `onda ${stage + 1} de ${waves}`}`;

function paintFrame(view: GameView, staged: Shown | null): void {
  const seen = onScene(view, staged);
  paint(byId("hunt-frame"), huntFrame(seen));
  paint(byId("hunt-controls"), huntControls(seen, isPastBoss(view, staged)));
}

/** Na luta com um boss ou chefe o analisador conta aquela luta; no resto, a caçada inteira. */
function paintAnalyzer(view: GameView, staged: Shown | null): void {
  const seen = onScene(view, staged);
  paint(byId("analyzer"), seen.activity === "dungeon" && seen.hunt.challenge ? bossAnalyzer(seen, staged?.duel ?? null) : analyzer(seen));
}

/** Escreve a vida, as recargas e a onda da luta encenada; sem ela, as que o servidor mandou. Só mexe no que mudou. */
export function showVitals(view: GameView, staged: Shown | null): void {
  if (view.activity !== "dungeon") return;
  if (staged) {
    paintFrame(view, staged); // antes do texto da onda, que é escrito dentro do quadro
    paintAnalyzer(view, staged);
  }
  writeText(byId("hunt-frame").querySelector("[data-stage]"), staged ? stageOf(staged) : view.hunt.challenge ? "Boss" : `Andar ${view.hunt.floor} de ${FLOORS} · ${stageName(view.hunt).toLowerCase()}`);
  showHeroes(byId("dock"), staged?.lives ?? livesOf(view), staged?.waits, staged?.mutes);
}

/** `still`: sem a luta desenhada, porque o time treina ou o modo energia está ligado. */
export function renderHunting(store: Store, still: boolean, staged: Shown | null): void {
  const view = store.view!;
  const area = byId("battle-still");
  byId("battle").classList.toggle("wide", wide && view.activity !== "idle");
  byId("battle-view").hidden = still;
  area.hidden = !still;
  area.setAttribute("style", backdrop(view.hunt.id));
  if (still) paint(area, view.activity === "training" ? trainingList(view, 1.3) : view.activity === "idle" ? gateScene(view) : dungeonNumbers(view));
  paintFrame(view, still ? null : staged);
  paint(byId("dock"), huntDock(view));
  huntBag(byId("hunt-bag"), view);
  paintAnalyzer(view, still ? null : staged);
}
