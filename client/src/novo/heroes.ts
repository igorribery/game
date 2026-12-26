// Aba Heróis: grupo, evolução, equipamento e chegada de novos heróis.
import { damage, life, maxFloor, skillCost, xpShare, xpToNext } from "../../../shared/balance.js";
import { CLASS_IDS, CLASSES, MAX_TEAM, type ClassId, type Kind } from "../../../shared/catalog.js";
import { slotsOf } from "../../../shared/items.js";
import { fighters, toFighter, type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { ROLES } from "./choose.js";
import { paint } from "./dom.js";
import { whole } from "./format.js";
import type { Store } from "./store.js";
import { meter, say, send, stillSlot, type Tab } from "./ui.js";

function heroCard(hero: Hero, view: GameView): string {
  const hunting = view.team.includes(hero.cls);
  const stuck = hunting ? view.team.length === 1 : view.team.length === MAX_TEAM;
  const stats = toFighter(hero);
  return `<div class="hero"><img src="/assets/novo/${hero.cls}.jpg" alt="">
    <div class="info">
      <div class="row apart"><h3>${CLASSES[hero.cls].name}</h3><span>Nível <b>${hero.level}</b></span></div>
      ${meter(hero.xp / xpToNext(hero.level), "#c93a24")}
      <div class="row apart"><span>Dano <b>${whole(damage(stats))}</b></span><span>Vida <b>${whole(life(stats))}</b></span><span>Skill <b>${hero.skill}</b></span></div>
      ${meter(hero.skillPoints / skillCost(hero.skill), "#2f7fb8")}
      <div class="row">${slotsOf(hero.cls).map((kind: Kind) => stillSlot(kind, hero.gear[kind] ?? 0)).join("")}
        <button class="btn ${hunting ? "go" : ""}" data-key="team-${hero.cls}" data-do="team" data-cls="${hero.cls}" aria-pressed="${hunting}" ${stuck ? "disabled" : ""}>${hunting ? "Caçando" : "Levar"}</button></div>
      ${hunting ? "" : '<p class="mut">Treinando skill. Não ganha XP.</p>'}
    </div></div>`;
}

function nextHero(view: GameView): string {
  if (view.nextUnlock === null) return "";
  const best = Math.max(...view.heroes.map((h) => h.level));
  if (best < view.nextUnlock) return `<p>O próximo herói chega quando alguém alcançar o nível <b>${view.nextUnlock}</b>. O mais forte está no nível ${best}.</p>`;
  const missing = CLASS_IDS.filter((cls) => !view.heroes.some((h) => h.cls === cls));
  return `<h3>Um novo herói pode chegar</h3>${missing.map((cls) => `<div class="hero"><img src="/assets/novo/${cls}.jpg" alt="">
    <div class="info"><h3>${CLASSES[cls].name}</h3><p>${ROLES[cls]}</p>
    <button class="btn go" data-key="unlock-${cls}" data-do="unlock" data-cls="${cls}">Chamar ${CLASSES[cls].name}</button></div></div>`).join("")}`;
}

export const heroesTab: Tab = {
  render(root, store) {
    const view = store.view!;
    const share = Math.round(xpShare(view.team.length) * 100);
    paint(root, `<p><b>${view.team.length} de ${MAX_TEAM}</b> na caça. Este grupo vence até o andar <b>${maxFloor(fighters(view))}</b>, e cada herói recebe ${share}% da XP.</p>
      ${nextHero(view)}<div class="heroes">${view.heroes.map((hero) => heroCard(hero, view)).join("")}</div>
      <button class="btn go" data-key="best" data-do="best">Equipar os melhores da mochila</button>`);
  },
  async handle(action, { cls }, store) {
    const { team } = store.view!;
    const hero = cls as ClassId;
    if (action === "team") {
      const next = team.includes(hero) ? team.filter((c) => c !== hero) : [...team, hero];
      if (await send(store, "/team", { team: next })) say("");
    } else if (action === "unlock") {
      if (await send(store, "/unlock", { cls })) say(`${CLASSES[hero].name} chegou e está treinando. Toque em Levar para caçar junto.`, "good");
    } else if (action === "best") {
      if (await send(store, "/equip", { best: true })) say("Cada herói está com as melhores peças.", "good");
    }
  },
};
