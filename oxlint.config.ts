import solid from "eslint-plugin-solid/configs/v2-strict";
import { defineConfig } from "oxlint";

export default defineConfig({
  jsPlugins: ["eslint-plugin-solid"],
  // The design's copies are checked there and stay as they come.
  ignorePatterns: [
    "dist",
    "playwright-report",
    "test-results",
    "src/components/{ohmtools,ui}",
    "src/lib/ohmtools",
  ],
  settings: solid.settings,
  overrides: [{ files: ["src/**/*.{ts,tsx}"], rules: solid.rules }],
});
