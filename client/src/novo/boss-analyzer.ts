// Analisador da luta com um boss ou chefe: uma luta só, contada golpe a golpe enquanto ela acontece.
import { BOSS_WORTH } from "../../../shared/advance.js";
import { mob } from "../../../shared/balance.js";
import { FURY } from "../../../shared/boss-skills.js";
import { DIFFICULTIES, foeNow, paysInFull, prizeOf } from "../../../shared/bosses.js";
import { CLASSES } from "../../../shared/catalog.js";
import { bossEssence, FLOORS, HUNT_TYPES, huntById, powerOn } from "../../../shared/dungeons.js";
import { MATERIALS } from "../../../shared/materials.js";
import { payOf } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import type { Duel } from "./battle.js";
import { percent, whole } from "./format.js";
import { art } from "./icons.js";
import { teamOf } from "./live.js";
import { bar, materialIcon, portrait, tags } from "./ui.js";

/** Antes disto a média ainda oscila demais para prever o fim. */
const SETTLED_SECONDS = 10;
const NOTHING = "—";

/** Minutos e segundos: em uma luta curta, cada segundo conta. */
export function clock(seconds: number): string {
  const all = Math.max(0, Math.floor(seconds));
  return `${Math.floor(all / 60)}:${String(all % 60).padStart(2, "0")}`;
}

const box = (label: string, value: string, tip: string, mood = ""): string => `<div title="${tip}"><dt>${label}</dt><dd${mood && ` class="${mood}"`}>${value}</dd></div>`;

/** Segundos até o boss cair, se o time mantiver o ritmo. Nulo enquanto não dá para prever. */
export function timeLeft({ seconds, hp, max }: Duel): number | null {
  const lost = max - hp;
  return seconds < SETTLED_SECONDS || lost <= 0 ? null : (hp * seconds) / lost;
}

function numbers(duel: Duel): string {
  const { seconds, hp, max, heroes } = duel;
  const dealt = Object.values(heroes).reduce((sum, { damage }) => sum + damage, 0);
  const left = timeLeft(duel);
  const fury = FURY.after - seconds;
  return `<dl class="rates duel">${box("Tempo", clock(seconds), "Desde o primeiro golpe")}
    ${box("Dano/s", seconds >= 1 ? whole(dealt / seconds) : NOTHING, "Dano do time por segundo, na média da luta")}
    ${box("Cai em", left === null ? NOTHING : clock(left), "Previsão, no ritmo de dano até agora")}
    ${box(fury > 0 ? "Fúria em" : "Fúria", fury > 0 ? clock(fury) : "Ativa", "Na fúria, o golpe do boss cresce sem parar", fury > 0 ? "" : "down")}</dl>
    <div class="duel-life"><div class="row apart"><span>Vida do boss</span><b>${whole(hp)} de ${whole(max)} · ${percent(hp / max)}</b></div>${bar(hp / max, "--bad")}</div>`;
}

function perHero(view: GameView, duel: Duel): string {
  const team = teamOf(view);
  const of = (cls: (typeof team)[number]["cls"]) => duel.heroes[cls] ?? { damage: 0, taken: 0, healed: 0 };
  const total = team.reduce((sum, { cls }) => sum + of(cls).damage, 0);
  const rows = team.map(({ cls, level }) => {
    const { damage, taken, healed } = of(cls);
    const perSecond = duel.seconds >= 1 ? whole(damage / duel.seconds) : NOTHING;
    return `<tr><th scope="row">${portrait(cls)}${CLASSES[cls].name} <small>${level}</small></th><td>${whole(damage)} <small>${total ? Math.round((damage * 100) / total) : 0}%</small></td><td>${perSecond}</td><td>${whole(taken)}</td><td>${whole(healed)}</td></tr>`;
  });
  return `<table class="hero-rates"><thead><tr><th scope="col">Herói</th><th scope="col">Dano</th><th scope="col">Dano/s</th><th scope="col">Recebido</th><th scope="col">Curou</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

/** O que a vitória paga. O chefe invocado não dá ouro; o boss da masmorra dá. */
function prizes(view: GameView): string {
  const { hunt } = view;
  const row = (icon: string, name: string, count: string): string => `<li>${icon}<span>${name}</span><b>${count}</b></li>`;
  const essence = (count: number): string => row(art("essence"), "Essência", whole(count));
  const chest = row(art("chest"), "Baú de boss", "1");
  if (hunt.summon) {
    const { boss, difficulty } = hunt.summon;
    const prize = prizeOf(boss, difficulty), full = paysInFull(view.firstWins, boss, difficulty);
    return essence(prize.essence) + (full ? chest + (prize.hearts ? row(materialIcon("heart"), MATERIALS.heart.name, whole(prize.hearts)) : "") : "");
  }
  const def = huntById(hunt.id);
  const gold = mob(powerOn(def, FLOORS)).gold * HUNT_TYPES[def.type].gold * BOSS_WORTH * payOf(view);
  return row(art("gold"), "Ouro", whole(gold)) + essence(bossEssence(def)) + chest;
}

/** `duel`: nulo quando a luta não está desenhada, no modo energia. */
export function bossAnalyzer(view: GameView, duel: Duel | null): string {
  const { hunt } = view;
  const { name } = foeNow(hunt);
  const who = hunt.summon ? `${name} · ${DIFFICULTIES[hunt.summon.difficulty].name}` : name;
  return `<header><h2>Analisador da luta</h2><span class="tag">${who}</span></header>
    ${duel ? numbers(duel) + perHero(view, duel) : tags("Modo energia: ligue a animação para ver os números da luta")}
    <h3>Prêmio da vitória</h3><ul class="tally-loot" data-key="loot" tabindex="0" aria-label="Prêmio da vitória" data-scroll="prize">${prizes(view)}</ul>`;
}
