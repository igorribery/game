// Os baús dos bosses: guardados no inventário, a ficha com as chances e a janela com o que veio.
import { CLASSES, PIECES, TIERS, type Kind, type Tier } from "../../../shared/catalog.js";
import { chestOdds, foundIn, invokedBy, type ClosedChest } from "../../../shared/chests.js";
import { DIFFICULTIES } from "../../../shared/bosses.js";
import { huntById, MONSTERS } from "../../../shared/dungeons.js";
import type { ChestSource, Report } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { rarityRows } from "./boss-chest.js";
import { heroIn } from "./classes.js";
import { byId } from "./dom.js";
import { whole } from "./format.js";
import { art } from "./icons.js";
import { pieceHead, pieceStats } from "./piece-info.js";
import { stillSlot } from "./slots.js";
import type { Store } from "./store.js";
import { button, openDialog, say, send, tags, tierName } from "./ui.js";

type Piece = { kind: Kind; tier: Tier };
/** Depois desta, as peças entram juntas, para a lista grande não demorar. */
const LAST_DELAYED = 20;

export const sameChest = (a: ClosedChest, b: ClosedChest): boolean => a.from === b.from && a.level === b.level;
const countOf = ({ bossChests }: GameView, chest: ClosedChest): number => bossChests.filter((one) => sameChest(one, chest)).length;

/** Ex.: "Ignivar (Fácil)", "Esgoto (boss)" ou "Esgoto (chefe)". */
export function sourceName(from: ChestSource): string {
  const invoked = invokedBy(from);
  if (invoked) return `${MONSTERS[invoked.boss]} (${DIFFICULTIES[invoked.difficulty].name})`;
  const { hunt, captain } = foundIn(from);
  return `${huntById(hunt).name} (${captain ? "chefe" : "boss"})`;
}

/** Um espaço por tipo de baú, na frente das peças. */
export function chestSlots(view: GameView, picked: ClosedChest | null): string {
  const kinds = view.bossChests.filter((chest, i, all) => all.findIndex((one) => sameChest(one, chest)) === i);
  return kinds.map((chest) => {
    const { from, level } = chest, count = countOf(view, chest);
    const name = `Baú do nível ${level}: ${sourceName(from)}`;
    return `<button class="slot boss-chest" data-key="chest-${from}-${level}" data-do="pick-chest" data-from="${from}" data-level="${level}" aria-pressed="${!!picked && sameChest(picked, chest)}"
      title="${name}" aria-label="${name}, ${whole(count)} para abrir">${art("chest")}<b class="l">${level}</b><b class="n">${whole(count)}</b></button>`;
  }).join("");
}

/** O painel do baú escolhido. "Abrir todos" vale para todos os guardados, de qualquer boss. */
export function chestSheet(view: GameView, chest: ClosedChest): string {
  const total = view.bossChests.length;
  return `<div class="piece-head">${art("chest")}<div><b>Baú do nível ${chest.level}</b><br><span class="tag">${sourceName(chest.from)}</span> <span class="tag">1 peça</span> <span class="tag">Guardados: ${whole(countOf(view, chest))}</span></div></div>
    <ul class="chest-odds">${rarityRows(chestOdds(chest.from))}</ul>
    ${button(`${art("chest", true)}Abrir`, "open-chest", "open-chest", { kind: "main", wide: true, attrs: "data-main" })}${total > 1 ? button(allLabel(total), "open-chests", "open-chests", { wide: true }) : ""}`;
}
const allLabel = (total: number): string => `Abrir todos (${whole(total)})`;

/** Uma peça só mostra a ficha inteira, comparada com a que o herói usa. Várias viram lista. */
export function lootBody(view: GameView, pieces: readonly Piece[]): string {
  if (pieces.length > 1) {
    return `<ul class="won">${pieces.map(({ kind, tier }, i) => `<li style="--n:${Math.min(i, LAST_DELAYED)}">${stillSlot(kind, tier)}<div><b>${PIECES[kind].name}</b><br>${tierName(tier)} · nível ${PIECES[kind].level} · ${CLASSES[PIECES[kind].cls].name}</div></li>`).join("")}</ul>`;
  }
  const [{ kind, tier }] = pieces;
  const { cls } = PIECES[kind];
  const hero = heroIn(view, cls);
  return `${pieceHead(kind, tier, `<br><span class="tag">Só ${CLASSES[cls].name}</span>`)}${pieceStats({ kind, tier }, hero)}${hero ? tags(`Comparado com o que ${CLASSES[cls].name} usa`) : ""}`;
}

/** Abre um baú, ou todos quando `chest` é nulo, e mostra o que veio. */
export async function handleChest(store: Store, chest: ClosedChest | null): Promise<void> {
  const answer = await send(store, "/open", chest ?? { all: true });
  if (!answer?.result) return; // o pedido repetido não traz as peças de novo
  const view = store.view!, pieces = answer.result as Piece[], left = view.bossChests.length;
  byId("loot-title").textContent = pieces.length === 1 ? `Você ganhou: ${TIERS[pieces[0].tier].name}` : `Você ganhou ${whole(pieces.length)} peças`;
  byId("loot-body").innerHTML = lootBody(view, pieces);
  byId("loot-all").hidden = !left;
  byId("loot-all").textContent = left === 1 ? "Abrir o que falta" : allLabel(left);
  const dialog = byId<HTMLDialogElement>("loot");
  if (!dialog.open) openDialog(dialog);
}

export function setupLoot(store: Store): void {
  byId("loot-all").addEventListener("click", () => void handleChest(store, null));
}

let announced: Report | null = null;
/** Avisa na hora em que o boss ou o chefe deixa um baú. Quem estava fora vê no resumo da volta. */
export function announceChests(report: Report | null): void {
  if (!report || report === announced) return;
  announced = report;
  const wands = Object.values(report.wandChests).reduce<number>((sum, count) => sum + count!, 0);
  if (wands) say("Você ganhou um baú de varinhas. Abra no Inventário e escolha as suas.", "good");
  else if (report.chests.length) say(`Você ganhou um baú: ${report.chests.map(sourceName).join(", ")}. Abra no Inventário.`, "good");
}
