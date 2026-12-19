/**
 * Page leçon. Ordre EXACT des sections :
 *  1 Objectifs · 2 L'idée en une phrase · 3 Vidéo                     ← exports meta + video
 *  4 Définitions · 5 Schéma · 6 Formules · 7 Exemple chiffré ·
 *  8 Pièges · 9 5 notions à retenir · 10 Exercices pratiques          ← corps du fichier MDX
 *  11 QCM · 12 Questions d'entretien · 13 Glossaire · 14 Terminer     ← exports quiz, interview, glossary
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { MDXProvider } from '@mdx-js/react'
import { BLOCKS, subjectById } from '@/data/curriculum'
import { loadLesson, neighbours } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { progress, useProgress } from '@/lib/progress'
import { Rich } from '@/lib/richtext'
import { mdxComponents } from '@/components/mdx'
import { LessonContext } from '@/components/mdx/LessonContext'
import { VideoPlayer } from '@/components/video/VideoPlayer'
import { Quiz } from '@/components/quiz/Quiz'
import { Breadcrumb, Loading, Reveal } from '@/components/ui/ui'
import NotFound from './NotFound'

interface TocItem {
  id: string
  label: string
}

export default function LessonPage() {
  const { subjectId = '', slug = '' } = useParams()
  const subject = subjectById(subjectId)
  const { data: lesson, error } = useAsync(() => loadLesson(subjectId, slug), [subjectId, slug])
  const p = useProgress()
  const loc = useLocation()
  const articleRef = useRef<HTMLDivElement>(null)
  const [toc, setToc] = useState<TocItem[]>([])
  const [active, setActive] = useState('')
  const [tocOpen, setTocOpen] = useState(false)

  useEffect(() => {
    progress.touch() // ouvrir une leçon compte comme un jour d'activité
  }, [subjectId, slug])

  /* ------------------------------------------------ sommaire construit à partir des titres h2 réellement affichés */
  useEffect(() => {
    if (!lesson || !articleRef.current) return
    const hs = Array.from(articleRef.current.querySelectorAll<HTMLHeadingElement>('h2[id]'))
    setToc(hs.map((h) => ({ id: h.id, label: h.textContent?.replace(/\s+/g, ' ').trim() ?? h.id })))
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (vis[0]) setActive(vis[0].target.id)
      },
      { rootMargin: '-80px 0px -70% 0px' },
    )
    hs.forEach((h) => io.observe(h))
    return () => io.disconnect()
  }, [lesson])

  /* ------------------------------------------------ ancre dans l'URL (#exercice-ex2, #formules…) */
  useEffect(() => {
    if (!lesson || !loc.hash) return
    const t = setTimeout(() => document.getElementById(decodeURIComponent(loc.hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [lesson, loc.hash])

  const nb = useMemo(() => neighbours(`${subjectId}/${slug}`), [subjectId, slug])

  if (error || !subject) return <NotFound />
  if (!lesson) return <Loading label="Chargement de la leçon" />

  const { mod, chapter, index, id } = lesson
  const Body = mod.default
  const goto = (anchor: string) => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const exDone = mod.exercises.filter((e) => p.exercises[`${id}#${e.id}`]).length
  const best = p.quiz[`lesson:${id}`]
  const completed = !!p.lessons[id]

  const tocNav = (
    <nav aria-label="Sommaire de la leçon" className="text-sm">
      <ol className="space-y-0.5">
        {toc.map((t) => (
          <li key={t.id}>
            <button onClick={() => { goto(t.id); setTocOpen(false) }} className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left transition ${active === t.id ? 'bg-lavande/40 font-bold' : 'text-muted hover:bg-ink/5 hover:text-ink'}`}>
              {t.label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )

  return (
    <LessonContext.Provider value={lesson}>
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_230px] xl:gap-10">
        <div className="min-w-0">
          <Breadcrumb items={[{ label: 'Tableau de bord', to: '/' }, { label: subject.short, to: `/matiere/${subject.id}` }, { label: `Leçon ${index + 1}` }]} />

          {/* ------------------------------------------------ en-tête */}
          <header className="card overflow-hidden">
            <div className="p-6 pastel" style={{ ['--c' as string]: subject.color }}>
              <div className="text-xs font-black uppercase tracking-wider">{BLOCKS[subject.block].short} · {subject.num}. {subject.short} · Leçon {index + 1}/{subject.chapters.length}</div>
              <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">{mod.meta.title}</h1>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                <span className="chip bg-surface/80">⏱ ≈ {mod.meta.duration} min</span>
                <span className="chip bg-surface/80">{p.videos[id] ? '✓' : '🎬'} Vidéo {p.videos[id] ? 'vue' : 'à voir'}</span>
                <span className="chip bg-surface/80">✏️ Exercices {exDone}/{mod.exercises.length}</span>
                <span className="chip bg-surface/80">📝 QCM {best === undefined ? '—' : `${best} %`}</span>
                {completed && <span className="chip bg-menthe text-[#1f4a3a]">✓ Terminée</span>}
              </div>
            </div>
          </header>

          {/* sommaire mobile / tablette */}
          <div className="mt-4 xl:hidden">
            <button className="btn-soft w-full justify-between" onClick={() => setTocOpen((o) => !o)} aria-expanded={tocOpen}>
              <span>📑 Sommaire</span>
              <span>{tocOpen ? '▲' : '▼'}</span>
            </button>
            {tocOpen && <div className="card mt-2 max-h-[60vh] overflow-y-auto p-2">{tocNav}</div>}
          </div>

          <article ref={articleRef} className="prose-lesson">
            {/* 1. Objectifs */}
            <h2 id="objectifs">🎯 Objectifs</h2>
            <ul className="!list-none !pl-0 space-y-2">
              {mod.meta.objectives.slice(0, 3).map((o, i) => (
                <li key={i} className="flex gap-3"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-menthe text-xs font-black text-[#1f4a3a]">{i + 1}</span><Rich text={o} /></li>
              ))}
            </ul>

            {/* 2. L'idée en une phrase */}
            <h2 id="idee">💡 L’idée en une phrase</h2>
            <p className="rounded-2xl bg-beurre/50 dark:bg-beurre/10 p-5 text-lg font-bold leading-snug"><Rich text={mod.meta.idea} /></p>

            {/* 3. Vidéo */}
            <h2 id="video">🎬 La leçon en vidéo</h2>
            <VideoPlayer video={mod.video} color={subject.color} onWatched={() => progress.markVideo(id)} onGoExercises={() => goto('exercices')} />
            <p className="!mt-2 text-xs text-muted">Astuce : clique sur le lecteur puis utilise Espace, ← →, M (voix), C (sous-titres), F (plein écran).</p>

            {/* 4 → 10 : corps MDX */}
            <MDXProvider components={mdxComponents}>
              <Body components={mdxComponents} />
            </MDXProvider>

            {/* 11. QCM */}
            <h2 id="qcm">📝 QCM de 10 questions</h2>
            <p>Une question à la fois. Les options sont mélangées à chaque essai. Ton meilleur score est enregistré.</p>
            <div className="not-prose">
              <Quiz questions={mod.quiz} storageKey={`lesson:${id}`} title="QCM de la leçon" />
            </div>

            {/* 12. Entretien */}
            <h2 id="entretien">🎤 Questions d’entretien</h2>
            <p>Réponds d’abord à voix haute (1 minute maximum), puis compare avec la réponse modèle.</p>
            <div className="space-y-3">
              {mod.interview.map((qa, i) => (
                <Reveal key={i} q={<Rich text={qa.q} />}>
                  <Rich text={qa.a} />
                </Reveal>
              ))}
            </div>

            {/* 13. Glossaire */}
            <h2 id="glossaire">🔤 Glossaire FR / EN</h2>
            <div className="table-wrap scroll-thin overflow-x-auto">
              <table>
                <thead><tr><th>Français</th><th>English</th><th>Définition</th></tr></thead>
                <tbody>
                  {mod.glossary.map((g) => (
                    <tr key={g.fr}><td className="font-bold">{g.fr}</td><td className="italic">{g.en}</td><td><Rich text={g.def} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 14. Terminer */}
            <h2 id="terminer">🏁 Fin de la leçon</h2>
            <div className="card p-5">
              <p className="!mt-0 font-bold">Avant de cocher, vérifie tes trois éléments obligatoires :</p>
              <ul className="!list-none !pl-0">
                <li>{p.videos[id] ? '✅' : '⬜'} Vidéo regardée jusqu’au bout</li>
                <li>{exDone === mod.exercises.length ? '✅' : '⬜'} Exercices réussis : {exDone}/{mod.exercises.length}</li>
                <li>{best !== undefined && best >= 70 ? '✅' : '⬜'} QCM ≥ 70 % (meilleur score : {best ?? '—'}{best !== undefined ? ' %' : ''})</li>
              </ul>
              <button className={completed ? 'btn bg-menthe text-[#1f4a3a] mt-2' : 'btn-primary mt-2'} onClick={() => progress.completeLesson(id, !completed)} aria-pressed={completed}>
                {completed ? '✓ Leçon terminée (annuler)' : 'Marquer comme terminée'}
              </button>
            </div>
          </article>

          {/* ------------------------------------------------ précédente / suivante */}
          <nav className="mt-10 grid gap-3 sm:grid-cols-2" aria-label="Navigation entre leçons">
            {nb.prev ? (
              <Link to={`/matiere/${nb.prev.subject.id}/${nb.prev.chapter.slug}`} className="card p-4 transition hover:shadow-douxlg">
                <div className="text-xs font-bold text-muted">← Leçon précédente</div>
                <div className="font-extrabold">{nb.prev.chapter.title}</div>
              </Link>
            ) : <span />}
            {nb.next && (
              <Link to={`/matiere/${nb.next.subject.id}/${nb.next.chapter.slug}`} className="card p-4 text-right transition hover:shadow-douxlg">
                <div className="text-xs font-bold text-muted">Leçon suivante →</div>
                <div className="font-extrabold">{nb.next.chapter.title}</div>
              </Link>
            )}
          </nav>
          <p className="mt-6 text-center text-sm text-muted">Chapitre : {chapter.summary}</p>
        </div>

        {/* sommaire ordinateur */}
        <aside className="hidden xl:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto scroll-thin">
            <div className="mb-2 px-2.5 text-xs font-black uppercase tracking-wider text-muted">Sommaire</div>
            {tocNav}
          </div>
        </aside>
      </div>
    </LessonContext.Provider>
  )
}
