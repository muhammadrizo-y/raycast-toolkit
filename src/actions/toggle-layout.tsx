import { Action, Icon, type Keyboard } from "@raycast/api";
import { useContext } from "react";
import { LayoutContext } from "../hooks/context.js";
import {
  resolveToggleLayoutIcon,
  type ToggleLayoutActionIcon,
} from "./toggle-icon.js";
import {
  resolveToggleLayoutTitle,
  type ToggleLayoutActionTitle,
} from "./toggle-title.js";

/**
 * Props of `Action$.ToggleLayout`: an optional `shortcut`, `title` and `icon`.
 */
export interface ToggleLayoutActionProps {
  shortcut?: Keyboard.Shortcut;
  /**
   * Action title: one string for both layouts, or `{ list, grid }` for a
   * different title in each layout. Defaults to "Toggle Layout".
   */
  title?: ToggleLayoutActionTitle;
  /**
   * Action icon: one icon for both layouts, or `{ list, grid }` for a
   * different icon in each layout. Defaults to `Icon.AppWindowGrid2x2` while
   * the List is active and `Icon.List` while the Grid is active.
   */
  icon?: ToggleLayoutActionIcon;
}

/**
 * Toggles the surrounding `ListOrGrid` between its list and grid layout.
 * Must be used inside `ListOrGrid`.
 */
function ToggleLayoutAction({
  shortcut,
  title,
  icon,
}: ToggleLayoutActionProps) {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("Action$.ToggleLayout must be used inside ListOrGrid.");
  }

  const defaultIcon =
    context.layout === "list" ? Icon.AppWindowGrid2x2 : Icon.List;

  return (
    <Action
      title={resolveToggleLayoutTitle(title, context.layout, "Toggle Layout")}
      icon={resolveToggleLayoutIcon(icon, context.layout, defaultIcon)}
      shortcut={shortcut}
      onAction={context.toggleLayout}
    />
  );
}

export { ToggleLayoutAction as ToggleLayout };
