# How Faltung is built

What holds for more than one file; a remark on one place is the comment there.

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
`App.tsx` makes the state once and hands it on by contexts.

- **Units.** Only the fields, links and examples have the range in multiples of
  T. From `Drawing` on, every time is in the unit of t.
- **t changes 60 times a second.** Read it only where it is shown.
- **Texts**: one dictionary for each language in `lib/texts/`, read by `text()`;
  lists with formulas are `{ de, en }`, read by `inLanguage()`. `MathText` sets
  `<m>t</m>` as a letter of a formula and `<code>` as something to type.
- **`<Show keyed>` where the value can go while something loads** (KaTeX, the
  next page): Solid may run the old branch again, whose accessor then throws.
- **The first load** is what the plot needs. KaTeX and the popups come after it,
  guide and properties when they are opened, the service worker last.

## How f ∗ g is found

1. `places.ts`, `impulses.ts`: where a formula jumps, bends or has an impulse,
   solved from its tree: exactly for straight lines, by search for curves.
2. `integral.ts`: f and g become polynomials between these breaks; their product
   is integrated exactly over each overlap. An impulse only moves and weighs the
   other function.
3. `tail.ts`: what has no end is cut where nothing is left to add; what fades
   slowly is added as a geometric series. If it does not settle, there is no
   finite value.
4. `convolve.ts`: the result, from polynomials, too, or point by point.

Each step has a bound on its work. Beyond it (`sin(1000t)` over 200 T) the
picture is coarse, not slow.

Both are ours although there are libraries: mathjs was a quarter of the first
load, and sampling misses jumps and impulses.
