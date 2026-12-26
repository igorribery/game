// Desenho da luta da prévia: visão lateral, grupo em marcha, câmera, golpes e luzes.
// Só mostra o que app.js manda; nenhuma regra do jogo mora aqui.
{
const VH = 240, K = 2, ORDER = ['warrior', 'paladin', 'druid', 'mage'], LANE = [204, 212, 196];
const SKILL = { warrior: ['Corte giratório', '#bfe3ff'], paladin: ['Flecha perfurante', '#ffe27a'], mage: ['Chama viva', '#ff9a4a'], druid: ['Lança de gelo', '#8fe9ff'] };
const TINT = { warrior: ['#fff', '#bfe3ff', '#6ea6ff'], paladin: ['#fff', '#ffe27a', '#d89a3c'], mage: ['#fff3b0', '#ff9a2b', '#d8371a'], druid: ['#fff', '#8fe9ff', '#3c8ad8'] };
const AIR = { rats: ['#ffcf8a', 5], bugs: ['#8dffb0', -5], rotworms: ['#e8c07a', -3], trolls: ['#a8c4ff', 4], orcs: ['#ff9a4a', -14], minotaurs: ['#c8d8f5', 4], dragons: ['#ff7a2b', -20] };
let cv, g, buf, b, VW = 640, calm = false, ids = [], now = 0, cam = 0, goal = 0, zone = 'rats', shake = 0, fade = -9, ban = null, dmg = [], kills = [];
let heroes = [], mobs = [], fx = [], parts = [], nums = [], loot = [], air = [];
const IMG = {}, FLASH = {}, GLOW = {};
const img = (n) => IMG[n] || (IMG[n] = Object.assign(new Image(), { src: `img/${n}.png` }));
const ok = (i) => i.complete && i.naturalWidth;
const short = (n) => (n < 1000 ? String(Math.round(n)) : n < 1e6 ? (n / 1e3).toFixed(n < 1e4 ? 1 : 0).replace('.', ',') + 'K' : (n / 1e6).toFixed(1).replace('.', ',') + 'M');
const rnd = (a, z) => a + Math.random() * (z - a);

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fit() {
  const w = cv.clientWidth || 640, v = w < 620 ? 340 : w < 900 ? 640 : 800; if (v === VW && buf) return;
  VW = v; cv.width = VW * K; cv.height = VH * K; buf = canvas(VW, VH); b = buf.getContext('2d');
  air = Array.from({ length: Math.round(VW / 18) }, () => ({ x: rnd(0, VW), y: rnd(0, 190), k: rnd(0.4, 1.2), o: rnd(0, 9) }));
}
function init(c, names, still) {
  cv = c; g = cv.getContext('2d'); ids = names; calm = still;
  heroes = ids.map((id) => ({ id, x: -60, y: 204, atk: -9, hurt: -9, cast: -9, on: false })); ids.forEach((n) => img('cena/' + n));
  for (const z in AIR) for (let i = 0; i < 3; i++) img(`cena/bg-${z}-${i}`);
  fit(); addEventListener('resize', fit);
}

// ---------- acontecimentos ----------
function wave(z, list, fresh) {
  if (z !== zone || fresh) { fade = now; zone = z; parts = []; loot = []; nums = []; fx = []; }
  goal += 250; mobs = mobs.filter((m) => m.dead && now - m.dead < 1);
  list.forEach((m, i) => { m.v = { m: m.m + (m.boss ? '-boss' : ''), boss: m.boss, x: goal + VW * 0.72 + i * 66, y: [203, 211, 197][i], atk: -9, hit: -9, ref: m, sp: rnd(0, 6), kick: 0 }; mobs.push(m.v); });
}
const chest = (o) => o.y - (o.boss ? 70 : 34);
function burst(x, y, cols, n, f = 90, up = 0) {
  if (calm) n = Math.ceil(n / 4);
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), s = rnd(0.2, 1) * f; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g: 160, t: now, d: rnd(0.25, 0.7), c: cols[i % cols.length], s: rnd(1, 3.6) }); }
}
const effect = (d, draw, wait = 0) => fx.push({ t: now + wait, d, draw });
function pillar(o, c, w = 26, d = 0.6) {
  effect(d, (p) => {
    const k = Math.min(1, p * 8) * (1 - Math.max(0, p - 0.5) * 2), x = sx(o.x), W = w * k;
    b.globalAlpha = 0.45 * k; b.fillStyle = c[2]; b.fillRect(x - W, 0, W * 2, o.y); b.globalAlpha = 0.8 * k; b.fillStyle = c[1]; b.fillRect(x - W * 0.55, 0, W * 1.1, o.y + 2); b.globalAlpha = k; b.fillStyle = c[0]; b.fillRect(x - W * 0.22, 0, W * 0.44, o.y + 3);
    glow(x, o.y - 10, 70 * k, c[1], 0.9);
  });
  for (let i = 0; i < (calm ? 4 : 22); i++) parts.push({ x: o.x + rnd(-w, w), y: o.y - rnd(0, 20), vx: rnd(-10, 10), vy: rnd(-190, -60), g: 0, t: now, d: rnd(0.4, 0.9), c: c[i % 3], s: rnd(1, 3) });
}
function ring(o, c, r = 46) { effect(0.4, (p) => { b.globalAlpha = 1 - p; b.strokeStyle = c; b.lineWidth = 3 * (1 - p) + 0.5; b.beginPath(); b.ellipse(sx(o.x), o.y - 2, r * p, r * p * 0.3, 0, 0, 7); b.stroke(); }); }
function slash(o, c, r, flip) {
  effect(0.2, (p) => {
    b.save(); b.translate(sx(o.x), chest(o)); if (flip) b.scale(1, -1); b.globalAlpha = 1 - p * p; b.rotate(-1.3 + p * 1.5);
    for (const [q, col] of [[1, c[2]], [0.93, c[1]], [0.86, c[0]]]) { b.fillStyle = col; b.beginPath(); b.arc(0, 0, r * q, -1.1, 1.1); b.arc(-r * 0.32, 0, r * q * 0.95, 0.95, -0.95, true); b.fill(); }
    b.restore();
  });
}
function attack(i, m, crit, d) {
  const h = heroes[i], c = TINT[h.id], v = m.v; h.atk = now; h.d = d;
  if (crit) { h.cast = now; ring(h, c[1], 34); }
  if (h.id === 'warrior') return;
  const x0 = h.x + 24, y0 = h.y - 42, t0 = d * 0.38;
  effect(d - t0, (p) => {
    const x = x0 + (v.x - x0) * p, y = y0 + (chest(v) - y0) * p - Math.sin(p * 3.14) * (h.id === 'paladin' ? 5 : 10), X = sx(x), z = crit ? 1.7 : 1;
    glow(X, y, 26 * z, c[1], 0.9);
    if (h.id === 'paladin') { b.fillStyle = c[1]; b.globalAlpha = 0.5; b.fillRect(X - 34 * z, y - 1, 34 * z, 2 * z); b.globalAlpha = 1; b.fillStyle = '#2b1a14'; b.fillRect(X - 15, y - 2, 18, 4); b.fillStyle = c[0]; b.fillRect(X - 14, y - 1, 20, 2); b.fillRect(X + 1, y - 2, 3, 4); }
    else { b.globalAlpha = 1; for (const [r, col] of [[6, c[2]], [4.4, c[1]], [2.4, c[0]]]) { b.fillStyle = col; b.beginPath(); b.arc(X, y, r * z, 0, 7); b.fill(); } if (!calm) parts.push({ x: x - 4, y: y + rnd(-3, 3), vx: rnd(-40, -10), vy: rnd(-12, 12), g: 0, t: now, d: rnd(0.15, 0.4), c: c[1 + (Math.random() * 2 | 0)], s: rnd(1.5, 4) * z }); }
  }, t0);
}
function hit(m, i, d, crit) {
  const v = m.v, h = heroes[i], c = TINT[h.id]; v.hit = now; v.kick = crit ? 9 : 4; dmg.push([now, d]);
  if (h.id === 'warrior') { slash(v, c, v.boss ? 54 : 32, Math.random() < 0.5); if (crit) { slash(v, c, v.boss ? 74 : 48, true); ring(v, c[1], 60); } }
  else if (crit && h.id === 'mage') pillar(v, c, v.boss ? 36 : 24);
  else if (crit && h.id === 'druid') { ring(v, c[1], 54); shards(v, c); }
  else if (crit) effect(0.25, (p) => { b.globalAlpha = 1 - p; b.fillStyle = c[1]; b.fillRect(sx(v.x) - 90, chest(v) - 2 + p, 230, 4 * (1 - p) + 1); });
  effect(0.12, (p) => glow(sx(v.x), chest(v), (crit ? 70 : 40) * (1 - p * 0.5), c[1], 1));
  burst(v.x, chest(v), c, crit ? 26 : 10, crit ? 150 : 90, 20); if (crit) shake = 5;
  number(v, short(d) + (crit ? '!' : ''), crit ? '#ffc23d' : '#fff', crit ? 46 : 30, crit);
}
function shards(o, c) {
  effect(0.55, (p) => { const k = Math.min(1, p * 6), a = p > 0.6 ? 1 - (p - 0.6) * 2.5 : 1; b.globalAlpha = a;
    for (const [dx, H, s] of [[-20, 26, -5], [-9, 44, -3], [4, 56, 0], [15, 40, 4], [25, 24, 6]]) { const x = sx(o.x) + dx, h = H * k * (o.boss ? 1.6 : 1); for (const [w, col] of [[6, c[2]], [3.6, c[1]], [1.4, c[0]]]) { b.fillStyle = col; b.beginPath(); b.moveTo(x - w, o.y); b.lineTo(x + s, o.y - h); b.lineTo(x + w, o.y); b.fill(); } } });
}
function number(o, s, c, size, crit) {
  const near = nums.filter((n) => n.o === o && now - n.t < 0.45).length;
  nums.push({ o, s, c, size, crit, t: now, x: o.x + rnd(-12, 12), y: o.y - (o.boss ? 118 : 66) - (near % 5) * 13, d: crit ? 1.1 : 0.8 });
}
function mobAttack(m, f, d) {
  const v = m.v, h = heroes[f]; v.atk = now;
  effect(0.18, (p) => glow(sx(h.x) + 8, h.y - 34, 34 * (1 - p), '#ff6a4a', 0.9), 0.16); h.hurt = now + 0.16;
  burst(h.x + 8, h.y - 36, ['#ff8a7a', '#ffd0a0', '#fff'], 6, 70); number(h, '-' + short(d), '#ff8a7a', 26);
  if (v.boss) shake = 4;
}
function heal(i, f, v) {
  const a = heroes[i], o = heroes[f], c = ['#f0ffe0', '#8df08a', '#2f9a4c']; a.atk = now; a.d = 0.42; a.heal = now; pillar(o, c, 18, 0.7); number(o, '+' + short(v), '#8df08a', 28);
  if (a !== o) effect(0.7, (p) => { const x0 = sx(a.x), y0 = a.y - 40, x1 = sx(o.x), y1 = o.y - 34; for (let k = 0; k < 26; k++) { const q = k / 25; b.globalAlpha = (1 - p) * 0.9; b.fillStyle = c[k % 2]; b.fillRect(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + Math.sin(q * 9 + now * 18) * 3, 2, 2); } });
}
function kill(m, drop) {
  const v = m.v; v.dead = now; kills.push(now); const c = m.m.includes('gelo') ? ['#fff', '#8fe9ff', '#3c8ad8'] : m.m.includes('sombra') ? ['#e0b8ff', '#8a4ad8', '#3a1a66'] : m.m.includes('dourado') ? ['#fff', '#ffe27a', '#d89a3c'] : ['#fff', '#ffb08a', '#a83a3a'];
  burst(v.x, chest(v), c, v.boss ? 110 : 34, v.boss ? 210 : 120, 50); ring(v, c[1], v.boss ? 130 : 50); if (v.boss) { shake = 10; pillar(v, c, 60, 1); }
  for (let i = 0; i < (v.boss ? 16 : 4); i++) loot.push({ coin: 1, x: v.x, y: v.y - 30, vx: rnd(-60, 60), vy: rnd(-170, -80), f: v.y + rnd(-6, 6), t: now });
  if (drop) loot.push({ ...drop, x: v.x, y: v.y - 40, vx: rnd(-24, 24), vy: -190, f: v.y + 4, t: now });
}
function levelUp(i, lv) { const h = heroes[i]; pillar(h, ['#fff', '#ffe27a', '#d89a3c'], 20, 0.9); number(h, `Nível ${lv}`, '#ffe27a', 34, true); }
function banner(s, c) { ban = { s, c, t: now }; }

// ---------- desenho ----------
const sx = (x) => Math.round(x - cam);
function glow(x, y, r, c, a) {
  if (r < 2) return; let q = GLOW[c];
  if (!q) { q = GLOW[c] = canvas(64, 64); const z = q.getContext('2d'), gr = z.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, c); gr.addColorStop(0.4, c + (c.length > 4 ? '66' : '6')); gr.addColorStop(1, c + (c.length > 4 ? '00' : '0')); z.fillStyle = gr; z.fillRect(0, 0, 64, 64); }
  const o = b.globalAlpha; b.globalCompositeOperation = 'lighter'; b.globalAlpha = a * 0.6; b.drawImage(q, x - r, y - r, r * 2, r * 2); b.globalCompositeOperation = 'source-over'; b.globalAlpha = o;
}
function tile(n, k) {
  const i = img(`cena/bg-${zone}-${n}`); if (!ok(i)) return; const w = i.naturalWidth; let x = -((Math.round(cam * k) % w + w) % w);
  for (; x < VW; x += w) b.drawImage(i, x, 0);
}
function sprite(name, f, x, y, o = {}) {
  const i = img('cena/' + name); if (!ok(i)) return; const w = i.naturalWidth / 10, h = i.naturalHeight; let src = i;
  if (o.flash) { if (!FLASH[name]) { const c = FLASH[name] = canvas(i.naturalWidth, h), z = c.getContext('2d'); z.drawImage(i, 0, 0); z.globalCompositeOperation = 'source-atop'; z.fillStyle = '#fff'; z.fillRect(0, 0, c.width, h); } src = FLASH[name]; }
  const W = Math.round(w * (o.sx || 1)), H = Math.round(h * (o.sy || 1));
  b.globalAlpha = 0.4 * (o.a ?? 1); b.fillStyle = '#08050c'; const r = o.boss ? 58 : 21; for (const [dy, q] of [[-3, 0.7], [-2, 0.92], [-1, 1], [0, 1], [1, 0.92], [2, 0.7]]) b.fillRect(Math.round(x - r * q), y + dy, Math.round(r * 2 * q), 1);
  b.globalAlpha = o.a ?? 1; b.drawImage(src, f * w, 0, w, h, Math.round(x - W / 2), Math.round(y - H - (o.up || 0)), W, H); b.globalAlpha = 1;
}
function bar(x, y, w, p, c) { x = Math.round(x - w / 2); b.fillStyle = '#120d18'; b.fillRect(x - 1, y - 1, w + 2, 5); b.fillStyle = '#4a3a40'; b.fillRect(x, y, w, 3); b.fillStyle = c; b.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, p))), 3); b.fillStyle = '#ffffff55'; b.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, p))), 1); }
function text(s, x, y, size, c, al = 'center', w = 6) { g.font = `400 ${size}px "Jersey 15",monospace`; g.textAlign = al; g.lineWidth = w; g.lineJoin = 'round'; g.strokeStyle = '#120d18'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
function box(x, y, w, h, line) { g.fillStyle = 'rgba(14,10,20,.82)'; g.fillRect(x, y, w, h); g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2); }

function moveHeroes(team, dt) {
  const line = [...team].sort((p, q) => ORDER.indexOf(ids[p]) - ORDER.indexOf(ids[q])), gap = VW < 400 ? 34 : 44;
  heroes.forEach((h, i) => {
    const k = line.indexOf(i); if (k < 0) { h.on = false; return; }
    if (!h.on || Math.abs(h.x - goal) > 900) { h.on = true; h.x = Math.min(goal - 250, cam) - 20 - k * gap; }
    const to = goal - k * gap, d = to - h.x, v = Math.min(Math.abs(d) * 6, 165 + k * 4) * dt; h.go = Math.abs(d) > 3; h.x += Math.sign(d) * Math.min(Math.abs(d), v); h.y = LANE[k]; h.k = k;
  });
  return line;
}
function moveMobs(dt) {
  let k = 0;
  for (const m of mobs) { m.kick *= Math.exp(-dt * 10); if (m.dead) continue; const wide = /^(dragon|rotworm|rat)/.test(m.m), to = goal + (m.boss ? 108 : (wide ? 70 : 62) + k++ * (wide ? 66 : 48)), d = to - m.x; m.go = Math.abs(d) > 3; m.x += Math.sign(d) * Math.min(Math.abs(d), Math.min(Math.abs(d) * 5 + 12, 175) * dt); }
  mobs = mobs.filter((m) => !m.dead || now - m.dead < 1);
}
function drawHero(h, i, hud) {
  const a = now - h.atk, D = h.d || 0.3, melee = h.id === 'warrior', on = a < D + 0.14; let f = h.go ? 2 + Math.floor(now * 12 + i) % 6 : Math.floor(now * 2 + i * 0.6) % 2, dx = 0, o = {};
  if (on) { f = a < D * 0.42 ? 8 : 9; if (!calm) { dx = melee ? (a < D * 0.42 ? -5 : 20 * (1 - (a - D * 0.42) / (D * 0.58 + 0.14))) : (a < D * 0.42 ? -2 : 3); if (a < D * 0.42) o = { sy: 0.95, sx: 1.04 }; } }
  const u = now - h.hurt; if (u > 0 && u < 0.09) o.flash = true; if (u > 0 && u < 0.2 && !calm) dx -= 5 * (1 - u / 0.2);
  if (now - h.cast < 0.5) glow(sx(h.x), h.y - 34, 54, TINT[h.id][1], 0.8);
  sprite(h.id, f, sx(h.x + dx), h.y, o);
}
function drawMob(m, i) {
  if (m.dead) { const p = (now - m.dead) / 0.45; if (p < 1) sprite(m.m, 9, sx(m.x + p * 26), m.y, { a: 1 - p, flash: p < 0.25, up: Math.sin(p * 3) * 12, boss: m.boss }); return; }
  const a = now - m.atk, on = a < 0.42; let f = m.go ? 2 + Math.floor(now * 10 + m.sp) % 6 : Math.floor(now * 2 + m.sp) % 2, dx = calm ? 0 : m.kick;
  if (on) { f = a < 0.1 ? 0 : 8; if (!calm) dx += a < 0.1 ? 6 : -20 * Math.sin((a - 0.1) / 0.32 * 3.14); } else if (now - m.hit < 0.16) f = 9;
  sprite(m.m, f, sx(m.x + dx), m.y, { flash: now - m.hit < 0.07, boss: m.boss });
}
function flame(x, y, k) { for (let i = 0; i < 5; i++) { const h = 9 + Math.sin(now * 11 + k * 3 + i * 2) * 3 - Math.abs(i - 2) * 3, X = x - 5 + i * 2; b.fillStyle = '#e8501a'; b.fillRect(X, y - h, 2, h); b.fillStyle = '#ffc23d'; b.fillRect(X, y - h * 0.6, 2, h * 0.6); } b.fillStyle = '#fff3b0'; b.fillRect(x - 1, y - 4, 2, 4); }
function drawLoot(dt) {
  const h = heroes.find((x) => x.on && x.k === 0) || heroes[0], at = img('itens');
  loot = loot.filter((l) => {
    const p = now - l.t, stay = l.coin ? 0.7 : 1.7;
    if (p < stay) { l.vy += 480 * dt; l.x += l.vx * dt; l.y += l.vy * dt; if (l.y > l.f) { l.y = l.f; l.vy *= -0.45; l.vx *= 0.5; } }
    else { const q = Math.min(1, dt * 11); l.x += (h.x - l.x) * q; l.y += (h.y - 34 - l.y) * q; if (Math.abs(l.x - h.x) < 8) return false; }
    const x = sx(l.x), y = Math.round(l.y);
    if (l.coin) { const w = [4, 3, 1, 3][Math.floor(now * 12 + l.vx) & 3]; b.fillStyle = '#7a4a12'; b.fillRect(x - 3, y - 6, 6, 6); b.fillStyle = '#ffc23d'; b.fillRect(x - w / 2, y - 5, w, 4); return true; }
    if (p < stay && p > 0.3) { b.globalAlpha = 0.35; b.fillStyle = l.c; b.fillRect(x - 5, 0, 10, y); b.globalAlpha = 0.7; b.fillRect(x - 1, 0, 2, y); b.globalAlpha = 1; }
    glow(x, y - 12, 34, l.c, 1); if (ok(at)) b.drawImage(at, l.k * 48, l.r * 48, 48, 48, x - 14, y - 27, 28, 28);
    if (p > 0.35 && p < stay) l.tag = [x, y]; else l.tag = null; return p < 4;
  });
}
function draw(t, dt, hud) {
  now = t; const line = moveHeroes(hud.team, dt); moveMobs(dt);
  const want = heroes[line[0]].x - VW * (VW < 400 ? 0.4 : 0.36); cam = Math.abs(want - cam) > 600 ? want : cam + (want - cam) * Math.min(1, dt * 5);
  b.imageSmoothingEnabled = false; b.globalAlpha = 1; tile(0, 0.12); tile(1, 0.4); tile(2, 1);
  for (const [lx, ly, r, c, fire] of LIGHTS[zone]) { const w = 1280, x = ((lx - Math.round(cam)) % w + w) % w, X = x > VW + 80 ? x - w : x; if (X < -80) continue; glow(X, ly, r * (1.3 + (calm ? 0 : Math.sin(now * 7 + lx) * 0.08)), c, fire ? 0.75 : 0.45); if (fire) flame(X, ly + 6, lx); }
  const [ac, av] = AIR[zone]; b.fillStyle = ac; if (!calm) for (const p of air) { const x = ((p.x - cam * p.k * 0.6 + Math.sin(now + p.o) * 8) % VW + VW) % VW, y = ((p.y + now * av * p.k) % 200 + 200) % 200; b.globalAlpha = 0.35 + Math.sin(now * 2 + p.o) * 0.3; b.fillRect(x | 0, y | 0, p.k > 0.9 ? 2 : 1, p.k > 0.9 ? 2 : 1); } b.globalAlpha = 1;
  const list = [...line.map((i) => [heroes[i].y, () => drawHero(heroes[i], i)]), ...mobs.map((m, i) => [m.y, () => drawMob(m, i)])]; list.sort((p, q) => p[0] - q[0]).forEach((x) => x[1]());
  drawLoot(dt);
  fx = fx.filter((e) => { const p = (now - e.t) / e.d; if (p >= 1) return false; if (p >= 0) { e.draw(p); b.globalAlpha = 1; } return true; });
  parts = parts.filter((p) => { const q = (now - p.t) / p.d; if (q >= 1) return false; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const s = Math.max(1, Math.round(p.s * (1 - q * 0.7))); b.fillStyle = p.c; b.fillRect(sx(p.x), Math.round(p.y), s, s); return true; });
  for (const i of line) bar(sx(heroes[i].x), heroes[i].y - 88, 30, i === hud.front ? hud.life : 1, '#57d878');
  for (const m of mobs) if (!m.dead && !m.boss) bar(sx(m.x), m.y - 80, 30, m.ref.hp / m.ref.max, '#ff4a3a');
  shake = calm ? 0 : shake * Math.exp(-dt * 9); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.fillStyle = '#0a0710'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(buf, Math.round(rnd(-shake, shake)) * K, Math.round(rnd(-shake, shake) * 0.6) * K, VW * K, VH * K); overlay(hud, line);
}
function overlay(hud, line) {
  const W = VW * K, small = VW < 400;
  for (const l of loot) if (l.tag) text(l.n, l.tag[0] * K, l.tag[1] * K + 24, 24, l.c);
  for (const i of line) { const h = heroes[i], heal = now - (h.heal ?? -9) < 0.8, on = now - h.cast < 0.8 || heal; if (!on) continue; const [s, c] = heal ? ['Brisa curativa', '#8df08a'] : SKILL[h.id]; g.font = '400 24px "Jersey 15",monospace'; const w = g.measureText(s).width + 18, x = Math.max(4, Math.min(W - w - 4, sx(h.x) * K - w / 2)), y = (h.y - 106 - h.k * 15) * K; box(x, y, w, 28, c); text(s, x + w / 2, y + 21, 24, c, 'center', 3); }
  nums = nums.filter((n) => now - n.t < n.d);
  for (const n of nums) { const p = (now - n.t) / n.d, pop = calm ? 1 : p < 0.12 ? 0.5 + p * 7 : Math.max(1, 1.34 - (p - 0.12) * 3); g.globalAlpha = p > 0.65 ? (1 - p) / 0.35 : 1; g.save(); g.translate(sx(n.x) * K, (n.y - (calm ? 0 : p * 16)) * K); g.scale(pop, pop); if (n.crit) g.rotate(-0.06); text(n.s, 0, 0, n.size, n.c, 'center', n.crit ? 9 : 7); g.restore(); } g.globalAlpha = 1;
  g.font = '400 28px "Jersey 15",monospace'; const w = g.measureText(hud.place).width + 28; if (!hud.boss) { box(12, 12, w, 38, '#b98a4a'); text(hud.place, 26, 40, 28, '#ffe9c0', 'left', 3); }
  dmg = dmg.filter((d) => now - d[0] < 5); kills = kills.filter((k) => now - k < 30);
  const dps = `DPS ${short(dmg.reduce((s, d) => s + d[1], 0) / Math.min(5, Math.max(1, now)))}`, kpm = `${Math.round(kills.length * 60 / Math.min(30, Math.max(5, now)))} abates/min`;
  g.font = '400 24px "Jersey 15",monospace'; const w1 = g.measureText(dps).width, w2 = g.measureText(kpm).width; box(12, VH * K - 46, w1 + w2 + 46, 34, '#3a2f48'); text(dps, 26, VH * K - 21, 24, '#ffc23d', 'left', 3); text(kpm, 44 + w1, VH * K - 21, 24, '#cfd8e8', 'left', 3);
  if (hud.boss) { const bw = Math.min(560, W - 40), x = (W - bw) / 2; box(x, 14, bw, 62, '#ff6b4a'); text(hud.boss.n, x + 16, 42, 30, '#fff', 'left', 3); text(Math.ceil(hud.boss.p * 100) + '%', x + bw - 16, 42, 30, '#ffc23d', 'right', 3); g.fillStyle = '#3a1a20'; g.fillRect(x + 14, 52, bw - 28, 14); g.fillStyle = '#e2412f'; g.fillRect(x + 14, 52, (bw - 28) * hud.boss.p, 14); g.fillStyle = '#ffffff44'; g.fillRect(x + 14, 52, (bw - 28) * hud.boss.p, 4); }
  const F = (now - fade) / 0.7; if (F < 1) { g.globalAlpha = 1 - F; g.fillStyle = '#0a0710'; g.fillRect(0, 0, W, VH * K); g.globalAlpha = 1; }
  if (ban) { const p = (now - ban.t) / 1.5; if (p < 1) { const a = Math.min(1, p * 7, (1 - p) * 4), y = 150; g.globalAlpha = a * 0.75; const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(10,7,16,0)'); gr.addColorStop(0.3, '#0a0710'); gr.addColorStop(0.7, '#0a0710'); gr.addColorStop(1, 'rgba(10,7,16,0)'); g.fillStyle = gr; g.fillRect(0, y - 38, W, 56); g.globalAlpha = a; text(ban.s, W / 2, y + 5, small ? 38 : 46, ban.c); g.globalAlpha = 1; } }
}
globalThis.Scene = { init, wave, attack, hit, mobAttack, heal, kill, levelUp, banner, draw };
}
