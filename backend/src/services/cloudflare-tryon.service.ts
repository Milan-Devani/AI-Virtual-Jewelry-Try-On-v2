import sharp from "sharp";
import { config } from "../config/index.js";
import { AiProviderError, AiTimeoutError, ValidationError } from "../utils/errors.js";
import type { GenerateTryOnParams, GeneratedImageOutput, ImageGenerationProvider } from "./gemini.service.js";

export class CloudflareTryOnProvider implements ImageGenerationProvider {
  constructor(private settings = config.cloudflare) {}

  async generateTryOn(params: GenerateTryOnParams): Promise<GeneratedImageOutput> {
    if (!params.modelBuffer || !params.jewelryBuffer) {
      throw new ValidationError("Cloudflare reference try-on requires both model and jewelry images.");
    }
    if (!/^[a-f0-9]{32}$/i.test(this.settings.accountId) || !this.settings.apiToken) {
      throw new AiProviderError("Configure CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to use Cloudflare try-on.");
    }
    // Klein accepts reference images below 512x512. Preserve the originals elsewhere.
    const references = await Promise.all([params.modelBuffer, params.jewelryBuffer].map(buffer =>
      sharp(buffer).rotate().resize({ width: 511, height: 511, fit: "inside", withoutEnlargement: true }).png().toBuffer()
    ));
    const dimensions: Record<string, [number, number]> = {
      "1:1": [1024, 1024], "3:4": [768, 1024], "4:5": [1024, 1280], "16:9": [1536, 864],
    };
    const [width, height] = dimensions[params.aspectRatio || "4:5"] || dimensions["4:5"];
    const form = new FormData();
    // Deliberately no trimming, shortening, or additional prompt text.
    form.append("prompt", params.prompt);
    form.append("width", String(width));
    form.append("height", String(height));
    references.forEach((buffer, index) => {
      form.append(`input_image_${index}`, new Blob([new Uint8Array(buffer)], { type: "image/png" }), `${index === 0 ? "model" : "jewelry"}.png`);
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    try {
      const response = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${this.settings.accountId}/ai/run/${this.settings.referenceModel}`,
        { method: "POST", headers: { Authorization: `Bearer ${this.settings.apiToken}` }, body: form, signal: controller.signal }
      );
      if (!response.ok) throw new AiProviderError(`Cloudflare reference-image generation failed (HTTP ${response.status}). Check Workers AI access and quota.`);
      const data = await response.json() as { success?: boolean; result?: { image?: string } };
      if (data.success === false || !data.result?.image) throw new AiProviderError("Cloudflare returned no reference-image result.");
      const buffer = Buffer.from(data.result.image, "base64");
      const metadata = await sharp(buffer).metadata();
      if (metadata.format !== "jpeg" && metadata.format !== "png") throw new AiProviderError("Cloudflare returned an unsupported image format.");
      return { buffer, mimeType: metadata.format === "jpeg" ? "image/jpeg" : "image/png" };
    } catch (error) {
      if ((error as Error).name === "AbortError") throw new AiTimeoutError("Cloudflare reference-image generation timed out.");
      if (error instanceof AiProviderError) throw error;
      throw new AiProviderError("Cloudflare could not generate a valid reference image.");
    } finally { clearTimeout(timer); }
  }
}

export const cloudflareTryOnService = new CloudflareTryOnProvider();
