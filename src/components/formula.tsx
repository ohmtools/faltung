import { richText } from "@solid-primitives/i18n";
import { Errored, lazy, Loading } from "solid-js";

const nextPicture = () =>
  new Promise((shown) => requestAnimationFrame(() => setTimeout(shown)));

// Asks again for each formula as long as it could not be loaded.
const Katex = lazy(async () => {
  // The plot comes first.
  await nextPicture();
  return import("./katex");
});

/** A formula as it is written by hand. Its place is empty until KaTeX is there, and holds `source` without it. */
export function Formula(props: { tex: string; source: string }) {
  return (
    // With a parameter Solid leaves the error out of the console: to be offline is no mistake.
    <Errored
      fallback={(_error) => <span class="font-mono">{props.source}</span>}
    >
      <Loading>
        <Katex tex={props.tex} />
      </Loading>
    </Errored>
  );
}

/** A text in which `<m>t</m>` is a letter as formulas have it, and `<code>` is what one types */
export const MathText = (props: { text: string }) => (
  <>
    {richText(props.text, {
      m: (letter) => (
        <i class="font-[KaTeX_Math,'Times_New_Roman',serif]">{letter}</i>
      ),
      code: (typed) => <code class="font-mono text-xs">{typed}</code>,
    })}
  </>
);
