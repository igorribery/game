// Mostra, em JSON, os elementos em que cada monstro aparece no jogo: como comum e como chefe.
import { HUNTS, monsterIn, wingsOf } from "../../../shared/dungeons.js";
import type { Role } from "../../../shared/waves.js";

const ROLES: readonly Role[] = ["common", "small", "brute", "shooter", "caster"];
const common: Record<string, Set<string>> = {}, boss: Record<string, Set<string>> = {};
for (const hunt of HUNTS) {
  for (const foe of wingsOf(hunt)) {
    const { monster, element } = foe;
    (boss[monster] ??= new Set()).add(element);
    for (const role of ROLES) (common[monsterIn(foe, role)] ??= new Set()).add(element);
  }
}
const plain = (sets: Record<string, Set<string>>) => Object.fromEntries(Object.entries(sets).map(([name, set]) => [name, [...set].sort()]));
console.log(JSON.stringify({ common: plain(common), boss: plain(boss) }));
