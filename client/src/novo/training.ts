// Tela Treino: as maestrias de cada herói, o foco do treino e as armas de treino.
import { phaseOf } from "../../../shared/buildings.js";
import { CLASSES, SKILLS, type ClassId, type SkillId, type WandId } from "../../../shared/catalog.js";
import type { GameView } from "../../../shared/view.js";
import { trainedBy, trainerName } from "../../../shared/wands.js";
import { isInDungeon, type Hero } from "../../../shared/state.js";
import { heroIn } from "./classes.js";
import { paintParts } from "./dom.js";
import { emptyScene } from "./empty-scene.js";
import { trainingSkills } from "./hero-skills.js";
import { orderHunt } from "./hunts.js";
import { art } from "./icons.js";
import { goTo } from "./nav.js";
import { showCustomer } from "./shop.js";
import type { Store } from "./store.js";
import { portrait, say, screenTitle, send, type Tab, button } from "./ui.js";

const FRAME = `<section class="box"><header>${screenTitle("Treino")}<div class="row" data-part="order"></div></header>
  <div class="in"><ul class="trainers" data-scroll="trainers" data-part="heroes"></ul></div></section>`;

/** Só o time caça: quem está fora dele treina sempre. */
/** Sem ninguém treinando, o botão fica no meio do pátio e o topo some. */
const orderButton = ({ activity }: GameView): string => activity === "idle"
  ? ""
  : activity === "training"
  ? `<span>O time está treinando</span>${button(`${art("dungeon", true)}Voltar à masmorra`, "order", "return", { kind: "main" })}`
  : `<span>O time está na masmorra</span>${button("Trazer para treinar", "order", "train")}`;

const trainer = (view: GameView, hero: Hero): string =>
  `<li><div class="who">${portrait(hero.cls)}<div><b>${CLASSES[hero.cls].name}</b><small class="mut">Nível ${hero.level}</small></div></div>${trainingSkills(view, hero)}</li>`;

/** O pátio vazio: o Centro de Treinamento e os heróis à espera. */
function emptyYard(view: GameView, title: string, action = ""): string {
  const heroes = view.heroes.map(({ cls, level }) => `<li>${portrait(cls)}<b>${CLASSES[cls].name}</b><small class="mut">Nível ${level}</small></li>`).join("");
  return `<li>${emptyScene("training", phaseOf(view.buildings.training), title, `<ul>${heroes}</ul>`, action)}</li>`;
}

/** Só aparece quem está treinando agora: quem caça fica de fora. */
function trainers(view: GameView): string {
  if (view.activity === "idle") return emptyYard(view, "Ninguém está treinando", button("Começar treino", "order", "train", { kind: "main" }));
  const training = view.heroes.filter((hero) => !isInDungeon(view, hero.cls));
  return training.length ? training.map((hero) => trainer(view, hero)).join("") : emptyYard(view, "O time está na masmorra");
}

/** Clicar na maestria em foco volta a treinar todas. */
async function focusOn(store: Store, cls: ClassId, skill: SkillId): Promise<void> {
  const next = heroIn(store.view!, cls)!.focus === skill ? null : skill;
  const { name } = CLASSES[cls];
  if (await send(store, "/focus", { cls, skill: next })) say(next ? `${name} agora treina só ${SKILLS[next].name}.` : `${name} treina todas as maestrias juntas.`, "good");
}

async function trainAll(store: Store, cls: ClassId): Promise<void> {
  if (heroIn(store.view!, cls)!.focus === null) return;
  if (await send(store, "/focus", { cls, skill: null })) say(`${CLASSES[cls].name} treina todas as maestrias juntas.`, "good");
}

async function useWand(store: Store, cls: ClassId, id: WandId): Promise<void> {
  const next = heroIn(store.view!, cls)!.wand === id ? null : id;
  const { name } = CLASSES[cls];
  if (await send(store, "/wand", { cls, skill: next })) say(next ? `${name} vai treinar ${trainedBy(next).map((skill) => SKILLS[skill].name).join(" e ")} com ${trainerName(next)}.` : `${name} guardou a arma de treino com as cargas que sobraram.`, "good");
}

async function chooseNext(store: Store, cls: ClassId, on: boolean): Promise<void> {
  if (await send(store, "/next-wand", { cls, on })) say(`Quando a varinha acabar, ${CLASSES[cls].name} ${on ? "pega a próxima que tiver" : "treina todas as maestrias juntas"}.`, "good");
}

export const trainingTab: Tab = {
  layout: "training",
  render(root, store) {
    const view = store.view!;
    paintParts(root, FRAME, { order: orderButton(view), heroes: trainers(view) });
  },
  async handle(action, data, store) {
    const cls = data.cls as ClassId, skill = data.skill as SkillId;
    if (action === "focus") await focusOn(store, cls, skill);
    else if (action === "all") await trainAll(store, cls);
    else if (action === "wand") await useWand(store, cls, data.skill as WandId);
    else if (action === "next-wand") await chooseNext(store, cls, data.on === "true");
    else if (action === "shop") {
      showCustomer(cls);
      goTo("shop");
    }
    else await orderHunt(action, data, store);
  },
};
