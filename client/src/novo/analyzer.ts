// Analisador da caçada: quanto ela rende por hora e o que caiu desde a entrada na masmorra.
import { bonusOf } from "../../../shared/buildings.js";
import { xpBoost } from "../../../shared/potions.js";
import type { Hero } from "../../../shared/state.js";
import { earlyXp, xpToNext } from "../../../shared/balance.js";
import { CLASSES, PIECES, type Kind, type Tier } from "../../../shared/catalog.js";
import { MATERIALS, type MaterialId } from "../../../shared/materials.js";
import type { GameView } from "../../../shared/view.js";
import { duration, whole } from "./format.js";
import { art } from "./icons.js";
import { teamOf } from "./live.js";
import { itemIcon } from "./slots.js";
import { materialIcon, portrait, tierName, emptyState, button } from "./ui.js";

const row = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;

function dropped({ tally }: GameView): string {
  const pieces = (tally?.items ?? []).flatMap((tiers, kind) => tiers.map((count, tier) => (count
    ? `<li data-item="${kind}:${tier}">${itemIcon(kind as Kind, tier as Tier)}<span>${PIECES[kind].name} ${tierName(tier as Tier)}</span><b>${whole(count)}</b></li>` : "")));
  const materials = (Object.entries(tally?.materials ?? {}) as [MaterialId, number][])
    .map(([id, count]) => `<li data-material="${id}">${materialIcon(id)}<span>${MATERIALS[id].name}</span><b>${whole(count)}</b></li>`);
  const keys = tally?.keys ? `<li><span>Chave de boss</span><b>${whole(tally.keys)}</b></li>` : "";
  const chests = tally?.chests ? `<li>${art("chest", true)}<span>Baú de boss</span><b>${whole(tally.chests)}</b></li>` : "";
  return chests + pieces.join("") + materials.join("") + keys || "<li>Nada caiu ainda.</li>";
}

/**
 * Dano, XP/h e tempo até o próximo nível de cada herói. O analisador guarda a média do time; a parte de cada um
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
    const rate = seconds ? ((view.tally!.xp / seconds) * ownXp(view, hero)) / boost : 0;
    const left = xpToNext(level) - xp;
    const eta = rate ? duration(Math.ceil(left / rate)) : "—";
    const share = total ? Math.round((damageOf(cls) * 100) / total) : 0;
    return `<tr><th scope="row">${portrait(cls)}${CLASSES[cls].name} <small>${level}</small></th><td>${whole(Math.round(damageOf(cls)))} <small>${share}%</small></td><td>${whole(Math.round(rate * 3600))}</td><td><small>falta ${whole(Math.ceil(left))}</small> ${eta}</td></tr>`;
  });
  return `<table class="hero-rates"><thead><tr><th scope="col">Herói</th><th scope="col">Dano</th><th scope="col">XP/h</th><th scope="col">XP para o próximo nível</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

export function analyzer(view: GameView): string {
  const { tally } = view;
  const seconds = tally?.seconds ?? 0;
  const hourly = (total: number): string => (seconds ? whole(Math.round((total * 3600) / seconds)) : "0");
  if (view.activity === "training") return `<header><h2>Analisador da caçada</h2></header>${emptyState("Sem caçada agora", "Conta quando o grupo entra numa masmorra")}`;
  return `<header><h2>Analisador da caçada</h2>${button("Zerar", "tally", "tally", { size: "small", attrs: 'title="Recomeçar a contagem"' })}</header>
    <dl class="rates">${row("Tempo de caçada", duration(seconds))}${row("Ouro/h", hourly(tally?.gold ?? 0))}${row("Abates/h", hourly(tally?.kills ?? 0))}</dl>
    ${perHero(view)}
    <h3>Itens que caíram</h3><ul class="tally-loot" data-key="loot" tabindex="0" aria-label="Itens que caíram" data-scroll="loot">${dropped(view)}</ul>`;
}
