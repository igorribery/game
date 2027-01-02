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

/** Número inteiro completo até 10 milhões; daí em diante, curto. */
export const whole = (n: number): string => (n < 1e7 ? Math.floor(n + ROUNDING).toLocaleString("pt-BR") : short(n));
/** O número inteiro, sem encurtar: para o que o jogador está prestes a pagar ou receber. */
export const full = (n: number): string => n.toLocaleString("pt-BR");
/** Parte de 1 em porcentagem, com uma casa. Ex.: 7,1%. */
export const percent = (part: number): string => `${decimal(part * 100)}%`;
export const decimal = (n: number): string => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
/** A fatia de cada um em porcentagem inteira. Juntas dão sempre 100: o que o arredondamento deixa vai para as maiores sobras. */
export function shares(amounts: readonly number[]): number[] {
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  if (total <= 0) return amounts.map(() => 0);
  const exact = amounts.map((amount) => (amount * 100) / total);
  const parts = exact.map(Math.floor);
  const missing = 100 - parts.reduce((sum, part) => sum + part, 0);
  const byRest = exact.map((_, i) => i).sort((a, b) => exact[b] - parts[b] - (exact[a] - parts[a]));
  for (const i of byRest.slice(0, missing)) parts[i]++;
  return parts;
}
/** Chance de queda, de 0 a 1, com dois algarismos. Ex.: 26% e 0,029%. */
export const odds = (part: number): string => `${(part * 100).toLocaleString("pt-BR", { maximumSignificantDigits: 2 })}%`;

/** O quadro do canto da luta. `perMinute`: nulo contra um boss, que é um alvo só. `weakened`: ar pesado sem a dose, o time causa menos dano. */
export const fightStats = (perSecond: number, perMinute: number | null, weakened: boolean): string[] =>
  [`Dano/min ${short(perSecond * 60)}`, ...(perMinute === null ? [] : [`${Math.round(perMinute)} abates/min`]), ...(weakened ? ["−20% sem elixir"] : [])];
