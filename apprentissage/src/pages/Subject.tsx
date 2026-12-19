/** Page matière : description, prérequis, chapitres, schéma Mermaid, QCM de la matière (examen blanc) */
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BLOCKS, subjectById, subjectByNum } from '@/data/curriculum'
import { availableChapters, hasLesson, loadLesson } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { useProgress } from '@/lib/progress'
import { shuffle } from '@/lib/format'
import { Breadcrumb, ProgressBar } from '@/components/ui/ui'
import { Mermaid } from '@/components/mdx/Mermaid'
import { Quiz, type TaggedQuestion } from '@/components/quiz/Quiz'
import NotFound from './NotFound'

export default function SubjectPage() {
  const { subjectId = '' } = useParams()
  const s = subjectById(subjectId)
  const p = useProgress()
  const av = s ? availableChapters(s) : []
  const lessons = useAsync(() => Promise.all(av.map((c) => loadLesson(s!.id, c.slug))), [subjectId])
  const [count, setCount] = useState<number | 'all' | null>(null)
  const [draw, setDraw] = useState(0)

  const pool: TaggedQuestion[] = useMemo(
    () => (lessons.data ?? []).flatMap((l) => l.mod.quiz.map((q) => ({ ...q, source: `Leçon ${l.index + 1} · ${l.chapter.title}` }))),
    [lessons.data],
  )
  const exam = useMemo(() => (count === null ? [] : shuffle(pool).slice(0, count === 'all' ? pool.length : count)), [pool, count, draw])

  if (!s) return <NotFound />

  const flow =
    s.flow ??
    `flowchart LR\n${s.chapters.map((c, i) => `  C${i}["${i + 1} · ${c.title.replace(/"/g, "'")}"]`).join('\n')}\n${s.chapters.slice(1).map((_, i) => `  C${i} --> C${i + 1}`).join('\n')}`
  const done = av.filter((c) => p.lessons[`${s.id}/${c.slug}`]).length

  return (
    <div className="space-y-10">
      <div>
        <Breadcrumb items={[{ label: 'Tableau de bord', to: '/' }, { label: BLOCKS[s.block].short }, { label: s.short }]} />
        <header className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-4 p-6 pastel" style={{ ['--c' as string]: s.color }}>
            <span className="text-5xl" aria-hidden>{s.emoji}</span>
            <div className="flex-1 min-w-[240px]">
              <div className="text-xs font-black uppercase tracking-wider">{BLOCKS[s.block].title} · Matière {s.num}</div>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl">{s.title}</h1>
            </div>
          </div>
          <div className="grid gap-6 p-6 md:grid-cols-[1.4fr_1fr]">
            <div>
              <p>{s.description}</p>
              <h2 className="mt-5 mb-2 font-black">Ce que tu sauras faire</h2>
              <ul className="list-disc space-y-1 pl-5 text-[0.95rem]">{s.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
            </div>
            <div className="space-y-4">
              <div>
                <h2 className="mb-2 font-black">Prérequis</h2>
                {s.prerequisites.length === 0 ? <p className="text-sm text-muted">Aucun : tu peux commencer directement.</p> : (
                  <div className="flex flex-wrap gap-2">
                    {s.prerequisites.map((n) => {
                      const ps = subjectByNum(n)!
                      return <Link key={n} to={`/matiere/${ps.id}`} className="chip pastel !py-1 hover:underline" style={{ ['--c' as string]: ps.color }}>{ps.emoji} {ps.num}. {ps.short}</Link>
                    })}
                  </div>
                )}
              </div>
              <div>
                <h2 className="mb-2 font-black">Ta progression</h2>
                <ProgressBar value={av.length ? done / av.length : 0} color={s.color} label="Progression de la matière" />
                <p className="mt-1 text-xs text-muted">{done}/{av.length} leçons terminées · {av.length}/{s.chapters.length} chapitres rédigés · QCM : {p.quiz[`subject:${s.id}`] ?? '—'}{p.quiz[`subject:${s.id}`] !== undefined ? ' %' : ''}</p>
              </div>
            </div>
          </div>
        </header>
      </div>

      <section>
        <h2 className="mb-4 text-xl font-black">Chapitres</h2>
        <ol className="space-y-3">
          {s.chapters.map((c, i) => {
            const id = `${s.id}/${c.slug}`
            const ok = hasLesson(s.id, c.slug)
            const inner = (
              <div className={`card flex items-start gap-4 p-4 ${ok ? 'transition hover:-translate-y-0.5 hover:shadow-douxlg' : 'opacity-75'}`}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-black pastel" style={{ ['--c' as string]: s.color }}>{p.lessons[id] ? '✓' : i + 1}</span>
                <div className="flex-1">
                  <div className="font-extrabold">{c.title}</div>
                  <div className="text-sm text-muted">{c.summary}</div>
                  {ok && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <span className="chip bg-ink/5">≈ 45 min</span>
                      <span className={`chip ${p.videos[id] ? 'bg-menthe/60' : 'bg-ink/5'}`}>🎬 {p.videos[id] ? 'vue' : 'vidéo'}</span>
                      <span className={`chip ${p.quiz[`lesson:${id}`] !== undefined ? 'bg-lavande/50' : 'bg-ink/5'}`}>📝 {p.quiz[`lesson:${id}`] !== undefined ? `${p.quiz[`lesson:${id}`]} %` : 'QCM'}</span>
                    </div>
                  )}
                </div>
                <span className={`chip shrink-0 ${ok ? 'bg-menthe/60 text-[#1f4a3a] dark:text-ink' : 'bg-ink/5 text-muted'}`}>{ok ? 'Disponible' : 'À venir'}</span>
              </div>
            )
            return <li key={c.slug}>{ok ? <Link to={`/matiere/${s.id}/${c.slug}`}>{inner}</Link> : inner}</li>
          })}
        </ol>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-black">Enchaînement des chapitres</h2>
        <Mermaid chart={flow} />
      </section>

      <section id="qcm-matiere">
        <h2 className="mb-2 text-xl font-black">📝 QCM de la matière (examen blanc)</h2>
        {av.length === 0 ? (
          <p className="card p-5 text-muted">Le QCM de la matière sera disponible dès que ses premières leçons seront rédigées : il tire ses questions au hasard parmi celles des leçons.</p>
        ) : lessons.data ? (
          <>
            <p className="mb-3 text-muted">Questions tirées au hasard parmi les {pool.length} questions des {av.length} leçons. Choisis la longueur de l’examen :</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {([10, 20, 'all'] as const).map((n) => (
                <button key={n} className={count === n ? 'btn-primary' : 'btn-soft'} onClick={() => { setCount(n); setDraw((d) => d + 1) }} disabled={n !== 'all' && pool.length < n}>
                  {n === 'all' ? `Toutes (${pool.length})` : `${n} questions`}
                </button>
              ))}
              {count !== null && <button className="btn-soft" onClick={() => setDraw((d) => d + 1)}>🎲 Nouveau tirage</button>}
            </div>
            {count !== null && <Quiz key={`${count}-${draw}`} questions={exam} storageKey={`subject:${s.id}`} title="Examen blanc" />}
          </>
        ) : (
          <div className="h-24 animate-pulse rounded-xl bg-ink/5" />
        )}
      </section>
    </div>
  )
}
