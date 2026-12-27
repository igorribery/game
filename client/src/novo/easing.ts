// Curvas de animação. Recebem o andamento de 0 a 1; nada na luta anda em linha reta no tempo.

export const clamp01 = (p: number): number => (p < 0 ? 0 : p > 1 ? 1 : p);
export const lerp = (a: number, b: number, p: number): number => a + (b - a) * p;
export const easeInQuad = (p: number): number => p * p;
export const easeOutCubic = (p: number): number => 1 - (1 - p) ** 3;
export const easeInOutSine = (p: number): number => 0.5 - Math.cos(Math.PI * p) / 2;
/** Passa um pouco do ponto e volta. */
export const easeOutBack = (p: number): number => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
/** Mola: passa do ponto e balança até parar. */
export const easeOutElastic = (p: number): number => (p <= 0 ? 0 : p >= 1 ? 1 : 2 ** (-10 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);
