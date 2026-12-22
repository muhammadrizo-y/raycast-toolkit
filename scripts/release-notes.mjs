import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const changelogPath = resolve(root, "CHANGELOG.md");

/** Returns the matching `CHANGELOG.md` section, including its heading. */
export function extractReleaseNotes(changelog, version) {
  const normalized = version.trim().replace(/^v/i, "");
  if (normalized === "") {
    throw new Error("A version or v-prefixed tag is required.");
  }

  const lines = changelog.split(/\r?\n/);
  const heading = `## [${normalized}]`;
  const start = lines.findIndex(
    (line) => line.trim() === heading || line.startsWith(`${heading} - `),
  );

  if (start === -1) {
    throw new Error(`CHANGELOG.md has no section for version ${normalized}.`);
  }

  const next = lines.findIndex(
    (line, index) => index > start && /^## \[/.test(line),
  );
  const section = lines
    .slice(start, next === -1 ? undefined : next)
    .join("\n")
    .trim();

  if (section === heading) {
    throw new Error(`CHANGELOG.md section for version ${normalized} is empty.`);
  }

  return `${section}\n`;
}

function main() {
  const version = process.argv[2];
  if (!version) {
    throw new Error("Usage: node scripts/release-notes.mjs <version|v-tag>");
  }

  const changelog = readFileSync(changelogPath, "utf8");
  process.stdout.write(extractReleaseNotes(changelog, version));
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  main();
}
