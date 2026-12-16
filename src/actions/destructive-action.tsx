import { Action, confirmAlert, type Alert } from "@raycast/api";

/**
 * Props for {@link DestructiveAction}: every native `Action` prop except
 * `style`, plus the optional confirmation.
 */
export type DestructiveActionProps = Omit<Action.Props, "style"> & {
  /**
   * Confirmation shown before `onAction` runs: the options are passed to
   * the native `confirmAlert`, and `onAction` runs only when the user
   * confirms. Omit it to run `onAction` right away.
   */
  confirmAlert?: Alert.Options | undefined;
};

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
          if (await confirmAlert(alertOptions)) {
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
