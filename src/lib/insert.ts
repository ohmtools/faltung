export type Edited = { value: string; caret: number }

/** Puts `block` in place of what is selected; between its brackets, if it has any, typing goes on */
export function insertBlock(value: string, block: string, selected: { from: number; to: number }): Edited {
  const { from, to } = selected
  const end = from + block.length
  return {
    value: value.slice(0, from) + block + value.slice(to),
    caret: block.endsWith('()') ? end - 1 : end,
  }
}
