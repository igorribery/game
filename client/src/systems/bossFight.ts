/**
 * Boss Fight — Combate contra boss diário.
 */
import { BOSSES, RARE_EQUIPMENT, type BossDef } from "../data/bosses";
import { getFinalStats, gainXp, addToInventory, fullHeal, getVitals } from "./player";
import { rollPhysicalDamage, damageAfterMonsterDef, applyCrit } from "./formulas";
import { normalizeFighting, weaponSkillKey } from "../data/classes";
import { instantiateEquip } from "../data/items";

export function spawnBoss(bossId: string): BossDef | null {
  return BOSSES.find((b) => b.id === bossId) || null;
}

/** Tick único de boss fight — boss bate no player e player bate no boss */
export function bossFightTick(player: any, boss: BossDef, log: Function, fx: Function) {
  const stats = getFinalStats(player);
  const f = normalizeFighting(player.fighting, player.classId);
  const sk = weaponSkillKey(player);
  let skillVal = Number(f[sk] || f.melee || 10);
  if (!Number.isFinite(skillVal) || skillVal <= 0) skillVal = 10;

  const events: any[] = [];

  // Player ataca o boss (melee simplificado)
  const rolled = rollPhysicalDamage({
    weaponAtk: stats.atk || 10,
    skill: skillVal,
    level: player.level || 1,
    skillMult: 1,
    distance: sk === "distance",
  });
  let dmg = damageAfterMonsterDef(rolled.dmg, boss.def || 0);
  const critR = applyCrit(dmg, stats.critChance ?? 0, stats.critDamage ?? 0);
  dmg = Math.max(1, critR.dmg);

  if (critR.crit) log(`⚔️ Ataque CRÍTICO! -${dmg}`, "crit");
  else log(`⚔️ Ataque: -${dmg}`, "dmg");
  fx?.({ type: "player_attack", style: "melee", dmg, crit: critR.crit });

  // Boss ataca o player
  const { hpMax } = getVitals(player);
  const bossDmg = Math.max(5, Math.round((boss.atk || 50) * (0.8 + Math.random() * 0.4)));
  const armor = stats.def || 0;
  const shield = f.shielding || 10;
  const reducedDmg = Math.max(1, Math.round(bossDmg * (1 - armor / (armor + 100)) * (1 - shield / 200)));
  player.hp = Math.max(0, player.hp - reducedDmg);
  log(`${boss.icon} ${boss.name}: -${reducedDmg}`, "dmg");
  fx?.({ type: "enemy_attack", dmg: reducedDmg });

  return {
    dealt: dmg,
    taken: reducedDmg,
    bossHp: boss.hp,
  };
}

/** Boss morreu — gera loot raro */
export function bossKillLoot(player: any, boss: BossDef, log: Function) {
  const lootSell = 0;
  const lootItems: any[] = [];
  let droppedRare: any = null;

  // Tenta dropar item raro do pool do boss
  if (Math.random() < boss.dropChance) {
    const pool = RARE_EQUIPMENT.filter((e) => boss.dropPool.includes(e.id));
    if (pool.length) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const item = instantiateEquip(pick);
      const r = addToInventory(player, item);
      droppedRare = item;
      log(`⭐ ${boss.name} dropou ${item.icon} ${item.name}!${r.overflow ? " (foi pro depot)" : ""}`, "loot");
      lootItems.push({
        name: item.name,
        icon: item.icon || "📦",
        sellValue: item.sell || 0,
        count: 1,
        rare: true,
      });
    }
  }

  // Sempre dropa gold
  const [gMin, gMax] = boss.gold;
  const goldDrop = gMin + Math.floor(Math.random() * (gMax - gMin + 1));
  player.gold += goldDrop;

  // XP
  const xpResult = gainXp(player, boss.xp);

  // Boss kill não restaura HP (só small heal)
  const { hpMax } = getVitals(player);
  player.hp = Math.min(hpMax, player.hp + Math.round(hpMax * 0.15));

  fullHeal(player); // boss kill = full heal

  return {
    gold: goldDrop,
    xp: xpResult.gained ?? boss.xp,
    rawXp: boss.xp,
    lootSell,
    lootItems,
    droppedRare,
    leveled: xpResult.leveled || 0,
  };
}
