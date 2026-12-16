import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";
import { featureFiles, featureName, readFeature, subFeatureIds } from "./feature-map";
import { collectProof, missingProof, renderProof } from "./proof";

const tempDirs: string[] = [];

function tempEvidenceDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "grindstone-proof-"));
  tempDirs.push(dir);
  return dir;
}

function everySubFeature() {
  return featureFiles().flatMap((file) => subFeatureIds(readFeature(file)).map((id) => ({ feature: featureName(file), id })));
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe("collectProof", () => {
  it("reports every sub-feature as missing when there is no evidence", () => {
    const entries = collectProof(tempEvidenceDir());
    expect(entries.length).toBe(everySubFeature().length);
    expect(missingProof(entries)).toEqual(entries);
  });

  it("needs both the screenshot and the ARIA snapshot", () => {
    const dir = tempEvidenceDir();
    const [first, ...rest] = everySubFeature();
    if (!first) throw new Error("the feature map has no sub-features");

    for (const { feature, id } of rest) {
      fs.mkdirSync(path.join(dir, feature), { recursive: true });
      fs.writeFileSync(path.join(dir, feature, `${id}.png`), "");
      fs.writeFileSync(path.join(dir, feature, `${id}.aria.yml`), "");
    }
    fs.mkdirSync(path.join(dir, first.feature), { recursive: true });
    fs.writeFileSync(path.join(dir, first.feature, `${first.id}.png`), "");

    const missing = missingProof(collectProof(dir));
    expect(missing.map((entry) => entry.subFeature)).toEqual([first.id]);
    expect(missing[0]?.screenshot).not.toBeNull();
    expect(missing[0]?.ariaSnapshot).toBeNull();
  });
});

describe("renderProof", () => {
  it("lists each sub-feature with its proof and inlines the ARIA snapshot", () => {
    const markdown = renderProof(
      [
        { feature: "home", subFeature: "home-open", screenshot: "a.png", ariaSnapshot: "a.aria.yml" },
        { feature: "home", subFeature: "home-gone", screenshot: null, ariaSnapshot: null }
      ],
      () => "- heading \"Grindstone\" [level=1]\n"
    );

    expect(markdown).toContain("1 of 2 sub-feature(s) are missing proof.");
    expect(markdown).toContain("| home | `home-open` | ✅ `a.png` | ✅ `a.aria.yml` |");
    expect(markdown).toContain("| home | `home-gone` | ❌ missing | ❌ missing |");
    expect(markdown).toContain("```yaml\n- heading \"Grindstone\" [level=1]\n```");
  });

  it("says so when every sub-feature has proof", () => {
    const markdown = renderProof([{ feature: "home", subFeature: "home-open", screenshot: "a.png", ariaSnapshot: "a.aria.yml" }], () => "");
    expect(markdown).toContain("Every sub-feature (1) has its screenshot and ARIA snapshot.");
  });
});
