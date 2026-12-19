/**
 * Encadré « Formule » : KaTeX centré et chaque variable expliquée.
 * <Formule id="logit" /> va chercher la formule dans l'export `formulas` de la leçon.
 */
import { tex } from '@/lib/richtext'
import { Rich } from '@/lib/richtext'
import type { FormulaSpec } from '@/lib/types'
import { useLesson } from './LessonContext'

export function FormulaCard({ f, compact = false }: { f: FormulaSpec; compact?: boolean }) {
  return (
    <aside className={`rounded-2xl border-l-[6px] border-lavande pastel ${compact ? 'p-4' : 'my-5 p-5'}`} style={{ ['--c' as string]: '#C9B8F066' }}>
      <div className="mb-1 flex items-center gap-2 text-sm font-black uppercase tracking-wide">
        <span aria-hidden>🧮</span> Formule <span className="normal-case tracking-normal font-extrabold text-base">· {f.name}</span>
      </div>
      <div className="overflow-x-auto scroll-thin py-2 text-center text-lg" dangerouslySetInnerHTML={{ __html: tex(f.tex, true) }} />
      {f.vars.length > 0 && (
        <dl className="mt-1 grid gap-x-3 gap-y-1 text-sm" style={{ gridTemplateColumns: 'auto 1fr' }}>
          {f.vars.map(([sym, desc]) => (
            <div key={sym} className="contents">
              <dt className="text-right font-bold" dangerouslySetInnerHTML={{ __html: tex(sym) }} />
              <dd className="text-muted">
                <Rich text={desc} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {f.note && (
        <p className="mt-2 text-sm">
          <Rich text={f.note} />
        </p>
      )}
    </aside>
  )
}

export function Formule({ id }: { id: string }) {
  const lesson = useLesson()
  const f = lesson?.mod.formulas.find((x) => x.id === id)
  if (!f) return <p className="text-red-600">Formule « {id} » introuvable dans l’export formulas.</p>
  return <FormulaCard f={f} />
}
