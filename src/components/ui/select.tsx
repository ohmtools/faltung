// ohmtools/design: solid/src/components/ui/select.tsx (copied by `ohmtools-design add`, do not edit)
import type { ComponentProps, JSX } from "@solidjs/web";
import { Check, ChevronDown } from "@lucide/solid";
import * as SelectPrimitive from "@ui-sdk/solid/select";
import { omit } from "solid-js";

import { cn } from "~/lib/utils";
import { entryClass } from "~/components/ui/dropdown-menu";

/** Where the list is and how it moves says `popup.css`. */
const Select = SelectPrimitive.Select;
const SelectContent = SelectPrimitive.SelectContent;
const SelectList = SelectPrimitive.SelectList;

type SelectTriggerProps = Omit<ComponentProps<typeof SelectPrimitive.SelectTrigger>, "class"> & {
  class?: string | undefined;
};
/** The field: one line as wide as its surroundings, however long the value */
const SelectTrigger = (props: SelectTriggerProps) => {
  const rest = omit(props, "children");
  return (
    <SelectPrimitive.SelectTrigger
      {...rest}
      class={cn(
        "flex h-9 min-h-9 w-full min-w-0 items-center justify-between gap-1.5 rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50",
        props.class,
      )}
    >
      {props.children}
      <ChevronDown class="pointer-events-none size-4 shrink-0 text-muted-foreground" />
    </SelectPrimitive.SelectTrigger>
  );
};

type SelectItemProps = Omit<
  ComponentProps<typeof SelectPrimitive.SelectItem>,
  "class" | "children"
> & {
  class?: string;
  children?: JSX.Element;
};
const SelectItem = (props: SelectItemProps) => {
  const rest = omit(props, "children");
  return (
    <SelectPrimitive.SelectItem
      {...rest}
      class={cn(entryClass, "pr-8 focus:bg-foreground/10 narrow:pr-2 narrow:pl-8", props.class)}
    >
      <span class="min-w-0 flex-1">{props.children}</span>
      <SelectPrimitive.SelectItemIndicator class="absolute right-2 narrow:right-auto narrow:left-2">
        <Check />
      </SelectPrimitive.SelectItemIndicator>
    </SelectPrimitive.SelectItem>
  );
};

const SelectValue = SelectPrimitive.SelectValue;

export { Select, SelectContent, SelectItem, SelectList, SelectTrigger, SelectValue };
