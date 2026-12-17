import { afterEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";
import { CloudflareImageProvider } from "../src/services/cloudflare.service.js";

const settings = { accountId: "a".repeat(32), apiToken: "test-token", imageModel: "@cf/black-forest-labs/flux-1-schnell", referenceModel: "@cf/black-forest-labs/flux-2-klein-9b" };
afterEach(() => vi.unstubAllGlobals());

describe("Cloudflare text-to-image", () => {
  it("decodes a real image and sends prompt plus four steps", async () => {
    const image = await sharp({ create: { width: 2, height: 2, channels: 3, background: "gold" } }).jpeg().toBuffer();
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, result: { image: image.toString("base64") } })));
    vi.stubGlobal("fetch", fetchMock);
    const result = await new CloudflareImageProvider(settings).generate(" gold necklace ");
    expect(result.buffer).toEqual(image);
    expect(result.mimeType).toBe("image/jpeg");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ prompt: "gold necklace", steps: 4 });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer test-token");
  });
  it("rejects missing configuration and invalid prompts before requests", async () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    await expect(new CloudflareImageProvider({ ...settings, accountId: "" }).generate("gold")).rejects.toThrow("CLOUDFLARE_ACCOUNT_ID");
    for (const prompt of ["", " ", "a".repeat(2049)]) {
      await expect(new CloudflareImageProvider(settings).generate(prompt)).rejects.toThrow("2048");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("reports HTTP errors without exposing response secrets", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret", { status: 401 })));
    await expect(new CloudflareImageProvider(settings).generate("gold")).rejects.toThrow("HTTP 401");
  });
  it.each([{ success: false }, { result: { image: "not-an-image" } }])("rejects invalid output %j", async data => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(data))));
    await expect(new CloudflareImageProvider(settings).generate("gold")).rejects.toThrow();
  });
  it("handles timeouts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError")));
    await expect(new CloudflareImageProvider(settings).generate("gold")).rejects.toThrow("timed out");
  });
});
