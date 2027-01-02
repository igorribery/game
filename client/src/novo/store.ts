// Conversa com o servidor: sincroniza, repete o que se perdeu e avisa a tela.
import type { Mail } from "../../../shared/market.js";
import type { Report } from "../../../shared/state.js";
import type { GameResponse, GameView } from "../../../shared/view.js";

const SYNC_MS = 15_000;
const MAX_RETRY_SECONDS = 30;

export interface GameApi {
  read(): Promise<GameResponse>;
  act(path: string, body: object): Promise<GameResponse>;
}

export interface Clock {
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
}

export type Status = "loading" | "ready" | "offline" | "signedOut";

export interface Store {
  readonly view: GameView | null;
  readonly status: Status;
  /** O que aconteceu desde a resposta anterior. Nulo quando não houve resposta. */
  readonly report: Report | null;
  /** O que o mercado entregou desde a resposta anterior. Nulo quando não chegou nada. */
  readonly mail: Mail[] | null;
  /** Relógio do servidor, em ms. */
  now(): number;
  subscribe(fn: () => void): () => void;
  sync(): Promise<void>;
  act(path: string, body: object): Promise<unknown>;
  signOut(): void;
}

interface Job {
  path: string;
  body: object;
  resolve(result: unknown): void;
  reject(err: unknown): void;
}

const statusOf = (err: any): number => err?.status ?? 0;
/** Sem resposta, servidor com problema ou pedidos demais: vale tentar de novo. */
const isTemporary = (status: number): boolean => status === 0 || status === 429 || status >= 500;

/** crypto.randomUUID só existe em https e localhost; assim funciona também no celular pela rede de casa. */
const newRequestId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export function createStore(api: GameApi, clock: Clock): Store {
  const listeners = new Set<() => void>();
  let view: GameView | null = null;
  let status: Status = "loading";
  let report: Report | null = null;
  let mail: Mail[] | null = null;
  let pending: Job | null = null;
  let running: Promise<void> | null = null;
  let timer: unknown = null;
  let failures = 0;
  let session = 0;
  let skew = 0;

  function schedule(ms: number): void {
    clock.clearTimeout(timer);
    timer = clock.setTimeout(() => void run(), ms);
  }

  function succeed(answer: GameResponse): void {
    view = answer.game;
    skew = answer.now - Date.now();
    report = answer.report ?? null;
    mail = answer.mail ?? null;
    status = "ready";
    failures = 0;
    schedule(SYNC_MS);
  }

  function fail(err: unknown, job: Job | null): void {
    report = mail = null;
    if (statusOf(err) === 401) return leave(err);
    if (job && !isTemporary(statusOf(err))) {
      pending = null;
      job.reject(err);
      status = "ready";
      failures = 0;
      return schedule(SYNC_MS);
    }
    status = "offline";
    schedule(Math.min(MAX_RETRY_SECONDS, 2 ** ++failures) * 1000);
  }

  function leave(reason: unknown): void {
    session++;
    clock.clearTimeout(timer);
    const lost = pending;
    pending = running = view = report = mail = null;
    status = "signedOut";
    lost?.reject(reason);
  }

  /** Um pedido por vez: a ação que espera, ou uma leitura. */
  async function request(): Promise<void> {
    const job = pending;
    const mine = session;
    try {
      const answer = await (job ? api.act(job.path, job.body) : api.read());
      if (mine !== session) return;
      succeed(answer);
      if (job) {
        pending = null;
        job.resolve(answer.result);
      }
    } catch (err) {
      if (mine !== session) return;
      fail(err, job);
    }
    running = null;
    if (pending && status === "ready") void run();
    listeners.forEach((fn) => fn());
  }

  const run = (): Promise<void> => (running ??= request());

  return {
    get view() { return view; },
    get status() { return status; },
    get report() { return report; },
    get mail() { return mail; },
    now: () => Date.now() + skew,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    sync: run,
    act(path, body) {
      if (status === "offline") return Promise.reject(new Error("Sem conexão. Tentando de novo…"));
      if (pending) return Promise.reject(new Error("Aguarde a ação anterior."));
      return new Promise((resolve, reject) => {
        pending = { path, body: { ...body, requestId: newRequestId() }, resolve, reject };
        void run();
      });
    },
    signOut() {
      leave(new Error("Você saiu da conta."));
      listeners.forEach((fn) => fn());
    },
  };
}
