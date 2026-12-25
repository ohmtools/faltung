import { createMemo, For, Show, useContext } from "solid-js";
import { MathText } from "~/components/formula";
import { type Functions, Plot, ResultPlot, SameSides } from "~/components/plot";
import { Button } from "~/components/ui/button";
import { Slider } from "~/components/ui/slider";
import { fieldsOfExample } from "~/lib/examples";
import { drawingOf, readFields } from "~/lib/fields";
import { writeNumber } from "~/lib/numbers";
import { GUIDE_STEPS } from "~/lib/texts/guide";
import { inLanguage, language, text } from "~/state/language";
import { GuideContext } from "./guide-state";
import { sceneOf } from "./scene";

/** The plot of a step and what belongs to it: the slider of t, and on wide screens all steps small and the result */
export function Pictures(props: { isWide: boolean }) {
  const guide = useContext(GuideContext);
  const functions = createMemo(() =>
    drawingOf(readFields(fieldsOfExample(guide.example(), "1")).right),
  );
  const title = () => inLanguage(GUIDE_STEPS[guide.step()].title);
  return (
    <>
      <Show when={props.isWide}>
        <Previews functions={functions()} />
      </Show>
      <SameSides>
        <Plot
          class="min-h-44 flex-1"
          functions={functions()}
          t={guide.scene().t}
          layers={guide.scene()}
          language={language()}
          label={text("guidePlotLabel", { step: title() })}
        />
        <Show when={props.isWide}>
          <div>
            <p class="text-xs text-muted-foreground">
              <MathText text={text("resultSoFar")} />
            </p>
            <ResultPlot
              class="mt-1 h-36 short:h-24"
              functions={functions()}
              t={guide.scene().t}
              language={language()}
              label={text("resultPlotLabel")}
            />
          </div>
        </Show>
      </SameSides>
      <TimeOfGuide functions={functions()} />
    </>
  );
}

/** Every step finished: they change with the chosen t only, not while a step builds up */
function Previews(props: { functions: Functions }) {
  const guide = useContext(GuideContext);
  return (
    <div class="grid grid-cols-4 gap-2 short:hidden">
      <For each={GUIDE_STEPS}>
        {(step, i) => (
          <Button
            variant="outline"
            class="h-auto min-w-0 flex-col items-stretch gap-1 p-2 text-xs aria-[current=step]:border-foreground"
            aria-label={text("stepAria", {
              n: i() + 1,
              name: inLanguage(step.title),
            })}
            aria-current={guide.step() === i() ? "step" : undefined}
            onClick={() => guide.goTo(i())}
          >
            <Plot
              class="h-20"
              functions={props.functions}
              t={guide.t()}
              layers={sceneOf(i(), 1, guide.t(), props.functions.from)}
              language={language()}
            />
            {inLanguage(step.title)}
          </Button>
        )}
      </For>
    </div>
  );
}

function TimeOfGuide(props: { functions: Functions }) {
  const guide = useContext(GuideContext);
  const shown = (value: number) => writeNumber(value, language(), 3);
  const area = createMemo(() => {
    const { result } = props.functions.convolution;
    const value = result?.at(guide.scene().t) ?? 0;
    return `${shown(value)}${result?.isInT ? " T" : ""}`;
  });
  return (
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div class="flex items-baseline gap-x-4 tabular-nums">
        <p>
          <MathText text="<m>t</m> = " />
          {shown(guide.scene().t)} T
        </p>
        <p>
          {text("area")} = {area()}
        </p>
        <span class="hidden wide:inline">
          <MathText text={text("moveT")} />
        </span>
      </div>
      <Slider
        class="min-w-48 flex-1 basis-full compact:basis-0"
        aria-label={text("time")}
        min={props.functions.from}
        max={props.functions.to}
        step={0.01}
        largeStep={0.1}
        value={guide.scene().t}
        onValueChange={guide.setT}
        format={(t) => `t = ${shown(t)} T`}
      />
    </div>
  );
}
