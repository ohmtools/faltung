import { ArrowLeftRight, CircleQuestionMark } from "@lucide/solid";
import { flush, For, Show, useContext } from "solid-js";
import { MathText } from "~/components/formula";
import { Expand } from "~/components/ohmtools/expand";
import { IconButton } from "~/components/ohmtools/icon-button";
import { PageEditor } from "~/components/ohmtools/page-editor";
import { PopupPopover } from "~/components/ohmtools/popup-popover";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { EXAMPLES } from "~/lib/examples";
import { insert } from "~/lib/insert";
import { createStep } from "~/lib/ohmtools/steps";
import { AppContext } from "~/state/app";
import { inLanguage, text } from "~/state/language";
import { CurveMark } from "./curve-mark";
import { FunctionField } from "./function-field";
import { NumberFields } from "./number-fields";
import { Reference } from "./reference";

const BLOCKS = ["rect()", "tri()", "u()", "delta()", "exp()", "sin()", "T"];

/** A row that a finger moves sideways, up to the edges of the drawer; the padding is for the ring of the focus */
const SIDEWAYS =
  "relative -mx-4 -my-1 flex shrink-0 gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] compact:-mx-6 compact:px-6";

/** f, g, T and the range: one row of the page on wide screens, else a summary with a drawer or sheet */
export function Functions() {
  const { functions } = useContext(AppContext);
  const step = createStep();
  const isRow = () => step() === "wide";

  const inputs: Partial<Record<"f" | "g", HTMLInputElement>> = {};
  let usedLast: "f" | "g" = "f";
  const insertBlock = (block: string) => {
    const input = inputs[usedLast]!;
    const { value, caret } = insert(input.value, block, {
      from: input.selectionStart!,
      to: input.selectionEnd!,
    });
    functions.setField(usedLast, value);
    // The caret has to be there before the next key.
    flush();
    input.focus();
    input.setSelectionRange(caret, caret);
  };
  const FieldOf = (props: { name: "f" | "g" }) => (
    <FunctionField
      name={props.name}
      ref={(input) => (inputs[props.name] = input)}
      onFocus={() => (usedLast = props.name)}
    />
  );

  return (
    <PageEditor title={text("functionsTitle")} summary={<Summary />}>
      <div class="flex flex-col gap-4 wide:flex-row wide:items-center wide:gap-3">
        <FieldOf name="f" />
        <Show when={!isRow()}>
          <Blocks onInsert={insertBlock} />
        </Show>
        <div class="flex gap-2 wide:contents">
          <IconButton
            name={text("swap")}
            variant="outline"
            class="order-last narrow:size-10 wide:order-none"
            onClick={() => functions.swap()}
          >
            <ArrowLeftRight />
          </IconButton>
          <FieldOf name="g" />
        </div>
        <Show when={isRow()}>
          <Separator orientation="vertical" />
        </Show>
        <NumberFields isRow={isRow()} />
        <Show
          when={isRow()}
          fallback={
            <>
              <Examples />
              <Expand title={text("referenceTitle")}>
                <Reference />
              </Expand>
            </>
          }
        >
          <PopupPopover
            title={text("referenceTitle")}
            align="end"
            class="compact:w-112"
            trigger={(trigger) => (
              <IconButton
                {...trigger}
                name={text("referenceTitle")}
                variant="ghost"
                class="ml-auto"
              >
                <CircleQuestionMark />
              </IconButton>
            )}
          >
            <Reference />
          </PopupPopover>
        </Show>
      </div>
    </PageEditor>
  );
}

function Summary() {
  const { functions } = useContext(AppContext);
  return (
    <div class="flex flex-col gap-1 font-mono text-xs">
      <For each={["f", "g"] as const}>
        {(name) => (
          <div class="flex items-center gap-2">
            <CurveMark of={name} />
            <p class="relative overflow-x-auto whitespace-nowrap [scrollbar-width:none]">
              <MathText text={`<m>${name}</m> = `} />
              {functions.fields()[name]}
            </p>
          </div>
        )}
      </For>
    </div>
  );
}

const Blocks = (props: { onInsert: (block: string) => void }) => (
  // The field keeps the focus, or a phone's keyboard closes and opens again.
  <div
    role="group"
    aria-label={text("insert")}
    class={SIDEWAYS}
    onMouseDown={(event) => event.preventDefault()}
  >
    <For each={BLOCKS}>
      {(block) => (
        <Button
          variant="outline"
          class="font-mono text-xs narrow:h-10"
          onClick={() => props.onInsert(block)}
        >
          {block}
        </Button>
      )}
    </For>
  </div>
);

function Examples() {
  const { functions, show } = useContext(AppContext);
  return (
    <div role="group" aria-label={text("examples")} class={SIDEWAYS}>
      <For each={EXAMPLES}>
        {(example) => (
          <Button
            variant="outline"
            class="narrow:h-10"
            aria-pressed={functions.example() === example ? "true" : "false"}
            onClick={() => show(example)}
          >
            {inLanguage(example.name)}
          </Button>
        )}
      </For>
    </div>
  );
}
