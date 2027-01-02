import { Router } from "express";
import { isBoard, isClass } from "../../../shared/ranking.js";
import { requireAuth } from "../middleware/auth.js";
import { readRanking } from "../services/rankingService.js";
import { asyncHandler, HttpError } from "../utils/errors.js";

const router = Router();
router.use(requireAuth);

router.get("/", asyncHandler(async (req, res) => {
  const { board, cls } = req.query;
  if (!isBoard(board) || (cls !== undefined && !isClass(cls))) throw new HttpError(400, "Ranking desconhecido.");
  res.json(readRanking(req.user!.id, board, cls ?? null));
}));

export default router;
