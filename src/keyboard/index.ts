import type { Keyboard } from "@raycast/api";

export { platformShortcut } from "./platform-shortcut.js";
export type { PlatformShortcutModifier } from "./platform-shortcut.js";

/**
 * Common shortcuts for toolkit interactions, mirroring Raycast's `Keyboard.Shortcut.Common`.
 *
 * None of these are applied automatically — pass one to an `Action$` component
 * through its `shortcut` prop.
 */
export const KeyboardShortcutCommon = {
  Paste: {
    macOS: { modifiers: ["cmd", "shift"], key: "v" },
    Windows: { modifiers: ["ctrl", "shift"], key: "v" },
  } satisfies Keyboard.Shortcut,
  ToggleInfoPanel: {
    macOS: { modifiers: ["cmd"], key: "i" },
    Windows: { modifiers: ["ctrl"], key: "i" },
  } satisfies Keyboard.Shortcut,
  ToggleLayout: {
    macOS: { modifiers: ["cmd"], key: "l" },
    Windows: { modifiers: ["ctrl"], key: "l" },
  } satisfies Keyboard.Shortcut,
};
