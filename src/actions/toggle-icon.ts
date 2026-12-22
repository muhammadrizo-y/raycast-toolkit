import type { Image } from "@raycast/api";
import type { ListOrGridLayout } from "../hooks/context.js";

/**
 * Icon for `Action$.ToggleLayout`: one icon for both layouts, or
 * `{ list, grid }` to use a different icon while that layout is active.
 */
export type ToggleLayoutActionIcon =
  Image.ImageLike | { list: Image.ImageLike; grid: Image.ImageLike };

/**
 * Icon for `Action$.ToggleInfoPanel`: one icon for both states, or
 * `{ shown, hidden }` to use a different icon while the info panel is
 * shown or hidden.
 */
export type ToggleInfoPanelActionIcon =
  Image.ImageLike | { shown: Image.ImageLike; hidden: Image.ImageLike };

function isLayoutIcon(
  icon: ToggleLayoutActionIcon,
): icon is { list: Image.ImageLike; grid: Image.ImageLike } {
  return typeof icon === "object" && icon !== null && "list" in icon;
}

function isPanelIcon(
  icon: ToggleInfoPanelActionIcon,
): icon is { shown: Image.ImageLike; hidden: Image.ImageLike } {
  return typeof icon === "object" && icon !== null && "shown" in icon;
}

/** Resolves a {@link ToggleLayoutActionIcon} for the active layout. */
export function resolveToggleLayoutIcon(
  icon: ToggleLayoutActionIcon | undefined,
  layout: ListOrGridLayout,
  fallback: Image.ImageLike,
): Image.ImageLike {
  if (icon === undefined) {
    return fallback;
  }

  return isLayoutIcon(icon) ? icon[layout] : icon;
}

/** Resolves a {@link ToggleInfoPanelActionIcon} for the panel's state. */
export function resolveToggleInfoPanelIcon(
  icon: ToggleInfoPanelActionIcon | undefined,
  isShowingDetail: boolean,
  fallback: Image.ImageLike,
): Image.ImageLike {
  if (icon === undefined) {
    return fallback;
  }

  if (!isPanelIcon(icon)) {
    return icon;
  }

  return isShowingDetail ? icon.shown : icon.hidden;
}
