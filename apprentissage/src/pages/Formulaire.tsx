/** Formulaire : toutes les formules (référence + leçons rédigées), avec recherche */
import { useMemo, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { BASE_FORMULAS } from '@/data/formulas'
import { SUBJECTS } from '@/data/curriculum'
import { loadAllLessons } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { norm } from '@/lib/format'
import { FormulaCard } from '@/components/mdx/Formula'
import { PageTitle } from '@/components/ui/ui'
import type { FormulaSpec } from '@/lib/types'

export default function Formulaire() {
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const { data: lessons } = useAsync(loadAllLessons, [])

  const all = useMemo(() => {
    const rows: { f: FormulaSpec; subjectId: string; where: string; to?: string }[] = BASE_FORMULAS.map((f) => ({ f, subjectId: f.subjectId, where: f.subject }))
    for (const l of lessons ?? []) for (const f of l.mod.formulas) rows.push({ f, subjectId: l.subject.id, where: `Leçon : ${l.chapter.title}`, to: `/matiere/${l.subject.id}/${l.chapter.slug}#formules` })
    return rows
  }, [lessons])

  const filtered = all.filter(({ f, where }) => {
    const words = norm(q).split(/\s+/).filter(Boolean)
    const hay = norm(`${f.name} ${where} ${f.tex} ${f.vars.map((v) => v[1]).join(' ')} ${f.note ?? ''}`)
    return words.every((w) => hay.includes(w))
  })

  return (
    <div>
      <PageTitle icon="🧮" title="Formulaire" subtitle={`${all.length} formules, de la valeur temps de l’argent au machine learning. Chaque variable est expliquée.`} />
      <input className="input mb-8 max-w-xl" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher : VAN, logit, AUC, WACC, duration…" aria-label="Rechercher une formule" />
      {SUBJECTS.map((s) => {
        const rows = filtered.filter((r) => r.subjectId === s.id)
        if (!rows.length) return null
        return (
          <section key={s.id} className="mb-10">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-black"><span aria-hidden>{s.emoji}</span> {s.num}. {s.short}</h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {rows.map(({ f, where, to }) => (
                <div key={`${where}-${f.id}`} className="flex min-w-0 flex-col">
                  <FormulaCard f={f} compact />
                  <div className="mt-1 px-2 text-xs text-muted">{to ? <Link to={to} className="hover:underline">{where} →</Link> : where}</div>
                </div>
              ))}
            </div>
          </section>
        )
      })}
      {filtered.length === 0 && <p className="text-muted">Aucune formule ne correspond à « {q} ».</p>}
    </div>
  )
}
