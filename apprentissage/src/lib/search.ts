/**
 * Index de recherche globale (⌘K) : matières, chapitres, leçons, formules, glossaire,
 * exercices, questions d'entretien. Les leçons sont chargées à la première ouverture.
 */
import { SUBJECTS } from '@/data/curriculum'
import { BASE_FORMULAS } from '@/data/formulas'
import { BASE_GLOSSARY } from '@/data/glossary'
import { TECH_QUESTIONS } from '@/data/interview'
import { hasLesson, loadAllLessons } from './content'
import { norm } from './format'
import { plain } from './richtext'

export interface SearchItem {
  kind: 'Matière' | 'Leçon' | 'Chapitre' | 'Formule' | 'Glossaire' | 'Exercice' | 'Entretien' | 'Page'
  title: string
  detail?: string
  to: string
  hay: string
}

const item = (i: Omit<SearchItem, 'hay'>): SearchItem => ({ ...i, hay: norm(`${i.title} ${i.detail ?? ''}`) })

export function staticIndex(): SearchItem[] {
  const out: SearchItem[] = [
    ...[
      ['Tableau de bord', '/'], ['Révision', '/revision'], ['Formulaire', '/formulaire'], ['Glossaire', '/glossaire'],
      ['Labo IA & Finance', '/labo'], ['Entretiens', '/entretiens'],
    ].map(([title, to]) => item({ kind: 'Page', title, to })),
  ]
  for (const s of SUBJECTS) {
    out.push(item({ kind: 'Matière', title: `${s.num}. ${s.title}`, detail: s.description, to: `/matiere/${s.id}` }))
    for (const c of s.chapters)
      out.push(item({ kind: hasLesson(s.id, c.slug) ? 'Leçon' : 'Chapitre', title: c.title, detail: `${s.short} · ${c.summary}`, to: hasLesson(s.id, c.slug) ? `/matiere/${s.id}/${c.slug}` : `/matiere/${s.id}` }))
  }
  for (const f of BASE_FORMULAS) out.push(item({ kind: 'Formule', title: f.name, detail: f.subject, to: `/formulaire?q=${encodeURIComponent(f.name)}` }))
  for (const g of BASE_GLOSSARY) out.push(item({ kind: 'Glossaire', title: `${g.fr} · ${g.en}`, detail: plain(g.def), to: `/glossaire?q=${encodeURIComponent(g.fr)}` }))
  for (const t of TECH_QUESTIONS) for (const q of t.items) out.push(item({ kind: 'Entretien', title: plain(q.q), detail: t.theme, to: `/entretiens?q=${encodeURIComponent(plain(q.q).slice(0, 40))}` }))
  return out
}

export async function lessonIndex(): Promise<SearchItem[]> {
  const lessons = await loadAllLessons()
  const out: SearchItem[] = []
  for (const l of lessons) {
    const base = `/matiere/${l.subject.id}/${l.chapter.slug}`
    for (const f of l.mod.formulas) out.push(item({ kind: 'Formule', title: f.name, detail: l.chapter.title, to: `${base}#formules` }))
    for (const g of l.mod.glossary) out.push(item({ kind: 'Glossaire', title: `${g.fr} · ${g.en}`, detail: plain(g.def), to: `/glossaire?q=${encodeURIComponent(g.fr)}` }))
    for (const e of l.mod.exercises) out.push(item({ kind: 'Exercice', title: e.title, detail: l.chapter.title, to: `${base}#exercice-${e.id}` }))
    for (const q of l.mod.interview) out.push(item({ kind: 'Entretien', title: plain(q.q), detail: l.chapter.title, to: `${base}#entretien` }))
  }
  return out
}

/** Tous les mots de la requête doivent apparaître ; le titre compte double */
export function search(items: SearchItem[], query: string, limit = 30): SearchItem[] {
  const words = norm(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return items
    .map((it) => {
      if (!words.every((w) => it.hay.includes(w))) return null
      const t = norm(it.title)
      const score = words.reduce((s, w) => s + (t.includes(w) ? 3 : 1) + (t.startsWith(w) ? 2 : 0), 0)
      return { it, score }
    })
    .filter((x): x is { it: SearchItem; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.it)
}
