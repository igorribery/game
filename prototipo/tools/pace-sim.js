// node prototipo/tools/pace-sim.js -> simula 1 ano de jogo em tempo real (sem bosses, profissoes, refino nem ascensao)
import '../balance.js';
const B = globalThis.Balance;
export const PACE = {
  SHIFT: 7,         // o andar 1 do jogo real equivale ao andar 8 da previa (vida e ataque dos monstros)
  XP: 0.055,        // multiplicador sobre a XP da previa
  DROP: 0.006,      // chance de equipamento por monstro, perto do recorde
  SKILL_MIN: 24,    // pontos de skill por minuto cacando (80% dos 30 do treino)
  START: (lv) => Math.max(1, 5 - (lv - 1) * 4 / 9), // XP x5 no nivel 1, caindo ate x1 no nivel 10
  UNLOCK: [1, 8, 20], // nivel que libera o 1o, 2o e 3o heroi; o novo entra nesse nivel
};
const COST = [1, 3, 9.3, 30.6, 112, 474, 2349], MULT = [1, 1.4, 2, 3, 4.5, 7, 11], DROP = [70, 22, 6.5, 1.3, 0.18, 0.02];
const EQ = DROP.reduce((s, p, i) => s + p / 100 * COST[i], 0);     // comuns equivalentes por item caido
const need = (L) => 50 * L * L - 150 * L + 200;                     // XP por nivel, formula do Tibia ja usada no jogo
const fmt = (d) => d == null ? '-' : d < 1 ? (d * 24).toFixed(1) + ' h' : d.toFixed(0) + ' dias';
function run(name, hours, classes, solo) {
  let lv = 1, xp = 0, pts = 0, drops = 0, day = 0, mi = 0; const first = {}, rows = {}, marks = [1 / 24, 0.25, 1, 3, 7, 14, 30, 60, 90, 180, 365];
  while (mi < marks.length) {
    const early = day < 0.25, dt = day < 0.25 ? 1 / 720 : day < 1 ? 1 / 96 : day < 14 ? 1 / 8 : 1, sec = dt * 3600 * (early ? 24 : hours);
    const n = solo ? 1 : PACE.UNLOCK.filter((l) => lv >= l).length, eq = drops * EQ / 6;
    const tier = (k) => COST.reduce((t, c, i) => eq >= c * k ? i : t, 0);
    const skill = 10 + Math.log(1 + pts / 500) / Math.log(1.1);
    const team = classes.slice(0, n).map((cls) => ({ cls, lv, skill, weapon: MULT[tier(1)], armor: MULT[tier(n)] }));
    const top = B.maxFloor(team), f = Math.max(PACE.SHIFT + 1, top - 1), w = B.wave(team, f);
    if (!w.win) { console.log(name, 'NAO VENCE o andar 1 no nivel', lv); return; }
    const mobs = 3 / w.time * sec; xp += w.xpEach * PACE.XP * PACE.START(lv) * sec; pts += sec / 60 * PACE.SKILL_MIN; drops += mobs * PACE.DROP;
    while (xp >= need(lv)) { xp -= need(lv); lv++; }
    day += dt;
    for (const L of [2, 5, 8, 20, 50, 100, 200]) if (lv >= L) first['nivel ' + L] ??= day;
    [[3, 'lendario'], [4, 'mitico'], [5, 'divino'], [6, 'celestial']].forEach(([k, s]) => { if (eq >= COST[k]) first['1o ' + s] ??= day; });
    if (eq >= COST[6] * 3) first['trio todo celestial'] ??= day;
    if (day >= marks[mi] - 1e-9) { rows[fmt(marks[mi++])] = { herois: n, nivel: lv, skill: Math.round(skill), andar: f - PACE.SHIFT, 'itens/dia': Math.round(3 / w.time * 3600 * hours * PACE.DROP) }; }
  }
  console.log(`\n${name}:`, Object.entries(first).map(([k, v]) => `${k} em ${fmt(v)}`).join(' | ')); console.table(rows);
}
run('Trio, 14 h de caca por dia', 14, ['warrior', 'mage', 'paladin']);
run('So o Mago, 14 h por dia', 14, ['mage'], true);
run('So o Druida, 14 h por dia', 14, ['druid'], true);
