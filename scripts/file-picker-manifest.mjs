import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const filePickerDir = join(root, "assets", "file-picker");
export const manifestPath = join(filePickerDir, "file-picker-SHA256SUMS");

export const FILE_PICKER_EXECUTABLES = [
  {
    asset: "file-picker-win32-x64.exe",
    symbol: "WIN32_X64_EXECUTABLE_BASE64",
    output: "win32-x64.generated.ts",
  },
  {
    asset: "file-picker-win32-arm64.exe",
    symbol: "WIN32_ARM64_EXECUTABLE_BASE64",
    output: "win32-arm64.generated.ts",
  },
];

/** Returns the lower-case hex SHA-256 of a buffer. */
export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

/** Computes the SHA-256 of every committed file-picker executable. */
export async function computeFilePickerChecksums() {
  const checksums = new Map();

  for (const { asset } of FILE_PICKER_EXECUTABLES) {
    checksums.set(asset, sha256(await readFile(join(filePickerDir, asset))));
  }

  return checksums;
}

/** Formats checksums as a standard `sha256sum`-compatible manifest. */
export function formatManifest(checksums) {
  return `${FILE_PICKER_EXECUTABLES.map(
    ({ asset }) => `${checksums.get(asset)}  ${asset}`,
  ).join("\n")}\n`;
}

/** Parses a standard `sha256sum` manifest into a filename -> hash map. */
export function parseManifest(text) {
  const entries = new Map();

  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === "") {
      continue;
    }

    const match = /^([0-9a-fA-F]{64})\s+\*?(.+)$/.exec(line.trim());
    if (!match) {
      throw new Error(
        `Invalid file-picker-SHA256SUMS line: ${JSON.stringify(line)}`,
      );
    }

    entries.set(match[2], match[1].toLowerCase());
  }

  return entries;
}

/**
 * Verifies the committed executables against file-picker-SHA256SUMS and returns their
 * actual hashes.
 */
export async function verifyFilePickerAssets() {
  let text;
  try {
    text = await readFile(manifestPath, "utf8");
  } catch (error) {
    throw new Error(
      `Could not read ${manifestPath}. Run npm run checksums:file-picker to generate it.`,
      { cause: error },
    );
  }

  const expected = parseManifest(text);
  const actual = await computeFilePickerChecksums();

  for (const [asset, hash] of actual) {
    const recorded = expected.get(asset);
    if (recorded === undefined) {
      throw new Error(
        `${manifestPath} has no entry for ${asset}. Run npm run checksums:file-picker.`,
      );
    }

    if (recorded !== hash) {
      throw new Error(
        `SHA-256 mismatch for ${asset}: file-picker-SHA256SUMS has ${recorded}, file is ${hash}. Rebuild the helpers and run npm run checksums:file-picker.`,
      );
    }
  }

  for (const asset of expected.keys()) {
    if (!actual.has(asset)) {
      throw new Error(`${manifestPath} lists unknown asset ${asset}.`);
    }
  }

  return actual;
}
