import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource/alexandria/400.css'
import '@fontsource/alexandria/500.css'
import '@fontsource/alexandria/600.css'
import '@fontsource/alexandria/700.css'
import '@fontsource/alexandria/800.css'
import '@fontsource/plus-jakarta-sans/400.css'
import '@fontsource/plus-jakarta-sans/500.css'
import '@fontsource/plus-jakarta-sans/600.css'
import '@fontsource/plus-jakarta-sans/700.css'
import App from './App.jsx'
import './styles/globals.css'
import { initErrorReporting } from './lib/errorReporting'
import { initAnalytics, setAnalyticsToken, track } from './lib/analytics.js'
import { getSupabase } from './lib/supabase.js'

// A deploy can replace a chunk (or its preloads) while a tab is open. The lazy
// route loader reloads once; this catches preload failures that happen outside
// a dynamic import (e.g. CSS/modulepreload) with the same one-reload marker.
try {
  window.addEventListener('vite:preloadError', (event) => {
    let alreadyTried = true
    try {
      alreadyTried = sessionStorage.getItem('mr-chunk-reload') === '1'
      if (!alreadyTried) sessionStorage.setItem('mr-chunk-reload', '1')
    } catch { /* storage blocked — let the route boundary handle it */ }
    if (!alreadyTried) {
      event.preventDefault()
      window.location.reload()
    }
  })
} catch { /* non-browser */ }

initAnalytics({
  getToken: async () => {
    try {
      const { data } = await getSupabase().auth.getSession()
      return data?.session?.access_token || null
    } catch {
      return null
    }
  },
})
try {
  const supabase = getSupabase()
  supabase.auth.getSession()
    .then(({ data }) => setAnalyticsToken(data?.session?.access_token || null))
    .catch(() => {})
  supabase.auth.onAuthStateChange((_event, session) => {
    setAnalyticsToken(session?.access_token || null)
  })
} catch { /* misconfigured env: analytics still works anonymously */ }
initErrorReporting()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
track('app_ready', null, { ms: Math.round(performance.now()) })
