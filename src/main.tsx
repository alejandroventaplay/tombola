import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/anton/latin-400.css'
import '@fontsource/overpass/latin-400.css'
import '@fontsource/overpass/latin-600.css'
import '@fontsource/overpass/latin-800.css'
import './styles/global.css'
import App from './App'
import Control from './Control'

/** /control = control remoto del animador; cualquier otra ruta = la pantalla grande. */
const esControl = location.pathname.replace(/\/+$/, '') === '/control'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {esControl ? <Control /> : <App />}
  </StrictMode>,
)
