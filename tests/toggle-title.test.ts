import { describe, expect, it } from "vitest";
import {
  resolveToggleInfoPanelTitle,
  resolveToggleLayoutTitle,
} from "../src/actions/toggle-title";

describe("resolveToggleLayoutTitle", () => {
  it("uses the fallback when no title is given", () => {
    expect(resolveToggleLayoutTitle(undefined, "list", "Toggle Layout")).toBe(
      "Toggle Layout",
    );
  });

  it("uses one string for both layouts", () => {
    expect(
      resolveToggleLayoutTitle("Switch View", "list", "Toggle Layout"),
    ).toBe("Switch View");
    expect(
      resolveToggleLayoutTitle("Switch View", "grid", "Toggle Layout"),
    ).toBe("Switch View");
  });

  it("picks the entry for the active layout", () => {
    const title = { list: "Switch to Grid", grid: "Switch to List" };

    expect(resolveToggleLayoutTitle(title, "list", "Toggle Layout")).toBe(
      "Switch to Grid",
    );
    expect(resolveToggleLayoutTitle(title, "grid", "Toggle Layout")).toBe(
      "Switch to List",
    );
  });
});

describe("resolveToggleInfoPanelTitle", () => {
  it("uses the fallback when no title is given", () => {
    expect(
      resolveToggleInfoPanelTitle(undefined, true, "Toggle Info Panel"),
    ).toBe("Toggle Info Panel");
    expect(
      resolveToggleInfoPanelTitle(undefined, false, "Toggle Info Panel"),
    ).toBe("Toggle Info Panel");
  });

  it("uses one string for both states", () => {
    expect(
      resolveToggleInfoPanelTitle("Toggle Sidebar", true, "Toggle Info Panel"),
    ).toBe("Toggle Sidebar");
    expect(
      resolveToggleInfoPanelTitle("Toggle Sidebar", false, "Toggle Info Panel"),
    ).toBe("Toggle Sidebar");
  });

  it("picks the entry for the current shown/hidden state", () => {
    const title = { shown: "Hide Sidebar", hidden: "Show Sidebar" };

    expect(resolveToggleInfoPanelTitle(title, true, "Toggle Info Panel")).toBe(
      "Hide Sidebar",
    );
    expect(resolveToggleInfoPanelTitle(title, false, "Toggle Info Panel")).toBe(
      "Show Sidebar",
    );
  });
});
