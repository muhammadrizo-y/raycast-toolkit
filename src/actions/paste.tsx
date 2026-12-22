import {
  Action,
  getFrontmostApplication,
  type Application,
  type Image,
  type Keyboard,
} from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getApplicationIcon } from "../icons/index.js";

/** The frontmost application and its icon, resolved for one action render. */
interface PasteTarget {
  application: Application;
  icon: Image.ImageLike | null;
}

async function resolvePasteTarget(): Promise<PasteTarget> {
  const application = await getFrontmostApplication();
  return { application, icon: await getApplicationIcon(application.path) };
}

/**
 * Props of `Action$.Paste`: the native `Action.Paste` props that are not
 * preset, i.e. the content and the optional `onPaste` callback and
 * `title`/`icon` overrides, plus a `shortcut`. Without a custom `title` or
 * `icon`, those follow the frontmost application.
 */
export type PasteActionProps = Pick<
  Action.Paste.Props,
  "content" | "onPaste" | "title" | "icon"
> & {
  shortcut?: Keyboard.Shortcut;
};

/**
 * The native `Action.Paste` aimed at the frontmost application: its title
 * becomes "Paste to <app>" and its icon the app's own, resolved with
 * `getApplicationIcon`. Until the application resolves — or if it cannot be
 * read — the title falls back to "Paste to Active App" and the native
 * clipboard icon is kept.
 *
 * `title` and `icon` override those automatic values independently. When both
 * are given, the frontmost application is not read at all. Read
 * `getFrontmostApplication()` and `getApplicationIcon()` yourself if a custom
 * title should include the target app's name.
 */
function PasteAction({
  content,
  onPaste,
  shortcut,
  title,
  icon,
}: PasteActionProps) {
  const { data } = usePromise(resolvePasteTarget, [], {
    execute: title === undefined || icon === undefined,
  });

  const resolvedTitle =
    title ??
    (data !== undefined
      ? `Paste to ${data.application.name}`
      : "Paste to Active App");
  const resolvedIcon = icon ?? data?.icon ?? undefined;

  return (
    <Action.Paste
      content={content}
      {...(onPaste !== undefined ? { onPaste } : {})}
      {...(shortcut != null ? { shortcut } : {})}
      title={resolvedTitle}
      {...(resolvedIcon != null ? { icon: resolvedIcon } : {})}
    />
  );
}

export { PasteAction as Paste };
