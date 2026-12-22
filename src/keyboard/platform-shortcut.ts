import type { Keyboard } from "@raycast/api";

type PlatformKey =
  Exclude<Keyboard.KeyEquivalent, "delete" | "backspace"> | "deleteBackward";

/**
 * A macOS modifier accepted by {@link platformShortcut}. `alt` and `windows`
 * are Windows modifiers; use `opt` instead of `alt`.
 */
export type PlatformShortcutModifier = Exclude<
  Keyboard.KeyModifier,
  "alt" | "windows"
>;

const ALLOWED_MODIFIERS: readonly string[] = ["cmd", "ctrl", "opt", "shift"];

/**
 * Builds one `Keyboard.Shortcut` with platform-specific keys and modifier
 * mapping: `cmd` maps to `ctrl` on Windows, `opt` maps to `alt`, and
 * `deleteBackward` / `return` become the platform's Delete/Backspace and
 * Return/Enter keys.
 *
 * Pass macOS modifiers only (`cmd`, `ctrl`, `opt`, `shift`). Prefer `cmd`
 * over `ctrl` for cross-platform shortcuts: `ctrl` maps to Windows `ctrl`
 * unchanged, which is usually an uncommon equivalent. `alt` and `windows`
 * are excluded from the type (and rejected at runtime for untyped callers).
 *
 * Throws when both `cmd` and `ctrl` are passed, because both map to `ctrl`
 * on Windows. For a shortcut whose Windows modifiers differ, define
 * `Keyboard.Shortcut` manually instead:
 *
 * ```ts
 * const shortcut: Keyboard.Shortcut = {
 *   macOS: { modifiers: ["cmd", "opt"], key: "k" },
 *   Windows: { modifiers: ["ctrl", "alt", "shift"], key: "k" },
 * };
 * ```
 */
export function platformShortcut(
  modifiers: PlatformShortcutModifier[],
  key: PlatformKey,
): Keyboard.Shortcut {
  for (const modifier of modifiers) {
    if (!ALLOWED_MODIFIERS.includes(modifier)) {
      throw new Error(
        `platformShortcut: "${String(modifier)}" is not a macOS modifier; use one of: cmd, ctrl, opt, shift.`,
      );
    }
  }

  if (modifiers.includes("cmd") && modifiers.includes("ctrl")) {
    throw new Error(
      'platformShortcut: "cmd" and "ctrl" both map to "ctrl" on Windows; define a Keyboard.Shortcut with separate macOS and Windows shortcuts instead.',
    );
  }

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
