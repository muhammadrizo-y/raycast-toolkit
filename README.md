# @muhammadrizo-y/raycast-toolkit

Reusable UI components, actions (including a native file/folder picker), hooks, icons, keyboard shortcuts, markdown helpers, and wallpaper utilities for Raycast extensions.

## Installation

```sh
npm install @muhammadrizo-y/raycast-toolkit
```

Requires `@raycast/api` 2 or later and `@raycast/utils` 2 or later, with React 18 or 19. Raycast extensions already provide these packages; they are peer dependencies, so avoid installing duplicate copies.

The Windows wallpaper and file picker helpers ship as prebuilt x64 and ARM64 executables inside the package, built from Rust source in CI, so consumers need neither Rust nor PowerShell at runtime. See [Wallpaper helper provenance](#wallpaper-helper-provenance) and [File picker helper provenance](#file-picker-helper-provenance).

## Import paths

Import from the package root to get every feature at once, or from a feature subpath to keep module boundaries explicit:

| Feature                                               | Import path                                  |
| ----------------------------------------------------- | -------------------------------------------- |
| Everything                                            | `@muhammadrizo-y/raycast-toolkit`            |
| Actions (`Action$` namespace and `DestructiveAction`) | `@muhammadrizo-y/raycast-toolkit/actions`    |
| Components and accessory helpers                      | `@muhammadrizo-y/raycast-toolkit/components` |
| Date helpers                                          | `@muhammadrizo-y/raycast-toolkit/date`       |
| Hooks and state types                                 | `@muhammadrizo-y/raycast-toolkit/hooks`      |
| Application icons                                     | `@muhammadrizo-y/raycast-toolkit/icons`      |
| Keyboard shortcuts                                    | `@muhammadrizo-y/raycast-toolkit/keyboard`   |
| Markdown                                              | `@muhammadrizo-y/raycast-toolkit/markdown`   |
| Wallpaper                                             | `@muhammadrizo-y/raycast-toolkit/wallpaper`  |

## ListOrGrid

Use the same item definitions with either a Raycast List or Grid. The default layout is `"list"`; pass `layout={{ default: "grid", cache: "my.layout" }}` to render a Grid.
Items also accept `id` and `keywords`, which are passed to the native List or Grid item.
`title`, `subtitle` and `quickLook` take the native value used in both layouts, or `{ list, grid }` to use a different one in each layout. `title` and `subtitle` are in the native `List.Item` shape: a string, or an object with `value` and an optional `tooltip`. The tooltip is shown in List layout and ignored in Grid layout, where only `content` and the item's single icon accessory can carry a tooltip — Grid renders the plain `value` instead. Both `title` entries are required — a title always renders — while a missing or `null` `subtitle` or `quickLook` entry means none in that layout.
The List-only `listDetail` prop is passed to `List.Item`'s `detail` and is rendered while the info panel is showing — its starting state comes from `listIsShowingDetail` and it is toggled by [`Action$.ToggleInfoPanel`](#actiontoggleinfopanel); it has no effect in Grid layout.

You can also use [`Action$.ToggleLayout`](#actiontogglelayout) inside your action panels to let users flip between the two layouts.

The persisted states take the same shape: `layout={{ default, cache }}` and `listIsShowingDetail={{ default, cache }}`. `default` is the value on first use; `cache` is the extension-local `Cache` key it is saved under (`useCachedState("your-key", …)`), so the user's choice is remembered across launches — or `false` to keep the state in memory only, resetting every command run. The key is used verbatim with no prefix, so it is your job to pick one that cannot collide with your own `useCachedState` keys. Omit the prop entirely for no persistence and the built-in default (`"list"` / `false`). When `cache` is a string, `default` is enforced on first use, and from then on the user's persisted choice wins — changing `default` later has no effect for users who have already changed the state. The zoom config in `gridColumns` follows these same semantics (see [`useGridZoom`](#usegridzoom)).

`ListOrGrid` forwards the root props of the native `List` and `Grid`, so search, selection, filtering and pagination behave exactly as they do natively. Props both layouts share work everywhere; layout-specific ones are prefixed with `grid*` (Grid only) or `list*` (List only) and are ignored in the other layout:

| Prop                   | Type                                                                                                  | Layout    |
| ---------------------- | ----------------------------------------------------------------------------------------------------- | --------- |
| `actions`              | `React.ReactNode`                                                                                     | both      |
| `filtering`            | `boolean \| { keepSectionOrder: boolean }`                                                            | both      |
| `gridAspectRatio`      | `Grid.AspectRatio`                                                                                    | Grid only |
| `gridColumns`          | `number \| { default: number; cache: string \| false; min?: number; max?: number; steps?: number[] }` | Grid only |
| `gridFit`              | `Grid.Fit`                                                                                            | Grid only |
| `gridInset`            | `Grid.Inset`                                                                                          | Grid only |
| `isLoading`            | `boolean`                                                                                             | both      |
| `layout`               | `{ default: "list" \| "grid"; cache: string \| false }`                                               | both      |
| `listIsShowingDetail`  | `{ default: boolean; cache: string \| false }`                                                        | List only |
| `onSearchTextChange`   | `(text: string) => void`                                                                              | both      |
| `onSelectionChange`    | `(id: string \| null) => void`                                                                        | both      |
| `pagination`           | `{ pageSize: number; hasMore: boolean; onLoadMore: () => void }`                                      | both      |
| `searchBarAccessory`   | `<ListOrGrid.Dropdown>` element                                                                       | both      |
| `searchBarPlaceholder` | `string`                                                                                              | both      |
| `searchText`           | `string`                                                                                              | both      |
| `selectedItemId`       | `string`                                                                                              | both      |
| `throttle`             | `boolean`                                                                                             | both      |

Types and defaults are Raycast's own: `gridColumns` defaults to `5`, `searchBarPlaceholder` to `"Search…"`, `filtering` is `true` unless `onSearchTextChange` is given, and `gridFit` / `gridInset` take the `Grid.Fit.*` / `Grid.Inset.*` enum values (e.g. `gridFit={Grid.Fit.Contain}`). `layout` and `listIsShowingDetail` default to no persistence: without the prop, the layout starts as `"list"` and the info panel as hidden, and neither is saved between runs.

`actions` is forwarded to the native root unchanged: like natively, it is shown only when there aren't any children, so it is an empty-state panel that complements your `ListOrGrid.EmptyView` (which has its own `actions`) rather than an action panel shared by every item.

`gridColumns` doubles as the zoom baseline: the [Grid zoom actions](#grid-zoom) step the column count at runtime and `Action$.ActualSize` returns to the configured default. A plain number is just the starting count; the object form — `{ default, cache, min, max, steps }`, with `default`/`cache` required exactly as `layout`'s — also persists the count across runs and restricts which counts are reachable: a bounded range with `min`/`max`, or fixed options with `steps: [3, 5, 8]` for content optimized for specific sizes (see [`useGridZoom`](#usegridzoom)).

`searchBarAccessory` deserves its own note: pass a `<ListOrGrid.Dropdown>` — the dropdown on the right-hand side of the search bar, working in both layouts. It renders the native List or Grid dropdown for the active layout and, like every `ListOrGrid.*` component, must be used inside `ListOrGrid`. Its menu items are `ListOrGrid.Dropdown.Item` elements, optionally grouped in a `ListOrGrid.Dropdown.Section`:

```tsx
<ListOrGrid
  searchBarAccessory={
    <ListOrGrid.Dropdown tooltip="Filter by status">
      <ListOrGrid.Dropdown.Section title="Status">
        <ListOrGrid.Dropdown.Item title="Open" value="open" />
        <ListOrGrid.Dropdown.Item title="Closed" value="closed" />
      </ListOrGrid.Dropdown.Section>
    </ListOrGrid.Dropdown>
  }
>
  <ListOrGrid.Item title="Issue #1" content="https://example.com/1.png" />
</ListOrGrid>
```

`ListOrGrid.Item` accepts Raycast List accessories. In List layout, native accessory fields are passed through unchanged; the custom `label` and `primary` fields are removed, and `icon` is resolved for the layout (below). In Grid layout, `gridAccessoryMode` selects `"accessoryList"` (the default) or `"primary"` — set it on `ListOrGrid` as the default for every item, or on a `ListOrGrid.Item` to override it for that item.

- `icon` takes a native image, used in both layouts, or `{ list, grid }` to pick one per layout — a missing or `null` entry means no icon in that layout. A far-right `date` accessory (`"now"`, `"1h"`) is clear on its own in List, while Grid's `primary` accessory still needs an icon: `icon={{ grid: Icon.Clock }}` shows the clock in Grid with the date text as its tooltip.
- In `"accessoryList"` mode (the default), the Grid replaces the List's accessory list with a single `Icon.Info` accessory whose tooltip contains one line per accessory. Each line is the accessory's `label` if set, otherwise its native text (`text`, `tag`, or date); an icon-only accessory falls back to its `tooltip` and needs at least a `label` or a `tooltip`. This requirement is validated in every layout, so it fails immediately instead of only when the Grid renders. List never renders `label`.
- In `"primary"` mode, mark the accessory that should become the item's Grid accessory with `primary: true` (the flag is ignored in other modes and in List layout). If no accessory is marked, Grid shows no accessory. The marked accessory must have an icon in Grid layout. Text, tag, and date values become its tooltip; an icon-only accessory keeps its native tooltip.
- Dates in tags and date accessories are formatted with `formatRelativeDate`.

The same accessory is therefore icon-free in List and still carries a Grid icon:

```tsx
<ListOrGrid.Item
  title="Report.pdf"
  content="document.png"
  accessories={[
    { date: new Date(), icon: { grid: Icon.Clock }, primary: true },
  ]}
/>
```

Accessories that depend on component state can be written directly in the array. `accessoryIf(accessory, condition)` returns the accessory only when the condition is true. `accessoryState(state, cases)` selects it from a custom state; boolean states use `on` and `off` cases.

```tsx
import {
  accessoryIf,
  accessoryState,
  ListOrGrid,
} from "@muhammadrizo-y/raycast-toolkit/components";

<ListOrGrid.Item
  title="Report.pdf"
  content="document.png"
  accessories={[
    accessoryIf({ icon: Icon.Star, tooltip: "Favorite" }, isFavorite),
    accessoryState(isFavorite, {
      on: { icon: Icon.StarFill, tooltip: "Favorite" },
      off: { icon: Icon.Star, tooltip: "Not favorite" },
    }),
    accessoryState(status, {
      draft: { text: "Draft" },
      published: { text: "Published", icon: Icon.CheckCircle },
      archived: { text: "Archived", icon: Icon.Archive },
    }),
  ]}
/>;
```

`accessories` also accepts `false`, `null`, or `undefined` as slots, so a normal boolean expression or a helper with no matching state can be used directly. These slots are removed before validation and rendering; they don't count as primary accessories or contribute Grid accessory-list lines.

The `content` prop accepts a value supported by both layouts, including values with tooltips. To provide different values for each layout, pass both `listIcon` and `gridContent`:

```tsx
<ListOrGrid.Item
  title="Example item"
  content={{
    listIcon: { value: "assets/item.png", tooltip: "List icon" },
    gridContent: {
      value: "https://example.com/image.png",
      tooltip: "Grid content",
    },
  }}
/>
```

`title`, `subtitle` and `quickLook` accept the same `{ list, grid }` split, so an item can read differently in each layout:

```tsx
<ListOrGrid.Item
  title={{ list: "Report.pdf", grid: "Report" }}
  subtitle={{ list: "Edited 2h ago", grid: null }}
  quickLook={{ list: { path: "/tmp/report.pdf" } }}
  content="document.png"
/>
```

`ListOrGrid.EmptyView` renders the same empty state in both layouts — List and Grid share the native component, so it takes the native `EmptyView` props (`title`, `description`, `icon`, `actions`) unchanged. Like every `ListOrGrid.*` component, it must be used inside `ListOrGrid`.

`ListOrGrid.Section` groups items under a `title` and `subtitle` in both layouts. Its `gridAspectRatio`, `gridColumns`, `gridFit` and `gridInset` props follow the root-level `grid*` convention: they configure the section in Grid layout only and are ignored in List layout. The section itself must be used inside `ListOrGrid`, which renders a `List.Section` or a `Grid.Section` to match the active layout:

```tsx
<ListOrGrid>
  <ListOrGrid.EmptyView title="No results" description="Try another search" />
  <ListOrGrid.Section title="Recent" subtitle="Newest first" gridColumns={3}>
    <ListOrGrid.Item title="Issue #1" content="https://example.com/1.png" />
  </ListOrGrid.Section>
</ListOrGrid>
```

```tsx
import { Action, ActionPanel } from "@raycast/api";
import { ListOrGrid } from "@muhammadrizo-y/raycast-toolkit/components";

export default function Example() {
  return (
    <ListOrGrid
      navigationTitle="Example"
      layout={{ default: "grid", cache: "example.layout" }}
    >
      <ListOrGrid.Item
        title="Example item"
        subtitle="Item subtitle"
        content="https://example.com/image.png"
        actions={
          <ActionPanel>
            <Action.CopyToClipboard title="Copy title" content="Example item" />
          </ActionPanel>
        }
      />
    </ListOrGrid>
  );
}
```

## useListOrGridContext()

`useListOrGridContext()` returns the surrounding [`ListOrGrid`](#listorgrid)'s current state and controls, so items and custom components can adapt to what is on screen without prop drilling. It must be called inside `ListOrGrid` and throws otherwise:

| Field                       | Type                           | Description                                                               |
| --------------------------- | ------------------------------ | ------------------------------------------------------------------------- |
| `layout`                    | `"list" \| "grid"`             | The layout currently rendering.                                           |
| `listIsShowingDetail`       | `boolean`                      | Whether the List info panel is showing — the `listIsShowingDetail` state. |
| `gridAccessoryMode`         | `"accessoryList" \| "primary"` | The root's effective `gridAccessoryMode`.                                 |
| `toggleLayout`              | `() => void`                   | Switches between the two layouts (what `Action$.ToggleLayout` calls).     |
| `toggleListIsShowingDetail` | `() => void`                   | Toggles the List info panel (what `Action$.ToggleInfoPanel` calls).       |
| `zoom`                      | `GridZoom`                     | The Grid zoom state — `columns`, `default`, `steps`, `setColumns`.        |

For example, an action panel that reacts to the current state:

```tsx
import { Action, ActionPanel, Icon } from "@raycast/api";
import { useListOrGridContext } from "@muhammadrizo-y/raycast-toolkit/hooks";

function ReportActions() {
  const { layout, listIsShowingDetail, toggleListIsShowingDetail } =
    useListOrGridContext();

  return (
    <ActionPanel>
      <Action.CopyToClipboard title="Copy report" content="Report #1" />
      {layout === "list" && (
        <Action
          title={listIsShowingDetail ? "Hide Info" : "Show Info"}
          icon={Icon.AppWindowSidebarLeft}
          onAction={toggleListIsShowingDetail}
        />
      )}
    </ActionPanel>
  );
}
```

`Action$.ToggleLayout` and `Action$.ToggleInfoPanel` already wrap the two toggles for the common case; reach for the hook when your own UI needs to read or react to the state — a different accessory or subtitle per layout, dynamic action titles, hiding actions in one layout, and so on.

## useGridZoom()

`useGridZoom()` creates the zoom state behind the [Grid zoom actions](#grid-zoom) — the one source of truth for a regular `Grid`'s column count, shared between `<Grid columns={zoom.columns}>` and the actions' `zoom` prop. Inside [`ListOrGrid`](#listorgrid) you never call it: the root creates the state from its `gridColumns` prop, and `useListOrGridContext().zoom` hands it to you. Call the hook yourself only when driving a regular `Grid`:

```tsx
import { ActionPanel, Grid } from "@raycast/api";
import { Action$ } from "@muhammadrizo-y/raycast-toolkit/actions";
import { useGridZoom } from "@muhammadrizo-y/raycast-toolkit/hooks";

function ReportGrid() {
  const zoom = useGridZoom({
    cache: "example.zoom",
    default: 5,
    steps: [3, 5, 8],
  });

  return (
    <Grid columns={zoom.columns}>
      <Grid.Item
        title="Report"
        content="report.png"
        actions={
          <ActionPanel>
            <Action$.ZoomActions zoom={zoom} />
          </ActionPanel>
        }
      />
    </Grid>
  );
}
```

It takes the same config `gridColumns` takes — a plain number as shorthand for `{ default: <number>, cache: false }`, or the object form, where `default` and `cache` are required exactly as `layout`'s:

| Field     | Type              | Default  | Description                                                                                                                                                                                                       |
| --------- | ----------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `number`          | required | The starting count and the value `Action$.ActualSize` resets to; with no config at all it is `5`.                                                                                                                 |
| `cache`   | `string \| false` | required | The extension-local `Cache` key the count is persisted under, or `false` for memory only — the same semantics as `layout`.                                                                                        |
| `steps`   | `number[]`        | none     | Fixed options the count must come from, e.g. `[3, 5, 8]` for content that only looks right at those sizes. Rounded, deduplicated, sorted and clamped into Raycast's 1-8 range; takes precedence over `min`/`max`. |
| `min`     | `number`          | `1`      | The lowest count, `Action$.ZoomIn`'s floor; clamped into Raycast's 1-8 range. Ignored when `steps` is set.                                                                                                        |
| `max`     | `number`          | `8`      | The highest count, `Action$.ZoomOut`'s ceiling; clamped into Raycast's 1-8 range. Ignored when `steps` is set.                                                                                                    |

It returns the `GridZoom` the actions read and write:

| Field        | Type                        | Description                                                                                                  |
| ------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `columns`    | `number`                    | The current count — always one of `steps`; pass it to `<Grid columns>`.                                      |
| `default`    | `number`                    | The reset target: `default`, snapped into `steps`.                                                           |
| `steps`      | `readonly number[]`         | The allowed counts, ascending — zooming steps through these (the `min`-`max` range expanded to every value). |
| `setColumns` | `(columns: number) => void` | Writes the count, snapped to the nearest entry in `steps` — `Action$.ActualSize` calls it too.               |

With a `cache` key the count survives across launches exactly like `layout`: `default` applies until the user zooms, then their persisted choice wins. Both the value read back and every write are snapped into `steps`, so a cached count saved under older bounds or options can never leave the Grid outside them.

## useListDetail()

`useListDetail()` creates the info-panel state behind [`Action$.ToggleInfoPanel`](#actiontoggleinfopanel) — the one source of truth for a regular `List`'s `isShowingDetail`, shared between `<List isShowingDetail={detail.isShowingDetail}>` and the action's `detail` prop. Inside [`ListOrGrid`](#listorgrid) you never call it: the root creates the state from its `listIsShowingDetail` prop and the action reads it from context. Call the hook yourself only when driving a regular `List`:

```tsx
import { ActionPanel, List } from "@raycast/api";
import { Action$ } from "@muhammadrizo-y/raycast-toolkit/actions";
import { useListDetail } from "@muhammadrizo-y/raycast-toolkit/hooks";

function ResultsList() {
  const detail = useListDetail({ cache: "example.detail", default: false });

  return (
    <List isShowingDetail={detail.isShowingDetail}>
      <List.Item
        title="Report"
        detail={<List.Item.Detail markdown="# Report" />}
        actions={
          <ActionPanel>
            <Action$.ToggleInfoPanel detail={detail} />
          </ActionPanel>
        }
      />
    </List>
  );
}
```

It takes the same `{ default, cache }` config `listIsShowingDetail` takes, where `default` and `cache` are required exactly as `layout`'s; omit it for a hidden panel, in memory only:

| Field     | Type              | Default  | Description                                                                                                                     |
| --------- | ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `default` | `boolean`         | required | The visibility on first use; with no config at all it is `false`.                                                               |
| `cache`   | `string \| false` | required | The extension-local `Cache` key the visibility is persisted under, or `false` for memory only — the same semantics as `layout`. |

It returns the `ListDetail` the action reads and writes:

| Field              | Type                                | Description                                                         |
| ------------------ | ----------------------------------- | ------------------------------------------------------------------- |
| `isShowingDetail`  | `boolean`                           | Whether the panel is showing — pass it to `<List isShowingDetail>`. |
| `setShowingDetail` | `Dispatch<SetStateAction<boolean>>` | Writes the visibility, e.g. to sync it with your own state.         |
| `toggle`           | `() => void`                        | Flips the visibility — what `Action$.ToggleInfoPanel` calls.        |

With a `cache` key the visibility survives across launches exactly like `layout`: `default` applies until the user toggles it, then their persisted choice wins.

## Action$

`Action$` contains toolkit-specific actions. It is a namespace, not a component — render its members, e.g. `<Action$.ToggleLayout />`. What props an action takes depends on the action: each takes a `shortcut` (`Keyboard.Shortcut`, none by default), and some take additional state, covered in their sections below. `Action$.ToggleLayout` and `Action$.ToggleInfoPanel` have default titles (`"Toggle Layout"`, `"Toggle Info Panel"`) and icons that can be overridden with `title` and `icon`: a single value, or `{ list, grid }` for `ToggleLayout` and `{ shown, hidden }` for `ToggleInfoPanel` to pick from the current layout or info-panel state; [`Action$.Paste`](#actionpaste) derives its title and icon from the frontmost application unless overridden, [`Action$.PickFile`](#actionpickfile) opens the operating system's native picker, and the [Grid zoom actions](#grid-zoom) ship with default shortcuts and accept `title` and `icon` overrides.

### Action$.Paste

The native `Action.Paste`, pre-labelled for the application the user is pasting into: the title is `Paste to <app>` and the icon is that application's own, resolved with [`getApplicationIcon`](#icons). The frontmost application is read with `getFrontmostApplication()` when the action renders — before Raycast takes focus — so the label always names the app the content will land in.

It takes the content to paste, the native `onPaste` callback, optional `title` and `icon` overrides, and a `shortcut`:

| Prop       | Type                                    | Default           |
| ---------- | --------------------------------------- | ----------------- |
| `content`  | `string \| number \| Clipboard.Content` | required          |
| `onPaste`  | `(content) => void`                     | none              |
| `title`    | `string`                                | `Paste to <app>`  |
| `icon`     | `Image.ImageLike`                       | target app's icon |
| `shortcut` | `Keyboard.Shortcut`                     | none              |

```tsx
import { ActionPanel, Icon } from "@raycast/api";
import { Action$ } from "@muhammadrizo-y/raycast-toolkit/actions";

<ActionPanel>
  <Action$.Paste content={clipboardText} />
  <Action$.Paste
    content={clipboardText}
    title={`Paste Item to ${frontmostApp.name}`}
    icon={"app-icon.png"}
  />
</ActionPanel>;
```

Until the frontmost application resolves — or if it cannot be read — the title falls back to `"Paste to Active App"` and the native clipboard icon is kept.

`title` and `icon` override the automatic values independently: a custom `title` skips the `Paste to <app>` title while an omitted `icon` still resolves the target app's icon, and vice versa. When both are provided, the frontmost application is not read at all. To include the target app's name in a custom title, read it yourself with `getFrontmostApplication()` — and use `getApplicationIcon(target.path)` if you also want its icon — before rendering the action.

### Action$.PickFile

Opens the operating system's native file/folder picker directly from an action panel — no intermediate `Form` and no <kbd>⌘</kbd> <kbd>Enter</kbd>/<kbd>Ctrl</kbd> <kbd>Enter</kbd> submission step. When the user confirms a selection, `onSelect` receives the chosen items as Raycast `FileSystemItem[]` (`{ path: string }[]`). Cancelling the picker does not call `onSelect`.

The selection props mirror `Form.FilePicker` and use the same defaults:

| Prop                     | Type                                                 | Default         |
| ------------------------ | ---------------------------------------------------- | --------------- |
| `allowMultipleSelection` | `boolean`                                            | `true`          |
| `canChooseDirectories`   | `boolean`                                            | `false`         |
| `canChooseFiles`         | `boolean`                                            | `true`          |
| `onSelect`               | `(items: FileSystemItem[]) => void \| Promise<void>` | required        |
| `title`                  | `string`                                             | `"Pick File"`   |
| `icon`                   | `Image.ImageLike`                                    | `Icon.Document` |
| `shortcut`               | `Keyboard.Shortcut`                                  | none            |

At least one of `canChooseFiles` or `canChooseDirectories` must be `true`; disabling both throws while the action renders. On macOS the picker uses `NSOpenPanel`, so files and directories can be selected together. On Windows the native open dialog cannot select both in one operation: as with `Form.FilePicker`, `canChooseDirectories` is ignored when `canChooseFiles` is `true`. Set `canChooseFiles={false}` to pick directories only.

```tsx
import { ActionPanel, List } from "@raycast/api";
import { Action$ } from "@muhammadrizo-y/raycast-toolkit/actions";

<List.Item
  title="Import Files"
  actions={
    <ActionPanel>
      <Action$.PickFile
        title="Import Files"
        allowMultipleSelection
        canChooseFiles
        onSelect={(items) => {
          console.log(items.map((item) => item.path));
        }}
      />
    </ActionPanel>
  }
/>;
```

Errors from the picker (a missing helper, an OS dialog failure, and so on) are reported with a Raycast failure toast. `Action$.PickFile` is available on macOS and Windows; other platforms reject as unsupported.

### Action$.ToggleLayout

Switches the surrounding [`ListOrGrid`](#listorgrid) between its list and grid layout and must be used inside `ListOrGrid`.

The icon defaults to `Icon.AppWindowGrid2x2` while the List is active and `Icon.List` while the Grid is active. The title defaults to `"Toggle Layout"`. Both `title` and `icon` accept a single value for both layouts, or `{ list, grid }` to use a different one in each — the `list` entry while the List is active and the `grid` entry while the Grid is active.

No keyboard shortcut is assigned by default. Pass one from [`KeyboardShortcutCommon`](#keyboardshortcutcommon) to opt in:

```tsx
import { Action$ } from "@muhammadrizo-y/raycast-toolkit/actions";
import { KeyboardShortcutCommon } from "@muhammadrizo-y/raycast-toolkit/keyboard";

<Action$.ToggleLayout
  shortcut={KeyboardShortcutCommon.ToggleLayout}
  title={{ list: "Switch to Grid", grid: "Switch to List" }}
/>;
```

### Action$.ToggleInfoPanel

Toggles the List's info panel — the native `isShowingDetail`. It renders `Icon.AppWindowSidebarLeft` and the title `"Toggle Info Panel"` by default. Pass `icon` or `title` as a single value, or as `{ shown, hidden }` to use a different value while the info panel is shown or hidden.

Inside [`ListOrGrid`](#listorgrid) it uses the root's `listIsShowingDetail` state and appears only in List mode: in Grid layout it renders nothing (`null`), so the action panel shows only your other actions. With a regular `List`, create the state with [`useListDetail`](#uselistdetail) and pass it as `detail` — the same object you feed to `<List isShowingDetail>`:

```tsx
const detail = useListDetail();

<List isShowingDetail={detail.isShowingDetail}>
  <List.Item
    title="Report"
    actions={
      <ActionPanel>
        <Action$.ToggleInfoPanel detail={detail} />
      </ActionPanel>
    }
  />
</List>;
```

Or with state-aware title and icon objects and the shared shortcut:

```tsx
<Action$.ToggleInfoPanel
  detail={detail}
  shortcut={KeyboardShortcutCommon.ToggleInfoPanel}
  title={{ shown: "Hide Sidebar", hidden: "Show Sidebar" }}
  icon={{ shown: Icon.EyeDisabled, hidden: Icon.Eye }}
/>
```

It takes:

| Prop       | Type                                                                     | Default                     |
| ---------- | ------------------------------------------------------------------------ | --------------------------- |
| `detail`   | `ListDetail`                                                             | `ListOrGrid` context        |
| `shortcut` | `Keyboard.Shortcut`                                                      | none                        |
| `title`    | `string \| { shown: string; hidden: string }`                            | `"Toggle Info Panel"`       |
| `icon`     | `Image.ImageLike \| { shown: Image.ImageLike; hidden: Image.ImageLike }` | `Icon.AppWindowSidebarLeft` |

Outside `ListOrGrid`, an action missing `detail` throws — it has nowhere to read the visibility from or write it to. Inside, the surrounding root's state wins even if you pass `detail`, because that is the state driving the rendered List.

No keyboard shortcut is assigned by default. Pass one from [`KeyboardShortcutCommon`](#keyboardshortcutcommon) to opt in:

```tsx
import { Action$ } from "@muhammadrizo-y/raycast-toolkit/actions";
import { KeyboardShortcutCommon } from "@muhammadrizo-y/raycast-toolkit/keyboard";

<Action$.ToggleInfoPanel shortcut={KeyboardShortcutCommon.ToggleInfoPanel} />;
```

### Grid zoom

`Action$.ActualSize`, `Action$.ZoomIn` and `Action$.ZoomOut` step the Grid's column count (Raycast allows 1-8): zooming in shows fewer, bigger columns and zooming out more, smaller ones, so `ZoomIn` decrements the count and `ZoomOut` increments it. `Action$.ZoomActions` groups all three into one `ActionPanel.Section` titled "Zoom":

| Action               | Title       | Icon               | Default shortcut (macOS / Windows)                       |
| -------------------- | ----------- | ------------------ | -------------------------------------------------------- |
| `Action$.ActualSize` | Actual Size | `Icon.Number01`    | <kbd>⌘</kbd> <kbd>0</kbd> / <kbd>Ctrl</kbd> <kbd>0</kbd> |
| `Action$.ZoomIn`     | Zoom In     | `Icon.PlusCircle`  | <kbd>⌘</kbd> <kbd>=</kbd> / <kbd>Ctrl</kbd> <kbd>=</kbd> |
| `Action$.ZoomOut`    | Zoom Out    | `Icon.MinusCircle` | <kbd>⌘</kbd> <kbd>-</kbd> / <kbd>Ctrl</kbd> <kbd>-</kbd> |

They are Grid-only: inside [`ListOrGrid`](#listorgrid) they render nothing in List layout, just like the `grid*` props. Each individual action takes `shortcut`, `title`, and `icon` to override its default.

Zooming moves one entry at a time through the allowed counts — every count between `min` and `max`, or exactly the entries of `steps` — and `Action$.ActualSize` jumps straight back to the configured default. The count never lands on anything outside those allowed values, in the actions or in `<Grid columns>` itself.

**Inside `ListOrGrid`** they control the root's zoom state through context, so they need no props at all:

```tsx
<ListOrGrid.Item
  title="Report"
  content="report.png"
  actions={
    <ActionPanel>
      <Action$.ZoomActions />
      <Action$.ToggleLayout shortcut={KeyboardShortcutCommon.ToggleLayout} />
    </ActionPanel>
  }
/>
```

The `gridColumns` prop is both the starting column count and the value `Action$.ActualSize` resets to; pass it as `{ default, cache, min, max }` for a bounded range or `{ default, cache, steps: [3, 5, 8] }` for fixed options, and the count is remembered across runs (see [`useGridZoom`](#usegridzoom)).

**With a regular `Grid`** there is no context, so create the state yourself with [`useGridZoom`](#usegridzoom) and pass it as `zoom` — the very same object you feed to `<Grid columns>`:

```tsx
const zoom = useGridZoom({ cache: "example.zoom", default: 5 });

<Grid columns={zoom.columns}>
  <Grid.Item
    title="Report"
    content="report.png"
    actions={
      <ActionPanel>
        <Action$.ZoomActions zoom={zoom} />
      </ActionPanel>
    }
  />
</Grid>;
```

Whether used individually or through `Action$.ZoomActions`, the actions take:

| Prop       | Type                | Default              | Description                                                                             |
| ---------- | ------------------- | -------------------- | --------------------------------------------------------------------------------------- |
| `zoom`     | `GridZoom`          | `ListOrGrid` context | The state from `useGridZoom` — required outside `ListOrGrid`. On all four zoom actions. |
| `shortcut` | `Keyboard.Shortcut` | see table above      | Overrides the action's default shortcut; individual actions only.                       |
| `title`    | `string`            | see table above      | Overrides the action's default title; individual actions only.                          |
| `icon`     | `Image.ImageLike`   | see table above      | Overrides the action's default icon; individual actions only.                           |

Outside `ListOrGrid`, an action missing `zoom` throws — it has nowhere to read the count from or write it to. Inside, the surrounding root's zoom state wins even if you pass `zoom`, because that is the state driving the rendered Grid. `Action$.ZoomActions` takes only `zoom`, because it renders each action with its default shortcut, title, and icon.

## DestructiveAction

`DestructiveAction` is the native `Action` with `style={Action.Style.Destructive}`. It takes every native `Action` prop (`title`, `icon`, `shortcut`, `onAction`, …) except `style`, which is fixed, plus:

| Prop           | Type                              | Default                           |
| -------------- | --------------------------------- | --------------------------------- |
| `confirmAlert` | `DestructiveActionConfirmOptions` | none — `onAction` runs right away |

`confirmAlert` changes when `onAction` runs: the alert is shown with the native `confirmAlert`, and `onAction` runs only if the user confirms. Without it, `onAction` runs right away like the native action's.

The confirmation options mirror `Alert.Options`: `title` is required, and `icon`, `message`, `rememberUserChoice`, `primaryAction`, and `dismissAction` are optional. Two conveniences apply:

- `primaryAction.style` defaults to `Alert.ActionStyle.Destructive` and can be overridden, while its `onAction` is always the component's `onAction`. When `primaryAction` is omitted, a destructive primary action titled `Confirm` is used.
- `dismissAction` accepts all `Alert.ActionOptions` props (`title`, `style`, and `onAction`). When omitted, Raycast's default cancel action is used.

```tsx
import { DestructiveAction } from "@muhammadrizo-y/raycast-toolkit/actions";
import { Icon } from "@raycast/api";

<DestructiveAction
  title="Delete"
  icon={Icon.Trash}
  confirmAlert={{
    title: "Delete Report.pdf?",
    message: "This cannot be undone.",
    primaryAction: { title: "Delete" },
  }}
  onAction={() => trash(file)}
/>;
```

## Icons

`getApplicationIcon` returns the icon Raycast shows for an installed application as a plain `Image.ImageLike` value — usable anywhere an image is accepted:

| Helper               | Signature                                                          |
| -------------------- | ------------------------------------------------------------------ |
| `getApplicationIcon` | `(app: Application \| string) => Promise<Image.ImageLike \| null>` |

It takes an `Application` or an application path (an `.exe` on Windows, an `.app` bundle on macOS) and resolves the best available icon. On Windows, an executable inside a `WindowsApps` package gets its package manifest's `Square44x44Logo`/`Logo` asset — packaged executables often ship no icon of their own. Everything else, and every app on macOS, falls back to the executable's or bundle's file icon.

It resolves to `null` instead of guessing, so the caller picks the fallback its context wants:

```tsx
import { getApplicationIcon } from "@muhammadrizo-y/raycast-toolkit/icons";

const icon = await getApplicationIcon(app);

<List.Item title={app.name} icon={icon ?? Icon.AppWindow} />;
```

Application icons are cached for the command run, keyed by path, so calling the helper across a `getApplications()` loop reads each package's manifest once. It never throws or rejects: an unreadable manifest or missing logo asset simply falls back to the executable's file icon.

## Markdown

The `/markdown` entry point (and the package root) re-exports [`@chrismessina/raycast-markdown-kit`](https://github.com/chrismessina/raycast-markdown-kit), a dependency-free set of Markdown helpers. Toolkit delegates to it instead of maintaining a second escaping implementation — credit and thanks to [Chris Messina](https://github.com/chrismessina); the character-reference escaping approach originated here.

It exports:

- `escapeMarkdown(text, options?)` — shows text literally in Raycast Markdown. Punctuation becomes numeric character references (so `[Chorus]` and `(hello)` can't start math), leading spaces become `&nbsp;` (so indented lines can't become code blocks), newlines become hard breaks by default (`{ newlines: "space" }` joins lines), and `:shortcode:` emoji conversion is blocked (`{ emoji: true }` allows it). This replaces the toolkit's earlier built-in escaper; `preserveNewlines` is gone — use `newlines: "space"` for the old collapsing behavior.
- `image(src, options?)` — builds a Markdown image from `alt`, `width`, `height`, and `tint`, merging `raycast-width`, `raycast-height`, and `raycast-tint-color` into any existing query (Raycast ignores `raycast-tintColor`).
- `link(text, url, options?)` — builds a link safely even when the URL contains parentheses; `{ for: "clipboard" }` produces a backslash-escaped link for pasting elsewhere.
- `codeBlock(body, language?)` — a fenced block whose fence is longer than any backtick run in the body.
- `tableCell(text)` — text for one table cell, with `|` escaped and newlines as `<br>`.

```tsx
import {
  escapeMarkdown,
  image,
} from "@muhammadrizo-y/raycast-toolkit/markdown";

const markdown = [
  `# ${escapeMarkdown(title)}`,
  escapeMarkdown(artist || appName),
  image(cover, { width: 160, tint: "blue", alt: title }),
].join("\n\n");
```

Use `escapeMarkdown` only for text you intend to render literally. Keep Markdown links, images, headings, lists and emphasis unescaped when they are meant as renderer syntax. If you only need Markdown helpers, you can install `@chrismessina/raycast-markdown-kit` directly.

## setWallpaper()

`setWallpaper(path, options?)` applies an existing local image as the desktop wallpaper on macOS or Windows. It does not download the image or show UI, so the extension can handle its own progress and success/failure feedback.

```tsx
import { showToast, Toast } from "@raycast/api";
import {
  setWallpaper,
  WallpaperError,
} from "@muhammadrizo-y/raycast-toolkit/wallpaper";

try {
  await setWallpaper(imagePath); // Defaults to the current desktop/monitor
  await showToast({ style: Toast.Style.Success, title: "Wallpaper set" });
} catch (error) {
  await showToast({
    style: Toast.Style.Failure,
    title: "Could not set wallpaper",
    message: error instanceof WallpaperError ? error.message : String(error),
  });
}
```

Pass `{ target: "every" }` to apply the image to every supported target:

```tsx
await setWallpaper(imagePath, { target: "every" });
```

| Target      | macOS                                         | Windows                                                                                              |
| ----------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `"current"` | System Events' current desktop target         | Monitor under the pointer, or the active virtual desktop when Windows 11 24H2+ has multiple desktops |
| `"every"`   | Every desktop object exposed by System Events | Every virtual desktop on Windows 11 24H2+; every monitor on earlier versions                         |

**Displays and virtual desktops are different concepts.** On macOS, the “Displays have separate Spaces” setting controls whether each monitor has its own independent Mission Control Spaces. System Events' `desktop` objects are not Space IDs: `target: "every"` targets the desktops exposed by System Events, but it does not reliably enumerate or change every inactive Space.

Windows virtual desktops are system-wide workspaces spanning all physical monitors; they do not have separate per-monitor Space stacks. Windows 10 keeps a single system wallpaper shared by all virtual desktops, so `current` and `every` target monitors. Windows 11 24H2 (build 26100.2605 or later) stores a wallpaper per virtual desktop instead, and Windows does not support different wallpapers per monitor while multiple desktops are in use. With more than one desktop, `current` replaces the active virtual desktop's wallpaper and `every` replaces every virtual desktop's wallpaper; the image applies to all monitors on each desktop, and switching desktops no longer restores an older image. With a single desktop, `current` still targets the monitor under the pointer. On older Windows 11 builds the per-desktop API is unavailable: `every` rejects with `virtual-desktop-unsupported`, and `current` falls back to the monitor API, where Windows may still restore a desktop's previous image after switching. On earlier Windows versions, if the pointer is between displays, the nearest monitor is selected.

Windows uses the native `IDesktopWallpaper` API for monitor targeting on Windows 10 and older Windows 11 builds, and the Windows virtual desktop API on Windows 11 24H2+; macOS uses System Events. On Windows, the package ships prebuilt x64 and ARM64 helpers, so consumers need neither a Rust toolchain nor PowerShell. Unsupported platforms and file or OS errors reject with `WallpaperError`, which has a `code` and preserves the underlying error as `cause`. On macOS, Raycast must be allowed to control System Events in System Settings > Privacy & Security > Automation.

### Wallpaper helper provenance

The Windows helpers are compiled from the Rust source in [`rust/wallpaper`](https://github.com/muhammadrizo-y/raycast-toolkit/tree/main/rust/wallpaper) (dependencies pinned in `Cargo.lock`) by [`rust/build-wallpaper.ps1`](https://github.com/muhammadrizo-y/raycast-toolkit/blob/main/rust/build-wallpaper.ps1). [`rust-toolchain.toml`](https://github.com/muhammadrizo-y/raycast-toolkit/blob/main/rust-toolchain.toml) pins Rust 1.98.0, and the script remaps local paths and passes `/Brepro` to the MSVC linker so repeated builds with the same MSVC toolset and Windows SDK are byte-for-byte reproducible. [`.github/workflows/native-helpers.yml`](https://github.com/muhammadrizo-y/raycast-toolkit/blob/main/.github/workflows/native-helpers.yml) builds both targets on `windows-latest` with Rust 1.98.0, checks the built bytes against the committed `assets/wallpaper/SHA256SUMS` and `assets/file-picker/file-picker-SHA256SUMS`, runs the build and tests, and uploads the executables plus manifests as workflow artifacts. On `v*` tags it also attaches those files to the GitHub release. The committed executables are the artifacts produced by that workflow; rebuilding with a different MSVC toolset can produce different bytes, so regenerate the committed assets from a successful workflow run.

The npm package embeds the same executables as base64 and includes `assets/wallpaper/SHA256SUMS`. `npm run verify:wallpaper` checks the files before `prepublishOnly` embeds them, and the test suite asserts that both the committed executables and the embedded base64 decode to the hashes below. On a user's machine the selected helper is written under the extension's support directory at `raycast-toolkit/wallpaper/win32-x64.exe` or `win32-arm64.exe`, so its checksum can be checked against this table.

| Helper            | Rust target               | SHA-256                                                            |
| ----------------- | ------------------------- | ------------------------------------------------------------------ |
| `win32-x64.exe`   | `x86_64-pc-windows-msvc`  | `ee12f36a3ab410b271c343c05436932883a12bab2b0ecc67929040c7b344b416` |
| `win32-arm64.exe` | `aarch64-pc-windows-msvc` | `65d5c26b08e01d870cbb200f666183edf76e92283284b2a8ea8eeea10017774c` |

### File picker helper provenance

`Action$.PickFile` uses the system's own picker on both platforms: `/usr/bin/osascript` with the AppKit `NSOpenPanel` bridge on macOS (no bundled binary), and a prebuilt Windows helper on Windows. On Windows the package embeds `file-picker-win32-x64.exe` and `file-picker-win32-arm64.exe`, compiled from [`rust/file-picker`](https://github.com/muhammadrizo-y/raycast-toolkit/tree/main/rust/file-picker) by [`rust/build-file-picker.ps1`](https://github.com/muhammadrizo-y/raycast-toolkit/blob/main/rust/build-file-picker.ps1) with the same pinned Rust toolchain, path remapping, and `/Brepro` linker flag as the wallpaper helpers. The same [`native-helpers.yml`](https://github.com/muhammadrizo-y/raycast-toolkit/blob/main/.github/workflows/native-helpers.yml) workflow builds, verifies, and releases them. The package includes `assets/file-picker/file-picker-SHA256SUMS`; `npm run verify:file-picker` checks them before publishing, and tests assert that both the committed executables and embedded base64 decode to these hashes. At runtime the selected helper is written under the extension's support directory at `raycast-toolkit/file-picker/file-picker-win32-x64.exe` or `file-picker-win32-arm64.exe`.

| Helper                        | Rust target               | SHA-256                                                            |
| ----------------------------- | ------------------------- | ------------------------------------------------------------------ |
| `file-picker-win32-x64.exe`   | `x86_64-pc-windows-msvc`  | `f3c56db859bfcd59522d6f4167e73a22cce788f44cfbaa378c1a9a972ce56957` |
| `file-picker-win32-arm64.exe` | `aarch64-pc-windows-msvc` | `e400de8cdfb6f0be450c3a07d4ad615f1279f4533e81830e549acae640cbb577` |

## KeyboardShortcutCommon

Common shortcuts for toolkit interactions, mirroring Raycast's `Keyboard.Shortcut.Common` (which covers the general-purpose ones). Nothing is applied automatically — pass a shortcut to any `Action$.*` component via its `shortcut` prop. Import `KeyboardShortcutCommon` and `platformShortcut` from `@muhammadrizo-y/raycast-toolkit/keyboard`.

| Name              | macOS                                  | Windows                                       |
| ----------------- | -------------------------------------- | --------------------------------------------- |
| `Paste`           | <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>V</kbd> | <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>V</kbd> |
| `ToggleInfoPanel` | <kbd>⌘</kbd> <kbd>I</kbd>              | <kbd>Ctrl</kbd> <kbd>I</kbd>                  |
| `ToggleLayout`    | <kbd>⌘</kbd> <kbd>L</kbd>              | <kbd>Ctrl</kbd> <kbd>L</kbd>                  |

`platformShortcut(modifiers, key)` builds one `Keyboard.Shortcut` from macOS modifiers and a key: `cmd` maps to `ctrl` and `opt` maps to `alt` on Windows, `deleteBackward` becomes `delete`/`backspace`, and `return` becomes `return`/`enter`. For example, `platformShortcut(["cmd"], "deleteBackward")` maps to <kbd>⌘</kbd> <kbd>⌫</kbd> on macOS and <kbd>Ctrl</kbd> <kbd>Backspace</kbd> on Windows.

Recommended modifier pairs (API modifier values):

| macOS                       | Windows                      |
| --------------------------- | ---------------------------- |
| `cmd` + …                   | `ctrl` + …                   |
| `cmd` + `shift` + …         | `ctrl` + `shift` + …         |
| `cmd` + `opt` + …           | `ctrl` + `alt` + …           |
| `cmd` + `opt` + `shift` + … | `ctrl` + `alt` + `shift` + … |
| `opt` + `shift` + …         | `alt` + `shift` + …          |

`platformShortcut` takes macOS modifiers only (`cmd`, `ctrl`, `opt`, `shift`). `alt` and `windows` are not accepted (use `opt` for Option/Alt); `alt` is what it maps to on Windows. `cmd` + `ctrl` throws, because both map to `ctrl` on Windows. When a shortcut needs different modifiers on each platform, define `Keyboard.Shortcut` manually:

```ts
import type { Keyboard } from "@raycast/api";

const shortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "opt"], key: "k" },
  Windows: { modifiers: ["ctrl", "alt", "shift"], key: "k" },
};
```

Using macOS `ctrl` + … maps to Windows `ctrl` + … unchanged, which is an uncommon equivalent on Windows — prefer `cmd` (→ Windows `ctrl`) unless the macOS Ctrl binding is intentional.

## Development

```sh
npm install
npm run build:all # verify helper checksums, re-embed them, and compile with tsc
npm test
```

`npm run build:all` (and `prepublishOnly`) does not rebuild the native helpers: it verifies `assets/wallpaper/win32-*.exe` against `assets/wallpaper/SHA256SUMS` and `assets/file-picker/file-picker-win32-*.exe` against `assets/file-picker/file-picker-SHA256SUMS`, regenerates both embedded base64 TypeScript modules from those files, and compiles with `tsc`. `npm run build` runs `tsc` only.

To rebuild the helpers from Rust source yourself, use Windows with the pinned Rust toolchain (installed automatically by rustup from `rust-toolchain.toml`), the MSVC linker, and the ARM64 xwin SDK; run `npm run build:native:wallpaper -- -PrepareArm64Sdk` once to set up the SDK, then `npm run build:wallpaper` and `npm run build:file-picker` to compile both targets, regenerate the manifests, and re-embed. The GitHub Actions workflow is the source of truth for the published helpers.

To release a new version, add its `CHANGELOG.md` section, update the version in `package.json` and `package-lock.json`, commit, and push a matching `v*` tag. The workflow builds and verifies the helpers, creates or updates the GitHub release with the matching changelog section, and attaches the executables and manifests; publish the package with `npm publish`.
