/**
 * Treino offline (dummy) — 12h por dia, estilo Tibia offline training.
 *
 * - Online (drawer aberto): tick ao vivo, não consome a cota diária
 * - Offline (saiu do jogo com activity=training): simula dummy e gasta a cota
 * - Hunt: usa SKILL_SOURCE.hunt (20% a menos que dummy) em combat.ts
 *
 * Rate dummy free: 50 pts/min · tick ~0.333 pts / 2s.
 * Exercise (pago) em EXERCISE_POINTS_PER_MINUTE (290).
 */

import { trainSkill } from "./player";
import { FIGHTING_LABELS } from "../data/classes";

/** Cota diária de treino offline (minutos) */
export const OFFLINE_TRAIN_MAX_MINUTES = 12 * 60; // 720 = 12h

/** Pontos de skill por minuto no dummy free */
export const DUMMY_POINTS_PER_MINUTE = 150;

/** Pontos por tick online do dummy (a cada 2s) = 10/min */
export const DUMMY_POINTS_PER_TICK = 10 / 30; // 0.333…

/** Mults de fonte de skill */
export const SKILL_SOURCE = {
  /** Dummy online / offline */
  dummy: 1.0,
  /** Hunt: 20% a menos que o dummy */
  hunt: 0.8,
} as const;

export type SkillSource = keyof typeof SKILL_SOURCE;

function dayKey(d = new Date()): string {
  // dia local do jogador
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ensureOfflineTrainFields(player: any) {
  if (!player) return player;
  if (player.offlineTrainMax == null) {
    player.offlineTrainMax = OFFLINE_TRAIN_MAX_MINUTES;
  }
  if (player.offlineTrainLeft == null) {
    player.offlineTrainLeft = OFFLINE_TRAIN_MAX_MINUTES;
  }
  if (!player.offlineTrainDay) {
    player.offlineTrainDay = dayKey();
  }
  // reset diário
  const today = dayKey();
  if (player.offlineTrainDay !== today) {
    player.offlineTrainDay = today;
    player.offlineTrainLeft = player.offlineTrainMax;
  }
  if (player.trainOfflineAt == null) {
    player.trainOfflineAt = Date.now();
  }
  return player;
}

export function formatOfflineTrainLeft(player: any): string {
  ensureOfflineTrainFields(player);
  const m = Math.max(0, Math.floor(player.offlineTrainLeft || 0));
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${h}h ${String(min).padStart(2, "0")}m`;
}

/**
 * Aplica treino offline desde trainOfflineAt.
 * Só se activity === "training", modo dummy e houver trainSkillKey.
 * Exercise weapons usam exerciseTrain.syncExerciseTraining.
 */
export function syncOfflineTraining(player: any, now = Date.now()) {
  ensureOfflineTrainFields(player);

  const key = player.trainSkillKey;
  // exercise = outro sistema (cargas da varinha)
  if (player.trainMode === "exercise") {
    player.trainOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: null as string | null,
      exhausted: false,
      ups: 0,
    };
  }

  if (player.activity !== "training" || !key) {
    player.trainOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: null as string | null,
      exhausted: false,
      ups: 0,
    };
  }

  const last = Number(player.trainOfflineAt) || now;
  const elapsedMs = Math.max(0, now - last);
  // aplica a partir de 5s (antes só 1 min cheio — F5/minimize parecia “não treinar”)
  if (elapsedMs < 5_000) {
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: key,
      exhausted: false,
      ups: 0,
    };
  }

  const left = Math.max(0, Number(player.offlineTrainLeft) || 0);
  if (left <= 0) {
    // avança relógio pra não acumular ao regenerar no dia seguinte sem processar
    player.trainOfflineAt = now;
    return {
      applied: false,
      minutes: 0,
      points: 0,
      skillKey: key,
      exhausted: true,
      ups: 0,
    };
  }

  // cota em minutos fracionários
  const elapsedMin = elapsedMs / 60_000;
  const useMin = Math.min(elapsedMin, left);
  const points = useMin * DUMMY_POINTS_PER_MINUTE * SKILL_SOURCE.dummy;

  let ups = 0;
  ups += trainSkill(player, key, points, { source: "dummy" });
  // Shielding no dummy: knight sim; mages residual; paladin não
  if (key !== "shielding") {
    const cid = player.classId;
    if (cid === "warrior") {
      ups += trainSkill(player, "shielding", points, { source: "dummy" });
    } else if (cid === "mage" || cid === "druid") {
      // bem menos pts → mal chega ~30
      ups += trainSkill(player, "shielding", points * 0.35, { source: "dummy" });
    }
  }

  player.offlineTrainLeft = Math.max(0, left - useMin);
  player.trainOfflineAt = last + useMin * 60_000;

  return {
    applied: useMin > 0,
    minutes: useMin,
    points,
    skillKey: key,
    exhausted: player.offlineTrainLeft <= 0,
    ups,
    label: FIGHTING_LABELS[key] || key,
  };
}

/** Marca início de janela offline (ao fechar o jogo / sair do dummy visual). */
export function markOfflineTrainClock(player: any, now = Date.now()) {
  ensureOfflineTrainFields(player);
  player.trainOfflineAt = now;
}

/** Formata resumo pro toast */
export function offlineTrainToast(result: ReturnType<typeof syncOfflineTraining>): string | null {
  if (!result.applied || !result.minutes) {
    if (result.exhausted && result.skillKey) {
      return "Cota de treino offline esgotada (12h/dia). Volta amanhã ou treina online.";
    }
    return null;
  }
  const h = Math.floor(result.minutes / 60);
  const m = result.minutes % 60;
  const t = h > 0 ? `${h}h ${m}m` : `${m}m`;
  return `Treino offline: ${t} em ${result.label} + Shielding (+${Math.round(result.points)} pts)`;
}
