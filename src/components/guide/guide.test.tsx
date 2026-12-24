import { render } from "@solidjs/testing-library";
import { createSignal, flush, Show } from "solid-js";
import { beforeEach, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AppShell } from "~/components/ohmtools/app-shell";
import { type Example, EXAMPLES } from "~/lib/examples";
import { captureArtifact } from "../../../test/capture";
import Guide from "./guide";
import { createGuide, GuideContext, type GuideState } from "./guide-state";
import { DURATIONS } from "./scene";

const PHONE = [390, 844] as const;
const DESKTOP = [1440, 900] as const;

beforeEach(() => page.viewport(...DESKTOP));

function open() {
  const [isOpen, setOpen] = createSignal(true);
  const onShowInAnimator = vi.fn<(example: Example) => void>();
  let guide!: GuideState;
  render(() => (
    <GuideContext value={(guide = createGuide())}>
      <AppShell locale="en" title="Test" brand="Test">
        <Show when={isOpen()}>
          <Guide onShowInAnimator={onShowInAnimator} />
        </Show>
      </AppShell>
    </GuideContext>
  ));
  return { guide, setOpen, onShowInAnimator };
}

const button = (name: string) => page.getByRole("button", { name, exact: true });
const stepNow = (n: number) => expect.element(page.getByText(`Step ${n} of 4`)).toBeVisible();

it("keeps the focus on Next and Back from the first step to the last and back", async () => {
  const { onShowInAnimator } = open();
  (button("Next").element() as HTMLElement).focus();
  for (const n of [2, 3, 4]) {
    await userEvent.keyboard("{Enter}");
    await stepNow(n);
  }
  await expect.element(button("To the animator")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(onShowInAnimator).toHaveBeenCalledExactlyOnceWith(EXAMPLES[2]);

  (button("Back").element() as HTMLElement).focus();
  for (const n of [3, 2, 1, 1]) {
    await userEvent.keyboard("{Enter}");
    await stepNow(n);
  }
  await expect.element(button("Back")).toHaveFocus();
});

it("draws the previews anew for another t only, not while a step builds up", async () => {
  const { guide } = open();
  await vi.waitFor(() => expect(guide.scene().turn).toBe(-1), { timeout: 2 * DURATIONS[0] });
  const drawn = new Set<Element>();
  const stroke = CanvasRenderingContext2D.prototype.stroke;
  vi.spyOn(CanvasRenderingContext2D.prototype, "stroke").mockImplementation(function (
    this: CanvasRenderingContext2D,
    ...path: [] | [Path2D]
  ) {
    drawn.add(this.canvas);
    return stroke.apply(this, path as [Path2D]);
  });
  const previews = [...document.querySelectorAll("button canvas")];
  expect(previews).toHaveLength(4);

  await button("Step 3, Multiply").click();
  await vi.waitFor(() => expect(guide.scene().area).toBe(1), { timeout: 2 * DURATIONS[2] });
  expect(drawn).toContain(page.getByRole("img", { name: "Plot for the step Multiply" }).element());
  expect(previews.filter((preview) => drawn.has(preview))).toEqual([]);

  guide.setT(1);
  flush();
  expect(previews.filter((preview) => drawn.has(preview))).toEqual(previews);
});

it("is as it was left, on a phone, too, and builds up its step again", async () => {
  const { guide, setOpen } = open();
  guide.goTo(2);
  guide.setT(1.2);
  setOpen(false);
  flush();
  await page.viewport(...PHONE);
  setOpen(true);
  flush();
  expect(guide.scene().area).toBeLessThan(1);
  await stepNow(3);
  await expect.element(page.getByText("t = 1.200 T")).toBeVisible();
  await expect.element(page.getByRole("heading", { name: "Multiply" })).toBeVisible();
});

it("changes only what shows t while t moves", async () => {
  const { guide } = open();
  guide.goTo(3);
  guide.setT(0);
  flush();
  const { artifact } = await captureArtifact(() => guide.setT(0.7), { scenario: "move-t" });
  expect(artifact).toHaveNoDiagnostics();
  // Six pictures, two numbers and the slider
  expect(artifact).toStayWithinRerunBudget(25);
});
