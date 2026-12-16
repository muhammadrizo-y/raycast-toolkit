import { Action, Icon, type Keyboard } from "@raycast/api";
import { useContext } from "react";
import { LayoutContext } from "../hooks/context.js";
import type { ListDetail } from "../hooks/state.js";

/**
 * Props of `Action$.ToggleInfoPanel`: a `shortcut` plus the info-panel state
 * from `useListDetail`. Inside `ListOrGrid` the state comes from context and
 * `detail` can be omitted; with a regular `List`, pass the `useListDetail`
 * result as `detail`.
 */
export interface ToggleInfoPanelActionProps {
  /** The state from `useListDetail`. Required outside `ListOrGrid`. */
  detail?: ListDetail | undefined;
  shortcut?: Keyboard.Shortcut;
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

  return (
    <Action
      title="Toggle Info Panel"
      icon={Icon.AppWindowSidebarLeft}
      shortcut={shortcut}
      onAction={toggle}
    />
  );
}

export { ToggleInfoPanelAction as ToggleInfoPanel };
