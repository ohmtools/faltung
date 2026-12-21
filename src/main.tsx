import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App.tsx'
import './index.css'
import { followLocaleOfOtherTabs, getLocale, m } from '@/i18n'
import { keepFieldsAboveKeyboard } from '@/lib/ohmtools/keyboard'

document.documentElement.lang = getLocale()
document.title = m.appTitle
followLocaleOfOtherTabs()
keepFieldsAboveKeyboard()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
