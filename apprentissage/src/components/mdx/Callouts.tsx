/**
 * Encadrés pédagogiques et surligneur.
 * Usage MDX : <Definition title="Probabilité de défaut">…</Definition>
 */
import type { ReactNode } from 'react'

type Kind = 'definition' | 'formule' | 'enclair' | 'piege' | 'entretien' | 'retenir' | 'python'

const STYLES: Record<Kind, { icon: string; label: string; color: string }> = {
  definition: { icon: '📘', label: 'Définition', color: '#A8D8F0' },
  formule: { icon: '🧮', label: 'Formule', color: '#C9B8F0' },
  enclair: { icon: '💡', label: 'En clair', color: '#FCE7A0' },
  piege: { icon: '⚠️', label: 'Piège', color: '#FFC8A8' },
  entretien: { icon: '🎯', label: 'Entretien', color: '#F4B8C8' },
  retenir: { icon: '✅', label: 'À retenir', color: '#A8E6CF' },
  python: { icon: '🐍', label: 'En Python', color: '#A8E6CF' },
}

export function Callout({ kind, title, children }: { kind: Kind; title?: string; children: ReactNode }) {
  const s = STYLES[kind]
  return (
    <aside
      className="my-5 rounded-2xl border-l-[6px] p-4 sm:p-5 pastel"
      style={{ ['--c' as string]: s.color + '66', borderColor: s.color }}
      role="note"
    >
      <div className="mb-2 flex items-center gap-2 text-sm font-black uppercase tracking-wide">
        <span aria-hidden>{s.icon}</span>
        <span>{s.label}</span>
        {title && <span className="normal-case tracking-normal font-extrabold text-base">· {title}</span>}
      </div>
      <div className="callout">{children}</div>
    </aside>
  )
}

type P = { title?: string; children: ReactNode }
export const Definition = (p: P) => <Callout kind="definition" {...p} />
export const EnClair = (p: P) => <Callout kind="enclair" {...p} />
export const Piege = (p: P) => <Callout kind="piege" {...p} />
export const Entretien = (p: P) => <Callout kind="entretien" {...p} />
export const ARetenir = (p: P) => <Callout kind="retenir" {...p} />
export const EnPython = (p: P) => <Callout kind="python" {...p} />
export const FormuleLibre = (p: P) => <Callout kind="formule" {...p} />

const HL: Record<string, string> = {
  jaune: '#FCE7A0', menthe: '#A8E6CF', rose: '#F4B8C8', lavande: '#C9B8F0', ciel: '#A8D8F0', peche: '#FFC8A8',
}

/** Surligneur façon Stabilo : <Highlight>texte</Highlight> ou <Highlight color="rose"> */
export function Highlight({ children, color = 'jaune' }: { children: ReactNode; color?: keyof typeof HL | string }) {
  return (
    <mark className="stabilo bg-transparent text-inherit" style={{ ['--hl' as string]: HL[color] ?? color }}>
      {children}
    </mark>
  )
}
