import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const wallpaperDir = join(root, "assets", "wallpaper");
export const manifestPath = join(wallpaperDir, "SHA256SUMS");

export const WALLPAPER_EXECUTABLES = [
  {
    asset: "win32-x64.exe",
    symbol: "WIN32_X64_EXECUTABLE_BASE64",
    output: "win32-x64.generated.ts",
  },
  {
    asset: "win32-arm64.exe",
    symbol: "WIN32_ARM64_EXECUTABLE_BASE64",
    output: "win32-arm64.generated.ts",
  },
];

/** Returns the lower-case hex SHA-256 of a buffer. */
export function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

/** Computes the SHA-256 of every committed wallpaper executable. */
export async function computeWallpaperChecksums() {
  const checksums = new Map();

  for (const { asset } of WALLPAPER_EXECUTABLES) {
    checksums.set(asset, sha256(await readFile(join(wallpaperDir, asset))));
  }

  return checksums;
}

/** Formats checksums as a standard `sha256sum`-compatible manifest. */
export function formatManifest(checksums) {
  return `${WALLPAPER_EXECUTABLES.map(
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
      throw new Error(`Invalid SHA256SUMS line: ${JSON.stringify(line)}`);
    }

    entries.set(match[2], match[1].toLowerCase());
  }

  return entries;
}

/**
 * Verifies the committed executables against SHA256SUMS and returns their
 * actual hashes.
 */
export async function verifyWallpaperAssets() {
  let text;
  try {
    text = await readFile(manifestPath, "utf8");
  } catch (error) {
    throw new Error(
      `Could not read ${manifestPath}. Run npm run checksums:wallpaper to generate it.`,
      { cause: error },
    );
  }

  const expected = parseManifest(text);
  const actual = await computeWallpaperChecksums();

  for (const [asset, hash] of actual) {
    const recorded = expected.get(asset);
    if (recorded === undefined) {
      throw new Error(
        `${manifestPath} has no entry for ${asset}. Run npm run checksums:wallpaper.`,
      );
    }

    if (recorded !== hash) {
      throw new Error(
        `SHA-256 mismatch for ${asset}: SHA256SUMS has ${recorded}, file is ${hash}. Rebuild the helpers and run npm run checksums:wallpaper.`,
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
