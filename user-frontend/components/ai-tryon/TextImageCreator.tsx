"use client";

import { useState } from "react";
import { generateTextImageApi } from "../../services/api";

export function TextImageCreator() {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setImageUrl("");
    try {
      const result = await generateTextImageApi(prompt);
      setImageUrl(result.imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image generation failed.");
    } finally { setBusy(false); }
  }

  return (
    <section className="space-y-5">
      <p className="text-sm text-[#7A736B]">Create a new image from your description with FLUX. For exact jewelry or face matching, use Upload Model or AI Model.</p>
      <form onSubmit={generate} className="space-y-3">
        <label htmlFor="text-image-prompt" className="block font-semibold">Describe your image</label>
        <textarea id="text-image-prompt" value={prompt} onChange={e => setPrompt(e.target.value)}
          required maxLength={2048} rows={5} disabled={busy}
          placeholder="Premium Indian gold necklace on a velvet display, soft studio lighting, detailed product photography"
          className="w-full rounded-xl border border-[#E4DCD0] p-4 bg-white" />
        <p className="text-xs text-[#7A736B]">{prompt.length}/2048 characters · 1 credit per generated image</p>
        <button type="submit" disabled={busy || !prompt.trim()}
          className="rounded-xl bg-[#1A1715] text-white px-5 py-3 disabled:opacity-50">
          {busy ? "Generating with Cloudflare…" : "Generate Image · Cloudflare FLUX"}
        </button>
      </form>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div aria-live="polite">{busy && <p>Creating your image. This may take up to 75 seconds.</p>}</div>
      {imageUrl && <div className="space-y-3">
        <img src={imageUrl} alt={prompt} className="w-full max-w-2xl rounded-xl" />
        <a href={imageUrl} target="_blank" rel="noreferrer" className="underline">Open full image</a>
      </div>}
    </section>
  );
}
