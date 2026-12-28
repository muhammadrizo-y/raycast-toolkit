import type { FileSystemItem } from "@raycast/api";
import type { ResolvedPickFileOptions } from "./options.js";
import { runFilePickerCommand } from "./process.js";
import { parseFilePickerResponse } from "./response.js";

/**
 * Builds the JXA (`osascript -l JavaScript`) program that presents a native
 * `NSOpenPanel`. `NSOpenPanel` is the only macOS picker that can select files
 * and directories together, so the script sets the same three options that
 * `Form.FilePicker` exposes.
 */
export function buildMacOSPickerScript(
  options: ResolvedPickFileOptions,
): string {
  const request = JSON.stringify({
    allowMultipleSelection: options.allowMultipleSelection,
    canChooseDirectories: options.canChooseDirectories,
    canChooseFiles: options.canChooseFiles,
  });

  return `ObjC.import("AppKit");
var request = ${request};
function run() {
  var panel = $.NSOpenPanel.openPanel;
  panel.setCanChooseFiles(request.canChooseFiles);
  panel.setCanChooseDirectories(request.canChooseDirectories);
  panel.setAllowsMultipleSelection(request.allowMultipleSelection);
  $.NSApplication.sharedApplication.activateIgnoringOtherApps(true);
  if (Number(panel.runModal) !== 1) {
    return JSON.stringify({ ok: true, cancelled: true, items: [] });
  }
  var urls = panel.URLs;
  var count = Number(urls.count);
  var items = [];
  for (var i = 0; i < count; i += 1) {
    var path = ObjC.unwrap(urls.objectAtIndex(i).path);
    items.push({ path: String(path) });
  }
  return JSON.stringify({ ok: true, cancelled: false, items: items });
}`;
}

/** Presents the native macOS open panel and returns the selected items. */
export async function pickOnMacOS(
  options: ResolvedPickFileOptions,
): Promise<FileSystemItem[]> {
  const stdout = await runFilePickerCommand(
    "/usr/bin/osascript",
    ["-l", "JavaScript", "-e", buildMacOSPickerScript(options)],
    { label: "macOS file picker" },
  );

  return parseFilePickerResponse(stdout).items;
}
