import { describe, expect, it } from "vitest";
import {
  KeyboardShortcutCommon,
  platformShortcut,
} from "../src/keyboard/index";
import type { PlatformShortcutModifier } from "../src/keyboard/index";

describe("platformShortcut", () => {
  it("maps macOS modifiers and keys to their Windows equivalents", () => {
    expect(platformShortcut(["cmd", "shift"], "v")).toEqual({
      macOS: { modifiers: ["cmd", "shift"], key: "v" },
      Windows: { modifiers: ["ctrl", "shift"], key: "v" },
    });
    expect(platformShortcut(["opt"], "return")).toEqual({
      macOS: { modifiers: ["opt"], key: "return" },
      Windows: { modifiers: ["alt"], key: "enter" },
    });
  });

  it("maps deleteBackward to delete on macOS and backspace on Windows", () => {
    expect(platformShortcut(["cmd"], "deleteBackward")).toEqual({
      macOS: { modifiers: ["cmd"], key: "delete" },
      Windows: { modifiers: ["ctrl"], key: "backspace" },
    });
  });

  it("leaves ctrl unchanged on Windows", () => {
    expect(platformShortcut(["ctrl", "shift"], "k")).toEqual({
      macOS: { modifiers: ["ctrl", "shift"], key: "k" },
      Windows: { modifiers: ["ctrl", "shift"], key: "k" },
    });
  });

  it("throws when cmd and ctrl are combined", () => {
    expect(() => platformShortcut(["cmd", "ctrl"], "k")).toThrow(
      'platformShortcut: "cmd" and "ctrl" both map to "ctrl" on Windows; define a Keyboard.Shortcut with separate macOS and Windows shortcuts instead.',
    );
  });

  it("rejects alt and windows for untyped callers", () => {
    expect(() =>
      platformShortcut(["alt"] as PlatformShortcutModifier[], "k"),
    ).toThrow('platformShortcut: "alt" is not a macOS modifier');
    expect(() =>
      platformShortcut(["windows"] as PlatformShortcutModifier[], "k"),
    ).toThrow('platformShortcut: "windows" is not a macOS modifier');
    expect(() =>
      platformShortcut(
        ["opt", "alt"] as unknown as PlatformShortcutModifier[],
        "k",
      ),
    ).toThrow('platformShortcut: "alt" is not a macOS modifier');
  });
});

describe("KeyboardShortcutCommon", () => {
  it("exposes platform-specific common shortcuts", () => {
    expect(KeyboardShortcutCommon.ToggleLayout).toEqual({
      macOS: { modifiers: ["cmd"], key: "l" },
      Windows: { modifiers: ["ctrl"], key: "l" },
    });
  });
});
