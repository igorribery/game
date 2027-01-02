// Ranking entre as contas: nível dos heróis, as maestrias e as skills do rei. Só lê o jogo, nunca muda.
import { skillCost, xpToNext } from "./balance.js";
import { CLASS_IDS, SKILL_IDS, type ClassId, type SkillId } from "./catalog.js";
import type { GameState, Ruler, Workshop } from "./state.js";
import { workCost } from "./work.js";

const WORKSHOPS: readonly Workshop[] = ["forge", "alchemy"];
export type BoardId = "level" | SkillId | Workshop;
export const BOARD_IDS: readonly BoardId[] = ["level", ...SKILL_IDS, ...WORKSHOPS];
/** Quantas linhas cada lista mostra. */
export const RANKING_ROWS = 50;

export interface RankingRow {
  place: number;
  /** O rei ou a rainha: o herói não tem nome próprio. */
  name: string;
  look: Ruler["look"];
  /** Nulo nas skills do próprio rei. */
  cls: ClassId | null;
  level: number;
  /** Quanto já andou rumo ao próximo nível, de 0 a 1. */
  part: number;
  mine: boolean;
}

export interface RankingResponse {
  ok: true;
  rows: RankingRow[];
  /** O mais bem colocado de quem pergunta. Nulo: ele não está na lista. */
  best: RankingRow | null;
}

export type Entry = Omit<RankingRow, "place" | "mine"> & { userId: number };
export type Boards = Readonly<Record<BoardId, readonly Entry[]>>;
type Ranked = Pick<GameState, "ruler" | "heroes" | "work">;

export const isBoard = (id: unknown): id is BoardId => BOARD_IDS.includes(id as BoardId);
export const isClass = (id: unknown): id is ClassId => CLASS_IDS.includes(id as ClassId);

/** Mais nível na frente; no empate, quem está mais perto do próximo; depois, a conta mais antiga. */
const byRank = (a: Entry, b: Entry): number => b.level - a.level || b.part - a.part || a.userId - b.userId;

/** Monta todas as listas de uma vez. Vale o nível treinado: o bônus das peças fica de fora. */
export function buildBoards(games: Iterable<{ userId: number; state: Ranked }>): Boards {
  const boards = Object.fromEntries(BOARD_IDS.map((id) => [id, []])) as unknown as Record<BoardId, Entry[]>;
  for (const { userId, state: { ruler, heroes, work } } of games) {
    if (!ruler) continue;
    const who = { userId, name: ruler.name, look: ruler.look };
    for (const { cls, level, xp, skills } of heroes) {
      boards.level.push({ ...who, cls, level, part: xp / xpToNext(level) });
      for (const [id, skill] of Object.entries(skills)) boards[id as SkillId].push({ ...who, cls, level: skill.level, part: skill.points / skillCost(skill.level) });
    }
    for (const id of WORKSHOPS) boards[id].push({ ...who, cls: null, level: work.skills[id].level, part: work.skills[id].points / workCost(work.skills[id].level) });
  }
  for (const entries of Object.values(boards)) entries.sort(byRank);
  return boards;
}

/** As primeiras linhas de uma lista e o melhor lugar de quem pergunta. Com `cls`, a contagem é só dentro da vocação. */
export function readBoard(boards: Boards, board: BoardId, userId: number, cls: ClassId | null = null): Omit<RankingResponse, "ok"> {
  const entries = cls ? boards[board].filter((entry) => entry.cls === cls) : boards[board];
  const row = ({ userId: owner, ...entry }: Entry, index: number): RankingRow => ({ ...entry, place: index + 1, mine: owner === userId });
  const first = entries.findIndex((entry) => entry.userId === userId);
  return { rows: entries.slice(0, RANKING_ROWS).map(row), best: first < 0 ? null : row(entries[first], first) };
}
