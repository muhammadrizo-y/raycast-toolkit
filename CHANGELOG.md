# Changelog

## [0.3.0] - 2026-12-28

### Added

- **Actions**: `Action$.PickFile` opens the operating system's native file/folder picker directly from an action panel, without a `Form` or submit shortcut, and passes the selected `FileSystemItem[]` to `onSelect`. It accepts `allowMultipleSelection` (default `true`), `canChooseDirectories` (default `false`), `canChooseFiles` (default `true`), plus optional `title`, `icon`, and `shortcut` overrides. Cancelling does not call `onSelect`; disabling both files and directories throws during render. On macOS, files and directories can be selected together; on Windows, file selection wins when both are enabled, matching `Form.FilePicker`. Added the `PickFileActionProps` type.
- **File picker**: Bundled Windows x64 and ARM64 picker helpers built from `rust/file-picker` with the pinned Rust toolchain, reproducible flags, and `assets/file-picker/file-picker-SHA256SUMS`; macOS uses the system `osascript` AppKit `NSOpenPanel` bridge. Added `build:native:file-picker`, `checksums:file-picker`, `verify:file-picker`, `build:embed:file-picker`, and `build:file-picker` scripts, and committed the generated embedded executables.

### Changed

- **Build**: `build:all` now verifies and embeds both the wallpaper and file picker helpers. `.github/workflows/native-helpers.yml` (replacing `wallpaper.yml`) builds both sets of Windows helpers, verifies them against their committed manifests, and attaches both sets of executables and manifests to GitHub releases. The package includes `assets/file-picker/file-picker-SHA256SUMS`.

## [0.2.1] - 2026-12-22

### Added

- **Releases**: GitHub releases for `v*` tags now use the matching `CHANGELOG.md` section as their release notes, updating existing release notes when the workflow runs.
- **Wallpaper**: `rust-toolchain.toml` pins Rust 1.98.0 for helper builds.

### Changed

- **Wallpaper**: The committed x64 and ARM64 helper executables, `assets/wallpaper/SHA256SUMS`, embedded base64 sources, and README hashes now match the binaries built and verified by `.github/workflows/wallpaper.yml` on `windows-latest`. `rust/build-wallpaper.ps1` now remaps repository, Cargo, and rustup paths and passes `/Brepro` to the MSVC linker so repeated builds with the same MSVC toolset and Windows SDK are byte-for-byte reproducible.

## [0.2.0] - 2026-12-22

### Added

- **Actions**: `Action$.ToggleLayout` and `Action$.ToggleInfoPanel` now accept `title` and `icon` props: a single value, or `{ list, grid }` for `ToggleLayout` and `{ shown, hidden }` for `ToggleInfoPanel` to pick from the current layout or info-panel state. Defaults remain `"Toggle Layout"`/`"Toggle Info Panel"` and the layout- or panel-appropriate icons. Added `ToggleLayoutActionProps`, `ToggleLayoutActionTitle`, `ToggleInfoPanelActionTitle`, `ToggleLayoutActionIcon`, and `ToggleInfoPanelActionIcon` types.
- **Actions**: `Action$.Paste` now accepts `title` and `icon` overrides for its frontmost-application defaults; when both are given, the frontmost application is not read.
- **Actions**: `Action$.ActualSize`, `Action$.ZoomIn`, and `Action$.ZoomOut` now accept `title` and `icon` overrides for their default labels and icons.
- **Keyboard**: `PlatformShortcutModifier` type and README guidance for the recommended macOS/Windows modifier pairs.
- **Wallpaper**: `.github/workflows/wallpaper.yml` builds the x64 and ARM64 helpers from Rust source on GitHub Actions, verifies the built executables against `assets/wallpaper/SHA256SUMS`, uploads them as artifacts, and attaches the executables and `SHA256SUMS` to `v*` releases. The package now ships `assets/wallpaper/SHA256SUMS`, and the README documents the helpers' provenance and SHA-256 hashes. Added `checksums:wallpaper`, `verify:wallpaper`, and `build:wallpaper` scripts.

### Changed

- **Markdown**: `/markdown` now re-exports `@chrismessina/raycast-markdown-kit` (`escapeMarkdown`, `image`, `link`, `codeBlock`, `tableCell`), replacing the built-in escaper. `escapeMarkdown` now uses markdown-kit's options (`newlines`, `emoji`) and output (hard-break newlines, escaped `=`, escaped leading indentation, blocked emoji shortcodes); the old `preserveNewlines` option was removed.
- **Keyboard**: `platformShortcut` now accepts only macOS modifiers (`cmd`, `ctrl`, `opt`, `shift`); `alt` and `windows` are excluded by type and rejected at runtime for untyped callers. `ctrl` maps to Windows `ctrl` unchanged, which the README notes is an uncommon equivalent, and combining `cmd` + `ctrl` now throws because both map to `ctrl` on Windows.
- **Wallpaper**: Embedding now verifies `assets/wallpaper/SHA256SUMS` and stamps the SHA-256 into each generated file. `build:all` (and `prepublishOnly`) verifies, re-embeds, and compiles instead of rebuilding the native helpers locally; use `build:wallpaper` to rebuild them from source.

## [0.1.1] - 2026-12-18

### Added

- **Root export**: `@muhammadrizo-y/raycast-toolkit` now exports every feature from the package root; feature subpaths remain available.
- **Actions**: `DestructiveActionConfirmAction` and `DestructiveActionConfirmOptions` types.

### Changed

- **Actions**: `Action$` members are available only through the `Action$` namespace; the duplicate named convenience-action exports (`Paste`, `ToggleInfoPanel`, `ToggleLayout`, `ActualSize`, `ZoomIn`, `ZoomOut`, `ZoomActions`) were removed.
- **Actions**: `DestructiveAction`'s `confirmAlert` now takes `DestructiveActionConfirmOptions`: `title` is required, and `icon`, `message`, `rememberUserChoice`, `primaryAction`, and `dismissAction` are optional. `primaryAction.style` defaults to `Alert.ActionStyle.Destructive` and `primaryAction.onAction` is fixed to the component's `onAction`; omitting `primaryAction` uses a destructive `Confirm` action.

## [0.1.0] - 2026-12-16

### Added

- **Actions**: `Action$` namespace and named exports for `Paste`, `ToggleInfoPanel`, `ToggleLayout`, `ActualSize`, `ZoomIn`, `ZoomOut`, `ZoomActions`, and `DestructiveAction`.
- **Components**: `ListOrGrid`, `ListOrGrid.Item`, `ListOrGrid.Section`, `ListOrGrid.Dropdown`, `ListOrGrid.EmptyView`, plus `accessoryIf` and `accessoryState` helpers.
- **Hooks**: `useGridZoom`, `useListDetail`, and `useListOrGridContext`.
- **Date**: `formatRelativeDate`.
- **Icons**: `getApplicationIcon`.
- **Keyboard**: `KeyboardShortcutCommon` and `platformShortcut`.
- **Markdown**: `escapeMarkdown`.
- **Wallpaper**: cross-platform `setWallpaper` with `current` and `every` targets, `WallpaperError`, and `WallpaperErrorCode`. Windows uses bundled x64 and ARM64 native helpers; Windows 11 24H2+ supports per-virtual-desktop wallpapers.
- **Tests**: unit tests for the markdown, keyboard, and date helpers.

[0.3.0]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.3.0
[0.2.1]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.2.1
[0.2.0]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.2.0
[0.1.1]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.1.1
[0.1.0]: https://github.com/muhammadrizo-y/raycast-toolkit/releases/tag/v0.1.0
