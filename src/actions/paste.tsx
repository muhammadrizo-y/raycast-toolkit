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
 * preset, i.e. the content and the optional `onPaste` callback, plus a
 * `shortcut`. `title` and `icon` follow the frontmost application.
 */
export type PasteActionProps = Pick<
  Action.Paste.Props,
  "content" | "onPaste"
> & {
  shortcut?: Keyboard.Shortcut;
};

/**
 * The native `Action.Paste` aimed at the frontmost application: its title
 * becomes "Paste to <app>" and its icon the app's own, resolved with
 * `getApplicationIcon`. Until the application resolves — or if it cannot be
 * read — the native title and icon are kept.
 */
function PasteAction({ content, onPaste, shortcut }: PasteActionProps) {
  const { data } = usePromise(resolvePasteTarget, []);

  return (
    <Action.Paste
      content={content}
      {...(onPaste !== undefined ? { onPaste } : {})}
      {...(shortcut != null ? { shortcut } : {})}
      {...(data !== undefined
        ? { title: `Paste to ${data.application.name}` }
        : { title: "Paste to Active App" })}
      {...(data?.icon != null ? { icon: data.icon } : {})}
    />
  );
}

export { PasteAction as Paste };
