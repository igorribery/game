// Luz da vila conforme a hora do relógio do jogador. É só visual.
type Rgb = readonly [red: number, green: number, blue: number];

export interface Daylight {
  /** Cor que multiplica o desenho; branco deixa as cores originais. */
  tint: Rgb;
  /** 0 de dia, 1 à noite: força dos postes, das janelas e dos vaga-lumes. */
  night: number;
}

const NIGHT: Rgb = [92, 106, 178];
const DAY: Rgb = [255, 255, 255];
/** Marcos do dia: hora, cor e quanto já é noite. Entre dois marcos a luz muda aos poucos. */
const MOMENTS: readonly (readonly [hour: number, tint: Rgb, night: number])[] = [
  [0, NIGHT, 1], [5, NIGHT, 1], [6, [255, 206, 186], 0.4], [7, DAY, 0],
  [17, DAY, 0], [18.5, [255, 190, 140], 0.5], [20, NIGHT, 1], [24, NIGHT, 1],
];

/** `hour` vai de 0 a 24, com fração. */
export function daylight(hour: number): Daylight {
  const next = Math.max(1, MOMENTS.findIndex(([start]) => start > hour));
  const [start, from, nightFrom] = MOMENTS[next - 1];
  const [end, to, nightTo] = MOMENTS[next];
  const part = (hour - start) / (end - start);
  const mix = (a: number, b: number): number => a + (b - a) * part;
  return { tint: [0, 1, 2].map((i) => Math.round(mix(from[i], to[i]))) as unknown as Rgb, night: mix(nightFrom, nightTo) };
}

export function currentHour(date = new Date()): number {
  return date.getHours() + date.getMinutes() / 60;
}
