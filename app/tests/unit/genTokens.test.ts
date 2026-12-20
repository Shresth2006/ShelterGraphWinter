import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildTokensFromMarkdown,
  emToPx,
  generateTokensSource,
  lineHeightToPx,
  stripPx,
} from "../../scripts/gen-tokens";

describe("token generator (A5)", () => {
  it("converts px, em letter-spacing, and unitless line-height accurately", () => {
    expect(stripPx("16px")).toBe(16);
    expect(emToPx("0.1em", 10)).toBe(1);
    expect(emToPx("-0.04em", 144)).toBe(-5.76);
    expect(lineHeightToPx(0.8, 144)).toBe(115.2);
    expect(lineHeightToPx(1.6, 16)).toBe(25.6);
  });

  it("parses design.md front matter and resolves component token references", () => {
    const designPath = path.resolve(__dirname, "../../../design.md");
    const markdown = fs.readFileSync(designPath, "utf8");
    const tokens = buildTokensFromMarkdown(markdown);

    expect(tokens.version).toBe(3);
    expect(tokens.colors.primary).toBe("#B64E29");
    expect(tokens.colors.primaryStrong).toBe("#963B1E");
    expect(tokens.colors.surface).toBe("#FFF8F4");
    expect(tokens.rounded.lg).toBe(20);
    expect(tokens.typography.displayXl?.fontSize).toBe(64);
    expect(tokens.typography.labelMd?.fontSize).toBe(12);
    expect(tokens.typography.labelUppercaseSm).toBeUndefined();
    expect(tokens.components.buttonPrimary?.backgroundColor).toBe("#963B1E");
    expect(tokens.components.buttonPrimary?.rounded).toBe(9999);
    expect(tokens.components.card?.padding).toBe(16);
    expect(tokens.components.card?.rounded).toBe(20);
  });

  it("keeps tokens.generated.ts in sync with design.md", () => {
    const designPath = path.resolve(__dirname, "../../../design.md");
    const generatedPath = path.resolve(__dirname, "../../src/theme/tokens.generated.ts");
    const expected = generateTokensSource(fs.readFileSync(designPath, "utf8"));
    const actual = fs.readFileSync(generatedPath, "utf8");
    expect(actual).toBe(expected);
  });
});
