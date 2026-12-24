// ohmtools/design: solid/src/components/ohmtools/popup-select.tsx (copied by `ohmtools-design add`, do not edit)
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For } from "solid-js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { scrollToPicked } from "./popup-focus";
import { DrawerTitle, LIST, PopupFrame, PopupPlace } from "./popup-frame";
import { createOpenState, createPopup } from "./popup-root";

export type SelectOption = {
  value: string;
  /** A function for more than text: the field and the list each make their own. */
  label: string | (() => JSX.Element);
};

const labelOf = ({ label }: SelectOption) => (typeof label === "string" ? label : label());

/** A field for one of several values. It never reports that nothing is picked. */
export function PopupSelect(props: {
  /** The name of the list and, without `id`, of the field */
  title: string;
  /** For a `<label>` that names the field */
  id?: string;
  value: string | undefined;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  /** Shown while nothing is picked */
  placeholder?: string;
  disabled?: boolean;
  /** For the field */
  class?: string;
}) {
  const [trigger, setTrigger] = createSignal<HTMLElement>();
  const popup = createPopup({ place: "anchored", ...createOpenState({}), anchor: trigger });
  const picked = createMemo(() => props.options.find(({ value }) => value === props.value));
  // Typing on the closed field finds an entry by these.
  const items = createMemo(() =>
    props.options.map(({ value, label }) => ({
      value,
      label: typeof label === "string" ? label : value,
    })),
  );
  let list: HTMLElement | undefined;
  return (
    <Select
      {...popup.root}
      modal={popup.narrow() || "pointer"}
      items={items()}
      value={props.value ?? null}
      onValueChange={(value) => value !== null && props.onValueChange(value)}
      disabled={props.disabled}
    >
      <SelectTrigger
        ref={setTrigger}
        id={props.id}
        aria-label={props.id === undefined ? props.title : undefined}
        class={props.class}
      >
        <SelectValue class="min-w-0 truncate">
          {picked() ? labelOf(picked()!) : props.placeholder}
        </SelectValue>
      </SelectTrigger>
      <PopupPlace popup={popup}>
        <SelectContent
          {...popup.content}
          align="start"
          sideOffset={4}
          initialFocus={() => list && scrollToPicked(list)}
          class="compact:min-w-[max(9rem,var(--anchor-width))]"
        >
          <PopupFrame popup={popup} list class={LIST}>
            <DrawerTitle>{props.title}</DrawerTitle>
            <SelectList
              ref={(element) => (list = element)}
              aria-label={props.title}
              class="flex flex-col narrow:-mx-2"
            >
              <For each={props.options} keyed={(option) => option.value}>
                {(option) => <SelectItem value={option().value}>{labelOf(option())}</SelectItem>}
              </For>
            </SelectList>
          </PopupFrame>
        </SelectContent>
      </PopupPlace>
    </Select>
  );
}
