import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { applyTheme, getTheme } from './theme'
import './index.css'

// Aplica o tema salvo antes do primeiro render (evita "flash" escuro)
applyTheme(getTheme())

registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
