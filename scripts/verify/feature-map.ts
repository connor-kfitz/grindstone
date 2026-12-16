import fs from "node:fs";
import path from "node:path";

export const root = process.cwd();
export const featuresDir = path.join(root, ".claude", "skills", "verify-grindstone", "features");
export const specsDir = path.join(root, "e2e", "features");
export const evidenceDir = path.join(root, "artifacts", "verify");

export function featureFiles() {
  return fs.readdirSync(featuresDir).filter((file) => file.endsWith(".md") && file !== "README.md").sort();
}

export function featureName(file: string) {
  return file.replace(/\.md$/, "");
}

export function readFeature(file: string) {
  return fs.readFileSync(path.join(featuresDir, file), "utf8").replace(/\r\n/g, "\n");
}

export function sectionBody(markdown: string, heading: string) {
  const start = markdown.indexOf(`## ${heading}\n`);
  if (start === -1) return "";
  const rest = markdown.slice(start + heading.length + 4);
  const end = rest.search(/^## /m);
  return end === -1 ? rest : rest.slice(0, end);
}

export function subFeatureIds(markdown: string) {
  return [...sectionBody(markdown, "Sub-features").matchAll(/^- `([a-z0-9-]+)`:/gm)].flatMap((match) => (match[1] ? [match[1]] : []));
}
