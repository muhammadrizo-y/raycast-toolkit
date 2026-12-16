const ASCII_MARKDOWN_CHARACTERS = /[\\`*_{}\[\]()#+\-.!|><$~&^]/g;

export interface EscapeMarkdownOptions {
  /** Collapse newlines into one space instead of preserving them. */
  preserveNewlines?: boolean;
}

/**
 * Escapes text for rendering as plain text inside Raycast Markdown.
 *
 * Line breaks are preserved by default. Markdown/KaTeX delimiters are encoded
 * as numeric character references, tabs are replaced with spaces, and
 * invisible direction/zero-width characters are removed.
 */
export function escapeMarkdown(
  value: string,
  options: EscapeMarkdownOptions = {},
): string {
  const preserveNewlines = options.preserveNewlines ?? true;

  const normalized = preserveNewlines
    ? value.replace(/\r\n?/g, "\n").replace(/\t/g, " ")
    : value.replace(/[\r\n\t]+/g, " ").replace(/ +/g, " ");

  return normalized
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .replace(ASCII_MARKDOWN_CHARACTERS, (char) => `&#${char.charCodeAt(0)};`);
}
