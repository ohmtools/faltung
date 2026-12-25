import { createMemo, Show, useContext } from "solid-js";
import { MathText } from "~/components/formula";
import { AppContext } from "~/state/app";
import { language } from "~/state/language";
import { longestOf, writeValue } from "./written";

/** t and f∗g at t, which run */
export function Values(props: { class: string }) {
  const { functions, player } = useContext(AppContext);
  const drawn = functions.drawn;
  const result = () => drawn().convolution.result;
  return (
    <div
      aria-live="off"
      class={["whitespace-nowrap tabular-nums", props.class]}
    >
      <p>
        <MathText text="<m>t</m> = " />
        <Running
          value={player.t() / drawn().T}
          range={[drawn().from / drawn().T, drawn().to / drawn().T]}
          isInT
        />
      </p>
      <p>
        <MathText text="(<m>f</m>∗<m>g</m>)(<m>t</m>) = " />
        <Show keyed when={result()} fallback="–">
          {(result) => (
            <Running
              value={result.at(player.t())}
              range={result.shows}
              isInT={result.isInT}
            />
          )}
        </Show>
      </p>
    </div>
  );
}

/** Takes the room of the longest one from the start, so that nothing beside it moves */
function Running(props: {
  value: number;
  range: readonly [number, number];
  isInT: boolean;
}) {
  const write = (value: number) =>
    writeValue(value, language(), { isInT: props.isInT });
  const longest = createMemo(() => longestOf(props.range, write));
  return (
    <span
      data-longest={longest()}
      class="inline-block before:invisible before:content-[attr(data-longest)]"
    >
      {/* A text that could change the size of its box makes WebKit paint the whole page, for each frame. */}
      <span class="-ml-[100%] inline-block h-lh w-full align-bottom contain-strict">
        {write(props.value)}
      </span>
    </span>
  );
}
