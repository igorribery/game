// Mercado, só leitura: as ofertas. Criar, aceitar e cancelar mexem no jogo e ficam em routes/game.ts.
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { now } from "../services/gameService.js";
import { readBook, readMarket, readMine } from "../services/marketService.js";
import { asyncHandler } from "../utils/errors.js";

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(async (_req, res) => { res.json(readMarket(now())); }));
router.get("/book", asyncHandler(async (req, res) => { res.json(readBook(req.user!.id, req.query.good, now())); }));
router.get("/mine", asyncHandler(async (req, res) => { res.json(readMine(req.user!.id, now())); }));

export default router;
