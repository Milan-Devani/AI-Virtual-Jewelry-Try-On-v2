import { config } from "../config/index.js";
import { AiProviderError, AiTimeoutError, ValidationError } from "../utils/errors.js";
import type { GeneratedImageOutput } from "./gemini.service.js";
import sharp from "sharp";

export class CloudflareImageProvider {
  constructor(private settings = config.cloudflare) {}

  async generate(prompt: string): Promise<GeneratedImageOutput> {
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 2048) {
      throw new ValidationError("Enter a prompt between 1 and 2048 characters.");
    }
    if (!/^[a-f0-9]{32}$/i.test(this.settings.accountId) || !this.settings.apiToken) {
      throw new AiProviderError("Cloudflare needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in the backend environment.");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${this.settings.accountId}/ai/run/${this.settings.imageModel}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${this.settings.apiToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: prompt.trim(), steps: 4 }),
          signal: controller.signal,
        }
      );
      // Do not echo provider responses: they may contain sensitive request data.
      if (!response.ok) throw new AiProviderError(`Cloudflare image generation failed (HTTP ${response.status}).`);
      const data = await response.json() as { success?: boolean; result?: { image?: string } };
      if (data.success === false || typeof data.result?.image !== "string" || !data.result.image) {
        throw new AiProviderError("Cloudflare returned no image.");
      }
      const buffer = Buffer.from(data.result.image, "base64");
      const metadata = await sharp(buffer).metadata();
      if (metadata.format !== "jpeg" && metadata.format !== "png") {
        throw new AiProviderError("Cloudflare returned an unsupported image format.");
      }
      return { buffer, mimeType: metadata.format === "jpeg" ? "image/jpeg" : "image/png" };
    } catch (error) {
      if ((error as Error).name === "AbortError") throw new AiTimeoutError("Cloudflare generation timed out. Please try again.");
      if (error instanceof AiProviderError) throw error;
      throw new AiProviderError("Cloudflare could not generate a valid image. Please try again.");
    } finally {
      clearTimeout(timer);
    }
  }
}

export const cloudflareImageService = new CloudflareImageProvider();
