# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-16

### Added

- `@muhammadrizo-y/raycast-toolkit/actions`: `Action$` namespace and named exports for `Paste`, `ToggleInfoPanel`, `ToggleLayout`, `ActualSize`, `ZoomIn`, `ZoomOut`, `ZoomActions`, and `DestructiveAction`.
- `@muhammadrizo-y/raycast-toolkit/components`: `ListOrGrid`, `ListOrGrid.Item`, `ListOrGrid.Section`, `ListOrGrid.Dropdown`, `ListOrGrid.EmptyView`, plus `accessoryIf` and `accessoryState` helpers.
- `@muhammadrizo-y/raycast-toolkit/hooks`: `useGridZoom`, `useListDetail`, and `useListOrGridContext`.
- `@muhammadrizo-y/raycast-toolkit/date`: `formatRelativeDate`.
- `@muhammadrizo-y/raycast-toolkit/icons`: `getApplicationIcon`.
- `@muhammadrizo-y/raycast-toolkit/keyboard`: `KeyboardShortcutCommon` and `platformShortcut`.
- `@muhammadrizo-y/raycast-toolkit/markdown`: `escapeMarkdown`.
- `@muhammadrizo-y/raycast-toolkit/wallpaper`: cross-platform `setWallpaper` with `current` and `every` targets, `WallpaperError`, and `WallpaperErrorCode`. Windows uses bundled x64 and ARM64 native helpers; Windows 11 24H2+ supports per-virtual-desktop wallpapers.
- Unit tests for the markdown, keyboard, and date helpers.

[0.1.0]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.1.0
