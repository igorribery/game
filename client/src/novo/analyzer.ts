// Analisador da caçada: quanto ela rende por hora e o que caiu, com o valor de venda na Loja.
import { xpToNext } from "../../../shared/balance.js";
import { CLASS_IDS, CLASSES, PIECES, type ClassId, type Kind, type Tier } from "../../../shared/catalog.js";
import { huntById } from "../../../shared/dungeons.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { lootValue, materialPrice, piecePrice } from "../../../shared/prices.js";
import type { GameView } from "../../../shared/view.js";
import { duration, shares, whole } from "./format.js";
import { art, keyIcon } from "./icons.js";
import { itemIcon } from "./slots.js";
import { materialIcon, portrait, tierName, emptyState, button } from "./ui.js";

/** O total e, embaixo, o ritmo por hora. */
const row = (label: string, value: string, hourly = "", tip = ""): string =>
  `<div${tip && ` title="${tip}"`}><dt>${label}</dt><dd>${value}${hourly && ` <small>${hourly}/h</small>`}</dd></div>`;

/** O que a Loja paga por tudo da linha. */
const sells = (gold: number): string => `<span class="worth" title="Valor de venda na Loja">${art("gold", true)}${whole(gold)}</span>`;

/** O ouro e as chaves vêm primeiro. A contagem recomeça ao trocar de masmorra, então todas as chaves são da atual. */
function dropped({ tally, hunt }: GameView): string {
  const pieces = (tally?.items ?? []).flatMap((tiers, kind) => tiers.map((count, tier) => (count
    ? `<li data-item="${kind}:${tier}">${itemIcon(kind as Kind, tier as Tier)}<span>${PIECES[kind].name} ${tierName(tier as Tier)}</span><b>${whole(count)}</b>${sells(count * piecePrice(kind, tier as Tier))}</li>` : "")));
  const materials = (Object.entries(tally?.materials ?? {}) as [MaterialId, number][])
    .map(([id, count]) => `<li data-material="${id}">${materialIcon(id)}<span>${MATERIALS[id].name}</span><b>${whole(count)}</b>${sells(count * materialPrice(id))}</li>`);
  const gold = tally && tally.gold >= 1 ? `<li>${art("gold")}<span>Ouro</span><b>${whole(tally.gold)}</b></li>` : "";
  const keys = tally?.keys ? `<li>${keyIcon(huntById(hunt.id).wings[0][1])}<span>Chave de boss</span><b>${whole(tally.keys)}</b></li>` : "";
  const chests = tally?.chests ? `<li>${art("chest")}<span>Baús</span><b>${whole(tally.chests)}</b></li>` : "";
  return gold + keys + chests + pieces.join("") + materials.join("") || "<li>Nada caiu ainda.</li>";
}

/** Quem está no time, na ordem da fila, e depois quem já lutou nesta contagem e saiu. */
function counted({ team, tally }: GameView): ClassId[] {
  const left = CLASS_IDS.filter((cls) => !team.includes(cls) && (tally?.heroes?.[cls] || tally?.damage?.[cls]));
  return [...team, ...left];
}
/** Uma contagem de antes da parte de cada herói só tem a média do time. */
const shareOf = ({ tally, team }: GameView, cls: ClassId): { seconds: number; xp: number } =>
  tally?.heroes?.[cls] ?? (tally && !tally.heroes && team.includes(cls) ? { seconds: tally.seconds, xp: tally.xp } : { seconds: 0, xp: 0 });
const teamXp = (view: GameView): number => counted(view).reduce((sum, cls) => sum + shareOf(view, cls).xp, 0);

/** Dano, XP ganha, XP/h e tempo até o próximo nível de cada herói. O ritmo conta só o tempo em que ele lutou. */
function perHero(view: GameView): string {
  const all = counted(view);
  const damageOf = (cls: ClassId): number => view.tally?.damage?.[cls] ?? 0;
  const parts = shares(all.map(damageOf));
  const rows = all.map((cls, i) => {
    const { level, xp } = view.heroes.find((hero) => hero.cls === cls)!;
    const { seconds, xp: gained } = shareOf(view, cls);
    const rate = seconds ? gained / seconds : 0;
    const left = xpToNext(level) - xp;
    const next = view.team.includes(cls) ? `<small>falta ${whole(Math.ceil(left))}</small> ${rate ? duration(Math.ceil(left / rate)) : "—"}` : "<small>Fora do time</small>";
    return `<tr><th scope="row">${portrait(cls)}${CLASSES[cls].name} <small>${level}</small></th><td>${whole(Math.round(damageOf(cls)))} <small>${parts[i]}%</small></td><td>${whole(Math.round(gained))}</td><td>${whole(Math.round(rate * 3600))}</td><td>${next}</td></tr>`;
  });
  return `<table class="hero-rates"><thead><tr><th scope="col">Herói</th><th scope="col">Dano</th><th scope="col">XP ganha</th><th scope="col">XP/h</th><th scope="col">Próximo nível</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

export function analyzer(view: GameView): string {
  const { tally } = view;
  const seconds = tally?.seconds ?? 0;
  const gold = tally?.gold ?? 0, loot = tally ? lootValue(tally) : 0;
  const box = (label: string, total: number, tip = ""): string => row(label, whole(total), whole(seconds ? Math.round((total * 3600) / seconds) : 0), tip);
  if (view.activity !== "dungeon") return `<header><h2>Analisador da caçada</h2></header>${emptyState("Sem caçada agora")}`;
  return `<header><h2>Analisador da caçada</h2>${button("Zerar", "tally", "tally", { size: "small", attrs: 'title="Recomeçar a contagem"' })}</header>
    <dl class="rates">${row("Tempo", duration(seconds))}${box("Abates", tally?.kills ?? 0)}${box("XP", teamXp(view), "XP somada de todos que lutaram")}${box("Ouro", gold)}${box("Loot", loot, "O que caiu, pelo preço de venda na Loja. O que está nos baús fechados não conta.")}${box("Total", gold + loot, "Ouro mais loot")}</dl>
    ${perHero(view)}
    <h3>Itens que caíram</h3><ul class="tally-loot" data-key="loot" tabindex="0" aria-label="Itens que caíram" data-scroll="loot">${dropped(view)}</ul>`;
}
