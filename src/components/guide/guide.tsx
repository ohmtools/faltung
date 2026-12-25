import {
  createEffect,
  createMemo,
  onSettled,
  Show,
  useContext,
} from "solid-js";
import { ExamplesMenu } from "~/components/examples-menu";
import { ViewControls } from "~/components/ohmtools/views";
import { Button } from "~/components/ui/button";
import type { Example } from "~/lib/examples";
import { slideIn } from "~/lib/ohmtools/motion";
import { createStep } from "~/lib/ohmtools/steps";
import { inLanguage, text } from "~/state/language";
import { GuideContext } from "./guide-state";
import { Pictures } from "./pictures";
import { LAST_STEP } from "./scene";
import { CurrentStep, StepList } from "./steps";

/** f∗g in four steps. Text and pictures stand side by side on wide and on short screens, else below each other. */
export default function Guide(props: {
  onShowInAnimator: (example: Example) => void;
}) {
  const guide = useContext(GuideContext);
  const screen = createStep();
  const isWide = createMemo(() => screen() === "wide");
  const isPhone = createMemo(() => screen() === "narrow");
  let explanation!: HTMLElement;
  const setExplanation = (element: HTMLElement) => (explanation = element);

  onSettled(() => {
    guide.open();
  });
  createEffect(guide.step, (step, before) => {
    if (before === undefined) return;
    explanation.scrollIntoView({ block: "nearest" });
    slideIn(explanation, step > before ? 1 : -1);
  });

  const showInAnimator = () => props.onShowInAnimator(guide.example());
  const goOn = () =>
    guide.step() === LAST_STEP
      ? showInAnimator()
      : guide.goTo(guide.step() + 1);
  const BackAndNext = () => (
    <>
      <Button
        variant="outline"
        class="min-w-30 narrow:h-10 narrow:flex-1 short:flex-1 wide:flex-1"
        aria-disabled={guide.step() === 0 ? "true" : undefined}
        onClick={() => guide.goTo(guide.step() - 1)}
      >
        {text("previous")}
      </Button>
      <Button
        class="min-w-30 narrow:h-10 narrow:flex-1 short:flex-1 wide:flex-1"
        onClick={() => goOn()}
      >
        {text(guide.step() === LAST_STEP ? "toAnimator" : "next")}
      </Button>
    </>
  );

  return (
    <div
      class={[
        "grid flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(min-content,1fr)_auto]",
        "gap-4 py-4 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]",
        "compact:gap-6 compact:pt-6 compact:pr-[max(1.5rem,env(safe-area-inset-right))] compact:pb-[max(1.5rem,env(safe-area-inset-bottom))] compact:pl-[max(1.5rem,env(safe-area-inset-left))]",
        "short:min-h-0 short:grid-cols-[min(22.5rem,40%)_minmax(0,1fr)] short:grid-rows-[minmax(0,1fr)_auto] short:gap-y-3 short:pt-4 short:pb-[max(1rem,env(safe-area-inset-bottom))]",
        "wide:min-h-0 wide:grid-cols-[min(22.5rem,40%)_minmax(0,1fr)] wide:grid-rows-[minmax(0,1fr)_auto]",
      ]}
    >
      <div
        class={[
          // The room at the sides is for what is lit around a button.
          "relative -mx-4 px-4",
          "short:min-h-0 short:overflow-x-hidden short:overflow-y-auto wide:min-h-0 wide:overflow-x-hidden wide:overflow-y-auto",
        ]}
      >
        <Show when={isPhone()}>
          <ExamplesMenu
            class="mb-4 h-10 w-full justify-between"
            label={text("example", { name: inLanguage(guide.example().name) })}
            picked={guide.example()}
            onPick={guide.show}
          />
        </Show>
        <Show when={isWide()} fallback={<CurrentStep ref={setExplanation} />}>
          <StepList explanation={setExplanation} />
        </Show>
      </div>
      <Show
        when={isPhone()}
        fallback={
          <div class="row-start-3 flex flex-wrap justify-between gap-2 short:row-start-2 wide:row-start-2">
            <BackAndNext />
            <Show when={isWide()}>
              <Button variant="ghost" class="w-full" onClick={showInAnimator}>
                {text("openInAnimator")}
              </Button>
            </Show>
          </div>
        }
      >
        <ViewControls>
          <div class="order-first flex gap-2">
            <BackAndNext />
          </div>
        </ViewControls>
      </Show>
      <div class="flex min-w-0 flex-col gap-3 short:col-start-2 short:row-span-2 short:row-start-1 wide:col-start-2 wide:row-span-2 wide:row-start-1 wide:gap-4">
        <Pictures isWide={isWide()} />
      </div>
    </div>
  );
}
