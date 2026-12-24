import { Errored, For, lazy, Loading } from "solid-js";

const nextPicture = () => new Promise((shown) => requestAnimationFrame(() => setTimeout(shown)));

// Asks again for each formula as long as it could not be loaded.
const Katex = lazy(async () => {
  // The plot comes first.
  await nextPicture();
  return import("./katex");
});

/** A formula as it is written by hand. Its place is empty until KaTeX is there, and holds `source` without it. */
export function Formula(props: { tex: string; source: string }) {
  return (
    <Errored fallback={<span class="font-mono">{props.source}</span>}>
      <Loading>
        <Katex tex={props.tex} />
      </Loading>
    </Errored>
  );
}

const STANDS_FOR: Record<string, string> = { fg: "f∗g", conv: "(f∗g)(t)" };

const partsOf = (text: string) =>
  text
    .replace(/\{(\w+)\}/g, (_, name: string) => (STANDS_FOR[name] ?? name).replace(/\w/g, "\0$&\0"))
    .split("\0");

/** A text in which the letters of formulas look as they do there: `{t}`, `{f}`, `{fg}` for f∗g, `{conv}` for (f∗g)(t) */
export function MathText(props: { text: string }) {
  return (
    <For each={partsOf(props.text)} keyed={false}>
      {(part, place) =>
        place % 2 ? (
          <i class="font-[KaTeX_Math,'Times_New_Roman',serif]">{part()}</i>
        ) : (
          <>{part()}</>
        )
      }
    </For>
  );
}
