import { useContext } from "solid-js";
import { MathText } from "~/components/formula";
import { AppContext } from "~/state/app";
import { language } from "~/state/language";
import { longest, writeResult, writeTime } from "./written";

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
          text={writeTime(player.t(), drawn().T, language())}
          longest={longest([drawn().from / drawn().T, drawn().to / drawn().T], language())}
        />
      </p>
      <p>
        <MathText text="(<m>f</m>∗<m>g</m>)(<m>t</m>) = " />
        <Running
          text={writeResult(result(), player.t(), language())}
          longest={longest(result()?.shows ?? [0, 0], language())}
        />
      </p>
    </div>
  );
}

const Running = (props: { text: string; longest: number }) => (
  <span class="inline-block" style={{ "min-width": `${props.longest}ch` }}>
    {props.text}
  </span>
);
