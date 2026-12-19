/**
 * Progression sauvegardée dans le localStorage.
 * - lessons   : leçons terminées (id → date ISO)
 * - quiz      : meilleur score en % (clé → 0-100). Clés : "lesson:<id>", "subject:<id>", "revision"
 * - exercises : exercices réussis (id global "<lessonId>#<exId>")
 * - videos    : vidéos vues (id de leçon)
 * - days      : jours d'activité (AAAA-MM-JJ) pour la série de jours
 */
import { useSyncExternalStore } from 'react'

export interface Progress {
  v: 1
  lessons: Record<string, string>
  quiz: Record<string, number>
  exercises: Record<string, boolean>
  videos: Record<string, boolean>
  days: string[]
}

const KEY = 'fz-progress-v1'
const empty = (): Progress => ({ v: 1, lessons: {}, quiz: {}, exercises: {}, videos: {}, days: [] })

function read(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty()
  } catch {
    return empty()
  }
}

let state: Progress = typeof localStorage !== 'undefined' ? read() : empty()
const listeners = new Set<() => void>()

function commit(next: Progress) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* stockage plein ou désactivé : on garde l'état en mémoire */
  }
  listeners.forEach((l) => l())
}

/** Date locale AAAA-MM-JJ */
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Chaque action enregistre le jour comme "jour d'activité" */
function withDay(p: Progress): Progress {
  const t = today()
  return p.days.includes(t) ? p : { ...p, days: [...p.days, t].slice(-400) }
}

export const progress = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  touch: () => commit(withDay(state)),
  completeLesson: (id: string, done = true) => {
    const lessons = { ...state.lessons }
    if (done) lessons[id] = new Date().toISOString()
    else delete lessons[id]
    commit(withDay({ ...state, lessons }))
  },
  saveQuiz: (key: string, pct: number) => {
    const best = Math.max(state.quiz[key] ?? 0, Math.round(pct))
    commit(withDay({ ...state, quiz: { ...state.quiz, [key]: best } }))
  },
  setExercise: (id: string, ok: boolean) => {
    const exercises = { ...state.exercises }
    if (ok) exercises[id] = true
    else delete exercises[id]
    commit(withDay({ ...state, exercises }))
  },
  markVideo: (id: string) => {
    if (!state.videos[id]) commit(withDay({ ...state, videos: { ...state.videos, [id]: true } }))
  },
  reset: () => commit(empty()),
}

/** Hook React : se ré-affiche à chaque changement de progression */
export const useProgress = () => useSyncExternalStore(progress.subscribe, progress.get, progress.get)

/** Série de jours consécutifs (aujourd'hui ou hier inclus) */
export function streak(days: string[]): number {
  const set = new Set(days)
  const d = new Date()
  if (!set.has(today(d))) d.setDate(d.getDate() - 1) // la série tient si tu as travaillé hier
  let n = 0
  while (set.has(today(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
