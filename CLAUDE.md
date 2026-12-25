# Faltung — working notes

Animates the convolution of two functions. What the app is, how it is built and
shipped: `README.md`. How the code is laid out and why: `src/NOTES.md`. Read it
before touching code and put what concerns more than one place there, not here.

## Rules

- Interface texts stand in `src/lib/texts/`: `de.ts` and `en.ts` (which has the
  type of `de`), lists with formulas as `{ de, en }`. None stands in a
  component.
- `src/lib/` is plain TypeScript without Solid; logic belongs there, with a
  test. the linter enforces it.
- Solid 2.0 is neither React nor Solid 1: read
  `node_modules/solid-js/skills/solid-2.0/SKILL.md` before writing a component.
- t changes 60 times a second: read it only where it is shown.
- Colours only through the design's tokens.

## Design

What all projects share comes from
[ohmtools/design](https://github.com/ohmtools/design), the rest is decided here,
in `DESIGN.md`. Read both before a visible change.

- Never edit the copies: `components.json`, `src/styles/`,
  `src/components/ohmtools/`, `src/lib/ohmtools/`, `src/components/ui/`. Change
  the design, then `bunx github:ohmtools/design add <name>`; CI checks them.
- Build from its element groups (`AppShell`, `Views`, `PageEditor`, `Area`,
  `PopupMenu`, `toast()`), not from single elements.
- Every step is one viewport tall: the page never scrolls, a region that scrolls
  is `relative`.
- The language follows the browser; its only switch is in the settings.

## Checks

```sh
bun fmt && bun lint && bun run test --run && bun run build && bun run test:e2e
```

`bun test` and `bun build` are Bun's own commands, not the scripts: always with
`run`. `bun run test:e2e` builds for itself, for development, and runs `e2e/` in
Chromium and WebKit.

Every visible change in the browser, too: 360 and 400 px, 844 × 390, 834 × 1194
and 1440 px, German and English, light and dark.

## Language and comments

Rules for every OhmTools repo: `CONVENTIONS.md` in ohmtools/design. In short:

- Documents for users are German first with an English version (`README.md`,
  `README.en.md`), changed in the same commit.
- Code, comments, tests and script output are English. Interface texts and names
  already in use outside the repo (storage keys, link parameters, file formats)
  are not affected.
- A remark about a piece of code is a comment at that code, not a line in
  `NOTES.md` or `CLAUDE.md`. Only what neither the code nor a test can say, in
  one or two lines.

## Working with agents

User decisions, in Ultracode, too:

- An agent solves its task, checks it itself and is done. No second agent checks
  it. One check of the whole comes at the end; what it finds becomes new tasks.
- Never give out the same work twice: sort the tasks by cause and file first.
- Look at the machine first (`nproc`, `free -g`): with a browser or a build,
  about one agent per core.
- Fix findings, small ones too, one commit each. "Braucht eine Entscheidung" is
  only for large things, real doubt and what breaks a rule of the user.
