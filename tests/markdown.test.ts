import { describe, expect, it } from "vitest";
import {
  codeBlock,
  escapeMarkdown,
  image,
  link,
  tableCell,
} from "../src/markdown/index";

describe("markdown re-export", () => {
  it("re-exports the markdown-kit helpers", () => {
    expect(escapeMarkdown("[Chorus]\nHello (hello) world")).toBe(
      "&#91;Chorus&#93;  \nHello &#40;hello&#41; world",
    );
    expect(escapeMarkdown("A * B", { newlines: "space" })).toBe("A &#42; B");
    expect(image("icon.png", { width: 32, tint: "blue", alt: "Icon" })).toBe(
      "![Icon](icon.png?raycast-width=32&raycast-tint-color=blue)",
    );
    expect(link("Docs", "https://example.com/a(1)")).toBe(
      "[Docs](<https://example.com/a(1)>)",
    );
    expect(codeBlock("x", "ts")).toBe("```ts\nx\n```");
    expect(tableCell("a|b")).toBe("a&#124;b");
  });
});
