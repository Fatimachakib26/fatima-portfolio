/**
 * Types partagés par toute la plateforme.
 * Un fichier MDX de leçon exporte : meta, video, quiz, exercises, interview, glossary, formulas.
 */
import type { MDXContent } from 'mdx/types'

/* ------------------------------------------------------------------ Programme */
export type BlockId = 'A' | 'B' | 'C' | 'D' | 'E' | 'H'

export interface Chapter {
  slug: string // nom du fichier MDX (sans extension) dans src/content/<subjectId>/
  title: string
  summary: string
}

export interface Subject {
  id: string // dossier dans src/content/
  num: number
  block: BlockId
  title: string
  short: string // titre court pour les cartes
  emoji: string
  color: string // pastel propre à la matière
  description: string
  prerequisites: number[] // numéros des matières à connaître avant
  outcomes: string[] // ce que tu sauras faire
  chapters: Chapter[]
  /** Schéma Mermaid optionnel (sinon : enchaînement linéaire des chapitres) */
  flow?: string
}

/* ------------------------------------------------------------------ Leçon */
export interface LessonMeta {
  title: string
  duration: number // minutes
  objectives: string[] // 3 maximum
  idea: string // l'idée en une phrase
}

export interface QuizOption {
  text: string
  why: string // explication de CETTE option
}

export interface QuizQuestion {
  q: string
  options: QuizOption[] // exactement 4
  answer: number // index de la bonne option dans `options`
}

export type ExerciseKind = 'calcul' | 'cas' | 'python' | 'excel' | 'daf'

export interface ExerciseMeta {
  id: string
  title: string
  kind: ExerciseKind
  level: 1 | 2 | 3 | 4
  dataset?: string // nom de fichier dans public/data
}

export interface InterviewQA {
  q: string
  a: string
}

export interface GlossaryEntry {
  fr: string
  en: string
  def: string
}

export interface FormulaSpec {
  id: string
  name: string
  tex: string
  vars: [string, string][] // [symbole LaTeX, explication]
  note?: string
}

/* ------------------------------------------------------------------ Vidéo */
export type NumFormat = 'pct' | 'mad' | 'num' | 'eur'

export interface CompareSide {
  label: string
  value: number
  format?: NumFormat
  decimals?: number
}

export type ChartSpec =
  | { kind: 'bar'; data: { label: string; value: number; color?: string }[]; format?: NumFormat; decimals?: number }
  | { kind: 'line'; series: { name: string; points: [number, number][]; color?: string }[]; xLabel?: string; yLabel?: string; yFormat?: NumFormat }
  | { kind: 'distribution'; series: { name: string; mean: number; sd: number; color?: string }[]; threshold?: number; xLabel?: string }
  | { kind: 'waterfall'; start: { label: string; value: number }; steps: { label: string; value: number }[]; endLabel: string; format?: NumFormat; baseline?: number; decimals?: number }
  | { kind: 'forecast'; labels: string[]; actual: (number | null)[]; forecast: (number | null)[]; lower: (number | null)[]; upper: (number | null)[] }
  | { kind: 'frontier'; points: { risk: number; ret: number; label?: string }[]; highlight?: { risk: number; ret: number; label: string } }
  | { kind: 'roc'; curves: { name: string; auc: number; points: [number, number][]; color?: string }[] }
  | { kind: 'scatter'; points: { x: number; y: number; group: number }[]; centers?: { x: number; y: number }[]; xLabel?: string; yLabel?: string }

export type Scene =
  | { type: 'title'; title: string; subtitle?: string; say: string }
  | { type: 'bullets'; title: string; bullets: string[]; say: string }
  | { type: 'formula'; title: string; steps: { tex: string; note?: string }[]; say: string }
  | {
      type: 'timeline'
      title: string
      points: { label: string; value?: string }[]
      flows?: { from: number; to: number; label: string; kind: 'actualisation' | 'capitalisation' }[]
      say: string
    }
  | { type: 'compare'; title: string; left: CompareSide; right: CompareSide; verdict: string; say: string }
  | { type: 'chart'; title: string; chart: ChartSpec; caption?: string; say: string }
  | { type: 'code'; title: string; code: string; output?: string; say: string }
  | { type: 'pipeline'; title: string; steps: { label: string; detail?: string }[]; say: string }

export interface VideoSpec {
  title: string
  scenes: Scene[]
}

/* ------------------------------------------------------------------ Module MDX */
export interface LessonModule {
  default: MDXContent
  meta: LessonMeta
  video: VideoSpec
  quiz: QuizQuestion[]
  exercises: ExerciseMeta[]
  interview: InterviewQA[]
  glossary: GlossaryEntry[]
  formulas: FormulaSpec[]
}

export interface LoadedLesson {
  id: string // "<subjectId>/<slug>"
  subject: Subject
  chapter: Chapter
  index: number // position du chapitre dans la matière
  mod: LessonModule
}
