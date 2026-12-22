import {
  Action,
  ActionPanel,
  Icon,
  type Image,
  type Keyboard,
} from "@raycast/api";
import { useContext } from "react";
import { LayoutContext } from "../hooks/context.js";
import type { GridZoom } from "../hooks/state.js";

/** Default shortcuts for the zoom actions: ⌘/Ctrl+0, ⌘/Ctrl+=, ⌘/Ctrl+-. */
const ZoomShortcuts = {
  ActualSize: {
    macOS: { modifiers: ["cmd"], key: "0" },
    Windows: { modifiers: ["ctrl"], key: "0" },
  },
  ZoomIn: {
    macOS: { modifiers: ["cmd"], key: "=" },
    Windows: { modifiers: ["ctrl"], key: "=" },
  },
  ZoomOut: {
    macOS: { modifiers: ["cmd"], key: "-" },
    Windows: { modifiers: ["ctrl"], key: "-" },
  },
} satisfies Record<"ActualSize" | "ZoomIn" | "ZoomOut", Keyboard.Shortcut>;

/**
 * Props of the three individual zoom actions. Inside `ListOrGrid` the
 * surrounding root's zoom state is used and `zoom` can be omitted; with a
 * regular `Grid`, pass the `useGridZoom` result as `zoom`.
 */
export interface ZoomActionProps {
  /** The action's keyboard shortcut. Defaults to the action's own. */
  shortcut?: Keyboard.Shortcut;
  /** The action's title. Defaults to the action's own. */
  title?: string;
  /** The action's icon. Defaults to the action's own. */
  icon?: Image.ImageLike;
  /** The zoom state from `useGridZoom`. Required outside `ListOrGrid`. */
  zoom?: GridZoom | undefined;
}

/**
 * Props of `Action$.ZoomActions`: the same `zoom` as the individual
 * actions, but no `shortcut` — each action keeps its own default.
 */
export interface ZoomActionsProps {
  /** The zoom state from `useGridZoom`. Required outside `ListOrGrid`. */
  zoom?: GridZoom | undefined;
}

/**
 * The zoom state an action works on: the surrounding `ListOrGrid`'s state
 * when there is one (it wins, since it drives the rendered Grid), otherwise
 * the `zoom` prop. Returns `null` in List layout, where the zoom actions
 * render nothing.
 */
function useActionZoom(
  zoom: GridZoom | undefined,
  action: string,
): GridZoom | null {
  const context = useContext(LayoutContext);

  if (context !== undefined && context.layout === "list") {
    return null;
  }

  const resolved = context !== undefined ? context.zoom : zoom;

  if (resolved === undefined) {
    throw new Error(
      `Action$.${action} must be used inside ListOrGrid or receive a \`zoom\` prop from useGridZoom.`,
    );
  }

  return resolved;
}

/**
 * Resets the Grid's column count to the zoom state's default. Grid only —
 * renders nothing in List layout.
 */
function ActualSizeAction({ shortcut, title, icon, zoom }: ZoomActionProps) {
  const zoomState = useActionZoom(zoom, "ActualSize");

  if (zoomState === null) {
    return null;
  }

  return (
    <Action
      title={title ?? "Actual Size"}
      icon={icon ?? Icon.Number01}
      shortcut={shortcut ?? ZoomShortcuts.ActualSize}
      onAction={() => zoomState.setColumns(zoomState.default)}
    />
  );
}

/**
 * Zooms the Grid in — fewer columns, bigger tiles. Grid only — renders
 * nothing in List layout.
 */
function ZoomInAction({ shortcut, title, icon, zoom }: ZoomActionProps) {
  const zoomState = useActionZoom(zoom, "ZoomIn");

  if (zoomState === null) {
    return null;
  }

  const { columns, setColumns, steps } = zoomState;
  const index = steps.indexOf(columns);

  return (
    <Action
      title={title ?? "Zoom In"}
      icon={icon ?? Icon.PlusCircle}
      shortcut={shortcut ?? ZoomShortcuts.ZoomIn}
      onAction={() => setColumns(steps[index - 1] ?? columns)}
    />
  );
}

/**
 * Zooms the Grid out — more columns, smaller tiles. Grid only — renders
 * nothing in List layout.
 */
function ZoomOutAction({ shortcut, title, icon, zoom }: ZoomActionProps) {
  const zoomState = useActionZoom(zoom, "ZoomOut");

  if (zoomState === null) {
    return null;
  }

  const { columns, setColumns, steps } = zoomState;
  const index = steps.indexOf(columns);

  return (
    <Action
      title={title ?? "Zoom Out"}
      icon={icon ?? Icon.MinusCircle}
      shortcut={shortcut ?? ZoomShortcuts.ZoomOut}
      onAction={() => setColumns(steps[index + 1] ?? columns)}
    />
  );
}

/**
 * An `ActionPanel.Section` titled "Zoom" with `Action$.ActualSize`,
 * `Action$.ZoomIn` and `Action$.ZoomOut`, sharing one `zoom` — so outside
 * `ListOrGrid` the whole group wires to your `useGridZoom` state in one
 * place. Grid only — renders nothing in List layout.
 */
function ZoomActionsGroup({ zoom }: ZoomActionsProps) {
  const zoomState = useActionZoom(zoom, "ZoomActions");

  if (zoomState === null) {
    return null;
  }

  return (
    <ActionPanel.Section title="Zoom">
      <ActualSizeAction zoom={zoomState} />
      <ZoomInAction zoom={zoomState} />
      <ZoomOutAction zoom={zoomState} />
    </ActionPanel.Section>
  );
}

export {
  ActualSizeAction as ActualSize,
  ZoomActionsGroup as ZoomActions,
  ZoomInAction as ZoomIn,
  ZoomOutAction as ZoomOut,
};
