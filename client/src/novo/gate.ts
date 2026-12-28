// Tela Masmorras: os cartões à esquerda e a ficha da escolhida à direita.
import { huntById, type HuntId, type HuntType } from "../../../shared/dungeons.js";
import { paintParts } from "./dom.js";
import { dungeonCards, typeFilters } from "./dungeon-cards.js";
import { airNote, bossPanel, choiceShown, dungeonBanner, enterRow, floorOf, floorPanel, wingTable, type FloorTab } from "./dungeon-sheet.js";
import { backdrop } from "./foes.js";
import { orderHunt, pickFloor } from "./hunts.js";
import { goTo } from "./nav.js";
import { screenTitle, type Tab } from "./ui.js";

/** Masmorra aberta na ficha. Nulo: a atual. */
let viewed: HuntId | null = null;
/** Tipo mostrado na lista. Nulo: todos. */
let filter: HuntType | null = null;
let floorTab: FloorTab = "monsters";

/** Volta a ficha para a masmorra atual. */
export function resetGate(): void {
  viewed = filter = null;
  pickFloor(null);
}

const FRAME = `<section class="box"><header>${screenTitle("Masmorras")}<div class="row" role="group" aria-label="Tipo de masmorra" data-part="filters"></div></header><div class="levels" data-part="cards"></div></section>
  <section class="box sheet"><div data-part="banner"></div><div class="fill" data-part="body"></div><div data-part="air"></div><div class="enter" data-part="enter"></div></section>`;

export const gateTab: Tab = {
  layout: "gate",
  render(root, store) {
    const view = store.view!;
    const hunt = huntById(viewed ?? view.hunt.id);
    const choice = choiceShown(hunt, view), floor = floorOf(choice);
    paintParts(root, FRAME, {
      filters: typeFilters(filter),
      cards: dungeonCards(view, hunt.id, filter),
      banner: `<div class="banner" style="${backdrop(hunt.id)}">${dungeonBanner(hunt, view, choice)}</div>`,
      body: `<div class="in" tabindex="0" role="group" aria-label="Alas e monstros" data-key="sheet" data-scroll="sheet-${hunt.id}">${wingTable(hunt, floor, view)}${choice === "boss" ? bossPanel(hunt, view) : floorPanel(hunt, floor, floorTab)}</div>`,
      air: airNote(hunt, view, floor),
      enter: enterRow(hunt, view, choice),
    });
  },
  async handle(action, data, store) {
    if (action === "filter") filter = (data.type || null) as HuntType | null;
    else if (action === "show") floorTab = data.tab as FloorTab;
    else if (action === "view") {
      viewed = data.id as HuntId;
      pickFloor(null);
      return { focus: ["[data-main]"], reveal: ".sheet" };
    } else if (action === "floor") pickFloor(Number(data.floor));
    else if (action === "boss") pickFloor("boss");
    else if (action === "watch" || (action === "enter" && (await orderHunt("enter", data, store))) || (action === "challenge" && (await orderHunt("boss", data, store)))) goTo("battle");
  },
};
