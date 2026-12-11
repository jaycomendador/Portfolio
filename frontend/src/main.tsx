import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './projects.css'
import './certificates.css'
import './dashboard.css'
import './theme-overrides.css'
import App from './App'
import Dashboard from './components/Dashboard'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {window.location.pathname.replace(/\/+$/, '').startsWith('/dashboard') ? <Dashboard /> : <App />}
  </StrictMode>,
)
