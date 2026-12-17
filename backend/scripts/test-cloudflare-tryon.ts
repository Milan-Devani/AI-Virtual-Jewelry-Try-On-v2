import { readFile, mkdir, writeFile } from "node:fs/promises";
import { cloudflareTryOnService } from "../src/services/cloudflare-tryon.service.js";
import { buildTryOnPrompt } from "../src/prompts/prompt-builder.js";

const [modelPath, jewelryPath] = process.argv.slice(2);
if (!modelPath || !jewelryPath) {
  console.error("Usage: npx tsx scripts/test-cloudflare-tryon.ts <model-image> <jewelry-image>");
  process.exit(1);
}
try {
  const prompt = buildTryOnPrompt({ category: "necklaces-pendants", mode: "custom-model", background: "studio", aspectRatio: "4:5", imageSize: "2K" });
  const result = await cloudflareTryOnService.generateTryOn({
    modelBuffer: await readFile(modelPath), jewelryBuffer: await readFile(jewelryPath),
    jewelryMime: "image/png", prompt, aspectRatio: "4:5",
  });
  await mkdir("test-output", { recursive: true });
  const output = `test-output/cloudflare-tryon.${result.mimeType === "image/png" ? "png" : "jpg"}`;
  await writeFile(output, result.buffer);
  console.log(`Cloudflare two-reference generation succeeded: ${output}; unchanged prompt: ${prompt.length} characters.`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
