import { afterEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { CloudflareTryOnProvider } from "../src/services/cloudflare-tryon.service.js";
import { buildTryOnPrompt } from "../src/prompts/prompt-builder.js";
import { config } from "../src/config/index.js";
import { getTryOnProvider } from "../src/services/tryon-provider.js";

const settings = { accountId: "a".repeat(32), apiToken: "test-token", imageModel: "schnell", referenceModel: "@cf/black-forest-labs/flux-2-klein-9b" };
const originalProvider = config.tryOnImageProvider;
afterEach(() => { vi.unstubAllGlobals(); config.tryOnImageProvider = originalProvider; });
const makeImage = (background: string) => sharp({ create: { width: 800, height: 1200, channels: 3, background } }).png().toBuffer();

describe("Cloudflare two-reference adapter", () => {
  it("sends both images in order and the entire existing prompt unchanged", async () => {
    const model = await makeImage("red");
    const jewelry = await makeImage("blue");
    const prompt = buildTryOnPrompt({ category: "necklaces-pendants", mode: "custom-model", aspectRatio: "4:5", imageSize: "2K", background: "studio" });
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, result: { image: model.toString("base64") } })));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new CloudflareTryOnProvider(settings).generateTryOn({ modelBuffer: model, modelMime: "image/png", jewelryBuffer: jewelry, jewelryMime: "image/png", prompt, aspectRatio: "4:5" });
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toContain(settings.referenceModel);
    expect(request.body.get("prompt")).toBe(prompt);
    expect(request.body.get("width")).toBe("1024");
    expect(request.body.get("height")).toBe("1280");
    expect(request.headers["Content-Type"]).toBeUndefined();
    for (const [index, channel] of [[0, 0], [1, 2]]) {
      const file = request.body.get(`input_image_${index}`) as Blob;
      const buffer = Buffer.from(await file.arrayBuffer());
      const metadata = await sharp(buffer).metadata();
      expect(metadata.width).toBeLessThan(512);
      expect(metadata.height).toBeLessThan(512);
      const stats = await sharp(buffer).stats();
      expect(stats.channels[channel].mean).toBe(255);
    }
    expect(result.buffer).toEqual(model);
  });
  it("rejects a missing human reference without making a request", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    await expect(new CloudflareTryOnProvider(settings).generateTryOn({ jewelryBuffer: Buffer.from("x"), jewelryMime: "image/png", prompt: "test" })).rejects.toThrow("both");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("does not silently switch to Gemini when Cloudflare fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("private response", { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);
    const image = await makeImage("red");
    await expect(new CloudflareTryOnProvider(settings).generateTryOn({ modelBuffer: image, jewelryBuffer: image, jewelryMime: "image/png", prompt: "test" })).rejects.toThrow("HTTP 403");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("routes custom-model to Cloudflare but keeps product-only on Gemini", () => {
    config.tryOnImageProvider = "cloudflare";
    expect(getTryOnProvider("custom-model").name).toBe("cloudflare");
    expect(getTryOnProvider("ai-model").name).toBe("gemini");
  });
  it("preserves the original Gemini path when configured", () => {
    config.tryOnImageProvider = "gemini";
    expect(getTryOnProvider("custom-model").name).toBe("gemini");
  });
});
