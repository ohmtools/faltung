/** Puts a building block in place of what is selected, and the caret between its brackets or after it. */
export function insert(
  value: string,
  block: string,
  selected: { from: number; to: number },
): { value: string; caret: number } {
  return {
    value: value.slice(0, selected.from) + block + value.slice(selected.to),
    caret: selected.from + block.length - (block.endsWith("()") ? 1 : 0),
  };
}
