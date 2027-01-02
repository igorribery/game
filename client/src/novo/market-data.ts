// Mercado: o que já foi pedido ao servidor e quando pedir de novo.
import type { BookResponse, GoodId, MarketResponse, MineResponse } from "../../../shared/market.js";

export interface MarketReader {
  index(): Promise<MarketResponse>;
  book(good: GoodId): Promise<BookResponse>;
  mine(): Promise<MineResponse>;
}
/** Uma resposta já pedida. Sem `data`, ainda não chegou ou falhou. */
export interface Page<T> { data?: T; waiting: boolean; failed: boolean; askedAt: number }

const INDEX_MS = 30_000;
/** O livro e as ofertas da conta mudam a cada negócio. */
const TRADES_MS = 10_000;

let read: MarketReader;
/** Quem fala com o servidor (main.ts) diz como ler o mercado. */
export function setMarketReader(reader: MarketReader): void {
  read = reader;
}

let pages = new Map<string, Page<unknown>>();
export function forgetPages(): void {
  pages = new Map();
}
/** Tudo precisa ser pedido de novo. As linhas antigas ficam até as novas chegarem, e a resposta que já estava a caminho é descartada: ela pode ser de antes do negócio. */
export function stalePages(): void {
  for (const [key, { data }] of pages) pages.set(key, { data, waiting: false, failed: false, askedAt: -Infinity });
}

const pageOf = <T>(key: string): Page<T> | undefined => pages.get(key) as Page<T> | undefined;
export const indexPage = (): Page<MarketResponse> | undefined => pageOf("index");
export const minePage = (): Page<MineResponse> | undefined => pageOf("mine");
export const bookPage = (good: GoodId): Page<BookResponse> | undefined => pageOf(`book-${good}`);

/** Pede o que não existe ou passou da hora. Cada resposta fica na sua página, mesmo que o jogador já tenha trocado de item. */
async function ask(key: string, freshMs: number, reading: () => Promise<unknown>, done: () => void): Promise<void> {
  const before = pages.get(key), now = performance.now();
  if (before && (before.waiting || now - before.askedAt < freshMs)) return;
  const page: Page<unknown> = { data: before?.data, waiting: true, failed: false, askedAt: now };
  pages.set(key, page);
  try {
    page.data = await reading();
  } catch {
    page.failed = true;
  }
  page.waiting = false;
  if (pages.get(key) === page) done();
}
export const askIndex = (done: () => void): void => void ask("index", INDEX_MS, () => read.index(), done);
export const askMine = (done: () => void): void => void ask("mine", TRADES_MS, () => read.mine(), done);
export const askBook = (good: GoodId, done: () => void): void => void ask(`book-${good}`, TRADES_MS, () => read.book(good), done);
