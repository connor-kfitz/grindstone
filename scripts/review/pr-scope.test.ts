import { describe, expect, it } from "vitest";
import { assessPrScope, featureLineProblem, featureOf, largePrLabel, maxChangedLines, multiFeatureLabel, parseNumstat, requiredLabels } from "./pr-scope";

describe("parseNumstat", () => {
  it("adds additions and deletions per file and counts binary files as zero", () => {
    expect(parseNumstat("10\t2\tsrc/app/page.tsx\n-\t-\tpublic/logo.png\n")).toEqual([
      { path: "src/app/page.tsx", changedLines: 12 },
      { path: "public/logo.png", changedLines: 0 }
    ]);
  });

  it("ignores blank output", () => {
    expect(parseNumstat("")).toEqual([]);
  });
});

describe("featureOf", () => {
  it("names the feature for feature files and their specs", () => {
    expect(featureOf(".claude/skills/verify-grindstone/features/solve-drill.md")).toBe("solve-drill");
    expect(featureOf("e2e/features/solve-drill.spec.ts")).toBe("solve-drill");
  });

  it("ignores the feature map README and other files", () => {
    expect(featureOf(".claude/skills/verify-grindstone/features/README.md")).toBeNull();
    expect(featureOf("src/app/page.tsx")).toBeNull();
    expect(featureOf("e2e/evidence.ts")).toBeNull();
  });
});

describe("assessPrScope", () => {
  const small = { path: "src/lib/helpers.ts", changedLines: 20 }
  const huge = { path: "src/lib/drill-runner.ts", changedLines: maxChangedLines + 1 }

  it("passes a small single-feature PR", () => {
    const report = assessPrScope([small, { path: "e2e/features/home.spec.ts", changedLines: 5 }, { path: ".claude/skills/verify-grindstone/features/home.md", changedLines: 3 }], []);
    expect(report).toEqual({ changedLines: 28, features: ["home"], problems: [] });
  });

  it("allows exactly the line limit", () => {
    expect(assessPrScope([{ path: "a.ts", changedLines: maxChangedLines }], []).problems).toEqual([]);
  });

  it("fails a PR over the line limit unless it has the large-pr label", () => {
    expect(assessPrScope([huge], []).problems).toHaveLength(1);
    expect(assessPrScope([huge], [largePrLabel]).problems).toEqual([]);
  });

  it("doesn't count the lockfile toward the limit", () => {
    const report = assessPrScope([small, { path: "pnpm-lock.yaml", changedLines: 5000 }], []);
    expect(report.changedLines).toBe(20);
    expect(report.problems).toEqual([]);
  });

  it("fails a PR touching two features unless it has the multi-feature label", () => {
    const changes = [{ path: "e2e/features/home.spec.ts", changedLines: 1 }, { path: "e2e/features/solve-drill.spec.ts", changedLines: 1 }];
    const report = assessPrScope(changes, []);
    expect(report.features).toEqual(["home", "solve-drill"]);
    expect(report.problems).toHaveLength(1);
    expect(assessPrScope(changes, [multiFeatureLabel]).problems).toEqual([]);
  });
});

describe("requiredLabels", () => {
  const twoFeatures = [
    { path: "e2e/features/home.spec.ts", changedLines: 5 },
    { path: ".claude/skills/verify-grindstone/features/solve-drill.md", changedLines: 5 }
  ];

  it("asks for no label on a small single-feature PR", () => {
    expect(requiredLabels([{ path: "src/lib/helpers.ts", changedLines: 10 }])).toEqual([]);
  });

  it("asks for each label the scope check would demand", () => {
    expect(requiredLabels([{ path: "a.ts", changedLines: maxChangedLines + 1 }])).toEqual([largePrLabel]);
    expect(requiredLabels(twoFeatures)).toEqual([multiFeatureLabel]);
    expect(requiredLabels([...twoFeatures, { path: "a.ts", changedLines: maxChangedLines }])).toEqual([largePrLabel, multiFeatureLabel]);
  });

  it("returns labels that make the scope check pass", () => {
    const changes = [...twoFeatures, { path: "a.ts", changedLines: maxChangedLines }];
    expect(assessPrScope(changes, requiredLabels(changes)).problems).toEqual([]);
  });
});

describe("featureLineProblem", () => {
  it("accepts a filled-in Feature line", () => {
    expect(featureLineProblem("## What changed\n\nFeature: `solve-drill`, `home`\n")).toBeNull();
  });

  it("rejects a missing or empty Feature line", () => {
    expect(featureLineProblem("## What changed\n")).toMatch(/no "Feature:" line/);
    expect(featureLineProblem("Feature:\n")).toMatch(/is empty/);
  });
});
