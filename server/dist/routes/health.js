import { Router } from "express";
import { getDb } from "../db/database.js";
const router = Router();
router.get("/", (_req, res) => {
    let dbOk = false;
    try {
        getDb().prepare("SELECT 1").get();
        dbOk = true;
    }
    catch {
        dbOk = false;
    }
    res.json({
        ok: true,
        service: "ashoria-api",
        version: "0.4.0",
        db: dbOk ? "up" : "down",
        time: new Date().toISOString(),
    });
});
export default router;
//# sourceMappingURL=health.js.map