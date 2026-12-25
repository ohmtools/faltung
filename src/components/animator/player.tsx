import { Pause, Play, SkipBack, StepBack, StepForward } from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { Show, useContext } from "solid-js";
import { PopupSelect } from "~/components/ohmtools/popup-select";
import { Timeline } from "~/components/plot";
import { Button } from "~/components/ui/button";
import { writeNumber } from "~/lib/numbers";
import { AppContext } from "~/state/app";
import { language, text } from "~/state/language";
import { IconButton } from "~/components/ohmtools/icon-button";
import { Values } from "./values";
import { writeValue } from "./written";

/** From compact on, at the bottom of the page */
export const PlayerInARow = () => (
  <div class="flex items-center gap-4">
    <PlayButton class="min-w-30" />
    <div class="flex">
      <KeyButton does="toStart" />
      <KeyButton does="stepBack" />
      <KeyButton does="stepForward" />
    </div>
    <TimelineOfResult class="min-w-0 flex-1" />
    <Values class="text-xs" />
    <Speed />
  </div>
);

/** On phones, over the tabs */
export const PlayerInRows = () => (
  <div class="-order-1 flex flex-col gap-3">
    <Values class="flex justify-between gap-4" />
    <TimelineOfResult />
    <div class="flex items-center gap-1">
      <KeyButton does="toStart" />
      <KeyButton does="stepBack" />
      <PlayButton class="h-10 flex-1" />
      <KeyButton does="stepForward" />
      <Speed />
    </div>
  </div>
);

function PlayButton(props: { class: string }) {
  const { player } = useContext(AppContext);
  return (
    <Button
      aria-keyshortcuts="Space K"
      class={props.class}
      onClick={() => (player.isPlaying() ? player.pause() : player.play())}
    >
      <Show when={player.isPlaying()} fallback={<Play />}>
        <Pause />
      </Show>
      {text(player.isPlaying() ? "pause" : "play")}
    </Button>
  );
}

const KEYS = {
  toStart: { key: "Home", tip: "toStartTip", icon: SkipBack },
  stepBack: { key: "ArrowLeft", tip: "stepBackTip", icon: StepBack },
  stepForward: { key: "ArrowRight", tip: "stepForwardTip", icon: StepForward },
} as const;

/** Does what its key does */
function KeyButton(props: { does: keyof typeof KEYS }) {
  const { player } = useContext(AppContext);
  const it = () => KEYS[props.does];
  return (
    <IconButton
      name={text(props.does)}
      tip={text(it().tip)}
      aria-keyshortcuts={it().key}
      variant="ghost"
      class="narrow:size-10"
      onClick={() => player.press(it().key)}
    >
      <Dynamic component={it().icon} />
    </IconButton>
  );
}

function TimelineOfResult(props: { class?: string }) {
  const { functions, player } = useContext(AppContext);
  return (
    <Timeline
      functions={functions.drawn()}
      t={player.t()}
      label={text("time")}
      valueText={`t = ${writeValue(player.t() / functions.drawn().T, language())}`}
      onScrub={player.setT}
      onGlide={(t) => player.glideTo(t)}
      class={props.class}
    />
  );
}

const SPEEDS = [0.25, 0.5, 1, 2, 4];

function Speed() {
  const { player } = useContext(AppContext);
  return (
    <PopupSelect
      title={text("speed")}
      value={String(player.speed())}
      onValueChange={(speed) => player.setSpeed(Number(speed))}
      options={SPEEDS.map((speed) => ({
        value: String(speed),
        label: `${writeNumber(speed, language())}×`,
      }))}
      class="w-20 shrink-0 narrow:h-10"
    />
  );
}
