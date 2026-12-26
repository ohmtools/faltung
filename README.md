<picture>
  <source media="(prefers-color-scheme: dark)" srcset="scripts/og/banner-dark.png">
  <img src="scripts/og/banner-light.png" alt="Faltung: Faltung zweier Funktionen, Schritt für Schritt animiert">
</picture>

English version: [README.en.md](README.en.md)

# Faltung

> **Hinweis:** Dieses Projekt wurde größtenteils mit KI generiert: Code,
> Konfiguration und Dokumentation sind mit
> [Claude Code](https://claude.com/claude-code) entstanden.

Web-App, die die Faltung zweier Funktionen animiert:

$$(f * g)(t) = \int_{-\infty}^{\infty} f(\tau)\, g(t-\tau)\, \mathrm d\tau$$

Freie Formeleingabe (`rect(t/T)`, `u(t)*exp(-2t/T)`, `delta(t-T)`, …),
Dirac-Impulse werden exakt verrechnet. Die App läuft komplett im Browser, ist
installierbar und offline nutzbar, auf Deutsch und Englisch. Drei Seiten: der
Animator, eine Anleitung, die die vier Schritte einer Faltung zeigt, und die
wichtigsten Eigenschaften der Faltung.

Gebaut mit SolidJS 2, TypeScript, Vite, Tailwind und KaTeX. Farben und
Komponenten kommen aus dem
[OhmTools-Design](https://github.com/ohmtools/design). Wie der Code aufgebaut
ist: [`src/NOTES.md`](src/NOTES.md) (Englisch).

## Entwicklung

Gebraucht wird nur [Bun](https://bun.com) ab 1.5.

```bash
bun install
bunx playwright install chromium webkit firefox   # einmalig, für die Tests
bun dev                # Entwicklungsserver, http://localhost:3000
bun lint && bun fmt    # Regeln prüfen, formatieren
bun run test           # Vitest
bun run test:e2e       # Playwright; danach vor dem Ausliefern neu bauen
bun run build          # nach dist/client/; Unterverzeichnis: BASE_PATH=/faltung/
bun icons              # App-Symbole aus public/logo.svg
bun scripts/og/card.mjs   # Banner und Vorschaubild für GitHub
```

Ein Git-Hook erhöht bei jedem Commit die Patch-Version. Überspringen:
`SKIP_VERSION_BUMP=1` oder `--no-verify`.

## Deployment

**Release:** auf GitHub Actions → Release → „Run workflow“. `current`
veröffentlicht die Version aus `package.json`, `patch`, `minor` und `major`
erhöhen sie vorher. Der Workflow testet, setzt den Tag, baut ZIP und Image und
verlinkt in seiner Zusammenfassung einen Entwurf: dort die Beschreibung
schreiben und „Publish release“ drücken. Oder gleich mit Beschreibung:
`gh workflow run release.yml -f version=minor -F notes=@notes.md`. Nie mit
„Draft a new release“ anfangen: Releases sind unveränderlich, das ZIP ließe sich
nicht mehr anhängen. Für ein Unterverzeichnis die Repository-Variable
`BASE_PATH` setzen; im Image liegen die Dateien trotzdem unter `/`, der Proxy
muss das Präfix also entfernen (in Caddy `handle_path /faltung/*` um
`reverse_proxy`).

**Image:** `ghcr.io/ohmtools/faltung` enthält nur die gebaute App und
[static-web-server](https://static-web-server.net) auf Port 8080 und sendet alle
Header selbst (`static-web-server.toml`). Der Proxy ergänzt TLS, HSTS und
Komprimierung. Es ist privat; einmalig mit einem Token mit `read:packages`
anmelden:

```bash
podman login ghcr.io --username <github-name> --authfile ~/.config/containers/auth.json
```

Rootless-Quadlet in `~/.config/containers/systemd/`, `faltung.network`:

```ini
[Network]
```

`faltung.container`:

```ini
[Container]
Image=ghcr.io/ohmtools/faltung:latest
AutoUpdate=registry
PublishPort=[::1]:8080:8080
# Eigenes Netz; sonst wird die Gastadresse von pasta verwendet, was verwirren kann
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
systemctl --user enable --now podman-auto-update.timer   # tägliche Updates
```

Caddy:

```caddyfile
faltung.example.org {
	encode zstd gzip
	header ?Strict-Transport-Security "max-age=63072000; includeSubDomains"
	reverse_proxy [::1]:8080
}
```

Den Port auf `[::1]` lassen, der Proxy ist der einzige Zugang. Für ein Rollback
einen festen Tag eintragen (`faltung:1.2.0`).

## Lizenz

BSD-3-Clause, siehe [LICENSE](LICENSE).
