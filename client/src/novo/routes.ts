// Endereço de cada tela. Com ele, F5 mantém a tela e os botões voltar e avançar funcionam.
import type { Screen } from "./nav.js";

const PATHS: Readonly<Record<Screen, string>> = {
  village: "/",
  battle: "/cacada",
  gate: "/masmorras",
  training: "/treino",
  depot: "/herois",
  inventory: "/inventario",
  forge: "/forja",
  alchemy: "/alquimia",
  temple: "/construcoes",
  bosses: "/chefes",
  shop: "/loja",
  market: "/mercado",
  ranking: "/ranking",
};

/** Endereços que mudaram de nome e continuam valendo. */
const OLD_PATHS: Readonly<Record<string, Screen>> = { "/templo": "temple" };

export const pathOf = (screen: Screen): string => PATHS[screen];

/** Endereço desconhecido abre a vila. */
export function screenAt(path: string): Screen {
  const clean = path.replace(/\/+$/, "") || "/";
  return (Object.keys(PATHS) as Screen[]).find((screen) => PATHS[screen] === clean) ?? OLD_PATHS[clean] ?? "village";
}
