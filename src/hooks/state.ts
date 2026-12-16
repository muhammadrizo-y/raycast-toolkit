import { useState, type Dispatch, type SetStateAction } from "react";
import { useCachedState } from "@raycast/utils";

/**
 * A `ListOrGrid` state the user can persist: its starting value and the
 * `Cache` key it is saved under.
 */
export interface ListOrGridPersistedState<T> {
  /**
   * The value on first use. When `cache` is a string, it is enforced until
   * the user changes the state — from then on the user's persisted choice
   * wins and changing `default` has no effect for them.
   */
  default: T;
  /**
   * The extension-local `Cache` key the state is persisted under, or
   * `false` to keep the state in memory only (it resets every command run).
   * The key is used verbatim, so it is your collision responsibility.
   */
  cache: string | false;
}

/**
 * Reads and writes a `ListOrGridPersistedState`. Both hooks always run to
 * keep the hook order stable; when `cache` is `false` the cached setter is
 * never called, so nothing touches disk and the value lives in plain state
 * for the current command run only.
 */
export function usePersistedState<T>({
  default: defaultValue,
  cache,
}: ListOrGridPersistedState<T>): [T, Dispatch<SetStateAction<T>>] {
  const [memory, setMemory] = useState(defaultValue);
  const [persisted, setPersisted] = useCachedState(
    cache === false ? NO_CACHE_KEY : cache,
    defaultValue,
  );
  return cache === false ? [memory, setMemory] : [persisted, setPersisted];
}

/** Stand-in key for `cache: false`; never read from or written to. */
const NO_CACHE_KEY = "__list-or-grid.not-persisted__";

/** The native `Grid` `columns` default — zoom's fallback starting count and reset target. */
const DEFAULT_GRID_COLUMNS = 5;

/** The native `List` `isShowingDetail` default: the info panel starts hidden. */
const DEFAULT_IS_SHOWING_DETAIL = false;

/** `useListDetail`'s config when none is given: hidden, in memory only. */
const DEFAULT_LIST_DETAIL_STATE: ListOrGridPersistedState<boolean> = {
  default: DEFAULT_IS_SHOWING_DETAIL,
  cache: false,
};

/**
 * The zoom state shared by `ListOrGrid` and a regular `Grid`: the one
 * source of truth for the Grid's column count, created by `useGridZoom`
 * and handed to the zoom actions.
 */
export interface GridZoom {
  /** The current column count — always one of `steps`. */
  columns: number;
  /**
   * The configured starting count, snapped into `steps` — what
   * `Action$.ActualSize` resets to.
   */
  default: number;
  /** The allowed column counts, ascending — zooming steps through these. */
  steps: readonly number[];
  /** Writes the column count, snapped to the nearest entry in `steps`. */
  setColumns: (columns: number) => void;
}

/**
 * How `useGridZoom` and `ListOrGrid`'s `gridColumns` configure zoom: the
 * starting count and its persistence, plus the bounds the zoom actions
 * step within. `cache` follows the same semantics as `layout`'s.
 */
export interface GridZoomConfig extends ListOrGridPersistedState<number> {
  /**
   * Fixed options the count must come from, e.g. `[3, 5, 8]` — for content
   * that only looks right at specific sizes. Rounded, deduplicated, sorted
   * and clamped into Raycast's 1-8 range. Takes precedence over `min`/`max`.
   */
  steps?: readonly number[];
  /** The lowest count (1-8), zoom-in's floor. Defaults to `1`. Ignored when `steps` is set. */
  min?: number;
  /** The highest count (1-8), zoom-out's ceiling. Defaults to `8`. Ignored when `steps` is set. */
  max?: number;
}

/**
 * Creates the {@link GridZoom} state behind the Grid zoom actions. Inside
 * `ListOrGrid` you never call it — the root creates the state from its
 * `gridColumns` prop — so call it yourself only to drive a regular `Grid`,
 * sharing the one object between `<Grid columns={zoom.columns}>` and the
 * actions' `zoom` prop.
 *
 * `config` is the same `number | { default, cache, min, max, steps }`
 * shape `gridColumns` takes; a plain number is shorthand for
 * `{ default: <number>, cache: false }`, and no config at all means
 * Raycast's default of `5`, in memory only.
 */
export function useGridZoom(config?: number | GridZoomConfig): GridZoom {
  const resolved: GridZoomConfig =
    typeof config === "number"
      ? { default: config, cache: false }
      : (config ?? { default: DEFAULT_GRID_COLUMNS, cache: false });
  const steps = resolveZoomSteps(resolved);
  const [columns, setColumns] = usePersistedState<number>(resolved);

  return {
    columns: nearestStep(steps, columns),
    default: nearestStep(steps, resolved.default),
    steps,
    setColumns: (next) => setColumns(nearestStep(steps, next)),
  };
}

/**
 * The info panel state shared by a regular `List` and
 * `Action$.ToggleInfoPanel`: the one source of truth for the List's
 * `isShowingDetail`, created by `useListDetail` and handed to the action's
 * `detail` prop.
 */
export interface ListDetail {
  /** Whether the panel is showing — pass it to `<List isShowingDetail>`. */
  isShowingDetail: boolean;
  /** Writes the visibility, e.g. to sync it with your own state. */
  setShowingDetail: Dispatch<SetStateAction<boolean>>;
  /** Flips the visibility — what `Action$.ToggleInfoPanel` calls. */
  toggle: () => void;
}

/**
 * Creates the {@link ListDetail} state behind `Action$.ToggleInfoPanel`.
 * Inside `ListOrGrid` you never call it — the root creates the state from
 * its `listIsShowingDetail` prop — so call it yourself only to drive a
 * regular `List`, sharing the one object between
 * `<List isShowingDetail={detail.isShowingDetail}>` and the action's
 * `detail` prop.
 *
 * `config` is the same `{ default, cache }` shape `listIsShowingDetail`
 * takes: `default` is the visibility on first use and `cache` the
 * extension-local `Cache` key it is persisted under — or `false` to keep it
 * in memory only. Omit it for a hidden panel, in memory only.
 */
export function useListDetail(
  config: ListOrGridPersistedState<boolean> = DEFAULT_LIST_DETAIL_STATE,
): ListDetail {
  const [isShowingDetail, setShowingDetail] =
    usePersistedState<boolean>(config);

  return {
    isShowingDetail,
    setShowingDetail,
    toggle: () => setShowingDetail((current) => !current),
  };
}

/** The allowed column counts a `GridZoomConfig` resolves to, ascending. */
function resolveZoomSteps({ max, min, steps }: GridZoomConfig): number[] {
  const clamp = (value: number) => Math.min(8, Math.max(1, value));

  if (steps !== undefined) {
    const allowed = [
      ...new Set(steps.map((step) => clamp(Math.round(step)))),
    ].sort((a, b) => a - b);
    if (allowed.length === 0) {
      throw new Error(
        "Grid zoom config: `steps` must contain at least one value between 1 and 8.",
      );
    }
    return allowed;
  }

  const low = clamp(min ?? 1);
  const high = clamp(max ?? 8);
  if (low > high) {
    throw new Error("Grid zoom config: `min` must not exceed `max`.");
  }
  return Array.from({ length: high - low + 1 }, (_, index) => low + index);
}

/** The entry of `steps` closest to `value`; ties prefer the lower entry. */
function nearestStep(steps: readonly number[], value: number): number {
  return steps.reduce((best, step) =>
    Math.abs(step - value) < Math.abs(best - value) ? step : best,
  );
}
