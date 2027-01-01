// O time de três: quem entra e quem sai.
import { MAX_TEAM, type ClassId } from "../../../shared/catalog.js";
import { payOf } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { percent } from "./format.js";
import type { Store } from "./store.js";
import { askSwap } from "./swap.js";
import { confirmed, say, send } from "./ui.js";

/** Quantos estão no time e o que a vaga vazia custa. */
export function teamNote(view: GameView): string {
  const pay = payOf(view);
  const cut = pay < 1 ? `<span class="need">Vaga vazia: só <b>${percent(pay)}</b> do ouro e da XP</span>` : "";
  return `<span><b>${view.team.length} de ${MAX_TEAM}</b> no time</span>${cut}`;
}

export async function changeTeam(store: Store, cls: ClassId): Promise<void> {
  const view = store.view!;
  const { team } = view;
  const { activity, hunt } = view;
  const loses = hunt.summon ? "a invocação" : "a chave";
  if (activity === "dungeon" && hunt.challenge && !(await confirmed(`O time está em luta. Mudar o time agora abandona a luta e perde ${loses}. Mudar?`, "Abandonar o boss"))) return;
  let next: ClassId[];
  if (team.includes(cls)) next = team.filter((one) => one !== cls);
  else if (team.length < MAX_TEAM) next = [...team, cls];
  else {
    const out = await askSwap(view, cls);
    if (!out) return;
    next = team.map((one) => (one === out ? cls : one));
  }
  if (await send(store, "/team", { team: next })) say(activity === "dungeon" ? "Time trocado. A próxima mudança libera em 60 s." : "", "good");
}
