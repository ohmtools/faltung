// ohmtools/design: solid/src/components/ui/separator.tsx (copied by `ohmtools-design add`, do not edit)
import { type ComponentProps } from "@solidjs/web";
import * as SeparatorPrimitive from "@ui-sdk/solid/separator";

import { cn } from "~/lib/utils";
type SeparatorProps = Omit<
  ComponentProps<typeof SeparatorPrimitive.Separator>,
  "class"
> & {
  class?: string;
};
const Separator = (props: SeparatorProps) => (
  <SeparatorPrimitive.Separator
    {...props}
    class={cn(
      "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
      props.class,
    )}
  />
);
export { Separator, type SeparatorProps };
