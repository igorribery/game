// Números e tempos curtos, em português.
const UNITS: [number, string][] = [[1e12, "tri"], [1e9, "bi"], [1e6, "mi"], [1e3, "mil"]];
const ROUNDING = 1e-9;

/** Arredonda para baixo, para nunca mostrar mais do que o jogador tem. */
export function short(n: number): string {
  const unit = UNITS.find(([size]) => n >= size);
  if (!unit) return String(Math.floor(n + ROUNDING));
  const value = n / unit[0];
  const scale = value < 100 ? 10 : 1;
  return `${(Math.floor(value * scale + ROUNDING) / scale).toLocaleString("pt-BR")} ${unit[1]}`;
}

export function duration(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
}
