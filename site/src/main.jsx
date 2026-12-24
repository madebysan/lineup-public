import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './lineup.css'
import App from './App.jsx'
import { reloadOnce } from './lib/reloadPage.js'

window.addEventListener('vite:preloadError', () => reloadOnce(import.meta.url))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
