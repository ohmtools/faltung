import { createContext, createSignal } from "solid-js";

import type { Example } from "~/lib/examples";
import { readFields, type Right } from "~/lib/fields";
import { wantsLessMotion } from "~/lib/ohmtools/motion";
import { createArea } from "~/lib/ohmtools/open-state";
import { createStep } from "~/lib/ohmtools/steps";

import { createFunctions, fieldsInAddress } from "./functions";
import { createPlayer } from "./player";

export type Page = "animator" | "guide" | "properties";

function startOf({ from, to, T }: Right) {
  const isPlaying = !wantsLessMotion();
  // Where the picture shows something although nothing moves
  const t = isPlaying ? from : Math.max(from, -0.3);
  return { t: t * T, in: { from: from * T, to: to * T }, isPlaying };
}

/** What the parts of the app share: one of it, made by `App` */
export function createApp() {
  const [page, setPage] = createSignal<Page>("animator");
  const settings = createArea<"general" | "about">();
  const step = createStep();

  const functions = createFunctions();
  const player = createPlayer({
    range: functions.drawn,
    start: startOf(readFields(fieldsInAddress()).right),
    isInSight: () =>
      page() === "animator" && !(settings.open() && step() !== "wide"),
  });

  /** Plays it from the start */
  const show = (example: Example) => {
    functions.setExample(example);
    player.startAnew();
  };

  return {
    page,
    setPage,
    settings,
    functions,
    player,
    show,
    showInAnimator: (example: Example) => {
      show(example);
      setPage("animator");
    },
  };
}

export type AppState = ReturnType<typeof createApp>;

export const AppContext = createContext<AppState>();
