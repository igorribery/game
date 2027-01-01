// Quem sai do time para o novo herói entrar.
import { CLASSES, type ClassId } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { guards, heroIn } from "./classes.js";
import { byId, onAction, paint } from "./dom.js";
import { elementTag, openDialog, portrait, button, tags } from "./ui.js";

let listening = false;

/** Mostra os três do time. Um clique escolhe e fecha; fechar sem escolher devolve nulo. */
export function askSwap(view: GameView, incoming: ClassId): Promise<ClassId | null> {
  const dialog = byId<HTMLDialogElement>("swap");
  if (!listening) onAction(dialog, (_action, { cls }) => dialog.close(cls));
  listening = true;
  byId("swap-title").textContent = `Quem sai para o ${CLASSES[incoming].name} entrar?`;
  paint(byId("swap-body"), `${view.team.map((cls) => button(`${portrait(cls)}<span><b>${CLASSES[cls].name}</b><small>Nível ${heroIn(view, cls)!.level} · Protege de ${elementTag(guards(cls))}</small></span>`, `out-${cls}`, "out", { wide: true, attrs: `type="button" data-cls="${cls}"` })).join("")}
    ${view.activity === "dungeon" && !view.hunt.challenge ? tags("A onda recomeça", "Quem fica mantém a vida", "Quem entra espera a recarga") : ""}`);
  openDialog(dialog);
  return new Promise((resolve) => dialog.addEventListener("close", () => resolve((dialog.returnValue || null) as ClassId | null), { once: true }));
}
