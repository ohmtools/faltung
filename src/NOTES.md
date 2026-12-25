# How Faltung is built

What the app is and how it ships: `README.md`. How it looks: `DESIGN.md`. Here
stands what holds for more than one file; a remark on one place is the comment
there.

## From what is typed to the plot

| Step                              | Where                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------- |
| What is typed counts after 200 ms | `state/functions.ts`; examples, swapping and links count at once                        |
| What is right in it               | `lib/fields.ts`; in place of a wrong field the last that was right                      |
| A formula: tree, value, LaTeX     | `lib/formula/`                                                                          |
| f and g with impulses and breaks  | `lib/convolution/`, `analyse`                                                           |
| f ∗ g                             | `lib/convolution/`, `convolve`                                                          |
| The picture                       | `components/plot/`, which knows nothing of the app's state: animator and guide share it |

`state/` holds the signals, `lib/` computes without Solid, components show.
`App.tsx` makes the state once (`AppContext`, `GuideContext`); the pages are
mounted while they are shown.

## What holds everywhere

- **Units.** Only the fields, links and examples have the range in multiples of
  T. From `Drawing` on, every time is in the unit of t.
- **t changes 60 times a second.** Read it only where it is shown, so that no
  component runs again while it runs.
- **Texts** stand in `lib/texts/`, one dictionary for each language, read by
  `text()`; lists with formulas and the examples' names are `{ de, en }`, read
  by `inLanguage()`. `<m>t</m>` in them is a letter of a formula and `<code>`
  something to type: `MathText` sets both.
- **`<Show keyed>` where the value can go while something loads** (KaTeX, the
  next page). Solid holds what is in sight until it is there and may run the old
  branch again, whose accessor then throws.
- **Before the code** `index.html` shows `first-picture.tsx`: the frame of the
  animator, drawn at the build, without what an address may change. It is
  written apart from the app; `e2e/first-picture.spec.ts` holds both together.
- **The first load** is what the plot needs. KaTeX and the popups come after it,
  guide and properties when they are opened, the service worker once the page
  has loaded.

## How f ∗ g is found

1. `places.ts`, `impulses.ts`: where a formula jumps, bends or has an impulse,
   solved from its tree: exactly for straight lines, by search for curves. What
   goes on without end (`sin`) is searched where it is asked for.
2. `integral.ts`: f and g become polynomials between these breaks (`pieces.ts`);
   their product is integrated exactly over each overlap (`overlap.ts`). An
   impulse only moves and weighs the other function.
3. `tail.ts`: what has no end is cut where nothing is left to add. What fades
   slowly is faded out softly and the rest added as a geometric series. If it
   does not settle, or at a pole like 1/t, there is no finite value.
4. `convolve.ts`: the result is read from polynomials, too, or computed at the
   points of the line.

Each step has a bound on its work. Beyond it (`sin(1000t)` over 200 T) the
picture is coarse, not slow.

## Ours, although there are libraries

- **The formulas**: mathjs was a quarter of the first load, and its mistakes had
  wrong places.
- **The convolution**: an integral between breaks, impulses exactly. Sampling
  misses jumps and impulses.

## Tests

They stand beside the source: `.test.ts` runs without a browser, `.test.tsx` in
one. `e2e/` says what the whole app does and knows no file of the source; it
runs on the development build: there Solid says what is wrong, and any message
in the console fails a test. `test/` has what the tests share.
