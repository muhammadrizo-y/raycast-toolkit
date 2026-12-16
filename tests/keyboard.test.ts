import { describe, expect, it } from "vitest";
import {
  KeyboardShortcutCommon,
  platformShortcut,
} from "../src/keyboard/index";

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
});

describe("KeyboardShortcutCommon", () => {
  it("exposes platform-specific common shortcuts", () => {
    expect(KeyboardShortcutCommon.ToggleLayout).toEqual({
      macOS: { modifiers: ["cmd"], key: "l" },
      Windows: { modifiers: ["ctrl"], key: "l" },
    });
  });
});
