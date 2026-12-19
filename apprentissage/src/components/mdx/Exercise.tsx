/**
 * Exercice pratique avec 2 indices progressifs, une solution détaillée et « J'ai réussi ».
 *
 * <Exercise id="ex1">
 *   <Enonce>…</Enonce>
 *   <Indice>…</Indice>
 *   <Indice>…</Indice>
 *   <Solution>…</Solution>
 * </Exercise>
 *
 * Le titre, le type, le niveau et le jeu de données viennent de l'export `exercises` de la leçon.
 */
import { Children, isValidElement, useState, type ReactNode } from 'react'
import { useLesson } from './LessonContext'
import { progress, useProgress } from '@/lib/progress'
import type { ExerciseKind } from '@/lib/types'

export const KIND_LABEL: Record<ExerciseKind, { label: string; icon: string; color: string }> = {
  calcul: { label: 'Calcul & compréhension', icon: '🧮', color: '#C9B8F0' },
  cas: { label: 'Cas pratique pro', icon: '🏦', color: '#A8D8F0' },
  python: { label: 'Python sur données', icon: '🐍', color: '#A8E6CF' },
  excel: { label: 'Excel sur données', icon: '📗', color: '#A8E6CF' },
  daf: { label: 'Explique-le à ton DAF', icon: '💼', color: '#F4B8C8' },
}

export const Enonce = ({ children }: { children: ReactNode }) => <div className="callout">{children}</div>
export const Indice = ({ children }: { children: ReactNode }) => <div className="callout">{children}</div>
export const Solution = ({ children }: { children: ReactNode }) => <div className="callout">{children}</div>

export function Exercise({ id, children }: { id: string; children: ReactNode }) {
  const lesson = useLesson()
  const meta = lesson?.mod.exercises.find((e) => e.id === id)
  const p = useProgress()
  const globalId = `${lesson?.id}#${id}`
  const done = !!p.exercises[globalId]
  const [hints, setHints] = useState(0)
  const [showSol, setShowSol] = useState(false)

  const items = Children.toArray(children).filter(isValidElement)
  const enonce = items.filter((c) => c.type === Enonce)
  const indices = items.filter((c) => c.type === Indice)
  const solution = items.filter((c) => c.type === Solution)
  const kind = meta ? KIND_LABEL[meta.kind] : KIND_LABEL.calcul
  const num = lesson ? lesson.mod.exercises.findIndex((e) => e.id === id) + 1 : 0

  return (
    <section id={`exercice-${id}`} className="card my-6 overflow-hidden scroll-mt-24">
      <header className="flex flex-wrap items-center gap-2 px-5 pt-4 pb-3 pastel" style={{ ['--c' as string]: kind.color + '55' }}>
        <span className="text-lg font-black">Exercice {num}</span>
        <span className="chip bg-surface/70">{kind.icon} {kind.label}</span>
        {meta && <span className="chip bg-surface/70" title="Difficulté">{'●'.repeat(meta.level)}{'○'.repeat(4 - meta.level)}</span>}
        {done && <span className="chip bg-menthe text-[#1f4a3a]">✓ Réussi</span>}
        <h3 className="w-full !mt-1 !mb-0 text-base font-extrabold">{meta?.title ?? id}</h3>
      </header>
      <div className="px-5 py-4 space-y-4">
        {enonce}
        {meta?.dataset && (
          <a className="btn-soft !text-xs" href={`${import.meta.env.BASE_URL}data/${meta.dataset}`} download>
            ⬇ Télécharger {meta.dataset}
          </a>
        )}
        {indices.slice(0, hints).map((h, i) => (
          <div key={i} className="rounded-xl border border-dashed border-beurre bg-beurre/25 dark:bg-beurre/10 p-3">
            <div className="mb-1 text-xs font-black uppercase tracking-wide">💡 Indice {i + 1}</div>
            {h}
          </div>
        ))}
        {showSol && (
          <div className="rounded-xl border border-menthe bg-menthe/15 dark:bg-menthe/10 p-4">
            <div className="mb-2 text-xs font-black uppercase tracking-wide">✅ Solution détaillée</div>
            {solution}
          </div>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          {hints < indices.length && (
            <button className="btn-soft" onClick={() => setHints((h) => h + 1)}>
              💡 Indice {hints + 1} / {indices.length}
            </button>
          )}
          <button className="btn-soft" onClick={() => setShowSol((s) => !s)}>
            {showSol ? 'Masquer la solution' : '📖 Voir la solution'}
          </button>
          <button
            className={done ? 'btn bg-menthe text-[#1f4a3a]' : 'btn-primary'}
            onClick={() => progress.setExercise(globalId, !done)}
            aria-pressed={done}
          >
            {done ? '✓ Réussi (annuler)' : 'J’ai réussi'}
          </button>
        </div>
      </div>
    </section>
  )
}
