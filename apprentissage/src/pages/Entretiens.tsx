/** Entretiens : pitch, questions techniques par thème, études de cas, méthode STAR */
import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { CASES, PITCH, STAR_STORIES, TECH_QUESTIONS } from '@/data/interview'
import { loadAllLessons } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { norm } from '@/lib/format'
import { Rich, plain } from '@/lib/richtext'
import { PageTitle, Reveal } from '@/components/ui/ui'

const TABS = [
  ['pitch', '🎙️ Ton pitch'],
  ['questions', '🧠 Questions techniques'],
  ['cas', '📂 Études de cas'],
  ['star', '⭐ Méthode STAR'],
] as const

export default function Entretiens() {
  const [params] = useSearchParams()
  const initialQ = params.get('q') ?? ''
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(initialQ ? 'questions' : 'pitch')
  const [q, setQ] = useState(initialQ)
  const [version, setVersion] = useState<'short' | 'long'>('short')
  const [copied, setCopied] = useState(false)
  const { data: lessons } = useAsync(loadAllLessons, [])

  const themes = [
    ...TECH_QUESTIONS,
    ...(lessons?.length ? [{ theme: 'Questions des leçons (ML appliqué à la finance)', items: lessons.flatMap((l) => l.mod.interview.map((x) => ({ ...x, src: `/matiere/${l.subject.id}/${l.chapter.slug}#entretien` }))) }] : []),
  ]
  const words = norm(q).split(/\s+/).filter(Boolean)
  const match = (s: string) => words.every((w) => norm(plain(s)).includes(w))

  return (
    <div>
      <PageTitle icon="🎯" title="Entretiens" subtitle="Tout pour décrocher le stage de fin d’études de février 2027 (4 mois, avec pré-embauche) : un pitch prêt à dire, les questions techniques, des études de cas corrigées et tes projets racontés avec STAR." />
      <div className="mb-6 flex flex-wrap gap-1 rounded-2xl bg-ink/5 p-1" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === k ? 'bg-surface shadow-doux' : 'text-muted'}`}>{l}</button>
        ))}
      </div>

      {tab === 'pitch' && (
        <section className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="card p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <button className={version === 'short' ? 'btn-primary' : 'btn-soft'} onClick={() => setVersion('short')}>30 secondes</button>
              <button className={version === 'long' ? 'btn-primary' : 'btn-soft'} onClick={() => setVersion('long')}>2 minutes</button>
              <button className="btn-soft ml-auto" onClick={async () => { try { await navigator.clipboard.writeText(PITCH[version]) } catch { /* indisponible */ } setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? '✓ Copié' : '⧉ Copier'}</button>
            </div>
            <div className="space-y-3 text-[1.02rem] leading-relaxed">{PITCH[version].split('\n\n').map((para, i) => <p key={i}>{para}</p>)}</div>
          </div>
          <div className="card p-6 pastel" style={{ ['--c' as string]: '#F4B8C899' }}>
            <h2 className="mb-3 font-black">🎯 Conseils</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm">{PITCH.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </section>
      )}

      {tab === 'questions' && (
        <section>
          <input className="input mb-6 max-w-xl" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrer les questions (ex. WACC, SHAP, écart)…" aria-label="Filtrer les questions" />
          {themes.map((t) => {
            const items = t.items.filter((x) => match(x.q + ' ' + x.a))
            if (!items.length) return null
            return (
              <div key={t.theme} className="mb-8">
                <h2 className="mb-3 text-lg font-black">{t.theme} <span className="text-sm font-bold text-muted">({items.length})</span></h2>
                <div className="space-y-2">
                  {items.map((x, i) => (
                    <Reveal key={i} q={<Rich text={x.q} />}>
                      <Rich text={x.a} />
                      {'src' in x && typeof x.src === 'string' && <Link to={x.src} className="mt-2 inline-block text-sm font-bold hover:underline">Voir la leçon →</Link>}
                    </Reveal>
                  ))}
                </div>
              </div>
            )
          })}
        </section>
      )}

      {tab === 'cas' && (
        <section className="space-y-6">
          <p className="text-muted">Méthode : reformuler, structurer à voix haute, calculer proprement, conclure par une recommandation. Essaie chaque cas 10 minutes avant d’ouvrir le corrigé.</p>
          {CASES.map((c) => (
            <article key={c.id} className="card p-6">
              <h2 className="text-xl font-black">{c.title}</h2>
              <p className="mt-2">{c.context}</p>
              <h3 className="mt-4 font-black">Questions</h3>
              <ol className="list-decimal pl-5">{c.questions.map((x) => <li key={x}>{x}</li>)}</ol>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Reveal q="🧭 La méthode attendue" label="Afficher">
                  <ol className="list-decimal space-y-1 pl-5">{c.method.map((x) => <li key={x}>{x}</li>)}</ol>
                </Reveal>
                <Reveal q="⚠️ Les pièges" label="Afficher">
                  <ul className="list-disc space-y-1 pl-5">{c.pitfalls.map((x) => <li key={x}>{x}</li>)}</ul>
                </Reveal>
              </div>
              <div className="mt-4">
                <Reveal q="✅ Corrigé détaillé">
                  <Rich text={c.answer} />
                </Reveal>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === 'star' && (
        <section className="space-y-6">
          <div className="card p-6 pastel" style={{ ['--c' as string]: '#FCE7A0aa' }}>
            <h2 className="font-black">La méthode STAR</h2>
            <p className="mt-2 text-sm"><strong>S</strong>ituation (le contexte, en 1 phrase) · <strong>T</strong>âche (ta mission) · <strong>A</strong>ction (ce que TU as fait : « j’ai… », 60 % du temps) · <strong>R</strong>ésultat (chiffré, puis ce que tu as appris). Durée cible : 90 secondes. Les crochets [ … ] sont à compléter avec tes vrais chiffres.</p>
          </div>
          {STAR_STORIES.map((s) => (
            <article key={s.project} className="card p-6">
              <h3 className="text-lg font-black">{s.project}</h3>
              <dl className="mt-3 grid gap-3 md:grid-cols-2">
                {([['S · Situation', s.situation, '#A8D8F0'], ['T · Tâche', s.task, '#C9B8F0'], ['A · Action', s.action, '#A8E6CF'], ['R · Résultat', s.result, '#FCE7A0']] as const).map(([k, v, c]) => (
                  <div key={k} className="rounded-xl p-4 pastel" style={{ ['--c' as string]: c + '66' }}>
                    <dt className="text-xs font-black uppercase tracking-wide">{k}</dt>
                    <dd className="mt-1 text-sm">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm"><strong>Questions de relance à préparer :</strong> {s.followUps.join(' · ')}</p>
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
