/**
 * Elementos de combate (inspirado Tibia).
 * 100% = neutro · <100% = resistente · >100% = fraco · 0% = imune
 */

export type DamageElement =
  | "physical"
  | "poison"
  | "fire"
  | "death"
  | "energy"
  | "holy"
  | "ice"
  | "heal";

export type ElementProfile = Partial<Record<DamageElement, number>>;

export const ELEMENT_ORDER: DamageElement[] = [
  "physical",
  "poison",
  "fire",
  "death",
  "energy",
  "holy",
  "ice",
];

export const ELEMENT_META: Record<
  DamageElement,
  { label: string; short: string; icon: string; color: string }
> = {
  physical: { label: "Físico", short: "Fís", icon: "⚔️", color: "#c4c8d0" },
  poison: { label: "Veneno", short: "Ven", icon: "☠️", color: "#6dbf4c" },
  fire: { label: "Fogo", short: "Fogo", icon: "🔥", color: "#ff6b35" },
  death: { label: "Morte", short: "Mor", icon: "💀", color: "#9b6bff" },
  energy: { label: "Energia", short: "Ene", icon: "⚡", color: "#5b8cff" },
  holy: { label: "Sagrado", short: "Sag", icon: "✨", color: "#ffe08a" },
  ice: { label: "Gelo", short: "Gelo", icon: "❄️", color: "#7ad7ff" },
  heal: { label: "Cura", short: "Cura", icon: "💚", color: "#3dd68c" },
};

/** Multiplicador 0–n a partir do % (100 → 1.0). */
export function elementMultiplier(
  profile: ElementProfile | null | undefined,
  element: string
): number {
  if (!profile) return 1;
  const key = String(element || "physical").toLowerCase() as DamageElement;
  const pct = profile[key];
  if (pct == null) return 1;
  return Math.max(0, Number(pct) / 100);
}

/** Classe visual da barra: weak / neutral / resist / immune */
export function elementBarClass(pct: number): string {
  if (pct <= 0) return "immune";
  if (pct < 90) return "resist";
  if (pct > 105) return "weak";
  return "neutral";
}

/** Texto curto: "Fraco" / "Resistente" / "Imune" / "Normal" */
export function elementTag(pct: number): string {
  if (pct <= 0) return "Imune";
  if (pct < 90) return "Resistente";
  if (pct > 105) return "Fraco";
  return "Normal";
}

/** Ícone do elemento p/ UI (ex.: 🔥, ❄️) */
export function elementIcon(element: string): string {
  const key = (element || "physical").toLowerCase() as DamageElement;
  return ELEMENT_META[key]?.icon || "⚔️";
}

/** Nome curto do elemento p/ UI (ex.: Fogo, Gelo) */
export function elementLabel(element: string): string {
  const key = (element || "physical").toLowerCase() as DamageElement;
  return ELEMENT_META[key]?.short || key;
}

/** Cor do elemento p/ UI (ex.: #ff6b35) */
export function elementColor(element: string): string {
  const key = (element || "physical").toLowerCase() as DamageElement;
  return ELEMENT_META[key]?.color || "#c4c8d0";
}
