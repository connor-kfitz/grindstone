import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { brandPalette, brandSprite } from "@/lib/brand";
import { pixelArtSvg } from "@/lib/helpers";

describe("brand sprite", () => {
  it("is a 16 by 16 grid that only uses palette colors", () => {
    expect(brandSprite).toHaveLength(16);
    for (const row of brandSprite) {
      expect(row).toHaveLength(16);
      for (const key of row) if (key !== ".") expect(brandPalette).toHaveProperty(key);
    }
  });

  it("matches src/app/icon.svg (run pnpm icons after changing it)", () => {
    const icon = fs.readFileSync(path.join(process.cwd(), "src", "app", "icon.svg"), "utf8").replace(/\r\n/g, "\n");
    expect(icon).toBe(pixelArtSvg(brandSprite, brandPalette));
  });
});
