/**
 * Fases / zonas do mundo.
 * Cada zona tem range de monstro, nível recomendado e boss no fim do "wave cycle".
 */
export const ZONES = [
  {
    id: "forest",
    name: "Floresta Verde",
    index: 1,
    reqLevel: 1,
    monsterLevel: 1,
    icon: "🌲",
    monsters: ["slime", "wolf", "goblin", "bat"],
    boss: "boss_slime_king",
    bossEvery: 10,
    description: "Início da jornada. Slimes e lobos espreitam entre as árvores.",
  },
  {
    id: "caves",
    name: "Cavernas Úmidas",
    index: 2,
    reqLevel: 5,
    monsterLevel: 5,
    icon: "🕳️",
    monsters: ["bat", "spider", "goblin", "skeleton"],
    boss: "boss_forest",
    bossEvery: 12,
    description: "Escuridão e teias. Itens incomuns começam a aparecer com mais frequência.",
  },
  {
    id: "crypt",
    name: "Cripta Esquecida",
    index: 3,
    reqLevel: 10,
    monsterLevel: 10,
    icon: "⚰️",
    monsters: ["skeleton", "wraith", "spider", "orc"],
    boss: "boss_crypt",
    bossEvery: 12,
    description: "Mortos-vivos e espectros. Bom farm de épicos.",
  },
  {
    id: "ruins",
    name: "Ruínas Antigas",
    index: 4,
    reqLevel: 16,
    monsterLevel: 16,
    icon: "🏛️",
    monsters: ["orc", "golem", "wraith", "skeleton"],
    boss: "boss_crypt",
    bossEvery: 14,
    description: "Golems e orcs protegem relíquias. Loot de nível alto.",
  },
  {
    id: "volcano",
    name: "Monte de Magma",
    index: 5,
    reqLevel: 22,
    monsterLevel: 22,
    icon: "🌋",
    monsters: ["dragonkin", "golem", "orc", "wraith"],
    boss: "boss_volcano",
    bossEvery: 14,
    description: "Calor extremo. Dragonkin dropam materiais raros.",
  },
  {
    id: "void",
    name: "Fenda do Vazio",
    index: 6,
    reqLevel: 30,
    monsterLevel: 30,
    icon: "🌌",
    monsters: ["dragonkin", "wraith", "golem"],
    boss: "boss_void",
    bossEvery: 15,
    description: "O fim do mapa atual. Míticos são possíveis aqui. (ideia: expansão depois)",
  },
];

export function getZone(id) {
  return ZONES.find((z) => z.id === id) || ZONES[0];
}

export function zoneUnlocked(zone, playerLevel, highestZoneIndex) {
  // Desbloqueia se level ok E (é a 1ª ou a anterior já foi alcançada)
  if (playerLevel < zone.reqLevel) return false;
  if (zone.index === 1) return true;
  return highestZoneIndex >= zone.index - 1;
}
