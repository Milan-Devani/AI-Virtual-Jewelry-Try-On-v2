import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";

const db = vi.hoisted(() => ({ transaction: vi.fn(), query: vi.fn() }));
vi.mock("../src/config/prisma.js", () => ({ prisma: { $transaction: db.transaction } }));
const originalUrl = process.env.DATABASE_URL;

beforeEach(() => {
  vi.resetModules();
  db.query.mockReset();
  db.transaction.mockReset().mockImplementation(async callback => callback({ $queryRaw: db.query }));
  process.env.DATABASE_URL = "test-database";
});
afterEach(() => { process.env.DATABASE_URL = originalUrl || ""; vi.useRealTimers(); });

async function app() {
  const routes = await import("../src/routes/health.routes.js");
  return express().use("/api", routes.default);
}

describe("Optional database health probe", () => {
  it("preserves the original health response without querying the database", async () => {
    const res = await request(await app()).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.database).toBeUndefined();
    expect(db.transaction).not.toHaveBeenCalled();
  });
  it("runs a read-only SELECT 1 and caches repeated checks", async () => {
    const server = await app();
    const res = await request(server).get("/api/health?check=database");
    expect(res.status).toBe(200);
    expect(res.body.database).toBe("ok");
    expect(db.query.mock.calls[0][0][0]).toBe("SELECT 1");
    await request(server).get("/api/health?check=database");
    expect(db.transaction).toHaveBeenCalledTimes(1);
  });
  it("reports database failures without leaking private connection details", async () => {
    db.transaction.mockRejectedValue(new Error("private-database-password"));
    const res = await request(await app()).get("/api/health?check=database");
    expect(res.status).toBe(503);
    expect(res.body.database).toBe("unavailable");
    expect(JSON.stringify(res.body)).not.toContain("private-database-password");
  });
  it("does not claim success when no database is configured", async () => {
    process.env.DATABASE_URL = "";
    const res = await request(await app()).get("/api/health?check=database");
    expect(res.status).toBe(503);
    expect(res.body.database).toBe("not_configured");
    expect(db.transaction).not.toHaveBeenCalled();
  });
  it("bounds response time when the database does not respond", async () => {
    vi.useFakeTimers();
    db.transaction.mockReturnValue(new Promise(() => {}));
    const { checkDatabaseHealth } = await import("../src/services/database-health.service.js");
    const result = checkDatabaseHealth();
    await vi.advanceTimersByTimeAsync(5000);
    expect(await result).toBe("unavailable");
  });
});
