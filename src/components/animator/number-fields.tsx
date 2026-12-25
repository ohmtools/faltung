import type { JSX } from "@solidjs/web";
import { createUniqueId, For, Show, useContext } from "solid-js";
import { MathText } from "~/components/formula";
import { Field, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { AppContext } from "~/state/app";
import { text, textOfProblem } from "~/state/language";
import { TYPED_EXACTLY } from "./typed-exactly";

/** T and the range: in a row on wide screens, else in three columns with their mistakes below them */
export function NumberFields(props: { isRow: boolean }) {
  const { functions } = useContext(AppContext);
  const id = createUniqueId();
  const mistake = (part: "T" | "range") =>
    functions.problems().find((one) => one.in === part);

  function NumberField(field: {
    name: "T" | "from" | "to";
    label?: JSX.Element;
    "aria-label"?: string;
  }) {
    const part = () => (field.name === "T" ? "T" : "range");
    return (
      <Field
        invalid={!!mistake(part())}
        class="gap-2 wide:w-auto wide:flex-row wide:items-center wide:[&>input]:w-16 wide:[&>label]:w-auto"
      >
        <Show when={field.label}>
          <FieldLabel>{field.label}</FieldLabel>
        </Show>
        <Input
          aria-label={field["aria-label"]}
          value={functions.fields()[field.name]}
          onValueChange={(typed) => functions.setField(field.name, typed)}
          aria-describedby={mistake(part()) && `${id}-${part()}`}
          inputmode={field.name === "T" ? "decimal" : "text"}
          class="font-mono"
          {...TYPED_EXACTLY}
        />
      </Field>
    );
  }

  return (
    <div class="relative grid grid-cols-3 gap-x-3 gap-y-1 wide:flex wide:items-center wide:gap-2">
      <NumberField name="T" label={<MathText text="<m>T</m>" />} />
      <Show
        when={props.isRow}
        fallback={
          <>
            <NumberField name="from" label={text("from")} />
            <NumberField name="to" label={text("to")} />
          </>
        }
      >
        <span class="ml-2">{text("range")}</span>
        <NumberField name="from" aria-label={text("fromLabel")} />
        <span>{text("rangeTo")}</span>
        <NumberField name="to" aria-label={text("toLabel")} />
        <span>
          <MathText text="× <m>T</m>" />
        </span>
      </Show>
      <div class="col-span-3 min-h-6 text-xs text-destructive wide:sr-only">
        <For each={["T", "range"] as const}>
          {(part) => (
            <Show keyed when={mistake(part)}>
              {(mistake) => (
                <p id={`${id}-${part}`}>{textOfProblem(mistake)}</p>
              )}
            </Show>
          )}
        </For>
      </div>
    </div>
  );
}
