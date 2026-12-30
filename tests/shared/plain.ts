// Conta sem nenhum bônus da vila, para os testes que medem as fórmulas de base. O bônus dos prédios é medido em buildings.test.ts.
import { BUILDING_IDS, type Buildings } from "../../shared/buildings.js";
import { newGame as realGame } from "../../shared/state.js";

export const newGame: typeof realGame = (...args) => ({ ...realGame(...args), buildings: Object.fromEntries(BUILDING_IDS.map((id) => [id, 0])) as Buildings });
