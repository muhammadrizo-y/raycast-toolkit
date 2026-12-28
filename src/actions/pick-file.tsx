import {
  Action,
  Icon,
  showToast,
  Toast,
  type FileSystemItem,
  type Image,
  type Keyboard,
} from "@raycast/api";
import {
  pickFileSystemItems,
  resolvePickFileOptions,
  type PickFileOptions,
} from "../file-picker/index.js";

/**
 * Props of `Action$.PickFile`: the native `Form.FilePicker` selection options,
 * optional `title`/`icon`/`shortcut` overrides, and the `onSelect` callback.
 * `onSelect` is not called when the user cancels the picker.
 */
export interface PickFileActionProps extends PickFileOptions {
  /** Action title. Defaults to `"Pick File"`. */
  title?: string;
  /** Action icon. Defaults to `Icon.Document`. */
  icon?: Image.ImageLike;
  /** Optional keyboard shortcut for the action. */
  shortcut?: Keyboard.Shortcut;
  /**
   * Called with the selected items after the user confirms the picker. Not
   * called when the picker is cancelled.
   */
  onSelect: (items: FileSystemItem[]) => void | Promise<void>;
}

/**
 * Opens the operating system's native file/folder picker and passes the
 * selected `FileSystemItem`s to `onSelect`. On Windows, choosing files takes
 * precedence over choosing directories when both are enabled, matching
 * `Form.FilePicker`.
 */
function PickFileAction({
  allowMultipleSelection,
  canChooseDirectories,
  canChooseFiles,
  title,
  icon,
  shortcut,
  onSelect,
}: PickFileActionProps) {
  // Validate during render so an impossible selection mode fails before the
  // user triggers the action.
  const options = resolvePickFileOptions({
    allowMultipleSelection,
    canChooseDirectories,
    canChooseFiles,
  });

  const handleAction = async () => {
    try {
      const items = await pickFileSystemItems(options);
      if (items.length > 0) {
        await onSelect(items);
      }
    } catch (error) {
      await showToast({
        style: Toast.Style.Failure,
        title: "File Picker Failed",
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  return (
    <Action
      title={title ?? "Pick File"}
      icon={icon ?? Icon.Document}
      shortcut={shortcut}
      onAction={() => {
        void handleAction();
      }}
    />
  );
}

export { PickFileAction as PickFile };
