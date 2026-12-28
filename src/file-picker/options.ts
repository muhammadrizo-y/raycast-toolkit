/** Picker options shared by `Action$.PickFile` and the platform backends. */
export interface PickFileOptions {
  /**
   * Whether the user can select more than one item. Defaults to `true`, like
   * `Form.FilePicker`.
   */
  allowMultipleSelection?: boolean | undefined;
  /**
   * Whether the user can select directories. Defaults to `false`, like
   * `Form.FilePicker`. On Windows, this is ignored when `canChooseFiles` is
   * `true`, matching `Form.FilePicker`.
   */
  canChooseDirectories?: boolean | undefined;
  /**
   * Whether the user can select files. Defaults to `true`, like
   * `Form.FilePicker`.
   */
  canChooseFiles?: boolean | undefined;
}

/** Fully resolved options passed to a platform backend. */
export interface ResolvedPickFileOptions {
  allowMultipleSelection: boolean;
  canChooseDirectories: boolean;
  canChooseFiles: boolean;
}

export type PickFileErrorCode =
  | "invalid-options"
  | "unsupported-platform"
  | "helper-failed"
  | "picker-failed";

/** An error raised while picking file system items. */
export class PickFileError extends Error {
  constructor(
    public readonly code: PickFileErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "PickFileError";
  }
}

/**
 * Applies the `Form.FilePicker` defaults and validates that at least one kind
 * of item can be selected.
 */
export function resolvePickFileOptions(
  options: PickFileOptions = {},
): ResolvedPickFileOptions {
  const resolved: ResolvedPickFileOptions = {
    allowMultipleSelection: options.allowMultipleSelection ?? true,
    canChooseDirectories: options.canChooseDirectories ?? false,
    canChooseFiles: options.canChooseFiles ?? true,
  };

  if (!resolved.canChooseFiles && !resolved.canChooseDirectories) {
    throw new PickFileError(
      "invalid-options",
      "At least one of canChooseFiles or canChooseDirectories must be true.",
    );
  }

  return resolved;
}
