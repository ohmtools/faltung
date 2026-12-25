import { flush } from "solid-js";
import { beforeEach, describe, expect, it } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { EXAMPLES } from "~/lib/examples";
import { captureArtifact } from "../../../test/capture";
import { field, open, PHONE, WIDE } from "./open";

const t = page.getByText(/^t = \S+ T$/);

beforeEach(async () => {
  await page.viewport(...WIDE);
});

describe("on wide screens", () => {
  it("each field is described by its mistake, that of a function else by its formula", async () => {
    open();
    await expect.element(field(/^f\(t\)/)).toHaveAccessibleDescription(/rect/);
    await field(/^f\(t\)/).fill("foo(t)");
    await expect
      .element(field(/^f\(t\)/))
      .toHaveAccessibleDescription("Unknown function: foo");
    await field("T").fill("0");
    await expect
      .element(field("T"))
      .toHaveAccessibleDescription("T must be greater than 0.");
    await expect.element(field(/^From/)).not.toHaveAccessibleDescription();
  });

  it("the fields of numbers are small, the functions have the rest", () => {
    open();
    const widthOf = (name: RegExp | string) =>
      field(name).element().getBoundingClientRect().width;
    expect(["T", /^From/, /^To/].map(widthOf)).toEqual([64, 64, 64]);
    expect(widthOf(/^f\(t\)/)).toBeGreaterThan(200);
  });

  it("the title follows from one example to the next and to functions without a name", async () => {
    const { change } = open();
    for (const example of EXAMPLES.slice(0, 3)) {
      change(({ show }) => show(example));
      await expect
        .element(page.getByRole("heading", { name: example.name.en }))
        .toBeVisible();
    }
    await field(/^f\(t\)/).fill("2 rect(t/T)");
    const name = "f(t) = 2 rect(t/T), g(t) = u(t)*exp(-2t/T)";
    await expect.element(page.getByRole("heading", { name })).toBeVisible();
  });
});

it.each([
  { name: "wide", size: WIDE },
  { name: "phone", size: PHONE },
])("a mistake is read out once ($name)", async ({ size }) => {
  await page.viewport(size[0], size[1]);
  open();
  if (size === PHONE) await page.getByRole("button", { name: "Edit" }).click();
  await field(/^g\(t\)/).fill("foo(t)");
  await expect
    .element(field(/^g\(t\)/))
    .toHaveAccessibleDescription("Unknown function: foo");
  await new Promise((resolve) => setTimeout(resolve, 300));
  const said = [
    ...document.querySelectorAll("[aria-live=polite], [aria-live=assertive]"),
  ].filter(
    (region) =>
      !region.closest("[inert], [aria-hidden=true]") &&
      /foo/.test(region.textContent),
  );
  expect(said).toHaveLength(1);
});

it("the values can be copied as they stand there", () => {
  open();
  expect((t.element() as HTMLElement).innerText).toBe("t = 0.000 T");
});

it("the function reference hangs at its button, which has a tooltip, too", async () => {
  open();
  const button = page.getByRole("button", { name: "Function reference" });
  await button.click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  const boxOf = (one: Locator) => one.element().getBoundingClientRect();
  await expect
    .poll(() => boxOf(page.getByRole("dialog")).top - boxOf(button).bottom)
    .toBe(4);
  expect(boxOf(page.getByRole("dialog")).right).toBeCloseTo(
    boxOf(button).right,
    0,
  );
});

const [start] = EXAMPLES;
it.each([
  { from: start, to: { ...start, f: "tri(t/T)" } },
  { from: start, to: { ...start, f: "1", g: "1" } },
  { from: { ...start, f: "foo", from: 3 }, to: start },
])(
  "what goes while the next page loads is no mistake: $from.f to $to.f",
  async ({ from, to }) => {
    const { change } = open();
    change(({ functions }) => functions.setExample(from));
    await expect.element(field(/^f\(t\)/)).toHaveValue(from.f);
    change(({ setPage }) => setPage("guide"));
    change(({ functions }) => functions.setExample(to));
    await expect.element(page.getByText("The guide")).toBeVisible();
  },
);

describe("keys", () => {
  const press = (key: string, repeat = false) =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        repeat,
        bubbles: true,
        cancelable: true,
      }),
    );

  it("a held Space changes between playing and pausing once, a held arrow goes on", async () => {
    const { app } = open();
    for (const repeat of [false, true, true]) {
      press(" ", repeat);
      flush();
    }
    expect(app.player.isPlaying()).toBe(true);
    for (const repeat of [false, true]) {
      press("ArrowRight", repeat);
      flush();
    }
    await expect.element(t).toHaveTextContent("t = 0.080 T");
  });

  it("on the timeline Space plays, and the arrows are its own", async () => {
    const { app, change } = open();
    page.getByRole("slider").element().focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(t).toHaveTextContent("t = 0.040 T");
    await userEvent.keyboard(" ");
    expect(app.player.isPlaying()).toBe(true);
    change(({ player }) => player.pause());
  });

  it("in a popup they are the popup’s", async () => {
    const { app } = open();
    await page.getByRole("button", { name: "Function reference" }).click();
    await expect.element(page.getByRole("dialog")).toBeVisible();
    press(" ");
    flush();
    expect(app.player.isPlaying()).toBe(false);
  });
});

it.each([
  { name: "wide", size: WIDE },
  { name: "phone", size: PHONE },
])(
  "while t runs only the values and the slider change beside the plot ($name)",
  async ({ size }) => {
    await page.viewport(size[0], size[1]);
    const { change } = open();
    await expect.poll(() => document.querySelector("math")).not.toBeNull();
    const changed = new Set<string>();
    const observer = new MutationObserver((records) => {
      for (const { target, attributeName } of records) {
        const element =
          target instanceof Element ? target : target.parentElement!;
        changed.add(
          attributeName ??
            element.closest("p")?.textContent.replace(/=.*/, "=") ??
            "?",
        );
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    const { artifact } = await captureArtifact(
      () => {
        for (let i = 1; i <= 10; i++)
          change(({ player }) => player.setT(i / 100));
      },
      { scenario: "t-runs" },
    );
    observer.disconnect();
    expect([...changed].sort()).toEqual([
      "(f∗g)(t) =",
      "aria-valuetext",
      "t =",
    ]);
    expect(artifact).toHaveNoDiagnostics();
    // t, the drawing of the plot, that of the timeline, its slider and the two values
    expect(artifact).toStayWithinRerunBudget(6 * 10);
  },
);
