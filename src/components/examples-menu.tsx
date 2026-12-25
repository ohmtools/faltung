import { ChevronDown } from "@lucide/solid";
import { For } from "solid-js";

import {
  PopupChoice,
  PopupMenu,
  PopupOption,
} from "~/components/ohmtools/popup-menu";
import { Button } from "~/components/ui/button";
import { type Example, EXAMPLES } from "~/lib/examples";
import { inLanguage, text } from "~/state/language";

/** The examples behind a button; `label` stands on it, the picked one has a tick. */
export function ExamplesMenu(props: {
  label: string;
  picked: Example | null;
  onPick: (example: Example) => void;
  class?: string;
}) {
  return (
    <PopupMenu
      title={text("examples")}
      trigger={(trigger) => (
        <Button {...trigger} variant="outline" class={props.class}>
          <span class="truncate">{props.label}</span>
          <ChevronDown class="text-muted-foreground" />
        </Button>
      )}
    >
      <PopupChoice
        value={props.picked?.name.de}
        onValueChange={(name) =>
          props.onPick(EXAMPLES.find((one) => one.name.de === name)!)
        }
      >
        <For each={EXAMPLES}>
          {(example) => (
            <PopupOption value={example.name.de}>
              {inLanguage(example.name)}
            </PopupOption>
          )}
        </For>
      </PopupChoice>
    </PopupMenu>
  );
}
