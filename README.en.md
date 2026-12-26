<picture>
  <source media="(prefers-color-scheme: dark)" srcset="scripts/og/banner-dark.en.png">
  <img src="scripts/og/banner-light.en.png" alt="Faltung: the convolution of two functions, animated step by step">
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
installed and works offline, in German and English. It has three pages: the
animator, a guide that shows the four steps of a convolution, and the most
important properties of convolution.

Built with SolidJS 2, TypeScript, Vite, Tailwind and KaTeX. Colours and
components come from the [OhmTools design](https://github.com/ohmtools/design).
How the code is laid out: [`src/NOTES.md`](src/NOTES.md).

## Development

All it takes is [Bun](https://bun.com) 1.5 or later.

```bash
bun install
bunx playwright install chromium webkit firefox   # once, for the tests
bun dev                # development server, http://localhost:3000
bun lint && bun fmt    # check the rules, format
bun run test           # Vitest
bun run test:e2e       # Playwright; build again afterwards before you ship
bun run build          # to dist/client/; subdirectory: BASE_PATH=/faltung/
bun icons              # app icons from public/logo.svg
bun scripts/og/card.mjs   # banner and preview image for GitHub
```

A Git hook raises the patch version with every commit. To skip it, use
`SKIP_VERSION_BUMP=1` or `--no-verify`.

## Deployment

**Release:** on GitHub Actions → Release → “Run workflow”. `current` publishes
the version in `package.json`, `patch`, `minor` and `major` raise it first. The
workflow runs the tests, sets the tag, builds ZIP and image and links a draft in
its summary: write the description there and press “Publish release”. Or with a
description right away:
`gh workflow run release.yml -f version=minor -F notes=@notes.md`. Never start
with “Draft a new release”: releases are immutable, so the ZIP could no longer
be attached. For a subdirectory, set the repository variable `BASE_PATH`; the
image still has the files at `/`, so the proxy has to strip the prefix (in Caddy
`handle_path /faltung/*` around `reverse_proxy`).

**Image:** `ghcr.io/ohmtools/faltung` contains only the built app and
[static-web-server](https://static-web-server.net) on port 8080 and sends all
headers itself (`static-web-server.toml`). The proxy adds TLS, HSTS and
compression. It is private; log in once with a token that has `read:packages`:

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
