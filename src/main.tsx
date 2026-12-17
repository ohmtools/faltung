import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import './index.css'
import { followLocaleOfOtherTabs, getLocale, m } from '@/i18n'
import { keepFieldsAboveKeyboard } from '@/lib/ohmtools/keyboard'

// Screenreader und Übersetzungsangebote lesen die Sprache der Seite hier ab.
document.documentElement.lang = getLocale()
document.title = m.appTitle
followLocaleOfOtherTabs()
// Das Feld, in das getippt wird, bleibt über der Bildschirmtastatur (auf dem iPad schiebt Safari
// es nicht zuverlässig darüber, z. B. T und Bereich im Blatt des Editors)
keepFieldsAboveKeyboard()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
