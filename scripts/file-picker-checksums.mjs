import { writeFile } from "node:fs/promises";
import {
  FILE_PICKER_EXECUTABLES,
  computeFilePickerChecksums,
  formatManifest,
  manifestPath,
  verifyFilePickerAssets,
} from "./file-picker-manifest.mjs";

if (process.argv.includes("--write")) {
  const checksums = await computeFilePickerChecksums();
  await writeFile(manifestPath, formatManifest(checksums));

  for (const { asset } of FILE_PICKER_EXECUTABLES) {
    console.log(`${checksums.get(asset)}  ${asset}`);
  }
  console.log(`Wrote ${manifestPath}`);
} else {
  const checksums = await verifyFilePickerAssets();

  for (const { asset } of FILE_PICKER_EXECUTABLES) {
    console.log(
      `${checksums.get(asset)}  ${asset} (matches file-picker-SHA256SUMS)`,
    );
  }
}
