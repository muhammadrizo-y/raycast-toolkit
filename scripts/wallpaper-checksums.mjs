import { writeFile } from "node:fs/promises";
import {
  WALLPAPER_EXECUTABLES,
  computeWallpaperChecksums,
  formatManifest,
  manifestPath,
  verifyWallpaperAssets,
} from "./wallpaper-manifest.mjs";

if (process.argv.includes("--write")) {
  const checksums = await computeWallpaperChecksums();
  await writeFile(manifestPath, formatManifest(checksums));

  for (const { asset } of WALLPAPER_EXECUTABLES) {
    console.log(`${checksums.get(asset)}  ${asset}`);
  }
  console.log(`Wrote ${manifestPath}`);
} else {
  const checksums = await verifyWallpaperAssets();

  for (const { asset } of WALLPAPER_EXECUTABLES) {
    console.log(`${checksums.get(asset)}  ${asset} (matches SHA256SUMS)`);
  }
}
