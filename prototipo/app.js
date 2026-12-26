// Prévia descartável do novo Ashoria. Não faz parte do jogo: serve para reagir ao visual e às regras.
{
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString('pt-BR');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- dados ----------
// drop: % entre os equipamentos que caem · fuse: chance de subir PARA o próximo degrau
const TIERS = [
  { n: 'Comum',     c: '#a9a196', mult: 1,   sell: 10,     drop: 70,   fuse: 100 },
  { n: 'Incomum',   c: '#57c878', mult: 1.4, sell: 35,     drop: 22,   fuse: 90 },
  { n: 'Raro',      c: '#6ea6ff', mult: 2,   sell: 130,    drop: 6.5,  fuse: 75 },
  { n: 'Lendário',  c: '#ffb02e', mult: 3,   sell: 550,    drop: 1.3,  fuse: 55 },
  { n: 'Mítico',    c: '#ff6b7d', mult: 4.5, sell: 2800,   drop: 0.18, fuse: 35 },
  { n: 'Divino',    c: '#fff0c0', mult: 7,   sell: 22000,  drop: 0.02, fuse: 20 },
  { n: 'Celestial', c: '#8fe9ff', mult: 11,  sell: 180000, drop: 0,    fuse: 0 },
];
const ITEMS = ['Espada', 'Arco', 'Cajado', 'Escudo', 'Elmo', 'Armadura'];
const MATS = ['Minério', 'Erva', 'Couro', 'Essência', 'Poção', 'Ouro'];
const W = { rat: 216, bug: 170, troll: 137, orc: 113, minotaur: 131, rotworm: 235, dragon: 172, warrior: 127, mage: 97, druid: 112, paladin: 99 };
const MONS = { rat: 'Rato', bug: 'Besouro', rotworm: 'Verme', troll: 'Troll', orc: 'Orc', minotaur: 'Minotauro', dragon: 'Dragão' };
const ZONES = [['rat', 'Porão'], ['bug', 'Toca'], ['rotworm', 'Raízes'], ['troll', 'Caverna'], ['orc', 'Acampamento'], ['minotaur', 'Labirinto'], ['dragon', 'Covil']];
const VARS = [['', 'normal'], ['-gelo', 'de gelo'], ['-sombra', 'da sombra'], ['-dourado', 'dourado']];
const BOSSES = [
  { m: 'minotaur-sombra', n: 'Guardião do Labirinto', f: 42, z: 5, min: 2, d: 'Drop garantido: raro ou melhor.' },
  { m: 'dragon-gelo', n: 'Dragão Glacial', f: 53, z: 6, min: 3, d: 'Drop garantido: lendário ou melhor.' },
  { m: 'dragon-dourado', n: 'Dragão Áureo', f: 60, z: 6, min: 4, d: 'Drop garantido: mítico ou melhor.' },
];
const JOBS = [
  { n: 'Mineração', gives: 0, cost: null, d: 'Traz minério para a ferraria' },
  { n: 'Herbalismo', gives: 1, cost: null, d: 'Traz ervas para a alquimia' },
  { n: 'Alquimia', gives: 4, cost: [1, 3], d: '3 ervas viram 1 poção' },
  { n: 'Ferraria', gives: 'eq', cost: [0, 4], d: '4 minérios viram 1 equipamento' },
];
const TABS = ['Heróis', 'Mochila', 'Forja', 'Profissões', 'Bosses', 'Ascensão'];

const S = {
  team: [0, 1, 2], gold: 18450, mats: [64, 38, 51, 120, 9], floor: 63, farm: 0, zone: 4, asc: 0, kills: 0, tab: 2, sel: [0, 2], forge: [0, 0], pity: [0, 0, 0, 0, 0, 0],
  bag: [[9, 6, 4, 3, 3, 3, 0], [8, 5, 2, 1, 0, 0, 0], [7, 3, 3, 0, 1, 0, 0], [6, 4, 1, 1, 0, 0, 0], [9, 5, 2, 0, 0, 0, 0], [5, 4, 3, 1, 0, 0, 0]],
  heroes: [
    { id: 'warrior', av: 'knight', n: 'Guerreiro', lv: 47, xp: 0.4, sk: [['Espada', 62], ['Escudo', 58], ['Vigor', 41]], eq: { 0: 3, 3: 2, 4: 2, 5: 2 } },
    { id: 'paladin', av: 'paladin', n: 'Arqueiro', lv: 46, xp: 0.7, sk: [['Distância', 64], ['Esquiva', 39], ['Foco', 33]], eq: { 1: 2, 4: 1, 5: 2 } },
    { id: 'mage', av: 'mago', n: 'Mago', lv: 47, xp: 0.1, sk: [['Magia', 55], ['Fogo', 48], ['Mana', 44]], eq: { 2: 2, 4: 1, 5: 1 } },
    { id: 'druid', av: 'druid', n: 'Druida', lv: 45, xp: 0.5, sk: [['Magia', 52], ['Cura', 57], ['Gelo', 40]], eq: { 2: 1, 4: 1, 5: 1 } },
  ],
  jobs: [{ lv: 23, p: 0.3, on: true }, { lv: 19, p: 0.6, on: true }, { lv: 14, p: 0, on: false }, { lv: 17, p: 0, on: false }],
};
const hot = window.claude?.hot;
if (hot?.data?.S) Object.assign(S, hot.data.S);
hot?.snapshot?.(() => ({ S }));

// ---------- regras ----------
const MAX_TEAM = 3;
const weaponOf = (h) => ({ warrior: 0, paladin: 1, mage: 2, druid: 2 })[h.id];
// traduz um herói da prévia para o formato de balance.js, onde ficam todas as fórmulas
const stats = (h) => {
  const w = weaponOf(h), gear = Object.entries(h.eq).filter(([r]) => +r !== w).map(([, k]) => TIERS[k].mult);
  return { cls: h.id, lv: h.lv, skill: h.sk[0][1], weapon: TIERS[h.eq[w]].mult, armor: gear.reduce((a, b) => a + b, 0) / gear.length, bonus: S.asc * 0.25 };
};
const squad = (ids = S.team) => ids.map((i) => stats(S.heroes[i]));
const damage = (h) => Math.round(Balance.damage(stats(h)));
const TRIOS = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
const frontId = () => S.team.reduce((a, b) => (Balance.FRONT.indexOf(S.heroes[a].id) <= Balance.FRONT.indexOf(S.heroes[b].id) ? a : b));
const XP_PACE = Balance.mob(64).xp * Balance.xpShare(3) / (0.09 * 47 ** 2);   // ritmo acelerado da prévia
const xpGain = (xp, h) => xp * Balance.xpShare(S.team.length) / (XP_PACE * h.lv ** 2);
function compare() {
  const me = Balance.best(squad()), tr = TRIOS.map((t) => Balance.best(squad(t))), top = (k) => Math.max(...tr.map((t) => t[k]));
  const row = (n, v, p) => `<div>${n} <b>${v}</b><div class="meter" style="--f:#2f7fb8"><div style="width:${Math.min(100, p)}%"></div></div></div>`;
  const pc = (k) => Math.round(me[k] / top(k) * 100);
  return `<div class="sk">${row('Andar máximo', me.max, me.max / top('max') * 100)}${row('XP de cada um', pc('xp') + '%', pc('xp'))}${row('Ouro', pc('gold') + '%', pc('gold'))}</div><p class="mut">Porcentagens comparadas ao seu melhor trio.</p>`;
}
const rollTier = (min = 0) => {
  let r = Math.random() * 100, t = 0;
  for (let i = 0; i < 6; i++) { r -= TIERS[i].drop; if (r <= 0) { t = i; break; } }
  return Math.max(min, t);
};
const chance = (t) => Math.min(100, TIERS[t].fuse + S.pity[t] * 10);

const ic = (r, k) => `<span class="ic" style="background-position:${(k / 7) * 100}% ${(r / 5) * 100}%"></span>`;
const mat = (r) => ic(r, 7);
const slot = (r, k, n, attrs = '') => `<button class="slot" style="--c:${TIERS[k].c}" aria-label="${ITEMS[r]} ${TIERS[k].n}${n != null ? ', ' + n : ''}" ${attrs}>${ic(r, k)}${n != null ? `<i>${n}</i>` : ''}</button>`;
const still = (r, k) => `<span class="slot" style="--c:${TIERS[k].c}">${ic(r, k)}</span>`;
const tag = (k) => `<span class="tag" style="--c:${TIERS[k].c}">${TIERS[k].n}</span>`;

const feed = [];
function log(html) { feed.unshift(html); feed.length = Math.min(feed.length, 12); $('feed').innerHTML = feed.map((x) => `<li>${x}</li>`).join(''); }
function addItem(r, k, why) { S.bag[r][k]++; log(`${ic(r, k)}<span>${why} <b>${ITEMS[r]}</b> ${tag(k)}</span>`); }

// ---------- painel ----------
let fuseMsg = '', fuseFx = '';
const VIEWS = [
  () => `<p><b>${S.team.length} de ${MAX_TEAM}</b> na caça. A XP é dividida entre eles, com +20% por herói extra.</p>` + compare() + S.heroes.map((h, i) => `<div class="hero"><img src="img/av-${h.av}.jpg" alt="${h.n}"><div style="display:grid;gap:6px">
      <div class="row" style="justify-content:space-between"><h3>${h.n}</h3><span>Nível <b>${h.lv}</b> · Dano <b>${fmt(damage(h))}</b> · Vida <b>${fmt(Balance.life(stats(h)))}</b></span></div>
      <div class="meter" style="--f:#c93a24"><div data-xp="${i}" style="width:${h.xp * 100}%"></div></div>
      <div class="sk">${h.sk.map(([n, v]) => `<div>${n} <b>${v}</b><div class="meter" style="height:8px"><div style="width:${(v * 37) % 100}%"></div></div></div>`).join('')}</div>
      <div class="eq">${Object.entries(h.eq).map(([r, k]) => still(+r, k)).join('')}<button class="btn ${S.team.includes(i) ? 'go' : ''}" style="margin-left:auto" data-a="team" data-i="${i}" aria-pressed="${S.team.includes(i)}" ${(S.team.includes(i) ? S.team.length === 1 : S.team.length === MAX_TEAM) ? 'disabled' : ''}>${S.team.includes(i) ? 'Caçando' : 'Levar'}</button></div></div></div>`).join('')
    + `<button class="btn go" data-a="best">Equipar os melhores da mochila</button>`,
  () => {
    const [r, k] = S.sel, n = S.bag[r][k], t = TIERS[k];
    const cells = [];
    for (let q = 6; q >= 0; q--) ITEMS.forEach((_, i) => S.bag[i][q] && cells.push(slot(i, q, S.bag[i][q], `data-a="sel" data-r="${i}" data-k="${q}" aria-pressed="${i === r && q === k}"`)));
    return `<div class="grid">${cells.join('')}</div>
      <div class="hero" style="border:0"><div>${still(r, k)}</div><div><h3>${ITEMS[r]}</h3><p>${tag(k)} Dano ou defesa ×${String(t.mult).replace('.', ',')}. Você tem ${n}.</p></div></div>
      <div class="row"><button class="btn" data-a="sell" ${n ? '' : 'disabled'}>Vender por ${fmt(t.sell)}</button><button class="btn" data-a="melt" ${n ? '' : 'disabled'}>Desmontar: ${fmt(3 ** k * 2)} de essência</button><button class="btn go" data-a="toforge" ${k < 6 ? '' : 'disabled'}>Levar à forja</button></div>
      <div class="row">${MATS.slice(0, 5).map((m, i) => `<span class="row" style="gap:4px"><span style="width:30px;line-height:0">${mat(i)}</span>${m} <b>${fmt(S.mats[i])}</b></span>`).join('')}</div>`;
  },
  () => {
    const [r, k] = S.forge, n = S.bag[r][k], c = chance(k);
    return `<div class="grid six">${ITEMS.map((_, i) => slot(i, k, S.bag[i][k], `data-a="fr" data-r="${i}" aria-pressed="${i === r}"`)).join('')}</div>
      <div class="row" style="gap:4px">${TIERS.slice(0, 6).map((t, i) => `<button class="tag" style="--c:${t.c};min-height:44px;border:3px solid ${i === k ? '#1d1a22' : 'transparent'}" data-a="fk" data-k="${i}" aria-pressed="${i === k}">${t.n}</button>`).join('')}</div>
      <div class="fuse ${fuseFx}">${[0, 1, 2].map((i) => `<span class="slot" style="--c:${TIERS[k].c}">${n > i ? ic(r, k) : ''}</span>`).join('')}<span class="arrow">›</span>${still(r, k + 1)}</div>
      <div class="row" style="justify-content:space-between"><span><b style="font:400 32px 'Jersey 15'">${c}%</b> de virar ${TIERS[k + 1].n}</span><span>${S.pity[k] ? `Inclui +${S.pity[k] * 10} pela falha anterior` : `Você tem ${n}`}</span></div>
      <div class="row"><button class="btn go" data-a="fuse" ${n >= 3 ? '' : 'disabled'}>Fundir 3</button><button class="btn" data-a="fuseall" ${n >= 3 ? '' : 'disabled'}>Fundir tudo que der</button></div>
      <p aria-live="polite" style="min-height:3em">${fuseMsg || 'Se falhar, você perde 1 das 3 peças e a próxima chance sobe.'}</p>`;
  },
  () => `<p class="mut">Duas trabalham ao mesmo tempo, mesmo com o esquadrão caçando.</p>` + JOBS.map((j, i) => {
    const s = S.jobs[i];
    return `<div class="job"><span class="slot" style="--c:#8a6a3a">${j.gives === 'eq' ? ic(5, 1) : mat(j.gives)}</span><div><b>${j.n}</b> nível ${s.lv}<br><small>${j.d}</small><div class="meter" style="--f:#3b8a5a"><div data-job="${i}" style="width:${s.p * 100}%"></div></div></div><button class="btn ${s.on ? 'go' : ''}" data-a="job" data-i="${i}" aria-pressed="${s.on}">${s.on ? 'Parar' : 'Iniciar'}</button></div>`;
  }).join('') + `<div class="row" style="border-top:2px solid var(--bone2);padding-top:10px">${MATS.slice(0, 5).map((m, i) => `<span class="row" style="gap:4px"><span style="width:30px;line-height:0">${mat(i)}</span>${m} <b data-mat="${i}">${fmt(S.mats[i])}</b></span>`).join('')}</div>`,
  () => BOSSES.map((b, i) => `<div class="boss"><div class="stage">${spr(b.m, 92)}</div><div style="display:grid;gap:6px"><h3>${b.n}</h3><p>Força do andar ${b.f}. ${b.d}</p><button class="btn go" data-a="boss" data-i="${i}" ${boss ? 'disabled' : ''}>${boss === b ? 'Lutando agora' : 'Enfrentar'}</button></div></div>`).join(''),
  () => {
    const lv = Math.min(...S.team.map((i) => S.heroes[i].lv));
    return `<h3>Ascensão ${S.asc}</h3><p>Quando o esquadrão chega ao nível 50, você pode recomeçar mais forte. Cada ascensão dá +25% de dano para sempre.</p>
      <div class="meter" style="--f:#c93a24;height:18px"><div style="width:${Math.min(100, lv * 2)}%"></div></div><p>Herói mais baixo na caça: nível <b>${lv}</b> de 50.</p>
      <div class="keep"><div><b>Fica com você</b><ul class="plain"><li>Itens e materiais</li><li>Skills e profissões</li><li>Monstros descobertos</li></ul></div><div><b>Recomeça</b><ul class="plain"><li>Nível dos heróis</li><li>Andar da hunt</li></ul></div></div>
      <button class="btn go" data-a="asc" ${lv >= 50 ? '' : 'disabled'}>Ascender agora</button>`;
  },
];
const spr = (m, h, f = 0) => { const w = W[m.split('-')[0]]; return `<span class="spr" style="height:${h}px;width:${(w * h) / 150}px;background-image:url(img/${m}.png);background-position:${(f / 3) * 100}% 0"></span>`; };

function bar() {
  $('bar').innerHTML = `<span>${mat(5)}<b>${fmt(S.gold)}</b> ouro</span><span>${mat(3)}<b>${fmt(S.mats[3])}</b> essência</span><span>Andar <b>${S.floor}</b></span><span><b>${fmt(S.kills)}</b> abates</span>${S.asc ? `<span>Ascensão <b>${S.asc}</b></span>` : ''}`;
}
function panel() {
  const f = document.activeElement?.dataset, key = f && f.a ? `[data-a="${f.a}"]${f.r ? `[data-r="${f.r}"]` : ''}${f.k ? `[data-k="${f.k}"]` : ''}${f.i ? `[data-i="${f.i}"]` : ''}` : '';
  const y = $('body').scrollTop;
  $('body').innerHTML = VIEWS[S.tab](); $('body').scrollTop = y;
  if (key) $('body').querySelector(key)?.focus({ preventScroll: true });
  fuseFx = '';
}
function chrome() {
  $('tabs').innerHTML = TABS.map((t, i) => `<button role="tab" id="t${i}" data-t="${i}" aria-selected="${i === S.tab}">${t}</button>`).join('');
  $('zones').innerHTML = ZONES.map(([m, n], i) => `<button data-z="${i}" aria-pressed="${i === S.zone}">${n}</button>`).join('');
}

function fuseOnce(r, k) {
  if (S.bag[r][k] < 3) return null;
  if (Math.random() * 100 < chance(k)) { S.bag[r][k] -= 3; S.bag[r][k + 1]++; S.pity[k] = 0; return true; }
  S.bag[r][k]--; S.pity[k]++; return false;
}
const ACT = {
  team(d) {
    const i = +d.i, on = S.team.includes(i);
    if (on ? S.team.length === 1 : S.team.length === MAX_TEAM) return;
    S.team = on ? S.team.filter((x) => x !== i) : [...S.team, i].sort();
    shots = []; turn = 0; life = Math.min(life, maxLife());
  },
  best() {
    for (const h of [...S.team.map((i) => S.heroes[i]), ...S.heroes]) for (const r in h.eq) for (let k = 6; k > h.eq[r]; k--) if (S.bag[r][k]) { S.bag[r][k]--; S.bag[r][h.eq[r]]++; h.eq[r] = k; break; }
  },
  sel(d) { S.sel = [+d.r, +d.k]; },
  sell() { const [r, k] = S.sel; if (S.bag[r][k]) { S.bag[r][k]--; S.gold += TIERS[k].sell; } },
  melt() { const [r, k] = S.sel; if (S.bag[r][k]) { S.bag[r][k]--; S.mats[3] += 3 ** k * 2; } },
  toforge() { S.forge = [...S.sel]; fuseMsg = ''; S.tab = 2; chrome(); },
  fr(d) { S.forge[0] = +d.r; fuseMsg = ''; },
  fk(d) { S.forge[1] = +d.k; fuseMsg = ''; },
  fuse() {
    const [r, k] = S.forge, ok = fuseOnce(r, k); if (ok == null) return;
    fuseFx = ok ? 'ok' : 'no';
    fuseMsg = ok ? `Deu certo! ${ITEMS[r]} ${TIERS[k + 1].n} foi para a mochila.` : `Falhou. Você perdeu 1 peça, e a próxima tentativa tem ${chance(k)}%.`;
  },
  fuseall() {
    const [r, k] = S.forge; let a = 0, b = 0, x;
    while ((x = fuseOnce(r, k)) != null) x ? a++ : b++;
    fuseFx = a ? 'ok' : 'no'; fuseMsg = `${a} ${a === 1 ? 'fusão deu certo' : 'fusões deram certo'} e ${b} ${b === 1 ? 'falhou' : 'falharam'}.`;
  },
  job(d) { const j = S.jobs[d.i]; if (!j.on && S.jobs.filter((x) => x.on).length >= 2) S.jobs.find((x) => x.on).on = false; j.on = !j.on; },
  boss(d) { boss = BOSSES[d.i]; spawn(); },
  asc() { S.asc++; S.floor = 1; S.heroes.forEach((h) => { h.lv = 1; h.xp = 0; }); log(`<b>Ascensão ${S.asc}: +${S.asc * 25}% de dano permanente</b>`); spawn(); },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.t) { S.tab = +d.t; chrome(); panel(); $('body').scrollTop = 0; $('t' + d.t).focus(); }
  else if (d.z) { S.zone = +d.z; boss = null; chrome(); spawn(); panel(); $('zones').children[d.z].focus(); }
  else if (d.a) { ACT[d.a](d); bar(); panel(); }
});
$('tabs').addEventListener('keydown', (e) => {
  const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return;
  S.tab = (S.tab + s + 6) % 6; chrome(); panel(); $('t' + S.tab).focus();
});

// ---------- arena: aqui ficam as regras; o desenho fica em scene.js ----------
let mobs = [], shots = [], boss = null, wait = 0, now = 0, life = 0, nextHeal = 0, fightAt = 0, lost = null;
const maxLife = () => Balance.life(stats(S.heroes[frontId()]));
const place = () => `${ZONES[S.zone][1]} · Andar ${S.floor}`;
Scene.init($('cv'), S.heroes.map((h) => h.id), calm);

function spawn(fresh) {
  const z = ZONES[S.zone][0], q0 = Balance.mob(boss ? boss.f : S.floor); shots = []; wait = 0; life = maxLife();
  mobs = boss ? [{ m: boss.m, hp: q0.hp * 10, pow: q0.atk * 1.5, xp: q0.xp * 25, gold: q0.gold * 60, boss: true }]
    : [0, 1, 2].map(() => { const q = Math.random(); return { m: z + (q < 0.03 ? '-dourado' : q < 0.15 ? '-sombra' : q < 0.3 ? '-gelo' : ''), hp: q0.hp, pow: q0.atk, xp: q0.xp, gold: q0.gold }; });
  fightAt = now + 1.9;                                  // tempo da marcha até os monstros
  mobs.forEach((m, i) => { m.max = m.hp; m.next = fightAt + 0.6 + i * 0.5; });
  Scene.wave(ZONES[boss ? boss.z : S.zone][0] + 's', mobs, fresh);
  if (lost) Scene.banner(lost, '#ff8a7a'); else Scene.banner(boss ? boss.n : place(), boss ? '#ffb02e' : '#fff');
  lost = null;
}
function kill(m) {
  S.kills++; const gold = m.m.endsWith('dourado'); let drop = null;
  S.gold += Math.round(m.gold * (gold && !m.boss ? 10 : 1));
  for (const i of S.team) {
    const h = S.heroes[i];
    h.xp += xpGain(m.xp, h);
    while (h.xp >= 1) { h.xp -= 1; h.lv++; Scene.levelUp(i, h.lv); }
  }
  if (Math.random() < 0.5) S.mats[2]++;
  if (m.boss || gold || Math.random() < 0.34) {
    const r = Math.floor(Math.random() * 6), k = rollTier(m.boss ? boss.min : gold ? 1 : 0);
    addItem(r, k, m.boss ? `${boss.n} deixou` : 'Caiu'); drop = { r, k, c: TIERS[k].c, n: TIERS[k].n };
  }
  Scene.kill(m, drop);
  if (m.boss) Scene.banner('Boss derrotado!', '#8df08a');
}
// o acerto crítico (15%) aparece na tela como o golpe especial do herói; o dano é o mesmo de antes
function strike(i) {
  const m = mobs.find((x) => x.hp > 0); if (!m) return;
  const crit = Math.random() < 0.15, d = i ? 0.42 : 0.16;
  Scene.attack(i, m, crit, d); shots.push({ i, m, crit, t: now + d });
}
function hit({ m, i, crit }) {
  if (m.hp <= 0) return;
  const d = Math.round(damage(S.heroes[i]) * (0.8 + Math.random() * 0.4) * (crit ? 1.5 : 1) / 1.075);
  m.hp -= d; Scene.hit(m, i, d, crit);
  if (m.hp <= 0) kill(m);
}
// o herói da frente caiu: perde a onda, volta um andar e junta força antes de tentar de novo
function retreat() {
  const b = boss; boss = null;
  if (b) { lost = `${b.n} venceu`; log(`<span><b>${b.n}</b> venceu. Volte mais forte ou com mais heróis.</span>`); }
  else { S.floor = Math.max(1, S.floor - 1); S.farm = 4; lost = `Recuo · Andar ${S.floor}`; log(`<span>O grupo recuou para o andar <b>${S.floor}</b> e vai tentar de novo.</span>`); }
  spawn(true); if (b) panel();
}
let turn = 0, nextTurn = 0;
function step(dt) {
  if (now > fightAt && now > nextTurn) { strike(S.team[turn % S.team.length]); turn = (turn + 1) % S.team.length; nextTurn = now + 1 / S.team.length; }
  shots = shots.filter((s) => { if (now > s.t) { hit(s); return false; } return true; });
  const heal = Balance.heal(squad()), f = frontId();
  life = Math.min(maxLife(), life + heal * dt);
  if (heal && now > nextHeal && life < maxLife() * 0.98) { nextHeal = now + 2.5; Scene.heal(3, f, heal * 2.5); }
  for (const m of mobs) if (m.hp > 0 && now > m.next) {
    const d = m.pow * 2 * (0.85 + Math.random() * 0.3); m.next = now + 2; life -= d; Scene.mobAttack(m, f, d);
  }
  if (life <= 0) return retreat();
  if (mobs.every((m) => m.hp <= 0)) {
    if (!wait) wait = now + (boss ? 2 : 1.1);
    else if (now > wait) { const won = boss; boss = null; if (!won) S.farm > 0 ? S.farm-- : S.floor++; spawn(); if (won) panel(); }
  }
  S.jobs.forEach((j, i) => {
    if (!j.on) return; const J = JOBS[i];
    if (J.cost && j.p === 0) { if (S.mats[J.cost[0]] < J.cost[1]) return; S.mats[J.cost[0]] -= J.cost[1]; }
    j.p += dt / (J.cost ? 5 : 3);
    if (j.p >= 1) { j.p = 0; if (J.gives === 'eq') addItem(Math.floor(Math.random() * 6), rollTier(), 'Ferraria fez'); else S.mats[J.gives] += 2 - (J.cost ? 1 : 0); if (Math.random() < 0.06) j.lv++; }
  });
}
const draw = (dt) => Scene.draw(now, dt, { team: S.team, front: frontId(), life: life / maxLife(), place: place(), boss: boss && mobs[0] ? { n: boss.n, p: Math.max(0, mobs[0].hp / mobs[0].max) } : null });
let last = 0, ui = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts; now += dt; step(dt); draw(dt);
  if (ts > ui) {
    ui = ts + 400; bar();
    document.querySelectorAll('[data-job]').forEach((e) => { e.style.width = S.jobs[e.dataset.job].p * 100 + '%'; });
    document.querySelectorAll('[data-mat]').forEach((e) => { e.textContent = fmt(S.mats[e.dataset.mat]); });
    document.querySelectorAll('[data-xp]').forEach((e) => { e.style.width = S.heroes[e.dataset.xp].xp * 100 + '%'; });
  }
  requestAnimationFrame(loop);
}

// ---------- galerias ----------
$('mat').innerHTML = TIERS.map((t) => `<div class="hd" style="--c:${t.c}"><b style="color:${t.c}">${t.n}</b><span>poder ×${String(t.mult).replace('.', ',')}</span><span>${t.drop ? `${String(t.drop).replace('.', ',')}% dos drops` : 'só na forja'}</span></div>`).join('')
  + ITEMS.map((_, r) => TIERS.map((t, k) => `<div class="big">${ic(r, k)}</div>`).join('')).join('');
$('mon').innerHTML = Object.keys(MONS).flatMap((m) => VARS.map(([s, n]) => `<figure>${spr(m + s, 112)}<figcaption>${MONS[m]} ${n}</figcaption></figure>`)).join('');
$('arts').innerHTML = ['bugs', 'orcs', 'minotaurs', 'dragons'].map((b) => `<img src="img/cena/view-${b}.png" alt="Cenário de hunt" loading="lazy">`).join('');

// comparação 1, 2 e 3 com heróis iguais, calculada pelas mesmas fórmulas
{
  const all = Object.keys(Balance.CLASS), sets = [1, 2, 3].map((n) => [...Array(16).keys()].map((m) => all.filter((_, i) => (m >> i) & 1)).filter((t) => t.length === n));
  const res = sets.map((g) => g.map((t) => Balance.best(t.map((cls) => ({ cls, lv: 50, skill: 60, weapon: 2, armor: 2 })))));
  const avg = (i, k) => res[i].reduce((a, x) => a + x[k], 0) / res[i].length;
  const bars = [['max', 'Andar máximo', (v) => Math.round(v), 1], ['xp', 'XP de cada herói', null, 0], ['gold', 'Ouro por hora', null, 0]];
  $('cmp').innerHTML = bars.map(([k, n, f]) => `<div><h3>${n}</h3>${[0, 1, 2].map((i) => { const v = avg(i, k), p = v / avg(2, k) * 100; return `<div class="cb"><span>${['Um herói', 'Dupla', 'Trio'][i]}</span><div><i style="width:${p}%"></i></div><b>${f ? f(v) : Math.round(p) + '%'}</b></div>`; }).join('')}</div>`).join('');
}

[[0, 3], [4, 1], [2, 2]].forEach(([r, k]) => log(`${ic(r, k)}<span>Caiu <b>${ITEMS[r]}</b> ${tag(k)}</span>`));
chrome(); bar(); spawn(); panel(); requestAnimationFrame(loop);
}
