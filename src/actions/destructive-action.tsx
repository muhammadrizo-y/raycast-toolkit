import { Action, Alert, confirmAlert } from "@raycast/api";

/**
 * An alert action as accepted by {@link DestructiveAction}. It matches
 * `Alert.ActionOptions`, except that `style` accepts the alert styles
 * (`Alert.ActionStyle`), which the native `confirmAlert` runtime supports.
 */
export type DestructiveActionConfirmAction = Omit<
  Alert.ActionOptions,
  "style"
> & {
  style?: Alert.ActionStyle;
};

/**
 * The confirmation accepted by {@link DestructiveAction}. `title` is
 * required; every other `Alert.Options` field is optional.
 *
 * `primaryAction.onAction` is not configurable: the alert's primary action
 * always runs the component's `onAction`. When `primaryAction` is omitted,
 * a destructive "Confirm" action is used.
 */
export type DestructiveActionConfirmOptions = Omit<
  Alert.Options,
  "primaryAction" | "dismissAction"
> & {
  primaryAction?: Omit<DestructiveActionConfirmAction, "onAction">;
  dismissAction?: DestructiveActionConfirmAction;
};

/**
 * Props for {@link DestructiveAction}: every native `Action` prop except
 * `style`, plus the optional confirmation.
 */
export type DestructiveActionProps = Omit<Action.Props, "style"> & {
  /**
   * Confirmation shown before `onAction` runs: `onAction` runs only when
   * the user confirms. Omit it to run `onAction` right away.
   */
  confirmAlert?: DestructiveActionConfirmOptions | undefined;
};

const DEFAULT_PRIMARY_ACTION_TITLE = "Confirm";

function toNativeAction(
  action: DestructiveActionConfirmAction,
): Alert.ActionOptions {
  const { style, ...rest } = action;
  const native: Alert.ActionOptions = { ...rest };

  // Raycast types `Alert.ActionOptions.style` as `Action.Style`
  // (regular/destructive), but the alert runtime accepts
  // `Alert.ActionStyle` (default/cancel/destructive).
  if (style !== undefined) {
    native.style = style as NonNullable<Alert.ActionOptions["style"]>;
  }

  return native;
}

/** Builds the native `confirmAlert` options for {@link DestructiveAction}. */
export function buildDestructiveAlertOptions({
  primaryAction,
  dismissAction,
  ...options
}: DestructiveActionConfirmOptions): Alert.Options {
  // `primaryAction.onAction` is not configurable: strip it if it slips
  // through at runtime so the component's own `onAction` is the only one.
  const basePrimary: DestructiveActionConfirmAction = primaryAction ?? {
    title: DEFAULT_PRIMARY_ACTION_TITLE,
  };
  const { onAction: _ignored, ...primary } = basePrimary;

  return {
    ...options,
    primaryAction: toNativeAction({
      ...primary,
      style: primary.style ?? Alert.ActionStyle.Destructive,
    }),
    ...(dismissAction === undefined
      ? {}
      : { dismissAction: toNativeAction(dismissAction) }),
  };
}

/**
 * A native `Action` with `style={Action.Style.Destructive}`. With
 * `confirmAlert`, `onAction` does not run right away — it runs only after
 * the user confirms the alert.
 */
export function DestructiveAction({
  confirmAlert: alertOptions,
  onAction,
  ...props
}: DestructiveActionProps) {
  const handleAction =
    alertOptions === undefined
      ? onAction
      : async () => {
          if (await confirmAlert(buildDestructiveAlertOptions(alertOptions))) {
            onAction?.();
          }
        };

  return (
    <Action
      {...props}
      style={Action.Style.Destructive}
      {...(handleAction !== undefined ? { onAction: handleAction } : {})}
    />
  );
}
