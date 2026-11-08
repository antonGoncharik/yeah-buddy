import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

export default defineConfig([
  ...fsd.configs.recommended,
  {
    ignores: ["src/app/**"],
  },
  {
    files: ["src/_pages/**", "src/_app/**"],
    rules: {
      "fsd/typo-in-layer-name": "off",
    },
  },
  {
    // Route handlers live in src/app. Steiger indexes _app instead, so a
    // slice that only those routes import looks unreferenced.
    rules: {
      "fsd/insignificant-slice": "off",
    },
  },
]);
