// Contas das peças guardadas: pilhas, ordem, filtros e lugar de cada peça no boneco. Sem tela.
import { CLASS_IDS, PIECES, PLACE_IDS, placeOf, slotAt, type ClassId, type Kind, type Place, type Tier } from "../../../shared/catalog.js";

/** Peças iguais guardadas juntas. */
export interface Stack { kind: Kind; tier: Tier; owned: number }
/** Nulo: qualquer um. Os dois filtros se somam. */
export interface PieceFilter { cls: ClassId | null; place: Place | null }

/** Colunas dos dois lados do boneco, de cima para baixo. */
export const DOLL: Readonly<Record<"left" | "right", readonly Place[]>> = { left: ["helmet", "armor", "legs", "boots"], right: ["weapon", "off", "ring", "charm"] };
/** Ordem das abas e da forja, sem a mão que a arma de duas mãos ocupa. */
const TAB_ORDER: readonly Place[] = ["weapon", "helmet", "armor", "legs", "boots", "off", "ring", "charm"];
export const placesOf = (cls: ClassId, order = TAB_ORDER): Place[] => order.filter((place) => slotAt(cls, place) !== null);

export const placeIn = (kind: Kind): Place => placeOf(PIECES[kind].slot);

/** Da mais rara e de maior nível para baixo; no empate, na ordem das vocações e dos lugares. */
function byWorth(a: Stack, b: Stack): number {
  const [first, second] = [PIECES[a.kind], PIECES[b.kind]];
  return b.tier - a.tier || second.level - first.level || CLASS_IDS.indexOf(first.cls) - CLASS_IDS.indexOf(second.cls)
    || PLACE_IDS.indexOf(placeIn(a.kind)) - PLACE_IDS.indexOf(placeIn(b.kind));
}

/** As pilhas que passam no filtro, já em ordem. */
export const stacksOf = (bag: number[][], { cls, place }: PieceFilter): Stack[] =>
  bag.flatMap((tiers, kind) => tiers.map((owned, tier): Stack => ({ kind, tier: tier as Tier, owned })))
    .filter(({ kind, owned }) => owned > 0 && (!cls || PIECES[kind].cls === cls) && (!place || placeIn(kind) === place))
    .sort(byWorth);
