import { useState, useEffect } from 'react'
import { Sun, Moon } from 'lucide-react'

function getInitialTheme() {
  const stored = localStorage.getItem('mr-theme')
  if (stored) return stored === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function applyTheme(dark) {
  if (dark) {
    document.documentElement.setAttribute('data-theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
}

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => {
    try { return getInitialTheme() } catch { return false }
  })

  // Apply on mount + whenever dark changes
  useEffect(() => {
    applyTheme(dark)
    localStorage.setItem('mr-theme', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <button
      onClick={() => setDark(d => !d)}
      title={dark ? 'Light mode' : 'Dark mode'}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="mr-floating-ctrl"
      style={{ bottom: 64 }}
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}
