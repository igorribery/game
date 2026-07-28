/**
 * Progresso de hunt offline (idle) — F5, minimizar aba, fechar e reabrir.
 *
 * Enquanto o jogo está aberto na hunt, o combatTick roda ao vivo.
 * Quando a aba some / refresh, o tempo é creditado aqui na volta.
 *
 * Estimativa por ciclo: tempo de pack (mobs × ~2.2s) + CD de respawn (speed).
 * Stamina drena 1:1 com minutos de hunt (igual online).
 */

import { getHunt, getHuntMonsterPool } from "../data/hunts";
import { createMonster } from "../data/monsters";
import { getLureOption } from "../data/lure";
import { weaponSkillKey } from "../data/classes";
import {
  getHuntSpawnCooldownSec,
  HUNT_SPAWN_BASE_SEC,
} from "./combat";
import { gainXp, trainSkill, getFinalStats, clampVitals } from "./player";
import { ensureStaminaFields } from "./stamina";
import { SKILL_SOURCE } from "./offlineTrain";

/** Máx. de progresso offline de uma vez (12h). */
export const OFFLINE_HUNT_MAX_MS = 12 * 60 * 60 * 1000;

/** Tempo médio por monstro em combate (ms) — ~2 ticks de 1.1s. */
const MS_PER_MOB = 2200;

export function ensureHuntOfflineFields(player: any) {
  if (!player) return player;
  if (player.huntOfflineAt == null) {
    player.huntOfflineAt = Date.now();
  }
  return player;
}

export function markHuntOfflineClock(player: any, now = Date.now()) {
  ensureHuntOfflineFields(player);
  player.huntOfflineAt = now;
}

function avgMobStats(hunt: any) {
  const pool = getHuntMonsterPool(hunt);
  if (!pool.length) {
    return { xp: 10, gold: 3, lootChance: 0.05 };
  }
  let wTotal = 0;
  let xp = 0;
  let gold = 0;
  let lootChance = 0;
  for (const m of pool) {
    const w = Math.max(1, Number(m.weight) || 1);
    let mob;
    try {
      mob = createMonster(m.id, m.level);
    } catch {
      continue;
    }
    wTotal += w;
    xp += mob.xp * w;
    gold += mob.gold * w;
    lootChance += (mob.lootChance || 0) * w;
  }
  if (wTotal <= 0) return { xp: 10, gold: 3, lootChance: 0.05 };
  return {
    xp: xp / wTotal,
    gold: gold / wTotal,
    lootChance: lootChance / wTotal,
  };
}

/** Kills por minuto com o lure + speed atuais. */
export function estimateKillsPerMinute(player: any) {
  const lure = getLureOption(player.lureId);
  const avgPack = (lure.min + lure.max) / 2;
  let cdSec = HUNT_SPAWN_BASE_SEC;
  try {
    cdSec = getHuntSpawnCooldownSec(player);
  } catch {
    /* ignore */
  }
  const combatMs = avgPack * MS_PER_MOB;
  const cycleMs = combatMs + cdSec * 1000;
  if (cycleMs <= 0) return 1;
  return (avgPack / cycleMs) * 60_000;
}

/**
 * Aplica hunt offline desde huntOfflineAt.
 * Só se activity=hunting / location=instance e currentHuntId válido.
 */
export function syncOfflineHunting(player: any, now = Date.now()) {
  ensureStaminaFields(player);
  ensureHuntOfflineFields(player);

  const hunting =
    (player.activity === "hunting" || player.location === "instance") &&
    !!player.currentHuntId;

  if (!hunting) {
    player.huntOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: false,
      leftHunt: false,
    };
  }

  const hunt = getHunt(player.currentHuntId);
  if (!hunt) {
    player.location = "hub";
    player.currentHuntId = null;
    player.activity = "idle";
    player.huntOfflineAt = now;
    player.staminaUpdatedAt = now;
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: false,
      leftHunt: true,
    };
  }

  player.location = "instance";
  player.activity = "hunting";

  const last = Number(player.huntOfflineAt) || now;
  const elapsedMs = Math.min(OFFLINE_HUNT_MAX_MS, Math.max(0, now - last));
  // a partir de 10s — F5 rápido ainda conta se ficou um pouco fora
  if (elapsedMs < 10_000) {
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: false,
      leftHunt: false,
    };
  }

  // stamina 1:1 com minutos de hunt (fracionário)
  const elapsedMin = elapsedMs / 60_000;
  const sta = Math.max(0, Number(player.stamina) || 0);
  const useMin = Math.min(elapsedMin, sta);
  if (useMin <= 0) {
    // sem stamina → sai da hunt (igual online)
    player.location = "hub";
    player.currentHuntId = null;
    player.activity = "idle";
    player.stamina = 0;
    player.staminaUpdatedAt = now;
    player.huntOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      kills: 0,
      xp: 0,
      rawXp: 0,
      gold: 0,
      lootGold: 0,
      leveled: 0,
      ups: 0,
      staminaOut: true,
      leftHunt: true,
    };
  }

  const kpm = estimateKillsPerMinute(player);
  const kills = Math.max(0, Math.floor(kpm * useMin));
  const avg = avgMobStats(hunt);
  const xpBonus = hunt.xpBonus || 1;

  let totalRaw = 0;
  let totalGained = 0;
  let totalGold = 0;
  let totalLoot = 0;
  let leveled = 0;
  let ups = 0;

  // processa em blocos p/ bônus de stamina mudar ao drenar
  const block = Math.max(1, Math.min(5, useMin));
  let leftMin = useMin;
  let leftKills = kills;

  while (leftMin > 0 && leftKills >= 0) {
    const chunkMin = Math.min(block, leftMin);
    const chunkKills =
      leftMin === chunkMin
        ? leftKills
        : Math.floor((kills * chunkMin) / useMin);
    const n = Math.max(0, chunkKills);

    for (let i = 0; i < n; i++) {
      const raw = Math.round(avg.xp * xpBonus);
      const r = gainXp(player, raw);
      totalRaw += r.raw ?? raw;
      totalGained += r.gained ?? raw;
      leveled += r.leveled || 0;
      totalGold += Math.round(avg.gold);
    }

    // skill de arma + residual shield (hunt = 80% dummy)
    if (n > 0) {
      const sk = weaponSkillKey(player);
      // ~3 pts/kill base (ticks de combate offline)
      const pts = n * 3 * SKILL_SOURCE.hunt;
      if (sk) ups += trainSkill(player, sk, pts, { source: "hunt" });
      if (player.classId === "warrior") {
        ups += trainSkill(player, "shielding", pts * 0.6, { source: "hunt" });
      } else if (player.classId === "mage" || player.classId === "druid") {
        ups += trainSkill(player, "shielding", pts * 0.2, { source: "hunt" });
      }
    }

    // loot resumido em ouro (não gera itens offline — evita flood no inv)
    const luck = Number(getFinalStats(player).luck) || 0;
    const dropP = Math.min(0.55, (avg.lootChance || 0.05) + luck * 0.008);
    totalLoot += Math.round(n * dropP * (avg.gold * 2.5 + 8));

    player.stamina = Math.max(0, (player.stamina || 0) - chunkMin);
    leftMin -= chunkMin;
    leftKills -= n;
    if (player.stamina <= 0) break;
  }

  player.gold = Math.max(0, Math.floor((player.gold || 0) + totalGold + totalLoot));
  player.kills = Math.max(0, Math.floor((player.kills || 0) + kills));
  player.staminaUpdatedAt = now;
  player.huntOfflineAt = last + useMin * 60_000;

  let leftHunt = false;
  let staminaOut = false;
  if (player.stamina <= 0) {
    player.stamina = 0;
    player.location = "hub";
    player.currentHuntId = null;
    player.activity = "idle";
    player.huntOfflineAt = now;
    leftHunt = true;
    staminaOut = true;
  }

  clampVitals(player);

  return {
    applied: kills > 0 || useMin > 0,
    minutes: useMin,
    kills,
    xp: totalGained,
    rawXp: totalRaw,
    gold: totalGold,
    lootGold: totalLoot,
    leveled,
    ups,
    staminaOut,
    leftHunt,
    huntName: hunt.name,
    huntIcon: hunt.icon,
  };
}

export function offlineHuntToast(
  result: ReturnType<typeof syncOfflineHunting>
): string | null {
  if (!result) return null;
  if (result.staminaOut && !result.applied) {
    return "Stamina esgotada offline — voltou ao templo.";
  }
  if (!result.applied || !result.minutes) return null;
  const h = Math.floor(result.minutes / 60);
  const m = result.minutes % 60;
  const t = h > 0 ? `${h}h ${m}m` : `${m}m`;
  const name = result.huntName || "Hunt";
  const parts = [
    `Hunt offline (${name}): ${t}`,
    `${result.kills} kills`,
    `+${Math.floor(result.xp)} XP`,
    `+${Math.floor(result.gold + (result.lootGold || 0))} 🪙`,
  ];
  if (result.leveled > 0) parts.push(`+${result.leveled} level`);
  if (result.staminaOut) parts.push("stamina acabou → cidade");
  return parts.join(" · ");
}
