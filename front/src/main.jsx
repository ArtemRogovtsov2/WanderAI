import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const rootEl = document.getElementById('root')
if (!rootEl) {
  throw new Error('Элемент #root не найден. Откройте приложение через dev-сервер (npm run dev), а не файл index.html напрямую.')
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
