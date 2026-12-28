import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WIN32_ARM64_EXECUTABLE_BASE64 } from "../src/file-picker/win32-arm64.generated";
import { WIN32_X64_EXECUTABLE_BASE64 } from "../src/file-picker/win32-x64.generated";
import { buildMacOSPickerScript } from "../src/file-picker/macos";
import {
  PickFileError,
  resolvePickFileOptions,
} from "../src/file-picker/options";
import { parseFilePickerResponse } from "../src/file-picker/response";

function sha256(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex");
}

describe("resolvePickFileOptions", () => {
  it("matches Form.FilePicker defaults", () => {
    expect(resolvePickFileOptions()).toEqual({
      allowMultipleSelection: true,
      canChooseDirectories: false,
      canChooseFiles: true,
    });
  });

  it("keeps explicit options, including directory-only selection", () => {
    expect(
      resolvePickFileOptions({
        allowMultipleSelection: false,
        canChooseDirectories: true,
        canChooseFiles: false,
      }),
    ).toEqual({
      allowMultipleSelection: false,
      canChooseDirectories: true,
      canChooseFiles: false,
    });
  });

  it("rejects disabling both files and directories", () => {
    expect(() =>
      resolvePickFileOptions({
        canChooseDirectories: false,
        canChooseFiles: false,
      }),
    ).toThrow(PickFileError);

    try {
      resolvePickFileOptions({
        canChooseDirectories: false,
        canChooseFiles: false,
      });
    } catch (error) {
      expect(error).toMatchObject({
        name: "PickFileError",
        code: "invalid-options",
        message:
          "At least one of canChooseFiles or canChooseDirectories must be true.",
      });
    }
  });
});

describe("buildMacOSPickerScript", () => {
  it("passes all three picker options to NSOpenPanel", () => {
    const script = buildMacOSPickerScript({
      allowMultipleSelection: false,
      canChooseDirectories: true,
      canChooseFiles: true,
    });

    expect(script).toContain('ObjC.import("AppKit");');
    expect(script).toContain(
      'var request = {"allowMultipleSelection":false,"canChooseDirectories":true,"canChooseFiles":true};',
    );
    expect(script).toContain(
      "panel.setCanChooseFiles(request.canChooseFiles);",
    );
    expect(script).toContain(
      "panel.setCanChooseDirectories(request.canChooseDirectories);",
    );
    expect(script).toContain(
      "panel.setAllowsMultipleSelection(request.allowMultipleSelection);",
    );
    expect(script).toContain("panel.URLs");
  });
});

describe("parseFilePickerResponse", () => {
  it("returns selected FileSystemItems", () => {
    expect(
      parseFilePickerResponse(
        JSON.stringify({
          ok: true,
          cancelled: false,
          items: [
            { path: "C:\\Users\\me\\report.pdf" },
            { path: "C:\\Users\\me\\Projects" },
          ],
        }),
      ),
    ).toEqual({
      cancelled: false,
      items: [
        { path: "C:\\Users\\me\\report.pdf" },
        { path: "C:\\Users\\me\\Projects" },
      ],
    });
  });

  it("treats cancellation as an empty selection", () => {
    expect(
      parseFilePickerResponse(
        JSON.stringify({ ok: true, cancelled: true, items: [] }),
      ),
    ).toEqual({ cancelled: true, items: [] });
  });

  it("surfaces native picker failures", () => {
    expect(() =>
      parseFilePickerResponse(
        JSON.stringify({
          ok: false,
          code: "picker-failed",
          message: "Could not show the file picker: access denied",
        }),
      ),
    ).toThrowError(
      new PickFileError(
        "picker-failed",
        "Could not show the file picker: access denied",
      ),
    );
  });

  it("preserves invalid-options errors from the native helper", () => {
    try {
      parseFilePickerResponse(
        JSON.stringify({
          ok: false,
          code: "invalid-options",
          message: "Choose a file or a directory.",
        }),
      );
      expect.unreachable();
    } catch (error) {
      expect(error).toMatchObject({
        name: "PickFileError",
        code: "invalid-options",
        message: "Choose a file or a directory.",
      });
    }
  });

  it.each(["", "not json", "[]", "null"])(
    "rejects an invalid response payload: %j",
    (stdout) => {
      expect(() => parseFilePickerResponse(stdout)).toThrowError(PickFileError);
    },
  );

  it("rejects an item without a non-empty path", () => {
    expect(() =>
      parseFilePickerResponse(
        JSON.stringify({ ok: true, items: [{ path: "" }] }),
      ),
    ).toThrowError(PickFileError);
    expect(() =>
      parseFilePickerResponse(JSON.stringify({ ok: true, items: [{}] })),
    ).toThrowError(PickFileError);
  });
});

describe("file picker helper provenance", () => {
  const manifest = new Map(
    readFileSync(
      new URL("../assets/file-picker/file-picker-SHA256SUMS", import.meta.url),
      "utf8",
    )
      .trim()
      .split(/\r?\n/)
      .map((line) => {
        const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
        if (!match) {
          throw new Error(`Invalid file-picker-SHA256SUMS line: ${line}`);
        }
        return [match[2], match[1]] as const;
      }),
  );

  it.each([
    ["file-picker-win32-x64.exe", WIN32_X64_EXECUTABLE_BASE64],
    ["file-picker-win32-arm64.exe", WIN32_ARM64_EXECUTABLE_BASE64],
  ])("embeds %s with the published SHA-256", (asset, base64) => {
    const expected = manifest.get(asset);
    expect(expected).toMatch(/^[0-9a-f]{64}$/);
    expect(sha256(Buffer.from(base64, "base64"))).toBe(expected);
  });

  it.each(["file-picker-win32-x64.exe", "file-picker-win32-arm64.exe"])(
    "committed %s matches file-picker-SHA256SUMS",
    (asset) => {
      const executable = readFileSync(
        new URL(`../assets/file-picker/${asset}`, import.meta.url),
      );
      expect(sha256(executable)).toBe(manifest.get(asset));
    },
  );
});
