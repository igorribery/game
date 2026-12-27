// Movimento em passo fixo, mostrado sem trancos: cada quadro fica entre o passo anterior e o atual.
import { clamp01, lerp } from "./easing.js";

export interface Body { x: number; y: number; walked: number; kick: number; was: Pose; real: Pose }
interface Pose { x: number; y: number; walked: number; kick: number }

const poseOf = (x: number, y: number): Pose => ({ x, y, walked: 0, kick: 0 });
export const newBody = (x: number, y: number): Body => ({ ...poseOf(x, y), was: poseOf(x, y), real: poseOf(x, y) });

function copy(from: Pose, to: Pose): void {
  to.x = from.x;
  to.y = from.y;
  to.walked = from.walked;
  to.kick = from.kick;
}

/** Guarda a posição antes de um passo. */
export const remember = (body: Body): void => copy(body, body.was);

/** Surgiu ou mudou de lugar de uma vez: não há caminho a mostrar. */
export const place = (body: Body, x: number, y: number): void => {
  body.x = x;
  body.y = y;
  copy(body, body.was);
};

/** Põe o corpo onde ele aparece neste quadro. `settle` o devolve à posição do passo. */
export function blend(body: Body, part: number): void {
  copy(body, body.real);
  body.x = lerp(body.was.x, body.x, part);
  body.y = lerp(body.was.y, body.y, part);
  body.walked = lerp(body.was.walked, body.walked, part);
  body.kick = lerp(body.was.kick, body.kick, part);
}
export const settle = (body: Body): void => copy(body.real, body);

/** Barra de vida: o valor chega depressa e o rastro claro espera um pouco antes de descer. */
export interface Gauge { shown: number; trail: number; wait: number }
const TRAIL_WAIT = 0.28;
export const newGauge = (part = 1): Gauge => ({ shown: part, trail: part, wait: 0 });

export function moveGauge(gauge: Gauge, part: number, dt: number): void {
  if (part < gauge.shown - 0.002) gauge.wait = Math.max(gauge.wait, gauge.trail - gauge.shown < 0.01 ? TRAIL_WAIT : 0);
  gauge.shown += (part - gauge.shown) * (1 - Math.exp(-dt * 26));
  if (gauge.wait > 0) gauge.wait -= dt;
  else gauge.trail += (gauge.shown - gauge.trail) * (1 - Math.exp(-dt * 7));
  gauge.trail = Math.max(gauge.trail, gauge.shown);
}

export type Stretch = readonly [x: number, y: number];
const STILL: Stretch = [1, 1];
const SETTLE = 0.34;

/** Encolhe ao preparar, estica no acerto e balança até parar. `power` é a força, 1 para o golpe corpo a corpo. */
export function stretchOfBlow(since: number, reach: number, power: number): Stretch {
  if (since < reach) {
    const crouch = Math.sin(Math.PI * clamp01(since / reach)) * power;
    return [1 + 0.05 * crouch, 1 - 0.06 * crouch];
  }
  return wobble(since - reach, 0.09 * power);
}

/** Mola que começa larga e baixa, como quem acabou de bater ou pousar. */
export function wobble(since: number, strength: number): Stretch {
  if (since < 0 || since > SETTLE) return STILL;
  const swing = strength * Math.exp(-since * 9) * Math.cos(since * 26) * (1 - (since / SETTLE) ** 2);
  return [1 + swing, 1 - swing];
}
