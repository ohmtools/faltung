import { Show, useContext } from "solid-js";
import { Formula, MathText } from "~/components/formula";
import { Field, FieldDescription, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { texOf } from "~/lib/formula";
import { AppContext } from "~/state/app";
import { textOfProblem } from "~/state/language";
import { TYPED_EXACTLY } from "./typed-exactly";

/** The colour of a function's curve, before its name */
export const CurveMark = (props: { of: "f" | "g" }) => (
  <span
    aria-hidden="true"
    class={[
      "h-0.5 w-4 shrink-0 rounded-full",
      props.of === "f" ? "bg-kind-ue-border" : "bg-kind-pr-border",
    ]}
  />
);

/** Under it, on wide screens only for screen readers, its mistake or the formula as it is written by hand */
export function FunctionField(props: {
  name: "f" | "g";
  ref: (input: HTMLInputElement) => void;
  onFocus: () => void;
}) {
  const { functions } = useContext(AppContext);
  const problem = () =>
    functions.problems().find((problem) => problem.in === props.name);
  const formula = () => functions.drawn().formulas[props.name];
  return (
    <Field
      invalid={!!problem()}
      class="relative min-w-0 flex-1 gap-1 wide:max-w-85 wide:gap-0"
    >
      <div class="flex items-center gap-2">
        <CurveMark of={props.name} />
        <FieldLabel class="block shrink-0">
          <MathText text={`<m>${props.name}</m>(<m>t</m>) =`} />
        </FieldLabel>
        <Input
          ref={props.ref}
          value={functions.fields()[props.name]}
          onValueChange={(typed) => functions.setField(props.name, typed)}
          onFocus={() => props.onFocus()}
          class="font-mono"
          {...TYPED_EXACTLY}
        />
      </div>
      <div class="relative min-h-6 overflow-x-auto pl-6 text-xs whitespace-nowrap wide:sr-only">
        {/* No `FieldError`, which would read it out as well: the headline does, also under a drawer. */}
        <Show
          keyed
          when={problem()}
          fallback={
            <FieldDescription class="text-xs">
              = <Formula tex={texOf(formula().tree)} source={formula().text} />
            </FieldDescription>
          }
        >
          {(problem) => (
            <FieldDescription class="text-xs whitespace-normal text-destructive">
              {textOfProblem(problem)}
            </FieldDescription>
          )}
        </Show>
      </div>
    </Field>
  );
}
