import { createContext, useContext } from "react";
import type { GridZoom } from "./state.js";

export type ListOrGridLayout = "list" | "grid";

/**
 * How a Grid item renders the item's accessories:
 * - `"primary"`: only the accessory marked with `primary: true`.
 * - `"accessoryList"`: replaces the List's accessory list with one combined
 *   tooltip (one line per accessory).
 */
export type GridAccessoryMode = "primary" | "accessoryList";

export interface ListOrGridContext {
  /** The root's effective `gridAccessoryMode`. */
  gridAccessoryMode: GridAccessoryMode;
  /** The layout currently rendering. */
  layout: ListOrGridLayout;
  /** Whether the List info panel is showing (`listIsShowingDetail`). */
  listIsShowingDetail: boolean;
  /** Switches between the two layouts. */
  toggleLayout: () => void;
  /** Toggles the List info panel (`listIsShowingDetail`). */
  toggleListIsShowingDetail: () => void;
  /** The Grid zoom state — the same object `useGridZoom` returns. */
  zoom: GridZoom;
}

export const LayoutContext = createContext<ListOrGridContext | undefined>(
  undefined,
);

/**
 * The surrounding `ListOrGrid`'s current state and controls, so items and
 * custom components can adapt to the active layout without prop drilling.
 *
 * Must be called inside `ListOrGrid`; throws otherwise.
 */
export function useListOrGridContext(): ListOrGridContext {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("useListOrGridContext must be used inside ListOrGrid.");
  }

  return context;
}
