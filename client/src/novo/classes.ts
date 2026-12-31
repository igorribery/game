// O que a tela diz de cada vocação: papel e elemento que protege.
import { ELEMENT_RULES, ELEMENTS, type ClassId, type Element } from "../../../shared/catalog.js";
import { type Hero } from "../../../shared/state.js";
import type { GameView } from "../../../shared/view.js";

export const ROLES: Record<ClassId, string> = {
  warrior: "Tanque. Vai na frente, aguenta os golpes e protege o time.",
  priest: "Cura quem está mais ferido e fortalece o grupo.",
  mage: "Fogo que cai sobre a onda toda e raio que fere fundo um alvo.",
  druid: "Gelo que deixa lento e terra que atordoa, com vida de sobra.",
  warlock: "Escuridão que fere todos e devolve vida ao mais ferido.",
  archer: "Meio-elfo. Flechas em área e magia de luz. Atrasa os monstros e quebra a armadura.",
  arbalist: "O maior dano em um alvo só.",
};

/** Elemento de que a vocação protege o time. */
export const guards = (cls: ClassId): Element => (Object.keys(ELEMENTS) as Element[]).find((element) => ELEMENT_RULES[element].guardians.includes(cls))!;

export const heroIn = ({ heroes }: Pick<GameView, "heroes">, cls: ClassId): Hero | undefined => heroes.find((hero) => hero.cls === cls);
