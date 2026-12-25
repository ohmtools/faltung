import { For, Repeat, Show, useContext } from "solid-js";
import { Formula, MathText } from "~/components/formula";
import { Button } from "~/components/ui/button";
import { GUIDE_STEPS } from "~/lib/texts/guide";
import { inLanguage, text } from "~/state/language";
import { GuideContext } from "./guide-state";

type Ref = (element: HTMLElement) => void;

function Progress() {
  const guide = useContext(GuideContext);
  return (
    <p class="text-xs text-muted-foreground">
      {text("stepOf", { n: guide.step() + 1, count: GUIDE_STEPS.length })}
    </p>
  );
}

const Explanation = (props: { step: number }) => (
  <>
    <p>{inLanguage(GUIDE_STEPS[props.step].text)}</p>
    <p class="text-xs text-muted-foreground">
      {inLanguage(GUIDE_STEPS[props.step].hint)}
    </p>
  </>
);

/** Wide screens: all steps in a list, the current one with its text */
export function StepList(props: { explanation: Ref }) {
  const guide = useContext(GuideContext);
  return (
    <div class="flex flex-col gap-4">
      <div>
        <Progress />
        <h2 class="text-base font-semibold">
          <MathText text={text("guideTitle")} />
        </h2>
      </div>
      <ol class="-mx-2.5 flex flex-col gap-1">
        <For each={GUIDE_STEPS}>
          {(step, i) => {
            const isCurrent = () => guide.step() === i();
            return (
              <li>
                <Button
                  variant="ghost"
                  class="group h-auto w-full justify-start gap-3 py-2 text-left short:py-1"
                  aria-current={isCurrent() ? "step" : undefined}
                  onClick={() => guide.goTo(i())}
                >
                  <span class="flex size-6 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground group-aria-[current=step]:bg-primary group-aria-[current=step]:text-primary-foreground">
                    {i() + 1}
                  </span>
                  <span class="flex min-w-0 flex-col">
                    {inLanguage(step.title)}
                    <span class="min-h-5 font-normal text-muted-foreground">
                      <Formula
                        tex={step.shortFormula}
                        source={step.shortFormula}
                      />
                    </span>
                  </span>
                </Button>
                <Show when={isCurrent()}>
                  <div
                    ref={props.explanation}
                    class="flex flex-col gap-2 pt-1 pr-2.5 pb-3 pl-11.5"
                  >
                    <Explanation step={i()} />
                  </div>
                </Show>
              </li>
            );
          }}
        </For>
      </ol>
    </div>
  );
}

/** Narrower ones: the current step alone */
export function CurrentStep(props: { ref: Ref }) {
  const guide = useContext(GuideContext);
  const step = () => GUIDE_STEPS[guide.step()];
  return (
    <div class="flex flex-col gap-2">
      <div aria-hidden="true" class="flex gap-1">
        <Repeat count={GUIDE_STEPS.length}>
          {(i) => (
            <div
              class={[
                "h-1 flex-1 rounded-full",
                i <= guide.step() ? "bg-primary" : "bg-muted",
              ]}
            />
          )}
        </Repeat>
      </div>
      <Progress />
      <div ref={props.ref} class="flex flex-col gap-2">
        <h2 class="text-base font-semibold">{inLanguage(step().title)}</h2>
        <div class="min-h-6">
          <Formula tex={step().formula} source={step().formula} />
        </div>
        <Explanation step={guide.step()} />
      </div>
    </div>
  );
}
