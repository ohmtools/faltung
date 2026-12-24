import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { beforeEach, describe, expect, it } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";

import { AppShell } from "~/components/ohmtools/app-shell";
import { Views } from "~/components/ohmtools/views";
import { EXAMPLES } from "~/lib/examples";
import { AppContext, type AppState, createApp } from "~/state/app";
import { chooseLanguage } from "~/state/language";
import { captureArtifact } from "../../../test/capture";
import Animator from "./animator";

const PHONE = [390, 844] as const;
const WIDE = [1440, 900] as const;

/** The page in its shell, paused in the middle */
function open() {
  history.replaceState(null, "", location.pathname + location.search);
  let app!: AppState;
  render(() => {
    app = createApp();
    return (
      <AppContext value={app}>
        <AppShell locale="en" title="Convolution" brand="Convolution">
          <Views
            label="Pages"
            value="animator"
            views={[{ value: "animator", label: "Animator" }]}
            onValueChange={() => {}}
          />
          <Animator />
        </AppShell>
      </AppContext>
    );
  });
  const change = (how: (app: AppState) => void) => {
    how(app);
    flush();
  };
  change(({ player }) => player.setT(0));
  return { app, change };
}

const t = page.getByText(/^t = \S+ T$/);
const field = (name: RegExp | string) => page.getByRole("textbox", { name });

beforeEach(async () => {
  await page.viewport(...WIDE);
  chooseLanguage("en");
});

describe("on wide screens", () => {
  it("each field is described by its mistake, that of a function else by its formula", async () => {
    open();
    await expect.element(field(/^f\(t\)/)).toHaveAccessibleDescription(/rect/);
    await field(/^f\(t\)/).fill("foo(t)");
    await expect.element(field(/^f\(t\)/)).toHaveAccessibleDescription("Unknown function: foo");
    await field("T").fill("0");
    await expect.element(field("T")).toHaveAccessibleDescription("T must be greater than 0.");
    await expect.element(field(/^From/)).not.toHaveAccessibleDescription();
  });

  it("the title follows from one example to the next", async () => {
    const { change } = open();
    for (const example of EXAMPLES.slice(0, 3)) {
      change(({ show }) => show(example));
      await expect.element(page.getByRole("heading", { name: example.name.en })).toBeVisible();
    }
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
  await expect.element(field(/^g\(t\)/)).toHaveAccessibleDescription("Unknown function: foo");
  await new Promise((resolve) => setTimeout(resolve, 300));
  const said = [...document.querySelectorAll("[aria-live=polite], [aria-live=assertive]")].filter(
    (region) => !region.closest("[inert], [aria-hidden=true]") && /foo/.test(region.textContent),
  );
  expect(said).toHaveLength(1);
});

it("the function reference hangs at its button, which has a tooltip, too", async () => {
  open();
  const button = page.getByRole("button", { name: "Function reference" });
  await button.click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  const boxOf = (one: Locator) => one.element().getBoundingClientRect();
  await expect.poll(() => boxOf(page.getByRole("dialog")).top - boxOf(button).bottom).toBe(4);
  expect(boxOf(page.getByRole("dialog")).right).toBeCloseTo(boxOf(button).right, 0);
});

describe("keys", () => {
  const press = (key: string, repeat = false) =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true }),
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
        const element = target instanceof Element ? target : target.parentElement!;
        changed.add(attributeName ?? element.closest("p")?.textContent.replace(/=.*/, "=") ?? "?");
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
        for (let i = 1; i <= 10; i++) change(({ player }) => player.setT(i / 100));
      },
      { scenario: "t-runs" },
    );
    observer.disconnect();
    expect([...changed].sort()).toEqual(["(f∗g)(t) =", "aria-valuetext", "t ="]);
    expect(artifact).toHaveNoDiagnostics();
    // t, the drawing of the plot, that of the timeline, its slider and the two values
    expect(artifact).toStayWithinRerunBudget(6 * 10);
  },
);
