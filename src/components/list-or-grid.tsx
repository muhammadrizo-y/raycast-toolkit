import { Grid, Icon, List, type Image } from "@raycast/api";
import { useContext, type ReactElement, type ReactNode } from "react";
import { formatRelativeDate } from "../date/index.js";
import {
  LayoutContext,
  type GridAccessoryMode,
  type ListOrGridLayout,
} from "../hooks/context.js";
import {
  useGridZoom,
  useListDetail,
  usePersistedState,
  type GridZoomConfig,
  type ListOrGridPersistedState,
} from "../hooks/state.js";
import type {
  ListOrGridAccessory,
  ListOrGridAccessoryIcon,
  ListOrGridAccessorySlot,
  PerLayoutAccessoryIcons,
} from "./accessories.js";

type NativeListAccessory = List.Item.Accessory;

/**
 * Root props the native `List` and `Grid` share, forwarded to whichever
 * layout is active: filtering, search bar, selection and pagination.
 */
type SharedRootProps = Pick<
  List.Props,
  | "filtering"
  | "isLoading"
  | "onSearchTextChange"
  | "onSelectionChange"
  | "pagination"
  | "searchBarPlaceholder"
  | "searchText"
  | "selectedItemId"
  | "throttle"
>;

export interface ListOrGridProps extends SharedRootProps {
  /**
   * Forwarded to the native `List` and `Grid` root: a reference to an
   * `ActionPanel`, shown only when there aren't any children — exactly as
   * natively, it is an empty-state panel and does not apply to items.
   */
  actions?: ReactNode;
  children?: ReactNode;
  /**
   * The layout state: `default` is the layout on first use, `cache` the key
   * it is persisted under — or `false` to keep it in memory only. Omit the
   * prop for no persistence and the `"list"` default.
   */
  layout?: ListOrGridPersistedState<ListOrGridLayout>;
  /**
   * The List info panel's visibility (the native `List` `isShowingDetail`
   * prop), with the same `default`/`cache` semantics as `layout`, toggled
   * by `Action$.ToggleInfoPanel`. List only; ignored in Grid layout.
   */
  listIsShowingDetail?: ListOrGridPersistedState<
    Exclude<List.Props["isShowingDetail"], undefined>
  >;
  /**
   * The default `gridAccessoryMode` for items; a `ListOrGrid.Item` can
   * override it with its own `gridAccessoryMode`.
   * Defaults to `"accessoryList"`.
   *
   * @defaultValue "accessoryList"
   */
  gridAccessoryMode?: GridAccessoryMode;
  /** The native `Grid` `aspectRatio` prop. Grid only. Defaults to `1`. */
  gridAspectRatio?: Exclude<Grid.Props["aspectRatio"], undefined>;
  /**
   * The Grid's column count (1-8) and the zoom state behind the Grid zoom
   * actions: a plain number for the starting count, or
   * `{ default, cache, min, max }` to persist it and bound it — the same
   * `default`/`cache` semantics as `layout`. See `useGridZoom`. Grid only.
   * Defaults to `5`.
   */
  gridColumns?: number | GridZoomConfig;
  /** The native `Grid` `fit` prop. Grid only. Defaults to `"contain"`. */
  gridFit?: Exclude<Grid.Props["fit"], undefined>;
  /** The native `Grid` `inset` prop. Grid only. */
  gridInset?: Exclude<Grid.Props["inset"], undefined>;
  navigationTitle?: string;
  /**
   * The dropdown shown on the right-hand side of the search bar, in both
   * layouts: pass a `ListOrGrid.Dropdown` element.
   */
  searchBarAccessory?: ReactElement<ListOrGridDropdownProps> | undefined | null;
}

/**
 * Props of `ListOrGrid.Dropdown`: the native `List.Dropdown` props, which are
 * the same as `Grid.Dropdown`'s — List and Grid share the one component.
 */
export type ListOrGridDropdownProps = List.Dropdown.Props;

/** Props of `ListOrGrid.EmptyView`. */
export type ListOrGridEmptyViewProps = List.EmptyView.Props;

export interface ListOrGridSectionProps extends Pick<
  List.Section.Props,
  "children" | "subtitle" | "title"
> {
  /** The native `Grid.Section` `aspectRatio` prop. Grid only. Defaults to `1`. */
  gridAspectRatio?: Exclude<Grid.Section.Props["aspectRatio"], undefined>;
  /**
   * The native `Grid.Section` `columns` prop (1-8). Grid only. Defaults to
   * `5`.
   */
  gridColumns?: Exclude<Grid.Section.Props["columns"], undefined>;
  /** The native `Grid.Section` `fit` prop. Grid only. Defaults to `"contain"`. */
  gridFit?: Exclude<Grid.Section.Props["fit"], undefined>;
  /** The native `Grid.Section` `inset` prop. Grid only. */
  gridInset?: Exclude<Grid.Section.Props["inset"], undefined>;
}

type LayoutSpecificContent = {
  listIcon: NonNullable<List.Item.Props["icon"]>;
  gridContent: NonNullable<Grid.Item.Props["content"]>;
};

export type ListOrGridContent =
  | (NonNullable<List.Item.Props["icon"]> &
      NonNullable<Grid.Item.Props["content"]>)
  | LayoutSpecificContent;

/** The native `List.Item` `title` value: a string or `{ value, tooltip }`. */
type NativeItemTitle = List.Item.Props["title"];

/** The native `List.Item` `subtitle` value (never `undefined`). */
type NativeItemSubtitle = Exclude<List.Item.Props["subtitle"], undefined>;

/** The native item `quickLook` value (never `undefined`). */
type NativeItemQuickLook = NonNullable<List.Item.Props["quickLook"]>;

/**
 * The per-layout object form of {@link ListOrGridTitle}: one title per
 * layout. Both entries are required — a title always renders.
 */
type PerLayoutTitles = { list: NativeItemTitle; grid: NativeItemTitle };

/**
 * The per-layout object form of {@link ListOrGridSubtitle}: one subtitle per
 * layout, where a missing or `null` entry means no subtitle there.
 */
type PerLayoutSubtitles = {
  list?: NativeItemSubtitle | undefined | null;
  grid?: NativeItemSubtitle | undefined | null;
};

/**
 * The per-layout object form of {@link ListOrGridQuickLook}: one Quick Look
 * target per layout, where a missing or `null` entry means none there.
 */
type PerLayoutQuickLooks = {
  list?: NativeItemQuickLook | undefined | null;
  grid?: NativeItemQuickLook | undefined | null;
};

/**
 * An item's title: the native `List.Item` shape used in both layouts, or
 * `{ list, grid }` to give each layout its own title. A Grid entry's
 * tooltip is dropped, as in the plain form.
 */
export type ListOrGridTitle = NativeItemTitle | PerLayoutTitles;

/**
 * An item's subtitle: the native `List.Item` shape used in both layouts, or
 * `{ list, grid }` to pick one per layout — a missing or `null` entry means
 * no subtitle in that layout.
 */
export type ListOrGridSubtitle = NativeItemSubtitle | PerLayoutSubtitles;

/**
 * An item's Quick Look target: one value used in both layouts, or
 * `{ list, grid }` to pick one per layout — a missing or `null` entry means
 * no Quick Look in that layout.
 */
export type ListOrGridQuickLook = NativeItemQuickLook | PerLayoutQuickLooks;

export interface ListOrGridItemProps
  extends
    Pick<List.Item.Props, "id" | "keywords">,
    Pick<Grid.Item.Props, "id" | "keywords"> {
  accessories?: readonly ListOrGridAccessorySlot[] | null;
  actions?: ReactNode;
  content: ListOrGridContent;
  /**
   * Overrides the surrounding `ListOrGrid`'s `gridAccessoryMode` for this
   * item.
   */
  gridAccessoryMode?: GridAccessoryMode;
  /**
   * The `List.Item.Detail` rendered in List layout while the info panel is
   * showing (see `listIsShowingDetail` and `Action$.ToggleInfoPanel`).
   * List only; ignored in Grid layout.
   */
  listDetail?: List.Item.Props["detail"];
  /**
   * The file to preview with Quick Look (see `Action.ToggleQuickLook`): the
   * native value used in both layouts, or `{ list, grid }` to pick one per
   * layout — a missing or `null` entry means no Quick Look in that layout.
   */
  quickLook?: ListOrGridQuickLook;
  /**
   * The item's subtitle in the native `List.Item` shape (a string, or an
   * object with `value` and `tooltip`) used in both layouts, or
   * `{ list, grid }` to pick one per layout — a missing or `null` entry
   * means no subtitle in that layout. The tooltip is shown in List layout
   * and ignored in Grid layout.
   */
  subtitle?: ListOrGridSubtitle;
  /**
   * The item's title in the native `List.Item` shape (a string, or an
   * object with `value` and `tooltip`) used in both layouts, or
   * `{ list, grid }` to give each layout its own title. The tooltip is
   * shown in List layout and ignored in Grid layout.
   */
  title: ListOrGridTitle;
}

function isLayoutSpecificContent(
  content: ListOrGridContent,
): content is LayoutSpecificContent {
  return (
    typeof content === "object" && content !== null && "listIcon" in content
  );
}

function isIconOnlyAccessory(accessory: ListOrGridAccessory): boolean {
  return (
    !("tag" in accessory) && !("date" in accessory) && !("text" in accessory)
  );
}

function isPerLayoutIcons(
  icon: ListOrGridAccessoryIcon,
): icon is PerLayoutAccessoryIcons {
  return (
    typeof icon === "object" &&
    icon !== null &&
    ("list" in icon || "grid" in icon)
  );
}

/**
 * The icon an accessory renders in the given layout: the object form picks
 * `list` or `grid`, and a missing or `null` entry means no icon there.
 */
function resolveAccessoryIcon(
  icon: ListOrGridAccessoryIcon | undefined | null,
  layout: ListOrGridLayout,
): Image.ImageLike | undefined {
  if (icon === null || icon === undefined) {
    return undefined;
  }

  if (isPerLayoutIcons(icon)) {
    return (layout === "list" ? icon.list : icon.grid) ?? undefined;
  }

  return icon;
}

function isPerLayoutTitle(title: ListOrGridTitle): title is PerLayoutTitles {
  return typeof title === "object" && title !== null && "list" in title;
}

function isPerLayoutSubtitle(
  subtitle: ListOrGridSubtitle,
): subtitle is PerLayoutSubtitles {
  return (
    typeof subtitle === "object" &&
    subtitle !== null &&
    ("list" in subtitle || "grid" in subtitle)
  );
}

function isPerLayoutQuickLook(
  quickLook: ListOrGridQuickLook,
): quickLook is PerLayoutQuickLooks {
  return (
    typeof quickLook === "object" &&
    quickLook !== null &&
    ("list" in quickLook || "grid" in quickLook)
  );
}

/**
 * The title the item renders in the given layout: the object form picks
 * `list` or `grid` (both entries are required).
 */
function resolveItemTitle(
  title: ListOrGridTitle,
  layout: ListOrGridLayout,
): NativeItemTitle {
  if (isPerLayoutTitle(title)) {
    return layout === "list" ? title.list : title.grid;
  }

  return title;
}

/**
 * The subtitle the item renders in the given layout: the object form picks
 * `list` or `grid`, and a missing or `null` entry means no subtitle there.
 */
function resolveItemSubtitle(
  subtitle: ListOrGridSubtitle | undefined,
  layout: ListOrGridLayout,
): NativeItemSubtitle | undefined {
  if (subtitle === undefined) {
    return undefined;
  }

  if (isPerLayoutSubtitle(subtitle)) {
    const value = layout === "list" ? subtitle.list : subtitle.grid;
    return value ?? undefined;
  }

  return subtitle;
}

/**
 * The Quick Look target the item renders in the given layout: the object
 * form picks `list` or `grid`, and a missing or `null` entry means no Quick
 * Look there.
 */
function resolveItemQuickLook(
  quickLook: ListOrGridQuickLook | undefined,
  layout: ListOrGridLayout,
): NativeItemQuickLook | undefined {
  if (quickLook === undefined) {
    return undefined;
  }

  if (isPerLayoutQuickLook(quickLook)) {
    const value = layout === "list" ? quickLook.list : quickLook.grid;
    return value ?? undefined;
  }

  return quickLook;
}

function getNativeAccessoryText(
  accessory: ListOrGridAccessory,
): string | undefined {
  if ("tag" in accessory) {
    const tag = accessory.tag;

    if (tag instanceof Date) {
      return formatRelativeDate(tag.getTime());
    }

    if (typeof tag === "string") {
      return tag;
    }

    if (tag !== null && tag !== undefined) {
      const value = tag.value;
      if (value instanceof Date) {
        return formatRelativeDate(value.getTime());
      }
      return typeof value === "string" ? value : undefined;
    }

    return undefined;
  }

  if ("date" in accessory) {
    const date = accessory.date;

    if (date instanceof Date) {
      return formatRelativeDate(date.getTime());
    }

    if (date !== null && date !== undefined && "value" in date) {
      return date.value instanceof Date
        ? formatRelativeDate(date.value.getTime())
        : undefined;
    }

    return undefined;
  }

  if ("text" in accessory) {
    const text = accessory.text;

    if (typeof text === "string") {
      return text;
    }

    return text !== null && text !== undefined
      ? (text.value ?? undefined)
      : undefined;
  }

  return undefined;
}

function getAccessoryListLine(
  accessory: ListOrGridAccessory,
): string | undefined {
  const iconTooltip = isIconOnlyAccessory(accessory)
    ? (accessory.tooltip ?? undefined)
    : undefined;

  return accessory.label ?? getNativeAccessoryText(accessory) ?? iconTooltip;
}

/**
 * Throws when an accessory cannot contribute a line to the Grid's accessory
 * list. Runs in every layout, so the problem surfaces even if the Grid never
 * renders.
 */
function assertAccessoryListLines(
  accessories: readonly ListOrGridAccessory[] | null | undefined,
): void {
  if (accessories === null || accessories === undefined) {
    return;
  }

  for (const accessory of accessories) {
    const hasLabel = accessory.label !== undefined;
    const hasTooltip =
      accessory.tooltip !== null && accessory.tooltip !== undefined;

    if (isIconOnlyAccessory(accessory) && !hasLabel && !hasTooltip) {
      throw new Error(
        'Icon accessories need a "label" or "tooltip" when gridAccessoryMode is "accessoryList".',
      );
    }
  }
}

function getGridPrimaryAccessory(
  accessories: readonly ListOrGridAccessory[] | null | undefined,
): Grid.Item.Accessory | undefined {
  if (accessories === null || accessories === undefined) {
    return undefined;
  }

  const primaryIndexes = accessories.flatMap((accessory, index) =>
    accessory.primary === true ? [index] : [],
  );

  if (primaryIndexes.length > 1) {
    throw new Error(
      `Only one accessory can be marked as primary; received ${primaryIndexes.length}.`,
    );
  }

  const primaryIndex = primaryIndexes[0];
  if (primaryIndex === undefined) {
    return undefined;
  }

  const accessory = accessories[primaryIndex];
  if (accessory === undefined) {
    return undefined;
  }

  const gridIcon = resolveAccessoryIcon(accessory.icon, "grid");
  if (gridIcon === undefined) {
    throw new Error(
      `The primary accessory at index ${primaryIndex} must have an icon in Grid layout.`,
    );
  }

  const tooltip = isIconOnlyAccessory(accessory)
    ? accessory.tooltip
    : getNativeAccessoryText(accessory);

  return {
    icon: gridIcon,
    ...(tooltip !== undefined && tooltip !== null ? { tooltip } : {}),
  };
}

function getGridAccessoryList(
  accessories: readonly ListOrGridAccessory[] | null | undefined,
): Grid.Item.Accessory | undefined {
  if (accessories === undefined || accessories === null) {
    return undefined;
  }

  const tooltip = accessories
    .map(getAccessoryListLine)
    .filter((line) => line !== undefined)
    .join("\n");

  if (tooltip.length === 0) {
    return undefined;
  }

  return { icon: Icon.Info, tooltip };
}

function toNativeListAccessory({
  label: _label,
  primary: _primary,
  icon,
  ...rest
}: ListOrGridAccessory): NativeListAccessory {
  return { ...rest, icon: resolveAccessoryIcon(icon, "list") };
}

/**
 * The text value of a native `List.Item` `title` or `subtitle`. Grid renders
 * the plain text — only `content` and the item's single icon accessory can
 * carry a tooltip there, so a `title`/`subtitle` tooltip is dropped.
 */
function toGridTitle(title: NativeItemTitle): string {
  return typeof title === "string" ? title : title.value;
}

function toGridSubtitle(
  subtitle: NativeItemSubtitle | undefined,
): string | undefined {
  if (subtitle === undefined) {
    return undefined;
  }

  if (typeof subtitle === "string") {
    return subtitle;
  }

  return subtitle.value ?? undefined;
}

function ListOrGridItem({
  accessories,
  actions,
  content,
  gridAccessoryMode,
  id,
  keywords,
  listDetail,
  quickLook,
  subtitle,
  title,
}: ListOrGridItemProps) {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("ListOrGrid.Item must be used inside ListOrGrid.");
  }

  const accessoryMode = gridAccessoryMode ?? context.gridAccessoryMode;
  const resolvedAccessories =
    accessories === undefined || accessories === null
      ? accessories
      : accessories.filter(
          (accessory): accessory is ListOrGridAccessory =>
            accessory !== null &&
            accessory !== undefined &&
            accessory !== false,
        );

  if (accessoryMode === "accessoryList") {
    assertAccessoryListLines(resolvedAccessories);
  }

  const optionalProps = {
    ...(id !== undefined ? { id } : {}),
    ...(keywords !== undefined ? { keywords } : {}),
    ...(actions !== undefined ? { actions } : {}),
  };

  const quickLookValue = resolveItemQuickLook(quickLook, context.layout);

  if (context.layout === "list") {
    const icon = isLayoutSpecificContent(content) ? content.listIcon : content;
    const listAccessories =
      resolvedAccessories === undefined || resolvedAccessories === null
        ? resolvedAccessories
        : resolvedAccessories.map(toNativeListAccessory);
    const listSubtitle = resolveItemSubtitle(subtitle, "list");

    return (
      <List.Item
        title={resolveItemTitle(title, "list")}
        icon={icon}
        {...optionalProps}
        {...(quickLookValue !== undefined ? { quickLook: quickLookValue } : {})}
        {...(listSubtitle !== undefined ? { subtitle: listSubtitle } : {})}
        {...(accessories !== undefined ? { accessories: listAccessories } : {})}
        {...(listDetail !== undefined ? { detail: listDetail } : {})}
      />
    );
  }

  const gridContent = isLayoutSpecificContent(content)
    ? content.gridContent
    : content;
  const gridSubtitle = toGridSubtitle(resolveItemSubtitle(subtitle, "grid"));
  const accessory =
    accessoryMode === "primary"
      ? getGridPrimaryAccessory(resolvedAccessories)
      : getGridAccessoryList(resolvedAccessories);

  return (
    <Grid.Item
      title={toGridTitle(resolveItemTitle(title, "grid"))}
      content={gridContent}
      {...optionalProps}
      {...(quickLookValue !== undefined ? { quickLook: quickLookValue } : {})}
      {...(gridSubtitle !== undefined ? { subtitle: gridSubtitle } : {})}
      {...(accessory !== undefined ? { accessory } : {})}
    />
  );
}

function ListOrGridRoot({
  children,
  gridAccessoryMode = "accessoryList",
  gridAspectRatio,
  gridColumns,
  gridFit,
  gridInset,
  layout: layoutState,
  listIsShowingDetail: detailState,
  navigationTitle,
  ...sharedProps
}: ListOrGridProps) {
  const [layout, setLayout] = usePersistedState<ListOrGridLayout>(
    layoutState ?? { default: "list", cache: false },
  );
  const detail = useListDetail(detailState);
  const toggleLayout = () => {
    setLayout((currentLayout) => (currentLayout === "list" ? "grid" : "list"));
  };
  const zoom = useGridZoom(gridColumns);
  const navigationProps =
    navigationTitle !== undefined ? { navigationTitle } : {};
  const listProps = {
    ...navigationProps,
    isShowingDetail: detail.isShowingDetail,
  };
  const gridProps = {
    ...navigationProps,
    ...(gridAspectRatio !== undefined ? { aspectRatio: gridAspectRatio } : {}),
    columns: zoom.columns,
    ...(gridFit !== undefined ? { fit: gridFit } : {}),
    ...(gridInset !== undefined ? { inset: gridInset } : {}),
  };
  const content =
    layout === "list" ? (
      <List {...sharedProps} {...listProps}>
        {children}
      </List>
    ) : (
      <Grid {...sharedProps} {...gridProps}>
        {children}
      </Grid>
    );

  return (
    <LayoutContext.Provider
      value={{
        gridAccessoryMode,
        layout,
        listIsShowingDetail: detail.isShowingDetail,
        toggleLayout,
        toggleListIsShowingDetail: detail.toggle,
        zoom,
      }}
    >
      {content}
    </LayoutContext.Provider>
  );
}

/**
 * The dropdown for `ListOrGrid`'s `searchBarAccessory`. It renders the
 * native `List.Dropdown` or `Grid.Dropdown` for the active layout and must be
 * used inside `ListOrGrid`.
 */
function ListOrGridDropdown(props: ListOrGridDropdownProps) {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("ListOrGrid.Dropdown must be used inside ListOrGrid.");
  }

  return context.layout === "list" ? (
    <List.Dropdown {...props} />
  ) : (
    <Grid.Dropdown {...props} />
  );
}

/**
 * An item in a `ListOrGrid.Dropdown`. List and Grid share the same native
 * component, so this is a pass-through.
 */
function ListOrGridDropdownItem(props: List.Dropdown.Item.Props) {
  return <List.Dropdown.Item {...props} />;
}

/**
 * A group of items in a `ListOrGrid.Dropdown`. List and Grid share the same
 * native component, so this is a pass-through.
 */
function ListOrGridDropdownSection(props: List.Dropdown.Section.Props) {
  return <List.Dropdown.Section {...props} />;
}

/**
 * The empty view for `ListOrGrid`. List and Grid share the same native
 * component and props, so it works the same in both layouts — no layout
 * handling needed — but it must be used inside `ListOrGrid`.
 */
function ListOrGridEmptyView(props: ListOrGridEmptyViewProps) {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("ListOrGrid.EmptyView must be used inside ListOrGrid.");
  }

  return <List.EmptyView {...props} />;
}

/**
 * Groups items under a title and subtitle. It renders the native
 * `List.Section` or `Grid.Section` for the active layout and must be used
 * inside `ListOrGrid`; the `grid*` props apply in Grid layout only.
 */
function ListOrGridSection({
  children,
  gridAspectRatio,
  gridColumns,
  gridFit,
  gridInset,
  subtitle,
  title,
}: ListOrGridSectionProps) {
  const context = useContext(LayoutContext);

  if (context === undefined) {
    throw new Error("ListOrGrid.Section must be used inside ListOrGrid.");
  }

  const commonProps = {
    ...(subtitle !== undefined ? { subtitle } : {}),
    ...(title !== undefined ? { title } : {}),
  };
  const gridProps = {
    ...(gridAspectRatio !== undefined ? { aspectRatio: gridAspectRatio } : {}),
    ...(gridColumns !== undefined ? { columns: gridColumns } : {}),
    ...(gridFit !== undefined ? { fit: gridFit } : {}),
    ...(gridInset !== undefined ? { inset: gridInset } : {}),
  };

  return context.layout === "list" ? (
    <List.Section {...commonProps}>{children}</List.Section>
  ) : (
    <Grid.Section {...commonProps} {...gridProps}>
      {children}
    </Grid.Section>
  );
}

export const ListOrGrid = Object.assign(ListOrGridRoot, {
  Dropdown: Object.assign(ListOrGridDropdown, {
    Item: ListOrGridDropdownItem,
    Section: ListOrGridDropdownSection,
  }),
  EmptyView: ListOrGridEmptyView,
  Item: ListOrGridItem,
  Section: ListOrGridSection,
});
