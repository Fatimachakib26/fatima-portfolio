/**
 * Chargement des leçons MDX.
 * Les fichiers sont découverts automatiquement : src/content/<idMatière>/<slugChapitre>.mdx
 * Le dossier _modele (fichier modèle) est exclu.
 */
import { SUBJECTS } from '@/data/curriculum'
import type { LessonModule, LoadedLesson, Subject } from './types'

const modules = import.meta.glob<LessonModule>(['/src/content/*/*.mdx', '!/src/content/_modele/*.mdx'])

export const lessonKey = (subjectId: string, slug: string) => `/src/content/${subjectId}/${slug}.mdx`

/** La leçon est-elle rédigée (fichier présent) ? */
export const hasLesson = (subjectId: string, slug: string) => lessonKey(subjectId, slug) in modules

/** Leçons disponibles d'une matière, dans l'ordre des chapitres */
export const availableChapters = (s: Subject) => s.chapters.filter((c) => hasLesson(s.id, c.slug))

/** Toutes les leçons disponibles, dans l'ordre pédagogique global */
export const allAvailable = () =>
  SUBJECTS.flatMap((s) =>
    s.chapters.map((c, index) => ({ subject: s, chapter: c, index, id: `${s.id}/${c.slug}` })).filter((x) => hasLesson(x.subject.id, x.chapter.slug)),
  )

const cache = new Map<string, Promise<LoadedLesson>>()

export function loadLesson(subjectId: string, slug: string): Promise<LoadedLesson> {
  const id = `${subjectId}/${slug}`
  if (!cache.has(id)) {
    const loader = modules[lessonKey(subjectId, slug)]
    const subject = SUBJECTS.find((s) => s.id === subjectId)
    const index = subject?.chapters.findIndex((c) => c.slug === slug) ?? -1
    if (!loader || !subject || index < 0) return Promise.reject(new Error(`Leçon introuvable : ${id}`))
    cache.set(id, loader().then((mod) => ({ id, subject, chapter: subject.chapters[index], index, mod })))
  }
  return cache.get(id)!
}

let all: Promise<LoadedLesson[]> | null = null
/** Charge toutes les leçons rédigées (pour la révision, le glossaire, le labo, la recherche…) */
export function loadAllLessons(): Promise<LoadedLesson[]> {
  if (!all) all = Promise.all(allAvailable().map((x) => loadLesson(x.subject.id, x.chapter.slug)))
  return all
}

/** Leçon précédente / suivante parmi les leçons disponibles (toutes matières confondues) */
export function neighbours(id: string) {
  const list = allAvailable()
  const i = list.findIndex((x) => x.id === id)
  return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null }
}
