import { spawn } from "node:child_process";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { environment } from "@raycast/api";
import { runAppleScript } from "@raycast/utils";
import { WIN32_ARM64_EXECUTABLE_BASE64 } from "./win32-arm64.generated.js";
import { WIN32_X64_EXECUTABLE_BASE64 } from "./win32-x64.generated.js";

export type WallpaperTarget = "current" | "every";

export interface SetWallpaperOptions {
  /**
   * Which display target to use. Defaults to `"current"` on both platforms.
   * On Windows 10, `"current"` means the monitor under the pointer and
   * `"every"` means all monitors; virtual desktops share the system
   * wallpaper. On Windows 11 24H2 (build 26100.2605 or later), Windows
   * stores a wallpaper per virtual desktop. When more than one desktop
   * exists, `"current"` updates the active virtual desktop and `"every"`
   * updates every virtual desktop; each wallpaper applies to all monitors
   * on that desktop. With a single desktop, `"current"` still targets the
   * monitor under the pointer. If the pointer is between displays, Windows
   * selects the nearest monitor. On macOS, the target is passed to System
   * Events as `current desktop` or `every desktop`; it does not enumerate
   * inactive Mission Control Spaces.
   */
  target?: WallpaperTarget;
}

export type WallpaperErrorCode =
  | "empty-path"
  | "file-not-found"
  | "file-access"
  | "not-a-file"
  | "unsupported-platform"
  | "invalid-target"
  | "virtual-desktop-unsupported"
  | "virtual-desktop-failed"
  | "set-failed";

/** An error returned by {@link setWallpaper}. */
export class WallpaperError extends Error {
  constructor(
    public readonly code: WallpaperErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "WallpaperError";
  }
}

/**
 * Sets a local image as the desktop wallpaper on macOS or Windows.
 *
 * On macOS, `"current"` and `"every"` are passed to System Events' desktop
 * objects. These are display/desktop-picture targets, not a way to enumerate
 * every inactive Mission Control Space. On Windows 10, `"current"` changes
 * the monitor under the pointer and `"every"` changes all monitors. On
 * Windows 11 24H2 and later, wallpapers are stored per virtual desktop. With
 * multiple desktops, `"current"` updates the active virtual desktop and
 * `"every"` updates every virtual desktop; each wallpaper applies to all
 * monitors on that desktop. With a single desktop, `"current"` still targets
 * the monitor under the pointer. The default target is `"current"` on both
 * platforms.
 *
 * This function does not download the image or show UI. It rejects with a
 * {@link WallpaperError} when the path is invalid, the platform is
 * unsupported, or the operating system cannot apply the wallpaper.
 */
export async function setWallpaper(
  path: string,
  { target = "current" }: SetWallpaperOptions = {},
): Promise<void> {
  if (typeof path !== "string" || path.trim() === "") {
    throw new WallpaperError(
      "empty-path",
      "A wallpaper file path is required.",
    );
  }

  if (target !== "current" && target !== "every") {
    throw new WallpaperError(
      "invalid-target",
      'Wallpaper target must be "current" or "every".',
    );
  }

  if (process.platform !== "darwin" && process.platform !== "win32") {
    throw new WallpaperError(
      "unsupported-platform",
      `Setting wallpaper is not supported on ${process.platform}.`,
    );
  }

  const filePath = resolve(path);
  try {
    const file = await stat(filePath);
    if (!file.isFile()) {
      throw new WallpaperError(
        "not-a-file",
        `Wallpaper path is not a file: ${filePath}`,
      );
    }
  } catch (error) {
    if (error instanceof WallpaperError) {
      throw error;
    }

    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      throw new WallpaperError(
        "file-not-found",
        `Wallpaper file not found: ${filePath}`,
        { cause: error },
      );
    }

    throw new WallpaperError(
      "file-access",
      `Could not access wallpaper file: ${filePath}`,
      { cause: error },
    );
  }

  try {
    if (process.platform === "darwin") {
      await setWallpaperMacOS(filePath, target);
    } else {
      await setWallpaperWindows(filePath, target);
    }
  } catch (error) {
    if (error instanceof WallpaperError) {
      throw error;
    }

    const detail = error instanceof Error ? error.message : String(error);
    const permissionHint =
      process.platform === "darwin"
        ? " Check that Raycast is allowed to control System Events in System Settings > Privacy & Security > Automation."
        : "";
    throw new WallpaperError(
      "set-failed",
      `Could not set wallpaper: ${detail}.${permissionHint}`,
      { cause: error },
    );
  }
}

async function setWallpaperMacOS(
  filePath: string,
  target: WallpaperTarget,
): Promise<void> {
  // JSON.stringify produces a quoted AppleScript string and escapes quotes,
  // backslashes and control characters in user-controlled paths.
  const script = `
set wallpaperFile to alias (POSIX file ${JSON.stringify(filePath)})
tell application "System Events"
  tell ${target} desktop
    set picture to (wallpaperFile as text)
  end tell
end tell
return "ok"
`;

  const result = await runAppleScript(script);
  if (result.trim() !== "ok") {
    throw new Error(
      result.trim() || "System Events did not confirm the change.",
    );
  }
}

async function setWallpaperWindows(
  filePath: string,
  target: WallpaperTarget,
): Promise<void> {
  const executable = await prepareWallpaperExecutable();

  const response = await runWallpaperExecutable(executable, {
    command: "set-wallpaper",
    path: filePath,
    target,
  });

  if (!response.ok) {
    throw new WallpaperError(
      normalizeNativeCode(response.code),
      response.message ?? "Could not set wallpaper.",
    );
  }
}

interface WallpaperExecutableRequest {
  command: "set-wallpaper";
  path: string;
  target: WallpaperTarget;
}

interface WallpaperExecutableResponse {
  ok: boolean;
  code?: string;
  message?: string;
}

interface WindowsExecutable {
  fileName: string;
  base64: string;
}

const WINDOWS_EXECUTABLES: Partial<
  Record<NodeJS.Architecture, WindowsExecutable>
> = {
  arm64: {
    fileName: "win32-arm64.exe",
    base64: WIN32_ARM64_EXECUTABLE_BASE64,
  },
  x64: {
    fileName: "win32-x64.exe",
    base64: WIN32_X64_EXECUTABLE_BASE64,
  },
};

let preparedExecutable: Promise<string> | undefined;

async function prepareWallpaperExecutable(): Promise<string> {
  if (preparedExecutable !== undefined) {
    return preparedExecutable;
  }

  preparedExecutable = copyWallpaperExecutable();
  return preparedExecutable;
}

async function copyWallpaperExecutable(): Promise<string> {
  const executable = WINDOWS_EXECUTABLES[process.arch];

  if (executable === undefined) {
    throw new WallpaperError(
      "unsupported-platform",
      `Unsupported Windows architecture: ${process.arch}.`,
    );
  }

  const installedDirectory = join(
    environment.supportPath,
    "raycast-toolkit",
    "wallpaper",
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
    throw new WallpaperError(
      "set-failed",
      `Could not stage the wallpaper executable: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }

  return installedExecutable;
}

async function runWallpaperExecutable(
  executable: string,
  request: WallpaperExecutableRequest,
): Promise<WallpaperExecutableResponse> {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(executable, [], {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.on("error", rejectPromise);
    child.on("close", (exitCode) => {
      const text = stdout.trim();
      if (text === "") {
        rejectPromise(
          new Error(
            stderr.trim() ||
              `Wallpaper executable exited with code ${exitCode ?? "unknown"}.`,
          ),
        );
        return;
      }

      try {
        resolvePromise(JSON.parse(text) as WallpaperExecutableResponse);
      } catch (error) {
        rejectPromise(
          new Error(`Wallpaper executable returned invalid JSON: ${text}`, {
            cause: error,
          }),
        );
      }
    });

    child.stdin.end(JSON.stringify(request));
  });
}

function normalizeNativeCode(code: string | undefined): WallpaperErrorCode {
  if (
    code === "empty-path" ||
    code === "file-not-found" ||
    code === "not-a-file" ||
    code === "invalid-target" ||
    code === "virtual-desktop-unsupported" ||
    code === "virtual-desktop-failed" ||
    code === "set-failed"
  ) {
    return code;
  }

  return "set-failed";
}
