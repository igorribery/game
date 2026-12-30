// O time de três: quem entra, quem sai, e quem chega ao reino.
import { CLASSES, MAX_TEAM, type ClassId } from "../../../shared/catalog.js";
import { payOf } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { percent } from "./format.js";
import type { Store } from "./store.js";
import { askSwap } from "./swap.js";
import { say, send } from "./ui.js";

/** Quantos estão no time e o que a vaga vazia custa. */
export function teamNote(view: GameView): string {
  const pay = payOf(view);
  const cut = pay < 1 ? `<span class="need">Vaga vazia: só <b>${percent(pay)}</b> do ouro e da XP</span>` : "";
  return `<span><b>${view.team.length} de ${MAX_TEAM}</b> no time</span>${cut}`;
}

export async function changeTeam(store: Store, cls: ClassId): Promise<void> {
  const view = store.view!;
  const { team } = view;
  let next: ClassId[];
  if (team.includes(cls)) next = team.filter((one) => one !== cls);
  else if (team.length < MAX_TEAM) next = [...team, cls];
  else {
    const out = await askSwap(view, cls);
    if (!out) return;
    next = team.map((one) => (one === out ? cls : one));
  }
  if (await send(store, "/team", { team: next })) say("");
}

export async function callHero(store: Store, cls: ClassId): Promise<void> {
  if (await send(store, "/unlock", { cls })) say(`${CLASSES[cls].name} chegou e está treinando. Use Levar para entrar no time.`, "good");
}
