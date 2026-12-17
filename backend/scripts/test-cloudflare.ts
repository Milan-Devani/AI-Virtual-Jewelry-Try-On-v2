import { mkdir, writeFile } from "node:fs/promises";
import { cloudflareImageService } from "../src/services/cloudflare.service.js";

try {
  const image = await cloudflareImageService.generate(
    "Ultra-realistic premium Indian jewelry photography, cinematic lighting, intricate gold details"
  );
  await mkdir("test-output", { recursive: true });
  const output = `test-output/cloudflare-sample.${image.mimeType === "image/png" ? "png" : "jpg"}`;
  await writeFile(output, image.buffer);
  console.log(`Cloudflare image generated successfully: ${output} (${image.buffer.length} bytes)`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
