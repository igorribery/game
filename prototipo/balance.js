// Balanceamento de grupo (1 a 3 heróis). Funções puras: rodam no navegador e no Node, e podem ir para o jogo depois.
(function (root) {
  const B = {
    GROWTH: 1.06,            // vida, ataque e XP dos monstros por andar
    GOLD_GROWTH: 1.04,       // ouro por andar
    PARTY_XP: [0, 0, 0.20, 0.40], // bônus de XP com 1, 2 e 3 heróis
    PACK: 3,                 // monstros por onda
    REST: 3,                 // segundos entre ondas
    MOB_HP: 95, MOB_ATK: 3.2, MOB_XP: 10, MOB_GOLD: 6,
    // dmg: dano por golpe · life: vida · heal: fração da vida do herói da frente curada por segundo
    CLASS: {
      warrior: { dmg: 1.02, life: 1.45, heal: 0 },
      paladin: { dmg: 1.10, life: 1.15, heal: 0 },
      mage:    { dmg: 1.18, life: 0.94, heal: 0 },
      druid:   { dmg: 0.98, life: 0.98, heal: 0.02 },
    },
    FRONT: ['warrior', 'paladin', 'druid', 'mage'], // quem segura os golpes
  };
  // h = { cls, lv, skill, weapon, armor, bonus }
  B.damage = (h) => (h.lv * 2 + h.skill * 3) * h.weapon * B.CLASS[h.cls].dmg * (1 + (h.bonus || 0));
  B.life = (h) => (150 + h.lv * 15) * h.armor * B.CLASS[h.cls].life;
  B.front = (team) => team.slice().sort((a, b) => B.FRONT.indexOf(a.cls) - B.FRONT.indexOf(b.cls))[0];
  B.heal = (team) => team.reduce((s, h) => s + B.CLASS[h.cls].heal, 0) * B.life(B.front(team));
  const up = (v, g, floor) => v * g ** (floor - 1);
  B.mob = (floor) => ({ hp: up(B.MOB_HP, B.GROWTH, floor), atk: up(B.MOB_ATK, B.GROWTH, floor), xp: up(B.MOB_XP, B.GROWTH, floor), gold: up(B.MOB_GOLD, B.GOLD_GROWTH, floor) });
  B.xpShare = (n) => (1 + B.PARTY_XP[n]) / n;     // fatia da XP do monstro que cada herói recebe

  // Uma onda: o grupo foca um monstro por vez e todos os vivos batem no herói da frente.
  B.wave = (team, floor) => {
    const m = B.mob(floor), dps = team.reduce((s, h) => s + B.damage(h), 0), each = m.hp / dps;
    let hp = B.life(B.front(team)); const max = hp, heal = B.heal(team);
    for (let alive = B.PACK; alive > 0; alive--) { hp = Math.min(max, hp - (m.atk * alive - heal) * each); if (hp <= 0) return { win: false }; }
    const time = each * B.PACK + B.REST;
    return { win: true, time, xpEach: (m.xp * B.PACK * B.xpShare(team.length)) / time, gold: (m.gold * B.PACK) / time };
  };
  B.maxFloor = (team) => { let f = 1; while (f < 2000 && B.wave(team, f + 1).win) f++; return B.wave(team, 1).win ? f : 0; };
  // Melhor resultado por segundo entre os andares que o grupo aguenta.
  B.best = (team) => {
    const max = B.maxFloor(team); let xp = 0, gold = 0, xpFloor = 1;
    for (let f = 1; f <= max; f++) { const w = B.wave(team, f); if (w.xpEach > xp) { xp = w.xpEach; xpFloor = f; } gold = Math.max(gold, w.gold); }
    return { max, xp, xpFloor, gold };
  };
  root.Balance = B;
})(globalThis);
