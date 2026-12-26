// node prototipo/tools/balance-sim.js  -> compara todos os grupos de 1 a 3 herois em varias fases do jogo
import '../balance.js';
const B = globalThis.Balance;
const C = Object.keys(B.CLASS), PT = { warrior: 'Guerreiro', paladin: 'Arqueiro', mage: 'Mago', druid: 'Druida' };
const teams = []; for (let m = 1; m < 16; m++) { const t = C.filter((_, i) => m >> i & 1); if (t.length <= 3) teams.push(t); }
const PHASES = [['inicio', 10, 15, 1, 1], ['meio', 50, 60, 2, 2], ['forte', 120, 90, 4.5, 4.5], ['final', 300, 120, 11, 11]];
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
let bad = 0;
for (const [name, lv, skill, weapon, armor] of PHASES) {
  const rows = teams.map((t) => ({ t, ...B.best(t.map((cls) => ({ cls, lv, skill, weapon, armor }))) }));
  const of = (n, k) => rows.filter((r) => r.t.length === n).map((r) => r[k]);
  const X = avg(of(3, 'xp')), G = avg(of(3, 'gold'));
  console.log(`\n== ${name} (nivel ${lv}, itens x${weapon})`);
  for (const n of [1, 2, 3]) console.log(`  ${n}: andar ${Math.min(...of(n, 'max'))}-${Math.max(...of(n, 'max'))} | XP por heroi ${(avg(of(n, 'xp')) / X * 100).toFixed(0)}% | ouro ${(avg(of(n, 'gold')) / G * 100).toFixed(0)}%`);
  if (process.argv[2]) for (const r of rows) console.log('     ', r.t.map((c) => PT[c]).join('+').padEnd(28), 'andar', String(r.max).padStart(3), ' XP', (r.xp / X * 100).toFixed(0) + '%', ' ouro', (r.gold / G * 100).toFixed(0) + '%');
  const chk = (ok, msg) => { if (!ok) { bad++; console.log('   FALHOU:', msg); } };
  const s = of(1, 'xp').map((x) => x / X), d = avg(of(2, 'xp')) / X, a = avg(s);
  chk(a >= .68 && a <= .82, `solo medio ${a.toFixed(2)} fora de 0,68-0,82`);
  chk(Math.min(...s) >= .6, `pior solo ${Math.min(...s).toFixed(2)} < 0,60`);
  chk(d > a && d < 1, 'dupla deve ficar entre solo e trio');
  chk(Math.max(...of(1, 'max')) < Math.min(...of(3, 'max')), 'todo trio deve ir mais alto que todo solo');
  chk(Math.max(...of(3, 'xp')) / Math.min(...of(3, 'xp')) < 1.3, 'nenhum trio pode dominar');
}
console.log(bad ? `\n${bad} regra(s) falharam` : '\nTodas as regras passaram'); process.exitCode = bad ? 1 : 0;
