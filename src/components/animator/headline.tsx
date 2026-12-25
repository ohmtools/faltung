import { createMediaQuery } from "@solid-primitives/media";
import { createMemo, Show, useContext } from "solid-js";
import { Formula } from "~/components/formula";
import type { InputProblem } from "~/lib/fields";
import { texOf } from "~/lib/formula";
import { createStep, QUERIES } from "~/lib/ohmtools/steps";
import { AppContext } from "~/state/app";
import { inLanguage, text, textOfProblem } from "~/state/language";

const said = (problem: InputProblem) =>
  (problem.in === "f" || problem.in === "g" ? `${problem.in}: ` : "") +
  textOfProblem(problem);

/** What is drawn, where there is room for it, or in its place the one mistake */
export function Headline() {
  const { functions } = useContext(AppContext);
  const step = createStep();
  const isShort = createMediaQuery(QUERIES.short);
  const hasRoom = () => step() !== "narrow" && !isShort();
  const mistake = createMemo(() => {
    const [first] = functions.problems();
    if (first) return said(first);
    return functions.drawn().convolution.result
      ? undefined
      : text("noFiniteValue");
  });
  return (
    <div
      class={[
        "flex items-center gap-6 px-4 compact:px-6",
        { "min-h-10 pt-3": hasRoom() },
      ]}
    >
      <div class="min-w-0 flex-1">
        <p
          aria-live="polite"
          class={["text-destructive", { "pt-3": !!mistake() && !hasRoom() }]}
        >
          {mistake()}
        </p>
        <Show when={hasRoom() && !mistake()}>
          <Title />
        </Show>
      </div>
      <Show when={hasRoom() && step() === "wide"}>
        <Formula
          tex="(f*g)(t) = \int_{-\infty}^{\infty} f(\tau)\,g(t-\tau)\,\mathrm d\tau"
          source="(f∗g)(t) = ∫ f(τ)·g(t−τ) dτ"
        />
      </Show>
    </div>
  );
}

function Title() {
  const { functions } = useContext(AppContext);
  const written = createMemo(() => {
    const { f, g } = functions.drawn().formulas;
    return {
      tex: `f(t) = ${texOf(f.tree)},\\quad g(t) = ${texOf(g.tree)}`,
      source: `f(t) = ${f.text}, g(t) = ${g.text}`,
    };
  });
  return (
    <h2
      aria-label={functions.example() ? undefined : written().source}
      class="relative overflow-x-auto text-base font-semibold whitespace-nowrap"
    >
      <Show
        keyed
        when={functions.example()}
        fallback={<Formula {...written()} />}
      >
        {(example) => <>{inLanguage(example.name)}</>}
      </Show>
    </h2>
  );
}
