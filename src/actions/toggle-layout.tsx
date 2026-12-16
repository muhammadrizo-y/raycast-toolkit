import { Action, Icon, type Keyboard } from "@raycast/api";
import { useContext } from "react";
import { LayoutContext } from "../hooks/context.js";

function ToggleLayoutAction({ shortcut }: { shortcut?: Keyboard.Shortcut }) {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("Action$.ToggleLayout must be used inside ListOrGrid.");
  }

  const icon = context.layout === "list" ? Icon.AppWindowGrid2x2 : Icon.List;

  return (
    <Action
      title="Toggle Layout"
      icon={icon}
      shortcut={shortcut}
      onAction={context.toggleLayout}
    />
  );
}

export { ToggleLayoutAction as ToggleLayout };
