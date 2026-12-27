// Quadro ao lado da vila: o rei e o grupo.
import { xpToNext } from "../../../shared/balance.js";
import { CLASSES } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { paint } from "./dom.js";
import { teamOf } from "./live.js";
import { bar, portrait } from "./ui.js";
import { busyAt, workLine } from "./workshop.js";

export function renderGroup(root: HTMLElement, view: GameView): void {
  const { look, name } = view.ruler!;
  const place = busyAt(view);
  paint(root, `<button data-key="group-ruler" data-do="open" data-screen="${place ?? view.work.place}">${portrait(look)}<span><b>${name}</b><small class="mut">${workLine(view)}</small>${place ? bar(0, "--gold", "data-progress") : ""}</span></button>
    <h3>Seu time</h3>${teamOf(view).map(({ cls, level, xp }) => `<button data-key="group-${cls}" data-do="open" data-screen="heroes" data-cls="${cls}">${portrait(cls)}
      <span><b>${CLASSES[cls].name}</b><small class="mut">Nível ${level}</small>${bar(xp / xpToNext(level), "--xp")}</span></button>`).join("")}`);
}
