// Aba Mochila: pilhas de peças, com equipar, vender e desmontar.
import { CLASSES, KINDS, TIERS, type ClassId, type Kind, type Tier } from "../../../shared/catalog.js";
import { slotsOf } from "../../../shared/items.js";
import type { GameView } from "../../../shared/view.js";
import { byId, paint } from "./dom.js";
import { openForgeWith } from "./forge.js";
import { decimal, whole } from "./format.js";
import type { Store } from "./store.js";
import { itemName, say, send, sendItem, slotButton, stillSlot, tierTag, type Tab } from "./ui.js";

let selected: { kind: Kind; tier: Tier } | null = null;
let count = 1;

const stacks = (bag: number[][]): { kind: Kind; tier: Tier; owned: number }[] =>
  bag.flatMap((tiers, kind) => tiers.map((owned, tier) => ({ kind: kind as Kind, tier: tier as Tier, owned })))
    .filter((stack) => stack.owned > 0)
    .sort((a, b) => b.tier - a.tier || a.kind - b.kind);

const clampCount = (owned: number): number => Math.max(1, Math.min(owned, Math.floor(count) || 1));
const sellLabel = (tier: Tier, amount: number): string => `Vender por ${whole(TIERS[tier].sell * amount)} de ouro`;
const meltLabel = (tier: Tier, amount: number): string => `Desmontar: ${whole(TIERS[tier].melt * amount)} de essência`;

function equipButtons({ heroes }: GameView, kind: Kind, tier: Tier): string {
  return heroes.filter((hero) => slotsOf(hero.cls).includes(kind)).map((hero) => {
    const worn = hero.gear[kind] ?? 0;
    return `<button class="btn" data-key="equip-${hero.cls}" data-do="equip" data-cls="${hero.cls}" ${worn === tier ? "disabled" : ""}>${CLASSES[hero.cls].name}: usa ${TIERS[worn].name}</button>`;
  }).join("");
}

function details(view: GameView, kind: Kind, tier: Tier, owned: number): string {
  const amount = clampCount(owned);
  return `<div class="hero"><div>${stillSlot(kind, tier)}</div><div class="info"><h3>${KINDS[kind]}</h3>
      <p>${tierTag(tier)} ${kind < 3 ? "Dano" : "Defesa"} ×${decimal(TIERS[tier].power)}. Você tem ${whole(owned)}.</p></div></div>
    <div><b>Equipar em</b><div class="row">${equipButtons(view, kind, tier) || "Nenhum herói seu usa esta peça."}</div></div>
    <div class="row"><label class="row" for="count">Quantidade</label><input id="count" class="count" data-key="count" type="number" inputmode="numeric" min="1" max="${owned}" value="${amount}">
      <button class="btn" data-key="all" data-do="all">Todas</button></div>
    <div class="row"><button class="btn" id="sell" data-key="sell" data-do="sell">${sellLabel(tier, amount)}</button>
      <button class="btn" id="melt" data-key="melt" data-do="melt">${meltLabel(tier, amount)}</button>
      ${TIERS[tier].fuse ? '<button class="btn go" data-key="forge" data-do="forge">Levar à forja</button>' : ""}</div>`;
}

export const bagTab: Tab = {
  render(root, store) {
    const view = store.view!;
    const owned = stacks(view.bag);
    const current = owned.find((s) => s.kind === selected?.kind && s.tier === selected.tier) ;
    selected = current ?? null;
    if (!owned.length) {
      paint(root, "<p>A mochila está vazia. O primeiro item cai até o décimo monstro derrotado.</p>");
      return;
    }
    // Nada é escolhido sozinho: um clique repetido em "Vender" não pode cair em outra peça.
    paint(root, `<div class="grid">${owned.map((s) => slotButton(s.kind, s.tier, s.owned, s === current, "pick")).join("")}</div>
      ${current ? details(view, current.kind, current.tier, current.owned) : "<p>Escolha uma peça para equipar, vender ou desmontar.</p>"}
      <button class="btn go" data-key="best" data-do="best">Equipar os melhores</button>`);
  },
  async handle(action, data, store) {
    if (action === "pick") {
      selected = { kind: Number(data.kind) as Kind, tier: Number(data.tier) as Tier };
      count = 1;
      return;
    }
    if (action === "best") {
      if (await send(store, "/equip", { best: true })) say("Cada herói está com as melhores peças.", "good");
      return;
    }
    if (!selected) return;
    const { kind, tier } = selected;
    const owned = store.view!.bag[kind][tier];
    const amount = clampCount(owned);
    const what = `${whole(amount)}× ${itemName(kind, tier)}`;
    if (action === "all") count = owned;
    else if (action === "forge") openForgeWith(kind, tier);
    else if (action === "equip") {
      if (await send(store, "/equip", { cls: data.cls, kind, tier })) say(`${CLASSES[data.cls as ClassId].name} equipou ${itemName(kind, tier)}.`, "good");
    } else if (action === "sell") {
      const done = await sendItem(store, "/sell", tier, `Vender ${what} por ${whole(TIERS[tier].sell * amount)} de ouro?`, { kind, count: amount });
      if (done) finish(`Vendeu ${what}.`);
    } else if (action === "melt") {
      const done = await sendItem(store, "/melt", tier, `Desmontar ${what} em ${whole(TIERS[tier].melt * amount)} de essência?`, { kind, count: amount });
      if (done) finish(`Desmontou ${what}.`);
    }
  },
  input(key, value, store) {
    if (key !== "count" || !selected) return;
    count = Number(value);
    // Só os rótulos mudam: redesenhar tudo tiraria o cursor do campo.
    const amount = clampCount(store.view!.bag[selected.kind][selected.tier]);
    byId("sell").textContent = sellLabel(selected.tier, amount);
    byId("melt").textContent = meltLabel(selected.tier, amount);
  },
};

function finish(text: string): void {
  count = 1;
  say(text, "good");
}
