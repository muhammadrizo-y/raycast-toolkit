import { readFile, readdir } from "node:fs/promises";
import { basename, dirname, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Application, Image } from "@raycast/api";

/** Resolved application icons, keyed by lowercased path. Never rejects. */
const applicationIcons = new Map<string, Promise<Image.ImageLike | null>>();

/**
 * The best available icon for an installed application: the package
 * manifest's logo for an executable under `WindowsApps`, otherwise the
 * executable's own file icon — on macOS, the `.app` bundle's.
 *
 * `app` is an `Application` or its path (an `.exe` on Windows, an `.app`
 * bundle on macOS). Never throws or rejects; resolves to `null` only when
 * the path is blank, so the caller can pick a fallback.
 */
export function getApplicationIcon(
  app: Application | string,
): Promise<Image.ImageLike | null> {
  const path = (typeof app === "string" ? app : app.path).trim();

  if (path === "") {
    return Promise.resolve(null);
  }

  const key = path.toLowerCase();
  const cached = applicationIcons.get(key);

  if (cached !== undefined) {
    return cached;
  }

  const icon = resolveApplicationIcon(path);
  applicationIcons.set(key, icon);
  return icon;
}

/** Never rejects: every lookup falls back to the file icon. */
async function resolveApplicationIcon(
  path: string,
): Promise<Image.ImageLike | null> {
  const fileIcon: Image.ImageLike = { fileIcon: path };

  if (process.platform !== "win32") {
    return fileIcon;
  }

  return (await findPackagedLogo(path)) ?? fileIcon;
}

/**
 * Resolves the manifest logo of the package an executable belongs to.
 * Returns `undefined` whenever the package, manifest, logo attribute or
 * logo asset cannot be found — packaged executables often carry no icon
 * of their own, so the manifest's logo is the authoritative image.
 */
async function findPackagedLogo(
  executablePath: string,
): Promise<Image.ImageLike | undefined> {
  try {
    const root = packageRoot(executablePath);

    if (root === undefined) {
      return undefined;
    }

    const manifest = await readFile(join(root, "AppxManifest.xml"), "utf8");
    const executable = basename(executablePath).toLowerCase();
    // A package can declare several apps: prefer the block with this exe.
    const blocks =
      manifest.match(
        /<Application\b[^>]*\/>|<Application\b[^>]*>[\s\S]*?<\/Application>/gi,
      ) ?? [];
    const block =
      blocks.find((candidate) => {
        const declared = xmlAttribute(candidate, "Executable");
        return (
          declared !== undefined &&
          basename(declared).toLowerCase() === executable
        );
      }) ??
      blocks[0] ??
      manifest;
    // `Square44x44Logo` is the taskbar icon; `Logo` is the fallback.
    const logo =
      xmlAttribute(block, "Square44x44Logo") ?? xmlAttribute(block, "Logo");

    if (logo === undefined) {
      return undefined;
    }

    const asset = await findLogoAsset(join(root, logo));
    return asset === undefined
      ? undefined
      : { source: pathToFileURL(asset).href };
  } catch {
    return undefined;
  }
}

/** `…\WindowsApps\<PackageFullName>\…` → `…\WindowsApps\<PackageFullName>`. */
function packageRoot(executablePath: string): string | undefined {
  return /^(.*?[\\/]WindowsApps[\\/][^\\/]+)[\\/]/i.exec(executablePath)?.[1];
}

/** Reads an attribute from a manifest fragment, normalizing separators. */
function xmlAttribute(xml: string, name: string): string | undefined {
  const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*"([^"]+)"`).exec(xml);
  return match?.[1]?.replace(/\//g, "\\");
}

/**
 * Picks the best-published variant of a manifest logo. The manifest names
 * the base asset (`Assets\Square44x44Logo.png`), but Windows stores
 * qualified variants such as `…targetsize-32_altform-unplated.png`.
 */
async function findLogoAsset(logoPath: string): Promise<string | undefined> {
  const directory = dirname(logoPath);
  const stem = basename(logoPath, extname(logoPath)).toLowerCase();
  let best: { path: string; score: number } | undefined;

  for (const entry of await readdir(directory)) {
    const lower = entry.toLowerCase();

    if (!lower.startsWith(stem) || !lower.endsWith(".png")) {
      continue;
    }

    const score = assetScore(lower);

    if (best === undefined || score < best.score) {
      best = { path: join(directory, entry), score };
    }
  }

  return best?.path;
}

/**
 * Preference for a logo variant: a target size closest to 32px wins, then
 * `scale-200`, then unqualified assets. Unplated variants are usually the
 * plain app mark, so they get a slight edge; light and contrast themes are
 * penalized.
 */
function assetScore(name: string): number {
  const targetSize = qualifiedNumber(name, "targetsize-");
  const scale = qualifiedNumber(name, "scale-");

  let score: number;
  if (targetSize !== undefined) {
    score = Math.abs(targetSize - 32) * 10 + 10;
  } else if (scale !== undefined) {
    score = Math.abs(200 - scale) * 10 + 100;
  } else {
    score = 500;
  }

  if (name.includes("altform-unplated") && !name.includes("lightunplated")) {
    score -= 5;
  }
  if (name.includes("lightunplated")) {
    score += 30;
  }
  if (name.includes("theme-light") || name.includes("theme-dark")) {
    score += 50;
  }
  if (name.includes("contrast-")) {
    score += 300;
  }

  return score;
}

/** The digits following `marker`, e.g. 32 for `targetsize-32_altform…`. */
function qualifiedNumber(name: string, marker: string): number | undefined {
  const index = name.indexOf(marker);

  if (index === -1) {
    return undefined;
  }

  const digits = name.slice(index + marker.length).match(/^\d+/)?.[0];
  return digits === undefined ? undefined : Number(digits);
}
