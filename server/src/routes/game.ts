import { Router, type Request } from "express";
import { CONFIRM_TIER } from "../../../shared/catalog.js";
import { equip, equipBest, fuse, melt, sell, unequip } from "../../../shared/items.js";
import { mix } from "../../../shared/mix.js";
import { isPrecious, sellMaterial } from "../../../shared/prices.js";
import { refine, refineStored } from "../../../shared/refine.js";
import { challengeBoss, crown, drinkPotion, setAbility, setAutoElixir, setAutoPotions, setFocus, setHunt, setOrder, setRepeat, setTeam, startTraining, summonBoss, type GameState } from "../../../shared/state.js";
import { buyWand, setNextWand, setWand } from "../../../shared/wands.js";
import { build, CONFIRM_BUILDING } from "../../../shared/buildings.js";
import { openChests, openWandChest } from "../../../shared/chests.js";
import { cancelOrder, forge, order } from "../../../shared/work.js";
import { requireAuth } from "../middleware/auth.js";
import { readGame, startGame, withGame } from "../services/gameService.js";
import { acceptOffer, placeOffer, withdrawOffer } from "../services/marketService.js";
import { asyncHandler, HttpError } from "../utils/errors.js";

// Os campos chegam sem confiança: cada regra em shared/ confere o que recebe.
type Body = Record<string, any>;
type Action = (state: GameState, body: Body, now: number, userId: number) => unknown;

const actions: Record<string, Action> = {
  ruler: (state, { look, name }) => crown(state, look, name),
  team: (state, { team }, now) => setTeam(state, team, now),
  order: (state, { order: heroes }, now) => setOrder(state, heroes, now),
  tally: (state) => {
    delete state.tally;
  },
  focus: (state, { cls, skill }) => setFocus(state, cls, skill),
  ability: (state, { cls, slot, ability }) => setAbility(state, cls, slot, ability),
  hunt: (state, { id, floor, locked }, now) => setHunt(state, id, floor, locked, now),
  boss: (state, { id, repeat }, now) => challengeBoss(state, id, now, repeat),
  repeat: (state, { on }) => setRepeat(state, on),
  summon: (state, { boss, difficulty }, now) => summonBoss(state, boss, difficulty, now),
  train: (state, _body, now) => startTraining(state, now),
  equip: (state, { best, cls, kind, tier, plus }) => (best === true ? equipBest(state) : equip(state, cls, kind, tier, plus)),
  unequip: (state, { cls, slot }) => unequip(state, cls, slot),
  forge: (state, { kind, tier, count }) => forge(state, { kind, tier, count }),
  // Só os campos conhecidos entram na fila, que fica gravada no save.
  brew: (state, { grade, potion, count }) => order(state, potion === undefined ? { grade, count } : { potion, count }),
  drink: (state, { cls, potion }) => drinkPotion(state, cls, potion),
  auto: (state, { cls, on }) => setAutoPotions(state, cls, on),
  elixir: (state, { on }) => setAutoElixir(state, on),
  cancel: (state, { index, grade, potion }) => cancelOrder(state, index, potion === undefined ? { grade, count: 1 } : { potion, count: 1 }),
  buy: (state, { skill, size, count }) => buyWand(state, skill, size, count),
  wand: (state, { cls, skill }) => setWand(state, cls, skill),
  "next-wand": (state, { cls, on }) => setNextWand(state, cls, on),
  sell: confirmed((state, { kind, tier, count, plus }) => sell(state, kind, tier, count, plus)),
  "sell-material": (state, { id, count, confirm }) => {
    if (isPrecious(id)) assertConfirmed(confirm);
    return sellMaterial(state, id, count);
  },
  melt: confirmed((state, { kind, tier, count, plus }) => melt(state, kind, tier, count, plus)),
  fuse: confirmed((state, { kind, tier, boost, all }) => fuse(state, kind, tier, boost, all === true)),
  mix: confirmed((state, { tier, picks, boost, all }) => mix(state, tier, picks, boost, all === true)),
  // Com herói, a peça que ele usa; sem, uma guardada.
  refine: (state, { cls, slot, kind, tier, plus }) => (cls === undefined ? refineStored(state, { kind, tier, plus }) : refine(state, cls, slot)),
  build: (state, { id, from, confirm }) => {
    if (from >= CONFIRM_BUILDING && confirm !== true) throw new HttpError(409, "Esta obra é cara. Confirme para continuar.", { code: "confirm" });
    build(state, id, from);
  },
  open: (state, { from, level, all }) => openChests(state, { from, level, all }),
  "open-wands": (state, { size, picks }) => openWandChest(state, size, picks),
  chest: (state) => {
    state.chest = null;
  },
  offer: (state, body, now, userId) => placeOffer(userId, state, body, now),
  accept: (state, body, now, userId) => acceptOffer(userId, state, body, now),
  withdraw: (state, body, now, userId) => withdrawOffer(userId, state, body, now),
};

function assertConfirmed(confirm: unknown): void {
  if (confirm !== true) throw new HttpError(409, "Isto é valioso. Confirme para continuar.", { code: "confirm" });
}

/** Exige `confirm: true` para gastar peças valiosas. */
function confirmed(action: Action): Action {
  return (state, body, now, userId) => {
    if (body.tier >= CONFIRM_TIER || body.plus > 0) assertConfirmed(body.confirm);
    return action(state, body, now, userId);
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
  const { look, name } = req.body;
  res.json(startGame(req.user!.id, requestIdOf(req), look, name));
}));

for (const [name, action] of Object.entries(actions)) {
  router.post(`/${name}`, asyncHandler(async (req, res) => {
    res.json(withGame(req.user!.id, requestIdOf(req), (state, now) => action(state, req.body, now, req.user!.id)));
  }));
}

export default router;
