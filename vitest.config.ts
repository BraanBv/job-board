import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Base de datos aparte para no tocar la de desarrollo (relativa a prisma/).
    env: { DATABASE_URL: "file:./test.db", NODE_ENV: "test" },
    globalSetup: ["./tests/preparar-bd.ts"],
    fileParallelism: false,
  },
});
