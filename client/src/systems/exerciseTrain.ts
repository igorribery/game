// @ts-nocheck
/**
 * Treino com exercise weapon (varinha de treino).
 * - Consome charges ao longo do tempo
 * - NÃO usa cota offline 12h do dummy
 * - Rate bem maior que dummy (EXERCISE_POINTS_PER_MINUTE)
 */
import { trainSkill } from "./player";
import { FIGHTING_LABELS } from "../data/classes";
import {
  EXERCISE_POINTS_PER_MINUTE,
  isExerciseItem,
  normalizeExerciseItem,
  classCanUseExercise,
  secondsPerCharge,
  type ExerciseKind,
} from "../data/exerciseWeapons";

// re-export normalize for callers that only import exerciseTrain
export { normalizeExerciseItem };

/** Offline / online clock field for exercise */
export function ensureExerciseTrainFields(player) {
  if (!player) return player;
  if (player.trainMode == null) player.trainMode = null; // "dummy" | "exercise"
  if (player.trainExerciseUid == null) player.trainExerciseUid = null;
  if (player.exerciseTrainAt == null) player.exerciseTrainAt = Date.now();
  return player;
}

export function markExerciseTrainClock(player, now = Date.now()) {
  ensureExerciseTrainFields(player);
  player.exerciseTrainAt = now;
}

/** Busca item exercise no inventário ou equipado (weapon). */
export function findExerciseItem(player, uid) {
  if (!player || !uid) return null;
  const inv = player.inventory || [];
  let item = inv.find((i) => i.uid === uid);
  if (item) return normalizeExerciseItem(item);
  const w = player.equipment?.weapon;
  if (w?.uid === uid) return normalizeExerciseItem(w);
  return null;
}

/** Todas as varinhas de treino usáveis pela vocação (com charge > 0). */
export function listUsableExerciseItems(player) {
  if (!player) return [];
  const cid = player.classId;
  const bag = [...(player.inventory || [])];
  if (player.equipment?.weapon) bag.push(player.equipment.weapon);

  const seen = new Set();
  const out = [];
  for (const raw of bag) {
    if (!raw?.uid || seen.has(raw.uid)) continue;
    if (!isExerciseItem(raw)) continue;
    const item = normalizeExerciseItem(raw);
    const kind = item.exerciseKind as ExerciseKind;
    if (!kind || !classCanUseExercise(cid, kind)) continue;
    if ((Number(item.charges) || 0) <= 0) continue;
    seen.add(item.uid);
    out.push(item);
  }
  // mais cargas primeiro
  out.sort((a, b) => (b.charges || 0) - (a.charges || 0));
  return out;
}

/**
 * Atualiza item no inv/equip.
 * NÃO usa Math.floor nas charges a cada tick — isso transformava ~0.2 carga/s
 * em 1 carga/s (varinha 7h queimava em ~1h20).
 */
function removeOrUpdateExerciseItem(player, item) {
  if (!item) return;
  let charges = Number(item.charges);
  if (!Number.isFinite(charges) || charges < 0) charges = 0;
  // só zera residual minúsculo
  if (charges > 0 && charges < 0.0005) charges = 0;
  item.charges = charges;

  if (charges > 0) return;

  // zera → remove
  if (player.equipment?.weapon?.uid === item.uid) {
    player.equipment.weapon = null;
    return;
  }
  const idx = (player.inventory || []).findIndex((i) => i.uid === item.uid);
  if (idx >= 0) player.inventory.splice(idx, 1);
}

/**
 * Consome charges (pode ser fracionário) e aplica skill pts pelo tempo.
 * Rate oficial: maxCharges cobrem durationMin (ex.: 5000 → 7h).
 * 1 carga a cada (durationMin*60/maxCharges) segundos de tempo real.
 */
export function applyExerciseTraining(player, elapsedMs) {
  ensureExerciseTrainFields(player);
  const uid = player.trainExerciseUid;
  const item = findExerciseItem(player, uid);
  if (!item) {
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey: null,
      exhausted: true,
      ups: 0,
      reason: "missing",
      usedMs: 0,
    };
  }

  // garante durationMin/maxCharges oficiais do tier
  normalizeExerciseItem(item);

  const skillKey = item.exerciseSkill || player.trainSkillKey;
  let charges = Math.max(0, Number(item.charges) || 0);
  if (charges <= 0) {
    removeOrUpdateExerciseItem(player, item);
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey,
      exhausted: true,
      ups: 0,
      reason: "empty",
      usedMs: 0,
    };
  }

  const maxC = Math.max(1, Number(item.maxCharges) || charges);
  // duração SEMPRE pelo tier (500→60 · 1500→160 · 5000→420)
  const durationMin = Math.max(1, Number(item.durationMin) || 60);
  const msPerCharge = secondsPerCharge(durationMin, maxC) * 1000;
  const maxMsLeft = charges * msPerCharge;
  // cap de segurança: no máximo 12h de progresso por sync (F5 longo)
  const cappedElapsed = Math.min(Math.max(0, elapsedMs), 12 * 60 * 60 * 1000);
  const effectiveMs = Math.min(cappedElapsed, maxMsLeft);
  if (effectiveMs <= 0) {
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey,
      exhausted: false,
      ups: 0,
      usedMs: 0,
    };
  }

  const useCharges = effectiveMs / msPerCharge;
  const usedMin = effectiveMs / 60_000;
  const points = usedMin * EXERCISE_POINTS_PER_MINUTE;

  // mantém fração (4 casas) — rate real: 5000 cargas / 7h ≈ 0,198 carga/s
  item.charges = Math.max(0, Math.round((charges - useCharges) * 10000) / 10000);
  if (item.charges < 0.0005) item.charges = 0;
  removeOrUpdateExerciseItem(player, item);

  let ups = 0;
  if (skillKey && points > 0) {
    ups += trainSkill(player, skillKey, points, { source: "exercise" });
  }

  return {
    applied: effectiveMs > 0,
    chargesUsed: Math.round(useCharges * 1000) / 1000,
    points,
    skillKey,
    exhausted: (item.charges || 0) <= 0,
    ups,
    label: FIGHTING_LABELS[skillKey] || skillKey,
    minutes: usedMin,
    itemName: item.name,
    chargesLeft: Math.floor(item.charges || 0),
    usedMs: effectiveMs,
    msPerCharge,
    durationMin,
    maxCharges: maxC,
  };
}

/** Evita reentrada se vários timers chamarem no mesmo tick. */
let _exerciseSyncLock = false;

/**
 * Sync de exercise por relógio de parede.
 * Só conta o tempo desde exerciseTrainAt — chamar N vezes no mesmo segundo
 * não multiplica o gasto (avança o clock até `now` após aplicar).
 */
export function syncExerciseTraining(player, now = Date.now()) {
  ensureExerciseTrainFields(player);

  if (
    player.activity !== "training" ||
    player.trainMode !== "exercise" ||
    !player.trainExerciseUid
  ) {
    // não treina: só ancora relógio (sem gastar)
    if (player.exerciseTrainAt == null) player.exerciseTrainAt = now;
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey: null,
      exhausted: false,
      ups: 0,
    };
  }

  if (_exerciseSyncLock) {
    return {
      applied: false,
      chargesUsed: 0,
      points: 0,
      skillKey: player.trainSkillKey,
      exhausted: false,
      ups: 0,
      skipped: true,
    };
  }

  _exerciseSyncLock = true;
  try {
    const last = Number(player.exerciseTrainAt) || now;
    // nunca processa “futuro” / relógio invertido
    let elapsedMs = Math.max(0, now - last);
    // aplica a partir de 200ms
    if (elapsedMs < 200) {
      return {
        applied: false,
        chargesUsed: 0,
        points: 0,
        skillKey: player.trainSkillKey,
        exhausted: false,
        ups: 0,
      };
    }

    const r = applyExerciseTraining(player, elapsedMs);
    // SEMPRE avança o relógio para `now` (ou last+used se varinha acabou no meio).
    // Assim o mesmo intervalo real nunca é cobrado 2× por timers paralelos.
    if (r.exhausted && r.usedMs > 0 && r.usedMs < elapsedMs) {
      player.exerciseTrainAt = last + r.usedMs;
    } else {
      player.exerciseTrainAt = now;
    }

    if (r.exhausted) {
      player.activity = "idle";
      player.trainMode = null;
      player.trainExerciseUid = null;
      player.trainSkillKey = null;
    }

    return r;
  } finally {
    _exerciseSyncLock = false;
  }
}

export function exerciseTrainToast(result) {
  if (!result) return null;
  if (result.exhausted && result.reason === "missing") {
    return "Varinha de treino não encontrada — treino parado.";
  }
  if (result.exhausted && !result.applied) {
    return "Exercise weapon sem cargas — treino parado.";
  }
  if (!result.applied || !result.chargesUsed) return null;
  const pts = Math.round(result.points || 0);
  const left = result.chargesLeft ?? 0;
  return `Exercise: −${result.chargesUsed} cargas · +${pts} pts ${result.label || ""} · restam ${left}`;
}

/** ETA restante com charges atuais */
export function exerciseEtaText(item) {
  if (!item) return "—";
  normalizeExerciseItem(item);
  const charges = Math.max(0, Number(item.charges) || 0);
  const maxC = Math.max(1, Number(item.maxCharges) || charges || 1);
  const durationMin = Math.max(1, Number(item.durationMin) || 60);
  const leftMin = (charges / maxC) * durationMin;
  const h = Math.floor(leftMin / 60);
  const m = Math.floor(leftMin % 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m`;
}
