import { useEffect, useState } from 'react'

/** Mode clair / sombre, mémorisé dans le localStorage */
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('fz-theme', dark ? 'dark' : 'light') } catch { /* stockage indisponible */ }
    window.dispatchEvent(new CustomEvent('fz-theme', { detail: dark }))
  }, [dark])
  return { dark, toggle: () => setDark((d) => !d) }
}

/** Pour les composants qui doivent se redessiner au changement de thème (Mermaid) */
export function useIsDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const h = (e: Event) => setDark((e as CustomEvent<boolean>).detail)
    window.addEventListener('fz-theme', h)
    return () => window.removeEventListener('fz-theme', h)
  }, [])
  return dark
}
