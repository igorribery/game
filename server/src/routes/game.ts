import { Router, type Request } from "express";
import { CONFIRM_TIER } from "../../../shared/catalog.js";
import { equip, equipBest, fuse, melt, sell, unequip } from "../../../shared/items.js";
import { refine } from "../../../shared/refine.js";
import { challengeBoss, crown, drinkPotion, setAbility, setAutoElixir, setAutoPotions, setFocus, setHunt, setOrder, setTeam, startTraining, unlockHero, type GameState } from "../../../shared/state.js";
import { buyWand, setWand } from "../../../shared/wands.js";
import { cancelOrder, goToWork, order } from "../../../shared/work.js";
import { requireAuth } from "../middleware/auth.js";
import { readGame, startGame, withGame } from "../services/gameService.js";
import { asyncHandler, HttpError } from "../utils/errors.js";

// Os campos chegam sem confiança: cada regra em shared/ confere o que recebe.
type Body = Record<string, any>;
type Action = (state: GameState, body: Body, now: number) => unknown;

const actions: Record<string, Action> = {
  ruler: (state, { look, name }) => crown(state, look, name),
  unlock: (state, { cls }) => unlockHero(state, cls),
  team: (state, { team }, now) => setTeam(state, team, now),
  order: (state, { order: heroes }, now) => setOrder(state, heroes, now),
  tally: (state) => {
    delete state.tally;
  },
  focus: (state, { cls, skill }) => setFocus(state, cls, skill),
  ability: (state, { cls, slot, ability }) => setAbility(state, cls, slot, ability),
  hunt: (state, { id, floor, locked }, now) => setHunt(state, id, floor, locked, now),
  boss: (state, { id }, now) => challengeBoss(state, id, now),
  train: (state, _body, now) => startTraining(state, now),
  equip: (state, { best, cls, kind, tier, plus }) => (best === true ? equipBest(state) : equip(state, cls, kind, tier, plus)),
  unequip: (state, { cls, slot }) => unequip(state, cls, slot),
  // Só os campos conhecidos entram na fila, que fica gravada no save.
  forge: (state, { kind, tier, count }) => order(state, { kind, tier, count }),
  brew: (state, { grade, potion, count }) => order(state, potion === undefined ? { grade, count } : { potion, count }),
  drink: (state, { cls, potion }) => drinkPotion(state, cls, potion),
  auto: (state, { cls, on }) => setAutoPotions(state, cls, on),
  elixir: (state, { on }) => setAutoElixir(state, on),
  cancel: (state, { place, index, kind, tier, grade, potion }) =>
    cancelOrder(state, place, index, place === "forge" ? { kind, tier, count: 1 } : potion === undefined ? { grade, count: 1 } : { potion, count: 1 }),
  work: (state, { place }) => goToWork(state, place),
  buy: (state, { skill, size, count }) => buyWand(state, skill, size, count),
  wand: (state, { cls, skill }) => setWand(state, cls, skill),
  sell: confirmed((state, { kind, tier, count, plus }) => sell(state, kind, tier, count, plus)),
  melt: confirmed((state, { kind, tier, count, plus }) => melt(state, kind, tier, count, plus)),
  fuse: confirmed((state, { kind, tier, boost, all }) => fuse(state, kind, tier, boost, all === true)),
  refine: (state, { cls, slot }) => refine(state, cls, slot),
  chest: (state) => {
    state.chest = null;
  },
};

/** Exige `confirm: true` para gastar peças valiosas. */
function confirmed(action: Action): Action {
  return (state, body, now) => {
    if ((body.tier >= CONFIRM_TIER || body.plus > 0) && body.confirm !== true) {
      throw new HttpError(409, "Esta peça é valiosa. Confirme para continuar.", { code: "confirm" });
    }
    return action(state, body, now);
  };
}

function requestIdOf(req: Request): string {
  const id: unknown = req.body?.requestId;
  if (typeof id !== "string" || id.length < 8 || id.length > 64) throw new HttpError(400, "Pedido inválido.");
  return id;
}

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(async (req, res) => {
  res.json(readGame(req.user!.id));
}));

router.post("/start", asyncHandler(async (req, res) => {
  const { cls, look, name } = req.body;
  res.json(startGame(req.user!.id, requestIdOf(req), cls, look, name));
}));

for (const [name, action] of Object.entries(actions)) {
  router.post(`/${name}`, asyncHandler(async (req, res) => {
    res.json(withGame(req.user!.id, requestIdOf(req), (state, now) => action(state, req.body, now)));
  }));
}

export default router;
