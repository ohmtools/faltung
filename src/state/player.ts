import { createRAF } from "@solid-primitives/raf";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
} from "solid-js";

import { DURATION_IN, wantsLessMotion } from "~/lib/ohmtools/motion";

import { createGlide } from "./glide";

const SECONDS_FOR_THE_RANGE = 12;
/** After a hidden tab t goes on from where it was. */
const LONGEST_FRAME = 64;

/** In the unit of t, not in multiples of T */
type Range = { from: number; to: number };

/** t in the range it was meant for: in another one it keeps its share */
type Place = { t: number; in: Range };

function inRange({ t, in: { from, to } }: Place, range: Range): number {
  if (from === range.from && to === range.to) return t;
  return range.from + ((t - from) / (to - from)) * (range.to - range.from);
}

const START: Place = { t: 0, in: { from: 0, to: 1 } };

export type Player = {
  /** In the unit of t */
  t: Accessor<number>;
  isPlaying: Accessor<boolean>;
  play: () => void;
  pause: () => void;
  speed: Accessor<number>;
  setSpeed: (speed: number) => void;
  /** Pauses and ends a glide */
  setT: (t: number) => void;
  glideTo: (t: number, ms?: number) => void;
  /** Plays from the start, with less motion only goes there */
  startAnew: () => void;
  /** What a key does; false if it means nothing here */
  press: (
    key: string,
    options?: { shiftKey?: boolean; ms?: number },
  ) => boolean;
};

export function createPlayer(options: {
  range: Accessor<Range>;
  start: Place & { isPlaying: boolean };
  /** It stops while the plot is out of sight, and goes on afterwards. */
  isInSight: Accessor<boolean>;
}): Player {
  const { range } = options;
  const [place, setPlace] = createSignal<Place>(options.start);
  const [isPlaying, setPlaying] = createSignal(options.start.isPlaying);
  const [speed, setSpeed] = createSignal(1);
  const t = createMemo(() => inRange(place(), range()));
  const width = () => range().to - range().from;

  let way: { from: Place; to: Place };
  const glide = createGlide((progress) => {
    if (progress === 1) return setPlace(way.to);
    const [from, to] = [inRange(way.from, range()), inRange(way.to, range())];
    setPlace({ t: from + (to - from) * progress, in: range() });
  });

  let before: number | undefined;
  const [, start, stop] = createRAF((now) => {
    const passed = Math.min(now - (before ?? now), LONGEST_FRAME);
    before = now;
    const next =
      t() + (width() * passed * speed()) / (1000 * SECONDS_FOR_THE_RANGE);
    setPlace({ t: next > range().to ? range().from : next, in: range() });
  });
  const isRunning = createMemo(() => isPlaying() && options.isInSight());
  createEffect(isRunning, (runs) => {
    if (!runs) return stop();
    before = undefined;
    start();
  });

  const play = () => {
    glide.stop();
    setPlaying(true);
  };
  const pause = () => {
    glide.stop();
    setPlaying(false);
  };
  const setT = (t: number) => {
    pause();
    setPlace({ t, in: range() });
  };
  const glideTo = (t: number, ms = wantsLessMotion() ? 0 : DURATION_IN) => {
    pause();
    way = { from: place(), to: { t, in: range() } };
    glide.start(ms);
  };
  const step = (share: number) =>
    setT(Math.min(range().to, Math.max(range().from, t() + share * width())));

  return {
    t,
    isPlaying,
    play,
    pause,
    speed,
    setSpeed,
    setT,
    glideTo,
    startAnew: () => {
      glide.stop();
      setPlace(START);
      setPlaying(!wantsLessMotion());
    },
    press: (key, { shiftKey, ms } = {}) => {
      switch (key) {
        case " ":
        case "k":
        case "K":
          (isPlaying() ? pause : play)();
          return true;
        case "ArrowLeft":
          step(shiftKey ? -0.05 : -0.01);
          return true;
        case "ArrowRight":
          step(shiftKey ? 0.05 : 0.01);
          return true;
        case "Home":
          glideTo(range().from, ms);
          return true;
        case "End":
          glideTo(range().to, ms);
          return true;
        default:
          return false;
      }
    },
  };
}
