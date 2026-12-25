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
Dirac-Impulse werden exakt verrechnet. Läuft komplett im Browser, als PWA
installierbar und offline nutzbar, auf Deutsch und Englisch (nach der Sprache
des Browsers). Drei Seiten: der Animator, eine Anleitung, die die vier Schritte
einer Faltung an einem Beispiel zeigt, und die wichtigsten Eigenschaften der
Faltung.

SolidJS 2 + TypeScript mit Vite, [Solid UI](https://solid-ui.com) (Stil `vega`)
auf [UI SDK](https://ui-sdk.dev), Tailwind v4, KaTeX. Das Erscheinungsbild folgt
dem [OhmTools-Design](https://github.com/ohmtools/design): `components.json`,
`src/styles/`, `src/components/ohmtools/`, `src/components/ui/` und
`src/lib/ohmtools/` kommen von dort, geholt mit
`bunx github:ohmtools/design add …`; die CI prüft, dass sie unverändert sind.
Texte der Oberfläche: `src/lib/texts/`. Kern: `src/lib/formula/` (Formeln lesen,
auswerten und setzen), `src/lib/convolution/` (die Faltung),
`src/components/plot/`. Wie der Code aufgebaut ist: `src/NOTES.md`.

## Entwicklung

Gebraucht wird nur [Bun](https://bun.com) ab 1.5.

```bash
bun install
bunx playwright install chromium webkit   # einmalig, für die Tests
bun dev           # Entwicklungsserver, http://localhost:3000
bun run test      # Vitest, mit und ohne Browser; einmal: bun run test --run
bun lint          # Regeln prüfen
bun fmt           # formatieren
bun run build     # prüft die Typen, baut nach dist/client/ (Unterverzeichnis: BASE_PATH=/faltung/ bun run build)
bun run test:e2e  # Playwright; baut dafür selbst, zum Ausliefern danach neu bauen
bun icons         # App-Symbole (PNG) aus public/logo.svg
```

`bun test` und `bun build` ohne `run` sind Buns eigene Befehle, nicht die des
Projekts.

`bun install` richtet einen Git-Hook ein, der bei jedem Commit die Patch-Version
erhöht (`scripts/bump-version.mjs`); sie steht in den Einstellungen unter
„Über“. Überspringen: `SKIP_VERSION_BUMP=1` oder `--no-verify`. Eine von Hand
geänderte Version bleibt.

`bun scripts/og/card.mjs` zeichnet die Bilder für GitHub nach dem
OhmTools-Design: das Banner oben in dieser Datei (`scripts/og/banner-dark.png`
und `banner-light.png`, je Farbschema eins) und das Vorschaubild
`scripts/og/social-preview.png` (1280×640, Logo, Name und ein Plot von f, g und
f ∗ g); das Vorschaubild wird von Hand in den Repository-Einstellungen unter
„Social preview“ hochgeladen.

## Deployment

Ein Release startet man auf GitHub: Actions → Release → „Run workflow“.
`current` veröffentlicht die Version aus `package.json` oder, wenn es sie schon
als Release gibt, die nächste Patch-Version; `patch`, `minor` und `major`
erhöhen sie vorher, der Workflow committet die neue Version auf `main`. Er
testet, setzt den Tag `v<version>`, baut `faltung-<tag>.zip` und das Image
`ghcr.io/ohmtools/faltung` (`<tag>`, `1.2`, `latest`) und verlinkt dann in der
Zusammenfassung des Laufs einen Release-Entwurf: dort die Beschreibung schreiben
und „Publish release“ drücken. Das Feld `notes` bleibt dort leer: es verschluckt
Zeilenumbrüche, und mit nur einer Zeile bleibt es immer beim Entwurf.
Mehrzeiliges Markdown aus einer Datei veröffentlicht der Workflow selbst als
Beschreibung: `gh workflow run release.yml -f version=minor -F notes=@notes.md`
(im Absatz keine Zeilenumbrüche, GitHub zeigt sie an). Nie mit „Draft a new
release“ auf der Releases-Seite anfangen: Releases sind unveränderlich, das ZIP
ließe sich nicht mehr anhängen. Das Image ist schon vor dem Veröffentlichen da.
Für ein Unterverzeichnis die Repository-Variable `BASE_PATH` setzen.

Das Image enthält nur `dist/client/` und
[static-web-server](https://static-web-server.net) auf Port 8080, läuft als
`nobody` und sendet alle Header selbst (CSP, COOP/COEP/CORP, Permissions-Policy,
Caching; siehe `static-web-server.toml`). Der Proxy ergänzt TLS, HSTS und
Komprimierung.

Das Image ist privat; einmalig mit einem Token mit `read:packages` anmelden:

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

Den Port auf `[::1]` lassen, der Proxy ist der einzige Zugang. Rollback: festen
Tag eintragen (`faltung:1.2.0`).

## Lizenz

BSD-3-Clause, siehe [LICENSE](LICENSE).
