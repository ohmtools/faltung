# Faltung – Hinweise für Claude Code

Was die App ist, wie sie gebaut und ausgeliefert wird: `README.md`.

## Design

Gehört zur OhmTools-Familie: https://github.com/ohmtools/design, Regeln in dessen
DESIGN.md. Von dort kommt nur, was alle Projekte teilen: das Farbschema (Farben nur
über dessen Tokens, Rot `accent-red` als Markenfarbe), die geteilten Komponenten für
alles, was sich öffnet, schließt und navigiert, das Abstandsraster, die drei Schriftgrößen,
keine Großbuchstaben, keine scharfen Ecken und das Logo. Das eigene Aussehen dieser App (Flächen, Diagramme) steht in `DESIGN.md`
hier und wird hier entschieden. Vor jeder sichtbaren Änderung beide lesen.

- `src/index.css` ist die Vorlage aus `shadcn/index.css` des Design-Repos: sie importiert
  `src/styles/ohmtools.css` (das ganze CSS des Designs) und fügt nur Eigenes an (`font-math`).
  `components.json`, `src/styles/`, `src/components/ohmtools/`, `src/lib/ohmtools/` und
  `src/components/ui/` (bis auf `slider` und `table`, die es im Design nicht gibt) sind Kopien
  aus dem Design-Repo (`npx --yes github:ohmtools/design add <name>…`, erste Zeile nennt die
  Quelle); nie hier bearbeiten, eine Änderung kommt zuerst ins Design, dann `add --force`. Die CI
  prüft sie mit `ohmtools-design check`, oxlint lässt sie aus. Eine neue shadcn-Komponente, die das
  Design nicht hat: `shadcn add`, dann die Handanpassungen aus
  `shadcn/NOTES.md` des Design-Repos.
- Die Oberfläche besteht aus den Elementgruppen des Designs (DESIGN.md, „Which group“), nie aus
  einzelnen Elementen: `AppShell` außen (Header mit Logo und Name, Aktionen rechts, Einstellungen
  zuletzt; die eine `<h1>` `sr-only`; Toaster, sein Name per `toasterLabel`, und Farbschema). Die drei Seiten Animator, Anleitung,
  Eigenschaften (`src/lib/pages.ts`) sind `Views`: ab `compact:` Tabs im Header, auf dem Telefon in
  der Leiste unten. Was auf dem Telefon über den Tabs in dieser Leiste steht (Bedienleiste des
  Animators, Zurück/Weiter der Anleitung), kommt per `ViewControls narrow` hinein (`-order-1`, damit
  es über den Tabs steht); ab `compact:` steht es unten in der Seite. Die Leiste meldet ihre Höhe
  selbst, Toasts (`toast` aus `@/lib/ohmtools/toast`) stehen darüber. Einstellungen sind `Area`
  mit `useArea()` (`src/components/settings.tsx`: Allgemein, Über): breit (`wide:`) ein Dialog,
  sonst eine Seite mit der Liste der Abschnitte, die auch „Zurück“ im Browser schließt (das Design
  legt dafür Verlaufseinträge an; die App schreibt ihren Stand nur mit `replaceState` in die
  Adresse). Stufen im Script mit `useStep()`; `lg:` (nur die
  Breite, `LG_QUERY` in `src/lib/layout.ts`) bleibt, wo nur die Breite zählt. Seitenabstand des
  Inhalts `GUTTER` (16 px, ab `compact:` 24 px, mindestens die Safe Area).
- Jede Stufe ist eine Ansicht hoch, die Seite scrollt nie. Jeder Bereich, der scrollt (auch
  waagrecht), ist `relative` (DESIGN.md, „App shell“).
- Schrift: Grundgröße 14 px (`AppShell` setzt `text-sm`, DESIGN.md, „Type“), Überschriften
  16 px, Hinweise und Werte in der Leiste 12 px.
- Animator: die Formeln sind `PageEditor` (Bearbeiten in der Seite). Ab `lg:` passt er in die
  Seite: die Formelzeile über dem Plot (f, Tauschen, g, T, Bereich, Funktionsreferenz als
  `Popup kind="popover"`), Beispiele als Menü im Header; darunter die Bedienleiste mit Zeitleiste
  (Ergebnis als kleine Kurve) und Geschwindigkeit (`Popup kind="select"`). Unter `lg:` steht über
  dem Plot, was f und g sind, mit „Bearbeiten“: der Editor (`FormulaEditor`, mit Bausteinen,
  Beispielen und der Funktionsreferenz zum Aufklappen, `Expand`) öffnet auf dem Telefon als Drawer,
  sonst als Blatt von rechts. Bausteine, weil Telefontastaturen Klammern nicht auf der ersten Ebene
  haben. Was er ändert, gilt sofort; Wegwischen, Tippen daneben und Esc
  schließen ihn. Beim Drehen bleibt er mit Fokus und Text offen; wird es breit genug für die
  Formelzeile, ist er zu und öffnet sich nur wieder mit seinem Knopf.
- Anleitung (`src/components/guide.tsx`): breit (`wide:`) links die Schritte mit Text und Hinweis,
  rechts Vorschaubilder, Plot, Ergebnis und Regler (niedrig, `short:`, ohne Vorschaubilder und mit
  flacherem Ergebnis: breit gilt in jeder Höhe); sonst ein Schritt auf einmal (Text und Hinweis
  darunter) mit Zurück/Weiter unten. Das Beispiel ist ein Menü (`ExamplesMenu`, `Popup
  kind="menu"`, das gewählte mit Haken): ab `compact:` im Header, auf dem Telefon als Knopf oben in
  der Anleitung, der einen Drawer mit der Liste öffnet.
- Plot (`src/lib/plot.ts`): f in `--kind-ue-border` (blau), g in
  `--kind-pr-border` (orange), die Produktfläche in `--kind-s` mit
  Schraffur in `--kind-s-border` (violett wie im Logo), das Ergebnis in
  `--foreground`, der noch nicht berechnete Rest dünn in `--ring`, der
  Abspielkopf in `--accent-red` mit Punkt oben. Die Zuordnung steht als Strich
  vor f und g (`src/components/swatch.tsx`). Alle Linien durchgezogen: gestrichelte, die sich
  bewegen, verwirren. Zahlen an der x-Achse in T, an der y-Achse links für f und g,
  rechts für das Ergebnis in T, mit dem Dezimalzeichen der Sprache. Der Wertebereich
  endet knapp über dem Größten und bei 0, solange nichts negativ ist. t liegt in `Playhead`, einem
  Store außerhalb von React: nur Canvas, Zeitleiste und Werte abonnieren ihn, die App rendert
  nicht 60-mal pro Sekunde neu.
- Bewegung mit halber Geschwindigkeit (DESIGN.md, „Motion“): 560 ms herein, 400 ms hinaus,
  shadcns Popups 200 ms, eine Kurve `cubic-bezier(0.2, 0, 0, 1)` (in Script `ease` aus
  `@/lib/ohmtools/motion`), der Durchlauf bei 1× 12 s. Seitenwechsel bringen die Gruppen mit
  (`Views`: die neue Seite von der Seite ihres Tabs; Seiten der Einstellungen von rechts); ein
  Wechsel aus dem Code (zum Animator öffnen) nimmt `transition('view-previous' | 'view-next', …)`.
  Gleitende Tab-Indikatoren, Sprünge von t gleiten (`Playhead.glideTo`), ein neues Ergebnis lässt
  den y-Bereich gleiten. Die Anleitung baut jeden Schritt auf (g klappt um, gleitet nach t, die
  Fläche blendet ein, das Ergebnis läuft bis t; erklärend, also 1,2 bis 2,4 s und sanft an beiden
  Enden, `easeInOut`), der Text des neuen Schritts kommt von der Seite (`slideIn`), sein Bereich
  schneidet seitlich ab (`overflow-x-hidden`). Bei `prefers-reduced-motion` nichts davon.
- Jede sichtbare Änderung bei 360 und 400 px Breite, quer (844 × 390), auf dem iPad hochkant
  (834 × 1194) und bei 1440 px prüfen, auf Deutsch und Englisch, hell und dunkel.

## Sprache und Kommentare

Regeln für alle OhmTools-Repos: https://github.com/ohmtools/design, `CONVENTIONS.md`. Kurz:

- Dokumente für Nutzer (README und Ähnliches) zuerst auf Deutsch, dazu eine englische Zweitversion:
  `README.md` und `README.en.md`, gleicher Inhalt, immer im selben Commit geändert.
- Code komplett auf Englisch: Bezeichner, Kommentare, Testnamen, Skriptausgaben, Konfiguration,
  Workflows. Ausgenommen sind Texte der Oberfläche und Namen, die außerhalb des Repos schon benutzt
  werden (Speicherschlüssel, Parameter im Link).
- Kommentare minimal: Der Code erklärt sich selbst (Namen, Typen, kleine Funktionen). Dass etwas auf
  eine bestimmte Weise gebaut ist, hält ein Test fest, dessen Name den Grund nennt. Ein Kommentar
  bleibt nur, wo beides nicht geht (Umweg um einen Browserfehler, Quelle einer Formel, Direktive),
  in ein bis zwei Zeilen.

## Arbeiten mit Agenten

Entscheidungen des Nutzers (24.12.2026) für alle OhmTools-Repos. Sie gelten auch in Modi, die mehr
Gründlichkeit verlangen (Ultracode).

- **Nichts doppelt prüfen.** Ein Agent bekommt eine Aufgabe, löst sie, stellt selbst sicher, dass sie
  gelöst ist, und ist fertig. Kein zweiter Agent prüft seine Arbeit. Ist alles beisammen, folgt eine
  Gesamtprüfung; was sie findet, wird auf demselben Weg zu neuen Aufgaben.
- **Nichts doppelt vergeben.** Aufgaben vor dem Start nach Ursache und Datei sortieren, damit nie
  zwei Agenten an derselben Sache arbeiten.
- **Nur so viele Agenten, wie der Rechner trägt.** Vorher Kerne und Speicher ansehen (`nproc`,
  `free -g`). Mit Browser oder Build ist das etwa ein Agent pro Kern, mehr bremsen sich nur
  gegenseitig aus.
- **Erst beheben, dann fragen.** Auch kleine Funde zählen, die App soll robust sein. Beheben, ein
  Commit pro Fund, damit der Nutzer ihn wieder entfernen kann. „Braucht eine Entscheidung“ ist nur für
  Größeres, für echte Zweifel und für das, was gegen eine Regel des Nutzers verstößt.
- Bekannt und so belassen: Prüfungen im Browser brauchen die meiste Zeit, weil jeder Agent dafür
  eigene Skripte schreibt.

## Sprachen der Oberfläche

Deutsch und Englisch nach dem Browser; der einzige Umschalter sind die Tabs in
den Einstellungen. Alle Texte stehen in
`src/messages.ts` (`en` hat denselben Typ wie `de`), Listen mit Formeln
direkt in ihrer Komponente als `{ de, en }`. Ein Sprachwechsel lädt neu
(`src/i18n.ts`). `src/lib/` bleibt ohne Texte: Formelfehler sind
`FormulaProblem`, die Oberfläche formuliert sie.
