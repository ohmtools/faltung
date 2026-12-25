import solid from "eslint-plugin-solid/configs/v2-strict";

export default {
  jsPlugins: ["eslint-plugin-solid"],
  settings: solid.settings,
  rules: solid.rules,
  overrides: [
    {
      files: ["src/lib/**/*.ts"],
      excludeFiles: ["src/lib/ohmtools/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["solid-js", "@solidjs/*", "@ui-sdk/*", "~/components/*", "~/state/*"],
                message: "src/lib computes without the interface.",
              },
            ],
          },
        ],
      },
    },
  ],
};
