import fs from "fs";

const p = "client/src/data/equipmentCatalog.ts";
let s = fs.readFileSync(p, "utf8");

const weights = {
  sword: 35,
  spike_sword: 50,
  hatchet: 35,
  battle_axe: 80,
  club: 25,
  morning_star: 54,
  bow: 31,
  elvish_bow: 39,
  wand_of_vortex: 19,
  wand_of_dragonbreath: 23,
  snakebit_rod: 19,
  moonlight_rod: 23,
  wooden_shield: 40,
  brass_shield: 50,
  leather_helmet: 22,
  chain_helmet: 42,
  leather_armor: 60,
  chain_armor: 100,
  leather_legs: 18,
  chain_legs: 35,
  leather_boots: 9,
  boots_of_haste: 8,
  bronze_amulet: 5,
  protection_amulet: 6,
  time_ring: 1,
  energy_ring: 1,
  exercise_sword: 10,
  exercise_bow: 10,
  exercise_rod: 10,
};

for (const [id, w] of Object.entries(weights)) {
  const re = new RegExp(`(id: "${id}",[\\s\\S]*?sell: \\d+,)`);
  s = s.replace(re, (m) => (m.includes("weight:") ? m : `${m}\n    weight: ${w},`));
}

fs.writeFileSync(p, s);
console.log("weights injected");
