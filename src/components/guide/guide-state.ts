import { createContext, createMemo, createSignal } from "solid-js";
import { type Example, EXAMPLES } from "~/lib/examples";
import { easeInOut, wantsLessMotion } from "~/lib/ohmtools/motion";
import { createGlide } from "~/state/glide";
import { DURATIONS, LAST_STEP, sceneOf } from "./scene";

const FIRST_T = 0.4;
/** Rectangle ∗ exp. decay: one sees that g is mirrored. */
const FIRST_EXAMPLE = EXAMPLES[2];

/** The guide's step, example and t. `App` makes one, so that they outlive the page. T is 1 in the guide. */
export function createGuide() {
  const [step, setStep] = createSignal(0);
  const [example, setExample] = createSignal(FIRST_EXAMPLE);
  const [t, setChosenT] = createSignal(FIRST_T);
  const [share, setShare] = createSignal(1);

  const building = createGlide(setShare);
  const finish = () => building.start(0);
  const buildUp = (step: number) => {
    if (wantsLessMotion()) return finish();
    setShare(0);
    building.start(DURATIONS[step], easeInOut);
  };
  const buildUpAgain = () =>
    step() === LAST_STEP ? finish() : buildUp(step());
  const scene = createMemo(() => sceneOf(step(), share(), t(), example().from));

  return {
    step,
    example,
    /** The chosen t */
    t,
    /** What is seen now, also while a step builds up */
    scene,
    goTo: (step: number) => {
      setStep(step);
      buildUp(step);
    },
    setT: (t: number) => {
      setChosenT(t);
      finish();
    },
    show: (example: Example) => {
      setExample(example);
      setChosenT((t) => (example.from <= t && t <= example.to ? t : FIRST_T));
      buildUpAgain();
    },
    /** The page is opened, for the first time or again. */
    open: buildUpAgain,
  };
}

export type GuideState = ReturnType<typeof createGuide>;

export const GuideContext = createContext<GuideState>();
