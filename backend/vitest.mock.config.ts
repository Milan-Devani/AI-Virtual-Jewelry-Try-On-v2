import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["tests/**/*.test.ts"], setupFiles: ["./tests/mock-env.setup.ts"], globals: true } });
