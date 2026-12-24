import type { JSX } from "@solidjs/web";
import { createUniqueId, For, Show, useContext } from "solid-js";
import { MathText } from "~/components/formula";
import { Field, FieldLabel } from "~/components/ui/field";
import { Input } from "~/components/ui/input";
import { textOfProblem } from "~/lib/texts";
import { AppContext } from "~/state/app";
import { inLanguage, text } from "~/state/language";
import { TYPED_EXACTLY } from "./typed-exactly";

/** T and the range: in a row on wide screens, else in three columns with their mistakes below them */
export function NumberFields(props: { isRow: boolean }) {
  const { functions } = useContext(AppContext);
  const id = createUniqueId();
  const mistake = (part: "T" | "range") => functions.problems().find((one) => one.in === part);

  function NumberField(field: { name: "T" | "from" | "to"; label: JSX.Element }) {
    const part = () => (field.name === "T" ? "T" : "range");
    return (
      <Field
        invalid={!!mistake(part())}
        class="gap-2 wide:w-auto wide:flex-row wide:items-center wide:[&>:where(*)]:w-auto"
      >
        <FieldLabel class={field.name === "T" ? "" : "wide:sr-only"}>{field.label}</FieldLabel>
        <Input
          value={functions.fields()[field.name]}
          onValueChange={(typed) => functions.setField(field.name, typed)}
          aria-describedby={mistake(part()) && `${id}-${part()}`}
          inputmode={field.name === "T" ? "decimal" : "text"}
          class="font-mono wide:w-16"
          {...TYPED_EXACTLY}
        />
      </Field>
    );
  }

  return (
    <div class="grid grid-cols-3 gap-x-3 gap-y-1 wide:flex wide:items-center wide:gap-2">
      <NumberField name="T" label={<MathText text="{T}" />} />
      <Show when={props.isRow}>
        <span class="ml-2">{text("range")}</span>
      </Show>
      <NumberField name="from" label={text(props.isRow ? "fromLabel" : "from")} />
      <Show when={props.isRow}>
        <span>{text("rangeTo")}</span>
      </Show>
      <NumberField name="to" label={text(props.isRow ? "toLabel" : "to")} />
      <Show when={props.isRow}>
        <span>
          <MathText text="× {T}" />
        </span>
      </Show>
      <div class="col-span-3 min-h-6 text-xs text-destructive wide:sr-only">
        <For each={["T", "range"] as const}>
          {(part) => (
            <Show when={mistake(part)}>
              {(mistake) => <p id={`${id}-${part}`}>{inLanguage(textOfProblem(mistake()))}</p>}
            </Show>
          )}
        </For>
      </div>
    </div>
  );
}
