/**
 * Lecteur de « vidéo » animée : ce n'est pas un MP4, mais des scènes React animées
 * en fonction de leur avancement t, avec voix off (synthèse vocale du navigateur).
 *
 * Règles de synchronisation :
 *  - chaque scène a une durée de base estimée à partir de son texte (`say`) ;
 *  - la voix lit le texte phrase par phrase ;
 *  - on passe à la scène suivante quand l'animation est finie (t = 1) ET que la voix a fini sa phrase.
 *
 * Raccourcis : Espace/K lecture-pause · ←/J scène précédente · →/L suivante · M voix · C sous-titres · F plein écran
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { VideoSpec } from '@/lib/types'
import { SceneView } from './Scenes'
import { speak, speechSupported, splitSentences, stopSpeech } from '@/lib/speech'

const SPEEDS = [1, 1.25, 0.85] as const
type Speed = (typeof SPEEDS)[number]

/** Durée de base d'une scène (ms) : ~2,5 mots/s, au moins 6 s */
export const sceneDuration = (say: string) => Math.max(6000, (say.split(/\s+/).length / 2.5) * 1000 + 1200)

const mmss = (ms: number) => {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface Props {
  video: VideoSpec
  color: string
  onWatched?: () => void
  onGoExercises?: () => void
}

export function VideoPlayer({ video, color, onWatched, onGoExercises }: Props) {
  const scenes = video.scenes
  const [idx, setIdx] = useState(0)
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [ended, setEnded] = useState(false)
  const [muted, setMuted] = useState(!speechSupported())
  const [subs, setSubs] = useState(true)
  const [speed, setSpeed] = useState<Speed>(1)
  const [sentence, setSentence] = useState(0)
  const [scale, setScale] = useState(0.5)
  const [isFs, setIsFs] = useState(false)
  const [voiceBroken, setVoiceBroken] = useState(false) // aucune voix réelle détectée
  const silent = muted || voiceBroken

  const wrapRef = useRef<HTMLDivElement>(null)
  const stageBoxRef = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const sentenceRef = useRef(0)
  const speechDone = useRef(true)

  const durations = useMemo(() => scenes.map((s) => sceneDuration(s.say)), [scenes])
  const sentences = useMemo(() => splitSentences(scenes[idx].say), [scenes, idx])
  const total = durations.reduce((a, b) => a + b, 0)

  /* ---------------------------------------------------------- mise à l'échelle de la toile 1280×720 */
  useEffect(() => {
    const el = stageBoxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setScale(Math.min(r.width / 1280, r.height / 720))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const h = () => setIsFs(document.fullscreenElement === wrapRef.current)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])

  /* ---------------------------------------------------------- navigation */
  const goTo = useCallback(
    (i: number) => {
      const j = Math.max(0, Math.min(scenes.length - 1, i))
      elapsed.current = 0
      sentenceRef.current = 0
      setSentence(0)
      setT(0)
      setEnded(false)
      setIdx(j)
    },
    [scenes.length],
  )

  const finish = useCallback(() => {
    setPlaying(false)
    setEnded(true)
    stopSpeech()
    onWatched?.()
  }, [onWatched])

  /* ---------------------------------------------------------- voix off */
  useEffect(() => {
    if (!playing) return
    speechDone.current = silent
    if (silent) return
    let cancel = () => {}
    let alive = true
    const say = (i: number) => {
      if (!alive) return
      if (i >= sentences.length) {
        speechDone.current = true
        return
      }
      sentenceRef.current = i
      setSentence(i)
      cancel = speak(sentences[i], speed, (ok) => {
        if (!ok) {
          // pas de voix disponible : on continue en sous-titres, au rythme de l'animation
          setVoiceBroken(true)
          speechDone.current = true
          return
        }
        say(i + 1)
      })
    }
    say(sentenceRef.current)
    return () => {
      alive = false
      cancel()
    }
  }, [playing, silent, speed, idx, sentences])

  /* ---------------------------------------------------------- horloge (requestAnimationFrame) */
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(100, now - last)
      last = now
      elapsed.current += dt * speed
      const tt = Math.min(1, elapsed.current / durations[idx])
      setT(tt)
      if (tt >= 1 && speechDone.current) {
        if (idx >= scenes.length - 1) return finish()
        goTo(idx + 1)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, idx, speed, durations, scenes.length, goTo, finish])

  useEffect(() => () => { stopSpeech() }, [])

  /* ---------------------------------------------------------- commandes */
  const play = () => {
    if (ended) goTo(0)
    setStarted(true)
    setPlaying(true)
  }
  const togglePlay = () => (playing ? setPlaying(false) : play())
  const toggleMute = () => {
    if (!speechSupported()) return
    if (muted) {
      // reprend la voix à la phrase correspondant au moment de l'animation
      const i = timeSentence(sentences, t)
      sentenceRef.current = i
      setSentence(i)
    }
    setMuted((m) => !m)
  }
  const cycleSpeed = () => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else wrapRef.current?.requestFullscreen?.()
  }
  const prev = () => goTo(idx - 1)
  const next = () => (idx >= scenes.length - 1 ? finish() : goTo(idx + 1))

  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key.toLowerCase()
    const map: Record<string, () => void> = {
      ' ': togglePlay, k: togglePlay, arrowleft: prev, j: prev, arrowright: next, l: next, m: toggleMute, c: () => setSubs((s) => !s), f: toggleFs,
    }
    if (map[k]) {
      e.preventDefault()
      map[k]()
    }
  }

  const subtitle = silent ? sentences[timeSentence(sentences, t)] : sentences[sentence]
  const current = durations.slice(0, idx).reduce((a, b) => a + b, 0) + t * durations[idx]

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      onKeyDown={onKey}
      className={`not-prose group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-doux outline-none focus-visible:ring-2 focus-visible:ring-lavande ${isFs ? 'flex flex-col !rounded-none bg-bg' : ''}`}
      aria-label={`Vidéo : ${video.title}. Raccourcis : espace lecture/pause, flèches scènes, M voix, C sous-titres, F plein écran.`}
      role="region"
    >
      {/* ------------------------------------------------ toile 16/9 */}
      <div ref={stageBoxRef} className={`relative w-full ${isFs ? 'flex-1' : 'aspect-video'}`} onClick={() => started && togglePlay()}>
        <div
          className="video-stage absolute text-ink"
          style={{
            transform: `scale(${scale})`,
            left: `calc(50% - ${(1280 * scale) / 2}px)`,
            top: `calc(50% - ${(720 * scale) / 2}px)`,
            background: `radial-gradient(circle at 85% 10%, ${color}55, transparent 45%), radial-gradient(circle at 5% 95%, ${color}40, transparent 40%)`,
          }}
        >
          <SceneView scene={scenes[idx]} t={t} color={color} />
          {subs && started && !ended && subtitle && (
            <div className="absolute bottom-5 left-1/2 max-w-[1100px] -translate-x-1/2 rounded-2xl bg-black/70 px-6 py-3 text-center text-[27px] font-semibold leading-snug text-white">
              {subtitle}
            </div>
          )}
        </div>

        {/* écran d'accueil */}
        {!started && (
          <button className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/70 backdrop-blur-[2px]" onClick={play} aria-label="Lancer la vidéo">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-ink text-3xl text-bg shadow-douxlg transition group-hover:scale-105">▶</span>
            <span className="px-6 text-center text-lg font-black sm:text-2xl">{video.title}</span>
            <span className="text-sm text-muted">≈ {mmss(total)} · {scenes.length} scènes · {speechSupported() ? 'voix off en français' : 'sous-titres (voix indisponible sur ce navigateur)'}</span>
          </button>
        )}

        {/* écran de fin */}
        {ended && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-surface/90 p-4 text-center">
            <div className="text-4xl">🎉</div>
            <div className="text-xl font-black sm:text-2xl">Vidéo terminée !</div>
            <p className="max-w-md text-sm text-muted">Elle est marquée comme vue. Passe maintenant à la pratique : c’est là que tout se fixe.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn-soft" onClick={(e) => { e.stopPropagation(); goTo(0); setPlaying(true) }}>↺ Revoir</button>
              {onGoExercises && <button className="btn-primary" onClick={(e) => { e.stopPropagation(); onGoExercises() }}>✏️ Aller aux exercices</button>}
            </div>
          </div>
        )}
      </div>

      {/* ------------------------------------------------ barre de progression par scène */}
      <div className="flex gap-1 px-3 pt-2" role="group" aria-label="Scènes">
        {scenes.map((s, i) => (
          <button
            key={i}
            onClick={() => { setStarted(true); goTo(i) }}
            className="group/seg relative h-2.5 flex-1 overflow-hidden rounded-full bg-ink/10 hover:h-3.5 transition-all"
            title={`Scène ${i + 1} : ${'title' in s ? s.title : ''}`}
            aria-label={`Aller à la scène ${i + 1}`}
          >
            <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(i < idx || ended ? 1 : i === idx ? t : 0) * 100}%`, background: 'rgb(var(--ink))' }} />
          </button>
        ))}
      </div>

      {/* ------------------------------------------------ commandes */}
      <div className="flex flex-wrap items-center gap-1 px-2 py-2 text-sm sm:gap-2 sm:px-3">
        <Ctl onClick={prev} label="Scène précédente (←)">⏮</Ctl>
        <Ctl onClick={togglePlay} label={playing ? 'Pause (espace)' : 'Lecture (espace)'} strong>{playing ? '⏸' : '▶'}</Ctl>
        <Ctl onClick={next} label="Scène suivante (→)">⏭</Ctl>
        <span className="ml-1 tabular-nums text-xs text-muted">
          {mmss(current / speed)} / {mmss(total / speed)} · scène {idx + 1}/{scenes.length}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <Ctl onClick={toggleMute} label={voiceBroken ? 'Voix indisponible sur ce navigateur : sous-titres seuls' : muted ? 'Activer la voix (M)' : 'Couper la voix (M)'} active={!silent} disabled={!speechSupported() || voiceBroken}>{silent ? '🔇' : '🔊'}</Ctl>
          <Ctl onClick={() => setSubs((s) => !s)} label="Sous-titres (C)" active={subs}>CC</Ctl>
          <Ctl onClick={cycleSpeed} label="Vitesse">{String(speed).replace('.', ',')}×</Ctl>
          <Ctl onClick={toggleFs} label="Plein écran (F)">⛶</Ctl>
        </div>
      </div>
    </div>
  )
}

function Ctl({ children, onClick, label, active, strong, disabled }: { children: React.ReactNode; onClick: () => void; label: string; active?: boolean; strong?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick() }}
      title={label}
      aria-label={label}
      disabled={disabled}
      className={`flex h-9 min-w-9 items-center justify-center rounded-full px-2 font-bold transition disabled:opacity-40 ${strong ? 'bg-ink text-bg' : active ? 'bg-lavande/50 text-ink' : 'hover:bg-ink/10'}`}
    >
      {children}
    </button>
  )
}

/** Sans voix : phrase à afficher selon l'avancement t (proportionnel à la longueur) */
function timeSentence(sentences: string[], t: number) {
  const lens = sentences.map((s) => s.length)
  const tot = lens.reduce((a, b) => a + b, 0) || 1
  let acc = 0
  for (let i = 0; i < lens.length; i++) {
    acc += lens[i] / tot
    if (t < acc) return i
  }
  return sentences.length - 1
}
