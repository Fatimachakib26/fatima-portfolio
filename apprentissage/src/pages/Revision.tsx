/** Révision : QCM aléatoire multi-matières + flashcards (glossaire et formules) */
import { useMemo, useState } from 'react'
import { loadAllLessons } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { shuffle } from '@/lib/format'
import { Rich, tex } from '@/lib/richtext'
import { BASE_GLOSSARY } from '@/data/glossary'
import { BASE_FORMULAS } from '@/data/formulas'
import { Quiz, type TaggedQuestion } from '@/components/quiz/Quiz'
import { Loading, PageTitle } from '@/components/ui/ui'
import type { FormulaSpec, GlossaryEntry } from '@/lib/types'

type Card = { kind: 'terme'; g: GlossaryEntry; source: string } | { kind: 'formule'; f: FormulaSpec; source: string }

export default function Revision() {
  const [tab, setTab] = useState<'qcm' | 'cards'>('qcm')
  const { data: lessons } = useAsync(loadAllLessons, [])

  return (
    <div>
      <PageTitle icon="🔁" title="Révision" subtitle="Mélange les matières pour ancrer durablement : c’est l’effet « pratique entrelacée ». Un QCM tiré au hasard, puis des flashcards." />
      <div className="mb-6 inline-flex rounded-full bg-ink/5 p-1" role="tablist">
        {(['qcm', 'cards'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-bold ${tab === t ? 'bg-surface shadow-doux' : 'text-muted'}`}>
            {t === 'qcm' ? '📝 QCM aléatoire' : '🃏 Flashcards'}
          </button>
        ))}
      </div>
      {!lessons ? <Loading /> : tab === 'qcm' ? <RandomQuiz lessons={lessons} /> : <Flashcards lessons={lessons} />}
    </div>
  )
}

function RandomQuiz({ lessons }: { lessons: Awaited<ReturnType<typeof loadAllLessons>> }) {
  const subjects = useMemo(() => Array.from(new Map(lessons.map((l) => [l.subject.id, l.subject])).values()), [lessons])
  const [chosen, setChosen] = useState<string[]>(subjects.map((s) => s.id))
  const [n, setN] = useState(10)
  const [run, setRun] = useState(0)
  const pool: TaggedQuestion[] = useMemo(
    () => lessons.filter((l) => chosen.includes(l.subject.id)).flatMap((l) => l.mod.quiz.map((q) => ({ ...q, source: `${l.subject.short} · ${l.chapter.title}` }))),
    [lessons, chosen],
  )
  const questions = useMemo(() => shuffle(pool).slice(0, n), [pool, n, run])

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="mb-2 font-black">Matières incluses</div>
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <label key={s.id} className="chip cursor-pointer !py-1.5 pastel" style={{ ['--c' as string]: chosen.includes(s.id) ? s.color : 'transparent' }}>
              <input type="checkbox" className="accent-[#7B5FC9]" checked={chosen.includes(s.id)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, s.id] : c.filter((x) => x !== s.id)))} />
              {s.emoji} {s.short}
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">{pool.length} questions disponibles. Les autres matières s’ajouteront ici dès que leurs leçons seront rédigées.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">Nombre de questions :</span>
          {[10, 20, 30].map((k) => <button key={k} className={n === k ? 'btn-primary' : 'btn-soft'} onClick={() => { setN(k); setRun((r) => r + 1) }}>{k}</button>)}
          <button className="btn-soft" onClick={() => setRun((r) => r + 1)}>🎲 Nouveau tirage</button>
        </div>
      </div>
      {pool.length ? <Quiz key={`${run}-${n}-${chosen.join()}`} questions={questions} storageKey="revision" title="Révision" /> : <p className="text-muted">Sélectionne au moins une matière.</p>}
    </div>
  )
}

function Flashcards({ lessons }: { lessons: Awaited<ReturnType<typeof loadAllLessons>> }) {
  const [deck, setDeck] = useState<'tout' | 'terme' | 'formule'>('tout')
  const all: Card[] = useMemo(() => {
    const cards: Card[] = [
      ...lessons.flatMap((l) => l.mod.glossary.map((g) => ({ kind: 'terme' as const, g, source: l.chapter.title }))),
      ...lessons.flatMap((l) => l.mod.formulas.map((f) => ({ kind: 'formule' as const, f, source: l.chapter.title }))),
      ...BASE_GLOSSARY.map((g) => ({ kind: 'terme' as const, g, source: g.subject })),
      ...BASE_FORMULAS.map((f) => ({ kind: 'formule' as const, f, source: f.subject })),
    ]
    return cards
  }, [lessons])
  const [order, setOrder] = useState<Card[]>(() => shuffle(all))
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState(0)
  const [again, setAgain] = useState<Card[]>([])

  const start = (d: typeof deck, cards?: Card[]) => {
    setDeck(d)
    setOrder(shuffle(cards ?? all.filter((c) => d === 'tout' || c.kind === d)))
    setI(0)
    setFlipped(false)
    setKnown(0)
    setAgain([])
  }

  const card = order[i]
  const answer = (ok: boolean) => {
    if (ok) setKnown((k) => k + 1)
    else setAgain((a) => [...a, card])
    setFlipped(false)
    setI((x) => x + 1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {([['tout', 'Tout mélanger'], ['terme', 'Termes du glossaire'], ['formule', 'Formules']] as const).map(([d, l]) => (
          <button key={d} className={deck === d ? 'btn-primary' : 'btn-soft'} onClick={() => start(d)}>{l}</button>
        ))}
      </div>
      {!card ? (
        <div className="card p-6 text-center">
          <div className="text-4xl">🎉</div>
          <p className="mt-2 text-lg font-black">Paquet terminé : {known} sues, {again.length} à revoir.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {again.length > 0 && <button className="btn-primary" onClick={() => start(deck, again)}>Revoir les {again.length} cartes ratées</button>}
            <button className="btn-soft" onClick={() => start(deck)}>Nouveau paquet</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex justify-between text-sm text-muted"><span>Carte {i + 1} / {order.length}</span><span>✓ {known} · ↻ {again.length}</span></div>
          <button className={`flip block w-full text-left ${flipped ? 'is-flipped' : ''}`} onClick={() => setFlipped((f) => !f)} aria-label="Retourner la carte">
            <div className="flip-inner relative min-h-[300px]">
              <div className="flip-face card absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <span className="chip mb-3 bg-ink/5">{card.kind === 'terme' ? '🔤 Terme' : '🧮 Formule'} · {card.source}</span>
                <div className="text-2xl font-black">{card.kind === 'terme' ? card.g.fr : card.f.name}</div>
                <div className="mt-4 text-sm text-muted">{card.kind === 'terme' ? 'Donne la traduction anglaise et la définition.' : 'Écris la formule et le sens de chaque variable.'} Clique pour retourner.</div>
              </div>
              <div className="flip-face flip-back card absolute inset-0 flex flex-col items-center justify-center overflow-y-auto p-6 text-center">
                {card.kind === 'terme' ? (
                  <>
                    <div className="text-xl font-black italic">{card.g.en}</div>
                    <div className="mt-3 max-w-xl"><Rich text={card.g.def} /></div>
                  </>
                ) : (
                  <>
                    <div className="max-w-full overflow-x-auto text-lg" dangerouslySetInnerHTML={{ __html: tex(card.f.tex, true) }} />
                    <ul className="mt-2 space-y-1 text-sm text-muted">
                      {card.f.vars.map(([s, d]) => <li key={s}><span dangerouslySetInnerHTML={{ __html: tex(s) }} /> : <Rich text={d} /></li>)}
                    </ul>
                  </>
                )}
              </div>
            </div>
          </button>
          <div className="flex justify-center gap-2">
            <button className="btn bg-peche text-[#5a2c14]" onClick={() => answer(false)}>↻ À revoir</button>
            <button className="btn bg-menthe text-[#1f4a3a]" onClick={() => answer(true)}>✓ Je savais</button>
          </div>
        </>
      )}
    </div>
  )
}
