// Loja: vende armas de treino e compra o que cai nas masmorras. A venda fica em shop-sell.ts.
import { CLASSES, SKILLS, WAND_IDS, type ClassId, type WandId } from "../../../shared/catalog.js";
import type { Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";
import { bonusOf } from "../../../shared/buildings.js";
import { chargesOf, isRare, levelWith, POINTS_PER_CHARGE, SECONDS_PER_CHARGE, trainedBy, trainerName, WAND_SIZES, wandName, wandPrice } from "../../../shared/wands.js";
import { heroIn } from "./classes.js";
import { paintParts } from "./dom.js";
import { duration, whole } from "./format.js";
import { skillIcon } from "./hero-skills.js";
import { handleSale, renderSale, resetSale, typeSale } from "./shop-sell.js";
import { art, wandIcon } from "./icons.js";
import { goTo } from "./nav.js";
import type { Store } from "./store.js";
import { confirmed, portrait, say, screenTitle, send, toggle, type Tab, tags, button } from "./ui.js";

let selling = false;
const AMOUNTS = [1, 5, 10];
let amount = 1;
export function resetShop(): void {
  selling = false;
  amount = 1;
  resetSale();
}
/** Herói para quem a loja mostra as armas de treino. Nulo: o primeiro. */
let customer: ClassId | null = null;
export function showCustomer(cls: ClassId): void {
  customer = cls;
  selling = false;
}

const MODES = '<div class="rail" role="group" aria-label="O que fazer" data-part="modes"></div>';
const modes = (): string => toggle(!selling, "Comprar", "mode-buy", "mode") + toggle(selling, "Vender", "mode-sell", "mode", 'data-sell="1"');

const FRAME = `<section class="box"><header>${screenTitle("Loja")}${MODES}<div class="row amounts" role="group" aria-label="Quantidade por compra" data-part="amounts"></div></header>
    <div class="in">${tags("Sobe a maestria muito mais rápido na vila", "Mesmo preço por carga em todo tamanho")}
    <div class="rail customers" role="group" aria-label="Herói" data-part="customers"></div><ul class="shelves" data-part="shelves"></ul></div>
    <footer><span class="tag">Varinha não tem devolução</span>${button(`${art("attack", true)}Ir para Treino`, "to-training", "training")}</footer></section>`;

/** Nível a que cada maestria da arma chegaria com a compra. */
function outcome(view: GameView, hero: Hero, id: WandId, charges: number): string {
  const trained = trainedBy(id).map((skill) => ({ name: SKILLS[skill].name, now: hero.skills[skill]!.level, next: levelWith(hero.skills[skill]!, charges * POINTS_PER_CHARGE * (1 + bonusOf(view, "training"))) }));
  const [{ now, next }] = trained;
  if (trained.length > 1) return trained.map((one) => `${one.name} <b>${one.next}</b>`).join(", ");
  return next > now ? `Iria de ${now} para <b>${next}</b>` : `Não chega ao ${now + 1}`;
}

function offer(view: GameView, hero: Hero, id: WandId, size: number): string {
  const { name, charges } = WAND_SIZES[size];
  const price = wandPrice(id, size) * amount;
  return `<li data-wand="${id}:${size}">${wandIcon(id, size)}<div><b>${name}</b><small class="mut">${whole(charges)} cargas, ${duration(charges * SECONDS_PER_CHARGE)}</small><small>${outcome(view, hero, id, charges * amount)}</small></div>
    <div class="buy">${button(`${art("gold", true)}${whole(price)}`, `buy-${id}-${size}`, "buy", { kind: "main", size: "small", off: view.gold < price, attrs: `data-skill="${id}" data-size="${size}" aria-label="Comprar ${amount} ${wandName(id, size)} por ${whole(price)} de ouro"` })}<small class="mut">Tem ${whole(view.wands[id][size])}</small></div></li>`;
}

function shelf(view: GameView, hero: Hero, id: WandId): string {
  const charges = chargesOf(view, hero, id);
  const trained = trainedBy(id).map((skill) => `${skillIcon(skill)} ${SKILLS[skill].name} ${hero.skills[skill]!.level}`).join("<br>");
  return `<li><div><b>${trainerName(id)}</b>${isRare(id) ? ' <em class="boost">raro</em>' : ""}<small>${trained}</small><small class="mut">${charges > 0 ? `${whole(Math.ceil(charges))} cargas, ${duration(charges * SECONDS_PER_CHARGE)}` : "Sem cargas"}</small></div>
    <ul class="offers">${WAND_SIZES.map((_, size) => offer(view, hero, id, size)).join("")}</ul></li>`;
}

const customerButton = (cls: ClassId, on: boolean): string =>
  toggle(on, `${portrait(cls)}${CLASSES[cls].name}`, `customer-${cls}`, "customer", `data-cls="${cls}"`);

async function buy(store: Store, id: WandId, size: number): Promise<void> {
  const count = amount;
  const price = wandPrice(id, size) * count;
  const what = `${count}× ${wandName(id, size)}`;
  // Não há devolução: a compra que leva mais da metade do ouro pede confirmação.
  if (price * 2 > store.view!.gold && !(await confirmed(`Comprar ${what} por ${whole(price)} de ouro? Varinha não tem devolução.`, "Confirmar compra"))) return;
  if (await send(store, "/buy", { skill: id, size, count })) say(`Comprou ${what}. Use em Treino.`, "good");
}

export const shopTab: Tab = {
  get layout() { return selling ? "inventory" : "shop"; },
  render(root, store) {
    const view = store.view!;
    if (selling) return renderSale(root, view, MODES, modes());
    const hero = heroIn(view, customer!) ?? view.heroes[0];
    paintParts(root, FRAME, {
      modes: modes(),
      amounts: `<span>Comprar de</span><span class="rail">${AMOUNTS.map((n) => toggle(n === amount, String(n), `amount-${n}`, "amount", `data-amount="${n}"`)).join("")}</span><span>por vez</span>`,
      customers: view.heroes.map(({ cls }) => customerButton(cls, cls === hero.cls)).join(""),
      shelves: WAND_IDS.filter((id) => CLASSES[hero.cls].skills.includes(id)).map((id) => shelf(view, hero, id)).join(""),
    });
  },
  async handle(action, data, store) {
    if (action === "mode") selling = !!data.sell;
    else if (selling) return handleSale(action, data, store);
    else if (action === "amount") amount = Number(data.amount);
    else if (action === "customer") showCustomer(data.cls as ClassId);
    else if (action === "training") goTo("training");
    else if (action === "buy") await buy(store, data.skill as WandId, Number(data.size));
  },
  input: (key, value, store) => typeSale(key, value, store.view!),
};
