import { For, Show } from "solid-js";
import { Formula } from "~/components/formula";
import { Button } from "~/components/ui/button";
import { type Example, EXAMPLES } from "~/lib/examples";
import { PROPERTIES } from "~/lib/texts/properties";
import { inLanguage, text } from "~/state/language";

export default function Properties(props: { onShowInAnimator: (example: Example) => void }) {
  return (
    <div class="mx-auto w-full max-w-[1120px] pt-4 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] narrow:pb-4 compact:pt-6 compact:pr-[max(1.5rem,env(safe-area-inset-right))] compact:pb-[max(1.5rem,env(safe-area-inset-bottom))] compact:pl-[max(1.5rem,env(safe-area-inset-left))]">
      <h2 class="text-base font-semibold">{text("propertiesTitle")}</h2>
      <p class="mt-1 mb-4 max-w-prose text-muted-foreground compact:mb-6">
        {text("propertiesLead")}
      </p>
      <div class="grid wide:grid-cols-2 wide:gap-x-12">
        <For each={PROPERTIES}>
          {(property) => (
            <section class="flex flex-col items-start gap-2 border-t py-4 compact:py-6">
              <h3 class="font-medium">{inLanguage(property.name)}</h3>
              <div class="min-h-6 max-w-full overflow-x-auto overflow-y-hidden">
                <Formula tex={property.formula} source={property.formula} />
              </div>
              <p class="text-muted-foreground">{inLanguage(property.text)}</p>
              <Show when={property.isFirstExample}>
                <Button
                  variant="outline"
                  class="mt-1 narrow:h-10"
                  onClick={() => props.onShowInAnimator(EXAMPLES[0])}
                >
                  {text("showInAnimator")}
                </Button>
              </Show>
            </section>
          )}
        </For>
      </div>
    </div>
  );
}
