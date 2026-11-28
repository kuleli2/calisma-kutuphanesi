import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import prettier from "eslint-config-prettier";
import { globalIgnores } from "eslint/config";

const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  prettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  globalIgnores([
    "node_modules/**",
    ".next/**",
    ".data/**",
    "backups/**",
    "drizzle/**",
    "docs/tasarim/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
  ]),
];

export default eslintConfig;
