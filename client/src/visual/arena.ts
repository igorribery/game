// @ts-nocheck
/**
 * Arena visual em Canvas — box estilo Tibia Global.
 *
 * Pull / box: monstro nos 8 SQMs ao redor do TANK (centro).
 * Party (futuro, até 4): tank no meio; mages/ranged atrás (formation).
 * Hoje: 1 char no slot tank — estrutura já pronta p/ party.
 *
 * Sprites Ashoria (pixel art original): druid, rat, FX gelo.
 */
import { CLASSES } from "../data/classes";
import { SQM_OFFSETS } from "../data/lure";
import {
  FORMATION_SLOTS,
  soloFormation,
  assignFormationSlots,
} from "../data/partyFormation";
import {
  ensureSheet,
  getSheet,
  preloadCoreSprites,
  drawSpriteFrame,
  idleFrameIndex,
  HERO_FRAME,
  RAT_FRAME,
  heroSheetId,
  ensureBackground,
  getBackgroundImage,
  setBackgroundHunt,
  preloadAllBackgrounds,
  MOB_FRAME,
  mobSheetId,
} from "./sprites";

export const MONSTER_PALETTES = {
  rat: { body: "#8a7060", dark: "#4a3830", eye: "#ffcc00", shape: "beast" },
  bug: { body: "#6dbf4c", dark: "#3d7a28", eye: "#ff2222", shape: "spider" },
  troll: { body: "#7a8f5c", dark: "#3a4a28", eye: "#ffaa00", shape: "brute" },
  minotaur: { body: "#8b6914", dark: "#4a3808", eye: "#ff4400", shape: "brute" },
  rotworm: { body: "#6a5a40", dark: "#3a3020", eye: "#aaff00", shape: "beast" },
  orc: { body: "#5a8f3c", dark: "#3a5f24", eye: "#ffaa00", shape: "humanoid" },
  dragon: { body: "#c04545", dark: "#702020", eye: "#ffee55", shape: "dragon" },
  slime: { body: "#5ecf6a", dark: "#2f8a3c", eye: "#1a1a1a", shape: "slime" },
  trainer: { body: "#a67c52", dark: "#5c4030", eye: "#2a1810", shape: "brute" },
  // Novos monstros
  skeleton: { body: "#d4c8b8", dark: "#8a7a6a", eye: "#1a1a1a", shape: "humanoid" },
  ghoul: { body: "#6a8a5a", dark: "#3a4a2a", eye: "#ff4444", shape: "humanoid" },
  mummy: { body: "#d4c898", dark: "#8a7a4a", eye: "#ff0000", shape: "humanoid" },
  ghost: { body: "#c8d4e8", dark: "#8a9ab8", eye: "#ff4444", shape: "ghost" },
  vampire: { body: "#3a2a4a", dark: "#1a1020", eye: "#ff0000", shape: "humanoid" },
  cyclops: { body: "#8a6a4a", dark: "#4a3820", eye: "#ffaa00", shape: "brute" },
  wyvern: { body: "#6a5a8a", dark: "#3a2a4a", eye: "#ffff00", shape: "dragon" },
  behemoth: { body: "#5a4a3a", dark: "#2a1a0a", eye: "#ff6600", shape: "brute" },
  serpent: { body: "#4a8a3a", dark: "#1a4a0a", eye: "#ffcc00", shape: "beast" },
  necromancer: { body: "#2a1a3a", dark: "#0a0a1a", eye: "#aa00ff", shape: "humanoid" },
  dwarf_guard: { body: "#8a6a3a", dark: "#4a3a1a", eye: "#ffaa00", shape: "brute" },
  hydra: { body: "#3a5a1a", dark: "#1a3a0a", eye: "#ff0000", shape: "dragon" },
  demon: { body: "#8a2020", dark: "#4a0000", eye: "#ffff00", shape: "humanoid" },
  phoenix: { body: "#ff6a2a", dark: "#aa3000", eye: "#ffff00", shape: "dragon" },
  dark_knight: { body: "#1a1a2a", dark: "#0a0a1a", eye: "#ff0000", shape: "humanoid" },
  warlock: { body: "#4a2a6a", dark: "#2a1a3a", eye: "#00ffff", shape: "humanoid" },
  draken: { body: "#5a3a1a", dark: "#3a1a0a", eye: "#ff4400", shape: "dragon" },
  frost_giant: { body: "#8ab8d4", dark: "#4a688a", eye: "#00ccff", shape: "brute" },
  spectre: { body: "#8a8ab8", dark: "#4a4a6a", eye: "#ff00ff", shape: "ghost" },
  archdemon: { body: "#aa1010", dark: "#4a0000", eye: "#ffff00", shape: "humanoid" },
  elder_dragon: { body: "#8a3a0a", dark: "#4a1a00", eye: "#ffaa00", shape: "dragon" },
  lich: { body: "#4a3a5a", dark: "#1a102a", eye: "#00ff00", shape: "ghost" },
  abomination: { body: "#4a6a2a", dark: "#1a3a0a", eye: "#ff00ff", shape: "slime" },
  celestial_guard: { body: "#d4c860", dark: "#8a7a20", eye: "#ffffff", shape: "humanoid" },
};

/** espaçamento em px entre SQMs do box de monstro */
const SQM_PX = 115;
/** espaçamento da formação de party (casters mais longe do pull) */
const FORMATION_PX = 105;
/** escala visual no box */
const HERO_BOX_SCALE = 2.6;
const MOB_BOX_SCALE = 1.9;
const ALLY_BOX_SCALE = 2.35; // outros membros da party (futuro)

export class BattleArena {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.w = canvas.width;
    this.h = canvas.height;

    this.player = null;
    /** @deprecated use enemies + primary */
    this.enemy = null;
    /** lista de monstros vivos { ...mob, sqm } */
    this.enemies = [];
    /**
     * Party na arena: [{ player, slotIndex, isActive }]
     * Centro do pull = slot tank (0). Monstros orbitam o tank.
     */
    this.party = [];
    this.zoneId = "forest";
    this.boxMode = true; // hunt box; false = treino side-by-side

    /** centro do pull (tank) */
    this.pullX = this.w / 2;
    this.pullY = this.h * 0.48;
    this.playerX = this.pullX;
    this.enemyX = this.w - 70;
    this.groundY = this.h - 36;
    this.centerY = this.pullY;

    this.pOffset = { x: 0, y: 0 };
    this.eOffset = { x: 0, y: 0 };
    this.pFlash = 0;
    this.eFlash = 0;
    this.pShake = 0;
    this.eShake = 0;
    /** flash/shake por uid de monstro */
    this.mobFx = {};
    this.idleT = 0;

    this.projectiles = [];
    this.floats = [];
    this.fx = []; // particles
    this.slash = null;
    /** spell FX: círculos AoE, rastros, explosões elementais */
    this.spellFx = [];
    /** spawn anims por uid: { t } */
    this.spawnAnims = {};
    /**
     * Animação do herói com sprite: { mode: 'cast'|'attack', t, dur }
     * t sobe até dur e volta ao idle.
     */
    this.heroAnim = null;
    /** Anims por monstro uid: { mode, t, dur } */
    this.mobAnim = {};

    this._raf = null;
    this._running = false;

    // carrega sprites + todos os fundos top-down
    preloadCoreSprites();
    preloadAllBackgrounds();
    // Gera sprites procedurais p/ monstros sem sheet
    import("./spriteGen.js").then((m) => m.generateAllSprites());
  }

  layout() {
    // prioriza w/h setados pelo resize (lógicos)
    if (!this.w || this.w < 32) {
      this.w = this.canvas.width / (window.devicePixelRatio || 1) || this.canvas.width;
    }
    if (!this.h || this.h < 32) {
      this.h = this.canvas.height / (window.devicePixelRatio || 1) || this.canvas.height;
    }
    if (this.boxMode) {
      // box + herói no CENTRO (visão de cima estilo Tibia)
      this.pullX = this.w / 2;
      this.pullY = this.h * 0.52;
      this.centerY = this.pullY;
      this.groundY = this.pullY + 28;
      // player ativo segue o slot da formation (hoje = tank)
      const active = this.activePartyMember();
      const pos = this.formationPos(active?.slotIndex ?? 0);
      this.playerX = pos.x;
      this.centerY = pos.y;
    } else {
      this.playerX = Math.floor(this.w * 0.28);
      this.enemyX = Math.floor(this.w * 0.72);
      this.groundY = this.h - Math.max(40, Math.floor(this.h * 0.12));
      this.centerY = this.groundY;
      this.pullX = this.playerX;
      this.pullY = this.groundY;
    }
  }

  activePartyMember() {
    if (this.party?.length) {
      return this.party.find((m) => m.isActive) || this.party[0];
    }
    return null;
  }

  /** Posição em px de um slot de formação (0=tank … 3=backline). */
  formationPos(slotIndex = 0) {
    const slot = FORMATION_SLOTS[slotIndex] || FORMATION_SLOTS[0];
    return {
      x: this.pullX + slot.dx * FORMATION_PX,
      y: this.pullY + slot.dy * FORMATION_PX * 0.78,
    };
  }

  /** Posição em px de um SQM 0–7 ao redor do TANK (pull center). */
  sqmPos(sqm) {
    const o = SQM_OFFSETS[sqm] || SQM_OFFSETS[0];
    return {
      x: this.pullX + o.dx * SQM_PX,
      y: this.pullY + o.dy * SQM_PX * 0.72,
    };
  }

  primaryEnemy() {
    if (this.enemy && this.enemy.hp > 0) return this.enemy;
    return (this.enemies || []).find((e) => e.hp > 0) || null;
  }

  enemyPos(enemy) {
    if (!enemy) return { x: this.enemyX, y: this.groundY };
    if (this.boxMode && enemy.sqm != null) {
      const p = this.sqmPos(enemy.sqm);
      return { x: p.x, y: p.y };
    }
    return { x: this.enemyX, y: this.groundY };
  }

  start() {
    if (this._running) return;
    this._running = true;
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      this.tick();
      this.draw();
    };
    loop();
  }

  stop() {
    this._running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
  }

  setPlayer(player) {
    this.player = player;
    // solo = tank no centro do pull (party-ready)
    if (player) {
      this.party = soloFormation(player).map((m) => ({
        ...m,
        isActive: true,
      }));
    } else {
      this.party = [];
    }
  }

  /**
   * Party futura (até 4). Ordena slots via assignFormationSlots.
   * @param {any[]} members — lista de players
   * @param {string|number} activeId — characterId / name do ativo
   */
  setParty(members, activeId = null) {
    const assigned = assignFormationSlots(members || []);
    this.party = assigned.map((m) => ({
      ...m,
      isActive:
        activeId != null
          ? m.player?.id === activeId ||
            m.player?.name === activeId ||
            m.player === activeId
          : m.slotIndex === 0,
    }));
    const active = this.party.find((m) => m.isActive) || this.party[0];
    this.player = active?.player || this.player;
    this.layout();
  }

  setEnemy(enemy) {
    this.enemy = enemy;
    if (enemy && !this.enemies?.length) this.enemies = enemy.hp > 0 ? [enemy] : [];
  }

  setEnemies(list) {
    this.enemies = Array.isArray(list) ? list.filter((e) => e && e.hp > 0) : [];
    this.enemy = this.enemies[0] || null;
  }

  setBoxMode(on) {
    this.boxMode = !!on;
    this.layout();
  }

  setZone(zoneId) {
    this.zoneId = zoneId || "rats";
    setBackgroundHunt(this.zoneId);
    ensureBackground(this.zoneId);
  }

  /** Eventos vindos do combate */
  play(event) {
    if (!event) return;
    const target = event.enemy || this.primaryEnemy();
    const pos = this.enemyPos(target);

    switch (event.type) {
      case "player_attack":
        this.animatePlayerAttack(event);
        break;
      case "enemy_attack":
        this.animateEnemyAttack(event);
        break;
      case "float":
        this.addFloat(event.side || "enemy", event.text, event.color, event.crit, target);
        break;
      case "heal":
        this.addFloat("player", `+${event.amount}`, "#3dd68c", false, null, "heal");
        this.burst(this.playerX, this.centerY - 40, "#3dd68c", 6);
        break;
      case "mana_potion":
        this.addFloat("player", `+${event.amount} Mana`, "#5eb8ff", false, null, "potion");
        this.burst(this.playerX, this.centerY - 40, "#5eb8ff", 8);
        break;
      case "spawn": {
        const mob = event.enemy || target;
        const p = this.enemyPos(mob);
        if (mob?.uid) this.spawnAnims[mob.uid] = { t: 0 };
        this.burst(p.x, p.y - 10, "#6a9cff", 14);
        this.burst(p.x, p.y - 20, "#ffffff", 8);
        this.burst(p.x, p.y - 14, "#ffc857", 5);
        break;
      }
      case "death":
        this.burst(pos.x, pos.y - 35, "#ffc857", 14);
        if (target?.uid) {
          if (!this.mobFx[target.uid]) this.mobFx[target.uid] = {};
          this.mobFx[target.uid].flash = 1;
        }
        break;
      case "player_hit":
        this.pFlash = 1;
        this.pShake = 8;
        if (event.dmg) this.addFloat("player", `-${event.dmg}`, "#ff8b98", false, null, "damage");
        break;
      case "enemy_hit":
        if (target?.uid) {
          if (!this.mobFx[target.uid]) this.mobFx[target.uid] = {};
          this.mobFx[target.uid].flash = 1;
          this.mobFx[target.uid].shake = 8;
        }
        this.eFlash = 1;
        this.eShake = 8;
        if (event.dmg != null) {
          this.addFloat("enemy", `-${event.dmg}`, event.crit ? "#ffc857" : "#fff", event.crit, target, "damage");
        }
        break;
      default:
        break;
    }
  }

  animatePlayerAttack(ev) {
    const style = ev.style || "melee";
    const cls = this.player ? CLASSES[this.player.classId] : null;
    const weapon = cls?.weapon || "sword";
    const target = this.primaryEnemy();
    const tp = this.enemyPos(target);
    const uid = target?.uid;

    const hitFx = () => {
      if (uid) {
        if (!this.mobFx[uid]) this.mobFx[uid] = {};
        this.mobFx[uid].flash = 1;
        this.mobFx[uid].shake = 10;
      }
      this.eFlash = 1;
      this.eShake = 10;
      if (ev.dmg != null) {
        this.addFloat("enemy", `-${ev.dmg}`, ev.crit ? "#ffc857" : "#fff", ev.crit, target, "damage");
      }
      this.burst(tp.x, tp.y - 35, ev.crit ? "#ffc857" : "#ffffff", ev.crit ? 12 : 6);
    };

    if (style === "melee" || (weapon === "sword" && style !== "ranged" && !String(style).startsWith("magic"))) {
      const dx = tp.x - this.playerX;
      this.pOffset.x = Math.sign(dx || 1) * 22;
      this.pOffset.y = (tp.y - this.centerY) * 0.15;
      this.heroAnim = { mode: "cast", t: 0, dur: 0.22 };
      this.slash = { x: tp.x - 10, y: tp.y - 30, life: 1, rot: -0.6 };
      // impacto físico
      this.spellBurst(tp.x, tp.y - 20, "magic_holy", 0.5);
      setTimeout(() => {
        this.heroAnim = { mode: "attack", t: 0, dur: 0.28 };
        this.pOffset.x = 0;
        this.pOffset.y = 0;
        hitFx();
      }, 100);
    } else if (style.startsWith("magic") || style === "heal" || weapon === "staff" || weapon === "rod") {
      const color =
        style === "magic_fire"
          ? "#ff6b35"
          : style === "magic_ice"
            ? "#7ad7ff"
            : style === "magic_earth"
              ? "#8fd3a8"
              : style === "magic_holy"
                ? "#ffe08a"
                : style === "heal"
                  ? "#3dd68c"
                  : "#b56bff";

      if (style === "heal") {
        this.burst(this.playerX, this.centerY - 40, color, 10);
        if (ev.heal) this.addFloat("player", `+${ev.heal}`, color, false, null, "heal");
        if (ev.dmg) {
          this.spawnProjectile(this.playerX, this.centerY - 45, tp.x, tp.y - 40, color, hitFx);
        }
      } else {
        // sprite cast → attack (mage fogo / druid gelo / etc.)
        this.heroAnim = { mode: "cast", t: 0, dur: 0.55 };
        const kind =
          style === "magic_ice"
            ? "ice"
            : style === "magic_fire"
              ? "fire"
              : style === "magic_earth"
                ? "earth"
                : "bolt";
        this.pOffset.x = 6;
        this.spawnProjectile(
          this.playerX + 8,
          this.centerY - 48,
          tp.x,
          tp.y - 40,
          color,
          () => {
            this.pOffset.x = 0;
            this.heroAnim = { mode: "attack", t: 0, dur: 0.35 };
            // explosão elemental no impacto
            this.spellBurst(tp.x, tp.y - 25, style, 1.2);
            if (ev.aoe) {
              const aoeColor = style === "magic_fire" ? "#ff4500"
                : style === "magic_ice" ? "#7ad7ff"
                : style === "magic_earth" ? "#5dce7a"
                : style === "magic_holy" ? "#ffe08a"
                : color;
              this.aoeCircle(tp.x, tp.y - 20, aoeColor, 65);
            }
            hitFx();
            if (uid) {
              this.mobAnim[uid] = { mode: "hurt", t: 0, dur: 0.4 };
            }
          },
          kind
        );
      }
    } else {
      // paladin / arco
      this.heroAnim = { mode: "cast", t: 0, dur: 0.35 };
      this.pOffset.x = 4;
      this.spawnProjectile(
        this.playerX + 10,
        this.centerY - 44,
        tp.x,
        tp.y - 38,
        "#ffc857",
        () => {
          this.pOffset.x = 0;
          this.heroAnim = { mode: "attack", t: 0, dur: 0.3 };
          hitFx();
        },
        "arrow"
      );
    }
  }

  animateEnemyAttack(ev) {
    const uid = ev.enemyUid;
    const mob =
      (uid && this.enemies.find((e) => e.uid === uid)) || this.primaryEnemy();
    const pos = this.enemyPos(mob);
    if (uid) {
      if (!this.mobFx[uid]) this.mobFx[uid] = {};
      this.mobFx[uid].lunge = 1;
      this.mobAnim[uid] = { mode: "attack", t: 0, dur: 0.45 };
    }
    setTimeout(() => {
      if (uid && this.mobFx[uid]) this.mobFx[uid].lunge = 0;
      this.pFlash = 1;
      this.pShake = 10;
      if (ev.dmg != null) this.addFloat("player", `-${ev.dmg}`, "#ff8b98", false, null, "damage");
      this.burst(this.playerX, this.centerY - 35, "#ff8b98", 6);
    }, 100);
    // micro lunge visual
    void pos;
  }

  spawnProjectile(x0, y0, x1, y1, color, onHit, kind = "orb") {
    this.projectiles.push({
      x: x0,
      y: y0,
      x1,
      y1,
      t: 0,
      speed: 0.08,
      color,
      onHit,
      kind,
      done: false,
    });
  }

  addFloat(side, text, color, crit = false, enemy = null, floatType = "damage") {
    let baseX = this.playerX;
    let baseY = this.centerY - 40;
    if (side !== "player") {
      const p = this.enemyPos(enemy || this.primaryEnemy());
      baseX = p.x;
      baseY = p.y - 40;
    }
    this.floats.push({
      x: baseX + (Math.random() * 20 - 10),
      y: baseY,
      text,
      color,
      crit,
      life: 1,
      vy: -0.45,
      floatType,
      scale: 0.6,
    });
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 2.5;
      this.fx.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 1,
        color,
        size: 2 + Math.random() * 2,
      });
    }
  }

  /** Efeito elemental da magia (fogo, gelo, energy, terra, holy, death). */
  spellBurst(x, y, style, power = 1) {
    const n = Math.floor(14 * power);
    let colors: string[];
    let particleSize: number;
    switch (String(style || "")) {
      case "magic_fire":
        colors = ["#ff6b35", "#ff4500", "#ffaa00", "#ffcc00", "#ff2200"];
        particleSize = 3;
        break;
      case "magic_ice":
        colors = ["#7ad7ff", "#b8ecff", "#44aadd", "#ffffff", "#88ccff"];
        particleSize = 2.5;
        break;
      case "magic_energy":
        colors = ["#5b8cff", "#aaccff", "#ffffff", "#3366ff", "#88bbff"];
        particleSize = 2;
        break;
      case "magic_earth":
        colors = ["#5dce7a", "#3daa5a", "#8fd3a8", "#2a7a3a", "#aae8c0"];
        particleSize = 3;
        break;
      case "magic_holy":
        colors = ["#ffe08a", "#ffc857", "#ffffff", "#ffda5a", "#fff8dc"];
        particleSize = 2.5;
        break;
      default:
        colors = ["#b56bff", "#d4aaff", "#ffffff", "#8a44cc", "#cc99ff"];
        particleSize = 2;
    }
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 3.5 * power;
      const c = colors[Math.floor(Math.random() * colors.length)];
      this.fx.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2,
        life: 1,
        color: c,
        size: particleSize + Math.random() * 3,
        glow: true,
      });
    }
    // círculo de expansão (onda de choque elemental)
    this.spellFx.push({
      x, y,
      radius: 8,
      maxRadius: 55 * power,
      life: 1,
      color: colors[0],
      alpha: 0.7,
    });
  }

  /** Círculo de área (AoE spell). */
  aoeCircle(x, y, color, radius = 60) {
    this.spellFx.push({
      x, y,
      radius: 4,
      maxRadius: radius,
      life: 1,
      color,
      alpha: 0.6,
      aoe: true,
    });
    // partículas internas
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * radius * 0.7;
      this.fx.push({
        x: x + Math.cos(a) * r,
        y: y + Math.sin(a) * r * 0.6,
        vx: Math.cos(a) * 1.5,
        vy: Math.sin(a) * 1.5 - 1,
        life: 1,
        color,
        size: 2 + Math.random() * 2,
        glow: true,
      });
    }
  }

  tick() {
    this.idleT += 0.05;
    this.layout();

    // spawn anims por monstro
    for (const uid of Object.keys(this.spawnAnims)) {
      const a = this.spawnAnims[uid];
      a.t += 0.05;
      if (a.t >= 1) delete this.spawnAnims[uid];
    }

    // mob fx
    for (const uid of Object.keys(this.mobFx)) {
      const m = this.mobFx[uid];
      if (m.flash) m.flash *= 0.85;
      if (m.shake) m.shake *= 0.8;
      if (m.lunge) m.lunge *= 0.75;
    }

    // suaviza offsets
    this.pOffset.x *= 0.85;
    this.pOffset.y *= 0.85;
    this.eOffset.x *= 0.85;
    this.eOffset.y *= 0.85;
    this.pFlash *= 0.85;
    this.eFlash *= 0.85;
    this.pShake *= 0.8;
    this.eShake *= 0.8;

    if (this.slash) {
      this.slash.life -= 0.12;
      this.slash.rot += 0.25;
      if (this.slash.life <= 0) this.slash = null;
    }

    // hero sprite anim
    if (this.heroAnim) {
      this.heroAnim.t += 0.05;
      if (this.heroAnim.t >= this.heroAnim.dur) this.heroAnim = null;
    }
    for (const uid of Object.keys(this.mobAnim)) {
      const a = this.mobAnim[uid];
      a.t += 0.05;
      if (a.t >= a.dur) delete this.mobAnim[uid];
    }

    for (const p of this.projectiles) {
      if (p.done) continue;
      p.t += p.speed;
      if (p.t >= 1) {
        p.t = 1;
        p.done = true;
        if (p.onHit) p.onHit();
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.done || p.t < 1.05);

    for (const f of this.floats) {
      f.y += f.vy;
      f.vy -= 0.004;
      f.life -= 0.0035;
      // Suave fade-in no começo, depois cresce até scale 1
      if (f.life > 0.7) {
        f.scale = Math.min(1, f.scale + 0.03);
      }
    }
    this.floats = this.floats.filter((f) => f.life > 0);

    for (const pt of this.fx) {
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.08;
      pt.life -= 0.04;
    }
    this.fx = this.fx.filter((p) => p.life > 0);

    // spell FX (círculos de expansão)
    for (const sf of this.spellFx) {
      sf.life -= 0.025;
      sf.radius += (sf.maxRadius - sf.radius) * 0.15;
      sf.alpha *= 0.95;
    }
    this.spellFx = this.spellFx.filter((s) => s.life > 0 && s.alpha > 0.02);
  }

  draw() {
    const ctx = this.ctx;
    const { w, h } = this;
    this.layout();
    ctx.clearRect(0, 0, w, h);

    this.drawBackground(ctx, w, h);
    this.drawGround(ctx, w, h);

    const pBob = Math.sin(this.idleT) * 2;
    const mobs = (this.enemies || []).filter((e) => e && e.hp > 0);
    // ordena por Y (profundidade)
    const drawList = mobs
      .map((e) => ({ e, pos: this.enemyPos(e) }))
      .sort((a, b) => a.pos.y - b.pos.y);

    // party positions (tank + allies)
    const partyDraw = (this.party?.length
      ? this.party
      : this.player
        ? soloFormation(this.player)
        : []
    ).map((m) => {
      const pos = this.boxMode
        ? this.formationPos(m.slotIndex)
        : { x: this.playerX, y: this.centerY };
      return { m, pos };
    });

    // shadows
    for (const { pos } of partyDraw) {
      this.drawShadow(pos.x, pos.y + 14, 28);
    }
    for (const { e, pos } of drawList) {
      this.drawShadow(pos.x, pos.y + 14, e.isBoss ? 30 : 24);
    }

    const pullY = this.pullY;

    // monstro atrás do pull
    for (const { e, pos } of drawList) {
      if (pos.y <= pullY) this.drawOneMob(ctx, e, pos, pBob);
    }

    // party: quem está “atrás” (y maior = mais perto da câmera) desenha depois
    const partySorted = [...partyDraw].sort((a, b) => a.pos.y - b.pos.y);
    for (const { m, pos } of partySorted) {
      const isActive = m.isActive || m.player === this.player;
      const bob = Math.sin(this.idleT + (m.slotIndex || 0)) * 2;
      let px = pos.x + (isActive ? this.pOffset.x : 0);
      let py = pos.y + bob + (isActive ? this.pOffset.y : 0);
      if (isActive && this.pShake) {
        px += (Math.random() - 0.5) * this.pShake;
      }
      const scale = this.boxMode
        ? isActive
          ? HERO_BOX_SCALE
          : ALLY_BOX_SCALE
        : 1;
      const flash = isActive ? this.pFlash : 0;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scale, scale);
      // aliados um pouco mais escuros (não-ativo)
      if (!isActive) ctx.globalAlpha = 0.92;
      this.drawHero(ctx, 0, 0, m.player, flash);
      ctx.restore();
    }

    // monstro na frente do pull
    for (const { e, pos } of drawList) {
      if (pos.y > pullY) this.drawOneMob(ctx, e, pos, pBob);
    }

    // slash FX
    if (this.slash) {
      ctx.save();
      ctx.globalAlpha = this.slash.life;
      ctx.translate(this.slash.x, this.slash.y);
      ctx.rotate(this.slash.rot);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, -0.8, 0.8);
      ctx.stroke();
      ctx.strokeStyle = "#ffc857";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, -0.6, 0.6);
      ctx.stroke();
      ctx.restore();
    }

    // projectiles
    for (const p of this.projectiles) {
      const x = p.x + (p.x1 - p.x) * p.t;
      const y = p.y + (p.y1 - p.y) * p.t - Math.sin(p.t * Math.PI) * 18;
      if (p.kind === "ice" || p.kind === "fire") {
        const fxSheet = getSheet(p.kind === "ice" ? "ice_fx" : "fire_fx");
        if (fxSheet) {
          const fi =
            p.t < 0.85
              ? Math.min(2, Math.floor(p.t * 3.2))
              : Math.min(5, 3 + Math.floor((p.t - 0.85) * 20));
          drawSpriteFrame(ctx, fxSheet, fi, x, y + 16, { scale: 0.85 });
        } else {
          ctx.save();
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.kind === "arrow") {
        ctx.save();
        const ang = Math.atan2(p.y1 - p.y, p.x1 - p.x);
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = p.color;
        ctx.fillRect(-8, -1.5, 16, 3);
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(2, -4);
        ctx.lineTo(2, 4);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(x - 1, y - 1, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // spell FX circles (ondas de choque / AoE)
    for (const sf of this.spellFx) {
      ctx.save();
      ctx.globalAlpha = sf.alpha * sf.life;
      ctx.strokeStyle = sf.color;
      ctx.lineWidth = sf.aoe ? 3 : 2;
      ctx.shadowColor = sf.color;
      ctx.shadowBlur = sf.aoe ? 16 : 10;
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, sf.radius, 0, Math.PI * 2);
      ctx.stroke();
      if (sf.aoe) {
        // preenchimento suave para AoE
        ctx.fillStyle = sf.color;
        ctx.globalAlpha = sf.alpha * sf.life * 0.12;
        ctx.fill();
      }
      ctx.restore();
    }

    // particles
    for (const pt of this.fx) {
      ctx.save();
      ctx.globalAlpha = pt.life;
      if (pt.glow) {
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 6;
      }
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      ctx.restore();
    }

    // floating text
    for (const f of this.floats) {
      ctx.save();
      const alpha = Math.min(1, f.life * 1.3);
      ctx.globalAlpha = alpha;
      const isPotion = f.floatType === "potion";
      const isHeal = f.floatType === "heal" || f.floatType === "potion";
      const fontSize = f.crit ? 18 : isHeal ? 15 : 14;
      ctx.font = f.crit
        ? `bold ${fontSize}px "JetBrains Mono", monospace`
        : `bold ${fontSize}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      // Sombra mais suave
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.strokeText(f.text, f.x, f.y);
      // Cor do texto com brilho
      if (isPotion) {
        // Poção: azul com glow
        ctx.shadowColor = f.color;
        ctx.shadowBlur = 8;
      } else if (f.crit) {
        ctx.shadowColor = "#ffc857";
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = f.color;
      // Aplica scale
      ctx.translate(f.x, f.y);
      ctx.scale(f.scale, f.scale);
      ctx.fillText(f.text, 0, 0);
      if (f.crit) {
        ctx.font = "bold 10px JetBrains Mono, monospace";
        ctx.fillStyle = "#ffc857";
        ctx.fillText("CRIT!", 0, -18);
      }
      ctx.restore();
    }

    // names / hp bars — party + mobs
    for (const { m, pos } of partySorted) {
      const isActive = m.isActive || m.player === this.player;
      const pl = m.player;
      const nameY = pos.y - (this.boxMode ? 120 : 90) + pBob;
      this.drawNameplate(
        pos.x + (isActive ? this.pOffset.x : 0),
        nameY,
        pl.name || "Herói",
        pl.hp,
        pl._hpMax || 100,
        isActive ? "#5b8cff" : "#8aa0c0"
      );
    }
    for (const { e, pos } of drawList) {
      this.drawNameplate(
        pos.x,
        pos.y - (e.isBoss ? 115 : 98),
        e.name,
        e.hp,
        e.hpMax,
        e.isBoss ? "#ff9f1c" : "#ff5b6e"
      );
    }
  }

  drawOneMob(ctx, e, pos, pBob) {
    const fx = this.mobFx[e.uid] || {};
    const bob = Math.sin(this.idleT + (e.sqm || 0) * 0.7) * 2;
    let ex = pos.x + (fx.shake ? (Math.random() - 0.5) * fx.shake : 0);
    let ey = pos.y + bob;
    if (fx.lunge) {
      ex += (this.playerX - pos.x) * 0.12 * fx.lunge;
      ey += (this.centerY - pos.y) * 0.12 * fx.lunge;
    }
    const flash = fx.flash || 0;
    const spawn = this.spawnAnims[e.uid];
    const baseScale = this.boxMode ? MOB_BOX_SCALE : 1;
    if (spawn) {
      const t = Math.min(1, spawn.t);
      const ease = 1 - Math.pow(1 - t, 3);
      const scale = (0.25 + ease * 0.75) * baseScale;
      const alpha = Math.min(1, t * 1.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ex, ey + 22 * (1 - ease));
      ctx.scale(scale, scale);
      this.drawMonster(ctx, 0, 0, e, flash);
      ctx.restore();
    } else if (this.boxMode) {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(baseScale, baseScale);
      this.drawMonster(ctx, 0, 0, e, flash);
      ctx.restore();
    } else {
      this.drawMonster(ctx, ex, ey, e, flash);
    }
  }

  drawBoxGrid(ctx) {
    ctx.save();
    // ring de monstro (8 SQM ao redor do tank/pull)
    ctx.strokeStyle = "rgba(106, 156, 255, 0.16)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const p = this.sqmPos(i);
      ctx.strokeRect(p.x - 38, p.y - 20, 76, 50);
    }
    // tile do tank / pull center
    ctx.strokeStyle = "rgba(93, 206, 122, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(this.pullX - 42, this.pullY - 22, 84, 54);
    // slots de party (casters atrás) — sutil, p/ futuro
    ctx.strokeStyle = "rgba(180, 140, 255, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 1; i < FORMATION_SLOTS.length; i++) {
      const p = this.formationPos(i);
      ctx.strokeRect(p.x - 28, p.y - 14, 54, 38);
    }
    ctx.restore();
  }

  drawBackground(ctx, w, h) {
    const bg = getBackgroundImage(this.zoneId);
    if (bg) {
      // cover — mapa top-down preenche a arena
      const iw = bg.naturalWidth || bg.width;
      const ih = bg.naturalHeight || bg.height;
      const scale = Math.max(w / iw, h / ih) * 1.02;
      const dw = iw * scale;
      const dh = ih * scale;
      const ox = (w - dw) / 2;
      const oy = (h - dh) / 2;
      ctx.drawImage(bg, ox, oy, dw, dh);

      // vinheta leve só nas bordas (centro limpo pro box)
      const vig = ctx.createRadialGradient(
        w / 2,
        h * 0.52,
        Math.min(w, h) * 0.28,
        w / 2,
        h * 0.52,
        Math.max(w, h) * 0.7
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(0.65, "rgba(0,0,0,0.08)");
      vig.addColorStop(1, "rgba(0,0,0,0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      return;
    }

    ensureBackground(this.zoneId);
    // fallback chão top-down simples
    ctx.fillStyle = "#3a342c";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#4a4034";
    const tile = 32;
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        if (((x / tile) + (y / tile)) % 2 === 0) {
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }
  }

  drawTree(x, ground, scale) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(-5, -32, 10, 32);
    ctx.fillStyle = "#2d6b3a";
    ctx.beginPath();
    ctx.arc(0, -44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d8a4a";
    ctx.beginPath();
    ctx.arc(-10, -36, 14, 0, Math.PI * 2);
    ctx.arc(10, -36, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawGround(ctx, w, h) {
    // top-down: chão já está no BG — sem faixa horizontal de “chão de lado”
    void ctx;
    void w;
    void h;
  }

  drawShadow(x, yOrR, rMaybe) {
    // drawShadow(x, r) legado · drawShadow(x, y, r) box mode
    const ctx = this.ctx;
    let y = this.groundY + 4;
    let r = 18;
    if (rMaybe != null) {
      y = yOrR;
      r = rMaybe;
    } else {
      r = yOrR;
    }
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawNameplate(x, y, name, hp, hpMax, color) {
    const ctx = this.ctx;
    const pct = Math.max(0, Math.min(1, hp / hpMax));
    const bw = 66;
    ctx.font = "bold 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.50)";
    ctx.fillRect(x - bw / 2 - 2, y - 14, bw + 4, 24);
    ctx.fillStyle = "#e8ecf4";
    ctx.fillText(name.length > 12 ? name.slice(0, 11) + "…" : name, x, y);
    ctx.fillStyle = "#1a1f2a";
    ctx.fillRect(x - bw / 2, y + 5, bw, 6);
    ctx.fillStyle = color;
    ctx.fillRect(x - bw / 2, y + 5, bw * pct, 6);
  }

  drawHero(ctx, x, y, player, flash) {
    const cls = CLASSES[player.classId] || CLASSES.warrior;

    // Sprites originais Ashoria por vocação
    const sid = heroSheetId(player.classId);
    if (sid) {
      const sheet = getSheet(sid);
      if (sheet) {
        let frame = idleFrameIndex(this.idleT, HERO_FRAME.idleA, HERO_FRAME.idleB);
        if (this.heroAnim?.mode === "cast") frame = HERO_FRAME.cast;
        else if (this.heroAnim?.mode === "attack") frame = HERO_FRAME.attack;
        ctx.save();
        if (flash > 0.2) ctx.filter = `brightness(${1 + flash * 2})`;
        drawSpriteFrame(ctx, sheet, frame, x, y, {
          scale: (1 / HERO_BOX_SCALE) * 1.15,
        });
        ctx.restore();
        return;
      }
      ensureSheet(sid);
    }

    const c = cls.colors;
    const s = 3; // pixel scale

    ctx.save();
    ctx.translate(x, y);
    if (flash > 0.2) {
      ctx.filter = `brightness(${1 + flash * 2})`;
    }

    // legs
    ctx.fillStyle = c.armorDark;
    ctx.fillRect(-4 * s, -6 * s, 3 * s, 6 * s);
    ctx.fillRect(1 * s, -6 * s, 3 * s, 6 * s);

    // body
    ctx.fillStyle = c.armor;
    ctx.fillRect(-5 * s, -14 * s, 10 * s, 9 * s);
    ctx.fillStyle = c.accent;
    ctx.fillRect(-2 * s, -12 * s, 4 * s, 3 * s);

    // head
    ctx.fillStyle = c.skin;
    ctx.fillRect(-3 * s, -20 * s, 6 * s, 6 * s);
    // hair
    ctx.fillStyle = c.hair;
    ctx.fillRect(-3 * s, -22 * s, 6 * s, 3 * s);
    ctx.fillRect(-4 * s, -20 * s, 1 * s, 3 * s);
    // eyes
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(-2 * s, -18 * s, 1 * s, 1 * s);
    ctx.fillRect(1 * s, -18 * s, 1 * s, 1 * s);

    // weapon by type
    this.drawWeapon(ctx, cls.weapon, c, s);

    // warrior shield
    if (cls.weapon === "sword") {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-8 * s, -13 * s, 3 * s, 7 * s);
      ctx.fillStyle = c.armorDark;
      ctx.fillRect(-7 * s, -11 * s, 1 * s, 3 * s);
    }

    ctx.restore();
  }

  drawWeapon(ctx, weapon, c, s) {
    ctx.fillStyle = c.weapon;
    if (weapon === "sword") {
      ctx.fillRect(5 * s, -18 * s, 2 * s, 12 * s);
      ctx.fillStyle = c.weaponTip;
      ctx.fillRect(5 * s, -20 * s, 2 * s, 3 * s);
      ctx.fillStyle = "#c4a35a";
      ctx.fillRect(4 * s, -8 * s, 4 * s, 2 * s);
    } else if (weapon === "staff" || weapon === "rod") {
      ctx.fillRect(5 * s, -22 * s, 2 * s, 16 * s);
      ctx.fillStyle = c.weaponTip;
      ctx.beginPath();
      ctx.arc(6 * s, -22 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(6 * s, -22 * s, 1.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (weapon === "bow") {
      ctx.strokeStyle = c.weapon;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(7 * s, -12 * s, 8 * s, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = c.weaponTip;
      ctx.beginPath();
      ctx.moveTo(7 * s, -20 * s);
      ctx.lineTo(7 * s, -4 * s);
      ctx.stroke();
    }
  }

  drawMonster(ctx, x, y, enemy, flash) {
    const tid = enemy.templateId || enemy.id;
    // Sprites originais por monstro
    const sheetId = mobSheetId(tid);
    if (sheetId) {
      const sheet = getSheet(sheetId);
      if (sheet) {
        const anim = this.mobAnim[enemy.uid];
        let frame = idleFrameIndex(
          this.idleT + (enemy.uid || 0) * 0.3,
          MOB_FRAME.idleA,
          MOB_FRAME.idleB
        );
        if (anim?.mode === "hurt") frame = MOB_FRAME.hurt;
        else if (anim?.mode === "attack") frame = MOB_FRAME.attack;
        else if (flash > 0.35) frame = MOB_FRAME.hurt;
        ctx.save();
        if (flash > 0.2) ctx.filter = `brightness(${1 + flash * 2.5})`;
        const sc = enemy.isBoss ? 1.3 : enemy.isElite ? 1.12 : 1;
        drawSpriteFrame(ctx, sheet, frame, x, y, {
          scale: (sc / MOB_BOX_SCALE) * 1.0,
          flipX: (enemy.sqm || 0) % 2 === 1,
        });
        ctx.restore();
        return;
      }
      ensureSheet(sheetId);
    }

    const pal =
      MONSTER_PALETTES[tid] ||
      MONSTER_PALETTES.rat;
    const scale = enemy.isBoss ? 1.35 : enemy.isElite ? 1.15 : 1;
    const s = 3 * scale;

    ctx.save();
    ctx.translate(x, y);
    if (flash > 0.2) ctx.filter = `brightness(${1 + flash * 2.5})`;

    const shape = enemy.shape || pal.shape;
    if (shape === "slime") {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(0, -4 * s, 8 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.dark;
      ctx.beginPath();
      ctx.ellipse(0, -2 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-3 * s, -7 * s, 2 * s, 2 * s);
      ctx.fillRect(2 * s, -7 * s, 2 * s, 2 * s);
      if (enemy.isBoss) {
        ctx.fillStyle = "#ffd700";
        ctx.fillRect(-3 * s, -12 * s, 6 * s, 2 * s);
        ctx.fillRect(-1 * s, -14 * s, 2 * s, 2 * s);
      }
    } else if (shape === "beast" || shape === "dragon") {
      ctx.fillStyle = pal.body;
      ctx.fillRect(-7 * s, -10 * s, 12 * s, 8 * s);
      ctx.fillRect(4 * s, -14 * s, 6 * s, 5 * s); // head
      ctx.fillStyle = pal.dark;
      ctx.fillRect(-8 * s, -8 * s, 4 * s, 3 * s); // tail
      ctx.fillStyle = pal.eye;
      ctx.fillRect(7 * s, -13 * s, 2 * s, 2 * s);
      if (shape === "dragon") {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(2 * s, -18 * s, 2 * s, 5 * s);
        ctx.fillRect(8 * s, -18 * s, 2 * s, 5 * s);
      }
    } else if (shape === "bat") {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.moveTo(0, -8 * s);
      ctx.lineTo(-12 * s, -14 * s);
      ctx.lineTo(-4 * s, -6 * s);
      ctx.lineTo(0, -4 * s);
      ctx.lineTo(4 * s, -6 * s);
      ctx.lineTo(12 * s, -14 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-2 * s, -8 * s, 1 * s, 1 * s);
      ctx.fillRect(1 * s, -8 * s, 1 * s, 1 * s);
    } else if (shape === "spider") {
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.arc(0, -6 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.dark;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = -0.8 + i * 0.35;
        ctx.beginPath();
        ctx.moveTo(-4 * s, -6 * s);
        ctx.lineTo(-12 * s, -6 * s - Math.sin(a) * 10 * s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4 * s, -6 * s);
        ctx.lineTo(12 * s, -6 * s - Math.sin(a) * 10 * s);
        ctx.stroke();
      }
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-2 * s, -8 * s, 1 * s, 1 * s);
      ctx.fillRect(1 * s, -8 * s, 1 * s, 1 * s);
    } else if (shape === "ghost") {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.arc(0, -10 * s, 7 * s, Math.PI, 0);
      ctx.lineTo(7 * s, -2 * s);
      ctx.lineTo(4 * s, -5 * s);
      ctx.lineTo(0, -2 * s);
      ctx.lineTo(-4 * s, -5 * s);
      ctx.lineTo(-7 * s, -2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-3 * s, -12 * s, 2 * s, 2 * s);
      ctx.fillRect(1 * s, -12 * s, 2 * s, 2 * s);
      ctx.globalAlpha = 1;
    } else {
      // humanoid / brute
      const tall = shape === "brute" ? 1.15 : 1;
      ctx.fillStyle = pal.body;
      ctx.fillRect(-4 * s, -14 * s * tall, 8 * s, 10 * s * tall);
      ctx.fillStyle = pal.dark;
      ctx.fillRect(-3 * s, -6 * s, 2 * s, 6 * s);
      ctx.fillRect(1 * s, -6 * s, 2 * s, 6 * s);
      ctx.fillStyle = pal.body;
      ctx.fillRect(-3 * s, -20 * s * tall, 6 * s, 6 * s);
      ctx.fillStyle = pal.eye;
      ctx.fillRect(-2 * s, -18 * s * tall, 1 * s, 1 * s);
      ctx.fillRect(1 * s, -18 * s * tall, 1 * s, 1 * s);
      // weapon stick
      ctx.fillStyle = "#ccc";
      ctx.fillRect(5 * s, -18 * s, 2 * s, 12 * s);
    }

    if (enemy.isElite) {
      ctx.fillStyle = "#ffc857";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★", 0, -24 * s);
    }

    ctx.restore();
  }
}

/** Preview idle do personagem na tela de criação */
export function drawClassPreview(canvas, classId, t = 0) {
  const w = canvas.width || 120;
  const h = canvas.height || 120;
  const arena = new BattleArena(canvas);
  arena.w = w;
  arena.h = h;
  const fakePlayer = {
    classId,
    name: CLASSES[classId]?.name || "?",
    hp: 100,
    _hpMax: 100,
  };
  arena.player = fakePlayer;
  arena.enemy = null;
  arena.idleT = t;
  arena.playerX = w / 2;
  arena.groundY = h - Math.max(12, Math.floor(h * 0.18));
  arena.drawBackground(arena.ctx, w, h);
  arena.drawGround(arena.ctx, w, h);
  arena.drawShadow(arena.playerX, Math.max(8, w * 0.12));
  const bob = Math.sin(t) * 2;
  // escala o boneco em canvas pequenos
  const scale = Math.min(1.15, w / 90);
  arena.ctx.save();
  arena.ctx.translate(arena.playerX, arena.groundY + bob);
  arena.ctx.scale(scale, scale);
  arena.ctx.translate(-arena.playerX, -(arena.groundY + bob));
  arena.drawHero(arena.ctx, arena.playerX, arena.groundY + bob, fakePlayer, 0);
  arena.ctx.restore();
}
