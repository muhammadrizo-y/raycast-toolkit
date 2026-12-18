# Changelog

## [0.1.1] - 2026-12-18

### Added

- **root export**: `@muhammadrizo-y/raycast-toolkit` now exports every feature from the package root; feature subpaths remain available.
- **actions**: `DestructiveActionConfirmAction` and `DestructiveActionConfirmOptions` types.

### Changed

- **actions**: `Action$` members are available only through the `Action$` namespace; the duplicate named convenience-action exports (`Paste`, `ToggleInfoPanel`, `ToggleLayout`, `ActualSize`, `ZoomIn`, `ZoomOut`, `ZoomActions`) were removed.
- **actions**: `DestructiveAction`'s `confirmAlert` now takes `DestructiveActionConfirmOptions`: `title` is required, and `icon`, `message`, `rememberUserChoice`, `primaryAction`, and `dismissAction` are optional. `primaryAction.style` defaults to `Alert.ActionStyle.Destructive` and `primaryAction.onAction` is fixed to the component's `onAction`; omitting `primaryAction` uses a destructive `Confirm` action.

## [0.1.0] - 2026-12-16

### Added

- **actions**: `Action$` namespace and named exports for `Paste`, `ToggleInfoPanel`, `ToggleLayout`, `ActualSize`, `ZoomIn`, `ZoomOut`, `ZoomActions`, and `DestructiveAction`.
- **components**: `ListOrGrid`, `ListOrGrid.Item`, `ListOrGrid.Section`, `ListOrGrid.Dropdown`, `ListOrGrid.EmptyView`, plus `accessoryIf` and `accessoryState` helpers.
- **hooks**: `useGridZoom`, `useListDetail`, and `useListOrGridContext`.
- **date**: `formatRelativeDate`.
- **icons**: `getApplicationIcon`.
- **keyboard**: `KeyboardShortcutCommon` and `platformShortcut`.
- **markdown**: `escapeMarkdown`.
- **wallpaper**: cross-platform `setWallpaper` with `current` and `every` targets, `WallpaperError`, and `WallpaperErrorCode`. Windows uses bundled x64 and ARM64 native helpers; Windows 11 24H2+ supports per-virtual-desktop wallpapers.
- **tests**: unit tests for the markdown, keyboard, and date helpers.

[0.1.1]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.1.1
[0.1.0]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.1.0
