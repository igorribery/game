// Tela Masmorras: os cartões à esquerda e a ficha da escolhida à direita.
import { huntById, type HuntId, type HuntType } from "../../../shared/dungeons.js";
import { paintParts } from "./dom.js";
import { dungeonCards, typeFilters } from "./dungeon-cards.js";
import { bossPanel, choiceShown, dungeonBanner, enterRow, floorOf, floorPanel } from "./dungeon-sheet.js";
import { kindsOn, type Kind } from "./creatures.js";
import { showDrops } from "./drops.js";
import { backdrop, hurryBackdrop } from "./foes.js";
import { orderHunt, pickFloor } from "./hunts.js";
import { goTo } from "./nav.js";
import { useSupply } from "./supply-use.js";
import { screenTitle, send, type Tab } from "./ui.js";

/** Masmorra aberta na ficha. Nulo: a atual. */
let viewed: HuntId | null = null;
/** Tipo mostrado na lista. Nulo: todos. */
let filter: HuntType | null = null;
/** Criatura aberta na ficha. */
let creature: Kind = "common";

/** Pedida de outra tela: a próxima abertura mostra esta masmorra, ou o boss dela. */
let asked: { id: HuntId; boss: boolean } | null = null;

/** Volta a ficha para a masmorra atual, ou para a pedida. */
export function resetGate(): void {
  viewed = asked?.id ?? null;
  filter = null;
  creature = "common";
  pickFloor(asked?.boss ? "boss" : null);
  asked = null;
}

function openAt(id: HuntId, boss: boolean): void {
  asked = { id, boss };
  goTo("gate");
}
/** Abre a tela já nesta masmorra, ou no boss dela. */
export const openGate = (id: HuntId): void => openAt(id, false);
export const openGateBoss = (id: HuntId): void => openAt(id, true);

const FRAME = `<section class="box"><header>${screenTitle("Masmorras")}<div class="rail" role="group" aria-label="Tipo de masmorra" data-part="filters"></div></header><div class="levels" data-part="cards"></div></section>
  <section class="box sheet"><div data-part="banner"></div><div class="fill" data-part="body"></div><div class="enter" data-part="enter"></div></section>`;

export const gateTab: Tab = {
  layout: "gate",
  render(root, store) {
    const view = store.view!;
    const hunt = huntById(viewed ?? (view.hunt.summon?.back ?? view.hunt).id);
    const choice = choiceShown(hunt, view), floor = floorOf(choice);
    hurryBackdrop(hunt.id);
    paintParts(root, FRAME, {
      filters: typeFilters(filter),
      cards: dungeonCards(view, hunt.id, filter),
      banner: `<div class="banner" style="${backdrop(hunt.id)}">${dungeonBanner(hunt, view, choice)}</div>`,
      body: `<div class="in" tabindex="0" role="group" aria-label="Criaturas, elementos e loot" data-key="sheet" data-scroll="sheet-${hunt.id}">${choice === "boss" ? bossPanel(hunt, view) : floorPanel(hunt, floor, view, creature)}</div>`,
      enter: enterRow(hunt, view, choice),
    });
  },
  async handle(action, data, store) {
    if (useSupply(store.view!, action, data)) return;
    if (action === "filter") filter = (data.type || null) as HuntType | null;
    else if (action === "creature") creature = data.kind as Kind;
    else if (action === "chest") {
      const view = store.view!, hunt = huntById(viewed ?? view.hunt.id), shown = choiceShown(hunt, view), floor = floorOf(shown);
      // Sem a criatura escolhida no andar, a ficha mostra a primeira.
      showDrops(hunt, floor, view, shown === "boss" ? "boss" : kindsOn(hunt, floor).includes(creature) ? creature : kindsOn(hunt, floor)[0]);
    } else if (action === "view") {
      viewed = data.id as HuntId;
      creature = "common";
      pickFloor(null);
      return { focus: ["[data-main]"], reveal: ".sheet" };
    } else if (action === "floor") pickFloor(Number(data.floor));
    else if (action === "boss") pickFloor("boss");
    else if (action === "auto-elixir") await send(store, "/elixir", { on: data.on === "true" });
    else if (action === "watch" || (action === "enter" && (await orderHunt("enter", data, store))) || (action === "challenge" && (await orderHunt("boss", data, store)))) goTo("battle");
  },
};
