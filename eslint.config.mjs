import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import stylistic from "@stylistic/eslint-plugin";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import grindstone from "./eslint-rules/index.mjs";

import { defineConfig, globalIgnores } from "eslint/config";

const typesOutsideTypesFolder = {
  selector: "TSTypeAliasDeclaration, TSInterfaceDeclaration",
  message: "Named types and interfaces live in src/types/*.types.ts (see code-conventions.md)."
}

const fetchInEffect = {
  selector: [
    "CallExpression[callee.name=/^use(Layout)?Effect$/] CallExpression[callee.name='fetch']",
    "CallExpression[callee.property.name=/^use(Layout)?Effect$/] CallExpression[callee.name='fetch']"
  ].join(", "),
  message: "Don't fetch data in useEffect. Fetch in a Server Component, or put the fetch in a hook under src/hooks/."
}

const tsFiles = ["**/*.ts", "**/*.tsx", "**/*.mts"];
const typeFiles = ["src/types/**/*.types.ts", "**/*.d.ts"];
const hookFiles = ["src/hooks/**"];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  comments.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { "@stylistic": stylistic, grindstone },
    rules: {
      "@stylistic/jsx-tag-spacing": ["error", { closingSlash: "never", beforeSelfClosing: "never", afterOpening: "never", beforeClosing: "never" }],
      "@stylistic/comma-dangle": ["error", "never"],
      "@stylistic/line-comment-position": ["error", { position: "above" }],
      "no-inline-comments": "error",
      "grindstone/brace-semicolons": "error",
      "grindstone/import-order": "error",
      "sort-imports": ["error", { ignoreCase: true, ignoreDeclarationSort: true }],
      "@eslint-community/eslint-comments/require-description": "error",
      "@eslint-community/eslint-comments/no-unlimited-disable": "error",
      "no-restricted-syntax": ["error", typesOutsideTypesFolder, fetchInEffect]
    }
  },
  {
    files: tsFiles,
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports", fixStyle: "separate-type-imports" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-expect-error": "allow-with-description",
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-check": false,
        minimumDescriptionLength: 10
      }]
    }
  },
  {
    files: typeFiles,
    rules: { "no-restricted-syntax": ["error", fetchInEffect] }
  },
  {
    files: hookFiles,
    rules: { "no-restricted-syntax": ["error", typesOutsideTypesFolder] }
  },
  {
    files: ["src/**"],
    rules: { "no-console": ["error", { allow: ["warn", "error"] }] }
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"])
]);
