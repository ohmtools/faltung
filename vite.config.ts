import { readFileSync, rmSync, writeFileSync } from "node:fs";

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
      "{index.html,favicon.svg}",
      "assets/*.{js,css}",
      "assets/{KaTeX_*,geist-latin-wght-*,geist-mono-latin-wght-*}.woff2",
    ],
  },
});

const pluginOfPwa = (name: string) => pwa.find((plugin) => plugin.name === name)!;
delete pluginOfPwa("vite-plugin-pwa:build").closeBundle;

/** The style sheet as a part of index.html: the first picture waits for no second answer */
function inlineStyles(page: string) {
  const html = readFileSync(page, "utf8");
  const [link, path] = /<link rel="stylesheet" href="[^"]*?(assets\/[^"]+)">/.exec(html)!;
  const file = `dist/client/${path}`;
  const css = readFileSync(file, "utf8");
  // Behind the script, which is asked for as soon as its tag is there
  const inlined = html.replace(link, "").replace("</head>", () => `<style>${css}</style></head>`);
  writeFileSync(page, inlined);
  rmSync(file);
}

/** Solid writes index.html after the bundles, and the service worker keeps it. */
const afterSolid: Plugin = {
  name: "after-solid",
  apply: "build",
  buildApp: {
    order: "post",
    async handler() {
      inlineStyles("dist/client/index.html");
      await (pluginOfPwa("vite-plugin-pwa").api as VitePluginPWAAPI).generateSW();
      // Solid needs it for index.html only, but leaves it where other plugins take part in the build
      rmSync("dist/server", { recursive: true, force: true });
    },
  },
};

export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  define: { __APP_VERSION__: JSON.stringify(manifest.version) },
  plugins: [solid({ start: true, diagnostics: true }), tailwindcss(), pwa, afterSolid],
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
