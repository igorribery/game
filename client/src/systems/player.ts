import {
  CLASSES,
  emptySkillProgress,
  normalizeFighting,
  normalizeSkillProgress,
  weaponSkillKey,
} from "../data/classes";
import { spellsForClass } from "../data/spells";
import {
  SLOT_NAMES,
  emptyEquipment,
  normalizeEquipment,
  patchWandRodItem,
  starterEquipment,
  STARTER_GOLD,
} from "../data/items";
import {
  STAMINA_MAX_MINUTES,
  ensureStaminaFields,
  syncStamina,
  getXpBonusMult,
} from "./stamina";
import {
  defaultCombatSetup,
  normalizeCombatSetup,
} from "./combatSetup";
import { DEFAULT_LURE_ID, normalizeLureId } from "../data/lure";
import {
  PREMIUM_CRIT_CHANCE,
  PREMIUM_CRIT_DAMAGE,
  isPremiumAccount,
} from "../data/gameDesign";
import {
  getWeaponAttack,
  getArmor,
  getAttackSkill,
  physicalMaxDamage,
  triesForSkill as tibiaTriesForSkill,
  pointsForNextSkillLevel,
  getSkillTrainRate,
  previewPhysicalRange,
} from "./formulas";
import {
  getCapacityMax,
  getHpMaxBase,
  getManaMaxBase,
  capPerLevel,
  getVitalsRegenPerSecond,
} from "./vitals";
import { getEquipWeight } from "../data/equipmentCatalog";

/**
 * Total de XP para ALCANÇAR o level (fórmula oficial Tibia).
 * Level 1 = 0 XP.
 * (50/3) * (x³ − 6x² + 17x − 12)
 * @see https://www.tibia.com/library/?subtopic=experiencetable
 */
export function totalXpForLevel(level) {
  const x = Math.max(1, Math.floor(Number(level) || 1));
  if (x <= 1) return 0;
  const poly = x * x * x - 6 * x * x + 17 * x - 12;
  return Math.floor((50 * poly) / 3);
}

/** XP da barra: quanto falta do level atual → próximo (Tibia). */
export function xpToNext(level) {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  return totalXpForLevel(L + 1) - totalXpForLevel(L);
}

/** Garante level ≥ 1 (Tibia) e XP da barra válido. */
export function normalizeLevelXp(player) {
  if (!player) return player;
  let lv = Math.floor(Number(player.level) || 1);
  if (lv < 1) lv = 1;
  if (lv > 2000) lv = 2000;
  player.level = lv;
  let xp = Number(player.xp) || 0;
  if (!Number.isFinite(xp) || xp < 0) xp = 0;
  player.xp = xp;
  return player;
}

export function createPlayer(classId, name = "Herói") {
  const cls = CLASSES[classId];
  if (!cls) throw new Error(`Classe inválida: ${classId}`);

  const cleanName = String(name || "Herói").trim().slice(0, 16) || "Herói";
  const fighting = normalizeFighting(cls.startFighting);

  const startHp = getHpMaxBase(classId, 1);
  const startMana = getManaMaxBase(classId, 1);
  // combat setup: spell de ataque Nv.0 já no slot 1 (1+)
  const combatSetup = defaultCombatSetup();
  if (classId === "mage") combatSetup.attack[0] = "spell:mag_atk_0";
  else if (classId === "druid") combatSetup.attack[0] = "spell:dru_atk_0";
  else if (classId === "warrior") combatSetup.attack[0] = "spell:war_atk_0";
  else if (classId === "paladin") {
    combatSetup.attack[0] = "spell:pal_atk_0";
    combatSetup.arrow = "arrow_0";
  }
  // Cura: mage/druid/paladin usam poção até Lv.8 (exura); knight = wound cleansing
  combatSetup.heal[0] =
    classId === "warrior"
      ? "spell:war_heal_0"
      : "pot:pot_hp_0";
  // A partir do Lv.8 o jogador troca pra exura no hotbar
  combatSetup.mana = "pot:pot_mana_0";
  combatSetup.attackWhen = ["1+", "1+", "1+", "1+"];

  return {
    name: cleanName,
    classId,
    level: 1,
    xp: 0,
    gold: STARTER_GOLD,
    hp: startHp,
    mana: startMana,
    inventory: [],
    depot: [],
    equipment: starterEquipment(classId),
    fighting,
    skillProgress: emptySkillProgress(),
    spellCds: {},
    /** CD de grupo primário Tibia: attack / healing / support */
    spellGroupCds: { attack: 0, healing: 0, support: 0 },
    potionCds: {},
    /** Timestamp ms — CD global de poção (Tibia 1s) */
    potionCdUntil: 0,
    combatSetup,
    /** Lure da hunt: "1-2" … "7-8" */
    lureId: DEFAULT_LURE_ID,
    kills: 0,
    location: "hub",
    currentHuntId: null,
    autoBattle: true,
    battleSpeed: 1,
    buffs: { atk: 0, def: 0, turns: 0 },
    blessings: [],
    // stamina
    stamina: STAMINA_MAX_MINUTES,
    staminaMax: STAMINA_MAX_MINUTES,
    staminaUpdatedAt: Date.now(),
    activity: "idle", // idle | training | hunting
  };
}

export function getVitals(player) {
  const lv = Math.max(1, player.level || 1);
  const eq = getEquipStats(player);
  // HP / Mana oficiais Tibia + bônus de itens
  const hpMax = Math.round(getHpMaxBase(player.classId, lv) + (eq.hp || 0));
  const manaMax = Math.round(getManaMaxBase(player.classId, lv) + (eq.mana || 0));
  return { hpMax, manaMax };
}

/** Item empilha no inventário? (produtos de criatura, etc.) */
export function isStackableItem(item) {
  if (!item) return false;
  if (item.stackable) return true;
  if (item.type === "creature_product") return true;
  return false;
}

/** Peso de um item em oz (Tibia). Stacks: weight unitário × count. */
export function getItemWeight(item) {
  if (!item) return 0;
  const unit =
    item.weight != null && Number(item.weight) >= 0
      ? Number(item.weight)
      : getEquipWeight(item);
  if (isStackableItem(item)) {
    const n = Math.max(1, Number(item.count) || 1);
    return Math.round(unit * n * 10) / 10;
  }
  return Math.max(0, unit);
}

/** CAP máxima (fórmula Tibia por vocação + level). */
export function getPlayerCapacity(player) {
  return getCapacityMax(player.classId, player.level || 1);
}

/** CAP usada: inventário + equipamento + depot? (só inventário + equip — depot é "no chão" da cidade). */
export function getUsedCapacity(player) {
  let used = 0;
  for (const it of player.inventory || []) used += getItemWeight(it);
  const eq = normalizeEquipment(player.equipment);
  for (const slot of Object.keys(eq)) {
    if (eq[slot]) used += getItemWeight(eq[slot]);
  }
  return Math.round(used * 10) / 10;
}

export function getFreeCapacity(player) {
  return Math.max(0, getPlayerCapacity(player) - getUsedCapacity(player));
}

/** Pode carregar o item? (inventário infinito em slots, limitado por CAP). */
export function canCarryItem(player, item) {
  const w = getItemWeight(item);
  return getFreeCapacity(player) + 0.001 >= w;
}

export function capacityInfo(player) {
  const max = getPlayerCapacity(player);
  const used = getUsedCapacity(player);
  return {
    max,
    used,
    free: Math.max(0, Math.round((max - used) * 10) / 10),
    perLevel: capPerLevel(player.classId),
    pct: Math.min(100, Math.round((used / Math.max(1, max)) * 100)),
  };
}

export function getEquipStats(player) {
  // speed / critChance / critDamage: só itens (base 0 no personagem)
  // `crit` legado = critChance %
  const total = {
    hp: 0,
    mana: 0,
    atk: 0,
    def: 0,
    critChance: 0,
    critDamage: 0,
    speed: 0,
    luck: 0,
  };
  const eq = normalizeEquipment(player.equipment);
  for (const slot of Object.keys(eq)) {
    const item = eq[slot];
    if (!item?.stats) continue;
    for (const [k, v] of Object.entries(item.stats)) {
      const n = Number(v) || 0;
      if (k === "crit") {
        // legado: crit → chance
        total.critChance += n;
      } else if (k === "critChance" || k === "critDamage" || k === "speed") {
        total[k] = (total[k] || 0) + n;
      } else {
        total[k] = (total[k] || 0) + n;
      }
    }
  }
  return total;
}

export function getFinalStats(player, user = null) {
  const cls = CLASSES[player.classId];
  const eq = getEquipStats(player);
  const { hpMax, manaMax } = getVitals(player);
  const f = normalizeFighting(player.fighting || cls.startFighting, player.classId);

  const { key: atkSkillKey, value: skillVal } = getAttackSkill(player);
  const weaponAtk = getWeaponAttack(player);
  const armor = getArmor(player);
  const dmgRange = previewPhysicalRange(player);

  // "atk" de display ≈ dano médio do ataque básico
  // Mage/Druid: média do range fixo da wand/rod (não ML — ML é p/ spells)
  let atkDisplay: number;
  if (atkSkillKey === "magic") {
    atkDisplay = (dmgRange.min + dmgRange.max) / 2;
  } else {
    const max = physicalMaxDamage(weaponAtk, skillVal, player.level || 1);
    atkDisplay = (max + max * 0.55) / 2; // média min–max
  }

  // def de display: armor + shielding leve (UI)
  let defDisplay = armor + (f.shielding || 10) * 0.35;

  if (player.buffs?.turns > 0) {
    atkDisplay *= 1 + (player.buffs.atk || 0);
    defDisplay *= 1 + (player.buffs.def || 0);
  }

  // Ashoria: speed só de itens (base 0). Cada 20 Spd = −1s CD de respawn na hunt.
  const speed = eq.speed || 0;
  const premium = isPremiumAccount(player, user);
  let critChance = (eq.critChance || 0) + (premium ? PREMIUM_CRIT_CHANCE : 0);
  let critDamage = (eq.critDamage || 0) + (premium ? PREMIUM_CRIT_DAMAGE : 0);
  critChance = Math.max(0, Math.min(100, Math.round(critChance * 10) / 10));
  critDamage = Math.max(0, Math.min(500, Math.round(critDamage * 10) / 10));

  return {
    hpMax,
    manaMax,
    atk: Math.round(atkDisplay * 10) / 10,
    def: Math.round(defDisplay * 10) / 10,
    weaponAtk,
    armor,
    dmgMin: dmgRange.min,
    dmgMax: dmgRange.max,
    crit: critChance,
    critChance,
    critDamage,
    speed: Math.round(speed * 10) / 10,
    luck: Math.round((eq.luck || 0) * 10) / 10,
    skillVal: Math.round(skillVal * 100) / 100,
    primarySkill: atkSkillKey,
    melee: Math.round((f.melee || 10) * 100) / 100,
    distance: Math.round((f.distance || 10) * 100) / 100,
    sword: Math.round((f.sword || 10) * 100) / 100,
    axe: Math.round((f.axe || 10) * 100) / 100,
    club: Math.round((f.club || 10) * 100) / 100,
    shielding: Math.round((f.shielding || 10) * 100) / 100,
    magic: Math.round((f.magic || 0) * 100) / 100,
    isPremium: premium,
    xpBonusMult: getXpBonusMult(player),
  };
}

export function clampVitals(player) {
  const { hpMax, manaMax } = getVitals(player);
  if (player.hp == null || player.hp > hpMax) player.hp = hpMax;
  if (player.mana == null || player.mana > manaMax) player.mana = manaMax;
  if (player.hp < 0) player.hp = 0;
  if (player.mana < 0) player.mana = 0;
  return { hpMax, manaMax };
}

export function fullHeal(player) {
  const { hpMax, manaMax } = getVitals(player);
  player.hp = hpMax;
  player.mana = manaMax;
}

/**
 * Tick visual mínimo (ms). Regen real usa taxa/s da promotion (vitals.ts).
 * @deprecated use getVitalsRegenPerSecond — mantido p/ UI que espera intervalo
 */
export const VITALS_REGEN_INTERVAL_MS = 1000;

/** @deprecated → getVitalsRegenPerSecond (promotion) */
export function getVitalsRegenRate(classId) {
  const r = getVitalsRegenPerSecond(classId);
  // aprox. por segundo (compat)
  return { hp: r.hp, mana: r.mana };
}

export function ensureVitalsRegenFields(player, now = Date.now()) {
  if (!player) return player;
  if (player.vitalsRegenAt == null) player.vitalsRegenAt = now;
  if (player._regenHpFrac == null) player._regenHpFrac = 0;
  if (player._regenManaFrac == null) player._regenManaFrac = 0;
  return player;
}

/**
 * Aplica regen de HP/Mana desde vitalsRegenAt (online + offline).
 * Taxas = promotion (MS: 1HP/12s · 2MP/2s, etc.).
 */
export function syncVitalsRegen(player, now = Date.now()) {
  if (!player) return { changed: false, ticks: 0, hp: 0, mana: 0 };
  ensureVitalsRegenFields(player, now);

  if (player.hp == null || player.mana == null) {
    player.vitalsRegenAt = now;
    return { changed: false, ticks: 0, hp: 0, mana: 0 };
  }

  const last = Number(player.vitalsRegenAt) || now;
  const elapsed = Math.max(0, now - last);
  if (elapsed < 50) {
    return { changed: false, ticks: 0, hp: 0, mana: 0 };
  }

  const rate = getVitalsRegenPerSecond(player.classId);
  const sec = elapsed / 1000;
  const { hpMax, manaMax } = getVitals(player);
  const hpBefore = Number(player.hp) || 0;
  const manaBefore = Number(player.mana) || 0;

  let hpAcc = (Number(player._regenHpFrac) || 0) + sec * rate.hp;
  let manaAcc = (Number(player._regenManaFrac) || 0) + sec * rate.mana;
  const hpGain = Math.floor(hpAcc);
  const manaGain = Math.floor(manaAcc);
  player._regenHpFrac = hpAcc - hpGain;
  player._regenManaFrac = manaAcc - manaGain;

  player.hp = Math.min(hpMax, hpBefore + hpGain);
  player.mana = Math.min(manaMax, manaBefore + manaGain);
  player.vitalsRegenAt = now;

  if (player.hp >= hpMax) player._regenHpFrac = 0;
  if (player.mana >= manaMax) player._regenManaFrac = 0;

  clampVitals(player);
  const dHp = (Number(player.hp) || 0) - hpBefore;
  const dMana = (Number(player.mana) || 0) - manaBefore;
  return {
    changed: dHp !== 0 || dMana !== 0,
    ticks: Math.floor(sec),
    hp: dHp,
    mana: dMana,
  };
}

/**
 * Tries para +0.01 (fórmula Tibia global: P=50·b^(s−c), tries = P/100).
 * @see https://www.tibiabr.com/calculadora-de-skills/
 */
export function triesForSkill(skillValue, classId = "warrior", skillKey = "sword") {
  return tibiaTriesForSkill(skillValue, classId, skillKey);
}

/** Progresso da skill para barra de treino / UI */
export function skillProgressInfo(player, skillKey) {
  const cls = CLASSES[player.classId];
  const fighting = normalizeFighting(
    player.fighting || cls?.startFighting,
    player.classId
  );
  const progress = normalizeSkillProgress(player.skillProgress, player.classId);
  const key = skillKey;
  const rawVal = fighting[key] ?? (key === "magic" ? 0 : 10);
  // 2 casas fixas — evita 39.599999 vs 39.60 na UI
  const value = Math.round(Number(rawVal) * 100) / 100;
  const need = Math.max(0.25, triesForSkill(value, player.classId, key));
  const cur = Math.max(0, Number(progress[key]) || 0);
  const fullPts = pointsForNextSkillLevel(value, player.classId, key);
  /**
   * Skill Tibia: 39.59 = 59% do caminho 39→40 (cada +0.01 = 1%).
   * cur/need = fração do próximo +0.01 (até +1% da barra do inteiro).
   * Fórmula antiga misturava unidades e a % ia e voltava (17%→15%).
   */
  const frac = value - Math.floor(value); // 0.00–0.99
  const tryFrac = Math.max(0, Math.min(0.999, cur / need));
  const pctToNextInt = Math.max(
    0,
    Math.min(100, Math.round((frac * 100 + tryFrac) * 10) / 10)
  );
  const pct = Math.max(0, Math.min(100, Math.round(tryFrac * 1000) / 10));
  return {
    key,
    value,
    cur: Math.round(cur * 100) / 100,
    need: Math.round(need * 100) / 100,
    fullPts,
    pct,
    pctToNextInt,
    nextInt: Math.floor(value) + 1,
  };
}

/**
 * Treina skill (hits / dummy / spells / mana).
 *
 * Magic Level (Tibia): sobe gastando mana.
 *   mana p/ +1.00 ML = 1600 × b^⌊ml⌋
 *   b = 3.0 EK · 1.4 RP · 1.1 MS/ED
 *   source "mana": amount = mana gasta (1:1 no progresso)
 *
 * Combat skills:
 *   amount × skillGain × itemRate × sourceMult
 */
export function trainSkill(player, skillKey, amount = 1, opts: any = {}) {
  const cls = CLASSES[player.classId];
  player.fighting = normalizeFighting(
    player.fighting || cls.startFighting,
    player.classId
  );
  player.skillProgress = normalizeSkillProgress(
    player.skillProgress,
    player.classId
  );

  const source = opts.source || "dummy";
  let add = 0;

  if (skillKey === "magic" && source === "mana") {
    // Tibia: cada ponto de mana gasto conta 1:1 pro Magic Level
    add = Math.max(0, Number(amount) || 0);
  } else if (skillKey === "magic") {
    // exercise / dummy: pontos “equivalentes a mana”
    // mages ganham bem; knight/paladin usam skillGain baixo no free/exercise
    const sourceMult = source === "hunt" ? 0.8 : 1.0;
    const gainMult = cls.skillGain?.[skillKey] ?? 0.5;
    const itemRate = source === "exercise" ? 1 : getSkillTrainRate(player, skillKey);
    add = Math.max(0, amount * gainMult * itemRate * sourceMult);
  } else {
    const sourceMult = source === "hunt" ? 0.8 : 1.0;
    const gainMult = cls.skillGain?.[skillKey] ?? 0.5;
    const itemRate = source === "exercise" ? 1 : getSkillTrainRate(player, skillKey);
    // Paladin: Distance sobe 15% a mais que as outras vocações
    const vocationMult =
      player.classId === "paladin" && skillKey === "distance" ? 1.15 : 1.0;
    add = Math.max(0, amount * gainMult * itemRate * sourceMult * vocationMult);
  }

  player.skillProgress[skillKey] =
    (player.skillProgress[skillKey] || 0) + add;

  let ups = 0;
  // ML alto pode dar vários 0.01 de uma vez com spell cara
  const maxUps = skillKey === "magic" ? 2000 : 500;
  while (ups < maxUps) {
    const curSkill = player.fighting[skillKey] || 0;
    const need = triesForSkill(curSkill, player.classId, skillKey);
    if (player.skillProgress[skillKey] < need) break;
    player.skillProgress[skillKey] -= need;
    player.fighting[skillKey] =
      Math.round((curSkill + 0.01) * 100) / 100;
    ups += 1;
  }
  return ups;
}

/** Atalho: treina Magic Level com mana gasta (Tibia). */
export function trainMagicFromMana(player, manaSpent) {
  return trainSkill(player, "magic", manaSpent, { source: "mana" });
}

/**
 * Aplica XP com bônus (stamina etc.).
 * @returns {{ leveled, gained, raw, mult }}
 *   raw = XP sem bônus · gained = com todos os bônus · mult = multiplicador
 */
export function gainXp(player, amount) {
  normalizeLevelXp(player);
  const raw = Math.max(0, Math.round(Number(amount) || 0));
  const mult = getXpBonusMult(player);
  const gained = Math.round(raw * mult);
  player.xp += gained;
  let leveled = 0;
  // progressão Tibia: sobe enquanto XP da barra ≥ custo do próximo level
  while (player.level < 2000 && player.xp >= xpToNext(player.level)) {
    player.xp -= xpToNext(player.level);
    player.level += 1;
    leveled += 1;
    fullHeal(player);
  }
  return { leveled, gained, raw, mult };
}

export function equipItem(player, itemUid) {
  const idx = player.inventory.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "Item não encontrado" };
  const item = player.inventory[idx];
  if (item.type === "consumable") return { ok: false, msg: "Use a poção no inventário" };
  if (item.type === "creature_product" || item.stackable) {
    return { ok: false, msg: `${item.name} é loot de criatura — venda no NPC` };
  }
  if (!item.slot || !SLOT_NAMES[item.slot]) {
    return { ok: false, msg: "Não equipável neste set" };
  }
  const needLv = Number(item.level) || 0;
  if ((player.level || 1) < needLv) {
    return { ok: false, msg: `Precisa de Nv.${needLv} para equipar ${item.name}` };
  }

  player.equipment = normalizeEquipment(player.equipment);
  const old = player.equipment[item.slot];
  player.equipment[item.slot] = item;
  player.inventory.splice(idx, 1);
  if (old) player.inventory.unshift(old);
  clampVitals(player);
  return { ok: true, msg: `Equipou ${item.name} (${SLOT_NAMES[item.slot]})` };
}

export function unequipSlot(player, slot) {
  player.equipment = normalizeEquipment(player.equipment);
  const item = player.equipment[slot];
  if (!item) return { ok: false, msg: "Slot vazio" };
  // equipado já conta CAP; mover pra bag não muda peso total
  player.equipment[slot] = null;
  player.inventory.unshift(item);
  clampVitals(player);
  return { ok: true, msg: `Desequipou ${item.name}` };
}

export function useConsumable(player, itemUid) {
  const idx = player.inventory.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "Não encontrado" };
  const item = player.inventory[idx];
  if (item.type !== "consumable") return { ok: false, msg: "Não é consumível" };

  const { hpMax, manaMax } = getVitals(player);
  let msg = "";
  if (item.consumable === "hp" || item.healPct || item.healFlat) {
    const heal = item.healFlat
      ? item.healFlat
      : Math.round(hpMax * (item.healPct || 0.3));
    player.hp = Math.min(hpMax, player.hp + heal);
    msg = `+${heal} HP`;
  }
  if (item.consumable === "mana" || item.manaPct) {
    const m = Math.round(manaMax * (item.manaPct || 0.3));
    player.mana = Math.min(manaMax, player.mana + m);
    msg = msg ? `${msg}, +${m} Mana` : `+${m} Mana`;
  }
  player.inventory.splice(idx, 1);
  return { ok: true, msg: `Usou ${item.name}: ${msg}` };
}

export function moveToDepot(player, itemUid) {
  const idx = player.inventory.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "Não encontrado" };
  const item = player.inventory.splice(idx, 1)[0];
  player.depot = player.depot || [];
  player.depot.unshift(item);
  return { ok: true, msg: `Depositou ${item.name}` };
}

export function withdrawFromDepot(player, itemUid) {
  player.depot = player.depot || [];
  const idx = player.depot.findIndex((i) => i.uid === itemUid);
  if (idx < 0) return { ok: false, msg: "Não está no depot" };
  const item = player.depot[idx];
  if (!canCarryItem(player, item)) {
    return {
      ok: false,
      msg: `Sem CAP (${getItemWeight(item)} oz · livre ${getFreeCapacity(player)} oz)`,
    };
  }
  player.depot.splice(idx, 1);
  player.inventory.unshift(item);
  return { ok: true, msg: `Retirou ${item.name}` };
}

/**
 * Inventário com slots “infinitos”, limitado só por CAP (peso).
 * Itens stackable (creature product) agrupam pelo catalogId.
 * Equipment / exercise sempre ficam separados.
 * Se não couber na CAP → overflow pro depot.
 */
export function addToInventory(player, item) {
  player.inventory = player.inventory || [];
  player.depot = player.depot || [];

  // empilha produto de criatura no mesmo catalogId
  if (isStackableItem(item) && item.catalogId) {
    const addCount = Math.max(1, Number(item.count) || 1);
    const existing = player.inventory.find(
      (i) =>
        isStackableItem(i) &&
        i.catalogId === item.catalogId
    );
    if (existing) {
      const unit =
        existing.weight != null
          ? Number(existing.weight)
          : item.weight != null
            ? Number(item.weight)
            : 0.5;
      const extraW = unit * addCount;
      if (getFreeCapacity(player) + 0.001 < extraW) {
        // tenta depot
        const dep = player.depot.find(
          (i) => isStackableItem(i) && i.catalogId === item.catalogId
        );
        if (dep) {
          dep.count = (Number(dep.count) || 1) + addCount;
        } else {
          item.count = addCount;
          player.depot.unshift(item);
        }
        return { overflow: true, reason: "cap", stacked: true };
      }
      existing.count = (Number(existing.count) || 1) + addCount;
      return { overflow: false, stacked: true };
    }
  }

  if (!canCarryItem(player, item)) {
    player.depot.unshift(item);
    return { overflow: true, reason: "cap" };
  }
  player.inventory.unshift(item);
  return { overflow: false };
}

export function migratePlayer(raw, classId, name) {
  const base = createPlayer(classId || raw?.classId || "warrior", name || raw?.name || "Herói");

  if (!raw || typeof raw !== "object") return base;

  // Idle: preserva hunt e treino entre F5 / reabrir o jogo
  const huntId =
    raw.currentHuntId != null && String(raw.currentHuntId).length
      ? String(raw.currentHuntId)
      : null;
  const wasHunting =
    !!huntId &&
    (raw.location === "instance" || raw.activity === "hunting");
  const wasTraining =
    raw.activity === "training" && !!raw.trainSkillKey && !wasHunting;

  const player = {
    ...base,
    ...raw,
    name: name || raw.name || base.name,
    classId: classId || raw.classId || base.classId,
    equipment: normalizeEquipment(raw.equipment),
    fighting: normalizeFighting(
      raw.fighting || base.fighting,
      classId || raw.classId || base.classId
    ),
    skillProgress: normalizeSkillProgress(
      raw.skillProgress || base.skillProgress,
      classId || raw.classId || base.classId
    ),
    depot: (raw.depot || []).map((it) => patchWandRodItem(it)),
    inventory: (raw.inventory || []).map((it) => patchWandRodItem(it)),
    spellCds: raw.spellCds || {},
    spellGroupCds: {
      attack: 0,
      healing: 0,
      support: 0,
      ...(raw.spellGroupCds && typeof raw.spellGroupCds === "object"
        ? raw.spellGroupCds
        : {}),
    },
    potionCds: {},
    potionCdUntil: Number(raw.potionCdUntil) || 0,
    combatSetup: normalizeCombatSetup(raw.combatSetup),
    lureId: normalizeLureId(raw.lureId || DEFAULT_LURE_ID),
    location: wasHunting ? "instance" : "hub",
    currentHuntId: wasHunting ? huntId : null,
    activity: wasHunting ? "hunting" : wasTraining ? "training" : "idle",
    trainSkillKey: wasTraining ? raw.trainSkillKey : null,
    trainMode: wasTraining ? raw.trainMode || "dummy" : null,
    trainExerciseUid:
      wasTraining && raw.trainMode === "exercise"
        ? raw.trainExerciseUid || null
        : null,
    trainOfflineAt: raw.trainOfflineAt || raw.staminaUpdatedAt || Date.now(),
    exerciseTrainAt: raw.exerciseTrainAt || raw.trainOfflineAt || Date.now(),
    huntOfflineAt: raw.huntOfflineAt || raw.staminaUpdatedAt || Date.now(),
    offlineTrainLeft: raw.offlineTrainLeft,
    offlineTrainMax: raw.offlineTrainMax,
    offlineTrainDay: raw.offlineTrainDay,
    // sessões de analyzer (sobrevivem F5) — nested + flat
    savedHuntSession: wasHunting ? raw.savedHuntSession || null : null,
    savedTrainSession: wasTraining ? raw.savedTrainSession || null : null,
    trainSessionStartedAt: wasTraining ? raw.trainSessionStartedAt ?? null : null,
    trainSessionSkillStart: wasTraining ? raw.trainSessionSkillStart ?? null : null,
    trainSessionSkillBest: wasTraining ? raw.trainSessionSkillBest ?? null : null,
    trainSessionMode: wasTraining ? raw.trainSessionMode ?? null : null,
    trainSessionSkillKey: wasTraining ? raw.trainSessionSkillKey ?? null : null,
    savedInstanceKills: wasHunting
      ? Number(raw.savedInstanceKills) || 0
      : 0,
    buffs: { atk: 0, def: 0, turns: 0 },
    blessings: Array.isArray(raw.blessings) ? [...raw.blessings] : [],
  };

  ensureStaminaFields(player);
  ensureVitalsRegenFields(player);
  // Hunt: stamina + progresso ficam em syncOfflineHunting (evita dreno duplo).
  // Hub / treino: regen de stamina normal.
  if (!wasHunting) {
    syncStamina(player);
  }
  // HP/Mana regen offline (todos os bonecos)
  if (player.hp != null && player.mana != null) {
    syncVitalsRegen(player);
  }

  delete player.skills;
  delete player.skillPoints;
  delete player.gems;
  delete player.highestZoneIndex;
  delete player.currentZoneId;
  delete player.accessory;

  normalizeLevelXp(player);
  // Garante HP/Mana iniciais se null (server) e corrige pool antigo (mage com 5 mana)
  {
    const { hpMax, manaMax } = getVitals(player);
    if (player.hp == null) player.hp = hpMax;
    if (player.mana == null) player.mana = manaMax;
    // saves com mana floor 5 da fórmula 30L−150 → enche até o max novo
    if (
      (player.classId === "mage" || player.classId === "druid") &&
      Number(player.mana) <= 5 &&
      manaMax > 5
    ) {
      player.mana = manaMax;
    }
  }
  clampVitals(player);
  return player;
}

export function isSpellUnlocked(player, spell) {
  return player.level >= spell.unlockLevel;
}

export function getUnlockedSpells(player) {
  return spellsForClass(player.classId).filter((s) => isSpellUnlocked(player, s));
}
