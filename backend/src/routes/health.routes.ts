import { Router } from "express";
import { config } from "../config/index.js";
import { checkDatabaseHealth } from "../services/database-health.service.js";

const router = Router();

router.get("/health", async (req, res) => {
  const database = req.query.check === "database" ? await checkDatabaseHealth() : undefined;
  const healthy = database === undefined || database === "ok";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    ...(database ? { database } : {}),
    service: "JEWELAI API",
    timestamp: new Date().toISOString(),
    env: config.env,
    storage: config.storage.provider,
    model: config.gemini.imageModel,
    textToImage: { provider: "cloudflare", model: config.cloudflare.imageModel },
    referenceTryOn: {
      provider: config.tryOnImageProvider,
      model: config.tryOnImageProvider === "cloudflare" ? config.cloudflare.referenceModel : config.gemini.imageModel,
    },
  });
});

export default router;
