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
    <div aria-live="off" class={["whitespace-nowrap tabular-nums", props.class]}>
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
        <Show when={result()} fallback="–">
          {(result) => (
            <Running
              value={result().at(player.t())}
              range={result().shows}
              isInT={result().isInT}
            />
          )}
        </Show>
      </p>
    </div>
  );
}

/** Takes the room of the longest one from the start, so that nothing beside it moves */
function Running(props: { value: number; range: readonly [number, number]; isInT: boolean }) {
  const write = (value: number) => writeValue(value, language(), { isInT: props.isInT });
  const longest = createMemo(() => longestOf(props.range, write));
  return (
    <span
      data-longest={longest()}
      class="inline-block before:invisible before:block before:h-0 before:content-[attr(data-longest)]"
    >
      {write(props.value)}
    </span>
  );
}
