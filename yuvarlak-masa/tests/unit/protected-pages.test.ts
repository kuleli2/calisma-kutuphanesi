import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = "src/app/(masa)";
const pages = readdirSync(ROOT, { recursive: true, encoding: "utf8" })
  .filter((f) => path.basename(f) === "page.tsx")
  .map((f) => f.replaceAll("\\", "/"));

// The layout redirect does not stop a page from rendering, so every page must check the session itself.
describe("pages behind the sign-in", () => {
  it("finds the pages", () => expect(pages).toContain("projeler/page.tsx"));

  it.each(pages)("%s checks the session before anything else", (file) => {
    const source = readFileSync(path.join(ROOT, file), "utf8");
    expect(source).toMatch(
      /export default async function \w+\([^)]*\)[^{]*(?:\{ params: Promise<\{[^}]*\}> \}\) )?\{\n {2}await requireSession\(\);\n/,
    );
  });
});
