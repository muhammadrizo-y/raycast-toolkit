import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { environment, type FileSystemItem } from "@raycast/api";
import { PickFileError, type ResolvedPickFileOptions } from "./options.js";
import { runFilePickerCommand } from "./process.js";
import { parseFilePickerResponse } from "./response.js";
import { WIN32_ARM64_EXECUTABLE_BASE64 } from "./win32-arm64.generated.js";
import { WIN32_X64_EXECUTABLE_BASE64 } from "./win32-x64.generated.js";

interface WindowsExecutable {
  fileName: string;
  base64: string;
}

const WINDOWS_EXECUTABLES: Partial<
  Record<NodeJS.Architecture, WindowsExecutable>
> = {
  arm64: {
    fileName: "file-picker-win32-arm64.exe",
    base64: WIN32_ARM64_EXECUTABLE_BASE64,
  },
  x64: {
    fileName: "file-picker-win32-x64.exe",
    base64: WIN32_X64_EXECUTABLE_BASE64,
  },
};

let preparedExecutable: Promise<string> | undefined;

async function prepareWindowsPickerExecutable(): Promise<string> {
  if (preparedExecutable !== undefined) {
    return preparedExecutable;
  }

  preparedExecutable = copyWindowsPickerExecutable();
  return preparedExecutable;
}

async function copyWindowsPickerExecutable(): Promise<string> {
  const executable = WINDOWS_EXECUTABLES[process.arch];

  if (executable === undefined) {
    throw new PickFileError(
      "unsupported-platform",
      `Unsupported Windows architecture: ${process.arch}.`,
    );
  }

  const installedDirectory = join(
    environment.supportPath,
    "raycast-toolkit",
    "file-picker",
  );
  const installedExecutable = join(installedDirectory, executable.fileName);

  try {
    await mkdir(installedDirectory, { recursive: true });
    await writeFile(
      installedExecutable,
      Buffer.from(executable.base64, "base64"),
      { mode: 0o755 },
    );
  } catch (error) {
    throw new PickFileError(
      "helper-failed",
      `Could not stage the file picker executable: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }

  return installedExecutable;
}

/** Presents the native Windows open dialog and returns the selected items. */
export async function pickOnWindows(
  options: ResolvedPickFileOptions,
): Promise<FileSystemItem[]> {
  const executable = await prepareWindowsPickerExecutable();
  const stdout = await runFilePickerCommand(executable, [], {
    input: JSON.stringify({
      allowMultipleSelection: options.allowMultipleSelection,
      canChooseDirectories: options.canChooseDirectories,
      canChooseFiles: options.canChooseFiles,
    }),
    label: "Windows file picker",
  });

  return parseFilePickerResponse(stdout).items;
}
