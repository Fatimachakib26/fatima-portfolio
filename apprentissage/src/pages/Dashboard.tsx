/** Tableau de bord : progression globale et par bloc, leçon du jour, série de jours, cartes des matières */
import { Link } from 'react-router-dom'
import { BLOCKS, SUBJECTS } from '@/data/curriculum'
import { allAvailable, availableChapters } from '@/lib/content'
import { streak, today, useProgress } from '@/lib/progress'
import { ProgressBar, Ring } from '@/components/ui/ui'
import type { BlockId } from '@/lib/types'

export default function Dashboard() {
  const p = useProgress()
  const avail = allAvailable()
  const done = avail.filter((l) => p.lessons[l.id])
  const totalChapters = SUBJECTS.reduce((n, s) => n + s.chapters.length, 0)
  const s = streak(p.days)

  // Leçon du jour : la première non terminée dans l'ordre pédagogique ; sinon une révision tirée selon la date
  const next = avail.find((l) => !p.lessons[l.id]) ?? avail[[...today()].reduce((a, c) => a + c.charCodeAt(0), 0) % Math.max(1, avail.length)]
  const quizScores = Object.entries(p.quiz).filter(([k]) => k.startsWith('lesson:')).map(([, v]) => v)
  const avgQuiz = quizScores.length ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length) : null
  const hour = new Date().getHours()

  return (
    <div className="space-y-10">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-muted">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-3xl font-black sm:text-4xl">{hour < 18 ? 'Bonjour' : 'Bonsoir'} Fatima Zahrae 👋</h1>
          <p className="mt-1 max-w-2xl text-muted">Objectif : maîtriser la finance, l’IA et surtout l’IA appliquée à la finance — pour décrocher ton stage de février 2027.</p>
        </div>
      </section>

      {/* ------------------------------------------------ indicateurs */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-5 p-5">
          <Ring value={avail.length ? done.length / avail.length : 0}>
            <span className="text-2xl font-black">{done.length}/{avail.length}</span>
            <span className="text-[11px] text-muted">leçons</span>
          </Ring>
          <div className="text-sm">
            <div className="text-lg font-black">Progression globale</div>
            <p className="text-muted">{avail.length} {avail.length > 1 ? "leçons rédigées" : "leçon rédigée"} sur {totalChapters} prévues.</p>
            <p className="mt-2">🎬 {Object.keys(p.videos).length} vidéos vues<br />✏️ {Object.keys(p.exercises).length} exercices réussis<br />📝 QCM moyen : {avgQuiz === null ? '—' : `${avgQuiz} %`}</p>
          </div>
        </div>

        <div className="card p-5 pastel" style={{ ['--c' as string]: '#FCE7A0aa' }}>
          <div className="text-sm font-black uppercase tracking-wide">🔥 Série de jours</div>
          <div className="mt-2 text-5xl font-black">{s}</div>
          <p className="mt-1 text-sm">{s === 0 ? 'Fais une leçon, un QCM ou un exercice aujourd’hui pour lancer ta série.' : s < 3 ? 'Bon départ ! Reviens demain pour la prolonger.' : 'Superbe régularité : c’est elle qui fait la différence.'}</p>
          <div className="mt-3 flex gap-1" aria-label="Activité des 14 derniers jours">
            {Array.from({ length: 14 }, (_, i) => {
              const d = new Date()
              d.setDate(d.getDate() - (13 - i))
              const on = p.days.includes(today(d))
              return <span key={i} title={d.toLocaleDateString('fr-FR')} className={`h-4 flex-1 rounded ${on ? 'bg-[#E0A93B]' : 'bg-ink/10'}`} />
            })}
          </div>
        </div>

        {next && (
          <Link to={`/matiere/${next.subject.id}/${next.chapter.slug}`} className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-douxlg pastel" style={{ ['--c' as string]: next.subject.color + '88' }}>
            <div className="text-sm font-black uppercase tracking-wide">📅 Leçon du jour</div>
            <div className="mt-2 text-lg font-black leading-snug">{next.chapter.title}</div>
            <div className="mt-1 text-sm">{next.subject.num}. {next.subject.short} · ≈ 45 min</div>
            <div className="mt-auto pt-4 text-sm font-bold group-hover:underline">{p.lessons[next.id] ? 'Réviser →' : 'Commencer →'}</div>
          </Link>
        )}
      </section>

      {/* ------------------------------------------------ progression par bloc */}
      <section>
        <h2 className="mb-4 text-xl font-black">Progression par bloc</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(BLOCKS) as BlockId[]).map((b) => {
            const subs = SUBJECTS.filter((x) => x.block === b)
            const av = avail.filter((l) => l.subject.block === b)
            const dn = av.filter((l) => p.lessons[l.id]).length
            const ch = subs.reduce((n, x) => n + x.chapters.length, 0)
            return (
              <div key={b} className="card p-4">
                <div className="mb-2 flex items-center gap-2 font-extrabold">
                  <span className="h-3 w-3 rounded-full" style={{ background: BLOCKS[b].color }} />
                  {BLOCKS[b].title}
                </div>
                <ProgressBar value={av.length ? dn / av.length : 0} color={BLOCKS[b].color} label={BLOCKS[b].title} />
                <p className="mt-2 text-xs text-muted">{dn}/{av.length} leçons terminées · {av.length}/{ch} chapitres rédigés · {subs.length} matières</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ------------------------------------------------ cartes des matières */}
      {(Object.keys(BLOCKS) as BlockId[]).map((b) => (
        <section key={b}>
          <h2 className="mb-4 flex items-center gap-2 text-xl font-black">
            <span className="h-3 w-3 rounded-full" style={{ background: BLOCKS[b].color }} /> {BLOCKS[b].title}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {SUBJECTS.filter((x) => x.block === b).map((sub) => {
              const av = availableChapters(sub)
              const dn = av.filter((c) => p.lessons[`${sub.id}/${c.slug}`]).length
              const best = p.quiz[`subject:${sub.id}`]
              return (
                <Link key={sub.id} to={`/matiere/${sub.id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-douxlg">
                  <div className="flex items-center gap-3 px-4 py-3 pastel" style={{ ['--c' as string]: sub.color }}>
                    <span className="text-2xl" aria-hidden>{sub.emoji}</span>
                    <span className="text-xs font-black uppercase tracking-wider">Matière {sub.num}</span>
                    {av.length > 0 && <span className="ml-auto chip bg-surface/80">{av.length} leçon{av.length > 1 ? 's' : ''} prête{av.length > 1 ? 's' : ''}</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-black leading-snug">{sub.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{sub.description}</p>
                    <div className="mt-auto space-y-2 pt-4">
                      <ProgressBar value={av.length ? dn / av.length : 0} color={sub.color} label={`Progression ${sub.short}`} />
                      <div className="flex justify-between text-xs text-muted">
                        <span>{sub.chapters.length} chapitres · {dn}/{av.length} terminées</span>
                        <span className="font-bold">QCM : {best === undefined ? '—' : `${best} %`}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
