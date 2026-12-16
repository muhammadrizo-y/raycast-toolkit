import type { Image, List } from "@raycast/api";

type NativeListAccessory = List.Item.Accessory;

/**
 * Omits `K` from every member of a union. The native accessory type is a
 * union of label shapes intersected with `{ icon, tooltip }`, so a plain
 * `Omit` only sees the keys they share and would drop `text`/`date`/`tag`.
 */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/**
 * The per-layout object form of {@link ListOrGridAccessoryIcon}: one image
 * per layout, where a missing or `null` entry means no icon in that layout.
 */
export type PerLayoutAccessoryIcons = {
  list?: Image.ImageLike | undefined | null;
  grid?: Image.ImageLike | undefined | null;
};

/**
 * An accessory's icon: one image used in both layouts, or `{ list, grid }`
 * to pick one per layout.
 */
export type ListOrGridAccessoryIcon = Image.ImageLike | PerLayoutAccessoryIcons;

export type ListOrGridAccessory = DistributiveOmit<
  NativeListAccessory,
  "icon"
> & {
  /**
   * The accessory's icon: an image for both layouts, or `{ list, grid }` to
   * choose one per layout — a missing or `null` entry means no icon there,
   * so an accessory can stay icon-free in List while Grid's `primary`
   * accessory still gets the icon it requires.
   */
  icon?: ListOrGridAccessoryIcon | undefined | null;
  /**
   * The accessory's line in the Grid's accessory list
   * (`gridAccessoryMode="accessoryList"`). Falls back to the accessory's
   * native text, then to its `tooltip`. Never rendered in List layout.
   */
  label?: string;
  /**
   * Marks this accessory as the item's Grid accessory when
   * `gridAccessoryMode="primary"`. Ignored in every other mode and layout.
   * Only one accessory may be marked, and it must have an icon in Grid
   * layout.
   */
  primary?: boolean;
};

/**
 * A conditional entry in `ListOrGrid.Item.accessories`. False, null and
 * undefined entries are omitted; objects describe the accessory to render.
 */
export type ListOrGridAccessorySlot =
  ListOrGridAccessory | null | undefined | false;

/**
 * Returns an accessory only when `condition` is true. Use this for one-off
 * state-dependent accessories without ternary arrays or object spreads.
 */
export function accessoryIf(
  accessory: ListOrGridAccessory,
  condition: boolean,
): ListOrGridAccessory | undefined {
  return condition ? accessory : undefined;
}

/** Boolean state cases for {@link accessoryState}. */
export type ListOrGridBooleanAccessoryCases = {
  on: ListOrGridAccessory;
  off?: ListOrGridAccessory | null | undefined;
};

/** Custom state cases for {@link accessoryState}. */
export type ListOrGridStateAccessoryCases<State extends PropertyKey> = Partial<
  Record<State, ListOrGridAccessory>
>;

/**
 * Selects an accessory for a boolean or custom state. Boolean states use
 * `on`/`off`; custom states look up the matching string, number or symbol key.
 * Missing or nullable cases return no accessory.
 */
export function accessoryState(
  state: boolean,
  cases: ListOrGridBooleanAccessoryCases,
): ListOrGridAccessory | undefined;
export function accessoryState<
  Key extends PropertyKey,
  Cases extends Partial<Record<Key, ListOrGridAccessory>>,
>(state: Key, cases: Cases): ListOrGridAccessory | undefined;
export function accessoryState<State extends PropertyKey>(
  state: State | boolean,
  cases: ListOrGridBooleanAccessoryCases | ListOrGridStateAccessoryCases<State>,
): ListOrGridAccessory | undefined {
  if (typeof state === "boolean") {
    return state
      ? (cases as ListOrGridBooleanAccessoryCases).on
      : ((cases as ListOrGridBooleanAccessoryCases).off ?? undefined);
  }

  return (cases as ListOrGridStateAccessoryCases<State>)[state];
}
