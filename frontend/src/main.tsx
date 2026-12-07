/* eslint-disable react-refresh/only-export-components */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './certificates.css'
import App from './App'

// Portfolio information is now hardcoded. Clear the retired dashboard and
// browser-cached portfolio data, then send old dashboard links to the site.
sessionStorage.removeItem('portfolio-dashboard')
localStorage.removeItem('portfolio-dashboard-page')
localStorage.removeItem('portfolio-dashboard-theme')
localStorage.removeItem('portfolio-content')
localStorage.removeItem('portfolio-projects')
localStorage.removeItem('portfolio-certificates')
localStorage.removeItem('portfolio-client-count-adjusted')
if (window.location.pathname === '/dashboard') {
  window.history.replaceState({}, '', '/')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
