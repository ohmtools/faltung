import { makeEventListener } from "@solid-primitives/event-listener";
import { Show, useContext } from "solid-js";
import { ShellContext } from "~/components/ohmtools/shell-context";
import { ViewControls } from "~/components/ohmtools/view-controls";
import { Plot } from "~/components/plot";
import { createStep } from "~/lib/ohmtools/steps";
import { AppContext } from "~/state/app";
import { language, text } from "~/state/language";
import { Functions } from "./functions";
import { Headline } from "./headline";
import { isForPlayer } from "./keys";
import { PlayerInARow, PlayerInRows } from "./player";

/** The page where one types two functions and sees their convolution */
export default function Animator() {
  const { functions, player } = useContext(AppContext);
  const { top } = useContext(ShellContext);
  const step = createStep();

  makeEventListener(window, "keydown", (event) => {
    if (top() || !isForPlayer(event)) return;
    if (event.repeat && !event.key.startsWith("Arrow")) return;
    if (player.press(event.key, event)) event.preventDefault();
  });

  return (
    <div class="flex min-h-0 flex-1 flex-col">
      <div class="border-b px-page py-2.5 wide:py-4">
        <Functions />
      </div>
      <Headline />
      <div class="flex min-h-40 flex-1 px-page pt-3 short:min-h-24">
        <Plot
          functions={functions.drawn()}
          t={player.t()}
          language={language()}
          label={text("plotLabel")}
          onScrub={player.setT}
          class="flex-1"
        />
      </div>
      <Show
        when={step() === "narrow"}
        fallback={
          <div class="border-t px-page pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] short:pt-2.5 short:pb-[max(0.625rem,env(safe-area-inset-bottom))]">
            <PlayerInARow />
          </div>
        }
      >
        <ViewControls>
          <PlayerInRows />
        </ViewControls>
      </Show>
    </div>
  );
}
