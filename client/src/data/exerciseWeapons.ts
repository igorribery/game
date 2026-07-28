/**
 * Exercise weapons (varinhas de treino) — estilo Tibia.
 *
 * Vocações:
 *  - Knight (warrior): Sword / Axe / Club
 *  - Paladin: Distance + Wand/Rod (ML)
 *  - Mage: Wand (ML)
 *  - Druid: Rod (ML)
 *
 * Tiers (cargas → duração total):
 *  - 500  → 1h00
 *  - 1500 → 2h40
 *  - 5000 → 7h00
 *
 * Dão bem mais skill pts/min que o dummy offline.
 */

export type ExerciseKind =
  | "sword"
  | "axe"
  | "club"
  | "distance"
  | "wand"
  | "rod";

export type ExerciseTierId = "500" | "1500" | "5000";

export type ExerciseKindDef = {
  kind: ExerciseKind;
  /** skill treinada */
  skill: "sword" | "axe" | "club" | "distance" | "magic";
  name: string;
  icon: string;
  classes: string[];
  desc: string;
};

export type ExerciseTierDef = {
  id: ExerciseTierId;
  charges: number;
  /** duração total em minutos se usar até zerar */
  durationMin: number;
  /** prefixo do nome (Exercise / Lasting / Durable) */
  namePrefix: string;
  price: number;
  sell: number;
};

export const EXERCISE_KINDS: Record<ExerciseKind, ExerciseKindDef> = {
  sword: {
    kind: "sword",
    skill: "sword",
    name: "Sword",
    icon: "🗡️",
    classes: ["warrior"],
    desc: "Treina Sword Fighting",
  },
  axe: {
    kind: "axe",
    skill: "axe",
    name: "Axe",
    icon: "🪓",
    classes: ["warrior"],
    desc: "Treina Axe Fighting",
  },
  club: {
    kind: "club",
    skill: "club",
    name: "Club",
    icon: "🔨",
    classes: ["warrior"],
    desc: "Treina Club Fighting",
  },
  distance: {
    kind: "distance",
    skill: "distance",
    name: "Distance",
    icon: "🏹",
    classes: ["paladin"],
    desc: "Treina Distance Fighting",
  },
  wand: {
    kind: "wand",
    skill: "magic",
    name: "Wand",
    icon: "🪄",
    classes: ["mage", "paladin"],
    desc: "Treina Magic Level (sorcerer / paladin)",
  },
  rod: {
    kind: "rod",
    skill: "magic",
    name: "Rod",
    icon: "🌿",
    classes: ["druid", "paladin"],
    desc: "Treina Magic Level (druid / paladin)",
  },
};

/** 500 = 1h · 1500 = 2h40 · 5000 = 7h */
export const EXERCISE_TIERS: ExerciseTierDef[] = [
  {
    id: "500",
    charges: 500,
    durationMin: 60,
    namePrefix: "Exercise",
    price: 500,
    sell: 50,
  },
  {
    id: "1500",
    charges: 1500,
    durationMin: 160, // 2h40
    namePrefix: "Lasting Exercise",
    price: 1800,
    sell: 150,
  },
  {
    id: "5000",
    charges: 5000,
    durationMin: 420, // 7h
    namePrefix: "Durable Exercise",
    price: 6000,
    sell: 400,
  },
];

/**
 * Dummy free: 10 pts/min.
 * Exercise: 290 pts/min (pago / varinha).
 * Paladin Distance ainda recebe +15% no trainSkill (vocation mult).
 */
export const EXERCISE_POINTS_PER_MINUTE = 220;

export function exerciseCatalogId(kind: ExerciseKind, tierId: ExerciseTierId) {
  return `exercise_${kind}_${tierId}`;
}

export function formatDurationMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h <= 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, "0")}`;
}

/** Segundos por carga (duração total / charges). */
export function secondsPerCharge(durationMin: number, charges: number): number {
  const c = Math.max(1, charges);
  return (Math.max(1, durationMin) * 60) / c;
}

/** Vocação pode usar este tipo de exercise? */
export function classCanUseExercise(classId: string, kind: ExerciseKind): boolean {
  return EXERCISE_KINDS[kind]?.classes.includes(classId) ?? false;
}

/** Lista kinds permitidos pra vocação. */
export function exerciseKindsForClass(classId: string): ExerciseKindDef[] {
  return Object.values(EXERCISE_KINDS).filter((k) => k.classes.includes(classId));
}

export type ExerciseItemLike = {
  uid?: string;
  catalogId?: string;
  name?: string;
  icon?: string;
  exercise?: boolean;
  exerciseKind?: ExerciseKind;
  exerciseSkill?: string;
  charges?: number;
  maxCharges?: number;
  durationMin?: number;
  slot?: string;
  weaponType?: string;
};

export function isExerciseItem(item: any): boolean {
  if (!item) return false;
  if (item.exercise) return true;
  if (item.catalogId && String(item.catalogId).startsWith("exercise_")) return true;
  return false;
}

/** Duração oficial pelo tier de cargas (500→1h · 1500→2h40 · 5000→7h). */
export function durationMinForCharges(maxCharges: number): number {
  const c = Math.max(1, Math.floor(Number(maxCharges) || 500));
  if (c >= 4000) return 420; // 7h
  if (c >= 1200) return 160; // 2h40
  return 60; // 1h
}

/** Normaliza campos de exercise num item (saves antigos / shop). */
export function normalizeExerciseItem(item: any): any {
  if (!item || !isExerciseItem(item)) return item;
  item.exercise = true;
  // tenta extrair kind/tier do catalogId: exercise_sword_500
  const id = String(item.catalogId || "");
  const m = id.match(/^exercise_([a-z]+)_(\d+)$/);
  if (m) {
    const kind = m[1] as ExerciseKind;
    const tier = EXERCISE_TIERS.find((t) => t.id === m[2]);
    if (EXERCISE_KINDS[kind]) {
      item.exerciseKind = kind;
      item.exerciseSkill = EXERCISE_KINDS[kind].skill;
      if (tier) {
        // tier manda no maxCharges e na duração (corrige saves com duration errada)
        item.maxCharges = tier.charges;
        item.durationMin = tier.durationMin;
        if (item.charges == null) item.charges = tier.charges;
        // charges nunca passam do máximo do tier
        item.charges = Math.min(Number(item.charges) || 0, tier.charges);
      }
    }
  }
  // legado: exercise_sword sem tier
  if (!item.exerciseKind && id.startsWith("exercise_")) {
    const kind = id.replace("exercise_", "").replace(/_\d+$/, "") as ExerciseKind;
    if (EXERCISE_KINDS[kind]) {
      item.exerciseKind = kind;
      item.exerciseSkill = EXERCISE_KINDS[kind].skill;
    }
  }
  if (item.charges == null) item.charges = item.maxCharges ?? 500;
  if (item.maxCharges == null) item.maxCharges = item.charges;
  // SEMPRE alinha duração ao tier de maxCharges (evita 5000 cargas “queimando” em 1–2h40)
  item.durationMin = durationMinForCharges(item.maxCharges);
  return item;
}

/** Gera defs de catálogo (shopOnly) pra todas combinações kind × tier. */
export function buildExerciseCatalogEntries(): any[] {
  const out: any[] = [];
  for (const kind of Object.values(EXERCISE_KINDS)) {
    for (const tier of EXERCISE_TIERS) {
      const id = exerciseCatalogId(kind.kind, tier.id);
      const weaponType =
        kind.kind === "wand"
          ? "wand"
          : kind.kind === "rod"
            ? "rod"
            : kind.kind === "distance"
              ? "distance"
              : kind.kind;
      out.push({
        id,
        name: `${tier.namePrefix} ${kind.name}`,
        icon: kind.icon,
        slot: "weapon",
        weaponType,
        level: 0,
        rarity: tier.id === "500" ? "common" : tier.id === "1500" ? "uncommon" : "rare",
        stats: { atk: 1 }, // quase sem dano de combate
        price: tier.price,
        sell: tier.sell,
        weight: 10,
        prefs: kind.classes,
        desc: `${kind.desc} · ${tier.charges} cargas · ${formatDurationMin(tier.durationMin)} · treino rápido`,
        shopOnly: true,
        exercise: true,
        exerciseKind: kind.kind,
        exerciseSkill: kind.skill,
        charges: tier.charges,
        maxCharges: tier.charges,
        durationMin: tier.durationMin,
        stack: undefined,
      });
    }
  }
  return out;
}
