import type { Keyboard } from "@raycast/api";

type PlatformKey =
  Exclude<Keyboard.KeyEquivalent, "delete" | "backspace"> | "deleteBackward";

export function platformShortcut(
  modifiers: Keyboard.KeyModifier[],
  key: PlatformKey,
): Keyboard.Shortcut {
  const macOSKey: Keyboard.KeyEquivalent =
    key === "deleteBackward" ? "delete" : key;
  const WindowsKey: Keyboard.KeyEquivalent =
    key === "deleteBackward" ? "backspace" : key === "return" ? "enter" : key;

  return {
    macOS: { modifiers, key: macOSKey },
    Windows: {
      modifiers: modifiers.map((modifier) =>
        modifier === "cmd" ? "ctrl" : modifier === "opt" ? "alt" : modifier,
      ),
      key: WindowsKey,
    },
  };
}
