import type { FileSystemItem } from "@raycast/api";
import { PickFileError } from "./options.js";

/** Result of a successful (selected or cancelled) native picker run. */
export interface PickFileOutcome {
  cancelled: boolean;
  items: FileSystemItem[];
}

function invalidResponse(message: string): PickFileError {
  return new PickFileError("helper-failed", message);
}

/**
 * Parses the JSON returned by the macOS or Windows backend. Native failures
 * become a {@link PickFileError} with the native message preserved.
 */
export function parseFilePickerResponse(stdout: string): PickFileOutcome {
  const text = stdout.trim();
  if (text === "") {
    throw invalidResponse("The file picker returned no output.");
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw invalidResponse(`The file picker returned invalid JSON: ${text}`);
  }

  if (typeof value !== "object" || value === null) {
    throw invalidResponse("The file picker returned an invalid response.");
  }

  const response = value as Record<string, unknown>;
  if (response.ok !== true) {
    const code =
      response.code === "invalid-options" ? "invalid-options" : "picker-failed";
    const message =
      typeof response.message === "string" && response.message !== ""
        ? response.message
        : "Could not pick a file or folder.";
    throw new PickFileError(code, message);
  }

  const rawItems = response.items;
  if (rawItems !== undefined && !Array.isArray(rawItems)) {
    throw invalidResponse("The file picker returned an invalid item list.");
  }

  const items: FileSystemItem[] = [];
  for (const rawItem of rawItems ?? []) {
    if (
      typeof rawItem !== "object" ||
      rawItem === null ||
      typeof (rawItem as { path?: unknown }).path !== "string" ||
      (rawItem as { path: string }).path === ""
    ) {
      throw invalidResponse("The file picker returned an invalid item.");
    }
    items.push({ path: (rawItem as { path: string }).path });
  }

  if (response.cancelled === true) {
    return { cancelled: true, items: [] };
  }

  return { cancelled: false, items };
}
