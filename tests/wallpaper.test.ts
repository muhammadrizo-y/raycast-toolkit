import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WIN32_ARM64_EXECUTABLE_BASE64 } from "../src/wallpaper/win32-arm64.generated";
import { WIN32_X64_EXECUTABLE_BASE64 } from "../src/wallpaper/win32-x64.generated";

function sha256(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex");
}

const manifest = new Map(
  readFileSync(
    new URL("../assets/wallpaper/SHA256SUMS", import.meta.url),
    "utf8",
  )
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
      if (!match) {
        throw new Error(`Invalid SHA256SUMS line: ${line}`);
      }
      return [match[2], match[1]] as const;
    }),
);

describe("wallpaper helper provenance", () => {
  it.each([
    ["win32-x64.exe", WIN32_X64_EXECUTABLE_BASE64],
    ["win32-arm64.exe", WIN32_ARM64_EXECUTABLE_BASE64],
  ])("embeds %s with the published SHA-256", (asset, base64) => {
    const expected = manifest.get(asset);
    expect(expected).toMatch(/^[0-9a-f]{64}$/);

    const embedded = Buffer.from(base64, "base64");
    expect(sha256(embedded)).toBe(expected);
  });

  it.each(["win32-x64.exe", "win32-arm64.exe"])(
    "committed %s matches SHA256SUMS",
    (asset) => {
      const executable = readFileSync(
        new URL(`../assets/wallpaper/${asset}`, import.meta.url),
      );
      expect(sha256(executable)).toBe(manifest.get(asset));
    },
  );
});
