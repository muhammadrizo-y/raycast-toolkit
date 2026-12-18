import { describe, expect, it, vi } from "vitest";

vi.mock("@raycast/api", () => ({
  Action: () => null,
  Alert: {
    ActionStyle: {
      Default: "default",
      Cancel: "cancel",
      Destructive: "destructive",
    },
  },
  confirmAlert: vi.fn(),
}));

import { buildDestructiveAlertOptions } from "../src/actions/destructive-action";
import type { DestructiveActionConfirmAction } from "../src/actions/destructive-action";

describe("buildDestructiveAlertOptions", () => {
  it("defaults to a destructive Confirm primary action", () => {
    expect(buildDestructiveAlertOptions({ title: "Delete?" })).toEqual({
      title: "Delete?",
      primaryAction: { title: "Confirm", style: "destructive" },
    });
  });

  it("keeps a custom primary action title and style override", () => {
    expect(
      buildDestructiveAlertOptions({
        title: "Archive?",
        primaryAction: { title: "Archive", style: "default" },
      }),
    ).toEqual({
      title: "Archive?",
      primaryAction: { title: "Archive", style: "default" },
    });
  });

  it("strips primaryAction.onAction so the component owns it", () => {
    const onAction = vi.fn();
    const options = buildDestructiveAlertOptions({
      title: "Delete?",
      primaryAction: { title: "Delete", onAction } as never,
    });

    expect(options.primaryAction).toEqual({
      title: "Delete",
      style: "destructive",
    });
    expect(options.primaryAction).not.toHaveProperty("onAction");
  });

  it("passes through dismissAction and the remaining alert options", () => {
    const dismissAction: DestructiveActionConfirmAction = {
      title: "Keep",
      style: "cancel",
      onAction: vi.fn(),
    };

    expect(
      buildDestructiveAlertOptions({
        title: "Delete?",
        message: "This cannot be undone.",
        icon: { source: "trash" },
        rememberUserChoice: true,
        dismissAction,
      }),
    ).toEqual({
      title: "Delete?",
      message: "This cannot be undone.",
      icon: { source: "trash" },
      rememberUserChoice: true,
      primaryAction: { title: "Confirm", style: "destructive" },
      dismissAction: {
        title: "Keep",
        style: "cancel",
        onAction: dismissAction.onAction,
      },
    });
  });
});
