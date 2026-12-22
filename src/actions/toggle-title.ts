import type { ListOrGridLayout } from "../hooks/context.js";

/**
 * Title for `Action$.ToggleLayout`: one string for both layouts, or
 * `{ list, grid }` to use a different title while that layout is active.
 */
export type ToggleLayoutActionTitle = string | { list: string; grid: string };

/**
 * Title for `Action$.ToggleInfoPanel`: one string for both states, or
 * `{ shown, hidden }` to use a different title while the info panel is
 * shown or hidden.
 */
export type ToggleInfoPanelActionTitle =
  string | { shown: string; hidden: string };

/** Resolves a {@link ToggleLayoutActionTitle} for the active layout. */
export function resolveToggleLayoutTitle(
  title: ToggleLayoutActionTitle | undefined,
  layout: ListOrGridLayout,
  fallback: string,
): string {
  if (title === undefined) {
    return fallback;
  }

  return typeof title === "string" ? title : title[layout];
}

/** Resolves a {@link ToggleInfoPanelActionTitle} for the panel's state. */
export function resolveToggleInfoPanelTitle(
  title: ToggleInfoPanelActionTitle | undefined,
  isShowingDetail: boolean,
  fallback: string,
): string {
  if (title === undefined) {
    return fallback;
  }

  return typeof title === "string"
    ? title
    : isShowingDetail
      ? title.shown
      : title.hidden;
}
