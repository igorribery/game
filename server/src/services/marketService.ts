// Mercado: cria, aceita, cancela e vence ofertas, e entrega o que cada um ganhou.
// Tudo que muda algo roda dentro da transação de gameService.ts: ou a troca inteira vale, ou nada.
import {
  BOOK_ROWS, LOG_ROWS, canTrade, feeOf, giveGood, isSide, isValuable, MARKET_LEVEL, MAX_OFFERS, MAX_PRICE, MAX_UNITS, OFFER_MS, ownedGood, readGood, takeGood,
  type AcceptResult, type BookResponse, type Good, type GoodId, type LogRow, type Mail, type MarketResponse, type MineResponse, type MyOffer, type OfferRow, type PlaceResult, type Side,
} from "../../../shared/market.js";
import { RuleError, type GameState } from "../../../shared/state.js";
import { getDb } from "../db/database.js";
import { HttpError } from "../utils/errors.js";

interface Offer { id: number; user_id: number; name: string | null; side: Side; good: GoodId; price: number; count: number; left: number; ends_at: number }
/** O que chega do navegador, sem confiança. */
type Body = Record<string, unknown>;

const other = (side: Side): Side => (side === "sell" ? "buy" : "sell");

// ---------- conferências ----------
function goodOf(id: unknown): Good {
  const good = readGood(id);
  if (!good) throw new RuleError("good", "Isso não se negocia no mercado.");
  return good;
}

function whole(value: unknown, max: number, message: string): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > max) throw new RuleError("number", message);
  return value as number;
}

const unitsOf = (count: unknown): number => whole(count, MAX_UNITS, "Escolha uma quantidade válida.");

function assertOpen(state: GameState): void {
  if (!canTrade(state)) throw new RuleError("level", `O mercado abre com um herói no nível ${MARKET_LEVEL}.`);
}

function assertSure(good: Good, confirm: unknown): void {
  if (isValuable(good) && confirm !== true) throw new HttpError(409, "Isto é valioso. Confirme para continuar.", { code: "confirm" });
}

function assertOwned(state: GameState, good: Good, count: number): void {
  if (ownedGood(state, good) < count) throw new RuleError("count", "Você não tem tudo isso.");
}

function assertGold(state: GameState, gold: number): void {
  if (state.gold < gold) throw new RuleError("gold", "Falta ouro.");
}

// ---------- registros ----------
function log(userId: number, side: Side, what: LogRow["what"], good: GoodId, price: number, count: number, now: number): void {
  getDb().prepare("INSERT INTO market_log (user_id, side, what, good, price, count, at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(userId, side, what, good, price, count, now);
}

function post(userId: number, what: Mail["what"], good: GoodId, count: number, gold: number): void {
  getDb().prepare("INSERT INTO market_mail (user_id, what, good, count, gold) VALUES (?, ?, ?, ?, ?)").run(userId, what, good, count, gold);
}

/** Tira unidades de uma oferta. Sem nenhuma, ela sai do livro. */
function shrink(offer: Offer, count: number): void {
  if (count === offer.left) getDb().prepare("DELETE FROM market_offers WHERE id = ?").run(offer.id);
  else getDb().prepare("UPDATE market_offers SET left = left - ? WHERE id = ?").run(count, offer.id);
}

/** Troca `count` unidades de uma oferta que esperava, pelo preço dela. O dono recebe pelo correio; quem age agora, na hora. */
function trade(userId: number, state: GameState, offer: Offer, good: Good, count: number, now: number): void {
  const gold = offer.price * count;
  if (offer.side === "sell") {
    state.gold -= gold;
    giveGood(state, good, count);
    post(offer.user_id, "sold", offer.good, count, gold);
  } else {
    takeGood(state, good, count);
    state.gold += gold;
    post(offer.user_id, "bought", offer.good, count, 0);
  }
  shrink(offer, count);
  log(offer.user_id, offer.side, "traded", offer.good, offer.price, count, now);
  log(userId, other(offer.side), "traded", offer.good, offer.price, count, now);
}

// ---------- ações ----------
/** A melhor oferta do outro lado que fecha com este preço. Empate: a mais antiga. */
function bestMatch(side: Side, good: GoodId, price: number, now: number): Offer | undefined {
  const [fits, order] = side === "buy" ? ["<=", "ASC"] : [">=", "DESC"];
  return getDb().prepare(`SELECT * FROM market_offers WHERE good = ? AND side = ? AND price ${fits} ? AND ends_at > ? ORDER BY price ${order}, id ASC LIMIT 1`).get(good, other(side), price, now) as Offer | undefined;
}

function assertNotOwn(userId: number, side: Side, good: GoodId, price: number, now: number): void {
  const own = getDb().prepare(`SELECT 1 FROM market_offers WHERE user_id = ? AND good = ? AND side = ? AND price ${side === "buy" ? "<=" : ">="} ? AND ends_at > ?`).get(userId, good, other(side), price, now);
  if (own) throw new RuleError("own", "Essa oferta fecharia com outra sua. Cancele a outra antes.");
}

function assertRoom(userId: number): void {
  const { open } = getDb().prepare("SELECT COUNT(*) AS open FROM market_offers WHERE user_id = ?").get(userId) as { open: number };
  if (open >= MAX_OFFERS) throw new RuleError("limit", `Limite de ${MAX_OFFERS} ofertas abertas.`);
}

/** Cria uma oferta: paga a taxa, fecha na hora o que der e guarda o resto no livro. */
export function placeOffer(userId: number, state: GameState, body: Body, now: number): PlaceResult {
  const good = goodOf(body.good), id = body.good as GoodId;
  const { side } = body;
  if (!isSide(side)) throw new RuleError("side", "Escolha vender ou comprar.");
  const price = whole(body.price, MAX_PRICE, "Escolha um preço válido."), count = unitsOf(body.count);
  const fee = feeOf(price, count);
  assertOpen(state);
  if (side === "sell") assertSure(good, body.confirm);
  if (side === "sell") assertOwned(state, good, count);
  assertGold(state, side === "buy" ? price * count + fee : fee);
  assertNotOwn(userId, side, id, price, now);
  assertRoom(userId);
  state.gold -= fee;

  const result: PlaceResult = { traded: 0, gold: 0, left: count, fee };
  while (result.left > 0) {
    const match = bestMatch(side, id, price, now);
    if (!match) break;
    const units = Math.min(result.left, match.left);
    trade(userId, state, match, good, units, now);
    result.traded += units;
    result.gold += units * match.price;
    result.left -= units;
  }
  if (result.left > 0) {
    if (side === "buy") state.gold -= price * result.left;
    else takeGood(state, good, result.left);
    getDb().prepare("INSERT INTO market_offers (user_id, name, side, good, price, count, left, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .run(userId, body.anonymous === true ? null : state.ruler?.name ?? null, side, id, price, count, result.left, now + OFFER_MS);
  }
  return result;
}

const offerById = (id: unknown): Offer | undefined =>
  Number.isInteger(id) ? (getDb().prepare("SELECT * FROM market_offers WHERE id = ?").get(id) as Offer | undefined) : undefined;

/** Aceita uma oferta de outro jogador, inteira ou em parte. Sem taxa. */
export function acceptOffer(userId: number, state: GameState, body: Body, now: number): AcceptResult {
  const offer = offerById(body.id), count = unitsOf(body.count);
  assertOpen(state);
  if (!offer || offer.ends_at <= now) throw new RuleError("gone", "Essa oferta acabou de sair.");
  if (offer.user_id === userId) throw new RuleError("own", "Essa oferta é sua.");
  if (count > offer.left) throw new RuleError("left", `Só restam ${offer.left.toLocaleString("pt-BR")}.`);
  const good = goodOf(offer.good);
  if (offer.side === "sell") assertGold(state, offer.price * count);
  else assertSure(good, body.confirm);
  trade(userId, state, offer, good, count, now);
  return { count, gold: offer.price * count };
}

/** Cancela uma oferta do jogador e devolve o que sobrou. A taxa não volta. */
export function withdrawOffer(userId: number, state: GameState, body: Body, now: number): { left: number } {
  const offer = offerById(body.id);
  if (!offer || offer.user_id !== userId) throw new RuleError("gone", "Essa oferta acabou de sair.");
  if (offer.side === "buy") state.gold += offer.price * offer.left;
  else giveGood(state, goodOf(offer.good), offer.left);
  shrink(offer, offer.left);
  log(userId, offer.side, "cancelled", offer.good, offer.price, offer.left, now);
  return { left: offer.left };
}

// ---------- vencimento e entrega ----------
/** Encerra o que venceu, de qualquer conta, e esquece o histórico velho. */
function closeExpired(now: number): void {
  for (const offer of getDb().prepare("SELECT * FROM market_offers WHERE ends_at <= ?").all(now) as Offer[]) {
    post(offer.user_id, "expired", offer.good, offer.left, offer.side === "buy" ? offer.price * offer.left : 0);
    log(offer.user_id, offer.side, "expired", offer.good, offer.price, offer.left, offer.ends_at);
    shrink(offer, offer.left);
  }
  getDb().prepare("DELETE FROM market_log WHERE at <= ?").run(now - OFFER_MS);
}

/** Põe no jogo do dono o que o mercado guardou para ele. */
export function collectMail(userId: number, state: GameState, now: number): Mail[] {
  closeExpired(now);
  const mail = getDb().prepare("SELECT what, good, SUM(count) AS count, SUM(gold) AS gold FROM market_mail WHERE user_id = ? GROUP BY what, good, gold > 0 ORDER BY MIN(id)").all(userId) as Mail[];
  if (!mail.length) return mail;
  for (const { good, count, gold } of mail) {
    if (gold > 0) state.gold += gold;
    else giveGood(state, goodOf(good), count);
  }
  getDb().prepare("DELETE FROM market_mail WHERE user_id = ?").run(userId);
  return mail;
}

// ---------- leitura ----------
export function readMarket(now: number): MarketResponse {
  const rows = getDb().prepare("SELECT good, COUNT(*) AS offers FROM market_offers WHERE ends_at > ? GROUP BY good").all(now) as { good: GoodId; offers: number }[];
  return { ok: true, goods: Object.fromEntries(rows.map(({ good, offers }) => [good, offers])) };
}

function sideOf(userId: number, good: GoodId, side: Side, now: number): OfferRow[] {
  const rows = getDb().prepare(`SELECT id, user_id, name, price, left FROM market_offers WHERE good = ? AND side = ? AND ends_at > ? ORDER BY price ${side === "sell" ? "ASC" : "DESC"}, id ASC LIMIT ${BOOK_ROWS}`).all(good, side, now) as Offer[];
  return rows.map(({ id, user_id, name, price, left }) => ({ id, name, price, left, mine: user_id === userId }));
}

export function readBook(userId: number, good: unknown, now: number): BookResponse {
  if (!readGood(good)) throw new HttpError(400, "Isso não se negocia no mercado.");
  const id = good as GoodId, since = now - OFFER_MS;
  // Cada troca tem uma linha de cada lado: conta só a de quem vendeu.
  const traded = "FROM market_log WHERE good = ? AND at > ? AND side = 'sell' AND what = 'traded'";
  const { average } = getDb().prepare(`SELECT SUM(CAST(price AS REAL) * count) / SUM(count) AS average ${traded}`).get(id, since) as { average: number | null };
  const last = getDb().prepare(`SELECT price ${traded} ORDER BY at DESC, id DESC LIMIT 1`).get(id, since) as { price: number } | undefined;
  return { ok: true, sells: sideOf(userId, id, "sell", now), buys: sideOf(userId, id, "buy", now), average, last: last?.price ?? null };
}

export function readMine(userId: number, now: number): MineResponse {
  const offers = getDb().prepare("SELECT id, good, side, price, left, count, ends_at AS endsAt FROM market_offers WHERE user_id = ? AND ends_at > ? ORDER BY id DESC").all(userId, now) as MyOffer[];
  const rows = getDb().prepare(`SELECT good, side, what, price, count, at FROM market_log WHERE user_id = ? AND at > ? ORDER BY at DESC, id DESC LIMIT ${LOG_ROWS}`).all(userId, now - OFFER_MS) as LogRow[];
  return { ok: true, offers, log: rows };
}
