import { Action, Icon, type Keyboard } from "@raycast/api";
import { useContext } from "react";
import { LayoutContext } from "../hooks/context.js";
import type { ListDetail } from "../hooks/state.js";
import {
  resolveToggleInfoPanelIcon,
  type ToggleInfoPanelActionIcon,
} from "./toggle-icon.js";
import {
  resolveToggleInfoPanelTitle,
  type ToggleInfoPanelActionTitle,
} from "./toggle-title.js";

/**
 * Props of `Action$.ToggleInfoPanel`: a `shortcut`, a `title`, an `icon`,
 * plus the info-panel state from `useListDetail`. Inside `ListOrGrid` the
 * state comes from context and `detail` can be omitted; with a regular
 * `List`, pass the `useListDetail` result as `detail`.
 */
export interface ToggleInfoPanelActionProps {
  /** The state from `useListDetail`. Required outside `ListOrGrid`. */
  detail?: ListDetail | undefined;
  shortcut?: Keyboard.Shortcut;
  /**
   * Action title: one string for both states, or `{ shown, hidden }` to use
   * a different title while the info panel is shown or hidden. Defaults to
   * "Toggle Info Panel".
   */
  title?: ToggleInfoPanelActionTitle;
  /**
   * Action icon: one icon for both states, or `{ shown, hidden }` to use a
   * different icon while the info panel is shown or hidden. Defaults to
   * `Icon.AppWindowSidebarLeft`.
   */
  icon?: ToggleInfoPanelActionIcon;
}

/**
 * Toggles the List's info panel — the native `isShowingDetail`. Inside
 * `ListOrGrid` it uses the root's `listIsShowingDetail` state and renders
 * nothing in Grid layout; with a regular `List`, pass the `useListDetail`
 * result as `detail` and render it in that List's action panel.
 */
function ToggleInfoPanelAction({
  detail,
  shortcut,
  title,
  icon,
}: ToggleInfoPanelActionProps) {
  const context = useContext(LayoutContext);

  if (context !== undefined && context.layout !== "list") {
    return null;
  }

  const toggle =
    context !== undefined ? context.toggleListIsShowingDetail : detail?.toggle;

  if (toggle === undefined) {
    throw new Error(
      "Action$.ToggleInfoPanel must be used inside ListOrGrid or receive a `detail` prop from useListDetail.",
    );
  }

  const isShowingDetail =
    context !== undefined
      ? context.listIsShowingDetail
      : detail!.isShowingDetail;

  return (
    <Action
      title={resolveToggleInfoPanelTitle(
        title,
        isShowingDetail,
        "Toggle Info Panel",
      )}
      icon={resolveToggleInfoPanelIcon(
        icon,
        isShowingDetail,
        Icon.AppWindowSidebarLeft,
      )}
      shortcut={shortcut}
      onAction={toggle}
    />
  );
}

export { ToggleInfoPanelAction as ToggleInfoPanel };
