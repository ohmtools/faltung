import { controlAt } from "~/lib/ohmtools/controls";

const POPUP = "[role=dialog], [role=alertdialog], [role=menu], [role=listbox]";
const SLIDER = "[role=slider], [type=range]";

/** Not while a control or a popup has the focus; a slider has no use for Space and K. */
export function isForPlayer({
  target,
  key,
  ctrlKey,
  altKey,
  metaKey,
}: KeyboardEvent): boolean {
  if (ctrlKey || altKey || metaKey) return false;
  if (!(target instanceof Element) || target.closest(POPUP)) return false;
  const control = controlAt(target);
  return !control || (control.matches(SLIDER) && [" ", "k", "K"].includes(key));
}
