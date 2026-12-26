// Aba Forja: três peças iguais viram uma da raridade seguinte.
import { KINDS, TIERS, type Kind, type Tier } from "../../../shared/catalog.js";
import { boostCost, FUSE_PIECES, fuseChance, fuseCost, MAX_BOOST, type FuseResult } from "../../../shared/items.js";
import { paint } from "./dom.js";
import { whole } from "./format.js";
import { itemIcon, itemName, say, sendItem, slotButton, stillSlot, type Tab } from "./ui.js";

let kind: Kind = 0;
let tier: Tier = 0;
let boost = 0;
let effect: "" | "ok" | "no" = "";
let onOpen: () => void = () => {};

export function setForgeOpener(open: () => void): void {
  onOpen = open;
}

export function openForgeWith(nextKind: Kind, nextTier: Tier): void {
  kind = nextKind;
  tier = nextTier;
  boost = 0;
  onOpen();
}

const plural = (n: number, one: string, many: string): string => `${whole(n)} ${n === 1 ? one : many}`;

function describe(result: FuseResult | undefined, all: boolean): void {
  if (!result) return say("Fusão feita. Confira suas peças.", "good"); // a resposta se perdeu e veio só o jogo atual
  effect = result.made ? "ok" : "no";
  const next = itemName(kind, (tier + 1) as Tier);
  if (all) say(`${plural(result.made, "fusão deu certo", "fusões deram certo")} e ${plural(result.failed, "falhou", "falharam")}. Custou ${whole(result.spent)} de ouro.`, result.made ? "good" : "bad");
  else if (result.made) say(`Deu certo! ${next} foi para a mochila.`, "good");
  else say("Falhou. Você perdeu 1 peça, e a próxima chance subiu 10 pontos.", "bad");
}

export const forgeTab: Tab = {
  render(root, store) {
    const view = store.view!;
    const owned = view.bag[kind][tier];
    const cost = fuseCost(tier);
    const missing = owned < FUSE_PIECES ? `Faltam ${FUSE_PIECES - owned} para fundir.` : view.gold < cost ? "Falta ouro." : view.essence < boostCost(tier, boost) ? "Falta essência para este reforço." : "";
    const pity = view.pity[tier];
    paint(root, `<div class="grid six">${KINDS.map((_, k) => slotButton(k as Kind, tier, view.bag[k][tier], k === kind, "kind")).join("")}</div>
      <div class="row" role="group" aria-label="Raridade">${TIERS.filter((t) => t.fuse).map((t, i) => `<button class="tag" style="--c:${t.color}" data-key="tier-${i}" data-do="tier" data-tier="${i}" aria-pressed="${i === tier}">${t.name}</button>`).join("")}</div>
      <div class="fuse ${effect}">${[0, 1, 2].map((i) => `<span class="slot" style="--c:${TIERS[tier].color}">${owned > i ? itemIcon(kind, tier) : ""}</span>`).join("")}<span class="arrow" aria-hidden="true">›</span>${stillSlot(kind, (tier + 1) as Tier)}</div>
      <p><span class="chance">${fuseChance(view, tier, boost)}%</span> de virar ${TIERS[tier + 1].name}${pity ? `, já com +${pity} pelas falhas` : ""}. Custa ${whole(cost)} de ouro.</p>
      <div class="row" role="group" aria-label="Reforço com essência"><span>Essência:</span>${Array.from({ length: MAX_BOOST + 1 }, (_, i) => `<button class="btn ${i === boost ? "go" : ""}" data-key="boost-${i}" data-do="boost" data-boost="${i}" aria-pressed="${i === boost}">${i ? `+${i * 5}% (${whole(boostCost(tier, i))})` : "sem"}</button>`).join("")}</div>
      <div class="row"><button class="btn go" data-key="fuse" data-do="fuse" ${missing ? "disabled" : ""}>Fundir 3</button>
        <button class="btn" data-key="fuseall" data-do="fuseall" ${missing || boost ? "disabled" : ""}>Fundir tudo que der</button><span>${missing}</span></div>
      <p class="mut">Se falhar, você perde 1 das 3 peças. “Fundir tudo” não usa essência.</p>`);
    effect = "";
  },
  async handle(action, data, store) {
    if (action === "kind") kind = Number(data.kind) as Kind;
    else if (action === "tier") {
      tier = Number(data.tier) as Tier;
      boost = 0;
    } else if (action === "boost") boost = Number(data.boost);
    else if (action === "fuse" || action === "fuseall") {
      const all = action === "fuseall";
      const pieces = all ? "todas as peças que der" : "3 peças";
      const done = await sendItem(store, "/fuse", tier, `Fundir ${pieces} de ${itemName(kind, tier)}? A chance é de ${fuseChance(store.view!, tier, boost)}%.`, { kind, boost, all });
      if (done) describe(done.result, all);
    }
  },
};
