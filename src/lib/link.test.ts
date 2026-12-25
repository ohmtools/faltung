import { describe, expect, it } from "vitest";

import { START } from "./fields";
import { fieldsOf, linkOf } from "./link";

describe("a link", () => {
  it("brings back what was typed, whatever is in it", () => {
    const typed = {
      f: "t>0 && t<T ? 50% : δ(t)",
      g: "a+b=c#&f=1",
      T: "0,5",
      from: " −2",
      to: "",
    };
    expect(fieldsOf(linkOf(typed))).toEqual(typed);
  });

  it.each([
    ["#f=t&g=2t", { ...START, f: "t", g: "2t" }],
    ["#f=t+%2B+1&g=2t&T=2", { ...START, f: "t + 1", g: "2t", T: "2" }],
    ["", null],
    ["#", null],
    ["#f=t", null],
    ["#g=t&T=1", null],
  ])("%j holds %j", (hash, fields) => expect(fieldsOf(hash)).toEqual(fields));
});
