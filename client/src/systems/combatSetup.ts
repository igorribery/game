// @ts-nocheck
/**
 * Hotbar de combate (estilo TBH):
 * - 4 slots de cura (pote HP ou spell) + threshold HP% (+/- 5%)
 * - 1 slot de mana (pote) + threshold Mana% (+/- 5%)
 * - 4 slots de ataque (spell ou básico)
 * - 1 slot de flecha (só paladin) — infinita, gold por tiro
 *
 * Slot: "pot:id" | "spell:id" | "basic" | null
 * Arrow: id da flecha em ARROWS | null
 */
import {
  SPELLS,
  spellsForClass,
  resolveSpellId,
  getSpell,
  spellPrimaryGroup,
} from "../data/spells";
import {
  POTIONS,
  POTION_LIST,
  isPotionOnGlobalCd,
  potionGlobalCdLeftSec,
  canUsePotionInContext,
  isFreePotion,
} from "../data/potions";
import { FREE_POTION_MAX_HUNT_LEVEL } from "../data/hunts";
import { ARROWS, ARROW_LIST, getArrow } from "../data/arrows";

/** Texto de nível nas opções do picker */
function lvTag(unlockLevel) {
  const n = Number(unlockLevel) || 0;
  return `Lv.${n}`;
}

function isLocked(player, unlockLevel) {
  return (player?.level || 1) < (Number(unlockLevel) || 0);
}

/**
 * Quando usar magia de ataque, conforme qtd de monstros vivos no box (lure 1–8).
 *  "1"  = só se tiver exatamente 1 monstro (alvo único)
 *  "1+" = sempre que tiver monstro
 *  "2+" … "8+" = se tiver pelo menos N monstros (AoE)
 */
export const ATTACK_MOB_OPTIONS = [
  "1",
  "1+",
  "2+",
  "3+",
  "4+",
  "5+",
  "6+",
  "7+",
  "8+",
];

export function normalizeAttackWhen(v) {
  if (v != null && ATTACK_MOB_OPTIONS.includes(String(v))) return String(v);
  // legado attackPct (5–100) → 1+ (sempre)
  return "1+";
}

/** aliveCount monstro vivos casa com a regra do slot? */
export function attackWhenMatches(aliveCount, when) {
  const w = normalizeAttackWhen(when);
  const n = Math.max(0, Math.floor(Number(aliveCount) || 0));
  if (w === "1") return n === 1;
  if (w === "1+") return n >= 1;
  const min = parseInt(w, 10); // "3+" → 3
  if (!Number.isFinite(min)) return n >= 1;
  return n >= min;
}

export function cycleAttackWhen(current, delta = 1) {
  const cur = normalizeAttackWhen(current);
  let i = ATTACK_MOB_OPTIONS.indexOf(cur);
  if (i < 0) i = 1; // 1+
  const len = ATTACK_MOB_OPTIONS.length;
  i = (i + (delta >= 0 ? 1 : -1) + len) % len;
  return ATTACK_MOB_OPTIONS[i];
}

export function defaultCombatSetup() {
  return {
    heal: [null, null, null, null],
    healPct: [90, 80, 70, 60], // usa se HP% do player <= valor
    mana: null,
    manaPct: 35, // usa se Mana% <= valor
    attack: [null, null, null, null],
    /** qtd de monstros: "1" | "1+" | "2+" … "8+" */
    attackWhen: ["1+", "1+", "1+", "1+"],
    /** id da flecha selecionada (paladin) */
    arrow: null,
  };
}

export function clampPct(n) {
  const v = Math.round(Number(n) / 5) * 5;
  return Math.max(5, Math.min(100, v || 5));
}

/** Migra spell:xxx legado (mag_heal_0 → exura, etc.). */
function migrateSlotId(slot) {
  if (!slot || typeof slot !== "string") return slot || null;
  if (slot.startsWith("spell:")) {
    const id = resolveSpellId(slot.slice(6));
    return id ? `spell:${id}` : slot;
  }
  return slot;
}

export function normalizeCombatSetup(raw) {
  const d = defaultCombatSetup();
  if (!raw || typeof raw !== "object") return d;
  if (Array.isArray(raw.heal)) {
    for (let i = 0; i < 4; i++) d.heal[i] = migrateSlotId(raw.heal[i] || null);
  }
  if (Array.isArray(raw.healPct)) {
    for (let i = 0; i < 4; i++) d.healPct[i] = clampPct(raw.healPct[i] ?? d.healPct[i]);
  }
  d.mana = raw.mana || null;
  d.manaPct = clampPct(raw.manaPct ?? 40);
  if (Array.isArray(raw.attack)) {
    for (let i = 0; i < 4; i++) d.attack[i] = migrateSlotId(raw.attack[i] || null);
  }
  // attackWhen (novo) ou migra attackPct antigo
  if (Array.isArray(raw.attackWhen)) {
    for (let i = 0; i < 4; i++) {
      d.attackWhen[i] = normalizeAttackWhen(raw.attackWhen[i] ?? d.attackWhen[i]);
    }
  } else if (Array.isArray(raw.attackPct)) {
    // legado % de HP monstro → default 1+ (sempre)
    for (let i = 0; i < 4; i++) d.attackWhen[i] = "1+";
  }
  // flecha: id direto ou legado "arrow:id"
  if (raw.arrow) {
    const id = String(raw.arrow).startsWith("arrow:")
      ? String(raw.arrow).slice(6)
      : String(raw.arrow);
    d.arrow = ARROWS[id] ? id : null;
  } else {
    d.arrow = null;
  }
  return d;
}

export function healOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "➕", kind: "empty", locked: false, sub: "" },
  ];
  // todas as poções HP (bloqueadas se sem level / grátis fora de hunt ≤8)
  for (const p of POTION_LIST.filter((x) => x.type === "hp")) {
    const levelLock = isLocked(player, p.unlockLevel);
    const ctx = canUsePotionInContext(player, p);
    const freeBlock = isFreePotion(p) && !ctx.ok;
    const locked = levelLock || freeBlock;
    const freeTag = isFreePotion(p)
      ? ` · grátis (hunts ≤${FREE_POTION_MAX_HUNT_LEVEL})`
      : p.cost
        ? ` · ${p.cost}🪙`
        : "";
    opts.push({
      value: `pot:${p.id}`,
      label: p.name,
      sub: freeBlock
        ? `🔒 Só hunts ≤ Lv.${FREE_POTION_MAX_HUNT_LEVEL}`
        : `${lvTag(p.unlockLevel)} · ${p.healMin}–${p.healMax} HP${freeTag} · CD 1s`,
      icon: p.icon,
      kind: "pot",
      locked,
      unlockLevel: p.unlockLevel,
    });
  }
  // todas as spells de cura da classe
  for (const s of spellsForClass(player.classId)) {
    if (s.effect?.kind !== "heal") continue;
    const locked = isLocked(player, s.unlockLevel);
    opts.push({
      value: `spell:${s.id}`,
      label: s.name,
      sub: `${lvTag(s.unlockLevel)} · Spell · ${s.mana} mana · CD ${s.cooldown}`,
      icon: s.icon,
      kind: "spell",
      locked,
      unlockLevel: s.unlockLevel,
    });
  }
  return opts;
}

export function manaOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "➕", kind: "empty", locked: false, sub: "" },
  ];
  for (const p of POTION_LIST.filter((x) => x.type === "mana")) {
    const levelLock = isLocked(player, p.unlockLevel);
    const ctx = canUsePotionInContext(player, p);
    const freeBlock = isFreePotion(p) && !ctx.ok;
    const locked = levelLock || freeBlock;
    const freeTag = isFreePotion(p)
      ? ` · grátis (hunts ≤${FREE_POTION_MAX_HUNT_LEVEL})`
      : p.cost
        ? ` · ${p.cost}🪙`
        : "";
    opts.push({
      value: `pot:${p.id}`,
      label: p.name,
      sub: freeBlock
        ? `🔒 Só hunts ≤ Lv.${FREE_POTION_MAX_HUNT_LEVEL}`
        : `${lvTag(p.unlockLevel)} · ${p.manaMin}–${p.manaMax} MP${freeTag} · CD 1s`,
      icon: p.icon,
      kind: "pot",
      locked,
      unlockLevel: p.unlockLevel,
    });
  }
  return opts;
}

export function attackOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "➕", kind: "empty", locked: false, sub: "" },
  ];
  for (const s of spellsForClass(player.classId)) {
    if (s.effect?.kind === "heal") continue;
    const locked = isLocked(player, s.unlockLevel);
    opts.push({
      value: `spell:${s.id}`,
      label: s.name,
      sub: `${lvTag(s.unlockLevel)} · ${s.mana} mana · CD ${s.cooldown}`,
      icon: s.icon,
      kind: "spell",
      locked,
      unlockLevel: s.unlockLevel,
    });
  }
  return opts;
}

/** Opções de flecha (só paladin). Value = id da flecha. Todas listadas; locked se sem level. */
export function arrowOptions(player) {
  const opts = [
    { value: "", label: "Vazio", icon: "➕", kind: "empty", locked: false, sub: "" },
  ];
  for (const a of ARROW_LIST) {
    const locked = isLocked(player, a.unlockLevel);
    opts.push({
      value: a.id,
      label: a.name,
      sub: `${lvTag(a.unlockLevel)} · +${a.atk} ATK${a.cost ? ` · ${a.cost}🪙/tiro` : " · grátis"}`,
      icon: a.icon,
      kind: "arrow",
      locked,
      unlockLevel: a.unlockLevel,
    });
  }
  return opts;
}

export function parseSlot(value) {
  if (!value) return null;
  if (value === "basic") return { kind: "basic" };
  if (value.startsWith("pot:")) {
    const id = value.slice(4);
    return { kind: "pot", id, potion: POTIONS[id] };
  }
  if (value.startsWith("spell:")) {
    const id = value.slice(6);
    const spell = getSpell(id) || SPELLS[id];
    return { kind: "spell", id: spell?.id || id, spell };
  }
  return null;
}

export function slotDisplay(value) {
  if (!value) return { icon: "➕", label: "" };
  if (value === "basic") return { icon: "⚔️", label: "Básico" };
  // flecha: id direto em ARROWS
  const arrow = getArrow(value);
  if (arrow) return { icon: arrow.icon, label: arrow.name };
  const p = parseSlot(value);
  if (p?.kind === "pot" && p.potion) return { icon: p.potion.icon, label: p.potion.name };
  if (p?.kind === "spell" && p.spell) return { icon: p.spell.icon, label: p.spell.name };
  return { icon: "❓", label: "?" };
}

/** Flecha equipada no hotbar do paladin (ou null). */
export function getSelectedArrow(player) {
  const setup = normalizeCombatSetup(player?.combatSetup);
  return getArrow(setup.arrow);
}

/** Pode pagar e usar a flecha agora? */
export function canAffordArrow(player, arrow) {
  if (!arrow) return false;
  if (player.level < arrow.unlockLevel) return false;
  if (arrow.cost > 0 && (player.gold || 0) < arrow.cost) return false;
  return true;
}

/**
 * Consome gold de 1 tiro com a flecha selecionada.
 * @returns { ok, cost, arrow } — ok false se sem flecha ou sem gold
 */
export function chargeArrowShot(player) {
  const arrow = getSelectedArrow(player);
  if (!arrow) return { ok: false, cost: 0, arrow: null, reason: "none" };
  if (player.level < arrow.unlockLevel) {
    return { ok: false, cost: 0, arrow, reason: "level" };
  }
  if (arrow.cost > 0) {
    if ((player.gold || 0) < arrow.cost) {
      return { ok: false, cost: 0, arrow, reason: "gold" };
    }
    player.gold -= arrow.cost;
  }
  return { ok: true, cost: arrow.cost || 0, arrow, reason: null };
}

function spellReady(player, spell) {
  if (!spell) return false;
  if (player.level < spell.unlockLevel) return false;
  // CD próprio
  if ((player.spellCds?.[spell.id] || 0) > 0) return false;
  // CD de grupo primário (Attack / Healing / Support são independentes)
  const group = spellPrimaryGroup(spell);
  const gcds = player.spellGroupCds || {};
  if ((gcds[group] || 0) > 0) return false;
  if (player.mana < spell.mana) return false;
  return true;
}

function potReady(player, potion) {
  if (!potion) return false;
  if (player.level < potion.unlockLevel) return false;
  // grátis: só hunts ≤ Lv.8
  if (!canUsePotionInContext(player, potion).ok) return false;
  // Tibia: 1s global entre QUALQUER poção (HP e Mana compartilham)
  if (isPotionOnGlobalCd(player)) return false;
  if (potion.cost > 0 && player.gold < potion.cost) return false;
  return true;
}

export { isPotionOnGlobalCd, potionGlobalCdLeftSec };

/**
 * Ação por prioridade + thresholds.
 * Cura:  se HP% do player <= threshold
 * Mana:  se Mana% <= threshold
 * Atk:   se qtd de monstros vivos casa com attackWhen (1 / 1+ / 2+ … 8+)
 */
/**
 * Turno completo (Tibia-like): cura e ataque no MESMO tick.
 * Grupos primários separados → heal não bloqueia attack.
 */
export function pickTurnActions(
  player,
  hpMax,
  manaMax,
  targetEnemy = null,
  aliveCount = 1
) {
  const setup = normalizeCombatSetup(player.combatSetup);
  const hpPct = Math.round((player.hp / Math.max(1, hpMax)) * 100);
  const manaPctNow = Math.round((player.mana / Math.max(1, manaMax)) * 100);
  const mobs = Math.max(0, Math.floor(Number(aliveCount) || 0));

  const wandCost = Math.max(
    1,
    Math.floor(Number(player?.equipment?.weapon?.manaPerShot) || 1)
  );
  const needsManaToAttack =
    player.classId === "mage" || player.classId === "druid";
  const manaCritical =
    needsManaToAttack && (player.mana || 0) < wandCost;

  let heal = null;
  let mana = null;
  let attack = null;

  // Mana pot (pode rodar junto com cura/ataque se CD global livre)
  if (setup.mana) {
    const thr = setup.manaPct ?? 40;
    if (manaPctNow <= thr || manaCritical) {
      const p = parseSlot(setup.mana);
      if (p?.kind === "pot" && potReady(player, p.potion) && p.potion.type === "mana") {
        mana = { type: "mana", value: setup.mana, parsed: p };
      }
    }
  }

  // Cura (grupo Healing) — independente do ataque
  for (let i = 0; i < 4; i++) {
    const slot = setup.heal[i];
    const thr = setup.healPct[i] ?? 70;
    if (!slot) continue;
    if (hpPct > thr) continue;
    const p = parseSlot(slot);
    if (!p) continue;
    if (p.kind === "pot" && potReady(player, p.potion) && p.potion.type === "hp") {
      heal = { type: "heal", value: slot, parsed: p };
      break;
    }
    if (p.kind === "spell" && spellReady(player, p.spell)) {
      heal = { type: "heal", value: slot, parsed: p };
      break;
    }
  }

  // Ataque (grupo Attack) ou básico
  for (let i = 0; i < 4; i++) {
    const slot = setup.attack[i];
    if (!slot) continue;
    const when = setup.attackWhen?.[i] ?? "1+";
    if (!attackWhenMatches(mobs, when)) continue;
    const p = parseSlot(slot);
    if (!p) continue;
    if (p.kind === "basic") {
      attack = { type: "basic", value: "basic", parsed: p };
      break;
    }
    if (p.kind === "spell" && spellReady(player, p.spell)) {
      attack = { type: "attack", value: slot, parsed: p, index: i, when };
      break;
    }
  }
  if (!attack) {
    attack = { type: "basic", value: "basic", parsed: { kind: "basic" } };
  }

  return { heal, mana, attack };
}

/** @deprecated use pickTurnActions — mantido p/ callers antigos */
export function pickPriorityAction(
  player,
  hpMax,
  manaMax,
  targetEnemy = null,
  aliveCount = 1
) {
  const t = pickTurnActions(player, hpMax, manaMax, targetEnemy, aliveCount);
  return t.heal || t.mana || t.attack || { type: "basic", value: "basic", parsed: { kind: "basic" } };
}
