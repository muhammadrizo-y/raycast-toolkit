import type { FileSystemItem } from "@raycast/api";
import { pickOnMacOS } from "./macos.js";
import {
  PickFileError,
  resolvePickFileOptions,
  type PickFileOptions,
} from "./options.js";
import { pickOnWindows } from "./windows.js";

export {
  PickFileError,
  resolvePickFileOptions,
  type PickFileErrorCode,
  type PickFileOptions,
  type ResolvedPickFileOptions,
} from "./options.js";

/**
 * Opens the operating system's file/folder picker. Resolves with the selected
 * items, or an empty array when the user cancels.
 */
export async function pickFileSystemItems(
  options: PickFileOptions = {},
): Promise<FileSystemItem[]> {
  const resolved = resolvePickFileOptions(options);

  switch (process.platform) {
    case "darwin":
      return pickOnMacOS(resolved);
    case "win32":
      return pickOnWindows(resolved);
    default:
      throw new PickFileError(
        "unsupported-platform",
        `Picking files is not supported on ${process.platform}.`,
      );
  }
}
