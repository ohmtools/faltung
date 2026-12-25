import { rmSync } from "node:fs";

import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { playwright } from "@vitest/browser-playwright";
import type { Plugin } from "vite";
import { VitePWA, type VitePluginPWAAPI } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";
import manifest from "./package.json" with { type: "json" };

const executablePath = process.env.CHROME_BIN;

const pwa = VitePWA({
  outDir: "dist/client",
  injectRegister: null,
  includeManifestIcons: false,
  manifest: {
    name: "Faltung",
    short_name: "Faltung",
    description:
      "Faltung zweier Funktionen, Schritt für Schritt animiert, mit eigenen Formeln und Dirac-Impulsen.",
    lang: "de",
    display: "standalone",
    orientation: "any",
    background_color: "#000000",
    theme_color: "#000000",
    start_url: ".",
    scope: ".",
    icons: [
      { src: "favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      {
        src: "icon-monochrome-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "monochrome",
      },
    ],
  },
  workbox: {
    globPatterns: [
      "{index.html,dark.js,favicon.svg}",
      "assets/*.{js,css}",
      "assets/{KaTeX_*,geist-latin-wght-*,geist-mono-latin-wght-*}.woff2",
    ],
  },
});

const pluginOfPwa = (name: string) => pwa.find((plugin) => plugin.name === name)!;
delete pluginOfPwa("vite-plugin-pwa:build").closeBundle;

/** The service worker keeps index.html, and Solid writes that after the bundles */
const serviceWorkerLast: Plugin = {
  name: "service-worker-last",
  apply: "build",
  buildApp: {
    order: "post",
    async handler() {
      await (pluginOfPwa("vite-plugin-pwa").api as VitePluginPWAAPI).generateSW();
      // Solid needs it for index.html only, but leaves it where other plugins take part in the build
      rmSync("dist/server", { recursive: true, force: true });
    },
  },
};

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  define: { __APP_VERSION__: JSON.stringify(manifest.version) },
  plugins: [solid({ start: true, diagnostics: true }), tailwindcss(), pwa, serviceWorkerLast],
  resolve: { tsconfigPaths: true },
  // Bundled apart from @ui-sdk/solid it would exist twice, and its components throw.
  // The tests import the diagnostics late: found only then, they would reload the page.
  optimizeDeps: { exclude: ["@ui-sdk/core"], include: ["@solidjs/diagnostics"] },
  server: { port: 3000 },
  build: { target: "esnext", assetsInlineLimit: 0 },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "logic",
          environment: "node",
          include: ["src/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["test/setup.ts"],
          // As long as Playwright's: WebKit may take a second for one picture on a busy machine.
          expect: { poll: { timeout: 5000 } },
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
