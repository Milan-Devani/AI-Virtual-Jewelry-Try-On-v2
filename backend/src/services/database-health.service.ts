import { prisma } from "../config/prisma.js";

export type DatabaseHealth = "ok" | "unavailable" | "not_configured";
let cached: { status: DatabaseHealth; until: number } | undefined;
let inFlight: Promise<DatabaseHealth> | undefined;

// Coalesce concurrent probes and cache briefly to avoid opening a connection per visitor.
export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  if (!process.env.DATABASE_URL) return "not_configured";
  if (cached && cached.until > Date.now()) return cached.status;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const query = prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT 1`;
      }, { maxWait: 2000, timeout: 4000 });
      await Promise.race([
        query,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("Database health timeout")), 5000);
        }),
      ]);
      cached = { status: "ok", until: Date.now() + 60000 };
      return "ok";
    } catch {
      // No database URLs, credentials, or internal errors in public responses.
      cached = { status: "unavailable", until: Date.now() + 30000 };
      return "unavailable";
    } finally {
      if (timer) clearTimeout(timer);
    }
  })();
  try { return await inFlight; }
  finally { inFlight = undefined; }
}
