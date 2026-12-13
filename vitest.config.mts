import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        // Fast, isolated tests: `npm test`.
        resolve: { alias },
        test: {
          name: "unit",
          // Pure logic runs in Node; component tests opt into jsdom with a
          // `// @vitest-environment jsdom` comment at the top of the file.
          environment: "node",
          setupFiles: ["./tests/setup.ts"],
          include: ["src/**/*.test.{ts,tsx}"],
        },
      },
      {
        // Permission tests against the real database: `npm run test:db`.
        // (Playwright will own tests/e2e.)
        test: {
          name: "db",
          environment: "node",
          include: ["tests/db/**/*.test.ts"],
          testTimeout: 30_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
