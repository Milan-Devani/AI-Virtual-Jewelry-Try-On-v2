import { Router } from "express";
import { randomUUID } from "node:crypto";
import { requireAuth } from "../auth/middleware/auth.middleware.js";
import { requireActiveMembership, requireGenerationCredit } from "../membership/middleware/membership.middleware.js";
import { aiGenerationLimiter } from "../middleware/rateLimiter.js";
import { cloudflareImageService } from "../services/cloudflare.service.js";
import { getStorageProvider } from "../storage/index.js";
import { membershipService } from "../membership/membership.service.js";

export const textImageRoutes = Router();
textImageRoutes.post("/generate", requireAuth, requireActiveMembership, requireGenerationCredit, aiGenerationLimiter,
  async (req, res, next) => {
    try {
      const prompt = req.body?.prompt;
      const generated = await cloudflareImageService.generate(prompt);
      const id = randomUUID();
      const extension = generated.mimeType === "image/png" ? "png" : "jpg";
      const stored = await getStorageProvider().upload({
        key: `generated/${id}/result.${extension}`, buffer: generated.buffer,
        mimeType: generated.mimeType, isPublic: true,
      });
      const credits = await membershipService.deductCredits({
        userId: req.user!.id, amount: 1, generationId: id, outputUrl: stored.url,
        prompt: prompt.trim(), mode: "text-to-image", category: "Text to Image",
      });
      res.json({ success: true, data: { id, imageUrl: stored.url, credits } });
    } catch (error) { next(error); }
  }
);
