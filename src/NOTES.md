# src — notes

What the app looks like is in `DESIGN.md`; "App shell", "Which group", "Type" and "Motion" below
refer to the `DESIGN.md` of ohmtools/design.

## Shell

- `src/index.css` is the template `shadcn/index.css` of the design: it imports
  `src/styles/ohmtools.css` (all of the design's CSS) and adds only what is our own (`font-math`).
  `slider` and `table` in `src/components/ui/` are not in the design. A new shadcn component the
  design does not have: `shadcn add`, then the hand-edits from the design's `shadcn/NOTES.md`.
  oxlint leaves the copies out.
- `AppShell` outside: header with logo and name, actions on the right, settings last; the one `<h1>`
  is `sr-only`; toaster, named by `toasterLabel`, and colour scheme. The three pages Animator, Guide
  and Properties (`src/lib/pages.ts`) are `Views`: tabs in the header from `compact:` on, on the phone
  in the bar at the bottom. What stands above the tabs in that bar on the phone (the animator's
  transport, Back/Next of the guide) comes in through `ViewControls narrow` (`-order-1`, so that it
  stands above the tabs); from `compact:` on it stands at the bottom of the page. The bar reports its
  height itself, toasts (`toast` from `@/lib/ohmtools/toast`) stand above it.
- Settings are an `Area` with `useArea()` (`src/components/settings.tsx`: General, About): wide
  (`wide:`) a dialog, else a page with the list of sections, which the browser's "Back" closes, too
  (the design adds history entries for it; the app writes its own state to the address only with
  `replaceState`).
- Steps in script with `useStep()`; `lg:` (the width alone, `LG_QUERY` in `src/lib/layout.ts`) stays
  where only the width counts. Side padding of the content is `GUTTER` (16 px, from `compact:` on
  24 px, at least the safe area).
- Every step is one view tall, the page never scrolls. Every region that scrolls (sideways, too) is
  `relative` ("App shell").
- Type: base size 14 px (`AppShell` sets `text-sm`, "Type"), headings 16 px, hints and values in the
  bar 12 px.

## Pages

- Animator: the formulas are a `PageEditor` (editing in the page). From `lg:` on it fits into the page:
  the formula row above the plot (f, swap, g, T, range, function reference as
  `Popup kind="popover"`), examples as a menu in the header; below it the transport with the timeline
  (the result as a small curve) and the speed (`Popup kind="select"`). Under `lg:` what f and g are
  stands above the plot, with "Edit": the editor (`FormulaEditor`, with building blocks, examples and
  the function reference to unfold, `Expand`) opens as a drawer on the phone, else as a sheet from the
  right. Building blocks, because phone keyboards do not have parentheses on the first level. What it
  changes applies at once; a swipe, a tap beside it and Esc close it. A turn leaves it open with focus
  and text; once it is wide enough for the formula row it is closed and opens again only with its
  button.
- Guide (`src/components/guide.tsx`): wide (`wide:`) the steps with text and hint on the left, preview
  pictures, plot, result and slider on the right (low, `short:`, without preview pictures and with a
  flatter result: wide holds at any height); else one step at a time (text and hint below) with
  Back/Next at the bottom. The example is a menu (`ExamplesMenu`, `Popup kind="menu"`, the picked one
  ticked): in the header from `compact:` on, on the phone a button at the top of the guide that opens a
  drawer with the list.

## Plot (`src/lib/plot.ts`)

- f in `--kind-ue-border` (blue), g in `--kind-pr-border` (orange), the area of the product in
  `--kind-s` with hatching in `--kind-s-border` (violet as in the logo), the result in `--foreground`,
  the rest not computed yet thin in `--ring`, the playhead in `--accent-red` with a dot at the top. The
  assignment stands as a line before f and g (`src/components/swatch.tsx`). All lines are solid: dashed
  ones that move confuse.
- Numbers on the x axis in T, on the y axis on the left for f and g, on the right for the result in T,
  with the decimal sign of the language. The range ends just above the largest value, and at 0 as long
  as nothing is negative.
- t lives in `Playhead`, a store outside React: only canvas, timeline and values subscribe to it, so
  the app does not render 60 times a second.

## Motion

- At half speed ("Motion"): 560 ms in, 400 ms out, shadcn's popups 200 ms, one curve
  `cubic-bezier(0.2, 0, 0, 1)` (in script `ease` from `@/lib/ohmtools/motion`), a run at 1× takes 12 s.
- The groups bring the page changes (`Views`: the new page from the side of its tab; pages of the
  settings from the right); a change from code (open in the animator) takes
  `transition('view-previous' | 'view-next', …)`.
- Tab indicators glide, jumps of t glide (`Playhead.glideTo`), a new result lets the y range glide. The
  guide builds up each step (g flips, glides to t, the area fades in, the result runs up to t;
  explaining, so 1.2 to 2.4 s and gentle at both ends, `easeInOut`), the text of the new step comes from
  the side (`slideIn`), its region cuts off sideways (`overflow-x-hidden`).
- None of it with `prefers-reduced-motion`.

## Languages of the interface

German and English after the browser; the only switch are the tabs in the settings. A change of
language reloads (`src/i18n.ts`). `src/lib/` stays without texts: formula errors are `FormulaProblem`,
the interface words them.
