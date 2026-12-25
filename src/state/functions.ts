import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
} from "solid-js";
import { makeEventListener } from "@solid-primitives/event-listener";
import { debounce } from "@solid-primitives/scheduled";

import { type Example, exampleIn, fieldsOfExample } from "~/lib/examples";
import {
  type Drawing,
  drawingOf,
  type Fields,
  type InputProblem,
  isSameDrawing,
  readFields,
  type Right,
  START,
} from "~/lib/fields";
import { fieldsOf, linkOf } from "~/lib/link";

/** In ms. What is typed counts after a pause of this length. */
const PAUSE = 200;

export type Functions = {
  /** What is typed, exactly */
  fields: Accessor<Fields>;
  setField: (name: keyof Fields, typed: string) => void;
  swap: () => void;
  /** Keeps T */
  setExample: (example: Example) => void;
  /** The mistakes, each field's own; the first is the one to say on the page */
  problems: Accessor<readonly InputProblem[]>;
  /** The example that the fields hold */
  example: Accessor<Example | null>;
  /** What was right last */
  drawn: Accessor<Drawing>;
};

export const fieldsInAddress = () => fieldsOf(location.hash) ?? START;

/** What is typed → what counts → what is right in it → the result; the address follows what counts. */
export function createFunctions(): Functions {
  const start = fieldsInAddress();
  const [fields, setFields] = createSignal(start);
  const [counting, setCounting] = createSignal(start);
  const countAfterPause = debounce(
    (typed: Fields) => setCounting(typed),
    PAUSE,
  );

  const setAtOnce = (next: Fields) => {
    countAfterPause.clear();
    setFields(next);
    setCounting(next);
  };

  const read = createMemo<{ right: Right; problems: readonly InputProblem[] }>(
    (before) => readFields(counting(), before?.right),
  );
  const right = createMemo(() => read().right, { equals: isSameDrawing });

  const drawn = createMemo(() => drawingOf(right()));

  const example = createMemo(() => exampleIn(counting()));

  createEffect(counting, (fields) =>
    history.replaceState(history.state, "", linkOf(fields)),
  );
  makeEventListener(window, "hashchange", () => setAtOnce(fieldsInAddress()));

  return {
    fields,
    setField: (name, typed) =>
      countAfterPause(setFields((now) => ({ ...now, [name]: typed }))),
    swap: () => setAtOnce({ ...fields(), f: fields().g, g: fields().f }),
    setExample: (example) => setAtOnce(fieldsOfExample(example, fields().T)),
    problems: () => read().problems,
    example,
    drawn,
  };
}
