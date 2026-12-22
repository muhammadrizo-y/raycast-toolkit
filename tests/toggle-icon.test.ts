import { describe, expect, it } from "vitest";
import {
  resolveToggleInfoPanelIcon,
  resolveToggleLayoutIcon,
} from "../src/actions/toggle-icon";

describe("resolveToggleLayoutIcon", () => {
  it("uses the fallback when no icon is given", () => {
    expect(resolveToggleLayoutIcon(undefined, "list", "fallback-icon")).toBe(
      "fallback-icon",
    );
  });

  it("uses one icon for both layouts", () => {
    expect(resolveToggleLayoutIcon("star-icon", "list", "fallback-icon")).toBe(
      "star-icon",
    );
    expect(resolveToggleLayoutIcon("star-icon", "grid", "fallback-icon")).toBe(
      "star-icon",
    );
  });

  it("picks the entry for the active layout", () => {
    const icon = { list: "list-icon", grid: "grid-icon" };

    expect(resolveToggleLayoutIcon(icon, "list", "fallback-icon")).toBe(
      "list-icon",
    );
    expect(resolveToggleLayoutIcon(icon, "grid", "fallback-icon")).toBe(
      "grid-icon",
    );
  });
});

describe("resolveToggleInfoPanelIcon", () => {
  it("uses the fallback when no icon is given", () => {
    expect(resolveToggleInfoPanelIcon(undefined, true, "fallback-icon")).toBe(
      "fallback-icon",
    );
  });

  it("uses one icon for both states", () => {
    expect(resolveToggleInfoPanelIcon("star-icon", true, "fallback-icon")).toBe(
      "star-icon",
    );
    expect(
      resolveToggleInfoPanelIcon("star-icon", false, "fallback-icon"),
    ).toBe("star-icon");
  });

  it("picks the entry for the shown/hidden state", () => {
    const icon = { shown: "shown-icon", hidden: "hidden-icon" };

    expect(resolveToggleInfoPanelIcon(icon, true, "fallback-icon")).toBe(
      "shown-icon",
    );
    expect(resolveToggleInfoPanelIcon(icon, false, "fallback-icon")).toBe(
      "hidden-icon",
    );
  });
});
