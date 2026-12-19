/** Glossaire FR/EN avec recherche */
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BASE_GLOSSARY } from '@/data/glossary'
import { loadAllLessons } from '@/lib/content'
import { useAsync } from '@/lib/useAsync'
import { norm } from '@/lib/format'
import { Rich, plain } from '@/lib/richtext'
import { PageTitle } from '@/components/ui/ui'

export default function Glossaire() {
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [lang, setLang] = useState<'fr' | 'en'>('fr')
  const { data: lessons } = useAsync(loadAllLessons, [])

  const entries = useMemo(() => {
    const map = new Map<string, { fr: string; en: string; def: string; source: string }>()
    for (const l of lessons ?? []) for (const g of l.mod.glossary) map.set(norm(g.fr), { ...g, source: l.chapter.title })
    for (const g of BASE_GLOSSARY) if (!map.has(norm(g.fr))) map.set(norm(g.fr), { ...g, source: g.subject })
    return Array.from(map.values())
  }, [lessons])

  const words = norm(q).split(/\s+/).filter(Boolean)
  const list = entries
    .filter((e) => words.every((w) => norm(`${e.fr} ${e.en} ${plain(e.def)} ${e.source}`).includes(w)))
    .sort((a, b) => a[lang].localeCompare(b[lang], lang))
  const groups = new Map<string, typeof list>()
  for (const e of list) {
    const k = norm(e[lang])[0]?.toUpperCase() ?? '#'
    groups.set(k, [...(groups.get(k) ?? []), e])
  }

  return (
    <div>
      <PageTitle icon="🔤" title="Glossaire FR / EN" subtitle={`${entries.length} termes. Indispensable pour lire la documentation, les rapports et réussir un entretien en anglais.`} />
      <div className="mb-8 flex flex-wrap gap-2">
        <input className="input max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher en français ou en anglais…" aria-label="Rechercher un terme" />
        <div className="inline-flex rounded-full bg-ink/5 p-1">
          {(['fr', 'en'] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${lang === l ? 'bg-surface shadow-doux' : 'text-muted'}`} aria-pressed={lang === l}>
              Tri {l === 'fr' ? 'FR' : 'EN'}
            </button>
          ))}
        </div>
      </div>
      {Array.from(groups.entries()).map(([letter, items]) => (
        <section key={letter} className="mb-6">
          <h2 className="mb-2 text-lg font-black text-muted">{letter}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {items.map((e) => (
              <div key={e.fr} className="card p-4">
                <div className="font-extrabold">{lang === 'fr' ? e.fr : e.en}</div>
                <div className="text-sm italic text-muted">{lang === 'fr' ? e.en : e.fr}</div>
                <div className="mt-2 text-sm"><Rich text={e.def} /></div>
                <div className="mt-2 text-xs text-muted">{e.source}</div>
              </div>
            ))}
          </div>
        </section>
      ))}
      {list.length === 0 && <p className="text-muted">Aucun terme ne correspond.</p>}
    </div>
  )
}
