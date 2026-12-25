import { type Fields, START } from "./fields";

/** People have links of this form since the first version: a and b are the ends of the range. */
export const linkOf = ({ f, g, T, from: a, to: b }: Fields) =>
  `#${new URLSearchParams({ f, g, T, a, b })}`;

export function fieldsOf(hash: string): Fields | null {
  const typed = new URLSearchParams(hash.replace(/^#/, ""));
  const [f, g] = [typed.get("f"), typed.get("g")];
  if (f === null || g === null) return null;
  return {
    f,
    g,
    T: typed.get("T") ?? START.T,
    from: typed.get("a") ?? START.from,
    to: typed.get("b") ?? START.to,
  };
}
