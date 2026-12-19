/**
 * Synthèse vocale du navigateur (Web Speech API).
 * Choisit la meilleure voix française disponible et découpe le texte en phrases
 * (les longues utterances sont coupées par certains navigateurs).
 */

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Découpe un texte en phrases (sur . ! ? …) en gardant la ponctuation */
export function splitSentences(text: string): string[] {
  const sentences = (text.match(/[^.!?…]+[.!?…]*/g) ?? [text]).map((s) => s.trim()).filter(Boolean)
  // les phrases très longues sont coupées aux virgules (sous-titres de 2 lignes maximum)
  return sentences.flatMap((s) => {
    if (s.length <= 150) return [s]
    const out: string[] = []
    let cur = ''
    for (const part of s.split(/(?<=[,;:])\s+/)) {
      if (cur && (cur + ' ' + part).length > 130) {
        out.push(cur)
        cur = part
      } else cur = cur ? `${cur} ${part}` : part
    }
    if (cur) out.push(cur)
    return out
  })
}

let cachedVoice: SpeechSynthesisVoice | null | undefined

/** Score de qualité d'une voix : naturelle/neurale > Google > locale > autre */
function voiceScore(v: SpeechSynthesisVoice) {
  let s = 0
  const n = v.name.toLowerCase()
  if (v.lang.toLowerCase().replace('_', '-') === 'fr-fr') s += 50
  else if (v.lang.toLowerCase().startsWith('fr')) s += 30
  else return -1
  if (/natural|neural|online|premium|enhanced|amélioré/.test(n)) s += 30
  if (/google/.test(n)) s += 20
  if (/(denise|henri|vivienne|remy|eloise|amélie|amelie|thomas|audrey|aurélie)/.test(n)) s += 10
  return s
}

export function pickFrenchVoice(): SpeechSynthesisVoice | null {
  if (!speechSupported()) return null
  if (cachedVoice) return cachedVoice
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const best = voices.map((v) => ({ v, s: voiceScore(v) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s)[0]
  cachedVoice = best ? best.v : null
  return cachedVoice
}

if (speechSupported()) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = undefined
    pickFrenchVoice()
  }
}

/**
 * Lit une phrase. Renvoie une fonction d'annulation.
 * `onDone(ok)` est appelé à la fin, en cas d'erreur, ou après un délai de sécurité
 * (certains navigateurs n'émettent jamais l'événement "end"). ok = false si aucune voix n'a parlé.
 */
export function speak(text: string, rate: number, onDone: (ok: boolean) => void): () => void {
  let finished = false
  const start = performance.now()
  const done = (failed = false) => {
    if (finished) return
    finished = true
    clearTimeout(guard)
    // fin anormalement rapide = aucune voix n'a réellement parlé
    const tooFast = performance.now() - start < estimate * 0.2
    onDone(!failed && !tooFast)
  }
  // délai de sécurité : ~ 2,5× la durée estimée de lecture
  const estimate = (text.split(/\s+/).length / 2.6 / rate) * 1000
  const guard = window.setTimeout(() => done(), estimate * 2.5 + 3000)
  if (!speechSupported()) {
    done(true)
    return () => {}
  }
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'fr-FR'
  const v = pickFrenchVoice()
  if (v) u.voice = v
  u.rate = rate
  u.onend = () => done()
  u.onerror = () => done(true)
  window.speechSynthesis.speak(u)
  return () => {
    finished = true
    clearTimeout(guard)
    window.speechSynthesis.cancel()
  }
}

export const stopSpeech = () => {
  if (speechSupported()) window.speechSynthesis.cancel()
}
