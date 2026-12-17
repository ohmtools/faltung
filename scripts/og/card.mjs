// Vorschaubild und Banner für GitHub nach dem OhmTools-Design (specs/icons.md, „Link preview“
// und „Banner“): der Grund, ein 8 px hoher roter Streifen oben, das Logo (`public/logo.svg`), der
// Name in Geist halbfett, der Untertitel und ein Plot wie im Animator (f blau, g orange, die
// Produktfläche violett schraffiert, das Ergebnis in der Textfarbe, der Rest dünn, der Abspielkopf
// rot). Schreibt das SVG jedes Bilds neben dieses Skript und rendert es mit `web-shot` (Headless
// Chromium):
// - `social-preview.png`: 1280×640, OLED-Schwarz; wird von Hand in den
//   Repository-Einstellungen unter „Social preview“ hochgeladen.
// - `banner-dark.png`, `banner-light.png`: der Kopf von `README.md`, 1280×400 in doppelter
//   Größe, je Farbschema eins (`<picture>`): eine Karte mit runden Ecken und dem Rand des Themas.
// Von Hand nach einer Änderung am Design: `node scripts/og/card.mjs`, die PNGs committen.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const here = import.meta.dirname
const root = path.resolve(here, '../..')
const font = path.relative(
  here,
  path.join(root, 'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'),
)

// Die Farben des Themas (`src/styles/ohmtools.css`).
const themes = {
  dark: {
    ground: '#000000',
    border: '#1F1F1F',
    text: '#FAFAFA',
    muted: '#A3A3A3',
    ring: '#525252',
    shadow: 0.32,
    f: '#2563EB',
    g: '#F97316',
    area: ['#25104D', '#7C3AED'],
  },
  light: {
    ground: '#FFFFFF',
    border: '#E5E5E5',
    text: '#0A0A0A',
    muted: '#737373',
    ring: '#A3A3A3',
    shadow: 0.14,
    f: '#3B82F6',
    g: '#EA580C',
    area: ['#F5F3FF', '#8B5CF6'],
  },
}

// Das Logo, beschnitten wie im Header (`Logo`): auf hellem Grund wird die Tinte dunkel und der
// Schatten schwächer, wie bei allen Zeichen des Designs.
const logo = fs.readFileSync(path.join(root, 'public', 'logo.svg'), 'utf8')
function glyph(t, x, y, size) {
  let svg = logo.replace(/viewBox="[^"]*" width="512" height="512"/, 'viewBox="78 84 356 356"')
  if (t === themes.light) {
    svg = svg
      .replace('stop-color="#FFFFFF"/><stop offset="1" stop-color="#DBDBDB"', 'stop-color="#333333"/><stop offset="1" stop-color="#0A0A0A"')
      .replace('opacity="0.32"', `opacity="${t.shadow}"`)
  }
  const href = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  return `<image x="${x}" y="${y}" width="${size}" height="${size}" href="${href}"/>`
}

// f = rect auf [0, 1], g ebenso; zum Zeitpunkt t = 1,4 liegt g(t − τ) auf [0,4; 1,4], die
// Produktfläche auf [0,4; 1]. Das Ergebnis ist das Dreieck über [0, 2], berechnet bis t.
function plot(t, box) {
  const [from, to] = [-0.5, 2.4]
  const T = 1.4
  const x = (tau) => box.x + ((tau - from) / (to - from)) * box.w
  const base = box.y + box.h - 24
  const unit = (box.h - 24) * 0.42
  const peak = (box.h - 24) * 0.86
  const y = (v) => base - v * unit
  const r = (v) => base - v * peak
  const out = []
  for (const v of [0, 0.5, 1]) {
    out.push(`<line x1="${box.x}" x2="${box.x + box.w}" y1="${base - v * peak}" y2="${base - v * peak}" stroke="${t.border}" stroke-width="2"/>`)
  }
  // Ergebnis: der noch nicht berechnete Rest dünn
  out.push(`<path d="M${x(1)} ${r(1)}L${x(2)} ${base}H${x(to)}" fill="none" stroke="${t.ring}" stroke-width="2"/>`)
  // Produktfläche mit Schraffur
  out.push(`<defs><pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="14" stroke="${t.area[1]}" stroke-width="3"/></pattern></defs>`)
  out.push(`<rect x="${x(T - 1)}" y="${y(1)}" width="${x(1) - x(T - 1)}" height="${base - y(1)}" fill="${t.area[0]}"/>`)
  out.push(`<rect x="${x(T - 1)}" y="${y(1)}" width="${x(1) - x(T - 1)}" height="${base - y(1)}" fill="url(#hatch)"/>`)
  // f und g(t − τ)
  out.push(`<path d="M${x(from)} ${base}H${x(0)}V${y(1)}H${x(1)}V${base}H${x(to)}" fill="none" stroke="${t.f}" stroke-width="4" stroke-linejoin="round"/>`)
  out.push(`<path d="M${x(T - 1)} ${base}V${y(1)}H${x(T)}V${base}" fill="none" stroke="${t.g}" stroke-width="4" stroke-linejoin="round"/>`)
  // Ergebnis bis t
  out.push(`<path d="M${x(from)} ${base}H${x(0)}L${x(1)} ${r(1)}L${x(T)} ${r(2 - T)}" fill="none" stroke="${t.text}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`)
  // Abspielkopf
  out.push(`<line x1="${x(T)}" x2="${x(T)}" y1="${box.y + 6}" y2="${base + 12}" stroke="#DC2626" stroke-width="3"/>`)
  out.push(`<circle cx="${x(T)}" cy="${box.y + 6}" r="7" fill="#DC2626"/>`)
  // Beschriftung
  const label = (lx, ly, fill, value, anchor = 'start') =>
    `<text x="${lx}" y="${ly}" font-size="24" font-style="italic" font-weight="500" fill="${fill}" text-anchor="${anchor}">${value}</text>`
  out.push(label(x(0) - 10, y(1) - 12, t.f, 'f', 'end'))
  out.push(label(x(T) + 12, y(1) + 30, t.g, 'g'))
  out.push(label(x(1) - 16, r(1) - 2, t.text, 'f ∗ g', 'end'))
  out.push(label(x(T) + 12, box.y + 28, t.muted, 't'))
  return out.join('\n  ')
}

// Wohin was kommt: das Vorschaubild mit 1280×640, das Banner mit 1280×400.
const layouts = {
  card: { glyph: [104, 77, 112], name: [232, 157, 60], art: { x: 668, y: 117, w: 500, h: 406 } },
  banner: { glyph: [56, 56, 96], name: [168, 124, 52], art: { x: 704, y: 56, w: 508, h: 296 } },
}

// lines: [y, Größe, Stärke, 'text' | 'muted', Text]
function card({ size: [width, height], theme, layout, lines }) {
  const t = themes[theme]
  const l = layouts[layout]
  const banner = layout === 'banner'
  const text = lines
    .map(
      ([y, size, weight, colour, value]) =>
        `<text x="${l.glyph[0] + 8}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${t[colour]}">${value}</text>`,
    )
    .join('\n  ')
  // Ein Banner ist eine Karte für sich: runde Ecken, der Rand des Themas.
  const ground = banner
    ? `<clipPath id="card"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="24"/></clipPath>
  <g clip-path="url(#card)"><rect width="${width}" height="${height}" fill="${t.ground}"/><rect width="${width}" height="8" fill="#DC2626"/></g>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="24" fill="none" stroke="${t.border}" stroke-width="2"/>`
    : `<rect width="${width}" height="${height}" fill="${t.ground}"/>
  <rect width="${width}" height="8" fill="#DC2626"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <style>
      @font-face { font-family: Geist; src: url("${font}") format("woff2"); font-weight: 100 900; }
      text { font-family: Geist, sans-serif; letter-spacing: -0.01em; }
    </style>
  </defs>
  ${ground}
  ${glyph(t, ...l.glyph)}
  <text x="${l.name[0]}" y="${l.name[1]}" font-size="${l.name[2]}" font-weight="600" fill="${t.text}">Faltung</text>
  ${text}
  ${plot(t, l.art)}
</svg>
`
}

const bannerLines = [
  [222, 34, 600, 'text', 'Faltung zweier Funktionen,'],
  [266, 34, 600, 'text', 'Schritt für Schritt animiert'],
  [328, 22, 500, 'muted', 'Läuft im Browser, auch offline, auf Deutsch und Englisch'],
]
// Doppelte Größe: scharf auf Bildschirmen mit hoher Dichte.
const double = (svg) => svg.replace('width="1280" height="400"', 'width="2560" height="800"')

// [SVG, Größe, PNG]
const cards = {
  'social-preview': [
    card({
      size: [1280, 640],
      theme: 'dark',
      layout: 'card',
      lines: [
        [355, 46, 600, 'text', 'Faltung zweier'],
        [413, 46, 600, 'text', 'Funktionen,'],
        [471, 46, 600, 'text', 'Schritt für Schritt'],
        [545, 26, 500, 'muted', 'github.com/ohmtools/faltung'],
      ],
    }),
    '1280x640',
  ],
  'banner-dark': [double(card({ size: [1280, 400], theme: 'dark', layout: 'banner', lines: bannerLines })), '2560x800'],
  'banner-light': [double(card({ size: [1280, 400], theme: 'light', layout: 'banner', lines: bannerLines })), '2560x800'],
}

for (const [name, [svg, size]] of Object.entries(cards)) {
  const source = path.join(here, `${name}.svg`)
  fs.writeFileSync(source, svg)
  execFileSync('web-shot', ['-t', '-s', size, source, path.join(here, `${name}.png`)], { stdio: 'inherit' })
}
