import type { NumFormat } from './types'

/** Formate un nombre à la française (espace fine insécable pour les milliers, virgule décimale) */
export function fmt(value: number, format: NumFormat = 'num', decimals = 0): string {
  const n = value.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  if (format === 'pct') return `${n} %`
  if (format === 'mad') return `${n} MAD`
  if (format === 'eur') return `${n} €`
  return n
}

/** Mélange de Fisher-Yates (copie) */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Normalise pour la recherche : minuscules, sans accents */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** Interpolation : progression locale entre a et b (0→1) */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
