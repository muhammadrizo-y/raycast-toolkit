import { describe, expect, it } from "vitest";
import { escapeMarkdown } from "../src/markdown/index";

describe("escapeMarkdown", () => {
  it("escapes Markdown and KaTeX-sensitive ASCII characters", () => {
    expect(escapeMarkdown("AC/DC [Live] (2026)")).toBe(
      "AC/DC &#91;Live&#93; &#40;2026&#41;",
    );
    expect(escapeMarkdown("A * B and $5")).toBe("A &#42; B and &#36;5");
    expect(escapeMarkdown("`code` _x_ # + - . ! | > < ~ & ^ { } \\")).toBe(
      "&#96;code&#96; &#95;x&#95; &#35; &#43; &#45; &#46; &#33; &#124; &#62; &#60; &#126; &#38; &#94; &#123; &#125; &#92;",
    );
  });

  it("preserves normalized line breaks and replaces tabs by default", () => {
    expect(escapeMarkdown("First\r\nSecond\rThird\tFourth")).toBe(
      "First\nSecond\nThird Fourth",
    );
  });

  it("collapses line breaks and whitespace when preserveNewlines is false", () => {
    expect(escapeMarkdown("First\nSecond", { preserveNewlines: false })).toBe(
      "First Second",
    );
    expect(
      escapeMarkdown("First \n\t Second", { preserveNewlines: false }),
    ).toBe("First Second");
  });

  it("removes invisible direction and zero-width characters", () => {
    expect(escapeMarkdown("a\u200Bb\u202Ec\u2066d\uFEFFe")).toBe("abcde");
  });
});
