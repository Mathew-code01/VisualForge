import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{js,jsx}"],
    extends: [
      js.configs.recommended,
      reactHooks.configs["recommended-latest"],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, __VF_BUILD__: "readonly", __VF_BRANCH__: "readonly" },
      parserOptions: {
        ecmaVersion: "latest",
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
    },
    rules: {
      // Framer Motion's lowercase `motion.*` namespace is referenced from JSX tags,
      // which core no-unused-vars does not count without eslint-plugin-react.
      "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z_]|^motion$" }],
    },
  },
  // NODE override for server files
  {
    files: ["server/**/*.js", "tests/**/*.js", "qa/**/*.js", "vite.config.js"],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
      },
    },
    rules: {
      // you can override any rules if needed
    },
  },
]);
