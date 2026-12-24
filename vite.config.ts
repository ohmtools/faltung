import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import manifest from "./package.json" with { type: "json" };

const executablePath = process.env.CHROME_BIN;
const NEEDS_A_BROWSER = ["test/player.test.ts", "src/**/*.test.tsx"];

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  define: { __APP_VERSION__: JSON.stringify(manifest.version) },
  plugins: [solid({ start: true, diagnostics: true }), tailwindcss()],
  resolve: { tsconfigPaths: true },
  // Bundled apart from @ui-sdk/solid it would exist twice, and its components throw.
  // The tests import the diagnostics late: found only then, they would reload the page.
  optimizeDeps: { exclude: ["@ui-sdk/core"], include: ["@solidjs/diagnostics"] },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "logic",
          environment: "node",
          include: ["test/*.test.ts", "src/**/*.test.ts"],
          exclude: NEEDS_A_BROWSER,
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          include: NEEDS_A_BROWSER,
          setupFiles: ["test/setup.ts"],
          maxWorkers: 2,
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [
              {
                browser: "chromium",
                provider: playwright(executablePath ? { launchOptions: { executablePath } } : {}),
              },
              { browser: "webkit" },
            ],
          },
        },
      },
    ],
  },
});
