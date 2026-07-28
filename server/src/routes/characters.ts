import { Router } from "express";
import { asyncHandler } from "../utils/errors.js";
import { requireAuth } from "../middleware/auth.js";
import { validateCharacterCreate } from "../utils/validate.js";
import * as characterService from "../services/characterService.js";

const router = Router();

router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const characters = characterService.listCharacters(req.user!.id);
    res.json({ ok: true, characters });
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const data = validateCharacterCreate(req.body);
    const character = characterService.createCharacter(req.user!.id, data);
    res.status(201).json({ ok: true, character });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const character = characterService.getCharacter(
      req.user!.id,
      Number(req.params.id)
    );
    characterService.touchPlayed(req.user!.id, character.id);
    res.json({ ok: true, character });
  })
);

router.put(
  "/:id/save",
  asyncHandler(async (req, res) => {
    const character = characterService.saveCharacter(
      req.user!.id,
      Number(req.params.id),
      req.body
    );
    res.json({ ok: true, character, savedAt: new Date().toISOString() });
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    characterService.deleteCharacter(req.user!.id, Number(req.params.id));
    res.json({ ok: true, message: "Personagem removido" });
  })
);

export default router;
