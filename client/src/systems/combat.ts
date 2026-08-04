// @ts-nocheck
import {
  SPELLS,
  getSpell,
  resolveSpellId,
  spellPrimaryGroup,
  spellGroupCooldown,
} from "../data/spells";
import { createMonster } from "../data/monsters";
import { getHunt, pickHuntMonster } from "../data/hunts";
import { generateItem } from "../data/items";
import {
  getCreatureDropsForMonster,
  instantiateCreatureProduct,
  rollCreatureCount,
} from "../data/creatureProducts";
import {
  getFinalStats,
  getVitals,
  gainXp,
  trainSkill,
  trainMagicFromMana,
  addToInventory,
  clampVitals,
  fullHeal,
} from "./player";
import { CLASSES, weaponSkillKey, normalizeFighting } from "../data/classes";
import {
  pickPriorityAction,
  pickTurnActions,
  chargeArrowShot,
} from "./combatSetup";
import { hasRequiredWeapon } from "../data/items";
import { canUsePotionInContext } from "../data/potions";
import {
  getWeaponAttack,
  getArmor,
  getAttackSkill,
  rollPhysicalDamage,
  rollMagicDamage,
  rollHeal,
  damageAfterDefense,
  damageAfterMonsterDef,
  applyCrit,
} from "./formulas";
import {
  lureTargetCount,
  rollLurePackSize,
  normalizeLureId,
} from "../data/lure";
import { getMonsterElements } from "../data/monsters";
import { elementMultiplier } from "../data/elements";
import { blessDeathMultiplier } from "./bless";

let _enemyUid = 1;

export function spawnHuntMonster(huntId, sqm = 0) {
  const hunt = getHunt(huntId);
  if (!hunt) return null;
  const pick = pickHuntMonster(hunt);
  const base = pick
    ? createMonster(pick.id, pick.level)
    : createMonster(hunt.monsterId, hunt.monsterLevel);
  if (!base) return null;
  return {
    ...base,
    uid: `mob_${Date.now()}_${_enemyUid++}`,
    sqm: Math.max(0, Math.min(7, sqm)),
  };
}

/** Garante array de inimigos no state. */
export function ensureEnemies(state) {
  if (!Array.isArray(state.enemies)) state.enemies = [];
  if (!state.sqmCooldown || typeof state.sqmCooldown !== "object") {
    state.sqmCooldown = {};
  }
  // sincroniza target singular
  if (state.enemies.length) {
    if (!state.enemy || !state.enemies.find((e) => e.uid === state.enemy.uid)) {
      state.enemy = pickPrimaryTarget(state.enemies);
    }
  } else {
    state.enemy = null;
  }
  return state.enemies;
}

export function pickPrimaryTarget(enemies) {
  const alive = (enemies || []).filter((e) => e && e.hp > 0);
  if (!alive.length) return null;
  // menor HP% primeiro
  alive.sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax);
  return alive[0];
}

/**
 * Quem bate no player neste tick.
 * Pack grande: no máx `maxHits` monstro (primary + extras).
 * Se todos os 7–8 batessem no mesmo tick, o char só curava e “não atacava”.
 */
export function pickEnemyAttackers(livingMobs, primary, maxHits = 2) {
  const living = (livingMobs || []).filter((m) => m && m.hp > 0);
  if (!living.length) return [];
  const cap = Math.max(1, Math.min(8, Math.floor(Number(maxHits) || 2)));
  const out = [];
  const primaryUid = primary?.uid;
  if (primary && primary.hp > 0) out.push(primary);
  const rest = living
    .filter((m) => m.uid !== primaryUid)
    .sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax);
  for (const m of rest) {
    if (out.length >= cap) break;
    out.push(m);
  }
  return out.slice(0, cap);
}

function freeSqms(enemies) {
  const used = new Set((enemies || []).filter((e) => e.hp > 0).map((e) => e.sqm));
  const free = [];
  for (let i = 0; i < 8; i++) if (!used.has(i)) free.push(i);
  return free;
}

function canSpawnOnSqm(state, sqm, now) {
  const readyAt = state.sqmCooldown?.[sqm] || 0;
  return readyAt <= now;
}

/** Cooldown base entre kills (todas as hunts). */
export const HUNT_SPAWN_BASE_SEC = 13;
/** A cada N de Speed, −1s no cooldown de spawn. */
export const HUNT_SPAWN_SPEED_PER_SEC = 20;
/**
 * Máximo que o Speed pode reduzir do CD (segundos).
 * 5s ⇒ com 100 Speed o CD fica em 8s (13 − 5).
 */
export const HUNT_SPAWN_MAX_REDUCE_SEC = 5;

/**
 * Cooldown de respawn após matar o monstro.
 * Base 13s · −1s a cada 20 Speed · máx −5s (100 Speed → 8s).
 */
export function getHuntSpawnCooldownSec(player) {
  const speed = Number(getFinalStats(player).speed) || 0;
  const reduce = Math.min(
    HUNT_SPAWN_MAX_REDUCE_SEC,
    Math.floor(speed / HUNT_SPAWN_SPEED_PER_SEC)
  );
  return HUNT_SPAWN_BASE_SEC - reduce;
}

export function getHuntSpawnCooldownMs(player) {
  return Math.round(getHuntSpawnCooldownSec(player) * 1000);
}

function tickBuffs(player) {
  if (player.buffs?.turns > 0) {
    player.buffs.turns -= 1;
    if (player.buffs.turns <= 0) player.buffs = { atk: 0, def: 0, turns: 0 };
  }
}

function ensureSpellGroupCds(player) {
  if (!player.spellGroupCds || typeof player.spellGroupCds !== "object") {
    player.spellGroupCds = { attack: 0, healing: 0, support: 0 };
  }
  for (const g of ["attack", "healing", "support"]) {
    if (player.spellGroupCds[g] == null) player.spellGroupCds[g] = 0;
  }
  return player.spellGroupCds;
}

function tickSpellCds(player) {
  if (!player.spellCds) player.spellCds = {};
  for (const k of Object.keys(player.spellCds)) {
    if (player.spellCds[k] > 0) player.spellCds[k] -= 1;
  }
  // CD de grupo primário (Attack / Healing / Support) — independentes
  const gcds = ensureSpellGroupCds(player);
  for (const g of Object.keys(gcds)) {
    if (gcds[g] > 0) gcds[g] -= 1;
  }
  if (!player.potionCds) player.potionCds = {};
  for (const k of Object.keys(player.potionCds)) {
    if (player.potionCds[k] > 0) player.potionCds[k] -= 1;
  }
  // Timestamps para display 0.1s (só visual)
  if (!player.spellCdStartedAt) player.spellCdStartedAt = {};
}

/**
 * Aplica dano ao monstro com fórmula Tibia + def do monstro + crit.
 */
function dealPhysicalToEnemy(player, enemy, log, fx, opts = {}) {
  const stats = getFinalStats(player);
  const skillKey = opts.skillKey || getAttackSkill(player).key;
  const f = normalizeFighting(player.fighting, player.classId);
  // skill de combate: distance usa max(distance, legado melee paladin)
  let skillVal = Number(f[skillKey]);
  if (!Number.isFinite(skillVal) || skillVal <= 0) {
    skillVal = skillKey === "magic" ? 0 : 10;
  }
  if (skillKey === "distance") {
    skillVal = Math.max(skillVal, Number(f.distance) || 0, Number(f.melee) || 0);
  }
  const includeArrow = opts.includeArrow !== false;
  const weaponAtk = getWeaponAttack(player, { includeArrow });
  const isDistance = skillKey === "distance";
  const rolled = rollPhysicalDamage({
    weaponAtk,
    skill: skillVal,
    level: player.level || 1,
    skillMult: opts.skillMult ?? 1,
    distance: isDistance,
  });
  const element = opts.element || "physical";
  let dmg = damageAfterMonsterDef(rolled.dmg, enemy.def || 0);
  dmg = applyElementToEnemy(enemy, dmg, element);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = Math.max(0, critR.dmg);
  enemy.hp = Math.max(0, (Number(enemy.hp) || 0) - dmg);
  const source = opts.source || "Ataque básico";
  if (critR.crit) log(`${source} CRÍTICO! -${dmg} [${element}]`, "crit");
  else log(`${source}: -${dmg} [${element}]`, "dmg");
  fx?.({
    type: "player_attack",
    style: opts.style || "melee",
    dmg,
    crit: critR.crit,
    aoe: !!opts.aoe,
  });
  return {
    side: "dealt",
    dmg,
    crit: critR.crit,
    element,
    source,
    target: enemy.name,
  };
}

/** Aplica % elemental do monstro (100% = neutro, 0 = imune). */
function applyElementToEnemy(enemy, dmg, element) {
  const profile =
    enemy?.elements || getMonsterElements(enemy?.templateId || "");
  const mult = elementMultiplier(profile, element);
  return Math.max(0, Math.floor(Number(dmg) * mult));
}

function dealMagicToEnemy(player, enemy, log, fx, opts = {}) {
  const stats = getFinalStats(player);
  const f = normalizeFighting(player.fighting, player.classId);
  // Tibia Strike: max (lvl×0.2)+(ml×2.203)+13 · min (lvl×0.2)+(ml×1.403)+8
  const rolled = rollMagicDamage({
    level: player.level || 1,
    magicLevel: f.magic || 0,
    xMax: opts.xMax ?? opts.x ?? opts.skillMult ?? 2.203,
    yMax: opts.yMax ?? opts.y ?? opts.base ?? 13,
    xMin: opts.xMin ?? 1.403,
    yMin: opts.yMin ?? 8,
  });
  // magia ignora armadura física (só mitiga levemente com def)
  const element = opts.element || "energy";
  let dmg = damageAfterMonsterDef(rolled.dmg, (enemy.def || 0) * 0.25);
  dmg = applyElementToEnemy(enemy, dmg, element);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = critR.dmg;
  enemy.hp -= dmg;
  const source = opts.source || "Magia";
  if (critR.crit) log(`${source} CRÍTICO! -${dmg} [${element}]`, "crit");
  else log(`${source}: -${dmg} [${element}]`, "dmg");
  fx?.({
    type: "player_attack",
    style: opts.style || "magic_energy",
    dmg,
    crit: critR.crit,
    aoe: !!opts.aoe,
  });
  return {
    side: "dealt",
    dmg,
    crit: critR.crit,
    element,
    source,
    target: enemy.name,
  };
}

/** Estilo visual do tiro da wand/rod. */
function wandStyleForElement(element) {
  switch (String(element || "").toLowerCase()) {
    case "fire":
      return "magic_fire";
    case "ice":
      return "magic_ice";
    case "earth":
      return "magic_earth";
    case "holy":
      return "magic_holy";
    case "energy":
    default:
      return "magic_energy";
  }
}

/**
 * Tiro de wand/rod (Tibia): dano fixo do item (dmgMin–dmgMax), gasta manaPerShot.
 * Não usa fórmula de ML (ML sobe pela mana gasta; spells usam ML).
 */
function dealWandShotToEnemy(player, enemy, log, fx, weapon) {
  const stats = getFinalStats(player);
  const loRaw = weapon?.dmgMin != null ? Number(weapon.dmgMin) : 2;
  const hiRaw = weapon?.dmgMax != null ? Number(weapon.dmgMax) : 5;
  const lo = Math.max(0, Math.floor(Number.isFinite(loRaw) ? loRaw : 2));
  const hi = Math.max(lo, Math.floor(Number.isFinite(hiRaw) ? hiRaw : 5));
  const rolled = lo + Math.floor(Math.random() * (hi - lo + 1));
  const wt = String(weapon?.weaponType || "").toLowerCase();
  const element =
    weapon?.element ||
    (wt === "rod" || player.classId === "druid" ? "ice" : "fire");
  let dmg = damageAfterMonsterDef(rolled, (enemy.def || 0) * 0.15);
  dmg = applyElementToEnemy(enemy, dmg, element);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = critR.dmg;
  enemy.hp -= dmg;
  const source = weapon?.name || (wt === "rod" ? "Rod" : "Wand");
  const style = wandStyleForElement(element);
  if (critR.crit) log(`${source} CRÍTICO! -${dmg} [${element}]`, "crit");
  else log(`${source}: -${dmg} [${element}]`, "dmg");
  fx?.({
    type: "player_attack",
    style,
    dmg,
    crit: critR.crit,
  });
  return {
    side: "dealt",
    dmg,
    crit: critR.crit,
    element,
    source,
    target: enemy.name,
  };
}

/**
 * Cura: Magic Level (e knight com shielding residual).
 * state opcional: party ally com menos HP%.
 */
function applyHeal(player, spellEffect, spellName, log, fx, state = null) {
  const f = normalizeFighting(player.fighting, player.classId);
  const skillKey = spellEffect.skill || "magic";

  // Tibia: min/max = ⌊lvl×0.2⌋ + ML×x + y (coefs do spell na wiki)
  // Knight: Wound Cleansing usa shielding residual no ML efetivo
  const ml =
    skillKey === "shielding"
      ? Math.max(0, (f.magic || 0) + Math.max(0, (f.shielding || 10) - 10) * 0.05)
      : f.magic || 0;

  // Sem bônus de vocação embutido: exura/gran/vita iguais em mage/druid/paladin
  const heal = rollHeal({
    level: player.level || 1,
    magicLevel: ml,
    xMax: spellEffect.xMax ?? spellEffect.x ?? spellEffect.skillMult ?? 1.795,
    yMax: spellEffect.yMax ?? spellEffect.y ?? spellEffect.base ?? 11,
    xMin: spellEffect.xMin ?? 1.4,
    yMin: spellEffect.yMin ?? 8,
    vocationBonus: spellEffect.vocationBonus ?? 1,
  });

  let target = player;
  let targetLabel = player.name;
  if (state?.partyCombat?.length) {
    let best = null;
    let bestPct = 2;
    for (const ally of state.partyCombat) {
      if (!ally || ally.hp == null) continue;
      const { hpMax } = getVitals(ally);
      const pct = ally.hp / Math.max(1, hpMax);
      if (pct < bestPct) {
        bestPct = pct;
        best = ally;
      }
    }
    if (best) {
      target = best;
      targetLabel = best.name || "Aliado";
    }
  }

  const { hpMax } = getVitals(target);
  target.hp = Math.min(hpMax, (target.hp || 0) + heal);
  const who = target === player ? "" : ` → ${targetLabel}`;
  log(`💚 ${spellName}${who}: +${heal} HP`, "heal");
  fx?.({ type: "player_attack", style: "heal", heal });

  // ML sobe pela mana gasta em castSpell; knight ainda treina shielding residual
  if (skillKey === "shielding") {
    trainSkill(player, "shielding", 1, { source: "hunt" });
  }

  return { side: "heal", heal, target: targetLabel, source: spellName };
}

/** Ataque básico: física (knight/paladin arco) ou wand strike (mage/druid) */
export function basicAttack(player, enemy, log, fx) {
  const cls = CLASSES[player.classId];
  const { key: atkSkill } = getAttackSkill(player);
  const events = [];

  // Sem arma da vocação → não ataca (mage sem wand, RP sem bow, etc.)
  if (!hasRequiredWeapon(player)) {
    const need =
      player.classId === "mage"
        ? "wand"
        : player.classId === "druid"
          ? "rod"
          : player.classId === "paladin"
            ? "arco"
            : "arma (sword/axe/club)";
    log(`Sem ${need} equipada — não pode atacar!`, "dmg");
    return { events, noWeapon: true };
  }

  if (atkSkill === "magic") {
    // mage/druid: wand/rod tiro elemental fixo (Tibia) — gasta mana, treina ML
    const weapon = player.equipment?.weapon;
    const manaCost = Math.max(1, Math.floor(Number(weapon?.manaPerShot) || 1));
    if ((player.mana || 0) < manaCost) {
      log("Mana insuficiente para atacar com a wand/rod!", "dmg");
      return { events, noMana: true };
    }
    player.mana -= manaCost;
    trainMagicFromMana(player, manaCost);
    events.push(dealWandShotToEnemy(player, enemy, log, fx, weapon));
    if (Math.random() < 0.2) trainSkill(player, "shielding", 1, { source: "hunt" });
  } else if (atkSkill === "distance" || cls.weapon === "bow") {
    // Paladin: arco + flecha do hotbar (infinita, gold/tiro)
    const charge = chargeArrowShot(player);
    let supplyCost = 0;
    if (!charge.ok) {
      if (charge.reason === "none") {
        log("Selecione uma flecha no hotbar!", "dmg");
      } else if (charge.reason === "gold") {
        log("Ouro insuficiente para flechas!", "dmg");
      }
      // sem flecha válida: não ataca (não gasta gold “fantasma”)
      return { events, supplyCost: 0, noAmmo: true };
    }
    supplyCost = charge.cost || 0;
    events.push(
      dealPhysicalToEnemy(player, enemy, log, fx, {
        skillKey: "distance",
        skillMult: 1,
        style: "ranged",
        element: "physical",
        source: `Tiro (${charge.arrow.name})`,
        includeArrow: true,
      })
    );
    trainSkill(player, "distance", 1, { source: "hunt" });
    return { events, supplyCost };
  } else {
    const sk = weaponSkillKey(player);
    events.push(
      dealPhysicalToEnemy(player, enemy, log, fx, {
        skillKey: sk,
        skillMult: 1,
        style: "melee",
        element: "physical",
        source: "Ataque básico",
      })
    );
    trainSkill(player, sk, 1, { source: "hunt" });
    // knight: shield sobe junto
    if (Math.random() < 0.4) trainSkill(player, "shielding", 1, { source: "hunt" });
  }

  return { events };
}

export function castSpell(player, enemy, spellId, log, fx, state = null) {
  const resolvedId = resolveSpellId(spellId) || spellId;
  const def = getSpell(resolvedId) || SPELLS[spellId];
  if (!def) return { ok: false, events: [] };
  // vocação errada (ex.: paladin com exura vita)
  if (
    def.classIds?.length
      ? !def.classIds.includes(player.classId)
      : def.classId && def.classId !== player.classId
  ) {
    return { ok: false, events: [] };
  }
  if (player.level < def.unlockLevel) return { ok: false, events: [] };
  if (!player.spellCds) player.spellCds = {};
  const group = spellPrimaryGroup(def);
  const gcds = ensureSpellGroupCds(player);
  // CD próprio
  if ((player.spellCds[resolvedId] || player.spellCds[spellId] || 0) > 0) {
    return { ok: false, events: [], onCd: true };
  }
  // CD de grupo primário (ex.: Healing ≠ Attack — curar NÃO bloqueia atacar)
  if ((gcds[group] || 0) > 0) {
    return { ok: false, events: [], onCd: true, groupCd: group };
  }
  if (player.mana < def.mana) {
    log("Mana insuficiente!", "dmg");
    return { ok: false, noMana: true, events: [] };
  }

  // Mage/Druid: spells de ataque precisam de wand/rod
  const e0 = def.effect;
  if (
    (e0?.kind === "magic" || e0?.kind === "distance_skill" || e0?.kind === "melee_skill") &&
    (player.classId === "mage" || player.classId === "druid" || player.classId === "paladin" || player.classId === "warrior") &&
    !hasRequiredWeapon(player) &&
    e0?.kind !== "heal"
  ) {
    const need =
      player.classId === "mage"
        ? "wand"
        : player.classId === "druid"
          ? "rod"
          : player.classId === "paladin"
            ? "arco"
            : "arma";
    log(`Sem ${need} equipada — não pode usar ${def.name}!`, "dmg");
    return { ok: false, noWeapon: true, events: [] };
  }

  player.mana -= def.mana;
  // CD baseado em ticks (lógica de combate)
  player.spellCds[resolvedId] = def.cooldown;
  gcds[group] = spellGroupCooldown(def);
  // Timestamp para display 0.1s (só visual, não afeta lógica)
  if (!player.spellCdStartedAt) player.spellCdStartedAt = {};
  if (!player.spellGroupCdStartedAt) player.spellGroupCdStartedAt = {};
  const now = Date.now();
  player.spellCdStartedAt[resolvedId] = now;
  player.spellGroupCdStartedAt[group] = now;
  // Tibia: Magic Level sobe com mana gasta (b por vocação)
  trainMagicFromMana(player, def.mana);
  log(`${def.icon} ${def.name}!`, "skill");

  const e = def.effect;
  const element = def.element || e.element || "physical";
  const events = [];

  if (e.kind === "melee_skill") {
    const sk = weaponSkillKey(player);
    events.push(
      dealPhysicalToEnemy(player, enemy, log, fx, {
        skillKey: sk,
        skillMult: e.mult || 1.3,
        style: "melee",
        element,
        source: def.name,
        aoe: !!def.aoe,
      })
    );
    trainSkill(player, sk, 2, { source: "hunt" });
  } else if (e.kind === "distance_skill") {
    const charge = chargeArrowShot(player);
    let supplyCost = 0;
    if (!charge.ok) {
      if (charge.reason === "none") log("Selecione uma flecha no hotbar!", "dmg");
      else if (charge.reason === "gold") log("Ouro insuficiente para flechas!", "dmg");
      events.push(
        dealPhysicalToEnemy(player, enemy, log, fx, {
          skillKey: "distance",
          skillMult: (e.mult || 1.3) * 0.35,
          style: "ranged",
          element,
          source: `${def.name} (sem flecha)`,
          includeArrow: false,
        })
      );
    } else {
      supplyCost = charge.cost || 0;
      events.push(
        dealPhysicalToEnemy(player, enemy, log, fx, {
          skillKey: "distance",
          skillMult: e.mult || 1.3,
          style: "ranged",
          element,
          source: def.name,
          includeArrow: true,
        })
      );
    }
    trainSkill(player, "distance", 2, { source: "hunt" });
    return { ok: true, events, supplyCost };
  } else if (e.kind === "magic") {
    events.push(
      dealMagicToEnemy(player, enemy, log, fx, {
        xMax: e.xMax ?? e.x ?? e.mult ?? 2.203,
        yMax: e.yMax ?? e.y ?? e.base ?? 13,
        xMin: e.xMin ?? 1.403,
        yMin: e.yMin ?? 8,
        element: e.element || element,
        style: def.style || "magic_fire",
        source: def.name,
        aoe: !!def.aoe,
      })
    );
  } else if (e.kind === "heal") {
    events.push(applyHeal(player, e, def.name, log, fx, state));
  }

  return { ok: true, events };
}

export function pickAutoSpell(player) {
  const list = Object.values(SPELLS).filter((s) => {
    const okClass = s.classIds?.length
      ? s.classIds.includes(player.classId)
      : s.classId === player.classId;
    return (
      okClass &&
      player.level >= s.unlockLevel &&
      (player.spellCds?.[s.id] || 0) <= 0 &&
      player.mana >= s.mana
    );
  });
  if (!list.length) return null;

  const { hpMax } = getVitals(player);
  const low = player.hp / hpMax < 0.5;
  if (low) {
    // prefere cura de maior nível disponível
    const heals = list
      .filter((s) => s.effect.kind === "heal")
      .sort((a, b) => b.unlockLevel - a.unlockLevel);
    if (heals.length) return heals[0];
  }

  // ataque: prefere maior unlock (melhor skill)
  const atks = list
    .filter((s) => s.effect.kind !== "heal")
    .sort((a, b) => b.unlockLevel - a.unlockLevel || (b.effect.mult || 0) - (a.effect.mult || 0));
  if (atks.length) return atks[0];
  return list[0];
}

/** Poção direta (sem bag). CD global 1s (HP e Mana compartilham — Tibia). */
export function usePotionDirect(player, potion, log, fx) {
  if (!potion) return { ok: false, msg: "Poção inválida" };
  if (player.level < potion.unlockLevel) {
    return { ok: false, msg: `Precisa de Nv.${potion.unlockLevel}` };
  }
  // Poções grátis (cost 0): só hunts com reqLevel ≤ 8
  const ctx = canUsePotionInContext(player, potion);
  if (!ctx.ok) {
    return { ok: false, msg: ctx.msg || "Poção grátis indisponível nesta hunt" };
  }
  // import lazy-safe: CD global via timestamp no player
  const now = Date.now();
  if ((Number(player.potionCdUntil) || 0) > now) {
    return { ok: false, msg: "Poção em cooldown (1s global)" };
  }
  if (potion.cost > 0 && player.gold < potion.cost) {
    return { ok: false, msg: "Ouro insuficiente" };
  }

  const { hpMax, manaMax } = getVitals(player);
  const isMana = potion.type === "mana";

  if (isMana) {
    if (player.mana >= manaMax) return { ok: false, msg: "Mana já está cheia" };
  } else if (player.hp >= hpMax) {
    return { ok: false, msg: "HP já está cheio" };
  }

  // valor fixo aleatório no range
  let amount;
  if (isMana) {
    const lo = potion.manaMin ?? 20;
    const hi = potion.manaMax ?? 35;
    amount = lo + Math.floor(Math.random() * (hi - lo + 1));
  } else {
    const lo = potion.healMin ?? 30;
    const hi = potion.healMax ?? 50;
    amount = lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  if (potion.cost > 0) player.gold -= potion.cost;

  if (isMana) {
    player.mana = Math.min(manaMax, player.mana + amount);
  } else {
    player.hp = Math.min(hpMax, player.hp + amount);
  }

  // Tibia: 1s entre qualquer poção (vida ou mana)
  player.potionCdUntil = now + 1000;
  player.potionCds = {};

  const label = isMana ? "Mana" : "HP";
  const costTxt = potion.cost ? ` (−${potion.cost}🪙)` : " (grátis)";
  log?.(
    `${potion.icon} ${potion.name}: +${amount} ${label}${costTxt}`,
    "heal"
  );
  if (isMana) {
    fx?.({ type: "mana_potion", amount });
  } else {
    fx?.({ type: "heal", amount });
  }

  return {
    ok: true,
    cost: potion.cost || 0,
    amount,
    msg: `+${amount} ${label}`,
  };
}

export function enemyAttack(player, enemy, log, fx, opts = {}) {
  const f = normalizeFighting(player.fighting, player.classId);
  const armor = getArmor(player);
  // monstro: atk com variação; player: armor + shielding
  const raw = (enemy.atk || 5) * (0.85 + Math.random() * 0.3);
  const dmg = damageAfterDefense(raw, armor, f.shielding || 10);
  player.hp -= dmg;
  if (player.hp < 0) player.hp = 0;
  const element = enemy.attackElement || "physical";
  log(`${enemy.name}: -${dmg} [${element}]`, "dmg");
  fx?.({ type: "enemy_attack", dmg, enemyUid: enemy.uid, enemy, sqm: enemy.sqm });
  // ao tomar hit: knight treina shield de verdade; mages residual; paladin quase nada
  if (!opts.skipShieldTrain) {
    const cid = player.classId;
    if (cid === "warrior") {
      trainSkill(player, "shielding", 1, { source: "hunt" });
    } else if (cid === "mage" || cid === "druid") {
      if (Math.random() < 0.35) trainSkill(player, "shielding", 1, { source: "hunt" });
    }
  }
  // paladin: sem shield ao tomar hit
  return {
    side: "taken",
    dmg,
    crit: false,
    element,
    source: enemy.name,
    target: player.name,
    enemyUid: enemy.uid,
    sqm: enemy.sqm,
  };
}

/**
 * Tick de combate multi-monstro (box 8 SQM · LURE).
 *
 * Fluxo de wave:
 *  1) Pack nasce de uma vez (50% min / 50% max do lure)
 *  2) Luta até zerar o box
 *  3) CD global (13s − speed) — NÃO spawna no meio da luta
 *  4) Próxima wave usa o lure ATUAL (mudar lure mid-fight só vale na próxima wave)
 */
export function combatTick(state, log, fx) {
  const player = state.player;
  if (player.location !== "instance" || !player.currentHuntId) {
    return { idle: true };
  }

  player.lureId = normalizeLureId(player.lureId);
  const enemies = ensureEnemies(state);
  const lureMax = lureTargetCount(player.lureId);
  const now = Date.now();
  const damageEvents = [];

  // processa mortos
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (enemies[i].hp <= 0) {
      const kill = onKill(state, enemies[i], log, fx);
      return { ...kill, damageEvents };
    }
  }

  ensureEnemies(state);
  const alive = state.enemies.filter((e) => e.hp > 0).length;

  // box vazio → cooldown da wave → spawn pack completo
  if (alive === 0) {
    // primeira wave: spawna na hora (sem CD)
    if (!state._lurePrimed) {
      state._lurePrimed = true;
      state.packCooldownUntil = 0;
      const spawned = spawnFullPack(state, player, log, fx);
      if (spawned) {
        return { spawned: true, enemy: state.enemy, enemies: state.enemies };
      }
    }

    const readyAt = state.packCooldownUntil || 0;
    if (readyAt > now) {
      tickSpellCds(player);
      return {
        waiting: true,
        spawnInMs: readyAt - now,
        spawnCooldownSec: getHuntSpawnCooldownSec(player),
      };
    }

    // CD acabou → nova wave com lure atual
    state.packCooldownUntil = 0;
    const spawned = spawnFullPack(state, player, log, fx);
    if (spawned) {
      return { spawned: true, enemy: state.enemy, enemies: state.enemies };
    }
    return { waiting: true, spawnInMs: 0 };
  }

  // ── combate com pack vivo (não spawna no meio) ──
  const enemy = pickPrimaryTarget(state.enemies);
  state.enemy = enemy;
  if (!enemy) return { idle: true };

  const { hpMax, manaMax } = getVitals(player);
  // alive = qtd no box (lure) p/ magia single vs AoE
  //
  // Tibia-like: Healing e Attack são grupos SEPARADOS.
  // No mesmo tick: (1) mana pote · (2) cura se precisar · (3) SEMPRE ataque
  // Curar NÃO cancela o ataque.
  const actions = pickTurnActions(player, hpMax, manaMax, enemy, alive);

  // 1) Mana pot (supply)
  if (actions.mana) {
    const p = actions.mana.parsed;
    if (p?.kind === "pot") {
      const potR = usePotionDirect(player, p.potion, log, fx);
      if (potR.ok && potR.cost > 0) {
        damageEvents.push({ side: "supply", cost: potR.cost });
      }
    }
  }

  // 2) Cura (pote ou spell healing) — não impede ataque depois
  if (actions.heal) {
    const p = actions.heal.parsed;
    if (p?.kind === "pot") {
      const potR = usePotionDirect(player, p.potion, log, fx);
      if (potR.ok && potR.cost > 0) {
        damageEvents.push({ side: "supply", cost: potR.cost });
      }
    } else if (p?.kind === "spell") {
      const r = castSpell(player, enemy, p.id, log, fx, state);
      if (r.events?.length) damageEvents.push(...r.events);
    }
  }

  // 3) Ataque (spell de attack group OU básico wand/melee/arco)
  //    Sempre tenta — mesmo se curou neste tick
  if (enemy.hp > 0) {
    let attacked = false;
    if (actions.attack?.type === "attack" && actions.attack.parsed?.kind === "spell") {
      const r = castSpell(player, enemy, actions.attack.parsed.id, log, fx, state);
      if (r.events?.length) {
        damageEvents.push(...r.events);
        attacked = true;
      }
      if (r.supplyCost > 0) damageEvents.push({ side: "supply", cost: r.supplyCost });
    }
    // básico: se não tem spell de atk pronta, ou spell falhou, ou slot é basic
    if (!attacked && enemy.hp > 0) {
      const r2 = basicAttack(player, enemy, log, fx);
      if (r2.events?.length) damageEvents.push(...r2.events);
      if (r2.supplyCost > 0) damageEvents.push({ side: "supply", cost: r2.supplyCost });
    }
  }

  if (enemy.hp <= 0) {
    const kill = onKill(state, enemy, log, fx);
    return { ...kill, damageEvents };
  }

  // Box cheio: TODOS os monstro vivos batem no mesmo tick (lure 8 = 8 hits)
  let shieldTrained = false;
  for (const mob of state.enemies) {
    if (!mob || mob.hp <= 0) continue;
    const taken = enemyAttack(player, mob, log, fx, {
      skipShieldTrain: shieldTrained,
    });
    if (taken) {
      taken.sqm = mob.sqm;
      taken.enemyUid = mob.uid;
      damageEvents.push(taken);
      if (!shieldTrained && player.classId !== "paladin") shieldTrained = true;
    }
    if (player.hp <= 0) break;
  }

  tickBuffs(player);
  tickSpellCds(player);

  if (player.hp <= 0) {
    return { ...onDeath(state, log), damageEvents };
  }

  return {
    ongoing: true,
    damageEvents,
    packSize: state.enemies.filter((e) => e.hp > 0).length,
    lureMax,
  };
}

/**
 * Spawna a wave inteira de uma vez (50% min / 50% max do lure).
 * Monstros em SQMs aleatórios livres (só os 8 ao redor).
 */
function spawnFullPack(state, player, log, fx) {
  ensureEnemies(state);
  const want = rollLurePackSize(player.lureId);
  const free = freeSqms(state.enemies);
  // embaralha SQMs
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [free[i], free[j]] = [free[j], free[i]];
  }
  const n = Math.min(want, free.length);
  if (n <= 0) return false;

  log(`📦 Wave · Lure ${player.lureId} · ${n} monstro(s)`, "skill");
  let last = null;
  for (let i = 0; i < n; i++) {
    const sqm = free[i];
    const mob = spawnHuntMonster(player.currentHuntId, sqm);
    if (!mob) continue;
    state.enemies.push(mob);
    last = mob;
    log(`${mob.icon} ${mob.name} (Nv.${mob.level}) · SQM ${sqm + 1}`, null);
    fx?.({ type: "spawn", enemy: mob, sqm: mob.sqm });
  }
  state.enemy = pickPrimaryTarget(state.enemies);
  state.sqmCooldown = {};
  return !!last;
}

function onKill(state, enemy, log, fx) {
  const player = state.player;
  const hunt = getHunt(player.currentHuntId);
  const xpBonus = hunt?.xpBonus || 1;
  const goldBonus = hunt?.goldBonus || 1;

  // raw = XP da hunt (monstro × bonus de hunt) SEM stamina/conta
  const rawXp = Math.round(enemy.xp * xpBonus);
  const gold = Math.round(enemy.gold * goldBonus);

  player.gold += gold;
  player.kills += 1;
  state.instanceKills = (state.instanceKills || 0) + 1;

  const xpResult = gainXp(player, rawXp);
  const leveled = xpResult.leveled || 0;
  const gained = xpResult.gained ?? rawXp;
  const raw = xpResult.raw ?? rawXp;
  clampVitals(player);

  const multTxt =
    xpResult.mult && xpResult.mult !== 1
      ? ` (×${xpResult.mult.toFixed(2)})`
      : "";
  log(`☠️ ${enemy.name} · +${gained} XP${multTxt} · +${gold} 🪙`, "loot");
  if (leveled > 0) log(`🎉 Level up! Agora Nv.${player.level}`, "heal");
  fx?.({ type: "death" });

  const stats = getFinalStats(player);
  let lootSell = 0;
  const lootItems = [];

  // 1) Produtos de criatura (empilháveis) — ex.: Pele de Troll
  const creatureDrops = getCreatureDropsForMonster(enemy.templateId);
  for (const drop of creatureDrops) {
    if (Math.random() >= drop.chance) continue;
    const n = rollCreatureCount(drop.min, drop.max);
    const item = instantiateCreatureProduct(drop.productId, n);
    const unitSell = item.sell || 0;
    lootSell += unitSell * n;
    const r = addToInventory(player, item);
    lootItems.push({ name: item.name, icon: item.icon || "📦", sellValue: unitSell * n, count: n });
    const stackNote = r.stacked ? " (stack)" : "";
    const capNote = r.overflow ? " (foi pro depot — sem CAP)" : "";
    log(
      `📦 ${item.icon || ""} ${item.name}${n > 1 ? ` x${n}` : ""}${stackNote}${capNote}`,
      "loot"
    );
  }

  // 2) Equipment (sempre item separado — não empilha)
  let dropChance = enemy.lootChance + stats.luck * 0.008;
  // um pouco menor se o monstro já tem produto de criatura (menos flood de gear)
  if (creatureDrops.length) dropChance *= 0.75;
  if (Math.random() < dropChance) {
    const item = generateItem(enemy.level, {
      luck: stats.luck,
      preferClass: player.classId,
    });
    lootSell += item.sell || 0;
    const r = addToInventory(player, item);
    lootItems.push({ name: item.name, icon: item.icon || "📦", sellValue: item.sell || 0, count: 1 });
    log(
      `📦 ${item.name}${r.overflow ? " (foi pro depot — sem CAP)" : ""}`,
      "loot"
    );
  }

  // small heal between kills
  const { hpMax } = getVitals(player);
  player.hp = Math.min(hpMax, player.hp + Math.round(hpMax * 0.05));

  tickSpellCds(player);
  tickBuffs(player);

  ensureEnemies(state);
  const sqm = enemy.sqm ?? 0;
  state.enemies = state.enemies.filter((e) => e.uid !== enemy.uid);
  state.enemy = pickPrimaryTarget(state.enemies);

  const remaining = state.enemies.filter((e) => e.hp > 0).length;
  const cdSec = getHuntSpawnCooldownSec(player);
  const cdMs = Math.round(cdSec * 1000);

  // pack zerado → inicia CD global da próxima wave (lure atual vale só depois)
  if (remaining === 0) {
    state.packCooldownUntil = Date.now() + cdMs;
    const reduce = Math.min(
      HUNT_SPAWN_MAX_REDUCE_SEC,
      Math.floor((stats.speed || 0) / HUNT_SPAWN_SPEED_PER_SEC)
    );
    log(
      `⏳ Box limpo · próxima wave em ${cdSec}s (base 13s · Spd ${stats.speed} −${reduce}s) · Lure ${player.lureId}`,
      null
    );
  }

  return {
    killed: true,
    leveled,
    enemy,
    /** XP com bônus (stamina etc.) */
    xp: gained,
    /** XP base sem bônus de conta/stamina */
    rawXp: raw,
    gold,
    lootSell,
    lootItems,
    spawnCooldownSec: cdSec,
    spawnInMs: remaining === 0 ? cdMs : 0,
    sqm,
    packCleared: remaining === 0,
    /** tracking do analyzer por tipo */
    monsterId: enemy.templateId || enemy.id || enemy.name,
    monsterName: enemy.name,
    monsterIcon: enemy.icon || "💀",
  };
}

function onDeath(state, log) {
  const player = state.player;

  // Bless protection
  const blessMult = blessDeathMultiplier(player);
  const blessCount = (player.blessings || []).length;

  // Sem perda de ouro ao morrer

  // XP loss (5% do XP atual, reduzido por bless — sem bless = perde 5% podendo derrubar level)
  const oldLevel = player.level || 1;
  const oldXp = Math.floor(player.xp || 0);
  const xpLossBase = Math.round(oldXp * 0.05);
  const xpLoss = Math.max(0, Math.floor(xpLossBase * blessMult));
  player.xp = Math.max(0, oldXp - xpLoss);
  // Recalcula level
  let newLevel = oldLevel;
  while (newLevel > 1) {
    const needForCurrent = xpToNext ? xpToNext(newLevel - 1) : (50 * Math.pow(newLevel - 1, 1.5));
    // simplificado: tenta manter o level consistente
    break; // O sistema gainXp já lida com level, então só ajustamos o XP
  }

  // Item loss (só se bless < 7 — perde 1 item aleatório do inventário ou equipamento)
  let lostItem = null;
  if (blessCount < 7) {
    const chance = blessCount >= 5 ? 0.05 : blessCount >= 3 ? 0.15 : 0.30;
    if (Math.random() < chance) {
      // Perde item aleatório do inventário (ou equipamento)
      const pool = [...(player.inventory || [])];
      if (pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        lostItem = pool[idx];
        player.inventory.splice(idx, 1);
      }
    }
  }

  // volta pro hub (templo)
  player.location = "hub";
  player.currentHuntId = null;
  player.activity = "idle";
  player.staminaUpdatedAt = Date.now();
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.instanceKills = 0;
  state.huntSpawnAt = 0;

  fullHeal(player);
  const { hpMax } = getVitals(player);
  player.hp = Math.round(hpMax * 0.6);

  const protPct = Math.round((1 - blessMult) * 100);
  log(`💀 Você morreu! -${xpLoss} XP${lostItem ? `, perdeu ${lostItem.name}` : ""}. O templo te reviveu.`, "dmg");
  return {
    died: true,
    goldLost: 0,
    xpLost: xpLoss,
    oldLevel,
    lostItem: lostItem ? { name: lostItem.name, icon: lostItem.icon || "📦" } : null,
    blessCount,
    blessProtection: protPct,
  };
}

export function enterHunt(player, huntId) {
  const hunt = getHunt(huntId);
  if (!hunt) return { ok: false, msg: "Hunt inválida" };
  const need = Math.max(1, Number(hunt.reqLevel) || 1);
  if ((player.level || 1) < need) {
    return { ok: false, msg: `Level mínimo ${need} para entrar em ${hunt.name}` };
  }
  // stamina check is done by caller with canEnterHunt
  player.location = "instance";
  player.currentHuntId = huntId;
  player.activity = "hunting";
  // Lure padrão ao entrar (1–2). Jogador sobe o chip se quiser mais box.
  player.lureId = normalizeLureId("1-2");
  player.staminaUpdatedAt = Date.now();
  // relógio idle: F5 / minimizar continuam a hunt
  player.huntOfflineAt = Date.now();
  // primeiro monstro nasce na hora (sem CD de entrada)
  return { ok: true, hunt };
}

export function leaveHunt(player) {
  player.location = "hub";
  player.currentHuntId = null;
  player.activity = "idle";
  player.staminaUpdatedAt = Date.now();
  player.huntOfflineAt = Date.now();
  return { ok: true };
}

/** Sempre tempo real 1x */
export function tickIntervalMs(_player) {
  return 1100;
}
