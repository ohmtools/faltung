import { makeEventListener } from "@solid-primitives/event-listener";
import { Show, useContext } from "solid-js";
import { ShellContext } from "~/components/ohmtools/shell-context";
import { ViewControls } from "~/components/ohmtools/views";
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
      <div class="border-b px-4 py-2.5 compact:px-6 wide:py-4">
        <Functions />
      </div>
      <Headline />
      <div class="flex min-h-40 flex-1 px-4 pt-3 compact:px-6">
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
          <div class="border-t px-6 py-4 short:py-2.5">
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
