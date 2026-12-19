/** Petits composants d'interface réutilisables */
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function ProgressBar({ value, color = '#C9B8F0', label }: { value: number; color?: string; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

export function Ring({ value, size = 120, color = '#7B5FC9', children }: { value: number; size?: number; color?: string; children?: ReactNode }) {
  const r = size / 2 - 10
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeOpacity={0.1} strokeWidth={11} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={11} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Fil d’Ariane" className="mb-4 flex flex-wrap items-center gap-1 text-sm text-muted">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <span aria-hidden>›</span>}
          {it.to ? <Link to={it.to} className="hover:text-ink hover:underline">{it.label}</Link> : <span className="font-bold text-ink" aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function PageTitle({ icon, title, subtitle }: { icon: string; title: string; subtitle?: string }) {
  return (
    <header className="mb-8">
      <h1 className="flex items-center gap-3 text-3xl font-black sm:text-4xl">
        <span aria-hidden>{icon}</span>
        {title}
      </h1>
      {subtitle && <p className="mt-2 max-w-3xl text-muted">{subtitle}</p>}
    </header>
  )
}

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label={label}>
      <div className="h-10 w-2/3 animate-pulse rounded-xl bg-ink/5" />
      <div className="h-40 animate-pulse rounded-xl bg-ink/5" />
      <div className="h-24 animate-pulse rounded-xl bg-ink/5" />
    </div>
  )
}

/** Accordéon simple : question + réponse dévoilée au clic */
export function Reveal({ q, children, defaultOpen = false, label = 'Voir la réponse modèle' }: { q: ReactNode; children: ReactNode; defaultOpen?: boolean; label?: string }) {
  return (
    <details className="group rounded-xl border border-line bg-surface p-4" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-start gap-3 font-bold">
        <span className="mt-0.5 text-muted transition group-open:rotate-90">›</span>
        <span className="flex-1">{q}</span>
        <span className="hidden shrink-0 text-xs font-semibold text-muted sm:inline group-open:hidden">{label}</span>
      </summary>
      <div className="mt-3 border-t border-line pt-3 pl-6 text-[0.95rem]">{children}</div>
    </details>
  )
}
