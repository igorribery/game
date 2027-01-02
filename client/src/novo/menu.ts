// Barra do alto: o menu com os ícones de cada tela, o ouro, a essência e o perfil do jogador.
import { bestLevel } from "../../../shared/state.js";
import { CLASS_IDS, MAX_TEAM } from "../../../shared/catalog.js";
import { HUNTS } from "../../../shared/dungeons.js";
import type { GameView } from "../../../shared/view.js";
import { titleOf } from "./crown.js";
import { byId, paint } from "./dom.js";
import { whole } from "./format.js";
import { art, type IconId } from "./icons.js";
import type { Screen } from "./nav.js";
import { portrait } from "./ui.js";

interface Entry {
  label: string;
  icon: IconId;
  /** Nulo: ainda não existe. */
  screen: Screen | null;
}

const MENU: readonly (readonly Entry[])[] = [
  [
    { label: "Vila", icon: "village", screen: "village" },
    { label: "Caçada", icon: "battle", screen: "battle" },
    { label: "Masmorras", icon: "dungeon", screen: "gate" },
    { label: "Chefes", icon: "boss", screen: "bosses" },
  ],
  [
    { label: "Heróis", icon: "heroes", screen: "depot" },
    { label: "Inventário", icon: "bag", screen: "inventory" },
    { label: "Treino", icon: "attack", screen: "training" },
    { label: "Forja", icon: "forge", screen: "forge" },
    { label: "Alquimia", icon: "alchemy", screen: "alchemy" },
    { label: "Construções", icon: "temple", screen: "temple" },
  ],
  [
    { label: "Loja", icon: "chest", screen: "shop" },
    { label: "Mercado", icon: "market", screen: "market" },
    { label: "Ranking", icon: "ranking", screen: "ranking" },
  ],
];

/** Nome da tela, para o título da aba do navegador. */
export const labelOf = (screen: Screen): string => MENU.flat().find((entry) => entry.screen === screen)!.label;

/** `news`: quantos baús esperam para ser abertos, no Inventário. */
const entryButton = ({ label, icon, screen }: Entry, current: Screen, news: number): string => screen
  ? `<button data-key="menu-${screen}" data-do="open" data-screen="${screen}" ${screen === current ? 'aria-current="page"' : ""}>${art(icon)}<span>${label}</span>${news ? `<b class="news" title="Baús para abrir">${whole(news)}</b>` : ""}</button>`
  : `<button disabled title="${label}, em breve" aria-label="${label}, em breve">${art(icon)}<span>${label}</span></button>`;

/** Um traço separa os grupos. */
export function renderMenu(root: HTMLElement, current: Screen, chests = 0): void {
  paint(root, MENU.map((entries) => entries.map((entry) => entryButton(entry, current, entry.screen === "inventory" ? chests : 0)).join("")).join("<i></i>"));
}

const coin = (icon: IconId, name: string, amount: number): string =>
  `<span title="${name}: ${whole(amount)}" role="img" aria-label="${name}: ${whole(amount)}">${art(icon)}${whole(amount)}</span>`;

/** O nome só aceita letras, números e espaços: o servidor recusa o resto. */
export function renderProfile({ ruler, heroes, team, slain, kills, gold, essence }: GameView): void {
  const { look, name } = ruler!;
  const title = titleOf(ruler!);
  paint(byId("purse"), coin("gold", "Ouro", gold) + coin("essence", "Essência", essence));
  const profile = byId("profile");
  profile.setAttribute("aria-label", `Perfil de ${name}`);
  profile.title = name;
  paint(profile, `${portrait(look)}<span><b>${name}</b><small class="mut">${title}</small></span>`);
  const fact = (icon: IconId, label: string, value: string) => `<div>${art(icon)}<dt>${label}</dt><dd>${value}</dd></div>`;
  paint(byId("profile-body"), `<div class="row">${portrait(look)}<div><h3>${name}</h3><p>${title} de Ashoria</p></div></div>
    <dl class="facts">${fact("floor", "Bosses vencidos", `${Object.keys(slain).length} de ${HUNTS.length}`)}${fact("kills", "Abates", whole(kills))}${fact("heroes", "Heróis", `${heroes.length} de ${CLASS_IDS.length}`)}
      ${fact("battle", "No time", `${team.length} de ${MAX_TEAM}`)}${fact("attack", "Mais forte", `Nível ${bestLevel({ heroes })}`)}</dl>`);
}
