import { vi } from "vitest";
vi.mock("dotenv", () => ({ default: { config: () => ({}) } }));
process.env.DATABASE_URL = "";
process.env.STORAGE_PROVIDER = "local";
process.env.SUPABASE_URL = "";
process.env.SUPABASE_KEY = "";
