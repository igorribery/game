// Troca de tela pedida de dentro de outra tela. Quem mostra as telas (main.ts) diz como.
import type { PlaceId } from "./village.js";

/** Telas com nome e painel: os prédios da vila e as que só ficam no menu, Heróis e Loja. */
export type RoomId = PlaceId | "heroes" | "shop";
/** Tela aberta: a vila, a luta ou um prédio. */
export type Screen = "village" | "battle" | RoomId;

let open: (screen: Screen) => void = () => {};
export function setNavigator(show: (screen: Screen) => void): void {
  open = show;
}
export const goTo = (screen: Screen): void => open(screen);
