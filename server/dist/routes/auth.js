import { Router } from "express";
import { asyncHandler } from "../utils/errors.js";
import { validateLogin, validateRegister } from "../utils/validate.js";
import * as userService from "../services/userService.js";
import { requireAuth } from "../middleware/auth.js";
const router = Router();
router.post("/register", asyncHandler(async (req, res) => {
    const data = validateRegister(req.body);
    const result = userService.registerUser(data);
    res.status(201).json({
        ok: true,
        message: "Conta criada com sucesso",
        ...result,
    });
}));
router.post("/login", asyncHandler(async (req, res) => {
    const data = validateLogin(req.body);
    const result = userService.loginUser(data);
    res.json({
        ok: true,
        message: "Login ok",
        ...result,
    });
}));
router.get("/me", requireAuth, asyncHandler(async (req, res) => {
    res.json({ ok: true, user: req.user });
}));
export default router;
//# sourceMappingURL=auth.js.map