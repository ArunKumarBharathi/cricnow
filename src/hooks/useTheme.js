import { useCallback, useEffect, useState } from 'react'

const KEY = 'cricnow:theme'

/** Whatever the pre-paint script in index.html already decided. */
function current() {
  if (typeof document === 'undefined') return 'dark'
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
}

/**
 * Light/dark theme, persisted per viewer.
 *
 * The initial value is set before first paint by the inline script in
 * index.html, so this hook only reads it back and writes changes — doing the
 * initial read here would flash the wrong theme on load.
 */
export function useTheme() {
  const [theme, setTheme] = useState(current)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      // Private mode or blocked storage: the theme still applies this session.
    }
  }, [theme])

  // Follow the OS only while the viewer has not chosen for themselves.
  useEffect(() => {
    let stored = null
    try {
      stored = localStorage.getItem(KEY)
    } catch {
      stored = null
    }
    if (stored) return undefined

    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = (e) => setTheme(e.matches ? 'light' : 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggle = useCallback(() => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }, [])

  return { theme, toggle }
}
