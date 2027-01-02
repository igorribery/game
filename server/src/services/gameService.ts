// Guarda e atualiza o jogo de cada conta. O servidor é o dono do tempo, dos sorteios e do estado.
import { randomInt } from "node:crypto";
import { advance } from "../../../shared/advance.js";
import { newKingdom, newRuler, RuleError, type GameState, type Ruler } from "../../../shared/state.js";
import { upgrade } from "../../../shared/upgrade.js";
import { toView, type GameResponse } from "../../../shared/view.js";
import { getDb } from "../db/database.js";
import { HttpError } from "../utils/errors.js";
import { collectMail } from "./marketService.js";

const REMEMBERED_REQUESTS = 50;
const MAX_SEED = 2 ** 32;

let clock: () => number = Date.now;
/** Troca o relógio do servidor. Só para testes. */
export function setClock(fn: () => number): void {
  clock = fn;
}
/** A hora do servidor. */
export const now = (): number => clock();

function load(userId: number): GameState | null {
  const row = getDb().prepare("SELECT state_json FROM games WHERE user_id = ?").get(userId) as { state_json: string } | undefined;
  return row ? upgrade(JSON.parse(row.state_json)) : null;
}

function save(userId: number, state: GameState): void {
  getDb()
    .prepare(
      `INSERT INTO games (user_id, version, state_json, record, seen_at) VALUES (@userId, @version, @json, @record, @seenAt)
       ON CONFLICT(user_id) DO UPDATE SET version = @version, state_json = @json, record = @record, seen_at = @seenAt, updated_at = datetime('now')`
    )
    .run({ userId, version: state.version, json: JSON.stringify(state), record: state.record, seenAt: Math.floor(state.seenAt) });
}

/** Roda tudo ou nada, e traduz regra quebrada em resposta 400. */
function transact<T>(work: () => T): T {
  try {
    return getDb().transaction(work).immediate();
  } catch (err) {
    if (err instanceof RuleError) throw new HttpError(400, err.message, { code: err.code });
    throw err;
  }
}

/** O nome do governante é único no jogo, sem olhar maiúsculas. Chamar dentro da transação. */
function assertNameFree(userId: number, name: string): void {
  const taken = getDb().prepare("SELECT json_extract(state_json, '$.ruler.name') AS name FROM games WHERE user_id <> ?").all(userId) as { name: string | null }[];
  const wanted = name.toLocaleLowerCase("pt-BR");
  if (taken.some((other) => other.name?.toLocaleLowerCase("pt-BR") === wanted)) throw new RuleError("name", "Esse nome já está em uso.");
}

function remember(state: GameState, requestId: string): void {
  state.requests = [...state.requests, requestId].slice(-REMEMBERED_REQUESTS);
}

export function readGame(userId: number): GameResponse {
  return transact(() => {
    const now = clock();
    const state = load(userId);
    if (!state) return { ok: true, now, game: null };
    const report = advance(state, now), mail = collectMail(userId, state, now);
    save(userId, state);
    return { ok: true, now, game: toView(state), report, ...(mail.length && { mail }) };
  });
}

export function startGame(userId: number, requestId: string, look: Ruler["look"], name: string): GameResponse {
  return transact(() => {
    const now = clock();
    const existing = load(userId);
    if (existing && !existing.requests.includes(requestId)) throw new RuleError("started", "Você já começou o seu jogo.");
    const state = existing ?? newKingdom(now, randomInt(MAX_SEED), newRuler(look, name));
    if (!existing) {
      assertNameFree(userId, state.ruler!.name);
      remember(state, requestId);
      save(userId, state);
    }
    return { ok: true, now, game: toView(state) };
  });
}

/** Atualiza o tempo, aplica a ação uma única vez por `requestId` e grava. */
export function withGame<T>(userId: number, requestId: string, action: (state: GameState, now: number) => T): GameResponse {
  return transact(() => {
    const now = clock();
    const state = load(userId);
    if (!state) throw new RuleError("start", "Escolha quem governa o reino.");
    const report = advance(state, now), mail = collectMail(userId, state, now);
    const crowned = Boolean(state.ruler);
    let result: T | undefined;
    if (!state.requests.includes(requestId)) {
      result = action(state, now);
      remember(state, requestId);
    }
    if (!crowned && state.ruler) assertNameFree(userId, state.ruler.name);
    save(userId, state);
    return { ok: true, now, game: toView(state), result, report, ...(mail.length && { mail }) };
  });
}
