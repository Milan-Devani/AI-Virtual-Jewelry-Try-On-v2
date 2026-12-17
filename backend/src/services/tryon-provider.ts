import { config } from "../config/index.js";
import { geminiImageService } from "./gemini.service.js";
import { cloudflareTryOnService } from "./cloudflare-tryon.service.js";

export function getTryOnProvider(mode?: string) {
  // Product-only generation keeps its existing Gemini path.
  const provider = mode !== "ai-model" && config.tryOnImageProvider === "cloudflare" ? "cloudflare" : "gemini";
  return { name: provider, service: provider === "cloudflare" ? cloudflareTryOnService : geminiImageService };
}
