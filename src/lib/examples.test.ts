import { describe, expect, it } from "vitest";

import { EXAMPLES, exampleIn, fieldsOfExample } from "./examples";
import { readFields, START } from "./fields";
import { readFormula, valueOf } from "./formula";

describe("the examples", () => {
  it.each(EXAMPLES)("$name.en can be drawn", (example) =>
    expect(readFields(fieldsOfExample(example, "1")).problems).toEqual([]),
  );

  it("are recognised whatever T is and however their numbers are written", () => {
    for (const example of EXAMPLES) {
      const { f, from, to } = example;
      const fields = fieldsOfExample(example, "2");
      expect(
        exampleIn({
          ...fields,
          f: ` ${f} `,
          from: String(from).replace(".", ","),
        }),
      ).toBe(example);
      expect(exampleIn({ ...fields, to: String(to + 1) })).toBeNull();
    }
    expect(exampleIn({ ...START, g: "tri(t/T)" })).toBeNull();
  });

  it("have a g in the guide’s that looks different once it is mirrored", () => {
    const { g } = EXAMPLES.find(
      ({ name }) => name.de === "Rechteck ∗ Exp-Abfall",
    )!;
    const value = valueOf(readFormula(g).tree!, 1);
    expect(value(0.5)).not.toBeCloseTo(value(-0.5), 1);
  });
});
