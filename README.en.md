<picture>
  <source media="(prefers-color-scheme: dark)" srcset="scripts/og/banner-dark.png">
  <img src="scripts/og/banner-light.png" alt="Faltung: the convolution of two functions, animated step by step">
</picture>

Deutsche Fassung: [README.md](README.md)

# Faltung

> **Note:** Most of this project was generated with AI: its code, configuration
> and documentation were written with
> [Claude Code](https://claude.com/claude-code).

A web app that animates the convolution (German: Faltung) of two functions:

$$(f * g)(t) = \int_{-\infty}^{\infty} f(\tau)\, g(t-\tau)\, \mathrm d\tau$$

Type any formula (`rect(t/T)`, `u(t)*exp(-2t/T)`, `delta(t-T)`, …); Dirac
impulses are computed exactly. The app runs entirely in the browser, can be
installed as a PWA and works offline, in German and English (following the
browser's language). It has three pages: the animator, a guide that shows the
four steps of a convolution with an example, and the most important properties
of convolution.

SolidJS 2 + TypeScript with Vite, [Solid UI](https://solid-ui.com) (style
`vega`) on [UI SDK](https://ui-sdk.dev), Tailwind v4, KaTeX. The look follows
the [OhmTools design](https://github.com/ohmtools/design): `components.json`,
`src/styles/`, `src/components/ohmtools/`, `src/components/ui/` and
`src/lib/ohmtools/` come from there, fetched with
`bunx github:ohmtools/design add …`; the CI checks that they are unchanged.
Interface texts: `src/lib/texts/`. Core: `src/lib/formula/` (reading, evaluating
and typesetting formulas), `src/lib/convolution/` (the convolution),
`src/components/plot/`. How the code is laid out: `src/NOTES.md`.

## Development

All it takes is [Bun](https://bun.com) 1.5 or later.

```bash
bun install
bunx playwright install chromium webkit   # once, for the tests
bun dev           # development server, http://localhost:3000
bun run test      # Vitest, with and without a browser; once: bun run test --run
bun lint          # check the rules
bun fmt           # format
bun run build     # checks the types, builds to dist/client/ (subdirectory: BASE_PATH=/faltung/ bun run build)
bun run test:e2e  # Playwright; builds for itself, so build again before you ship dist/
bun icons         # app icons (PNG) from public/logo.svg
```

`bun test` and `bun build` without `run` are Bun's own commands, not the
project's.

`bun install` sets up a Git hook that raises the patch version with every commit
(`scripts/bump-version.mjs`); the settings show it under “About”. To skip it,
use `SKIP_VERSION_BUMP=1` or `--no-verify`. A version you changed by hand is
kept.

`bun scripts/og/card.mjs` draws the images for GitHub in the OhmTools design:
the banner at the top of this file (`scripts/og/banner-dark.png` and
`banner-light.png`, one per colour scheme) and the preview image
`scripts/og/social-preview.png` (1280×640, logo, name and a plot of f, g and f ∗
g). Upload the preview image by hand in the repository settings under “Social
preview”.

## Deployment

Start a release on GitHub: Actions → Release → “Run workflow”. `current`
publishes the version in `package.json` or, if that one has already been
released, the next patch version; `patch`, `minor` and `major` raise it first,
and the workflow commits the new version to `main`. The workflow runs the tests,
sets the tag `v<version>`, builds `faltung-<tag>.zip` and the image
`ghcr.io/ohmtools/faltung` (`<tag>`, `1.2`, `latest`) and then links a draft
release in the summary of the run: write the description there and press
“Publish release”. The field `notes` stays empty there: it drops line breaks,
and a single line always ends as a draft. Markdown of several lines from a file
is published by the workflow itself as the description:
`gh workflow run release.yml -f version=minor -F notes=@notes.md` (no line
breaks inside a paragraph, GitHub shows them). Never start with “Draft a new
release” on the Releases page: releases are immutable, so the ZIP could no
longer be attached. The image is available even before you publish. For a
subdirectory, set the repository variable `BASE_PATH`.

The image contains only `dist/client/` and
[static-web-server](https://static-web-server.net) on port 8080, runs as
`nobody` and sends all headers itself (CSP, COOP/COEP/CORP, Permissions-Policy,
caching; see `static-web-server.toml`). The proxy adds TLS, HSTS and
compression.

The image is private; log in once with a token that has `read:packages`:

```bash
podman login ghcr.io --username <github-name> --authfile ~/.config/containers/auth.json
```

Rootless Quadlet in `~/.config/containers/systemd/`, `faltung.network`:

```ini
[Network]
```

`faltung.container`:

```ini
[Container]
Image=ghcr.io/ohmtools/faltung:latest
AutoUpdate=registry
PublishPort=[::1]:8080:8080
# A network of its own; otherwise pasta's guest address is used, which can be confusing
Network=faltung.network

ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL
User=65534
Group=65534

[Service]
Restart=always
MemoryMax=64M
CPUQuota=10%
TasksMax=32

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload && systemctl --user start faltung
systemctl --user enable --now podman-auto-update.timer   # daily updates
```

Caddy:

```caddyfile
faltung.example.org {
	encode zstd gzip
	header ?Strict-Transport-Security "max-age=63072000; includeSubDomains"
	reverse_proxy [::1]:8080
}
```

Keep the port on `[::1]`, so that the proxy is the only way in. To roll back,
enter a fixed tag (`faltung:1.2.0`).

## License

BSD-3-Clause, see [LICENSE](LICENSE).
