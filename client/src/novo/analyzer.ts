// Analisador da caçada: quanto ela rende por hora e o que caiu desde a entrada na masmorra, com o valor de venda na Loja.
import { bonusOf } from "../../../shared/buildings.js";
import { xpBoost } from "../../../shared/potions.js";
import type { Hero } from "../../../shared/state.js";
import { earlyXp, xpToNext } from "../../../shared/balance.js";
import { CLASSES, PIECES, type Kind, type Tier } from "../../../shared/catalog.js";
import { huntById } from "../../../shared/dungeons.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import { lootValue, materialPrice, piecePrice } from "../../../shared/prices.js";
import type { GameView } from "../../../shared/view.js";
import { duration, whole } from "./format.js";
import { art, keyIcon } from "./icons.js";
import { teamOf } from "./live.js";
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

/**
 * Dano, XP ganha, XP/h e tempo até o próximo nível de cada herói. O analisador guarda a média do time; a parte de cada um
 * é a média vezes o bônus de XP dele (o do nível, antes do 16, o da poção e o das Masmorras) sobre o bônus médio.
 */
const ownXp = (view: GameView, { level, buffs }: Hero): number => earlyXp(level) * xpBoost(buffs, bonusOf(view, "gate"));
function perHero(view: GameView): string {
  const team = teamOf(view);
  const boost = team.reduce((sum, hero) => sum + ownXp(view, hero), 0) / team.length;
  const seconds = view.tally?.seconds ?? 0;
  const damageOf = (cls: (typeof team)[number]["cls"]): number => view.tally?.damage?.[cls] ?? 0;
  const total = team.reduce((sum, { cls }) => sum + damageOf(cls), 0);
  const rows = team.map((hero) => {
    const { cls, level, xp } = hero;
    const gained = ((view.tally?.xp ?? 0) * ownXp(view, hero)) / boost;
    const rate = seconds ? gained / seconds : 0;
    const left = xpToNext(level) - xp;
    const eta = rate ? duration(Math.ceil(left / rate)) : "—";
    const share = total ? Math.round((damageOf(cls) * 100) / total) : 0;
    return `<tr><th scope="row">${portrait(cls)}${CLASSES[cls].name} <small>${level}</small></th><td>${whole(Math.round(damageOf(cls)))} <small>${share}%</small></td><td>${whole(Math.round(gained))}</td><td>${whole(Math.round(rate * 3600))}</td><td><small>falta ${whole(Math.ceil(left))}</small> ${eta}</td></tr>`;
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
    <dl class="rates">${row("Tempo", duration(seconds))}${box("Abates", tally?.kills ?? 0)}${box("XP", (tally?.xp ?? 0) * view.team.length, "XP somada dos heróis do time")}${box("Ouro", gold)}${box("Loot", loot, "O que caiu, pelo preço de venda na Loja. O que está nos baús fechados não conta.")}${box("Total", gold + loot, "Ouro mais loot")}</dl>
    ${perHero(view)}
    <h3>Itens que caíram</h3><ul class="tally-loot" data-key="loot" tabindex="0" aria-label="Itens que caíram" data-scroll="loot">${dropped(view)}</ul>`;
}
