export type Token = {
  kind: "number" | "name" | "sign" | "end";
  /** One spelling for signs that mean the same */
  text: string;
  typed: string;
  /** The first character, counted from 1 */
  at: number;
};

const TOKEN =
  /(?<number>(?:\d+\.?\d*|\.\d+)(?:[eE][+\-−–]?\d+)?)|(?<name>[\p{L}_][\p{L}\p{Nd}_]*)|&&|\|\||\*\*|[<>=!]=|\.[*/^]|\S|[\r\n]/gu;

const SPELLINGS = new Map([
  ["−", "-"],
  ["–", "-"],
  ["·", "*"],
  ["×", "*"],
  ["⋅", "*"],
  ["≤", "<="],
  ["≥", ">="],
  ["≠", "!="],
  ["not", "¬"],
  ["and", "∧"],
  ["&&", "∧"],
  ["xor", "⊻"],
  ["or", "∨"],
  ["||", "∨"],
]);

/** Never refuses anything: what is no part of a formula is a sign, and the end is a token, too. */
export function tokensOf(formula: string): Token[] {
  const tokens = [...formula.matchAll(TOKEN)].map(
    ({ 0: typed, index, groups }): Token => {
      const at = index + 1;
      const sign = SPELLINGS.get(typed);
      if (sign) return { kind: "sign", text: sign, typed, at };
      if (groups?.number)
        return { kind: "number", text: typed.replace(/[−–]/, "-"), typed, at };
      return { kind: groups?.name ? "name" : "sign", text: typed, typed, at };
    },
  );
  return [
    ...tokens,
    { kind: "end", text: "", typed: "", at: formula.length + 1 },
  ];
}
