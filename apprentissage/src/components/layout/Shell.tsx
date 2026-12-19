/** Structure de page : barre latérale (ordinateur), barre du haut + tiroir (mobile), recherche ⌘K */
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BLOCKS, SUBJECTS } from '@/data/curriculum'
import { useTheme } from '@/lib/theme'
import { SearchPalette } from './SearchPalette'
import { streak, useProgress } from '@/lib/progress'

const NAV = [
  { to: '/', label: 'Tableau de bord', icon: '🏠' },
  { to: '/revision', label: 'Révision', icon: '🔁' },
  { to: '/formulaire', label: 'Formulaire', icon: '🧮' },
  { to: '/glossaire', label: 'Glossaire', icon: '🔤' },
  { to: '/labo', label: 'Labo IA & Finance', icon: '🧪' },
  { to: '/entretiens', label: 'Entretiens', icon: '🎯' },
]

export function Shell({ children }: { children: ReactNode }) {
  const { dark, toggle } = useTheme()
  const [searchOpen, setSearchOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  const p = useProgress()

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  // ferme le tiroir et remonte en haut à chaque changement de page (sauf ancre)
  useEffect(() => {
    setDrawer(false)
    if (!loc.hash) window.scrollTo({ top: 0 })
  }, [loc.pathname, loc.hash])

  const nav = (
    <nav className="flex flex-col gap-1 text-sm" aria-label="Navigation principale">
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 font-bold transition ${isActive ? 'bg-lavande/40' : 'hover:bg-ink/5'}`}>
          <span aria-hidden>{n.icon}</span>
          {n.label}
        </NavLink>
      ))}
      <div className="mt-5 mb-1 px-3 text-xs font-black uppercase tracking-wider text-muted">Matières</div>
      {(Object.keys(BLOCKS) as (keyof typeof BLOCKS)[]).map((b) => (
        <details key={b} className="group" open={SUBJECTS.some((s) => s.block === b && loc.pathname.startsWith(`/matiere/${s.id}`))}>
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-1.5 font-bold hover:bg-ink/5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: BLOCKS[b].color }} />
            <span className="flex-1">{BLOCKS[b].short}</span>
            <span className="text-muted transition group-open:rotate-90">›</span>
          </summary>
          <div className="ml-4 mt-1 flex flex-col border-l border-line pl-2">
            {SUBJECTS.filter((s) => s.block === b).map((s) => (
              <NavLink key={s.id} to={`/matiere/${s.id}`} className={({ isActive }) => `truncate rounded-lg px-2 py-1 text-[13px] ${isActive ? 'bg-ink/5 font-bold' : 'hover:bg-ink/5'}`}>
                {s.num}. {s.short}
              </NavLink>
            ))}
          </div>
        </details>
      ))}
    </nav>
  )

  const brand = (
    <NavLink to="/" className="flex items-center gap-2.5">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-9 w-9" />
      <span className="leading-tight">
        <span className="block text-[15px] font-black">Finance × IA</span>
        <span className="block text-xs text-muted">Parcours de Fatima Zahrae</span>
      </span>
    </NavLink>
  )

  const tools = (
    <div className="flex items-center gap-1.5">
      <button onClick={() => setSearchOpen(true)} className="btn-soft !px-3" aria-label="Recherche globale (Ctrl+K)">
        🔎 <span className="hidden sm:inline text-muted font-semibold">Rechercher</span>
        <kbd className="hidden md:inline rounded border border-line px-1 text-[10px] text-muted">⌘K</kbd>
      </button>
      <button onClick={toggle} className="btn-soft !px-3" aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'} title="Mode clair / sombre">
        {dark ? '☀️' : '🌙'}
      </button>
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* Barre latérale ordinateur */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-5 overflow-y-auto scroll-thin border-r border-line bg-surface/60 p-4 backdrop-blur lg:flex">
        {brand}
        <div className="rounded-xl bg-beurre/40 dark:bg-beurre/10 px-3 py-2 text-sm font-bold">🔥 Série : {streak(p.days)} jour{streak(p.days) > 1 ? 's' : ''}</div>
        {nav}
      </aside>

      {/* Barre du haut */}
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-line bg-bg/85 px-3 py-2.5 backdrop-blur lg:ml-64 lg:px-8">
        <button className="btn-soft !px-3 lg:hidden" onClick={() => setDrawer(true)} aria-label="Ouvrir le menu">☰</button>
        <div className="lg:hidden">{brand}</div>
        <div className="ml-auto">{tools}</div>
      </header>

      {/* Tiroir mobile */}
      {drawer && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setDrawer(false)}>
          <aside className="h-full w-72 max-w-[85vw] overflow-y-auto bg-bg p-4 shadow-douxlg" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">{brand}<button className="btn-soft !px-3" onClick={() => setDrawer(false)} aria-label="Fermer le menu">✕</button></div>
            {nav}
          </aside>
        </div>
      )}

      <main className="lg:ml-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
