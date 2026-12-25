import { render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Formula, MathText } from "./formula";

const math = page.getByRole("math");

test("a formula is set as it is written by hand and follows its source", async () => {
  const [tex, setTex] = createSignal("\\frac{t}{T}");
  render(() => <Formula tex={tex()} source="t/T" />);
  await expect.element(math).toMatchTextContent(/^tT/);
  await expect.element(page.getByText("t/T")).not.toBeInTheDocument();
  setTex("\\delta(t)");
  flush();
  await expect.element(math).toMatchTextContent(/^δ\(t\)/);
});

test("the letters of formulas in a text look as in a formula", async () => {
  const [text, setText] = createSignal(
    "(<m>f</m>∗<m>g</m>)(<m>t</m>) for <m>t</m>",
  );
  render(() => <p>{<MathText text={text()} />}</p>);
  const paragraph = page.getByRole("paragraph");
  const letters = () =>
    [...paragraph.element().querySelectorAll("i")].map((i) => i.textContent);
  await expect.element(paragraph).toHaveTextContent("(f∗g)(t) for t");
  expect(letters()).toEqual(["f", "g", "t", "t"]);
  setText("How <m>f</m>∗<m>g</m> grows");
  await expect.element(paragraph).toHaveTextContent("How f∗g grows");
  expect(letters()).toEqual(["f", "g"]);
});
