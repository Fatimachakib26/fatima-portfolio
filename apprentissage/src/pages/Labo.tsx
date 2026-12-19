/** Labo IA & Finance : tous les exercices, les mini-projets et les jeux de données */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DATASETS, MINI_PROJECTS } from '@/data/labo'
import { loadAllLessons } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { useProgress } from '@/lib/progress'
import { KIND_LABEL } from '@/components/mdx/Exercise'
import { Loading, PageTitle } from '@/components/ui/ui'
import type { ExerciseKind } from '@/lib/types'

export default function Labo() {
  const { data: lessons } = useAsync(loadAllLessons, [])
  const p = useProgress()
  const [kind, setKind] = useState<ExerciseKind | 'tous'>('tous')
  const base = import.meta.env.BASE_URL

  const exercises = (lessons ?? []).flatMap((l) => l.mod.exercises.map((e) => ({ e, l })))
  const shown = exercises.filter(({ e }) => kind === 'tous' || e.kind === kind)

  return (
    <div className="space-y-12">
      <PageTitle icon="🧪" title="Labo IA & Finance" subtitle="Tous les exercices pratiques, des mini-projets pour ton portfolio et les jeux de données fictifs de la Banque Zénata (Casablanca) et de Boughaz Industrie (Tanger)." />

      <section>
        <h2 className="mb-3 text-xl font-black">✏️ Exercices ({exercises.length})</h2>
        <div className="mb-4 flex flex-wrap gap-2">
          <button className={kind === 'tous' ? 'btn-primary' : 'btn-soft'} onClick={() => setKind('tous')}>Tous</button>
          {(Object.keys(KIND_LABEL) as ExerciseKind[]).map((k) => (
            <button key={k} className={kind === k ? 'btn-primary' : 'btn-soft'} onClick={() => setKind(k)}>{KIND_LABEL[k].icon} {KIND_LABEL[k].label}</button>
          ))}
        </div>
        {!lessons ? <Loading /> : (
          <div className="card divide-y divide-line">
            {shown.map(({ e, l }) => {
              const ok = p.exercises[`${l.id}#${e.id}`]
              return (
                <div key={`${l.id}-${e.id}`} className="flex flex-wrap items-center gap-3 p-4">
                  <span className="text-xl" aria-hidden>{KIND_LABEL[e.kind].icon}</span>
                  <div className="min-w-[200px] flex-1">
                    <Link to={`/matiere/${l.subject.id}/${l.chapter.slug}#exercice-${e.id}`} className="font-bold hover:underline">{e.title}</Link>
                    <div className="text-xs text-muted">{l.subject.short} · Leçon {l.index + 1} : {l.chapter.title} · difficulté {'●'.repeat(e.level)}{'○'.repeat(4 - e.level)}</div>
                  </div>
                  {e.dataset && <a className="chip bg-menthe/40 hover:underline" href={`${base}data/${e.dataset}`} download>⬇ {e.dataset}</a>}
                  <span className={`chip ${ok ? 'bg-menthe text-[#1f4a3a]' : 'bg-ink/5 text-muted'}`}>{ok ? '✓ réussi' : 'à faire'}</span>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">🚀 Mini-projets pour ton portfolio</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {MINI_PROJECTS.map((m) => (
            <div key={m.title} className="card flex flex-col p-5">
              <h3 className="font-black">{m.title}</h3>
              <p className="mt-1 text-sm text-muted">{m.pitch}</p>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">{m.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              <p className="mt-3 text-sm"><strong>Livrable :</strong> {m.deliverable}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <a className="chip bg-menthe/40 hover:underline" href={`${base}data/${m.dataset}`} download>⬇ {m.dataset}</a>
                {m.lessons.map((sl) => <Link key={sl} to={`/matiere/ml-finance/${sl}`} className="chip bg-lavande/40 hover:underline">📖 leçon liée</Link>)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">🗂️ Jeux de données</h2>
        <p className="mb-4 text-sm text-muted">Données fictives générées par <code className="inline-code">scripts/generate_data.py</code> (graine fixe). Dans le code des leçons, on les lit avec <code className="inline-code">pd.read_csv("data/nom.csv")</code> : place le fichier dans un dossier <code className="inline-code">data/</code> à côté de ton notebook.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {DATASETS.map((d) => (
            <div key={d.file} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-black">{d.title}</h3>
                  <div className="text-xs text-muted">{d.owner} · {d.rows.toLocaleString('fr-FR')} lignes{d.target ? ` · cible : ${d.target}` : ''}</div>
                </div>
                <a className="btn-soft !text-xs" href={`${base}data/${d.file}`} download>⬇ {d.file}</a>
              </div>
              <p className="mt-2 text-sm">{d.description}</p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-bold">Colonnes ({d.columns.length})</summary>
                <ul className="mt-2 space-y-0.5">{d.columns.map(([c, desc]) => <li key={c}><code className="inline-code">{c}</code> — {desc}</li>)}</ul>
              </details>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
