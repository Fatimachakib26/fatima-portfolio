/** Palette de recherche globale : ⌘K / Ctrl+K */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { lessonIndex, search, staticIndex, type SearchItem } from '@/lib/search'

const ICON: Record<SearchItem['kind'], string> = {
  Matière: '📚', Leçon: '📖', Chapitre: '🗂️', Formule: '🧮', Glossaire: '🔤', Exercice: '✏️', Entretien: '🎯', Page: '🧭',
}

export function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [extra, setExtra] = useState<SearchItem[]>([])
  const [sel, setSel] = useState(0)
  const nav = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const base = useMemo(staticIndex, [])

  useEffect(() => {
    if (!open) return
    setQ('')
    setSel(0)
    setTimeout(() => inputRef.current?.focus(), 10)
    lessonIndex().then(setExtra).catch(() => {})
  }, [open])

  const results = useMemo(() => search([...base, ...extra], q), [base, extra, q])

  if (!open) return null
  const go = (it: SearchItem) => {
    onClose()
    nav(it.to)
  }
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-3 pt-[10vh] backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label="Recherche globale">
      <div className="card w-full max-w-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <span aria-hidden>🔎</span>
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0) }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
              if (e.key === 'Enter' && results[sel]) go(results[sel])
            }}
            placeholder="Chercher une notion, une formule, un exercice… (ex. « AUC », « WACC », « SHAP »)"
            className="w-full bg-transparent py-4 outline-none"
            aria-label="Rechercher"
          />
          <kbd className="rounded-md border border-line px-1.5 text-xs text-muted">Échap</kbd>
        </div>
        <ul className="max-h-[60vh] overflow-y-auto scroll-thin p-2">
          {q && results.length === 0 && <li className="p-4 text-center text-muted">Aucun résultat pour « {q} ».</li>}
          {!q && <li className="p-4 text-sm text-muted">Tape quelques lettres. Les flèches ↑ ↓ pour naviguer, Entrée pour ouvrir.</li>}
          {results.map((it, i) => (
            <li key={`${it.kind}-${it.title}-${i}`}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(it)} className={`flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left ${i === sel ? 'bg-lavande/25' : ''}`}>
                <span className="mt-0.5" aria-hidden>{ICON[it.kind]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{it.title}</span>
                  {it.detail && <span className="block truncate text-xs text-muted">{it.kind} · {it.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
