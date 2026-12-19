/**
 * QCM interactif réutilisable (leçon, examen blanc de matière, révision multi-matières).
 *  - une question à la fois, options mélangées à chaque essai ;
 *  - correction immédiate : pourquoi ta réponse est fausse, la bonne réponse, le détail de chaque option ;
 *  - écran final : score, encouragement, récap des erreurs, « Refaire les questions ratées », « Recommencer tout » ;
 *  - le meilleur score (sur un essai complet) est enregistré sous `storageKey`.
 */
import { useMemo, useState } from 'react'
import type { QuizQuestion } from '@/lib/types'
import { shuffle } from '@/lib/format'
import { Rich } from '@/lib/richtext'
import { progress, useProgress } from '@/lib/progress'

export interface TaggedQuestion extends QuizQuestion {
  source?: string // ex. nom de la leçon (affiché en révision)
}

interface Prepared {
  q: TaggedQuestion
  order: number[] // ordre d'affichage des options (indices dans q.options)
}

const prepare = (qs: TaggedQuestion[]): Prepared[] => qs.map((q) => ({ q, order: shuffle(q.options.map((_, i) => i)) }))

function encouragement(pct: number) {
  if (pct === 100) return 'Parfait ! Tu maîtrises cette notion — tu peux l’expliquer en entretien.'
  if (pct >= 80) return 'Très bien ! Relis les explications de tes erreurs et c’est acquis.'
  if (pct >= 60) return 'Bonne base. Refais les questions ratées maintenant, puis demain : la répétition espacée fait le travail.'
  if (pct >= 40) return 'C’est un début. Reprends l’exemple chiffré et la vidéo, puis retente : tu vas progresser vite.'
  return 'Pas de panique : c’est en se trompant qu’on apprend. Relis la leçon section par section, puis refais le QCM.'
}

export function Quiz({ questions, storageKey, title = 'QCM', shuffleQuestions = false }: { questions: TaggedQuestion[]; storageKey?: string; title?: string; shuffleQuestions?: boolean }) {
  const p = useProgress()
  const best = storageKey ? p.quiz[storageKey] : undefined
  const initial = useMemo(() => prepare(shuffleQuestions ? shuffle(questions) : questions), [questions, shuffleQuestions])
  const [items, setItems] = useState<Prepared[]>(initial)
  const [fullRun, setFullRun] = useState(true)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null) // index dans q.options
  const [answers, setAnswers] = useState<number[]>([])
  const [done, setDone] = useState(false)

  const restart = (subset?: Prepared[]) => {
    const base = subset ? subset.map((x) => x.q) : shuffleQuestions ? shuffle(questions) : questions
    setItems(prepare(base))
    setFullRun(!subset)
    setI(0)
    setPicked(null)
    setAnswers([])
    setDone(false)
  }

  if (!items.length) return <p className="text-muted">Aucune question disponible pour l’instant.</p>

  /* ------------------------------------------------------------ écran final */
  if (done) {
    const correct = answers.filter((a, k) => a === items[k].q.answer).length
    const pct = Math.round((correct / items.length) * 100)
    const wrong = items.map((it, k) => ({ it, a: answers[k] })).filter((x) => x.a !== x.it.q.answer)
    return (
      <div className="not-prose card p-5 sm:p-6" aria-live="polite">
        <div className="flex flex-wrap items-center gap-5">
          <ScoreRing pct={pct} />
          <div className="flex-1 min-w-[220px]">
            <div className="text-2xl font-black">{correct} / {items.length} bonnes réponses</div>
            <p className="mt-1">{encouragement(pct)}</p>
            {storageKey && fullRun && <p className="mt-1 text-sm text-muted">Meilleur score enregistré : {Math.max(best ?? 0, pct)} %</p>}
            {!fullRun && <p className="mt-1 text-sm text-muted">Essai partiel (questions ratées) : il ne remplace pas ton meilleur score.</p>}
          </div>
        </div>
        {wrong.length > 0 && (
          <div className="mt-6">
            <h4 className="mb-2 font-black">Récapitulatif de tes erreurs</h4>
            <ul className="space-y-3">
              {wrong.map(({ it, a }, k) => (
                <li key={k} className="rounded-xl border border-line p-3 text-sm">
                  <div className="font-bold"><Rich text={it.q.q} /></div>
                  <div className="mt-1 text-[#B5462F] dark:text-[#FFB49A]">✗ Ta réponse : <Rich text={it.q.options[a].text} /></div>
                  <div className="text-[#23795A] dark:text-menthe">✓ Bonne réponse : <Rich text={it.q.options[it.q.answer].text} /></div>
                  <div className="mt-1 text-muted"><Rich text={it.q.options[it.q.answer].why} /></div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          {wrong.length > 0 && <button className="btn-primary" onClick={() => restart(wrong.map((w) => w.it))}>↻ Refaire les questions ratées ({wrong.length})</button>}
          <button className="btn-soft" onClick={() => restart()}>Recommencer tout</button>
        </div>
      </div>
    )
  }

  /* ------------------------------------------------------------ question en cours */
  const { q, order } = items[i]
  const answered = picked !== null
  const isRight = picked === q.answer

  const choose = (opt: number) => {
    if (answered) return
    setPicked(opt)
  }
  const nextQ = () => {
    const nextAnswers = [...answers, picked!]
    setAnswers(nextAnswers)
    setPicked(null)
    if (i + 1 >= items.length) {
      setDone(true)
      const correct = nextAnswers.filter((a, k) => a === items[k].q.answer).length
      if (storageKey && fullRun) progress.saveQuiz(storageKey, (correct / items.length) * 100)
    } else setI(i + 1)
  }

  return (
    <div className="not-prose card p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-black">{title} · question {i + 1} / {items.length}</span>
        <span className="text-muted">{best !== undefined && storageKey ? `Meilleur score : ${best} %` : 'Pas encore de score'}</span>
      </div>
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-lavande transition-all" style={{ width: `${((i + (answered ? 1 : 0)) / items.length) * 100}%` }} />
      </div>
      {q.source && <div className="mb-1 text-xs font-bold text-muted">{q.source}</div>}
      <div className="mb-4 text-lg font-extrabold leading-snug"><Rich text={q.q} /></div>

      <div className="grid gap-2" role="radiogroup">
        {order.map((opt, k) => {
          const o = q.options[opt]
          const state = !answered ? 'idle' : opt === q.answer ? 'right' : opt === picked ? 'wrong' : 'other'
          const cls = {
            idle: 'border-line hover:border-lavande hover:bg-lavande/10 cursor-pointer',
            right: 'border-menthe bg-menthe/25 dark:bg-menthe/15',
            wrong: 'border-peche bg-peche/30 dark:bg-peche/15',
            other: 'border-line opacity-80',
          }[state]
          return (
            <button key={opt} role="radio" aria-checked={picked === opt} disabled={answered} onClick={() => choose(opt)} className={`rounded-xl border-2 p-3 text-left transition ${cls}`}>
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink/5 text-sm font-black">{state === 'right' ? '✓' : state === 'wrong' ? '✗' : 'ABCD'[k]}</span>
                <div className="flex-1">
                  <Rich text={o.text} />
                  {answered && <div className="mt-1.5 text-sm text-muted"><Rich text={o.why} /></div>}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {answered && (
        <div className={`mt-4 rounded-xl p-4 ${isRight ? 'bg-menthe/25 dark:bg-menthe/10' : 'bg-peche/30 dark:bg-peche/10'}`} aria-live="polite">
          {isRight ? (
            <div className="font-black">✓ Bonne réponse ! <span className="font-normal"><Rich text={q.options[q.answer].why} /></span></div>
          ) : (
            <>
              <div className="font-black">✗ Pourquoi ta réponse est fausse</div>
              <div className="mt-1"><Rich text={q.options[picked!].why} /></div>
              <div className="mt-3 font-black">La bonne réponse : <span className="font-semibold"><Rich text={q.options[q.answer].text} /></span></div>
              <div className="mt-1"><Rich text={q.options[q.answer].why} /></div>
            </>
          )}
          <p className="mt-2 text-xs text-muted">Le détail de chaque option est affiché sous chaque réponse ci-dessus.</p>
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <button className="btn-primary" disabled={!answered} onClick={nextQ}>
          {i + 1 >= items.length ? 'Voir mon score' : 'Question suivante →'}
        </button>
      </div>
    </div>
  )
}

export function ScoreRing({ pct, size = 92 }: { pct: number; size?: number }) {
  const r = size / 2 - 8
  const c = 2 * Math.PI * r
  const col = pct >= 80 ? '#2E9E74' : pct >= 50 ? '#B38B12' : '#D9693B'
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Score ${pct} %`}>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeOpacity={0.1} strokeWidth={9} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" fontSize={size / 4.2} fontWeight={900} fill="currentColor">{pct} %</text>
    </svg>
  )
}
