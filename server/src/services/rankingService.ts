// Ranking: lê o jogo salvo de todas as contas e guarda as listas prontas por 15 minutos.
import type { ClassId } from "../../../shared/catalog.js";
import { buildBoards, readBoard, type BoardId, type Boards, type RankingResponse } from "../../../shared/ranking.js";
import { upgrade } from "../../../shared/upgrade.js";
import { getDb } from "../db/database.js";

/** Refazer as listas lê todas as contas, e o servidor não atende ninguém enquanto isso. */
const FRESH_MS = 15 * 60_000;

let boards: Boards | null = null;
let builtAt = 0;

function* savedGames() {
  const rows = getDb().prepare("SELECT user_id, state_json FROM games").iterate() as IterableIterator<{ user_id: number; state_json: string }>;
  for (const row of rows) {
    try {
      yield { userId: row.user_id, state: upgrade(JSON.parse(row.state_json)) };
    } catch (err) {
      console.error(`[ranking] jogo da conta ${row.user_id} ficou de fora:`, err); // um save estragado não pode derrubar o ranking de todos
    }
  }
}

/** Esquece as listas prontas. Só para testes. */
export function forgetBoards(): void {
  boards = null;
}

export function readRanking(userId: number, board: BoardId, cls: ClassId | null): RankingResponse {
  const now = performance.now();
  if (!boards || now - builtAt >= FRESH_MS) {
    boards = buildBoards(savedGames());
    builtAt = now;
  }
  return { ok: true, ...readBoard(boards, board, userId, cls) };
}
