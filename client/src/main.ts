// Tipagem gradual: main é UI DOM-heavy; módulos de data/systems podem ser tipados com rigor.
// @ts-nocheck
import {
  CLASS_LIST,
  CLASSES,
  FIGHTING_KEYS,
  FIGHTING_LABELS,
  FIGHTING_ICONS,
  trainSkillsForClass,
  shieldsWithDummy,
} from "./data/classes";
import { HUNTS, getHunt, isHuntUnlocked } from "./data/hunts";
import { elementIcon, elementLabel, elementColor, ELEMENT_ORDER, elementBarClass, elementTag } from "./data/elements";
import { getMonsterElements, MONSTER_TEMPLATES } from "./data/monsters";
import {
  SHOP_ITEMS,
  SHOP_FILTERS,
  NPC_BUY_RATE,
  filterShopItems,
  shopFilterCounts,
} from "./data/shop";
import {
  normalizeCombatSetup,
  healOptions,
  manaOptions,
  attackOptions,
  arrowOptions,
  slotDisplay,
  clampPct,
  parseSlot,
  getSelectedArrow,
  normalizeAttackWhen,
  cycleAttackWhen,
  attackWhenMatches,
} from "./systems/combatSetup";
import { spellPrimaryGroup } from "./data/spells";
import { RARITIES } from "./data/rarities";
import {
  SLOT_NAMES,
  SLOT_ICONS,
  SLOTS,
  PAPER_DOLL,
  formatStats,
  formatItemTooltip,
  cloneShopEquipment,
  makeConsumable,
  normalizeEquipment,
} from "./data/items";
import {
  getFinalStats,
  getVitals,
  xpToNext,
  equipItem,
  unequipSlot,
  useConsumable,
  moveToDepot,
  withdrawFromDepot,
  migratePlayer,
  clampVitals,
  fullHeal,
  trainSkill,
  skillProgressInfo,
  capacityInfo,
  canCarryItem,
  getItemWeight,
  getFreeCapacity,
  syncVitalsRegen,
  ensureVitalsRegenFields,
} from "./systems/player";
import {
  syncStamina,
  formatStamina,
  staminaPercent,
  getXpBonusLabel,
  getXpBonusMult,
  getXpBonusBreakdown,
  canEnterHunt,
  setActivity,
  ensureStaminaFields,
} from "./systems/stamina";
import {
  combatTick,
  tickIntervalMs,
  enterHunt,
  leaveHunt,
  getHuntSpawnCooldownSec,
  HUNT_SPAWN_BASE_SEC,
  HUNT_SPAWN_SPEED_PER_SEC,
  HUNT_SPAWN_MAX_REDUCE_SEC,
  ensureEnemies,
} from "./systems/combat";
import {
  LURE_OPTIONS,
  DEFAULT_LURE_ID,
  normalizeLureId,
  lureTargetCount,
} from "./data/lure";
import { scheduleServerSave, flushSave, clearLocalLegacy } from "./systems/save";
import {
  ensureOfflineTrainFields,
  syncOfflineTraining,
  markOfflineTrainClock,
  formatOfflineTrainLeft,
  offlineTrainToast,
  DUMMY_POINTS_PER_MINUTE,
  DUMMY_POINTS_PER_TICK,
} from "./systems/offlineTrain";
import {
  ensureExerciseTrainFields,
  markExerciseTrainClock,
  listUsableExerciseItems,
  findExerciseItem,
  syncExerciseTraining,
  exerciseTrainToast,
  exerciseEtaText,
  applyExerciseTraining,
} from "./systems/exerciseTrain";
import {
  ensureHuntOfflineFields,
  markHuntOfflineClock,
  syncOfflineHunting,
  offlineHuntToast,
} from "./systems/offlineHunt";
import {
  EXERCISE_POINTS_PER_MINUTE,
  normalizeExerciseItem,
} from "./data/exerciseWeapons";
import { BattleArena } from "./visual/arena";
import * as api from "./api/client";
import {
  BLESSINGS,
  blessCost,
  totalBlessCost,
  blessDeathProtection,
} from "./data/blessings";
import {
  ensureBless,
  hasBless,
  activeBlessCount,
  availableBlesses,
  purchasedBlesses,
  buyBless,
  buyAllBlesses,
  blessDeathMultiplier,
  blessesMissing,
  hasFullBless,
} from "./systems/bless";
import { BOSSES, dailyBosses, RARE_EQUIPMENT, type BossDef } from "./data/bosses";
import { spawnBoss, bossFightTick, bossKillLoot } from "./systems/bossFight";

const PARTY_MAX = 4;

const state = {
  user: null,
  characterId: null,
  player: null,
  enemy: null,
  instanceKills: 0,
  /** Stats da sessão de hunt (analyzer) */
  huntSession: null,
  /** Aba do painel de combate: dealt | taken | log */
  combatLogTab: "dealt",
  leavingHunt: false,
  leaveCountdown: null,
  logLines: [],
  timer: null,
  lastTick: 0,
  selectedClass: null,
  previewT: 0,
  arena: null,
  hubPanel: "hunts",
  /** filtro ativo na loja (sword, exercise…) */
  shopFilter: "all",
  characters: [],
  partyIds: [],
  /** char id aberto no drawer (detalhe carregado) */
  drawerCharId: null,
  drawerDetail: null, // full player state for paper doll
  /** Treino no dummy / exercise */
  trainSkillKey: null,
  trainMode: null, // "dummy" | "exercise"
  trainPickerStep: "mode", // mode | dummy-skill | exercise-item
  trainArena: null,
  trainHitTimer: null,
  trainTickTimer: null,
  /** sessão visual de treino (máx 12h) */
  trainSession: null,
  /** timestamp ms em que o próximo monstro pode nascer (0 = já) */
  huntSpawnAt: 0,
  /** pack multi-monstro (box 8 SQM) */
  enemies: [],
  sqmCooldown: {},
  _lurePrimed: false,
  /** Configurações da hunt: auto-leave */
  huntSettings: {
    leaveOnNoGold: false,
    leaveOnNoCap: false,
  },
  // Friends
  friends: [],
  // Party (mesma conta, até 4 chars)
  partyMembers: [],
  partyLeaderId: null,
  // Boss diário
  bossDoneToday: null as string | null, // date string "YYYY-MM-DD"
  selectedBoss: null as BossDef | null,
  bossFightActive: false,
  bossHp: 0,
  bossMaxHp: 0,
  bossArena: null as any,
  bossLogLines: [] as any[],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const $ = (id: string): any => document.getElementById(id);

const el = {
  authScreen: $("auth-screen"),
  charsScreen: $("chars-screen"),
  createScreen: $("create-screen"),
  formLogin: $("form-login"),
  formRegister: $("form-register"),
  authError: $("auth-error"),
  serverStatus: $("server-status"),
  accountName: $("account-name"),
  charList: $("char-list"),
  charListEmpty: $("char-list-empty"),
  charCount: $("char-count"),
  btnLogout: $("btn-logout"),
  btnGoCreate: $("btn-go-create"),
  btnCreateBack: $("btn-create-back"),
  classCards: $("class-cards"),
  charName: $("char-name"),
  btnCreate: $("btn-create"),
  previewCanvas: $("preview-canvas"),
  previewLabel: $("preview-label"),
  drawer: $("char-drawer"),
  drawerBackdrop: $("drawer-backdrop"),
  drawerClose: $("drawer-close"),
  drawerName: $("drawer-name"),
  drawerClass: $("drawer-class"),
  drawerStatus: $("drawer-status"),
  drawerSkills: $("drawer-skills"),
  drawerDoll: $("drawer-doll"),
  drawerBackpack: $("drawer-backpack"),
  drawerCap: $("drawer-cap"),
  drawerBpHint: $("drawer-bp-hint"),
  drawerStaminaLabel: $("drawer-stamina-label"),
  drawerStaminaFill: $("drawer-stamina-fill"),
  drawerXpBonus: $("drawer-xp-bonus"),
  drawerPlay: $("drawer-play"),
  drawerParty: $("drawer-party"),
  skillsDrawer: $("skills-drawer"),
  skillsDrawerClose: $("skills-drawer-close"),
  btnDrawerSkills: $("btn-drawer-skills"),
  game: $("game"),
  heroName: $("hero-name"),
  heroClass: $("hero-class"),
  portrait: $("portrait"),
  gold: $("gold"),
  locBadge: $("loc-badge"),
  staminaBadge: $("stamina-badge"),
  staminaText: $("stamina-text"),
  staminaFill: $("stamina-fill"),
  level: $("level"),
  xp: $("xp"),
  xpNext: $("xp-next"),
  xpFill: $("xp-fill"),
  hp: $("hp"),
  hpMax: $("hp-max"),
  hpFill: $("hp-fill"),
  mana: $("mana"),
  manaMax: $("mana-max"),
  manaFill: $("mana-fill"),
  statGrid: $("stat-grid"),
  hubView: $("hub-view"),
  instanceView: $("instance-view"),
  hubPanel: $("hub-panel"),
  huntName: $("hunt-name"),
  huntMeta: $("hunt-meta"),
  huntSpawnOverlay: $("hunt-spawn-overlay"),
  huntSpawnCount: $("hunt-spawn-count"),
  huntSpawnDetail: $("hunt-spawn-detail"),
  huntSpawnArc: $("hunt-spawn-arc"),
  btnLeaveHunt: $("btn-leave-hunt"),
  battleCanvas: $("battle-canvas"),
  combatLog: $("combat-log"),
  btnSave: $("btn-save"),
  combatHotbar: $("combat-hotbar"),
  lureOptions: $("lure-options"),
  slotPicker: $("slot-picker"),
  slotPickerList: $("slot-picker-list"),
  slotPickerTitle: $("slot-picker-title"),
  slotPickerClose: $("slot-picker-close"),
  slotPickerThresh: $("slot-picker-thresh"),
  slotPickerThreshLab: $("slot-picker-thresh-lab"),
  slotPickerPct: $("slot-picker-pct"),
  slotPickerMinus: $("slot-picker-minus"),
  slotPickerPlus: $("slot-picker-plus"),
  sellAllDrawer: $("sell-all-drawer"),
  sellAllSummary: $("sell-all-summary"),
  sellAllGold: $("sell-all-gold"),
  sellAllClose: $("sell-all-close"),
  sellAllCancel: $("sell-all-cancel"),
  sellAllConfirm: $("sell-all-confirm"),
  huntAnalyzer: $("hunt-analyzer"),
  trainAnalyzer: $("train-analyzer"),
  trainView: $("train-view"),
  gameBody: $("game-body"),
  anTime: $("an-time"),
  anRawXp: $("an-raw-xp"),
  anXp: $("an-xp"),
  anTtl: $("an-ttl"),
  anXpFill: $("an-xp-fill"),
  anKills: $("an-kills"),
  anMonsters: $("an-monsters"),
  anLootTotal: $("an-loot-total"),
  anSpent: $("an-spent"),
  anBalance: $("an-balance"),
  btnChars: $("btn-chars"),
  btnLogoutGame: $("btn-logout-game"),
  btnTrain: $("btn-train"),
  trainSkillPicker: $("train-skill-picker"),
  trainSkillList: $("train-skill-list"),
  trainSkillClose: $("train-skill-close"),
  trainDrawerClose: $("train-drawer-close"),
  trainCanvas: $("train-canvas"),
  trainSkillName: $("train-skill-name"),
  trainSkillValue: $("train-skill-value"),
  trainSkillTries: $("train-skill-tries"),
  trainSkillFill: $("train-skill-fill"),
  trainStatus: $("train-status"),
  trainChangeSkill: $("train-change-skill"),
  trainStop: $("train-stop"),
  trTime: $("tr-time"),
  trTimeMax: $("tr-time-max"),
  trSessionFill: $("tr-session-fill"),
  trMode: $("tr-mode"),
  trSkill: $("tr-skill"),
  trProgress: $("tr-progress"),
  trSkillRange: $("tr-skill-range"),
  trExtraLab: $("tr-extra-lab"),
  trExtraVal: $("tr-extra-val"),
  btnOpenSet: $("btn-open-set"),
  // side menu
  btnSideSkills: $("btn-side-skills"),
  btnSideBless: $("btn-side-bless"),
  // skills modal
  skillsModal: $("skills-modal"),
  skillsModalBody: $("skills-modal-body"),
  // bless modal
  blessModal: $("bless-modal"),
  blessStatus: $("bless-status"),
  blessProtection: $("bless-protection"),
  blessList: $("bless-list"),
  blessTotalCost: $("bless-total-cost"),
  hubDoll: $("hub-doll"),
  hubBackpack: $("hub-backpack"),
  hubCap: $("hub-cap"),
  hubBpHint: $("hub-bp-hint"),
  saveStatus: $("save-status"),
  partyBar: $("party-bar"),
  toast: $("toast"),
  loading: $("loading"),
  // Hunt settings modal
  huntSettingsModal: $("hunt-settings-modal"),
  huntSettingsGold: $("hunt-setting-gold"),
  huntSettingsCap: $("hunt-setting-cap"),
  btnHuntSettings: $("btn-hunt-settings"),
  // Friends modal
  friendsModal: $("friends-modal"),
  friendsList: $("friends-list"),
  friendNameInput: $("friend-name-input"),
  friendAddBtn: $("friend-add-btn"),
  friendError: $("friend-error"),
  // Party modal
  partyModal: $("party-modal"),
  partyStatus: $("party-status"),
  partyMembersEl: $("party-members"),
  partyActions: $("party-actions"),
  btnSideFriends: $("btn-side-friends"),
  btnSideParty: $("btn-side-party"),
  // Boss
  bossModal: $("boss-modal"),
  bossList: $("boss-list"),
  bossResult: $("boss-result"),
  bossFightView: $("boss-fight-view"),
  bossCanvas: $("boss-canvas"),
  bossCombatLog: $("boss-combat-log"),
};

// ===== UI helpers =====
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.toast.classList.add("hidden"), 2400);
}

function setLoading(on, text = "Carregando…") {
  el.loading.classList.toggle("hidden", !on);
  if (on) el.loading.querySelector(".loading-box").textContent = text;
}

function showAuthError(msg) {
  if (!msg) {
    el.authError.classList.add("hidden");
    el.authError.textContent = "";
    return;
  }
  el.authError.textContent = msg;
  el.authError.classList.remove("hidden");
}

/** auth | chars | create | game */
function showScreen(name) {
  el.authScreen.classList.toggle("hidden", name !== "auth");
  el.charsScreen.classList.toggle("hidden", name !== "chars");
  el.createScreen?.classList.toggle("hidden", name !== "create");
  el.game.classList.toggle("hidden", name !== "game");
  // drawer pode ficar aberto no jogo; fecha só ao sair p/ auth
  if (name === "auth") closeDrawer();
}

function log(msg, cls) {
  state.logLines.unshift({ msg, cls });
  if (state.logLines.length > 40) state.logLines.pop();
  el.combatLog.innerHTML = state.logLines
    .slice(0, 10)
    .map((l) => `<div class="line ${l.cls || ""}">${l.msg}</div>`)
    .join("");
}

function fx(ev) {
  state.arena?.play(ev);
}

function syncArena() {
  if (!state.arena || !state.player) return;
  const v = getVitals(state.player);
  state.player._hpMax = v.hpMax;
  state.arena.setPlayer(state.player);
  const hunting = state.player.location === "instance";
  if (state.arena.setBoxMode) state.arena.setBoxMode(hunting);
  if (hunting) {
    ensureEnemies(state);
    if (state.arena.setEnemies) state.arena.setEnemies(state.enemies);
    else state.arena.setEnemy(state.enemy);
  } else {
    if (state.arena.setEnemies) state.arena.setEnemies([]);
    state.arena.setEnemy(state.enemy);
  }
  const hunt = getHunt(state.player.currentHuntId);
  state.arena.setZone(hunt?.id || "rats");
}

function renderLureBar() {
  const bar = el.lureOptions;
  if (!bar || !state.player) return;
  const cur = normalizeLureId(state.player.lureId);
  state.player.lureId = cur;
  bar.innerHTML = LURE_OPTIONS.map(
    (o) =>
      `<button type="button" class="lure-chip ${o.id === cur ? "active" : ""}" data-lure="${o.id}" title="Box de ${o.label} monstro(s) ao redor">${o.label}</button>`
  ).join("");
  bar.querySelectorAll("[data-lure]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.player) return;
      const id = btn.dataset.lure;
      state.player.lureId = normalizeLureId(id);
      const pack = (state.enemies || []).filter((e) => e && e.hp > 0).length;
      toast(
        pack > 0
          ? `Lure ${getLureLabel(state.player.lureId)} · vale na próxima wave (após wipe + CD)`
          : `Lure ${getLureLabel(state.player.lureId)} · 50% min/max`
      );
      persist(true);
      renderLureBar();
    });
  });
}

function getLureLabel(id) {
  return LURE_OPTIONS.find((o) => o.id === id)?.label || id;
}

const IDLE_DRAFT_KEY = "ashoria_idle_draft_v1";

/** Anexa sessão de analyzer no player pra sobreviver F5. */
function embedSessionsOnPlayer() {
  const p = state.player;
  if (!p) return;
  if (state.huntSession && p.location === "instance") {
    p.savedHuntSession = state.huntSession;
  } else if (p.location !== "instance") {
    p.savedHuntSession = null;
  }
  if (state.trainSession && p.activity === "training") {
    // copia rasa + campos flat (mais resistentes a merge/draft)
    const s = state.trainSession;
    p.savedTrainSession = {
      startedAt: s.startedAt,
      skillKey: s.skillKey,
      mode: s.mode,
      skillStart: s.skillStart,
      skillBest: s.skillBest,
    };
    p.trainSessionStartedAt = s.startedAt;
    p.trainSessionSkillStart = s.skillStart;
    p.trainSessionSkillBest = s.skillBest;
    p.trainSessionMode = s.mode;
    p.trainSessionSkillKey = s.skillKey;
  } else if (p.activity !== "training") {
    p.savedTrainSession = null;
    p.trainSessionStartedAt = null;
    p.trainSessionSkillStart = null;
    p.trainSessionSkillBest = null;
    p.trainSessionMode = null;
    p.trainSessionSkillKey = null;
  }
  p.savedInstanceKills = state.instanceKills || 0;
}

/**
 * Reconstrói trainSession a partir de savedTrainSession ou campos flat.
 * NÃO inicia sessão nova — só continua a existente.
 */
function readPersistedTrainSession(p) {
  if (!p || p.activity !== "training" || !p.trainSkillKey) return null;
  const nested = p.savedTrainSession;
  if (nested && nested.startedAt && nested.skillKey) {
    return {
      startedAt: Number(nested.startedAt),
      skillKey: nested.skillKey,
      mode: nested.mode || p.trainMode || "dummy",
      skillStart: Number(nested.skillStart) || 0,
      skillBest: Number(nested.skillBest) || Number(nested.skillStart) || 0,
    };
  }
  if (p.trainSessionStartedAt && p.trainSessionSkillKey) {
    return {
      startedAt: Number(p.trainSessionStartedAt),
      skillKey: p.trainSessionSkillKey,
      mode: p.trainSessionMode || p.trainMode || "dummy",
      skillStart: Number(p.trainSessionSkillStart) || 0,
      skillBest: Number(p.trainSessionSkillBest) || Number(p.trainSessionSkillStart) || 0,
    };
  }
  // draft solto no root do draft
  return null;
}

function restoreSessionsFromPlayer() {
  const p = state.player;
  if (!p) return;
  if (p.location === "instance" && p.savedHuntSession) {
    state.huntSession = p.savedHuntSession;
  }
  if (p.activity === "training" && p.trainSkillKey) {
    state.trainSkillKey = p.trainSkillKey;
    state.trainMode = p.trainMode || "dummy";
    const sess = readPersistedTrainSession(p);
    if (sess) {
      // se a skill mudou no meio, só mantém se for a mesma
      if (sess.skillKey === p.trainSkillKey) {
        state.trainSession = sess;
        // skillBest nunca fica atrás do valor real atual
        const nowVal = Number(skillProgressInfo(p, p.trainSkillKey).value) || 0;
        if (nowVal > state.trainSession.skillBest) {
          state.trainSession.skillBest = nowVal;
        }
      }
    }
  }
  if (p.savedInstanceKills != null) {
    state.instanceKills = Number(p.savedInstanceKills) || 0;
  }
}

/**
 * Continua sessão de treino existente OU cria uma nova (só se não houver).
 * F5 / minimize / reabrir UI → sempre continuar.
 * startDummy/startExercise com skill/item novo → forceNew=true.
 */
function ensureTrainSession(skillKey, mode, { forceNew = false } = {}) {
  const p = state.player;
  if (!p || !skillKey) return null;

  if (!forceNew) {
    const existing =
      (state.trainSession && state.trainSession.skillKey === skillKey
        ? state.trainSession
        : null) || readPersistedTrainSession(p);
    if (existing && existing.skillKey === skillKey) {
      // 12h estouradas → encerra
      if (Date.now() - existing.startedAt >= TRAIN_SESSION_MAX_MS) {
        state.trainSession = existing;
        toast("Sessão de treino atingiu 12h — parando.");
        stopTraining();
        return null;
      }
      const nowVal = Number(skillProgressInfo(p, skillKey).value) || 0;
      state.trainSession = {
        startedAt: existing.startedAt,
        skillKey: existing.skillKey,
        mode: mode || existing.mode || "dummy",
        skillStart: Number(existing.skillStart) || nowVal,
        skillBest: Math.max(Number(existing.skillBest) || 0, nowVal),
      };
      embedSessionsOnPlayer();
      return state.trainSession;
    }
  }

  beginTrainSession(skillKey, mode);
  embedSessionsOnPlayer();
  return state.trainSession;
}

/** Draft local — sobrevive se o fetch do F5 falhar. */
function writeIdleDraft() {
  if (!state.player || !state.characterId) return;
  try {
    embedSessionsOnPlayer();
    localStorage.setItem(
      IDLE_DRAFT_KEY,
      JSON.stringify({
        characterId: state.characterId,
        savedAt: Date.now(),
        player: state.player,
        instanceKills: state.instanceKills || 0,
        huntSession: state.huntSession,
        trainSession: state.trainSession,
      })
    );
  } catch {
    /* quota / private mode */
  }
}

function readIdleDraft(characterId) {
  try {
    const raw = localStorage.getItem(IDLE_DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || Number(d.characterId) !== Number(characterId)) return null;
    if (!d.player || typeof d.player !== "object") return null;
    // descarta draft velho (> 48h)
    if (d.savedAt && Date.now() - d.savedAt > 48 * 3600_000) return null;
    return d;
  } catch {
    return null;
  }
}

function clearIdleDraft() {
  try {
    localStorage.removeItem(IDLE_DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Escolhe o estado mais recente entre servidor e draft local (F5).
 * Critério: maior exerciseTrainAt / trainOfflineAt / huntOfflineAt / staminaUpdatedAt.
 * Sempre preserva a sessão de treino mais antiga (startedAt menor = sessão real).
 */
function pickFreshestPlayer(serverPlayer, draft) {
  if (!draft?.player) return serverPlayer;
  const a = serverPlayer || {};
  const b = draft.player;
  const score = (p) =>
    Math.max(
      Number(p.exerciseTrainAt) || 0,
      Number(p.trainOfflineAt) || 0,
      Number(p.huntOfflineAt) || 0,
      Number(p.staminaUpdatedAt) || 0,
      Number(p.savedAt) || 0
    );
  const draftActive =
    b.activity === "training" ||
    b.activity === "hunting" ||
    b.location === "instance";

  let chosen = serverPlayer;
  if (draftActive) {
    if (score(b) + 500 >= score(a) || draft.savedAt >= (score(a) || 0)) {
      if (draft.savedAt >= Date.now() - 120_000 || score(b) >= score(a)) {
        chosen = b;
      }
    }
  }

  // Sessão de treino: pega a que começou ANTES (continuidade) + skillBest maior
  const base = chosen && typeof chosen === "object" ? { ...chosen } : { ...a };
  const sessA = a.savedTrainSession || (a.trainSessionStartedAt
    ? {
        startedAt: a.trainSessionStartedAt,
        skillKey: a.trainSessionSkillKey,
        mode: a.trainSessionMode,
        skillStart: a.trainSessionSkillStart,
        skillBest: a.trainSessionSkillBest,
      }
    : null);
  const sessB =
    draft.trainSession ||
    b.savedTrainSession ||
    (b.trainSessionStartedAt
      ? {
          startedAt: b.trainSessionStartedAt,
          skillKey: b.trainSessionSkillKey,
          mode: b.trainSessionMode,
          skillStart: b.trainSessionSkillStart,
          skillBest: b.trainSessionSkillBest,
        }
      : null);
  const skill = base.trainSkillKey || b.trainSkillKey || a.trainSkillKey;
  let bestSess = null;
  for (const s of [sessA, sessB]) {
    if (!s || !s.startedAt) continue;
    if (skill && s.skillKey && s.skillKey !== skill) continue;
    if (
      !bestSess ||
      Number(s.startedAt) < Number(bestSess.startedAt) ||
      (Number(s.startedAt) === Number(bestSess.startedAt) &&
        Number(s.skillBest) > Number(bestSess.skillBest))
    ) {
      bestSess = s;
    }
  }
  if (bestSess && (base.activity === "training" || b.activity === "training")) {
    base.savedTrainSession = {
      startedAt: Number(bestSess.startedAt),
      skillKey: bestSess.skillKey || skill,
      mode: bestSess.mode || base.trainMode || "dummy",
      skillStart: Number(bestSess.skillStart) || 0,
      skillBest: Math.max(
        Number(bestSess.skillBest) || 0,
        Number(bestSess.skillStart) || 0
      ),
    };
    base.trainSessionStartedAt = base.savedTrainSession.startedAt;
    base.trainSessionSkillStart = base.savedTrainSession.skillStart;
    base.trainSessionSkillBest = base.savedTrainSession.skillBest;
    base.trainSessionMode = base.savedTrainSession.mode;
    base.trainSessionSkillKey = base.savedTrainSession.skillKey;
  }
  return base;
}

function persist(immediate = false) {
  if (state.player) {
    // NÃO aplica exercise aqui — vários saves/s × sync multiplica o gasto.
    // O pulse dedicado (1s) / unload / visibility cuidam do relógio.
    if (state.player.location !== "instance") {
      syncStamina(state.player);
    }
    embedSessionsOnPlayer();
    writeIdleDraft();
  }
  const p = scheduleServerSave(state, { immediate });
  if (immediate && p) {
    p.then(() => {
      el.saveStatus.textContent = "Salvo ✓";
    }).catch(() => {
      el.saveStatus.textContent = "Erro save ✗";
    });
  } else {
    el.saveStatus.textContent = "Salvando…";
  }
}

// ===== Auth =====
async function ensureServerOnline() {
  try {
    await api.health();
    el.serverStatus.textContent = "Servidor online";
    el.serverStatus.classList.add("ok");
    el.serverStatus.classList.remove("err");
    return true;
  } catch {
    showAuthError("Servidor offline. Rode: npm start → http://localhost:3000");
    el.serverStatus.textContent = "Servidor offline — npm start";
    el.serverStatus.classList.add("err");
    return false;
  }
}

function formatAuthError(err, fallback) {
  if (err.status === 409) return "Email/username já existe. Use Entrar.";
  if (err.status === 401) return "Credenciais inválidas.";
  let msg = err.message || fallback;
  if (err.details?.length) msg += " — " + err.details.join(", ");
  return msg;
}

function bindAuth() {
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const mode = tab.dataset.auth;
      el.formLogin.classList.toggle("hidden", mode !== "login");
      el.formRegister.classList.toggle("hidden", mode !== "register");
      showAuthError(null);
    });
  });

  el.formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAuthError(null);
    if (!(await ensureServerOnline())) return;
    setLoading(true, "Entrando…");
    try {
      const res = await api.login({
        login: $("login-user").value.trim(),
        password: $("login-pass").value,
      });
      api.setToken(res.token);
      state.user = res.user;
      toast(`Olá, ${res.user.username}!`);
      await openCharacterList();
    } catch (err) {
      showAuthError(formatAuthError(err, "Falha no login"));
    } finally {
      setLoading(false);
    }
  });

  el.formRegister.addEventListener("submit", async (e) => {
    e.preventDefault();
    showAuthError(null);
    if (!(await ensureServerOnline())) return;
    setLoading(true, "Criando conta…");
    try {
      const res = await api.register({
        email: $("reg-email").value.trim(),
        username: $("reg-user").value.trim(),
        password: $("reg-pass").value,
      });
      api.setToken(res.token);
      state.user = res.user;
      toast("Conta criada!");
      await openCharacterList();
    } catch (err) {
      showAuthError(formatAuthError(err, "Falha no registro"));
    } finally {
      setLoading(false);
    }
  });
}

async function trySession() {
  if (!api.getToken()) return false;
  try {
    const res = await api.me();
    state.user = res.user;
    return true;
  } catch {
    api.clearSession();
    return false;
  }
}

function logout() {
  // mantém dummy / hunt offline se estava ativo
  minimizeTraining(false);
  pulseIdleProgress({ quiet: true, forceHuntOffline: document.hidden });
  writeIdleDraft();
  stopLoop();
  state.arena?.stop();
  flushSave(state).catch(() => {});
  api.clearSession();
  state.user = null;
  state.characterId = null;
  state.player = null;
  closeDrawer();
  showScreen("auth");
  toast("Desconectado");
}

// ===== Party = todos os bonecos da conta (máx 4) =====
function rebuildPartyFromAccount(leaderId = null) {
  const ids = state.characters.map((c) => c.id).slice(0, PARTY_MAX);
  if (leaderId && ids.includes(Number(leaderId))) {
    const lid = Number(leaderId);
    state.partyIds = [lid, ...ids.filter((id) => id !== lid)];
  } else {
    state.partyIds = ids;
  }
}

function getCharById(id) {
  return state.characters.find((c) => c.id === Number(id));
}

// ===== Screens: list / create / party =====
async function openCharacterList({ clearActive = true } = {}) {
  stopLoop();
  try {
    state.arena?.stop();
  } catch {
    /* ignore */
  }
  state.player = null;
  state.enemy = null;
  state.characterId = null;
  // clearActive=false no boot/F5 pra poder retomar o boneco idle
  if (clearActive) api.setActiveCharacterId(null);
  el.accountName.textContent = state.user?.username || "—";
  showScreen("chars");
  await refreshCharList();
}

async function goToCharacterSelect() {
  setLoading(true, "Voltando aos bonecos…");
  try {
    if (state.player && state.characterId) {
      try {
        pulseIdleProgress({ quiet: true });
        writeIdleDraft();
        await flushSave(state);
      } catch {
        /* ignore */
      }
    }
  } finally {
    setLoading(false);
  }
  await openCharacterList({ clearActive: true });
  toast("Seus bonecos");
}

async function refreshCharList() {
  setLoading(true, "Carregando bonecos…");
  try {
    const res = await api.listCharacters();
    state.characters = res.characters || [];
    rebuildPartyFromAccount(state.characterId);
    if (el.charCount) el.charCount.textContent = `(${state.characters.length}/4)`;
    renderCharListOnly();
  } catch (err) {
    toast(err.message);
  } finally {
    setLoading(false);
  }
}

function classPortrait(classId) {
  return CLASSES[classId]?.portrait || "";
}

function renderCharListOnly() {
  const list = state.characters;
  el.charListEmpty.classList.toggle("hidden", list.length > 0);
  el.charList.innerHTML = list
    .map((c) => {
      const cls = CLASSES[c.classId] || { icon: "❔", name: c.classId };
      const src = classPortrait(c.classId);
      return `
        <div class="char-card">
          <img class="char-avatar" src="${src}" alt="${cls.name}" />
          <div>
            <div class="c-name">${c.name}</div>
            <div class="c-meta">${cls.name} · Nv.${c.level}</div>
          </div>
          <div class="c-actions">
            <button type="button" class="btn primary" data-play="${c.id}">Jogar</button>
            <button type="button" class="btn ghost danger" data-del="${c.id}">Apagar</button>
          </div>
        </div>`;
    })
    .join("");

  el.charList.querySelectorAll("[data-play]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      playCharacter(Number(btn.dataset.play));
    });
  });
  el.charList.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!confirm("Apagar personagem permanentemente?")) return;
      const id = Number(btn.dataset.del);
      await api.deleteCharacter(id);
      if (state.drawerCharId === id) closeDrawer();
      toast("Apagado");
      await refreshCharList();
    });
  });
}

function renderClassCards() {
  el.classCards.innerHTML = CLASS_LIST.map(
    (c) => `
    <button type="button" class="class-card" data-class="${c.id}">
      <img class="class-card-art" src="${c.portrait}" alt="${c.name}" />
      <div class="card-top">
        <h3>${c.name}</h3>
        <span class="role">${c.role}</span>
      </div>
      <p>${c.description}</p>
    </button>`
  ).join("");
  el.classCards.querySelectorAll(".class-card").forEach((btn) => {
    btn.addEventListener("click", () => selectClass(btn.dataset.class));
  });
}

function selectClass(classId) {
  state.selectedClass = classId;
  // só borda — ordem dos cards nunca muda (CLASS_LIST fixa)
  el.classCards.querySelectorAll(".class-card").forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.class === classId);
  });
  const cls = CLASSES[classId];
  const img = document.getElementById("preview-portrait");
  if (img && cls?.portrait) {
    img.src = cls.portrait;
    img.alt = cls.name;
  }
  el.previewLabel.innerHTML = `<b style="color:var(--text)">${cls.name}</b><br>Level 0 · set próprio · stamina 12h`;
  updateCreateButton();
}

function updateCreateButton() {
  el.btnCreate.disabled = !(state.selectedClass && el.charName.value.trim().length >= 2);
}

function startPreviewLoop() {
  // preview agora usa as artes em assets (selectClass atualiza a imagem)
}

async function createCharacterOnServer() {
  const name = el.charName.value.trim();
  if (!state.selectedClass || name.length < 2) return;
  setLoading(true, "Criando…");
  try {
    const res = await api.createCharacter({ name, classId: state.selectedClass });
    toast(`${res.character.name} criado!`);
    el.charName.value = "";
    updateCreateButton();
    await refreshCharList();
    showScreen("chars");
    await openDrawer(res.character.id);
  } catch (err) {
    toast(formatAuthError(err, "Erro"));
  } finally {
    setLoading(false);
  }
}

// ===== Drawer =====
async function openDrawer(charId) {
  const id = Number(charId);
  // se é o boneco ativo no jogo, usa estado ao vivo (set atualizado)
  if (state.player && state.characterId === id && !el.game.classList.contains("hidden")) {
    syncStamina(state.player);
    state.drawerCharId = id;
    state.drawerDetail = state.player;
    renderDrawer();
    el.drawer.classList.remove("hidden");
    el.drawerBackdrop.classList.remove("hidden");
    el.drawer.setAttribute("aria-hidden", "false");
    return;
  }

  setLoading(true, "Carregando personagem…");
  try {
    const res = await api.getCharacter(id);
    const ch = res.character;
    const player = migratePlayer(ch.state, ch.classId, ch.name);
    syncStamina(player);
    state.drawerCharId = ch.id;
    state.drawerDetail = player;
    renderDrawer();
    el.drawer.classList.remove("hidden");
    el.drawerBackdrop.classList.remove("hidden");
    el.drawer.setAttribute("aria-hidden", "false");
  } catch (err) {
    toast(err.message || "Falha ao abrir");
  } finally {
    setLoading(false);
  }
}

function closeSkillsDrawer() {
  el.skillsDrawer?.classList.add("hidden");
  el.skillsDrawer?.setAttribute("aria-hidden", "true");
  el.btnDrawerSkills?.classList.remove("active");
}

function openSkillsDrawer() {
  if (!state.drawerDetail) return;
  renderSkillsDrawer();
  el.skillsDrawer?.classList.remove("hidden");
  el.skillsDrawer?.setAttribute("aria-hidden", "false");
  el.btnDrawerSkills?.classList.add("active");
}

function toggleSkillsDrawer() {
  if (!el.skillsDrawer) return;
  if (el.skillsDrawer.classList.contains("hidden")) openSkillsDrawer();
  else closeSkillsDrawer();
}

// ===== Skills Modal (centro, aberto pelo side menu) =====
function openSkillsModal() {
  const p = state.player;
  if (!p || !el.skillsModal || !el.skillsModalBody) return;
  renderSkillsModalContent(p);
  el.skillsModal.classList.remove("hidden");
  el.skillsModal.setAttribute("aria-hidden", "false");
  setSideMenuActive("skills");
}

function closeSkillsModal() {
  el.skillsModal?.classList.add("hidden");
  el.skillsModal?.setAttribute("aria-hidden", "true");
}

function renderSkillsModalContent(p: any) {
  if (!el.skillsModalBody) return;
  const f = p.fighting || {};
  const stats = getFinalStats(p);
  const cap = capacityInfo(p);
  const xpB = getXpBonusBreakdown(p);
  const blessCount = activeBlessCount(p);
  const blessProt = Math.round(blessDeathProtection(p.blessings || []) * 100);

  const attrs = `
    <div class="skills-attrs">
      <div class="skill-row attr">
        <span>📦 CAP</span>
        <b>${cap.used} / ${cap.max}</b>
      </div>
      <div class="skill-row attr">
        <span>⚡ Speed</span>
        <b>${stats.speed ?? 0}</b>
      </div>
      <div class="skill-row attr">
        <span>✦ Crit chance</span>
        <b>${stats.critChance ?? 0}%</b>
      </div>
      <div class="skill-row attr">
        <span>💥 Crit damage</span>
        <b>${stats.critDamage ?? 0}%</b>
      </div>
      <div class="skill-row attr">
        <span>✨ XP Bonus</span>
        <b>${xpB.totalPct}%</b>
      </div>
      <div class="skill-row attr">
        <span>🛡️ Bless</span>
        <b>${blessCount}/7 (${blessProt}%)</b>
      </div>
    </div>
    <div class="skills-sep"></div>`;

  const skills = FIGHTING_KEYS.map((k) => {
    const icon = FIGHTING_ICONS[k] || "•";
    const val = Number(f[k] ?? (k === "magic" ? 0 : 10));
    return `
    <div class="skill-row">
      <span>${icon} ${FIGHTING_LABELS[k]}</span>
      <b>${val.toFixed(2)}</b>
    </div>`;
  }).join("");

  el.skillsModalBody.innerHTML = attrs + skills;
}

// ===== Bless Modal (centro, aberto pelo side menu) =====
function openBlessModal() {
  if (!el.blessModal) return;
  renderBlessModal();
  el.blessModal.classList.remove("hidden");
  el.blessModal.setAttribute("aria-hidden", "false");
  setSideMenuActive("bless");
}

function closeBlessModal() {
  el.blessModal?.classList.add("hidden");
  el.blessModal?.setAttribute("aria-hidden", "true");
}

function renderBlessModal() {
  const p = state.player;
  if (!p) return;
  ensureBless(p);

  const count = activeBlessCount(p);
  const prot = Math.round(blessDeathProtection(p.blessings || []) * 100);
  const missing = blessesMissing(p);

  if (el.blessStatus) {
    el.blessStatus.textContent = `${count}/7 blessings ativas`;
  }
  if (el.blessProtection) {
    el.blessProtection.textContent = `Proteção: ${prot}%`;
    el.blessProtection.style.color = prot >= 100 ? "#5dce7a" : prot >= 50 ? "#ffc857" : "#ff8b98";
  }

  if (el.blessList) {
    el.blessList.innerHTML = BLESSINGS.map((b) => {
      const owned = hasBless(p, b.id);
      const cost = blessCost(p.level, b);
      const isEnhanced = b.tier === "enhanced";
      return `
      <div class="bless-card ${owned ? "owned" : ""} ${isEnhanced ? "enhanced" : ""}">
        <div class="bless-icon">${b.icon}</div>
        <div class="bless-info">
          <div class="bless-name">${b.name}</div>
          <div class="bless-desc">${b.description}</div>
          ${b.bonus ? `<div class="bless-bonus">${owned ? "✅" : "📌"} ${b.bonus}</div>` : ""}
        </div>
        <div class="bless-cost">
          <span class="bless-cost-amount">${owned ? "✓ Ativa" : `${cost.toLocaleString("pt-BR")} 🪙`}</span>
          ${!owned ? `<button type="button" class="bless-buy-btn" data-bless-buy="${b.id}">Comprar</button>` : `<span class="bless-buy-btn owned">Ativa</span>`}
        </div>
      </div>`;
    }).join("");

    // bind individual buy buttons
    el.blessList.querySelectorAll("[data-bless-buy]").forEach((btn: any) => {
      btn.addEventListener("click", (e: Event) => {
        e.stopPropagation();
        const blessId = (btn as HTMLElement).dataset.blessBuy;
        if (!blessId) return;
        const r = buyBless(state.player, blessId);
        toast(r.msg);
        if (r.ok) {
          persist(true);
          renderBlessModal();
          renderHero();
        }
      });
    });
  }

  if (el.blessTotalCost) {
    const available = availableBlesses(p);
    let total = 0;
    for (const b of available) {
      total += blessCost(p.level, b);
    }
    el.blessTotalCost.textContent = missing > 0 ? `${total.toLocaleString("pt-BR")} 🪙` : "—";
  }

  // Buy all button
  const buyAllBtn = document.getElementById("bless-buy-all");
  if (buyAllBtn) {
    buyAllBtn.textContent = missing > 0 ? `Comprar todas (${missing})` : "Todas ativas ✓";
    (buyAllBtn as HTMLButtonElement).disabled = missing === 0;
  }
}

function showDeathModal(info: any) {
  const modal = document.getElementById("death-modal");
  const body = document.getElementById("death-modal-body");
  if (!modal || !body) return;

  const p = state.player;
  const newLevel = p?.level || info.oldLevel;
  const levelDown = newLevel < info.oldLevel;
  const blessCount = info.blessCount || 0;
  const blessTotal = 7;
  const protPct = info.blessProtection || 0;

  body.innerHTML = `
    <div class="death-loss-row">
      <span class="death-loss-label">🪙 Ouro perdido</span>
      <span class="death-loss-value">−${info.goldLost.toLocaleString("pt-BR")} 🪙</span>
    </div>
    <div class="death-loss-row">
      <span class="death-loss-label">✨ XP perdido</span>
      <span class="death-loss-value">−${info.xpLost.toLocaleString("pt-BR")} XP</span>
    </div>
    ${levelDown ? `
    <div class="death-loss-row" style="border-color:rgba(255,200,87,0.4);background:rgba(255,200,87,0.06)">
      <span class="death-loss-label">📉 Level Down</span>
      <span class="death-loss-value" style="color:#ffc857">Lv. ${info.oldLevel} → ${newLevel}</span>
    </div>` : ""}
    <div class="death-bless-row">
      <span>🛡️ Bless</span>
      <span>${blessCount}/${blessTotal} · ${protPct > 80 ? "💚" : protPct > 40 ? "💛" : "❤️"} Proteção ${protPct}%</span>
    </div>
    ${info.lostItem ? `
    <div class="death-item-row">
      <span>${info.lostItem.icon || "📦"}</span>
      <span>Item perdido: <b>${info.lostItem.name}</b></span>
    </div>` : (blessCount < 7 ? `<div class="hint-sm" style="text-align:center;font-size:11px">Nenhum item perdido dessa vez. Com 7/7 bless, você nunca perde itens.</div>` : `<div class="hint-sm" style="text-align:center;color:#5dce7a;font-size:11px">Bless 7/7 — proteção total! Nada foi perdido.</div>`)}
  `;

  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}

// death modal events (bind once)
document.getElementById("death-modal-close")?.addEventListener("click", () => {
  document.getElementById("death-modal")?.classList.add("hidden");
});
document.getElementById("death-modal-ok")?.addEventListener("click", () => {
  document.getElementById("death-modal")?.classList.add("hidden");
});
document.getElementById("death-modal")?.addEventListener("click", (e: Event) => {
  if ((e.target as HTMLElement).id === "death-modal") {
    document.getElementById("death-modal")?.classList.add("hidden");
  }
});

/** Marca botão ativo no side menu */
function setSideMenuActive(active: "skills" | "bless" | "friends" | "party") {
  if (el.btnSideSkills) {
    el.btnSideSkills.classList.toggle("active", active === "skills");
  }
  if (el.btnSideBless) {
    el.btnSideBless.classList.toggle("active", active === "bless");
  }
  if (el.btnSideFriends) {
    el.btnSideFriends.classList.toggle("active", active === "friends");
  }
  if (el.btnSideParty) {
    el.btnSideParty.classList.toggle("active", active === "party");
  }
}

// ===== Friends Modal =====
async function openFriendsModal() {
  if (!el.friendsModal) return;
  setSideMenuActive("friends");
  await loadFriends();
  renderFriendsList();
  el.friendsModal.classList.remove("hidden");
  el.friendsModal.setAttribute("aria-hidden", "false");
}

function closeFriendsModal() {
  el.friendsModal?.classList.add("hidden");
  el.friendsModal?.setAttribute("aria-hidden", "true");
}

async function loadFriends() {
  try {
    const res = await api.listFriends();
    state.friends = res.friends || [];
  } catch {
    state.friends = [];
  }
}

function renderFriendsList() {
  if (!el.friendsList) return;
  const list = state.friends;
  if (!list.length) {
    el.friendsList.innerHTML = `<div class="hint-sm">Nenhum amigo ainda. Adicione pelo nome do personagem.</div>`;
    return;
  }
  el.friendsList.innerHTML = list
    .map(
      (f) => `
    <div class="friend-row">
      <div class="friend-info">
        <div class="friend-name">${f.name}</div>
        <div class="friend-meta">${f.classId || "?"} · Nv.${f.level || 0}</div>
      </div>
      <button type="button" class="friend-remove" data-friend-remove="${f.characterId}">Remover</button>
    </div>`
    )
    .join("");

  el.friendsList.querySelectorAll("[data-friend-remove]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number((btn as HTMLElement).dataset.friendRemove);
      try {
        await api.removeFriend(id);
        toast("Amigo removido");
        await loadFriends();
        renderFriendsList();
      } catch (err) {
        toast(err.message || "Erro ao remover");
      }
    });
  });
}

async function handleAddFriend() {
  const name = el.friendNameInput?.value?.trim();
  if (!name) return;
  if (el.friendError) el.friendError.textContent = "";
  try {
    const res = await api.addFriend(name);
    toast(`Amigo ${res.friend.name} adicionado!`);
    if (el.friendNameInput) el.friendNameInput.value = "";
    await loadFriends();
    renderFriendsList();
  } catch (err) {
    if (el.friendError) el.friendError.textContent = err.message || "Erro";
  }
}

// ===== Party Modal =====
function openPartyModal() {
  if (!el.partyModal) return;
  setSideMenuActive("party");
  renderPartyModal();
  el.partyModal.classList.remove("hidden");
  el.partyModal.setAttribute("aria-hidden", "false");
}

function closePartyModal() {
  el.partyModal?.classList.add("hidden");
  el.partyModal?.setAttribute("aria-hidden", "true");
}

function renderPartyModal() {
  const p = state.player;
  if (!p) return;
  const members = state.partyMembers;
  const leaderId = state.partyLeaderId;
  const isLeader = !leaderId || leaderId === state.characterId;

  if (el.partyStatus) {
    el.partyStatus.textContent = members.length
      ? `PT com ${members.length} membro(s) · Limite 4`
      : "Nenhuma PT formada";
  }

  if (el.partyMembersEl) {
    if (!members.length) {
      el.partyMembersEl.innerHTML = `<div class="hint-sm" style="text-align:center;padding:8px">Adicione personagens da sua conta à PT.</div>`;
    } else {
      el.partyMembersEl.innerHTML = members
        .map(
          (m, i) => `
        <div class="party-member-card ${m.characterId === leaderId ? "leader" : ""}">
          <span class="party-member-slot">${m.characterId === leaderId ? "👑" : String(i + 1)}</span>
          <div class="party-member-info">
            <div class="party-member-name">${m.name} ${m.characterId === leaderId ? "(Líder)" : ""}</div>
            <div class="party-member-meta">${m.classId || "?"} · Nv.${m.level || 0}</div>
          </div>
          ${isLeader && m.characterId !== leaderId ? `<button type="button" class="party-member-remove" data-party-remove="${m.characterId}">Remover</button>` : ""}
        </div>`
        )
        .join("");

      el.partyMembersEl.querySelectorAll("[data-party-remove]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = Number((btn as HTMLElement).dataset.partyRemove);
          state.partyMembers = state.partyMembers.filter((m) => m.characterId !== id);
          if (state.partyMembers.length === 0) state.partyLeaderId = null;
          renderPartyModal();
          renderGamePartyBar();
          persist(true);
        });
      });
    }
  }

  if (el.partyActions) {
    const availChars = state.characters.filter(
      (c) => c.id !== state.characterId && !members.some((m) => m.characterId === c.id)
    );
    let html = "";
    if (isLeader && availChars.length && members.length < 4) {
      html += `<select id="party-char-select" style="background:var(--panel-2);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:8px;font:inherit;font-size:12px;flex:1;min-width:0">`;
      html += `<option value="">+ Adicionar à PT...</option>`;
      for (const c of availChars) {
        html += `<option value="${c.id}">${c.name} · ${c.classId} · Nv.${c.level}</option>`;
      }
      html += `</select>`;
    }
    if (members.length > 0) {
      html += `<button type="button" class="btn ghost danger" id="btn-disband-party">Dissolver PT</button>`;
    }
    el.partyActions.innerHTML = html;

    const select = document.getElementById("party-char-select");
    if (select) {
      select.addEventListener("change", () => {
        const val = Number((select as HTMLSelectElement).value);
        if (!val) return;
        const c = availChars.find((ch) => ch.id === val);
        if (!c) return;
        if (!state.partyLeaderId) state.partyLeaderId = state.characterId;
        state.partyMembers.push({
          characterId: c.id,
          name: c.name,
          classId: c.classId,
          level: c.level,
        });
        renderPartyModal();
        renderGamePartyBar();
        persist(true);
        toast(`${c.name} entrou na PT`);
      });
    }

    const disbandBtn = document.getElementById("btn-disband-party");
    if (disbandBtn) {
      disbandBtn.addEventListener("click", () => {
        state.partyMembers = [];
        state.partyLeaderId = null;
        renderPartyModal();
        renderGamePartyBar();
        persist(true);
        toast("PT dissolvida");
      });
    }
  }
}

function renderSkillsDrawer() {
  const p = state.drawerDetail;
  if (!p || !el.drawerSkills) return;
  const f = p.fighting || {};
  const stats = getFinalStats(p);
  const cap = capacityInfo(p);
  // XP da conta: padrão 100%. Futuro: premium/eventos sobem isso.
  // Stamina zerada = não entra em hunt (não altera mult de XP).
  const xpB = getXpBonusBreakdown(p);

  const attrs = `
    <div class="skills-attrs">
      <div class="skill-row attr">
        <span>📦 CAP</span>
        <b>${cap.used} / ${cap.max}</b>
      </div>
      <div class="skill-row attr">
        <span>⚡ Speed</span>
        <b>${stats.speed ?? 0}</b>
      </div>
      <div class="skill-row attr">
        <span>✦ Crit chance</span>
        <b>${stats.critChance ?? 0}%</b>
      </div>
      <div class="skill-row attr">
        <span>💥 Crit damage</span>
        <b>${stats.critDamage ?? 0}%</b>
      </div>
      <div class="skill-row attr xp-bonus" title="Padrão 100%. Futuro: premium, events, etc. elevam este bônus. Sem stamina = bloqueia hunt, não corta XP.">
        <span>✨ XP Bonus</span>
        <b>${xpB.totalPct}%</b>
      </div>
    </div>
    <div class="skills-sep"></div>`;

  const skills = FIGHTING_KEYS.map((k) => {
    const icon = FIGHTING_ICONS[k] || "•";
    const val = Number(f[k] ?? (k === "magic" ? 0 : 10));
    return `
    <div class="skill-row">
      <span>${icon} ${FIGHTING_LABELS[k]}</span>
      <b>${val.toFixed(2)}</b>
    </div>`;
  }).join("");

  el.drawerSkills.innerHTML = attrs + skills;
}

function closeDrawer() {
  state.drawerCharId = null;
  state.drawerDetail = null;
  closeSkillsDrawer();
  el.drawer?.classList.add("hidden");
  el.drawerBackdrop?.classList.add("hidden");
  el.drawer?.setAttribute("aria-hidden", "true");
}

/**
 * Render backpack em qualquer container (hub ou drawer).
 * @param opts.onChanged callback após equip/use
 */
function renderBackpackInto(container, capEl, hintEl, p, isActive, opts = {}) {
  if (!container) return;
  const inv = p.inventory || [];
  const cap = capacityInfo(p);
  if (capEl) {
    capEl.textContent = `CAP ${cap.used} / ${cap.max} oz`;
    capEl.title = `Livre: ${cap.free} oz · +${cap.perLevel} oz/level`;
  }

  if (!inv.length) {
    container.innerHTML = `<div class="drawer-bp-empty">Vazio · loot de hunt aparece aqui</div>`;
    if (hintEl) {
      hintEl.textContent = isActive
        ? "Slots ilimitados · limite é a CAP (peso)."
        : "Só o personagem ativo gerencia o inventário.";
    }
    return;
  }

  container.innerHTML = inv
    .map((item) => {
      const w = getItemWeight(item);
      const stackable = item.stackable || item.type === "creature_product";
      const cnt =
        stackable && item.count != null && item.count > 1
          ? `x${item.count}`
          : item.count != null && item.count > 1
            ? `x${item.count}`
            : "";
      const tip = formatItemTooltip(item, { weightOz: w });
      return `
      <button type="button" class="drawer-bp-cell ${stackable ? "stackable" : ""}" data-bp-uid="${item.uid}" title="${tip}" ${isActive ? "" : "disabled"}>
        <span>${item.icon || "📦"}</span>
        <span class="w">${cnt || (stackable ? "x1" : w)}</span>
      </button>`;
    })
    .join("");

  if (isActive) {
    container.querySelectorAll("[data-bp-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uid = btn.dataset.bpUid;
        const item = state.player?.inventory?.find((i) => i.uid === uid);
        if (!item || !state.player) return;
        let r;
        if (item.type === "consumable") r = useConsumable(state.player, uid);
        else r = equipItem(state.player, uid);
        toast(r.msg);
        if (r.ok) {
          if (state.drawerDetail && state.drawerCharId === state.characterId) {
            state.drawerDetail = state.player;
          }
          persist(true);
          if (opts.onChanged) opts.onChanged();
          else {
            renderDrawer();
            renderHubEquipment();
            renderAll();
          }
        }
      });
    });
  }

  if (hintEl) {
    hintEl.textContent = isActive
      ? "Clique no ícone para equipar · no set para desequipar."
      : "Só o personagem ativo gerencia o inventário.";
  }
}

function renderPaperDollInto(container, p, isActive, opts = {}) {
  if (!container) return;
  const eq = normalizeEquipment(p.equipment);
  container.innerHTML = PAPER_DOLL.map((row) => {
    return `<div class="doll-row">${row
      .map((slot) => {
        if (!slot) return `<div class="doll-spacer"></div>`;
        const item = eq[slot];
        if (item) {
          const dollTip = `${formatItemTooltip(item)}${isActive ? " · clique p/ desequipar" : ""}`;
          return `<button type="button" class="doll-slot filled" data-unequip="${slot}" title="${dollTip}">
            <div class="ds-label">${SLOT_NAMES[slot]}</div>
            <div class="ds-icon">${item.icon || SLOT_ICONS[slot]}</div>
            <div class="ds-name">${item.name}</div>
          </button>`;
        }
        return `<div class="doll-slot">
          <div class="ds-label">${SLOT_NAMES[slot]}</div>
          <div class="ds-icon">${SLOT_ICONS[slot]}</div>
          <div class="ds-name">Vazio</div>
        </div>`;
      })
      .join("")}</div>`;
  }).join("");

  if (isActive) {
    container.querySelectorAll("[data-unequip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const slot = btn.dataset.unequip;
        const r = unequipSlot(state.player, slot);
        toast(r.msg);
        if (r.ok) {
          if (state.drawerDetail && state.drawerCharId === state.characterId) {
            state.drawerDetail = state.player;
          }
          persist(true);
          if (opts.onChanged) opts.onChanged();
          else {
            renderDrawer();
            renderHubEquipment();
            renderAll();
          }
        }
      });
    });
  }
}

function renderDrawerBackpack(p, isActive) {
  renderBackpackInto(el.drawerBackpack, el.drawerCap, el.drawerBpHint, p, isActive, {
    onChanged: () => {
      renderDrawer();
      renderHubEquipment();
      renderAll();
    },
  });
}

/** Set + inventário na coluna direita (tela hub / hunt). */
function renderHubEquipment() {
  const p = state.player;
  if (!p) return;
  const isActive = true;
  renderPaperDollInto(el.hubDoll, p, isActive, {
    onChanged: () => {
      renderHubEquipment();
      if (state.drawerDetail && state.drawerCharId === state.characterId) {
        state.drawerDetail = state.player;
        renderDrawer();
      }
      renderAll();
    },
  });
  renderBackpackInto(el.hubBackpack, el.hubCap, el.hubBpHint, p, isActive, {
    onChanged: () => {
      renderHubEquipment();
      if (state.drawerDetail && state.drawerCharId === state.characterId) {
        state.drawerDetail = state.player;
        renderDrawer();
      }
      renderAll();
    },
  });
}

function renderDrawer() {
  const p = state.drawerDetail;
  if (!p) return;
  const cls = CLASSES[p.classId];
  ensureStaminaFields(p);
  const inGame = !el.game.classList.contains("hidden");
  const isActive = state.characterId === state.drawerCharId;

  el.drawerName.textContent = p.name;
  el.drawerClass.textContent = cls.name;
  const dLevel = $("drawer-level");
  if (dLevel) {
    dLevel.textContent = `Nv. ${p.level} · ${Math.floor(p.xp)}/${xpToNext(p.level)} XP`;
  }
  const dPort = $("drawer-portrait");
  if (dPort && cls.portrait) {
    dPort.src = cls.portrait;
    dPort.alt = cls.name;
  }

  if (el.drawerStaminaLabel) {
    el.drawerStaminaLabel.textContent = `${formatStamina(p.stamina)} / ${formatStamina(p.staminaMax)}`;
  }
  if (el.drawerStaminaFill) {
    el.drawerStaminaFill.style.width = `${staminaPercent(p)}%`;
  }
  if (el.drawerXpBonus) el.drawerXpBonus.textContent = getXpBonusLabel(p);

  // se painel de skills estiver aberto, atualiza
  if (el.skillsDrawer && !el.skillsDrawer.classList.contains("hidden")) {
    renderSkillsDrawer();
  }

  renderPaperDollInto(el.drawerDoll, p, isActive && inGame, {
    onChanged: () => {
      renderDrawer();
      renderHubEquipment();
      renderAll();
    },
  });
  renderDrawerBackpack(p, isActive && inGame);

  if (el.drawerPlay) {
    if (inGame) {
      el.drawerPlay.textContent = isActive ? "Fechar" : "Jogar com este";
      el.drawerPlay.onclick = async () => {
        if (isActive) closeDrawer();
        else await switchToCharacter(state.drawerCharId);
      };
    } else {
      el.drawerPlay.textContent = "Jogar com este";
      el.drawerPlay.onclick = async () => {
        if (state.drawerCharId) await playCharacter(state.drawerCharId);
      };
    }
  }
  if (el.drawerParty) {
    el.drawerParty.classList.add("hidden");
  }
}

/**
 * Progresso idle por RELÓGIO DE PAREDE.
 * Nunca “zera” o clock sem aplicar o tempo — isso era o bug das cargas.
 *
 * - Exercise: sempre syncExerciseTraining (gasta cargas pelo tempo real)
 * - Dummy sem UI: syncOfflineTraining (cota 12h)
 * - Dummy com UI aberta: ticks online cuidam (não usa cota)
 * - Hunt com aba oculta / load: syncOfflineHunting
 * - Hunt com aba visível: combate live; só marca huntOfflineAt=agora
 */
function pulseIdleProgress({ quiet = false, forceHuntOffline = false } = {}) {
  const p = state.player;
  if (!p) return { trainMsg: null, huntMsg: null, changed: false };

  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);
  ensureHuntOfflineFields(p);

  let trainMsg = null;
  let huntMsg = null;
  let changed = false;

  const training = p.activity === "training" && p.trainSkillKey;
  const hunting =
    p.location === "instance" || p.activity === "hunting";

  if (training && p.trainMode === "exercise" && p.trainExerciseUid) {
    const r = syncExerciseTraining(p);
    if (r.applied || r.exhausted) changed = true;
    if (!quiet) trainMsg = exerciseTrainToast(r);
    if (r.exhausted) {
      // para de vez se acabou / sumiu — encerra sessão (equivale a SAIR)
      if (p.activity === "training") {
        // charges acabaram: fecha sessão de treino
        state.trainSkillKey = null;
        state.trainMode = null;
      }
    } else {
      state.trainSkillKey = p.trainSkillKey;
      state.trainMode = "exercise";
      // garante sessão viva + atualiza progresso de skill na sessão
      if (!state.trainSession || state.trainSession.skillKey !== p.trainSkillKey) {
        ensureTrainSession(p.trainSkillKey, "exercise", { forceNew: false });
      }
      if (r.applied) touchTrainSessionSkill(p, p.trainSkillKey);
    }
  } else if (training && p.trainMode !== "exercise") {
    // Dummy: se o timer visual está rodando, ele já dá pts online.
    // Sem UI (minimizado / F5 / background) → offline com cota.
    if (!state.trainTickTimer || document.hidden || forceHuntOffline) {
      const r = syncOfflineTraining(p);
      if (r.applied) changed = true;
      if (!quiet) trainMsg = offlineTrainToast(r);
      if (r.applied && p.trainSkillKey) {
        if (!state.trainSession || state.trainSession.skillKey !== p.trainSkillKey) {
          ensureTrainSession(p.trainSkillKey, "dummy", { forceNew: false });
        }
        touchTrainSessionSkill(p, p.trainSkillKey);
      }
    }
    if (p.activity === "training" && p.trainSkillKey) {
      state.trainSkillKey = p.trainSkillKey;
      state.trainMode = p.trainMode || "dummy";
    }
  } else if (!training) {
    if (state.trainSkillKey && p.activity !== "training") {
      state.trainSkillKey = null;
      state.trainMode = null;
    }
  }

  if (hunting && p.currentHuntId) {
    // Aba oculta / F5/load → credita hunt offline (não dobra com combate live)
    if (document.hidden || forceHuntOffline) {
      const hr = syncOfflineHunting(p);
      if (hr.applied || hr.leftHunt) changed = true;
      if (hr.applied && state.huntSession) {
        state.huntSession.xp = (state.huntSession.xp || 0) + (hr.xp || 0);
        state.huntSession.rawXp = (state.huntSession.rawXp || 0) + (hr.rawXp || 0);
        state.huntSession.gold = (state.huntSession.gold || 0) + (hr.gold || 0);
        state.huntSession.lootValue =
          (state.huntSession.lootValue || 0) + (hr.lootGold || 0);
        state.huntSession.kills = (state.huntSession.kills || 0) + (hr.kills || 0);
      } else if (hr.applied && !state.huntSession && p.savedHuntSession) {
        state.huntSession = p.savedHuntSession;
        state.huntSession.xp = (state.huntSession.xp || 0) + (hr.xp || 0);
        state.huntSession.rawXp = (state.huntSession.rawXp || 0) + (hr.rawXp || 0);
        state.huntSession.gold = (state.huntSession.gold || 0) + (hr.gold || 0);
        state.huntSession.lootValue =
          (state.huntSession.lootValue || 0) + (hr.lootGold || 0);
        state.huntSession.kills = (state.huntSession.kills || 0) + (hr.kills || 0);
      }
      if (hr.applied) {
        state.instanceKills = (state.instanceKills || 0) + (hr.kills || 0);
        p.savedInstanceKills = state.instanceKills;
      }
      if (!quiet) huntMsg = offlineHuntToast(hr);
    } else if (!document.hidden && p.location === "instance") {
      // combate live: só ancora relógio pra F5 não dobrar
      markHuntOfflineClock(p);
    }
  } else if (!hunting) {
    syncStamina(p);
  }

  // HP/Mana regen (todos os estados: hub, treino, hunt)
  {
    const vr = syncVitalsRegen(p);
    if (vr.changed) changed = true;
  }

  clampVitals(p);
  return { trainMsg, huntMsg, changed };
}

/** Aplica idle no login / voltar da aba (sempre credita tempo fora). */
function applyIdleOfflineProgress() {
  return pulseIdleProgress({ quiet: false, forceHuntOffline: true });
}

/** Reabre a hunt visual se o boneco ainda está em instance. */
function resumeHuntIfNeeded() {
  const p = state.player;
  if (!p || p.location !== "instance" || !p.currentHuntId) return false;
  if (!getHunt(p.currentHuntId)) {
    p.location = "hub";
    p.currentHuntId = null;
    p.activity = "idle";
    return false;
  }

  setActivity(p, "hunting");
  p.autoBattle = true;
  p.battleSpeed = 1;
  p.lureId = normalizeLureId(p.lureId || DEFAULT_LURE_ID);
  // combate visual recomeça (mobs não serializam), but analyzer/kills persistem
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.huntSpawnAt = 0;
  if (p.savedInstanceKills != null) {
    state.instanceKills = Number(p.savedInstanceKills) || 0;
  }
  if (p.savedHuntSession) {
    state.huntSession = p.savedHuntSession;
  } else if (!state.huntSession) {
    state.huntSession = newHuntSession();
  }
  state.logLines = state.logLines || [];
  cancelLeaveHunt();
  ensureCombatSetup(p);
  showInstance();
  renderLureBar();
  renderCombatSetup();
  renderDamageLogs();
  renderHuntAnalyzer();
  renderHero();
  markHuntOfflineClock(p);
  state.lastTick = performance.now();
  log(
    `Hunt idle retomada · ${getHunt(p.currentHuntId)?.name || p.currentHuntId} · Lure ${getLureLabel(p.lureId)} · Stam ${formatStamina(p.stamina)} · kills ${state.instanceKills || 0}`,
    "heal"
  );
  return true;
}

// ===== Game enter =====
async function playCharacter(id) {
  setLoading(true, "Entrando em Ashoria…");
  try {
    // garante lista de chars para a party bar
    if (!state.characters.length) {
      const resList = await api.listCharacters();
      state.characters = resList.characters || [];
    }
    rebuildPartyFromAccount(id);

    const numId = Number(id);
    const res = await api.getCharacter(numId);
    const ch = res.character;
    state.characterId = ch.id;
    api.setActiveCharacterId(ch.id);

    // servidor + draft local (F5 costuma perder o keepalive)
    const draft = readIdleDraft(ch.id);
    const rawState = pickFreshestPlayer(ch.state, draft);
    state.player = migratePlayer(rawState, ch.classId, ch.name);
    if (draft?.player) {
      // draft só restaura sessão idle — NÃO drena gold/xp se o servidor estiver na frente
      if (draft.huntSession) state.player.savedHuntSession = draft.huntSession;
      if (draft.trainSession) state.player.savedTrainSession = draft.trainSession;
      if (draft.instanceKills != null) state.player.savedInstanceKills = draft.instanceKills;
    }
    // gold: maior entre servidor (coluna + state) e draft
    {
      const serverGold = Math.max(
        Number(ch.gold) || 0,
        Number(ch.state?.gold) || 0
      );
      if (serverGold > (Number(state.player.gold) || 0)) {
        state.player.gold = serverGold;
      }
    }
    if (state.player.hp == null) fullHeal(state.player);

    restoreSessionsFromPlayer();

    // Restaura hunt settings
    if (state.player.huntSettings) {
      state.huntSettings = { ...state.player.huntSettings };
    }

    // progresso idle (treino / exercise / hunt) — NÃO zera location/activity
    const { trainMsg, huntMsg } = applyIdleOfflineProgress();

    state.enemy = null;
    state.enemies = [];
    state.logLines = [];
    if (state.player.location !== "instance") {
      state.huntSession = null;
      state.instanceKills = 0;
    }

    closeDrawer();
    enterGame();

    // se estava caçando, reabre a instance e o loop
    const resumedHunt = resumeHuntIfNeeded();

    renderAll();

    // F5 / login: se estava treinando → já entra na tela de treino (sem picker)
    let resumedTrain = false;
    if (
      state.player.activity === "training" &&
      state.player.trainSkillKey &&
      state.player.location !== "instance"
    ) {
      resumedTrain = resumeTrainingUi({ silent: true });
      if (!resumedTrain && state.player.trainMode === "exercise") {
        // varinha sumiu — avisa e deixa escolher
        toast("Varinha de treino não encontrada — escolha de novo em Treinar.");
      }
    }

    persist(true);

    if (huntMsg) toast(huntMsg);
    if (trainMsg) toast(trainMsg);
    if (!huntMsg && !trainMsg) {
      toast(
        state.partyIds.length > 1
          ? `${state.player.name} ativo · party ${state.partyIds.length}/4 (troque pelos ícones)`
          : resumedHunt
            ? `${state.player.name} · hunt idle ativa`
            : resumedTrain
              ? `${state.player.name} · treino retomado`
              : `${state.player.name} chegou em Ashoria`
      );
    }
    if (resumedTrain && state.player.activity === "training") {
      if (state.player.trainMode === "exercise") {
        const it = findExerciseItem(state.player, state.player.trainExerciseUid);
        toast(
          `Exercise: ${it?.name || "varinha"} · ${it ? Math.floor(it.charges) : 0} cargas · ${FIGHTING_LABELS[state.player.trainSkillKey] || ""}`
        );
      } else {
        toast(
          `Dummy: ${FIGHTING_LABELS[state.player.trainSkillKey] || state.player.trainSkillKey} · cota ${formatOfflineTrainLeft(state.player)}`
        );
      }
    }
  } catch (err) {
    toast(err.message);
  } finally {
    setLoading(false);
  }
}

/** Troca de boneco dentro do jogo (ícones da party) */
async function switchToCharacter(id) {
  const numId = Number(id);
  if (!numId || numId === state.characterId) {
    // mesmo boneco → abre set
    await openDrawer(numId || state.characterId);
    return;
  }

  // não troca no meio da hunt sem sair
  if (state.player?.location === "instance") {
    toast("Saia da hunt antes de trocar de boneco");
    return;
  }

  // fecha visual do dummy mas salva treino offline do boneco atual
  minimizeTraining(false);
  pulseIdleProgress({ quiet: true });
  writeIdleDraft();

  setLoading(true, "Trocando de boneco…");
  try {
    if (state.player && state.characterId) {
      try {
        await flushSave(state);
      } catch {
        /* ignore */
      }
    }

    rebuildPartyFromAccount(numId);
    const res = await api.getCharacter(numId);
    const ch = res.character;
    state.characterId = ch.id;
    api.setActiveCharacterId(ch.id);

    const draft = readIdleDraft(ch.id);
    const rawState = pickFreshestPlayer(ch.state, draft);
    state.player = migratePlayer(rawState, ch.classId, ch.name);
    if (draft?.player) {
      if (draft.huntSession) state.player.savedHuntSession = draft.huntSession;
      if (draft.trainSession) state.player.savedTrainSession = draft.trainSession;
      if (draft.instanceKills != null) {
        state.player.savedInstanceKills = draft.instanceKills;
      }
    }
    {
      const serverGold = Math.max(Number(ch.gold) || 0, Number(ch.state?.gold) || 0);
      if (serverGold > (Number(state.player.gold) || 0)) {
        state.player.gold = serverGold;
      }
    }
    if (state.player.hp == null) fullHeal(state.player);

    restoreSessionsFromPlayer();
    // Restaura hunt settings
    if (state.player.huntSettings) {
      state.huntSettings = { ...state.player.huntSettings };
    }
    const { trainMsg, huntMsg } = applyIdleOfflineProgress();

    state.enemy = null;
    state.enemies = [];
    if (state.player.location !== "instance") {
      state.huntSession = null;
      state.instanceKills = 0;
    }

    // atualiza meta da lista (level/gold na party bar)
    const meta = state.characters.find((c) => c.id === numId);
    if (meta) {
      meta.level = state.player.level;
      meta.gold = state.player.gold;
    }

    closeDrawer();
    if (state.player.location === "instance" && state.player.currentHuntId) {
      resumeHuntIfNeeded();
    } else if (hasActiveTraining(state.player)) {
      // não showHub — resume abre o train
    } else {
      showHub();
    }
    renderAll();
    if (hasActiveTraining(state.player)) {
      resumeTrainingUi({ silent: true });
    }
    renderGamePartyBar();
    persist(true);
    if (huntMsg) toast(huntMsg);
    if (trainMsg) toast(trainMsg);
    toast(`Agora jogando: ${state.player.name}`);
  } catch (err) {
    toast(err.message || "Falha ao trocar");
  } finally {
    setLoading(false);
  }
}

function enterGame() {
  showScreen("game");
  if (!state.arena) state.arena = new BattleArena(el.battleCanvas);
  state.arena.start();
  // se já está em hunt (idle resume), não força hub
  if (state.player?.location === "instance" && state.player.currentHuntId) {
    // renderAll / resumeHuntIfNeeded abrem a instance
  } else {
    showHub();
  }
  renderAll();
  renderGamePartyBar();
  startLoop();
}

function renderGamePartyBar() {
  if (!el.partyBar) return;
  // Se tem PT formada, mostra membros da PT; senão, chars da conta
  const hasParty = state.partyMembers.length > 0;
  rebuildPartyFromAccount(state.characterId);
  const cells = [];
  let source;
  if (hasParty) {
    source = [...state.partyMembers];
    // Garante que o leader está na lista
    if (!source.find((m) => m.characterId === state.characterId) && state.partyLeaderId === state.characterId) {
      const p = state.player;
      source.unshift({ characterId: state.characterId, name: p.name, classId: p.classId, level: p.level });
    }
  } else {
    source = state.partyIds.map((id) => getCharById(id)).filter(Boolean);
  }
  for (let i = 0; i < PARTY_MAX; i++) {
    const c = i < source.length ? source[i] : null;
    if (c && c.id) {
      const cls = CLASSES[c.classId] || { icon: "❔" };
      const active = c.id === state.characterId;
      const isLeader = c.id === state.partyLeaderId;
      const src = classPortrait(c.classId);
      const crown = isLeader && hasParty ? "👑 " : "";
      cells.push(
        `<button type="button" class="party-mini ${active ? "leader" : ""}" data-switch="${c.id}" title="${crown}${c.name} · Nv.${c.level}${active ? " (ativo · clique p/ set)" : " (clique p/ trocar)"}">
          <img src="${src}" alt="${cls.name}" />
        </button>`
      );
    } else {
      cells.push(`<div class="party-mini empty">·</div>`);
    }
  }
  el.partyBar.innerHTML = cells.join("");
  el.partyBar.querySelectorAll("[data-switch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.switch);
      if (id === state.characterId) {
        openDrawer(id);
      } else {
        switchToCharacter(id);
      }
    });
  });
}

// ===== Hub / instance =====
function showHub() {
  el.hubView.classList.remove("hidden");
  el.instanceView.classList.add("hidden");
  el.huntAnalyzer?.classList.add("hidden");
  hideTrainView();
  el.gameBody?.classList.remove("game-body-hunting");
  el.locBadge.textContent = "🏙️ Ashoria";
  cancelLeaveHunt();
  if (state.player) {
    // não mata hunt/treino idle — só força idle se não estiver em atividade offline
    if (state.player.location === "instance" || state.player.activity === "hunting") {
      // showHub não deveria rodar em hunt; se rodar, não mexe no activity
    } else if (state.player.activity === "training" && state.player.trainSkillKey) {
      setActivity(state.player, "training");
    } else {
      setActivity(state.player, "idle");
    }
  }
  renderHubPanel(state.hubPanel || "hunts");
  renderSidePanels();
}

function formatHuntMeta() {
  const p = state.player;
  if (!p) return "";
  const pack = (state.enemies || []).filter((e) => e && e.hp > 0).length;
  const lureMax = lureTargetCount(p.lureId);
  const base = `Box ${pack}/${lureMax} · kills ${state.instanceKills || 0} · stamina ${formatStamina(p.stamina)}`;
  const cd = getHuntSpawnCooldownSec(p);
  const speed = getFinalStats(p).speed ?? 0;
  return `${base} · respawn ${cd}s · Spd ${speed} · Lure ${getLureLabel(p.lureId)}`;
}

/** Overlay central: countdown do respawn */
function updateHuntSpawnOverlay() {
  const ov = el.huntSpawnOverlay;
  if (!ov) return;
  const p = state.player;
  const now = Date.now();
  const pack = (state.enemies || []).filter((e) => e && e.hp > 0).length;
  // overlay: box limpo + CD da próxima wave
  const nextAt = state.packCooldownUntil || 0;
  const waiting =
    p?.location === "instance" &&
    pack === 0 &&
    state._lurePrimed &&
    nextAt > now;

  if (!waiting) {
    ov.classList.add("hidden");
    return;
  }

  const leftMs = Math.max(0, nextAt - now);
  const leftSec = leftMs / 1000;
  const totalSec = getHuntSpawnCooldownSec(p);
  const speed = getFinalStats(p).speed ?? 0;
  const reduce = Math.min(
    HUNT_SPAWN_MAX_REDUCE_SEC,
    Math.floor(speed / HUNT_SPAWN_SPEED_PER_SEC)
  );
  const progress = totalSec > 0 ? Math.min(1, 1 - leftSec / totalSec) : 1;
  const circ = 2 * Math.PI * 34;

  ov.classList.remove("hidden");
  if (el.huntSpawnCount) {
    el.huntSpawnCount.textContent =
      leftSec >= 10 ? String(Math.ceil(leftSec)) : leftSec.toFixed(1);
  }
  if (el.huntSpawnDetail) {
    el.huntSpawnDetail.textContent = `Próxima wave · Lure ${getLureLabel(p.lureId)} · ${totalSec}s (Spd −${reduce}s)`;
  }
  if (el.huntSpawnArc) {
    el.huntSpawnArc.style.strokeDasharray = String(circ);
    el.huntSpawnArc.style.strokeDashoffset = String(circ * (1 - progress));
    el.huntSpawnArc.style.stroke =
      progress > 0.75 ? "#5dce7a" : progress > 0.4 ? "#6a9cff" : "#8aa0c0";
  }
}

function showInstance() {
  el.hubView.classList.add("hidden");
  el.instanceView.classList.remove("hidden");
  el.huntAnalyzer?.classList.remove("hidden");
  el.gameBody?.classList.add("game-body-hunting");
  const hunt = getHunt(state.player.currentHuntId);
  el.huntName.textContent = `${hunt?.icon || "🗺️"} ${hunt?.name || "Hunt"}`;
  el.huntMeta.textContent = formatHuntMeta();
  el.locBadge.textContent = `⚔️ ${hunt?.name || "Hunt"}`;
  resizeBattleCanvas();
  syncArena();
  renderHuntAnalyzer();
}

function newHuntSession() {
  return {
    startedAt: Date.now(),
    /** XP com todos os bônus (stamina, futuros premium…) */
    xp: 0,
    /** XP raw sem bônus de conta (só monstro × hunt) */
    rawXp: 0,
    gold: 0,
    lootValue: 0,
    spent: 0,
    kills: 0,
    /** kills por tipo: { [monsterId]: { id, name, icon, count } } */
    monsters: {},
    /** Itens dropados durante a hunt */
    lootItems: [],
    dealt: [], // { dmg, source, element, crit }
    taken: [],
    // Party fields (inicializados sob demanda)
    partyDamage: null,
    lootSplitter: null,
  };
}

const MAX_DMG_LOG = 80;

function pushDamageEvents(events) {
  if (!state.huntSession || !events?.length) return;
  for (const ev of events) {
    const entry = {
      dmg: ev.dmg,
      source: ev.source,
      element: ev.element || "physical",
      crit: !!ev.crit,
      t: Date.now(),
    };
    if (ev.side === "taken") {
      state.huntSession.taken.unshift(entry);
      if (state.huntSession.taken.length > MAX_DMG_LOG) {
        state.huntSession.taken.length = MAX_DMG_LOG;
      }
    } else if (ev.side === "dealt") {
      state.huntSession.dealt.unshift(entry);
      if (state.huntSession.dealt.length > MAX_DMG_LOG) {
        state.huntSession.dealt.length = MAX_DMG_LOG;
      }
    }
  }
  renderDamageLogs();
}

function renderDamageLogs() {
  const s = state.huntSession;
  const dealtEl = $("damage-dealt-log");
  const takenEl = $("damage-taken-log");
  if (!dealtEl || !takenEl) return;

  const fmt = (list, side) => {
    if (!list?.length) {
      return `<div class="hint-sm">${side === "dealt" ? "Nenhum dano causado ainda." : "Nenhum dano recebido ainda."}</div>`;
    }
    return list
      .slice(0, 40)
      .map((e) => {
        const col = elementColor(e.element);
        const critCls = e.crit ? "crit" : "";
        return `<div class="dline ${side} ${critCls}">
          <span class="amt">${e.crit ? "✦" : ""}${e.dmg}</span>
          <span class="src">${e.source}${e.crit ? " (crítico)" : ""}</span>
          <span class="el" style="color:${col};border-color:${col}55">${elementIcon(e.element)} ${elementLabel(e.element)}</span>
        </div>`;
      })
      .join("");
  };

  // Dano recebido: agrupa por monstro + elemento com %
  const fmtTakenGrouped = (list) => {
    if (!list?.length) {
      return `<div class="hint-sm">Nenhum dano recebido ainda.</div>`;
    }
    // Agrupa por source (monstro)
    const bySource: Record<string, any[]> = {};
    for (const e of list.slice(0, 80)) {
      const key = e.source || "Monstro";
      if (!bySource[key]) bySource[key] = [];
      bySource[key].push(e);
    }
    let html = "";
    for (const [source, events] of Object.entries(bySource)) {
      // Agrupa por elemento
      const byElement: Record<string, number> = {};
      let totalDmg = 0;
      for (const e of events) {
        const el = e.element || "physical";
        byElement[el] = (byElement[el] || 0) + e.dmg;
        totalDmg += e.dmg;
      }
      const elementsHtml = Object.entries(byElement)
        .sort((a, b) => b[1] - a[1])
        .map(([el, dmg]) => {
          const pct = totalDmg > 0 ? Math.round((dmg / totalDmg) * 100) : 0;
          const col = elementColor(el);
          return `<span class="dmg-el-chip" style="color:${col}">${elementIcon(el)} ${dmg} (${pct}%)</span>`;
        })
        .join(" ");
      html += `
        <div class="dmg-monster-group">
          <div class="dmg-monster-head">
            <span>${source}</span>
            <span style="color:#ff8b98">${totalDmg} dmg</span>
          </div>
          <div class="dmg-monster-elements">${elementsHtml}</div>
        </div>`;
    }
    return html;
  };

  dealtEl.innerHTML = fmt(s?.dealt, "dealt");
  takenEl.innerHTML = fmtTakenGrouped(s?.taken);
}

function setCombatLogTab(tab) {
  state.combatLogTab = tab === "log" ? "dealt" : tab;
  document.querySelectorAll(".combat-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.clog === state.combatLogTab);
  });
  $("damage-dealt-log")?.classList.toggle("hidden", state.combatLogTab !== "dealt");
  $("damage-taken-log")?.classList.toggle("hidden", state.combatLogTab !== "taken");
}

function ensureCombatSetup(player) {
  if (!player) return;
  player.combatSetup = normalizeCombatSetup(player.combatSetup);
}

/** Estado do drawer de slot aberto */
let pickerCtx = null; // { kind, index }

function getPickerCurrentValue() {
  const p = state.player;
  if (!p || !pickerCtx) return "";
  const { kind, index } = pickerCtx;
  if (kind === "heal") return p.combatSetup.heal[index] || "";
  if (kind === "mana") return p.combatSetup.mana || "";
  if (kind === "arrow") return p.combatSetup.arrow || "";
  return p.combatSetup.attack[index] || "";
}

function getPickerPct() {
  const p = state.player;
  if (!p || !pickerCtx) return 70;
  ensureCombatSetup(p);
  if (pickerCtx.kind === "heal") return p.combatSetup.healPct[pickerCtx.index] ?? 70;
  if (pickerCtx.kind === "mana") return p.combatSetup.manaPct ?? 35;
  return 70;
}

function getPickerAttackWhen() {
  const p = state.player;
  if (!p || !pickerCtx || pickerCtx.kind !== "attack") return "1+";
  ensureCombatSetup(p);
  if (!Array.isArray(p.combatSetup.attackWhen)) {
    p.combatSetup.attackWhen = ["1+", "1+", "1+", "1+"];
  }
  return normalizeAttackWhen(p.combatSetup.attackWhen[pickerCtx.index]);
}

function updatePickerPctUi() {
  if (!el.slotPickerPct || !pickerCtx) return;
  if (pickerCtx.kind === "attack") {
    el.slotPickerPct.textContent = getPickerAttackWhen();
    return;
  }
  const pct = getPickerPct();
  el.slotPickerPct.textContent = `${pct}%`;
}

function applyPickerPct(delta) {
  const p = state.player;
  if (!p || !pickerCtx) return;
  ensureCombatSetup(p);
  if (pickerCtx.kind === "heal") {
    const i = pickerCtx.index;
    p.combatSetup.healPct[i] = clampPct((p.combatSetup.healPct[i] ?? 70) + delta);
  } else if (pickerCtx.kind === "mana") {
    p.combatSetup.manaPct = clampPct((p.combatSetup.manaPct ?? 35) + delta);
  } else if (pickerCtx.kind === "attack") {
    const i = pickerCtx.index;
    if (!Array.isArray(p.combatSetup.attackWhen)) {
      p.combatSetup.attackWhen = ["1+", "1+", "1+", "1+"];
    }
    p.combatSetup.attackWhen[i] = cycleAttackWhen(
      p.combatSetup.attackWhen[i],
      delta
    );
  } else {
    return;
  }
  updatePickerPctUi();
  persist(true);
  // atualiza hotbar sem fechar o drawer
  renderCombatSetup();
}

/** Picker de skill/pote/flecha — % de cura/mana só aqui no drawer (+/- 5) */
function openSlotPicker(kind, index) {
  const p = state.player;
  if (!p || !el.slotPicker) return;
  ensureCombatSetup(p);
  pickerCtx = { kind, index };

  const opts =
    kind === "heal"
      ? healOptions(p)
      : kind === "mana"
        ? manaOptions(p)
        : kind === "arrow"
          ? arrowOptions(p)
          : attackOptions(p);

  el.slotPickerTitle.textContent =
    kind === "heal"
      ? `Cura · slot ${index + 1}`
      : kind === "mana"
        ? "Mana · slot 5"
        : kind === "arrow"
          ? "Flecha · munição infinita"
          : `Ataque · slot ${index + 6}`;

  const current = getPickerCurrentValue();

  el.slotPickerList.innerHTML = opts
    .map((o) => {
      const locked = !!o.locked;
      const active = !locked && o.value === current;
      const lockBadge = locked ? `<span class="lock-badge">🔒 ${o.unlockLevel != null ? `Lv.${o.unlockLevel}` : ""}</span>` : "";
      return `
    <button type="button" class="slot-pick-item ${active ? "active" : ""} ${locked ? "locked" : ""}"
      data-val="${o.value}" data-locked="${locked ? "1" : "0"}"
      ${locked ? "disabled" : ""} title="${locked ? `Requer Lv.${o.unlockLevel ?? "?"}` : o.label}">
      <span class="ico">${o.icon || "➕"}</span>
      <span class="pick-body">
        <div class="t">${o.label}${lockBadge}</div>
        <div class="s">${o.sub || ""}</div>
      </span>
    </button>`;
    })
    .join("");

  el.slotPickerList.querySelectorAll("[data-val]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.locked === "1" || btn.disabled) return;
      const v = btn.dataset.val || null;
      if (kind === "heal") p.combatSetup.heal[index] = v || null;
      else if (kind === "mana") p.combatSetup.mana = v || null;
      else if (kind === "arrow") p.combatSetup.arrow = v || null;
      else p.combatSetup.attack[index] = v || null;
      persist(true);
      // marca seleção; % continua editável no rodapé (cura/mana/ataque)
      el.slotPickerList.querySelectorAll(".slot-pick-item").forEach((b) => {
        b.classList.toggle("active", b.dataset.val === (v || "") && b.dataset.locked !== "1");
      });
      renderCombatSetup();
      // flecha: fecha ao escolher; cura/mana/ataque: fica aberto pra ajustar %
      if (kind === "arrow") closeSlotPicker();
    });
  });

  // %: cura (player HP), mana (player MP), ataque (monstro HP)
  const needsPct = kind === "heal" || kind === "mana" || kind === "attack";
  if (el.slotPickerThresh) {
    el.slotPickerThresh.classList.toggle("hidden", !needsPct);
    el.slotPickerThresh.classList.toggle("mana-mode", kind === "mana");
    el.slotPickerThresh.classList.toggle("attack-mode", kind === "attack");
  }
  if (el.slotPickerThreshLab) {
    el.slotPickerThreshLab.textContent =
      kind === "mana"
        ? "Usar se Mana ≤"
        : kind === "attack"
          ? "Usar se monstros"
          : "Usar se HP ≤";
  }
  updatePickerPctUi();

  el.slotPicker.classList.remove("hidden");
}

function closeSlotPicker() {
  el.slotPicker?.classList.add("hidden");
  pickerCtx = null;
}

// fecha picker clicando no fundo escuro
el.slotPicker?.addEventListener("click", (e) => {
  if (e.target === el.slotPicker) closeSlotPicker();
});

el.slotPickerMinus?.addEventListener("click", () => applyPickerPct(-5));
el.slotPickerPlus?.addEventListener("click", () => applyPickerPct(5));

function cdOverlay(value, player) {
  const parsed = parseSlot(value);
  if (!parsed) return "";
  const now = Date.now();
  if (parsed.kind === "spell") {
    // Lógica de combate: int ticks
    const cd = player.spellCds?.[parsed.id] || 0;
    // Grupo CD
    let groupCd = 0;
    if (parsed.spell) {
      const group = spellPrimaryGroup(parsed.spell);
      groupCd = player.spellGroupCds?.[group] || 0;
    }
    const maxTicks = Math.max(cd, groupCd);
    if (maxTicks <= 0) return "";
    // Display 0.1s usando timestamps
    const tickMs = 1100;
    const startedSpell = Number(player.spellCdStartedAt?.[parsed.id]) || 0;
    const startedGroup = parsed.spell
      ? Number(player.spellGroupCdStartedAt?.[spellPrimaryGroup(parsed.spell)]) || 0
      : 0;
    const started = Math.max(startedSpell, startedGroup, now - maxTicks * tickMs);
    const elapsed = now - started;
    const remaining = Math.max(0, maxTicks * tickMs - elapsed);
    const sec = remaining / 1000;
    const display = sec >= 1
      ? String(Math.ceil(sec))
      : sec.toFixed(1);
    return `<span class="hot-cd">${display}</span>`;
  }
  if (parsed.kind === "pot") {
    const until = Number(player.potionCdUntil) || 0;
    const left = Math.max(0, until - now);
    if (left <= 0) return "";
    const sec = left / 1000;
    const display = sec >= 1
      ? String(Math.ceil(sec))
      : sec.toFixed(1);
    return `<span class="hot-cd">${display}</span>`;
  }
  return "";
}

/** Atualiza só os overlays de CD nos quadrados (sem recriar DOM) */
function refreshHotbarCds() {
  const p = state.player;
  if (!p?.combatSetup || p.location !== "instance") return;
  ensureCombatSetup(p);
  const setup = p.combatSetup;
  const bar = el.combatHotbar;
  if (!bar) return;

  bar.querySelectorAll(".hot-square[data-pick-heal]").forEach((sq) => {
    const i = Number(sq.dataset.pickHeal);
    sq.querySelector(".hot-cd")?.remove();
    const html = cdOverlay(setup.heal[i], p);
    if (html) sq.insertAdjacentHTML("beforeend", html);
  });
  const manaSq = bar.querySelector(".hot-square[data-pick-mana]");
  if (manaSq) {
    manaSq.querySelector(".hot-cd")?.remove();
    const html = cdOverlay(setup.mana, p);
    if (html) manaSq.insertAdjacentHTML("beforeend", html);
  }
  bar.querySelectorAll(".hot-square[data-pick-atk]").forEach((sq) => {
    const i = Number(sq.dataset.pickAtk);
    sq.querySelector(".hot-cd")?.remove();
    const html = cdOverlay(setup.attack[i], p);
    if (html) sq.insertAdjacentHTML("beforeend", html);
  });
}

function makeHotSlot({ prio, kind, index, val, pct, p, costLabel }) {
  const disp = slotDisplay(val);
  const filled = val ? "filled" : "empty";
  const kindClass =
    kind === "heal"
      ? "heal-slot"
      : kind === "mana"
        ? "mana-slot"
        : kind === "arrow"
          ? "arrow-slot"
          : "atk-slot";
  const wrap = document.createElement("div");
  wrap.className = "hot-slot";
  const pctHtml =
    kind === "heal"
      ? `<span class="hot-pct-ro" title="Usar se seu HP ≤ ${pct}%">${pct}%</span>`
      : kind === "mana"
        ? `<span class="hot-pct-ro mana" title="Usar se Mana ≤ ${pct}%">${pct}%</span>`
        : kind === "attack"
          ? `<span class="hot-pct-ro attack" title="Usar se monstros: ${pct}">${pct}</span>`
          : kind === "arrow"
            ? `<span class="hot-pct-ro arrow">${costLabel || "∞"}</span>`
            : `<span class="hot-pct-ro blank">·</span>`;
  const pickAttr =
    kind === "heal"
      ? `data-pick-heal="${index}"`
      : kind === "mana"
        ? `data-pick-mana`
        : kind === "arrow"
          ? `data-pick-arrow`
          : `data-pick-atk="${index}"`;
  const title =
    kind === "arrow"
      ? disp.label
        ? `${disp.label} · ${costLabel || "∞"} · munição infinita`
        : "Escolher flecha"
      : kind === "attack" && disp.label
        ? `${disp.label} · monstros ${pct}`
        : disp.label || "Escolher";
  wrap.innerHTML = `
    <button type="button" class="hot-square ${filled} ${kindClass}" ${pickAttr} title="${title}">
      <span class="hot-prio">${prio}</span>
      <span class="hot-ico">${disp.icon}</span>
      ${cdOverlay(val, p)}
    </button>
    ${pctHtml}`;
  return wrap;
}

function renderCombatSetup() {
  const p = state.player;
  const bar = el.combatHotbar;
  if (!p || !bar) return;
  ensureCombatSetup(p);
  const setup = p.combatSetup;

  bar.innerHTML = "";

  // 4 cura
  for (let i = 0; i < 4; i++) {
    bar.appendChild(
      makeHotSlot({
        prio: i + 1,
        kind: "heal",
        index: i,
        val: setup.heal[i],
        pct: setup.healPct[i] ?? 70,
        p,
      })
    );
  }

  const sep1 = document.createElement("div");
  sep1.className = "hot-sep";
  bar.appendChild(sep1);

  // 1 mana
  bar.appendChild(
    makeHotSlot({
      prio: 5,
      kind: "mana",
      index: 0,
      val: setup.mana,
      pct: setup.manaPct ?? 35,
      p,
    })
  );

  const sep2 = document.createElement("div");
  sep2.className = "hot-sep";
  bar.appendChild(sep2);

  // 4 ataque (threshold = qtd de monstros no box)
  if (!Array.isArray(setup.attackWhen)) {
    setup.attackWhen = ["1+", "1+", "1+", "1+"];
  }
  for (let i = 0; i < 4; i++) {
    bar.appendChild(
      makeHotSlot({
        prio: i + 6,
        kind: "attack",
        index: i,
        val: setup.attack[i],
        pct: normalizeAttackWhen(setup.attackWhen[i]),
        p,
      })
    );
  }

  // 1 flecha — só paladin
  if (p.classId === "paladin") {
    const sep3 = document.createElement("div");
    sep3.className = "hot-sep";
    bar.appendChild(sep3);

    const arrow = getSelectedArrow(p);
    const costLabel = !arrow
      ? "·"
      : arrow.cost > 0
        ? `${arrow.cost}🪙`
        : "grátis";
    bar.appendChild(
      makeHotSlot({
        prio: "🏹",
        kind: "arrow",
        index: 0,
        val: setup.arrow,
        pct: null,
        p,
        costLabel,
      })
    );
  }

  bar.querySelectorAll("[data-pick-heal]").forEach((btn) => {
    btn.addEventListener("click", () => openSlotPicker("heal", Number(btn.dataset.pickHeal)));
  });
  bar.querySelector("[data-pick-mana]")?.addEventListener("click", () => openSlotPicker("mana", 0));
  bar.querySelectorAll("[data-pick-atk]").forEach((btn) => {
    btn.addEventListener("click", () => openSlotPicker("attack", Number(btn.dataset.pickAtk)));
  });
  bar.querySelector("[data-pick-arrow]")?.addEventListener("click", () => openSlotPicker("arrow", 0));
}

function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function perHour(value, ms) {
  if (ms < 1000) return 0;
  return Math.round((value / ms) * 3600000);
}

/**
 * Next level ETA:
 * - < 1 min → segundos (ex.: 45s)
 * - < 80 min → só minutos (ex.: 67m, 79m)
 * - ≥ 80 min → horas (ex.: 1h 20m, 3h)
 */
function formatTimeToLevel(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return "1s";
  const totalSec = Math.ceil(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;

  const totalMin = Math.ceil(totalSec / 60);
  // até 79 min: tudo em minutos
  if (totalMin < 80) return `${totalMin}m`;

  // a partir de 80 min: passa para horas
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Estimativa em tempo real: tempo até o próximo level
 * com base no XP/h da sessão atual (como no Tibia).
 */
function estimateTimeToLevel(player, sessionXp, sessionMs) {
  if (!player) {
    return { left: 0, pct: 0, etaMs: null, xph: 0, label: "—" };
  }
  const need = Math.max(0, xpToNext(player.level));
  const have = Math.max(0, Number(player.xp) || 0);
  const left = Math.max(0, need - have);
  const pct = need > 0 ? Math.min(100, (have / need) * 100) : 0;
  const xph = perHour(sessionXp, sessionMs);

  // precisa de um pouco de sessão + XP real pra estimar
  if (sessionMs < 5_000 || sessionXp <= 0 || xph <= 0) {
    return { left, pct, etaMs: null, xph, label: "calculando…" };
  }
  if (left <= 0) {
    return { left: 0, pct: 100, etaMs: 0, xph, label: "level up!" };
  }

  // left XP / (XP por ms)
  const xpPerMs = sessionXp / sessionMs;
  const etaMs = left / xpPerMs;
  // cap absurdo (ex.: 999 dias)
  if (etaMs > 999 * 86400_000) {
    return { left, pct, etaMs, xph, label: "> 999d" };
  }
  return { left, pct, etaMs, xph, label: formatTimeToLevel(etaMs) };
}

function renderHuntAnalyzer() {
  const s = state.huntSession;
  if (!s || !el.anTime) return;
  const ms = Date.now() - s.startedAt;
  const p = state.player;

  // Loot Analyzer (estilo TBH / Tibia)
  const lootTotal = (s.gold || 0) + (s.lootValue || 0);
  const supplies = s.spent || 0;
  const balance = lootTotal - supplies;
  const balanceH = perHour(balance, ms);
  const rawXp = s.rawXp || 0;
  const xp = s.xp || 0;
  const rawXpH = perHour(rawXp, ms);
  const xpH = perHour(xp, ms);

  el.anTime.textContent = formatDuration(ms);

  // Raw = base monstro · XP = raw × XP Bonus da conta (padrão 100%)
  const xpB = p ? getXpBonusBreakdown(p) : null;
  if (el.anRawXp) {
    el.anRawXp.textContent = `${formatTibiaNum(rawXp)} (${formatTibiaNum(rawXpH)}/h)`;
    el.anRawXp.title = `Raw (base monstro): ${Math.floor(rawXp).toLocaleString("pt-BR")} · ${Math.floor(rawXpH).toLocaleString("pt-BR")}/h`;
  }
  if (el.anXp) {
    const bonusNote =
      xpB && xpB.total !== 1 ? ` · bônus conta ${xpB.totalPct}%` : "";
    el.anXp.textContent = `${formatTibiaNum(xp)} (${formatTibiaNum(xpH)}/h)`;
    el.anXp.title = `XP ganho (Raw × conta ${xpB ? xpB.totalPct : 100}%)${bonusNote}. ${Math.floor(xp).toLocaleString("pt-BR")} · ${Math.floor(xpH).toLocaleString("pt-BR")}/h`;
  }

  // Kills total
  if (el.anKills) el.anKills.textContent = formatTibiaNum(s.kills || 0);

  // Monsters por tipo
  if (el.anMonsters) {
    const map = s.monsters || {};
    const list = Object.values(map).sort((a, b) => (b.count || 0) - (a.count || 0));
    if (!list.length) {
      el.anMonsters.innerHTML = `<div class="hint-sm">Nenhum kill ainda</div>`;
    } else {
      el.anMonsters.innerHTML = list
        .map(
          (m) => `
        <div class="analyzer-mob-row">
          <span class="mob-name">${m.icon || "💀"} ${m.name}</span>
          <b class="mob-n">${m.count}x</b>
        </div>`
        )
        .join("");
    }
  }

  // Loot Items (itens + gold)
  const lootItemsEl = $("an-loot-items");
  if (lootItemsEl) {
    const lootItems = s.lootItems || [];
    let html = "";
    // Gold looteado
    const totalGold = s.gold || 0;
    if (totalGold > 0 || lootItems.length === 0) {
      html += `
        <div class="analyzer-mob-row">
          <span class="mob-name">🪙 Gold</span>
          <span class="mob-n" style="color:#ffc857">${totalGold.toLocaleString("pt-BR")} 🪙</span>
        </div>`;
    }
    if (!lootItems.length) {
      html += `<div class="hint-sm">Nenhum item ainda</div>`;
    } else {
      html += lootItems
        .slice(-20)
        .reverse()
        .map((li) => {
          const cnt = li.count > 1 ? ` x${li.count}` : "";
          return `
        <div class="analyzer-mob-row">
          <span class="mob-name">${li.icon || "📦"} ${li.name}${cnt}</span>
          <span class="mob-n" style="color:#ffc857">${li.sellValue ? `${Math.floor(li.sellValue).toLocaleString("pt-BR")}🪙` : ""}</span>
        </div>`;
        })
        .join("");
    }
    lootItemsEl.innerHTML = html;
  }

  // Loot Total / Supplies / Balance (+/h)
  if (el.anLootTotal) {
    el.anLootTotal.textContent = formatTibiaNum(lootTotal);
    el.anLootTotal.title = `Ouro + loot NPC: ${Math.floor(lootTotal).toLocaleString("pt-BR")}`;
  }
  if (el.anSpent) {
    el.anSpent.textContent = formatTibiaNum(supplies);
    el.anSpent.title = `Supplies: ${Math.floor(supplies).toLocaleString("pt-BR")}`;
  }
  if (el.anBalance) {
    const sign = balance >= 0 ? "+" : "";
    const hSign = balanceH >= 0 ? "+" : "";
    el.anBalance.textContent = `${sign}${formatTibiaNum(balance)} (${hSign}${formatTibiaNum(balanceH)}/h)`;
    el.anBalance.className = balance >= 0 ? "profit-pos" : "profit-neg";
    el.anBalance.title = `Balance ${Math.floor(balance).toLocaleString("pt-BR")} · ${Math.floor(balanceH).toLocaleString("pt-BR")}/h`;
  }

  // Party Damage Ranking
  const pdEl = $("an-party-damage");
  if (pdEl) {
    const pd = s.partyDamage;
    if (pd && Object.keys(pd).length > 1) {
      const ranked = Object.values(pd).sort((a, b) => (b.damage || 0) - (a.damage || 0));
      const totalDmg = ranked.reduce((sum, m) => sum + (m.damage || 0), 0);
      pdEl.innerHTML = ranked
        .map((m, i) => {
          const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`;
          const pct = totalDmg > 0 ? Math.round((m.damage || 0) / totalDmg * 100) : 0;
          return `
          <div class="analyzer-mob-row">
            <span class="mob-name">${medal} ${m.name}</span>
            <span class="mob-n">${formatTibiaNum(m.damage || 0)} (${pct}%)</span>
          </div>`;
        })
        .join("");
    } else {
      pdEl.innerHTML = `<div class="hint-sm">Solo — sem ranking de dano</div>`;
    }
  }

  // Loot Splitter
  const lsEl = $("an-loot-split");
  if (lsEl) {
    const ls = s.lootSplitter;
    if (ls && Object.keys(ls.members || {}).length > 1) {
      const totalLoot = (s.gold || 0) + (s.lootValue || 0);
      const n = Object.keys(ls.members).length;
      const sharePerMember = Math.round(totalLoot / Math.max(1, n));
      const rows = Object.values(ls.members).map((m) => {
        const balance = sharePerMember - (m.suppliesSpent || 0);
        return { ...m, share: sharePerMember, balance };
      });
      lsEl.innerHTML = `
        <div class="analyzer-mob-row" style="font-size:10px;color:var(--muted)">
          <span>Total: ${formatTibiaNum(totalLoot)} · ${n} membros</span>
          <span>${formatTibiaNum(sharePerMember)}/cada</span>
        </div>
        ${rows
          .map(
            (r) => `
          <div class="analyzer-mob-row">
            <span class="mob-name">${r.name}</span>
            <span class="mob-n" style="color:${r.balance >= 0 ? "var(--hp)" : "var(--danger)"}">
              ${r.balance >= 0 ? "+" : ""}${formatTibiaNum(r.balance)} 🪙
            </span>
          </div>`
          )
          .join("")}
        <button type="button" class="btn ghost" id="btn-reset-split" style="margin-top:6px;font-size:11px;width:100%">↺ Resetar Splitter</button>`;
      // bind reset
      setTimeout(() => {
        document.getElementById("btn-reset-split")?.addEventListener("click", () => {
          if (!state.huntSession) return;
          state.huntSession.lootSplitter = {
            members: { ...state.huntSession.lootSplitter.members },
            totalLoot: 0,
            totalSupplies: 0,
          };
          for (const k of Object.keys(state.huntSession.lootSplitter.members)) {
            state.huntSession.lootSplitter.members[k].lootReceived = 0;
            state.huntSession.lootSplitter.members[k].suppliesSpent = 0;
          }
          state.huntSession.gold = 0;
          state.huntSession.lootValue = 0;
          state.huntSession.lootItems = [];
          state.huntSession.spent = 0;
          renderHuntAnalyzer();
          toast("Loot Splitter resetado");
        });
      }, 50);
    } else {
      lsEl.innerHTML = `<div class="hint-sm">Solo — sem loot splitter</div>`;
    }
  }

  // Next level (estimativa em tempo real)
  const ttl = estimateTimeToLevel(p, s.xp, ms);
  if (el.anTtl) {
    el.anTtl.textContent = ttl.label;
    el.anTtl.className =
      ttl.etaMs == null
        ? "ttl muted"
        : ttl.etaMs === 0
          ? "ttl good"
          : ttl.etaMs < 80 * 60_000
            ? "ttl good"
            : "ttl";
    el.anTtl.title =
      ttl.xph > 0 && ttl.left > 0
        ? `~${formatTibiaNum(ttl.xph)} XP/h · faltam ${formatTibiaNum(Math.ceil(ttl.left))} XP`
        : "Baseado no XP/hora desta hunt";
  }
  if (el.anXpFill) {
    el.anXpFill.style.width = `${Math.max(0, Math.min(100, ttl.pct))}%`;
  }
}

function cancelLeaveHunt() {
  if (state.leaveCountdown) {
    clearInterval(state.leaveCountdown);
    state.leaveCountdown = null;
  }
  state.leavingHunt = false;
  if (el.btnLeaveHunt) {
    el.btnLeaveHunt.disabled = false;
    el.btnLeaveHunt.textContent = "⬅ Sair da hunt";
  }
}

function requestLeaveHunt() {
  if (state.leavingHunt) return;
  state.leavingHunt = true;
  let left = 5;
  el.btnLeaveHunt.disabled = true;
  el.btnLeaveHunt.textContent = `Saindo em ${left}s…`;
  log(`Saindo da hunt em ${left} segundos…`, null);
  state.leaveCountdown = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(state.leaveCountdown);
      state.leaveCountdown = null;
      state.leavingHunt = false;
      exitHunt();
    } else {
      el.btnLeaveHunt.textContent = `Saindo em ${left}s…`;
    }
  }, 1000);
}

function renderHubPanel(panel) {
  // abas removidas (skills/equip) → fallback
  if (panel === "skills" || panel === "equip") panel = "hunts";
  state.hubPanel = panel;
  const p = state.player;
  const box = el.hubPanel;

  document.querySelectorAll(".hub-nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.panel === panel);
  });

  if (panel === "hunts") {
    const catLegend = `
      <div style="display:flex;gap:6px;margin-bottom:4px;flex-wrap:wrap">
        <span style="font-size:10px;padding:3px 8px;border-radius:999px;background:#2a1a1a;color:#ff6b6b">🔴 XP</span>
        <span style="font-size:10px;padding:3px 8px;border-radius:999px;background:#2a2a1a;color:#ffe08a">🟡 Balanced</span>
        <span style="font-size:10px;padding:3px 8px;border-radius:999px;background:#1a2a1a;color:#5dce7a">🟢 Gold</span>
      </div>`;
    box.innerHTML =
      `<h3>🗺️ Quadro de Hunts <span class="hint-sm">Stamina: ${formatStamina(p.stamina)} · ${getXpBonusLabel(p)}</span></h3>` +
      catLegend +
      `<div class="hunt-cards-grid">` +
      [...HUNTS].sort((a, b) => (a.reqLevel || 1) - (b.reqLevel || 1)).map((h) => {
        const ok = isHuntUnlocked(h, p.level);
        const minLv = Math.max(1, Number(h.reqLevel) || 1);
        const catEmoji = h.category === "xp" ? "🔴" : h.category === "gold" ? "🟢" : "🟡";
        const catLabel = h.category === "xp" ? "XP" : h.category === "gold" ? "Gold" : "Balanced";
        // Pega o primeiro monstro como "principal"
        const mainMonster = h.monsters?.[0];
        const mainIcon = mainMonster ? (MONSTER_TEMPLATES[mainMonster.id]?.icon || h.icon) : h.icon;
        return `
        <button type="button" class="hunt-card ${ok ? "" : "locked"}" data-hunt-detail="${h.id}" ${ok ? "" : "disabled"}>
          <div class="hunt-card-icon">${mainIcon}</div>
          <div class="hunt-card-name">${h.name}</div>
          <span class="hunt-card-cat ${h.category}">${catEmoji} ${catLabel}</span>
          <span class="hunt-card-level">${ok ? `Lv. ${minLv}` : `🔒 Lv. ${minLv}`}</span>
        </button>`;
      }).join("") +
      `</div>`;
    box.querySelectorAll("[data-hunt-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        openHuntDrawer(btn.dataset.huntDetail);
      });
    });
  } else if (panel === "depot") {
    box.innerHTML = `
      <h3>📦 Depot</h3>
      <p class="hint-sm" style="margin-bottom:8px">Bag → depot / depot → bag</p>
      <div class="section-label">Inventory · CAP ${capacityInfo(p).used}/${capacityInfo(p).max} oz (${p.inventory.length} itens)</div>
      ${renderItemList(p.inventory, "deposit")}
      <div class="section-label" style="margin-top:10px">Depot</div>
      ${renderItemList(p.depot || [], "withdraw")}`;
    bindItemListActions(box);
  } else if (panel === "shop") {
    renderShopPanel(box, p);
  } else if (panel === "sell") {
    const sellables = p.inventory || [];
    const totalGold = sellables.reduce((sum, i) => sum + itemSellPrice(i), 0);
    box.innerHTML =
      `<div class="sell-panel-head">
        <h3>💰 Vender loot</h3>
        ${
          sellables.length
            ? `<button type="button" class="btn primary sell-all-btn" id="btn-sell-all">
                 Vender tudo · 🪙 ${formatNum(totalGold)}
               </button>`
            : ""
        }
      </div>
      ${
        sellables.length
          ? `<p class="hint-sm" style="margin-bottom:8px">${sellables.length} stack(s) · total se vender tudo: 🪙 ${formatNum(totalGold)}</p>` +
            sellables
              .map((i) => {
                const price = itemSellPrice(i);
                const cnt =
                  (i.stackable || i.type === "creature_product") && i.count > 1
                    ? ` x${i.count}`
                    : "";
                return `
            <button type="button" class="list-row" data-sell="${i.uid}">
              <div>
                <div class="t">${i.icon || "📦"} ${i.name}${cnt}</div>
                <div class="m">${(() => {
                  const wt = String(i.weaponType || "").toLowerCase();
                  if (wt === "wand" || wt === "rod") {
                    const lo = i.dmgMin ?? 2;
                    const hi = i.dmgMax ?? 5;
                    const el = i.element || (wt === "rod" ? "ice" : "fire");
                    const m = i.manaPerShot ?? 1;
                    return `${SLOT_NAMES[i.slot] || i.slot || ""} · ${el} ${lo}–${hi} · ${m} mana/tiro`;
                  }
                  return `${i.slot ? SLOT_NAMES[i.slot] || i.slot : ""} ${formatStats(i.stats) || i.desc || ""}`;
                })()}</div>
              </div>
              <span class="badge ok">🪙 ${price}</span>
            </button>`;
              })
              .join("")
          : `<p class="hint-sm">Backpack vazia.</p>`
      }`;
    box.querySelectorAll("[data-sell]").forEach((btn) => {
      btn.addEventListener("click", () => sellToNpc(btn.dataset.sell));
    });
    box.querySelector("#btn-sell-all")?.addEventListener("click", () => openSellAllConfirm());
  }
}

function renderItemList(items, mode) {
  if (!items?.length) return `<p class="hint-sm">Vazio</p>`;
  return items
    .map((i) => {
      const isEx =
        !!i.exercise ||
        (i.catalogId && String(i.catalogId).startsWith("exercise_"));
      const wt = String(i.weaponType || "").toLowerCase();
      const isWandRod = wt === "wand" || wt === "rod";
      const sub =
        i.type === "consumable"
          ? i.desc || "Consumível"
          : isEx || isWandRod
            ? formatItemTooltip(i)
            : `${i.slot ? SLOT_NAMES[i.slot] + " · " : ""}${formatStats(i.stats)}`;
      const action =
        mode === "deposit"
          ? "Depositar"
          : mode === "withdraw"
            ? "Retirar"
            : i.type === "consumable"
              ? "Usar"
              : "Equipar";
      return `
      <button type="button" class="list-row" data-item="${i.uid}" data-mode="${mode}">
        <div>
          <div class="t">${i.icon || "📦"} ${i.name}</div>
          <div class="m">${sub}</div>
        </div>
        <span class="badge">${action}</span>
      </button>`;
    })
    .join("");
}

function bindItemListActions(box) {
  box.querySelectorAll("[data-item]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uid = btn.dataset.item;
      const mode = btn.dataset.mode;
      const p = state.player;
      let r;
      if (mode === "deposit") r = moveToDepot(p, uid);
      else if (mode === "withdraw") r = withdrawFromDepot(p, uid);
      else {
        const item = p.inventory.find((i) => i.uid === uid);
        if (item?.type === "consumable") r = useConsumable(p, uid);
        else r = equipItem(p, uid);
      }
      toast(r.msg);
      if (r.ok) {
        persist(true);
        renderAll();
        if (state.drawerCharId === state.characterId && state.drawerDetail) {
          state.drawerDetail = state.player;
          renderDrawer();
        }
      }
    });
  });
}

function renderShopPanel(box, p) {
  const filter = state.shopFilter || "all";
  const counts = shopFilterCounts();
  const list = filterShopItems(filter);
  const filtersHtml = SHOP_FILTERS.filter(
    (f) => f.id === "all" || (counts[f.id] || 0) > 0
  )
    .map(
      (f) => `
    <button type="button" class="shop-filter-chip ${f.id === filter ? "active" : ""}" data-shop-filter="${f.id}">
      <span class="sf-ico">${f.icon}</span>
      <span class="sf-lab">${f.label}</span>
      <span class="sf-n">${counts[f.id] || 0}</span>
    </button>`
    )
    .join("");

  const itemsHtml = list.length
    ? list
        .map((s) => {
          const need = s.item?.level || 0;
          const canLevel = p.level >= need;
          const canGold = p.gold >= s.price;
          const locked = !canLevel;
          const cat =
            s.category === "exercise"
              ? `<span class="shop-tag exercise">Exercise</span>`
              : `<span class="shop-tag basic">Básico</span>`;
          const typeTag = s.weaponType
            ? `<span class="shop-tag type">${String(s.weaponType).toUpperCase()}</span>`
            : s.slot
              ? `<span class="shop-tag type">${String(s.slot).toUpperCase()}</span>`
              : "";
          return `
      <article class="shop-card ${locked ? "locked" : ""} ${s.category}" data-buy="${s.id}">
        <div class="shop-card-ico">${s.icon}</div>
        <div class="shop-card-body">
          <div class="shop-card-top">
            <div class="shop-card-name">${s.name}</div>
            <div class="shop-card-tags">${cat}${typeTag}</div>
          </div>
          <div class="shop-card-desc">${s.desc}</div>
          <div class="shop-card-meta">
            <span>Lv.${need}</span>
            ${s.item?.weight != null ? `<span>${s.item.weight} oz</span>` : ""}
            ${!canLevel ? `<span class="need-lv">Requer Lv.${need}</span>` : ""}
          </div>
        </div>
        <button type="button" class="shop-buy-btn ${canGold && canLevel ? "" : "disabled"}" data-buy-btn="${s.id}" ${canLevel && canGold ? "" : "disabled"}>
          <span class="price">🪙 ${formatNum(s.price)}</span>
          <span class="buy-lab">${!canLevel ? "Bloqueado" : !canGold ? "Sem gold" : "Comprar"}</span>
        </button>
      </article>`;
        })
        .join("")
    : `<div class="shop-empty">Nenhum item neste filtro.</div>`;

  box.innerHTML = `
    <div class="shop-ui">
      <div class="shop-head">
        <div>
          <h3>🛒 Loja da cidade</h3>
          <p class="hint-sm">Básicos Lv.0–8 · Exercise weapons. Resto só no drop dos monstros.</p>
        </div>
        <div class="shop-gold">🪙 ${formatNum(p.gold)}</div>
      </div>
      <div class="shop-filters">${filtersHtml}</div>
      <div class="shop-grid">${itemsHtml}</div>
    </div>`;

  box.querySelectorAll("[data-shop-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.shopFilter = btn.dataset.shopFilter || "all";
      renderShopPanel(box, state.player);
    });
  });
  box.querySelectorAll("[data-buy-btn]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (btn.disabled) return;
      buyShopItem(btn.dataset.buyBtn);
    });
  });
  // clique no card também compra se liberado
  box.querySelectorAll(".shop-card:not(.locked)").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-buy-btn]")) return;
      const id = card.dataset.buy;
      if (id) buyShopItem(id);
    });
  });
}

function buyShopItem(shopId) {
  const p = state.player;
  const def = SHOP_ITEMS.find((s) => s.id === shopId);
  if (!def) return;
  const need = def.item?.level || 0;
  if (p.level < need) return toast(`Precisa de Lv.${need}`);
  if (p.gold < def.price) return toast("Ouro insuficiente");
  const item =
    def.type === "equipment" ? cloneShopEquipment(def) : makeConsumable(def);
  if (!canCarryItem(p, item)) {
    return toast(
      `Sem CAP para ${def.name} (${getItemWeight(item)} oz · livre ${getFreeCapacity(p)} oz)`
    );
  }
  p.gold -= def.price;
  p.inventory.unshift(item);
  toast(`Comprou ${def.name}`);
  persist(true);
  renderAll();
  // re-render loja no lugar
  if (state.hubPanel === "shop" && el.hubPanel) {
    renderShopPanel(el.hubPanel, p);
  }
  if (state.drawerCharId === state.characterId && state.drawerDetail) {
    state.drawerDetail = state.player;
    renderDrawer();
  }
}

function itemSellPrice(item) {
  const unit = Math.max(1, Math.floor((item.sell || 1) * NPC_BUY_RATE));
  const n = item.stackable || item.type === "creature_product"
    ? Math.max(1, Number(item.count) || 1)
    : 1;
  return unit * n;
}

function sellToNpc(uid) {
  const p = state.player;
  const idx = p.inventory.findIndex((i) => i.uid === uid);
  if (idx < 0) return;
  const item = p.inventory[idx];
  const price = itemSellPrice(item);
  p.inventory.splice(idx, 1);
  p.gold += price;
  toast(`Vendeu ${item.name} por ${price} 🪙`);
  persist(true);
  renderAll();
}

function openSellAllConfirm() {
  const p = state.player;
  if (!p || !el.sellAllDrawer) return;
  const items = p.inventory || [];
  if (!items.length) {
    toast("Backpack vazia");
    return;
  }
  const total = items.reduce((sum, i) => sum + itemSellPrice(i), 0);
  const n = items.length;
  if (el.sellAllSummary) {
    el.sellAllSummary.textContent = `Vender ${n} item${n === 1 ? "" : "s"} da backpack?`;
  }
  if (el.sellAllGold) {
    el.sellAllGold.textContent = `🪙 ${formatNum(total)}`;
  }
  el.sellAllDrawer.classList.remove("hidden");
  el.sellAllDrawer.setAttribute("aria-hidden", "false");
}

function closeSellAllConfirm() {
  if (!el.sellAllDrawer) return;
  el.sellAllDrawer.classList.add("hidden");
  el.sellAllDrawer.setAttribute("aria-hidden", "true");
}

function confirmSellAll() {
  const p = state.player;
  if (!p) return;
  const items = p.inventory || [];
  if (!items.length) {
    closeSellAllConfirm();
    toast("Backpack vazia");
    return;
  }
  const n = items.length;
  let total = 0;
  for (const item of items) total += itemSellPrice(item);
  p.gold += total;
  p.inventory = [];
  closeSellAllConfirm();
  toast(`Vendeu ${n} item${n === 1 ? "" : "s"} por ${formatNum(total)} 🪙`);
  persist(true);
  renderAll();
  // mantém painel de vender aberto/atualizado
  if (state.hubPanel === "sell") renderHubPanel("sell");
}

el.sellAllClose?.addEventListener("click", closeSellAllConfirm);
el.sellAllCancel?.addEventListener("click", closeSellAllConfirm);
el.sellAllConfirm?.addEventListener("click", confirmSellAll);
el.sellAllDrawer?.addEventListener("click", (e) => {
  if (e.target === el.sellAllDrawer) closeSellAllConfirm();
});

// ===== Boss Diário =====
function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function openBossModal() {
  if (!el.bossModal) return;
  const today = getTodayKey();
  const done = state.bossDoneToday === today;
  const bosses = dailyBosses();
  if (el.bossList) {
    el.bossList.innerHTML = bosses
      .map((b) => {
        const poolItems = RARE_EQUIPMENT.filter((e) => b.dropPool.includes(e.id));
        const rewards = poolItems.map((e) => e.name).join(", ") || "Itens raros";
        return `
        <button class="boss-card ${done ? "done" : ""} ${state.selectedBoss?.id === b.id ? "selected" : ""}"
          data-boss-id="${b.id}" ${done ? "disabled" : ""}>
          <div class="boss-card-icon">${b.icon}</div>
          <div class="boss-card-name">${b.name}</div>
          <div class="boss-card-lv">⚔️ Lv. ${b.level}</div>
          <div class="boss-card-desc">${b.description.slice(0, 80)}...</div>
          <div class="boss-card-reward">🎁 ${rewards.slice(0, 60)}</div>
        </button>`;
      })
      .join("");
    el.bossList.querySelectorAll("[data-boss-id]").forEach((btn: any) => {
      btn.addEventListener("click", () => {
        if (done) return;
        const id = btn.dataset.bossId;
        state.selectedBoss = BOSSES.find((b) => b.id === id) || null;
        el.bossList?.querySelectorAll(".boss-card").forEach((c: any) =>
          c.classList.toggle("selected", c.dataset.bossId === id)
        );
      });
    });
  }
  if (el.bossResult) {
    el.bossResult.classList.add("hidden");
  }
  el.bossModal.classList.remove("hidden");
  el.bossModal.setAttribute("aria-hidden", "false");
}

function closeBossModal() {
  el.bossModal?.classList.add("hidden");
  el.bossModal?.setAttribute("aria-hidden", "true");
}

function confirmBossFight() {
  if (!state.selectedBoss) {
    toast("Selecione um boss primeiro!");
    return;
  }
  const today = getTodayKey();
  if (state.bossDoneToday === today) {
    toast("Você já enfrentou um boss hoje!");
    return;
  }
  closeBossModal();
  startBossFight(state.selectedBoss);
}

function startBossFight(boss: BossDef) {
  state.bossFightActive = true;
  state.bossHp = boss.hp;
  state.bossMaxHp = boss.hp;
  state.bossLogLines = [];
  state.selectedBoss = boss;

  // Esconde hub, mostra arena do boss
  el.hubView?.classList.add("hidden");
  el.instanceView?.classList.add("hidden");
  el.huntAnalyzer?.classList.add("hidden");
  el.trainView?.classList.add("hidden");
  el.bossFightView?.classList.remove("hidden");

  const nameEl = document.getElementById("boss-fight-name");
  if (nameEl) nameEl.textContent = `${boss.icon} ${boss.name}`;
  const metaEl = document.getElementById("boss-fight-meta");
  if (metaEl) metaEl.textContent = `HP ${state.bossHp}/${state.bossMaxHp} · Lv. ${boss.level}`;

  // Arena visual
  const canvas = el.bossCanvas;
  if (canvas) {
    const wrap = canvas.parentElement;
    const w = Math.max(640, wrap?.clientWidth || 900);
    const h = Math.max(400, wrap?.clientHeight || 500);
    canvas.width = w;
    canvas.height = h;
    if (state.bossArena) { state.bossArena.stop(); state.bossArena = null; }
    const arena = new BattleArena(canvas);
    arena.w = w; arena.h = h;
    arena.setBoxMode(false);
    arena.playerX = Math.floor(w * 0.22);
    arena.enemyX = Math.floor(w * 0.72);
    arena.groundY = h - 48;
    arena.setZone(boss.bg || "dragons");
    arena.setPlayer(state.player);
    arena.setEnemy({
      name: boss.name,
      templateId: boss.id,
      hp: state.bossHp, hpMax: state.bossMaxHp,
      isBoss: true,
      uid: "boss_1",
      sqm: 4,
    });
    arena.start();
    state.bossArena = arena;
  }

  renderBossCombatLog();
  toast(`⚔️ Lutando contra ${boss.name}!`);
}

function bossDoTick() {
  if (!state.bossFightActive || !state.selectedBoss || state.bossHp <= 0) return;
  const boss = state.selectedBoss;
  const p = state.player;

  const log = (msg: string, cls?: string) => {
    state.bossLogLines.unshift({ msg, cls: cls || "" });
    if (state.bossLogLines.length > 30) state.bossLogLines.pop();
    renderBossCombatLog();
  };
  const fx = (ev: any) => state.bossArena?.play(ev);

  const result = bossFightTick(p, boss, log, fx);
  state.bossHp = Math.max(0, (boss.hp || 0) - (result.dealt || 0));
  // Update boss hp in the temporary boss object
  (boss as any)._currentHp = state.bossHp;

  const metaEl = document.getElementById("boss-fight-meta");
  if (metaEl) metaEl.textContent = `HP ${state.bossHp}/${state.bossMaxHp} · Lv. ${boss.level}`;

  // Update arena enemy hp
  if (state.bossArena?.enemy) {
    state.bossArena.enemy.hp = state.bossHp;
  }

  if (state.bossHp <= 0) {
    // Boss derrotado!
    const loot = bossKillLoot(p, boss, log);
    state.bossDoneToday = getTodayKey();
    state.bossFightActive = false;
    if (el.bossResult) {
      el.bossResult.classList.remove("hidden");
      el.bossResult.className = "boss-result win";
      el.bossResult.innerHTML = loot.droppedRare
        ? `🎉 Boss derrotado! Dropou ${loot.droppedRare.icon} <b>${loot.droppedRare.name}</b>! +${loot.gold}🪙 +${loot.xp} XP`
        : `✅ Boss derrotado! +${loot.gold}🪙 +${loot.xp} XP (sem drop raro)`;
    }
    // Volta pro hub após 2s
    setTimeout(() => {
      endBossFight();
    }, 2500);
  } else if (p.hp <= 0) {
    // Player morreu
    state.bossFightActive = false;
    if (el.bossResult) {
      el.bossResult.classList.remove("hidden");
      el.bossResult.className = "boss-result lose";
      el.bossResult.innerHTML = "💀 Você foi derrotado! O boss era forte demais.";
    }
    fullHeal(p);
    setTimeout(() => {
      endBossFight();
    }, 2500);
  }
}

function endBossFight() {
  state.bossFightActive = false;
  state.bossArena?.stop();
  state.bossArena = null;
  state.selectedBoss = null;
  el.bossFightView?.classList.add("hidden");
  renderHubPanel("hunts");
  renderAll();
  persist(true);
  toast("Voltou para Ashoria");
}

function renderBossCombatLog() {
  if (!el.bossCombatLog) return;
  el.bossCombatLog.innerHTML = state.bossLogLines
    .slice(0, 12)
    .map((l: any) => `<div class="line ${l.cls || ""}">${l.msg}</div>`)
    .join("");
}

// ===== Hunt Settings =====
function openHuntSettings() {
  if (!el.huntSettingsModal || !el.huntSettingsGold || !el.huntSettingsCap) return;
  el.huntSettingsGold.checked = state.huntSettings.leaveOnNoGold;
  el.huntSettingsCap.checked = state.huntSettings.leaveOnNoCap;
  el.huntSettingsModal.classList.remove("hidden");
  el.huntSettingsModal.setAttribute("aria-hidden", "false");
}

function closeHuntSettings() {
  if (!el.huntSettingsModal) return;
  el.huntSettingsModal.classList.add("hidden");
  el.huntSettingsModal.setAttribute("aria-hidden", "true");
}

function saveHuntSettings() {
  state.huntSettings.leaveOnNoGold = el.huntSettingsGold?.checked ?? false;
  state.huntSettings.leaveOnNoCap = el.huntSettingsCap?.checked ?? false;
  // Persiste no player pra sobreviver F5
  if (state.player) {
    state.player.huntSettings = { ...state.huntSettings };
  }
  persist(true);
  const goldTxt = state.huntSettings.leaveOnNoGold ? "sem gold" : "";
  const capTxt = state.huntSettings.leaveOnNoCap ? "sem CAP" : "";
  const parts = [goldTxt, capTxt].filter(Boolean);
  toast(parts.length ? `Auto-leave: ${parts.join(" e ")}` : "Auto-leave desativado");
}

/** Verifica condições de auto-leave após cada tick de combate */
function checkHuntAutoLeave() {
  const p = state.player;
  if (!p || p.location !== "instance") return false;

  if (state.huntSettings.leaveOnNoGold) {
    // Verifica se tem gold para continuar comprando supplies
    // Se gold < custo da poção mais barata que ele usa OU gold === 0
    const cheapestSupply = getCheapestActiveSupply(p);
    if (p.gold <= 0 || (cheapestSupply > 0 && p.gold < cheapestSupply)) {
      log("🪙 Ouro insuficiente para supplies — auto-leave ativado.", "dmg");
      return true;
    }
  }

  if (state.huntSettings.leaveOnNoCap) {
    const free = getFreeCapacity(p);
    if (free <= 0) {
      log("📦 CAP esgotada — auto-leave ativado.", "dmg");
      return true;
    }
  }

  return false;
}

/** Retorna o custo da supply mais barata configurada no hotbar (0 se tudo grátis) */
function getCheapestActiveSupply(p) {
  if (!p?.combatSetup) return 0;
  const setup = normalizeCombatSetup(p.combatSetup);
  let min = Infinity;
  // poções de cura
  for (const slot of setup.heal || []) {
    const parsed = parseSlot(slot);
    if (parsed?.kind === "pot" && parsed.potion) {
      const cost = parsed.potion.cost || 0;
      if (cost < min) min = cost;
    }
  }
  // poção de mana
  {
    const parsed = parseSlot(setup.mana);
    if (parsed?.kind === "pot" && parsed.potion) {
      const cost = parsed.potion.cost || 0;
      if (cost < min) min = cost;
    }
  }
  return min === Infinity ? 0 : min;
}

function startHunt(huntId) {
  const p = state.player;
  // hunt e treino offline não misturam — para o dummy
  stopTraining();
  syncStamina(p);
  if (!canEnterHunt(p)) {
    toast("Sem stamina! Treine ou espere regenerar (1 min a cada 2 min off).");
    return;
  }
  const r = enterHunt(p, huntId);
  if (!r.ok) return toast(r.msg);
  setActivity(p, "hunting");
  p.autoBattle = true;
  p.battleSpeed = 1;
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.instanceKills = 0;
  state.huntSpawnAt = 0;
  // Sempre inicia hunt no lure padrão 1–2 (não herda 7–8 de sessão anterior)
  p.lureId = DEFAULT_LURE_ID;
  state.huntSession = newHuntSession();
  // Init loot splitter and party damage tracking
  if (state.partyMembers.length > 0) {
    state.huntSession.lootSplitter = {
      members: {},
      totalLoot: 0,
      totalSupplies: 0,
    };
    state.huntSession.partyDamage = {};
    // Init all party members in lootSplitter and partyDamage
    const allIds = [state.characterId, ...state.partyMembers.map((m) => m.characterId)];
    for (const id of allIds) {
      const member = id === state.characterId
        ? { characterId: state.characterId, name: p.name, classId: p.classId }
        : state.partyMembers.find((m) => m.characterId === id);
      if (!member) continue;
      state.huntSession.lootSplitter.members[id] = {
        name: member.name,
        classId: member.classId,
        lootReceived: 0,
        suppliesSpent: 0,
      };
      state.huntSession.partyDamage[id] = {
        name: member.name,
        classId: member.classId,
        damage: 0,
        healing: 0,
      };
    }
  }
  state.logLines = [];
  cancelLeaveHunt();
  setCombatLogTab("dealt");
  // defaults úteis se setup vazio
  ensureCombatSetup(p);
  if (!p.combatSetup.heal[0]) {
    const ho = healOptions(p);
    p.combatSetup.heal[0] = ho.find((o) => o.value.includes("pot_hp_0"))?.value || ho[1]?.value || null;
  }
  if (!p.combatSetup.mana) {
    const mo = manaOptions(p);
    p.combatSetup.mana = mo.find((o) => o.value.includes("pot_mana_0"))?.value || null;
  }
  // paladin: flecha grátis se vazio
  if (p.classId === "paladin" && !p.combatSetup.arrow) {
    const ao = arrowOptions(p);
    p.combatSetup.arrow =
      ao.find((o) => o.value === "arrow_0")?.value || ao[1]?.value || null;
  }

  const ptLabel = state.partyMembers.length > 0
    ? ` · PT ${state.partyMembers.length + 1}/4`
    : "";
  log(
    `Entrou em ${r.hunt.name}${ptLabel}. Lure ${getLureLabel(p.lureId)} · Stamina ${formatStamina(p.stamina)} · ${getXpBonusLabel(p)}`,
    "heal"
  );
  showInstance();
  renderLureBar();
  renderCombatSetup();
  renderDamageLogs();
  renderHero();
  persist(true);
  state.lastTick = performance.now();
}

// ===== Hunt Detail Drawer =====
let _huntDrawerHuntId = null;

function openHuntDrawer(huntId: string) {
  const hunt = getHunt(huntId);
  if (!hunt) return;
  _huntDrawerHuntId = huntId;
  const p = state.player;
  const ok = isHuntUnlocked(hunt, p?.level || 1);

  const drawer = document.getElementById("hunt-drawer");
  if (!drawer) return;

  // Icon
  const mainMonster = hunt.monsters?.[0];
  const mainIcon = mainMonster ? (MONSTER_TEMPLATES[mainMonster.id]?.icon || hunt.icon) : hunt.icon;
  const iconEl = document.getElementById("hunt-drawer-icon");
  if (iconEl) iconEl.textContent = mainIcon;

  // Title + category + level
  const titleEl = document.getElementById("hunt-drawer-title");
  if (titleEl) titleEl.textContent = hunt.name;

  const catEl = document.getElementById("hunt-drawer-cat");
  const catEmoji = hunt.category === "xp" ? "🔴" : hunt.category === "gold" ? "🟢" : "🟡";
  const catLabel = hunt.category === "xp" ? "XP Hunt" : hunt.category === "gold" ? "Gold Hunt" : "Balanced";
  if (catEl) {
    catEl.textContent = `${catEmoji} ${catLabel}`;
    catEl.className = `hunt-detail-cat ${hunt.category}`;
  }

  const lvEl = document.getElementById("hunt-drawer-lv");
  if (lvEl) {
    lvEl.textContent = ok ? `Lv. ${hunt.reqLevel}` : `🔒 Requer Lv. ${hunt.reqLevel}`;
    lvEl.style.color = ok ? "" : "var(--danger)";
  }

  // Description
  const descEl = document.getElementById("hunt-drawer-desc");
  if (descEl) descEl.textContent = hunt.description || "";

  // Stats
  const xpEl = document.getElementById("hunt-drawer-xp");
  if (xpEl) xpEl.textContent = `XP ×${hunt.xpBonus?.toFixed(2) || "1.0"}`;
  const goldEl = document.getElementById("hunt-drawer-gold");
  if (goldEl) goldEl.textContent = `Gold ×${hunt.goldBonus?.toFixed(1) || "1.0"}`;
  const tipEl = document.getElementById("hunt-drawer-tip");
  if (tipEl) tipEl.textContent = hunt.elementTip || "";

  // Monsters with elements
  const monstersEl = document.getElementById("hunt-drawer-monsters");
  if (monstersEl) {
    const pool = hunt.monsters || [];
    if (hunt.monsterId && !pool.length) {
      pool.push({ id: hunt.monsterId, level: hunt.monsterLevel || 1, weight: 1 });
    }
    monstersEl.innerHTML = pool
      .map((m) => {
        const tpl = MONSTER_TEMPLATES[m.id];
        const icon = tpl?.icon || "💀";
        const name = tpl?.name || m.id;
        const elements = tpl?.elements || { physical: 100 };
        const elementsHtml = ELEMENT_ORDER.map((el) => {
          const pct = elements[el] ?? 100;
          const cls = elementBarClass(pct);
          const tag = elementTag(pct);
          const elIcon = elementIcon(el);
          const elLabel = elementLabel(el);
          return `
          <div class="hunt-el-row">
            <span class="hunt-el-icon">${elIcon}</span>
            <span class="hunt-el-label">${elLabel}</span>
            <div class="hunt-el-bar-wrap">
              <div class="hunt-el-bar ${cls}" style="width:${Math.max(2, pct)}%"></div>
            </div>
            <span class="hunt-el-pct ${cls}">${pct}%</span>
            <span class="hunt-el-tag ${cls}">${tag}</span>
          </div>`;
        }).join("");
        return `
        <div class="hunt-monster-card">
          <div class="hunt-monster-head">
            <div class="hunt-monster-icon">${icon}</div>
            <span class="hunt-monster-name">${name}</span>
            <span class="hunt-monster-lv">Nv. ${m.level}</span>
          </div>
          <div class="hunt-monster-elements">${elementsHtml}</div>
        </div>`;
      })
      .join("");
  }

  // Enter button
  const enterBtn = document.getElementById("hunt-drawer-enter");
  if (enterBtn) {
    (enterBtn as HTMLButtonElement).disabled = !ok;
    enterBtn.textContent = ok ? "⚔️ Iniciar Hunt" : `🔒 Lv. ${hunt.reqLevel} necessário`;
  }

  drawer.classList.remove("hidden");
  drawer.setAttribute("aria-hidden", "false");
}

function closeHuntDrawer() {
  const drawer = document.getElementById("hunt-drawer");
  if (!drawer) return;
  drawer.classList.add("hidden");
  drawer.setAttribute("aria-hidden", "true");
  _huntDrawerHuntId = null;
}

function exitHunt() {
  cancelLeaveHunt();
  leaveHunt(state.player);
  setActivity(state.player, "idle");
  state.enemy = null;
  state.enemies = [];
  state.sqmCooldown = {};
  state._lurePrimed = false;
  state.packCooldownUntil = 0;
  state.instanceKills = 0;
  state.huntSpawnAt = 0;
  updateHuntSpawnOverlay();
  state.huntSession = null;
  showHub();
  renderAll();
  persist(true);
  toast("Voltou para Ashoria · stamina regenerando");
}

// ===== Render =====
function renderAll() {
  if (!state.player) return;
  if (state.player) syncStamina(state.player);
  renderHero();
  renderSidePanels();
  renderHubEquipment();
  if (state.player.location === "instance") {
    showInstance();
    renderBattleControls();
    resizeBattleCanvas();
  } else if (
    hasActiveTraining(state.player) &&
    el.trainView &&
    !el.trainView.classList.contains("hidden")
  ) {
    // já na tela de treino — não chama showHub (ele esconde o train)
    updateTrainUi();
  } else {
    showHub();
  }
  syncArena();
}

function renderSidePanels() {
  const p = state.player;
  if (!p) return;

  const side = $("skills-side");
  if (side) {
    const f = p.fighting || {};
    side.innerHTML = FIGHTING_KEYS.map(
      (k) => `
      <div class="skill-row"><span>${FIGHTING_LABELS[k]}</span><b>${Number(f[k] || 0).toFixed(2)}</b></div>`
    ).join("");
  }

  const pname = $("portrait-name");
  if (pname) pname.textContent = p.name;
}

function resizeBattleCanvas() {
  const canvas = el.battleCanvas;
  const wrap = canvas?.parentElement;
  if (!canvas || !wrap) return;
  const w = Math.max(640, wrap.clientWidth);
  const h = Math.max(400, wrap.clientHeight);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (state.arena) {
    state.arena.w = w;
    state.arena.h = h;
    if (state.arena.setBoxMode) {
      state.arena.setBoxMode(state.player?.location === "instance");
    } else {
      state.arena.playerX = Math.floor(w * 0.22);
      state.arena.enemyX = Math.floor(w * 0.78);
      state.arena.groundY = h - 48;
    }
    if (state.arena.layout) state.arena.layout();
  }
}

function renderHero() {
  const p = state.player;
  syncStamina(p);
  const cls = CLASSES[p.classId];
  const stats = getFinalStats(p);
  const next = xpToNext(p.level);

  el.heroName.textContent = p.name;
  el.heroClass.textContent = `${cls.name} · ${FIGHTING_LABELS[cls.primarySkill]} · ${getXpBonusLabel(p)}`;
  if (el.portrait) el.portrait.textContent = cls.icon;
  const pname = $("portrait-name");
  if (pname) pname.textContent = p.name;
  const pArt = $("portrait-art");
  if (pArt && cls.portrait) {
    pArt.src = cls.portrait;
    pArt.alt = cls.name;
  }
  el.gold.textContent = formatNum(p.gold);

  if (el.staminaBadge) el.staminaBadge.textContent = `⚡ ${formatStamina(p.stamina)}`;
  if (el.staminaText) el.staminaText.textContent = formatStamina(p.stamina);
  if (el.staminaFill) el.staminaFill.style.width = `${staminaPercent(p)}%`;

  el.level.textContent = p.level;
  el.xp.textContent = Math.floor(p.xp);
  el.xpNext.textContent = next;
  el.xpFill.style.width = `${Math.min(100, (p.xp / next) * 100)}%`;

  el.hp.textContent = Math.ceil(p.hp);
  el.hpMax.textContent = stats.hpMax;
  el.hpFill.style.width = `${Math.max(0, (p.hp / stats.hpMax) * 100)}%`;

  el.mana.textContent = Math.ceil(p.mana);
  el.manaMax.textContent = stats.manaMax;
  el.manaFill.style.width = `${Math.max(0, (p.mana / Math.max(1, stats.manaMax)) * 100)}%`;

  const sp = $("stat-speed");
  const cc = $("stat-crit-chance");
  const cd = $("stat-crit-dmg");
  if (sp) sp.textContent = String(stats.speed ?? 0);
  if (cc) cc.textContent = String(stats.critChance ?? 0);
  if (cd) cd.textContent = String(stats.critDamage ?? 0);
  const cap = capacityInfo(p);
  const capEl = $("stat-cap");

  const capMaxEl = $("stat-cap-max");
  if (capEl) capEl.textContent = String(cap.used);
  if (capMaxEl) capMaxEl.textContent = String(cap.max);

  p.autoBattle = true;
  p.battleSpeed = 1;
}

function renderBattleControls() {
  // combate é automático pelas prioridades; só resta Sair da hunt
}

/** Formato normal de gold/preço: 775.234 (pt-BR, sem k/kk). */
function formatNum(n) {
  const num = Math.floor(Number(n) || 0);
  return num.toLocaleString("pt-BR");
}

/**
 * Formato Tibia: 100k · 1.5kk · 22
 * 1k = 1.000 · 1kk = 1.000.000
 */
function formatTibiaNum(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? "-" : "";
  const v = Math.abs(num);
  if (v >= 1_000_000_000) {
    // 1kkk raro
    const x = v / 1_000_000_000;
    return sign + trimTibiaDec(x) + "kkk";
  }
  if (v >= 1_000_000) {
    const x = v / 1_000_000;
    return sign + trimTibiaDec(x) + "kk";
  }
  if (v >= 1_000) {
    const x = v / 1_000;
    return sign + trimTibiaDec(x) + "k";
  }
  return sign + String(Math.floor(v));
}

function trimTibiaDec(x) {
  if (x >= 100) return String(Math.floor(x));
  if (x >= 10) return x.toFixed(1).replace(/\.0$/, "");
  // 1.00–9.99: até 2 casas se precisar
  return x
    .toFixed(2)
    .replace(/\.?0+$/, "")
    .replace(/\.$/, "");
}

// ===== Loop =====
function startLoop() {
  stopLoop();
  state.lastTick = performance.now();
  const loop = (now) => {
    state.timer = requestAnimationFrame(loop);
    if (!state.player) return;

    // stamina + regen HP/Mana a cada ~2s
    if (!loop._lastSta || now - loop._lastSta > 2000) {
      loop._lastSta = now;
      let needHero = false;
      if (state.player.location !== "instance") {
        const r = syncStamina(state.player);
        if (r.changed) needHero = true;
      }
      const vr = syncVitalsRegen(state.player);
      if (vr.changed) needHero = true;
      if (needHero) renderHero();
    }

    if (state.player.location !== "instance") return;

    // atualiza analyzer ~1x/s + CDs (0.1s de precisão)
    if (!loop._lastAn || now - loop._lastAn > 500) {
      loop._lastAn = now;
      renderHuntAnalyzer();
    }
    // CD overlay: atualiza a cada 100ms pra mostrar 0.1s
    if (!loop._lastCd || now - loop._lastCd > 100) {
      loop._lastCd = now;
      refreshHotbarCds();
    }

    // overlay de spawn: atualiza todo frame (countdown suave)
    updateHuntSpawnOverlay();

    // sem stamina: force leave
    if (state.player.stamina <= 0) {
      log("Stamina esgotada! Voltando à cidade.", "dmg");
      exitHunt();
      return;
    }

    // não combate enquanto está saindo (countdown)
    if (state.leavingHunt) return;

    const interval = tickIntervalMs(state.player);
    if (now - state.lastTick >= interval) {
      state.lastTick = now;
      doTick();
    }
  };
  state.timer = requestAnimationFrame(loop);
}

function stopLoop() {
  if (state.timer) cancelAnimationFrame(state.timer);
  state.timer = null;
}

// ===== TREINO (dummy OU exercise weapon) =====

/** Treino idle ativo (pode reabrir UI sem picker). */
function hasActiveTraining(p = state.player) {
  if (!p || p.location === "instance") return false;
  if (p.activity !== "training" || !p.trainSkillKey) return false;
  if (p.trainMode === "exercise") {
    const it = findExerciseItem(p, p.trainExerciseUid);
    if (!it || (Number(it.charges) || 0) <= 0) return false;
  }
  return true;
}

/**
 * Reabre a tela de treino da sessão atual (F5 / minimizar / botão Treinar).
 * Não pede modo/varinha de novo.
 */
function resumeTrainingUi({ silent = false } = {}) {
  const p = state.player;
  if (!p) return false;

  // exercise sem varinha válida → precisa escolher de novo
  if (
    p.activity === "training" &&
    p.trainMode === "exercise" &&
    (!p.trainExerciseUid ||
      !findExerciseItem(p, p.trainExerciseUid) ||
      (Number(findExerciseItem(p, p.trainExerciseUid)?.charges) || 0) <= 0)
  ) {
    if (!silent) {
      toast("Varinha de treino esgotada ou sumiu — escolha outra.");
      openTrainSkillPicker("exercise-item");
    }
    return false;
  }

  if (!hasActiveTraining(p)) return false;

  state.trainSkillKey = p.trainSkillKey;
  state.trainMode = p.trainMode || "dummy";
  ensureTrainSession(p.trainSkillKey, state.trainMode, { forceNew: false });
  touchTrainSessionSkill(p, p.trainSkillKey);
  closeTrainSkillPicker();
  // tira hub de baixo
  el.hubView?.classList.add("hidden");
  openTrainModal();
  requestAnimationFrame(() => {
    setupTrainArena(p, p.trainSkillKey);
    startTrainIdleTicker();
    updateTrainUi();
  });
  if (!silent) {
    if (p.trainMode === "exercise") {
      const it = findExerciseItem(p, p.trainExerciseUid);
      toast(
        `Sessão retomada · ${it?.name || "Exercise"} · ${Math.floor(it?.charges ?? 0)} cargas`
      );
    } else {
      toast(
        `Sessão retomada · Dummy · ${FIGHTING_LABELS[p.trainSkillKey] || p.trainSkillKey}`
      );
    }
  }
  return true;
}

function openTrainSkillPicker(step = "mode") {
  const p = state.player;
  if (!p || !el.trainSkillPicker) return;
  if (p.location === "instance") {
    toast("Saia da hunt para treinar.");
    return;
  }
  // já treinando → reabre sessão (não refaz o fluxo)
  if (step === "mode" && hasActiveTraining(p)) {
    resumeTrainingUi();
    return;
  }
  state.trainPickerStep = step;
  renderTrainPicker();
  el.trainSkillPicker.classList.remove("hidden");
}

function closeTrainSkillPicker() {
  el.trainSkillPicker?.classList.add("hidden");
  state.trainPickerStep = "mode";
}

function renderTrainPicker() {
  const p = state.player;
  if (!p || !el.trainSkillList) return;
  const step = state.trainPickerStep || "mode";
  const titleEl = el.trainSkillPicker?.querySelector(".slot-picker-head span");
  const hintEl = el.trainSkillPicker?.querySelector(".train-skill-hint");

  if (step === "mode") {
    if (titleEl) titleEl.textContent = "Treinar · escolha o modo";
    if (hintEl) {
      hintEl.textContent =
        "Dummy: rate normal, cota offline 12h/dia. Exercise: varinha de treino, bem mais skill, gasta charges (sem cota 12h).";
    }
    const exCount = listUsableExerciseItems(p).length;
    el.trainSkillList.innerHTML = `
      <button type="button" class="slot-pick-item train-skill-item" data-train-mode="dummy">
        <span class="ico">🏋️</span>
        <span>
          <div class="t">Dummy (treino normal)</div>
          <div class="s">${DUMMY_POINTS_PER_MINUTE} pts/min · offline até 12h/dia · free (lento)</div>
          <div class="gain">Cota hoje: ${formatOfflineTrainLeft(p)}</div>
        </span>
      </button>
      <button type="button" class="slot-pick-item train-skill-item" data-train-mode="exercise">
        <span class="ico">✨</span>
        <span>
          <div class="t">Exercise weapon (varinha)</div>
          <div class="s">${EXERCISE_POINTS_PER_MINUTE} pts/min · 500/1h · 1500/2h40 · 5000/7h</div>
          <div class="gain">${exCount ? `${exCount} varinha(s) com carga` : "Compre na loja (filtro Exercise)"}</div>
        </span>
      </button>`;
    el.trainSkillList.querySelectorAll("[data-train-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.trainMode;
        if (mode === "dummy") openTrainSkillPicker("dummy-skill");
        else openTrainSkillPicker("exercise-item");
      });
    });
    return;
  }

  if (step === "dummy-skill") {
    if (titleEl) titleEl.textContent = "Dummy · escolha a skill";
    if (hintEl) {
      hintEl.textContent =
        "Dummy online = rate cheio. Offline = cota 12h/dia. Hunt = −20% vs dummy.";
    }
    const keys = trainSkillsForClass(p.classId);
    const sh = skillProgressInfo(p, "shielding");
    el.trainSkillList.innerHTML =
      `<button type="button" class="slot-pick-item" data-train-back>
        <span class="ico">←</span>
        <span><div class="t">Voltar</div><div class="s">Escolher modo</div></span>
      </button>` +
      keys
        .map((key) => {
          const info = skillProgressInfo(p, key);
          const gain = CLASSES[p.classId]?.skillGain?.[key] ?? 0.5;
          const shGain = CLASSES[p.classId]?.skillGain?.shielding ?? 0.5;
          const icon = FIGHTING_ICONS[key] || "•";
          const withSh = shieldsWithDummy(p.classId);
          const label = withSh
            ? `${FIGHTING_LABELS[key] || key} + Shielding`
            : `${FIGHTING_LABELS[key] || key}`;
          const shLine = withSh
            ? ` · SH ${sh.value.toFixed(2)} (×${shGain.toFixed(2)})`
            : " · sem shield";
          return `
      <button type="button" class="slot-pick-item train-skill-item" data-skill="${key}">
        <span class="ico">${icon}</span>
        <span>
          <div class="t">${label}</div>
          <div class="s">${info.value.toFixed(2)} · ${info.pctToNextInt ?? 0}% até ${Math.floor(info.value) + 1} (${info.fullPts ?? "?"} pts)${shLine}</div>
          <div class="gain">Vocação ×${gain.toFixed(2)}</div>
        </span>
      </button>`;
        })
        .join("");
    el.trainSkillList.querySelector("[data-train-back]")?.addEventListener("click", () =>
      openTrainSkillPicker("mode")
    );
    el.trainSkillList.querySelectorAll("[data-skill]").forEach((btn) => {
      btn.addEventListener("click", () => startDummyTraining(btn.dataset.skill));
    });
    return;
  }

  // exercise-item
  if (titleEl) titleEl.textContent = "Exercise · escolha a varinha";
  if (hintEl) {
    hintEl.textContent =
      "Knight: Sword/Axe/Club · Paladin: Distance + Wand/Rod (ML) · Mage: Wand · Druid: Rod. Gasta charges; offline continua até zerar.";
  }
  const items = listUsableExerciseItems(p);
  el.trainSkillList.innerHTML =
    `<button type="button" class="slot-pick-item" data-train-back>
      <span class="ico">←</span>
      <span><div class="t">Voltar</div><div class="s">Escolher modo</div></span>
    </button>` +
    (items.length
      ? items
          .map((it) => {
            normalizeExerciseItem(it);
            const skill = it.exerciseSkill || "magic";
            const info = skillProgressInfo(p, skill);
            return `
      <button type="button" class="slot-pick-item train-skill-item" data-exercise-uid="${it.uid}">
        <span class="ico">${it.icon || "✨"}</span>
        <span>
          <div class="t">${it.name}</div>
          <div class="s">${it.charges}/${it.maxCharges || it.charges} cargas · ~${exerciseEtaText(it)} · ${FIGHTING_LABELS[skill] || skill}</div>
          <div class="gain">Skill atual ${info.value.toFixed(2)} · ${EXERCISE_POINTS_PER_MINUTE} pts/min</div>
        </span>
      </button>`;
          })
          .join("")
      : `<div class="shop-empty" style="margin:8px">Nenhuma varinha com carga.<br/>Compre na loja → filtro Exercise.</div>`);
  el.trainSkillList.querySelector("[data-train-back]")?.addEventListener("click", () =>
    openTrainSkillPicker("mode")
  );
  el.trainSkillList.querySelectorAll("[data-exercise-uid]").forEach((btn) => {
    btn.addEventListener("click", () => startExerciseTraining(btn.dataset.exerciseUid));
  });
}

function attackStyleForTrainSkill(skillKey, player) {
  if (skillKey === "magic") {
    const cid = player.classId;
    if (cid === "mage") return "magic_fire";
    if (cid === "druid") return "magic_ice";
    if (cid === "paladin") return "magic_holy";
    return "magic_energy";
  }
  if (skillKey === "distance") return "ranged";
  return "melee";
}

function setupTrainArena(p, skillKey) {
  const canvas = el.trainCanvas;
  if (!canvas || !p) return;

  const wrap = canvas.parentElement;
  const dpr = window.devicePixelRatio || 1;
  const rect = wrap?.getBoundingClientRect?.() || canvas.getBoundingClientRect();
  const w = Math.max(480, Math.floor(rect.width || 900));
  const h = Math.max(380, Math.floor(rect.height || 520));

  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (state.trainArena) {
    state.trainArena.stop();
    state.trainArena = null;
  }

  const arena = new BattleArena(canvas);
  arena.w = w;
  arena.h = h;
  if (arena.setBoxMode) arena.setBoxMode(false);
  arena.playerX = Math.floor(w * 0.28);
  arena.enemyX = Math.floor(w * 0.72);
  arena.groundY = h - Math.max(40, Math.floor(h * 0.12));
  arena.centerY = arena.groundY;
  arena.setZone("city");
  arena.setPlayer(p);
  const dummy = {
    name: "Dummy",
    templateId: "trainer",
    hp: 9999,
    hpMax: 9999,
    isElite: false,
    uid: "train_dummy",
    sqm: 4,
  };
  arena.setEnemy(dummy);
  if (arena.setEnemies) arena.setEnemies([dummy]);
  arena.start();
  state.trainArena = arena;

  // animação NÃO roda em interval fixo 1.1s (parecia spam de flecha).
  // O trainDriver dispara 1 hit por carga consumida (exercise) ou a cada 2s (dummy).
  if (state.trainHitTimer) {
    clearInterval(state.trainHitTimer);
    state.trainHitTimer = null;
  }
  state._trainAnimStyle = attackStyleForTrainSkill(skillKey, p);
  state._trainLastChargeFloor = null;
  state._trainLastAnimAt = 0;
}

function playTrainAttackAnim() {
  if (!state.trainArena || state.player?.activity !== "training") return;
  const key = state.trainSkillKey || state.player?.trainSkillKey;
  const style =
    state._trainAnimStyle || attackStyleForTrainSkill(key, state.player);
  state.trainArena.play({
    type: "player_attack",
    style,
    dmg: key === "magic" ? null : 1,
  });
  state._trainLastAnimAt = Date.now();
}

function pauseTrainVisual() {
  if (state.trainHitTimer) {
    clearInterval(state.trainHitTimer);
    state.trainHitTimer = null;
  }
  if (state.trainTickTimer) {
    clearInterval(state.trainTickTimer);
    state.trainTickTimer = null;
  }
  if (state.trainArena) {
    state.trainArena.stop();
    state.trainArena = null;
  }
  state._trainLastChargeFloor = null;
}

/** Máx. sessão visual de treino: 12h */
const TRAIN_SESSION_MAX_MS = 12 * 60 * 60 * 1000;

function beginTrainSession(skillKey, mode) {
  const p = state.player;
  const info = skillProgressInfo(p, skillKey);
  const start = Number(info.value) || 0;
  state.trainSession = {
    startedAt: Date.now(),
    skillKey,
    mode,
    skillStart: start,
    skillBest: start,
  };
  embedSessionsOnPlayer();
}

function touchTrainSessionSkill(p, skillKey) {
  const s = state.trainSession;
  if (!s || !p || !skillKey) return;
  if (s.skillKey !== skillKey) return;
  const now = Number(skillProgressInfo(p, skillKey).value) || 0;
  if (now > s.skillBest) s.skillBest = now;
  // persiste a cada update de skill pra F5 não perder o progresso da sessão
  if (p.activity === "training") {
    p.savedTrainSession = {
      startedAt: s.startedAt,
      skillKey: s.skillKey,
      mode: s.mode,
      skillStart: s.skillStart,
      skillBest: s.skillBest,
    };
    p.trainSessionSkillBest = s.skillBest;
  }
}

function trainSessionElapsedMs() {
  const s = state.trainSession;
  if (!s) return 0;
  // arredonda p/ segundo inteiro — evita “pulo” de 2s na UI
  const raw = Math.max(0, Date.now() - Number(s.startedAt));
  const sec = Math.floor(raw / 1000) * 1000;
  return Math.min(TRAIN_SESSION_MAX_MS, sec);
}

function showTrainView() {
  el.hubView?.classList.add("hidden");
  el.instanceView?.classList.add("hidden");
  el.huntAnalyzer?.classList.add("hidden");
  el.trainView?.classList.remove("hidden");
  el.trainAnalyzer?.classList.remove("hidden");
  // 3 colunas: analyzer | arena | set (direita)
  el.gameBody?.classList.remove("game-body-hunting");
  el.gameBody?.classList.add("game-body-training");
  // set/inventário fica visível na direita
  document.querySelector(".col-right")?.classList.remove("hidden");
  el.locBadge && (el.locBadge.textContent = "🏋️ Treino");
}

function hideTrainView() {
  el.trainView?.classList.add("hidden");
  el.trainAnalyzer?.classList.add("hidden");
  el.gameBody?.classList.remove("game-body-training");
}

function updateTrainUi() {
  const p = state.player;
  const key = state.trainSkillKey || p?.trainSkillKey;
  if (!p || !key) return;
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);
  const mode = p.trainMode || state.trainMode || "dummy";
  const info = skillProgressInfo(p, key);
  const label = FIGHTING_LABELS[key] || key;
  const chargeWrap = $("train-charge-bar-wrap");
  const chargeFill = $("train-charge-fill");
  const sess = state.trainSession;

  touchTrainSessionSkill(p, key);

  // ── header da arena (centro) ──
  if (el.trainSkillName) {
    if (mode === "exercise") {
      const it = findExerciseItem(p, p.trainExerciseUid);
      el.trainSkillName.textContent = it
        ? `${it.icon || "✨"} ${it.name}`
        : "Exercise";
    } else {
      const shTag = shieldsWithDummy(p.classId) ? " + 🛡️" : "";
      el.trainSkillName.textContent = `${FIGHTING_ICONS[key] || ""} ${label}${shTag}`;
    }
  }

  const offLeft = $("train-offline-left");
  const ms = trainSessionElapsedMs();
  if (offLeft) {
    if (mode === "exercise") {
      const it = findExerciseItem(p, p.trainExerciseUid);
      if (it) {
        const cur = Math.max(0, Math.floor(Number(it.charges) || 0));
        const max = Math.max(1, Math.floor(Number(it.maxCharges) || cur || 1));
        offLeft.textContent = `${cur.toLocaleString("pt-BR")}/${max.toLocaleString("pt-BR")} · ~${exerciseEtaText(it)}`;
      } else {
        offLeft.textContent = "Sem cargas";
      }
    } else {
      offLeft.textContent = `Sessão ${formatDuration(ms)} / 12h`;
    }
  }

  // skill value + bar (monotonic % — nunca volta atrás no mesmo inteiro)
  if (el.trainSkillValue) el.trainSkillValue.textContent = info.value.toFixed(2);
  let pctShow = info.pctToNextInt ?? 0;
  if (state._trainUiSkillFloor == null || state._trainUiSkillFloor !== Math.floor(info.value)) {
    state._trainUiSkillFloor = Math.floor(info.value);
    state._trainUiPctFloor = pctShow;
  } else {
    state._trainUiPctFloor = Math.max(state._trainUiPctFloor || 0, pctShow);
    pctShow = state._trainUiPctFloor;
  }
  if (el.trainSkillFill) {
    el.trainSkillFill.style.width = `${pctShow}%`;
  }

  // ── Training Analyzer ──
  if (el.trTime) el.trTime.textContent = formatDuration(ms);
  if (el.trTimeMax) el.trTimeMax.textContent = "12h 00m";
  if (el.trSessionFill) {
    const pct = Math.max(0, Math.min(100, (ms / TRAIN_SESSION_MAX_MS) * 100));
    el.trSessionFill.style.width = `${pct}%`;
  }
  if (el.trMode) {
    el.trMode.textContent = mode === "exercise" ? "✨ Exercise" : "🏋️ Dummy";
  }
  if (el.trSkill) {
    el.trSkill.textContent = `${FIGHTING_ICONS[key] || ""} ${label}`;
  }

  const start = sess?.skillStart ?? info.value;
  const best = Math.max(sess?.skillBest ?? info.value, info.value);
  const gain = best - start;
  if (el.trProgress) {
    el.trProgress.textContent =
      gain >= 0.005 ? `+${gain.toFixed(2)}` : "—";
    el.trProgress.className = gain >= 0.005 ? "ttl good" : "ttl muted";
  }
  if (el.trSkillRange) {
    // skill com % (ex.: 40.48% → 40.90%)
    el.trSkillRange.textContent = `${Number(start).toFixed(2)}% → ${Number(best).toFixed(2)}%`;
  }

  if (mode === "exercise") {
    const it = findExerciseItem(p, p.trainExerciseUid);
    if (el.trExtraLab) el.trExtraLab.textContent = "Cargas";
    if (el.trExtraVal) {
      if (it) {
        const cur = Math.max(0, Math.floor(Number(it.charges) || 0));
        const max = Math.max(1, Math.floor(Number(it.maxCharges) || cur || 1));
        el.trExtraVal.textContent = `${cur.toLocaleString("pt-BR")}/${max.toLocaleString("pt-BR")} · ~${exerciseEtaText(it)}`;
      } else {
        el.trExtraVal.textContent = "esgotada";
      }
    }
    if (chargeWrap && chargeFill) {
      chargeWrap.classList.remove("hidden");
      if (it) {
        const cur = Math.max(0, Number(it.charges) || 0);
        const max = Math.max(1, Number(it.maxCharges) || cur || 1);
        chargeFill.style.width = `${Math.max(0, Math.min(100, (cur / max) * 100))}%`;
      } else chargeFill.style.width = "0%";
    }
  } else {
    if (el.trExtraLab) el.trExtraLab.textContent = "Cota offline";
    if (el.trExtraVal) {
      el.trExtraVal.textContent = `${formatOfflineTrainLeft(p)} / 12h`;
    }
    chargeWrap?.classList.add("hidden");
  }

  if (el.trainStatus) el.trainStatus.textContent = "";
}

function openTrainModal() {
  showTrainView();
  updateTrainUi();
  // resize canvas do treino
  requestAnimationFrame(() => {
    const canvas = el.trainCanvas;
    const wrap = canvas?.parentElement;
    if (!canvas || !wrap) return;
    const w = Math.max(480, wrap.clientWidth || 640);
    const h = Math.max(340, wrap.clientHeight || 400);
    canvas.width = w;
    canvas.height = h;
  });
}

/** Encerra sessão se passou de 12h */
function checkTrainSessionCap() {
  if (!state.trainSession) return false;
  if (Date.now() - state.trainSession.startedAt >= TRAIN_SESSION_MAX_MS) {
    toast("Sessão de treino atingiu 12h — parando.");
    stopTraining();
    return true;
  }
  return false;
}

function startDummyTraining(skillKey) {
  const p = state.player;
  if (!p || !skillKey) return;
  if (p.location === "instance") {
    toast("Saia da hunt para treinar.");
    return;
  }

  const allowed = trainSkillsForClass(p.classId);
  if (!allowed.includes(skillKey)) {
    toast("Essa skill não é treinável nesta vocação.");
    return;
  }

  closeTrainSkillPicker();
  pauseTrainVisual();
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);

  state.trainSkillKey = skillKey;
  state.trainMode = "dummy";
  p.trainSkillKey = skillKey;
  p.trainMode = "dummy";
  p.trainExerciseUid = null;
  setActivity(p, "training");
  markOfflineTrainClock(p);
  persist(true);
  renderHero();

  // sessão nova só se skill/mode mudou; se reabriu o mesmo treino, continua
  ensureTrainSession(skillKey, "dummy", {
    forceNew:
      !state.trainSession ||
      state.trainSession.skillKey !== skillKey ||
      state.trainSession.mode !== "dummy",
  });
  openTrainModal();

  requestAnimationFrame(() => {
    setupTrainArena(p, skillKey);
  });

  // ticker visual — pts vêm do pulseIdleProgress (relógio de parede)
  // enquanto a UI está aberta, dummy usa taxa online sem cota:
  startTrainIdleTicker();

  toast(
    `Dummy online: ${FIGHTING_LABELS[skillKey] || skillKey} · Offline cota ${formatOfflineTrainLeft(p)}`
  );
}

function startExerciseTraining(itemUid) {
  const p = state.player;
  if (!p || !itemUid) return;
  if (p.location === "instance") {
    toast("Saia da hunt para treinar.");
    return;
  }

  const item = findExerciseItem(p, itemUid);
  if (!item) {
    toast("Varinha não encontrada.");
    return;
  }
  normalizeExerciseItem(item);
  if ((item.charges || 0) <= 0) {
    toast("Varinha sem cargas.");
    return;
  }
  const skillKey = item.exerciseSkill;
  if (!skillKey) {
    toast("Varinha inválida.");
    return;
  }

  closeTrainSkillPicker();
  pauseTrainVisual();
  ensureOfflineTrainFields(p);
  ensureExerciseTrainFields(p);

  state.trainSkillKey = skillKey;
  state.trainMode = "exercise";
  p.trainSkillKey = skillKey;
  p.trainMode = "exercise";
  p.trainExerciseUid = item.uid;
  setActivity(p, "training");
  markExerciseTrainClock(p);
  persist(true);
  renderHero();

  // mesma varinha / skill → continua sessão; item novo → sessão nova
  ensureTrainSession(skillKey, "exercise", {
    forceNew:
      !state.trainSession ||
      state.trainSession.skillKey !== skillKey ||
      state.trainSession.mode !== "exercise",
  });
  openTrainModal();

  requestAnimationFrame(() => {
    setupTrainArena(p, skillKey);
  });

  // ticker: wall-clock via pulseIdleProgress (gasta cargas mesmo com UI fechada / F5)
  startTrainIdleTicker();

  toast(
    `Exercise: ${item.name} · ${item.charges} cargas (~${exerciseEtaText(item)}) · ${FIGHTING_LABELS[skillKey]}`
  );
}

/**
 * Único loop de treino com UI aberta (1 Hz).
 * - Exercise: gasta carga (pulse) + 1 anim por carga inteira
 * - Dummy: pts a cada 2s + 1 anim a cada 2s
 * - UI atualiza 1× por segundo (timer estável)
 */
function trainDriverTick() {
  const pl = state.player;
  if (!pl || pl.activity !== "training") return;
  if (checkTrainSessionCap()) return;

  // 1) progresso (exercise wall-clock OU dummy offline se aba oculta)
  const idle = pulseIdleProgress({ quiet: true });

  // 2) dummy online (UI focada): DUMMY_POINTS_PER_TICK / 2s — free lento (~20×)
  if (pl.trainMode !== "exercise" && !document.hidden) {
    state._trainDummyAcc = (state._trainDummyAcc || 0) + 1;
    if (state._trainDummyAcc >= 2) {
      state._trainDummyAcc = 0;
      const key = state.trainSkillKey || pl.trainSkillKey;
      if (key) {
        const tickPts = DUMMY_POINTS_PER_TICK;
        trainSkill(pl, key, tickPts, { source: "dummy" });
        if (key !== "shielding" && shieldsWithDummy(pl.classId)) {
          const shAmt = pl.classId === "warrior" ? tickPts : tickPts * 0.35;
          trainSkill(pl, "shielding", shAmt, { source: "dummy" });
        }
        markOfflineTrainClock(pl);
        touchTrainSessionSkill(pl, key);
      }
      playTrainAttackAnim();
    }
  }

  // 3) exercise: anim = 1 flechada/soco por carga consumida (não spam 1.1s)
  if (pl.trainMode === "exercise") {
    const it = findExerciseItem(pl, pl.trainExerciseUid);
    if (!it || (Number(it.charges) || 0) <= 0) {
      toast("Exercise weapon acabou as cargas!");
      stopTraining();
      return;
    }
    const floor = Math.floor(Number(it.charges) || 0);
    if (state._trainLastChargeFloor == null) {
      state._trainLastChargeFloor = floor;
    } else if (floor < state._trainLastChargeFloor) {
      const lost = Math.min(3, state._trainLastChargeFloor - floor);
      for (let i = 0; i < lost; i++) playTrainAttackAnim();
      state._trainLastChargeFloor = floor;
    }
  }

  // 4) UI 1× / s
  updateTrainUi();
  renderHero();
  // NÃO salva a cada tick — só no SAIR (stopTraining) para evitar requisições em excesso
  // if (idle.changed && Math.random() < 0.12) persist(true);
}

function startTrainIdleTicker() {
  if (state.trainTickTimer) {
    clearInterval(state.trainTickTimer);
    state.trainTickTimer = null;
  }
  state._trainDummyAcc = 0;
  state._trainUiPctFloor = null;
  state._trainUiSkillFloor = null;
  // hit imediato ao abrir (feedback)
  if (state.player?.trainMode === "exercise") {
    const it = findExerciseItem(state.player, state.player.trainExerciseUid);
    state._trainLastChargeFloor = it
      ? Math.floor(Number(it.charges) || 0)
      : null;
  }
  playTrainAttackAnim();
  state.trainTickTimer = setInterval(trainDriverTick, 1000);
}

/** Fecha o visual; mantém treino IDLE (relógio de parede continua). */
function minimizeTraining(showToast = true) {
  // aplica tempo pendente ANTES de fechar o ticker visual
  pulseIdleProgress({ quiet: true });
  pauseTrainVisual();
  closeTrainSkillPicker();
  hideTrainView();
  if (state.player?.location !== "instance") {
    el.hubView?.classList.remove("hidden");
    el.locBadge && (el.locBadge.textContent = "🏙️ Cidade");
  }

  const p = state.player;
  if (p?.activity === "training" && p.trainSkillKey) {
    state.trainSkillKey = p.trainSkillKey;
    state.trainMode = p.trainMode || "dummy";
    // NÃO reseta exerciseTrainAt/trainOfflineAt — pulse global continua gastando
    if (showToast) {
      if (p.trainMode === "exercise") {
        const it = findExerciseItem(p, p.trainExerciseUid);
        toast(
          `Exercise idle · ${it?.name || "varinha"} · ${Math.floor(it?.charges ?? 0)} cargas · ~${it ? exerciseEtaText(it) : "—"}`
        );
      } else {
        toast(
          `Dummy idle · ${FIGHTING_LABELS[p.trainSkillKey] || p.trainSkillKey} · cota ${formatOfflineTrainLeft(p)}`
        );
      }
    }
    persist(true);
  }
}

/** Para de vez (online + offline). */
function stopTraining() {
  const wasTraining =
    state.player?.activity === "training" || state.trainSkillKey || state.player?.trainSkillKey;
  const sess = state.trainSession;
  pauseTrainVisual();
  closeTrainSkillPicker();
  hideTrainView();
  if (state.player?.location !== "instance") {
    el.hubView?.classList.remove("hidden");
    el.locBadge && (el.locBadge.textContent = "🏙️ Cidade");
  }

  if (wasTraining && sess) {
    const gain = (sess.skillBest || 0) - (sess.skillStart || 0);
    const t = formatDuration(Math.min(TRAIN_SESSION_MAX_MS, Date.now() - sess.startedAt));
    if (gain >= 0.01) {
      toast(
        `Sessão ${t}: ${FIGHTING_LABELS[sess.skillKey] || sess.skillKey} ${sess.skillStart.toFixed(2)} → ${sess.skillBest.toFixed(2)} (+${gain.toFixed(2)})`
      );
    }
  }

  if (state.player) {
    if (state.player.activity === "training") {
      setActivity(state.player, "idle");
    }
    state.player.trainSkillKey = null;
    state.player.trainMode = null;
    state.player.trainExerciseUid = null;
    // zera sessão persistida (SAIR / 12h)
    state.player.savedTrainSession = null;
    state.player.trainSessionStartedAt = null;
    state.player.trainSessionSkillStart = null;
    state.player.trainSessionSkillBest = null;
    state.player.trainSessionMode = null;
    state.player.trainSessionSkillKey = null;
    markOfflineTrainClock(state.player);
    markExerciseTrainClock(state.player);
    if (wasTraining) {
      persist(true);
      renderHero();
    }
  }
  state.trainSkillKey = null;
  state.trainMode = null;
  state.trainSession = null;
}

function doTick() {
  if (!state.player || state.player.location !== "instance") return;
  syncStamina(state.player);

  // Segurança: se HP zerou, força morte
  if (state.player.hp != null && state.player.hp <= 0) {
    const deathResult = {
      died: true,
      goldLost: 0,
      xpLost: Math.round((state.player.xp || 0) * 0.05),
      oldLevel: state.player.level || 1,
      lostItem: null,
      blessCount: (state.player.blessings || []).length,
      blessProtection: 0,
    };
    state.player.location = "hub";
    state.player.currentHuntId = null;
    state.player.activity = "idle";
    state.enemy = null;
    state.enemies = [];
    state.huntSession = null;
    cancelLeaveHunt();
    showHub();
    renderAll();
    persist(true);
    showDeathModal(deathResult);
    return;
  }

  // Auto-leave por gold ou CAP
  if (checkHuntAutoLeave()) {
    exitHunt();
    toast("Auto-leave: hunt encerrada automaticamente.");
    return;
  }

  const result = combatTick(state, log, fx);
  if (result.damageEvents?.length) {
    // supplies + party tracking
    for (const ev of result.damageEvents) {
      if (ev.side === "supply" && state.huntSession) {
        state.huntSession.spent += ev.cost || 0;
        // Party loot splitter: track supply per member
        if (state.huntSession.lootSplitter && ev.who != null) {
          const mid = ev.who;
          if (state.huntSession.lootSplitter.members[mid]) {
            state.huntSession.lootSplitter.members[mid].suppliesSpent += ev.cost || 0;
          }
        }
      }
    }
    const dmgEvents = result.damageEvents.filter((e) => e.side === "dealt" || e.side === "taken");
    pushDamageEvents(dmgEvents);
    // Party damage tracking
    if (state.huntSession?.partyDamage) {
      for (const ev of dmgEvents) {
        if (ev.side === "dealt" && ev.who != null && state.huntSession.partyDamage[ev.who]) {
          state.huntSession.partyDamage[ev.who].damage += ev.dmg || 0;
        }
      }
    }
  }
  syncArena();
  renderHero();

  if (result.died) {
    cancelLeaveHunt();
    const deathInfo = {
      goldLost: result.goldLost || 0,
      xpLost: result.xpLost || 0,
      oldLevel: result.oldLevel || state.player.level,
      lostItem: result.lostItem || null,
      blessCount: result.blessCount ?? (state.player.blessings || []).length,
      blessProtection: result.blessProtection || 0,
    };
    state.huntSession = null;
    showHub();
    renderAll();
    persist(true);
    showDeathModal(deathInfo);
    return;
  }

  if (result.killed) {
    if (state.huntSession) {
      state.huntSession.xp += result.xp || 0;
      state.huntSession.rawXp = (state.huntSession.rawXp || 0) + (result.rawXp || result.xp || 0);
      state.huntSession.gold += result.gold || 0;
      state.huntSession.lootValue += result.lootSell || 0;
      state.huntSession.kills += 1;
      // Loot items tracking
      if (result.lootItems?.length) {
        if (!state.huntSession.lootItems) state.huntSession.lootItems = [];
        for (const li of result.lootItems) {
          // stack com mesmo nome
          const existing = state.huntSession.lootItems.find(
            (e) => e.name === li.name
          );
          if (existing) {
            existing.count += li.count || 1;
            existing.sellValue += li.sellValue || 0;
          } else {
            state.huntSession.lootItems.push({ ...li });
          }
        }
        // cap em 60 itens
        if (state.huntSession.lootItems.length > 60) {
          state.huntSession.lootItems = state.huntSession.lootItems.slice(-60);
        }
      }
      // contagem por tipo de monstro
      if (!state.huntSession.monsters) state.huntSession.monsters = {};
      const mid =
        result.monsterId ||
        result.enemy?.templateId ||
        result.enemy?.name ||
        "unknown";
      const prev = state.huntSession.monsters[mid];
      if (prev) {
        prev.count += 1;
      } else {
        state.huntSession.monsters[mid] = {
          id: mid,
          name: result.monsterName || result.enemy?.name || mid,
          icon: result.monsterIcon || result.enemy?.icon || "💀",
          count: 1,
        };
      }
    }
    renderHuntAnalyzer();
    persist(false);
    if (el.huntMeta) el.huntMeta.textContent = formatHuntMeta();
    updateHuntSpawnOverlay();
  } else if (result.waiting) {
    if (el.huntMeta) el.huntMeta.textContent = formatHuntMeta();
    updateHuntSpawnOverlay();
  } else if (result.spawned) {
    if (el.huntMeta) el.huntMeta.textContent = formatHuntMeta();
    updateHuntSpawnOverlay(); // esconde
  } else if (result.leveled) {
    // atualiza opções de skill/pote ao upar
    renderCombatSetup();
    persist(false);
  } else {
    updateHuntSpawnOverlay();
  }
}

// ===== Events =====
function bindGameEvents() {
  el.charName.addEventListener("input", updateCreateButton);
  el.btnCreate.addEventListener("click", createCharacterOnServer);
  el.btnLogout.addEventListener("click", logout);
  el.btnLogoutGame.addEventListener("click", () => {
    if (confirm("Sair da conta?")) logout();
  });

  el.btnGoCreate?.addEventListener("click", () => {
    showScreen("create");
    selectClass(state.selectedClass || "warrior");
  });
  el.btnCreateBack?.addEventListener("click", () => showScreen("chars"));

  el.btnChars?.addEventListener("click", (e) => {
    e.preventDefault();
    goToCharacterSelect();
  });

  el.drawerClose?.addEventListener("click", closeDrawer);
  el.drawerBackdrop?.addEventListener("click", closeDrawer);
  el.btnDrawerSkills?.addEventListener("click", toggleSkillsDrawer);
  el.skillsDrawerClose?.addEventListener("click", closeSkillsDrawer);

  // Hunt detail drawer
  document.getElementById("hunt-drawer-close")?.addEventListener("click", closeHuntDrawer);
  document.getElementById("hunt-drawer-cancel")?.addEventListener("click", closeHuntDrawer);
  document.getElementById("hunt-drawer-enter")?.addEventListener("click", () => {
    const id = _huntDrawerHuntId;
    if (id) {
      closeHuntDrawer();
      startHunt(id);
    }
  });

  // Side menu — Skills & Bless & Friends & Party modals
  el.btnSideSkills?.addEventListener("click", openSkillsModal);
  el.btnSideBless?.addEventListener("click", openBlessModal);
  el.btnSideFriends?.addEventListener("click", openFriendsModal);
  el.btnSideParty?.addEventListener("click", openPartyModal);
  $("portrait-art")?.addEventListener("click", openSkillsModal);
  $("portrait-canvas")?.addEventListener("click", openSkillsModal);
  el.portrait?.addEventListener("click", openSkillsModal);

  // Skills modal close handlers
  el.skillsModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === el.skillsModal) closeSkillsModal();
  });
  document.getElementById("skills-modal-close")?.addEventListener("click", closeSkillsModal);
  document.getElementById("skills-modal-ok")?.addEventListener("click", closeSkillsModal);

  // Bless modal close handlers
  el.blessModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === el.blessModal) closeBlessModal();
  });
  document.getElementById("bless-modal-close")?.addEventListener("click", closeBlessModal);
  document.getElementById("bless-modal-cancel")?.addEventListener("click", closeBlessModal);
  document.getElementById("bless-buy-all")?.addEventListener("click", () => {
    const r = buyAllBlesses(state.player);
    toast(r.msg);
    if (r.ok) {
      persist(true);
      renderBlessModal();
      renderHero();
    }
  });

  // Friends modal handlers
  el.friendsModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === el.friendsModal) closeFriendsModal();
  });
  document.getElementById("friends-modal-close")?.addEventListener("click", closeFriendsModal);
  document.getElementById("friends-modal-done")?.addEventListener("click", closeFriendsModal);
  el.friendAddBtn?.addEventListener("click", handleAddFriend);
  el.friendNameInput?.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter") handleAddFriend();
  });

  // Party modal handlers
  el.partyModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === el.partyModal) closePartyModal();
  });
  document.getElementById("party-modal-close")?.addEventListener("click", closePartyModal);
  document.getElementById("party-modal-done")?.addEventListener("click", closePartyModal);

  // Boss modal handlers
  el.bossModal?.addEventListener("click", (e: MouseEvent) => {
    if (e.target === el.bossModal) closeBossModal();
  });
  document.getElementById("boss-modal-close")?.addEventListener("click", closeBossModal);
  document.getElementById("boss-modal-cancel")?.addEventListener("click", closeBossModal);
  document.getElementById("btn-boss-leave")?.addEventListener("click", () => {
    if (confirm("Fugir do boss? Você perderá a chance de hoje.")) {
      state.bossDoneToday = getTodayKey();
      endBossFight();
    }
  });

  // Boss fight tick loop (500ms)
  setInterval(() => {
    if (state.bossFightActive && state.bossHp > 0 && state.player?.hp > 0) {
      bossDoTick();
    }
  }, 1100);

  // Botão Boss na cidade
  document.getElementById("btn-boss")?.addEventListener("click", openBossModal);
  // drawer de set ainda disponível se alguém chamar openDrawer (lista de chars)
  el.btnOpenSet?.addEventListener("click", () => {
    if (state.characterId) openDrawer(state.characterId);
  });

  document.querySelectorAll(".hub-nav-btn[data-panel]").forEach((btn) => {
    btn.addEventListener("click", () => renderHubPanel(btn.dataset.panel));
  });

  el.btnTrain?.addEventListener("click", () => {
    if (state.player?.location === "instance") {
      toast("Saia da hunt para treinar.");
      return;
    }
    // já treinando (minimizado) → reabre a MESMA sessão/varinha
    if (hasActiveTraining(state.player) && resumeTrainingUi()) return;
    openTrainSkillPicker();
  });
  el.trainSkillClose?.addEventListener("click", closeTrainSkillPicker);
  el.trainSkillPicker?.addEventListener("click", (e) => {
    if (e.target === el.trainSkillPicker) closeTrainSkillPicker();
  });
  // Minimizar = fecha visual, continua offline (12h/dia)
  el.trainDrawerClose?.addEventListener("click", () => minimizeTraining(true));
  // Parar = cancela online e offline
  el.trainStop?.addEventListener("click", stopTraining);
  el.trainChangeSkill?.addEventListener("click", () => {
    pauseTrainVisual();
    hideTrainView();
    if (state.player?.location !== "instance") {
      el.hubView?.classList.remove("hidden");
    }
    // mantém treino offline até escolher outra opção
    const p = state.player;
    if (p?.trainSkillKey) {
      if (p.trainMode === "exercise") markExerciseTrainClock(p);
      else markOfflineTrainClock(p);
    }
    openTrainSkillPicker("mode");
  });

  el.btnLeaveHunt.addEventListener("click", () => {
    requestLeaveHunt();
  });

  document.querySelectorAll(".combat-tab").forEach((btn) => {
    btn.addEventListener("click", () => setCombatLogTab(btn.dataset.clog));
  });

  el.slotPickerClose?.addEventListener("click", closeSlotPicker);

  // Hunt settings modal
  el.btnHuntSettings?.addEventListener("click", openHuntSettings);
  el.huntSettingsModal?.addEventListener("click", (e) => {
    if (e.target === el.huntSettingsModal) closeHuntSettings();
  });
  document.getElementById("hunt-settings-close")?.addEventListener("click", closeHuntSettings);
  document.getElementById("hunt-settings-cancel")?.addEventListener("click", closeHuntSettings);
  document.getElementById("hunt-settings-save")?.addEventListener("click", () => {
    saveHuntSettings();
    closeHuntSettings();
  });



  el.btnSave.addEventListener("click", async () => {
    setLoading(true, "Salvando…");
    try {
      await flushSave(state);
      el.saveStatus.textContent = "Salvo ✓";
      toast("Salvo no servidor");
    } catch (err) {
      toast(err.message);
    } finally {
      setLoading(false);
    }
  });

  window.addEventListener("resize", () => {
    if (state.player?.location === "instance") {
      resizeBattleCanvas();
      syncArena();
    }
  });

  // Save automático a cada 30s — mas NÃO durante treino dummy/exercise (só salva no SAIR)
  setInterval(() => {
    if (state.player && state.characterId) {
      if (state.player.activity === "training") return; // treino salva só no stopTraining
      persist(true);
    }
  }, 30000);

  // stamina + regen HP/Mana (hub / drawer de outros bonecos)
  setInterval(() => {
    if (state.player) {
      let need = false;
      if (state.player.location !== "instance") {
        const r = syncStamina(state.player);
        if (r.changed) need = true;
      }
      const vr = syncVitalsRegen(state.player);
      if (vr.changed) need = true;
      if (need) renderHero();
    }
    if (state.drawerDetail) {
      let need = false;
      const r = syncStamina(state.drawerDetail);
      if (r.changed) need = true;
      const vr = syncVitalsRegen(state.drawerDetail);
      if (vr.changed) need = true;
      if (need) renderDrawer();
    }
  }, 2000);

  // Idle: F5 / fechar — aplica progresso + draft local + save keepalive
  const flushIdleKeepalive = () => {
    if (!state.player || !state.characterId || !api.getToken()) return;
    try {
      // credita tempo real até o momento do F5 (gasta cargas / dummy / hunt)
      pulseIdleProgress({ quiet: true, forceHuntOffline: true });
      embedSessionsOnPlayer();
      writeIdleDraft();
      const body = JSON.stringify({
        player: state.player,
        zoneKills: state.instanceKills || 0,
      });
      const url = `/api/characters/${state.characterId}/save`;
      const token = api.getToken();
      // sendBeacon é o mais confiável no unload
      if (navigator.sendBeacon) {
        const blob = new Blob([body], { type: "application/json" });
        // sendBeacon não manda Authorization → fallback fetch keepalive
        // (mantemos draft local como rede de segurança)
      }
      fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* ignore */
    }
  };

  window.addEventListener("beforeunload", flushIdleKeepalive);
  window.addEventListener("pagehide", flushIdleKeepalive);

  // Minimizar aba / trocar app
  document.addEventListener("visibilitychange", () => {
    if (!state.player || !state.characterId) return;
    if (document.hidden) {
      // aplica o que deu pra aplicar com o tempo já passado e salva
      pulseIdleProgress({ quiet: true });
      writeIdleDraft();
      // NÃO salva no servidor durante treino — só no SAIR (stopTraining)
      if (state.player.activity !== "training") {
        persist(true);
      }
      return;
    }
    // voltou ao foco → credita tempo em background
    const { trainMsg, huntMsg } = applyIdleOfflineProgress();
    if (state.player.location === "instance" && state.player.currentHuntId) {
      if (el.instanceView?.classList.contains("hidden")) {
        resumeHuntIfNeeded();
      } else {
        markHuntOfflineClock(state.player);
      }
      state.lastTick = performance.now();
    }
    // treino: UI pode estar fechada; pulse global já cuida das cargas
    if (
      state.player.activity === "training" &&
      state.player.trainSkillKey &&
      !state.trainTickTimer
    ) {
      updateTrainUi();
    }
    renderAll();
    // NÃO salva no servidor durante treino — só no SAIR (stopTraining)
    if (state.player.activity !== "training") {
      persist(true);
    }
    if (huntMsg) toast(huntMsg);
    if (trainMsg) toast(trainMsg);
  });

  // Idle background (UI de treino FECHADA). Com UI aberta o trainDriverTick manda.
  setInterval(() => {
    if (!state.player || !state.characterId) return;
    if (document.hidden) {
      writeIdleDraft();
      return;
    }
    // evita loop duplo com o ticker visual
    if (state.trainTickTimer && state.player.activity === "training") return;

    const idle = pulseIdleProgress({ quiet: true });
    if (idle.changed) {
      renderHero();
      writeIdleDraft();
      // NÃO salva no servidor durante treino — só no SAIR (stopTraining)
      if (state.player.activity !== "training") {
        if (Math.random() < 0.15) persist(true);
      }
    }
  }, 1000);
}

// ===== Boot =====
async function boot() {
  clearLocalLegacy();
  bindAuth();
  bindGameEvents();
  renderClassCards();
  startPreviewLoop();
  selectClass("warrior");

  try {
    const h = await api.health();
    el.serverStatus.textContent = `Servidor online · v${h.version}`;
    el.serverStatus.classList.add("ok");
  } catch {
    el.serverStatus.textContent = "Servidor offline — npm start";
    el.serverStatus.classList.add("err");
  }

  setLoading(true, "Sessão…");
  try {
    if (await trySession()) {
      // F5: mantém active character e retoma idle automaticamente
      await openCharacterList({ clearActive: false });
      let resumeId = api.getActiveCharacterId();
      if (!resumeId) {
        try {
          const raw = localStorage.getItem(IDLE_DRAFT_KEY);
          if (raw) resumeId = Number(JSON.parse(raw).characterId) || null;
        } catch {
          /* ignore */
        }
      }
      if (
        resumeId &&
        state.characters.some((c) => Number(c.id) === Number(resumeId))
      ) {
        await playCharacter(resumeId);
      }
    } else showScreen("auth");
  } finally {
    setLoading(false);
  }
}

boot();
