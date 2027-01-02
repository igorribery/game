// Troca de tela pedida de dentro de outra tela. Quem mostra as telas (main.ts) diz como.
import type { PlaceId } from "./village.js";

/** Telas com nome e painel: os prédios da vila, mais o Inventário, a Loja, os Chefes, o Mercado e o Ranking, que só ficam no menu. O Depósito abre a tela Heróis. */
export type RoomId = PlaceId | "inventory" | "shop" | "bosses" | "market" | "ranking";
/** Tela aberta: a vila, a luta ou um prédio. */
export type Screen = "village" | "battle" | RoomId;

let open: (screen: Screen) => void = () => {};
export function setNavigator(show: (screen: Screen) => void): void {
  open = show;
}
export const goTo = (screen: Screen): void => open(screen);
