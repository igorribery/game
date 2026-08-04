import { Router } from "express";
import { asyncHandler } from "../utils/errors.js";
import { requireAuth } from "../middleware/auth.js";
import * as friendService from "../services/friendService.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const friends = friendService.listFriends(req.user!.id);
    res.json({ ok: true, friends });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { characterName } = req.body;
    if (!characterName || typeof characterName !== "string" || !characterName.trim()) {
      res.status(400).json({ ok: false, error: "Nome do personagem é obrigatório" });
      return;
    }
    const friend = friendService.addFriend(req.user!.id, characterName.trim());
    res.status(201).json({ ok: true, friend });
  })
);

router.delete(
  "/:friendCharacterId",
  asyncHandler(async (req, res) => {
    const result = friendService.removeFriend(
      req.user!.id,
      Number(req.params.friendCharacterId)
    );
    res.json(result);
  })
);

export default router;
