/**
 * Rendu des scènes de la vidéo sur une toile virtuelle de 1280×720.
 * Chaque scène est une FONCTION PURE de son avancement t ∈ [0, 1] :
 * même t → même image. C'est ce qui permet de mettre en pause, revenir en arrière
 * ou changer de vitesse sans aucun état caché.
 */
import { Highlight, themes } from 'prism-react-renderer'
import type { Scene, CompareSide } from '@/lib/types'
import { clamp, easeInOut, easeOut, fmt, seg } from '@/lib/format'
import { tex } from '@/lib/richtext'
import { Chart, FILLS, SERIES } from './Chart'

const fadeUp = (k: number, dist = 24) => ({ opacity: k, transform: `translateY(${(1 - k) * dist}px)` })

function SceneTitle({ title, t }: { title: string; t: number }) {
  const k = easeOut(seg(t, 0, 0.12))
  return (
    <div className="absolute left-16 right-16 top-12 text-[46px] font-black leading-tight" style={fadeUp(k)}>
      {title}
    </div>
  )
}

export function SceneView({ scene, t, color }: { scene: Scene; t: number; color: string }) {
  switch (scene.type) {
    /* ---------------------------------------------------------------- title */
    case 'title': {
      const k1 = easeOut(seg(t, 0.05, 0.35))
      const k2 = easeOut(seg(t, 0.25, 0.55))
      return (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-24">
          {/* formes décoratives qui grandissent */}
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="absolute rounded-full" style={{
              width: 220 + i * 90, height: 220 + i * 90, left: i % 2 ? 'auto' : -80 + i * 30, right: i % 2 ? -60 + i * 20 : 'auto',
              top: i < 2 ? -90 + i * 40 : 'auto', bottom: i >= 2 ? -110 + i * 10 : 'auto',
              background: FILLS[(i + 1) % FILLS.length], opacity: 0.35 * easeOut(seg(t, i * 0.08, 0.3 + i * 0.08)),
              transform: `scale(${0.6 + 0.4 * easeOut(seg(t, i * 0.08, 0.4 + i * 0.08))})`,
            }} />
          ))}
          <div className="relative mb-6 rounded-full px-5 py-2 text-[22px] font-extrabold" style={{ background: color, ...fadeUp(k1) }}>🎬 La leçon en vidéo</div>
          <div className="relative text-[64px] font-black leading-[1.08]" style={fadeUp(k1, 40)}>{scene.title}</div>
          {scene.subtitle && <p className="relative mt-6 text-[30px] font-semibold opacity-75" style={fadeUp(k2)}>{scene.subtitle}</p>}
        </div>
      )
    }

    /* ---------------------------------------------------------------- bullets */
    case 'bullets': {
      const n = scene.bullets.length
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <div className="absolute left-20 right-20 top-[170px] space-y-6">
            {scene.bullets.map((b, i) => {
              const k = easeOut(seg(t, 0.1 + (i * 0.7) / n, 0.22 + (i * 0.7) / n))
              return (
                <div key={i} className="flex items-start gap-5 text-[32px] font-semibold leading-snug" style={{ opacity: k, transform: `translateX(${(1 - k) * -40}px)` }}>
                  <span className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[24px] font-black" style={{ background: FILLS[i % FILLS.length] }}>{i + 1}</span>
                  <span dangerouslySetInnerHTML={{ __html: inlineTex(b) }} />
                </div>
              )
            })}
          </div>
        </>
      )
    }

    /* ---------------------------------------------------------------- formula */
    case 'formula': {
      const n = scene.steps.length
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <div className="absolute left-16 right-16 top-[150px] bottom-24 flex flex-col justify-start gap-3 [&_.katex-display]:!my-0">
            {scene.steps.map((s, i) => {
              const k = easeOut(seg(t, 0.08 + (i * 0.75) / n, 0.2 + (i * 0.75) / n))
              const active = t >= 0.08 + (i * 0.75) / n && (i === n - 1 || t < 0.08 + ((i + 1) * 0.75) / n)
              return (
                <div key={i} className="flex items-center gap-6 rounded-3xl px-8 py-3 transition-colors" style={{ ...fadeUp(k), background: active ? color + '55' : 'transparent' }}>
                  <div className="text-[30px] flex-1 text-center" dangerouslySetInnerHTML={{ __html: tex(s.tex, true) }} />
                  {s.note && <div className="w-[340px] text-[23px] font-semibold opacity-80" dangerouslySetInnerHTML={{ __html: inlineTex(s.note) }} />}
                </div>
              )
            })}
          </div>
        </>
      )
    }

    /* ---------------------------------------------------------------- timeline */
    case 'timeline': {
      const n = scene.points.length
      const x0 = 120, x1 = 1160, y = 470
      const px = (i: number) => x0 + (i * (x1 - x0)) / Math.max(1, n - 1)
      const axisK = easeInOut(seg(t, 0.05, 0.3))
      const flows = scene.flows ?? []
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <svg viewBox="0 0 1280 720" className="absolute inset-0" fill="currentColor">
            <defs>
              <marker id="arrA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill={SERIES[0]} /></marker>
              <marker id="arrC" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill={SERIES[1]} /></marker>
            </defs>
            <line x1={x0 - 30} x2={x0 - 30 + (x1 - x0 + 60) * axisK} y1={y} y2={y} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
            {scene.points.map((p, i) => {
              const k = easeOut(seg(t, 0.12 + (i * 0.35) / n, 0.22 + (i * 0.35) / n))
              return (
                <g key={i} opacity={k}>
                  <circle cx={px(i)} cy={y} r={12} fill={color} stroke="currentColor" strokeWidth={3} />
                  <text x={px(i)} y={y + 50} textAnchor="middle" fontSize={24} fontWeight={700} opacity={0.75}>{p.label}</text>
                  {p.value && <text x={px(i)} y={y - 34 - (1 - k) * 20} textAnchor="middle" fontSize={28} fontWeight={900}>{p.value}</text>}
                </g>
              )
            })}
            {flows.map((f, i) => {
              const k = easeInOut(seg(t, 0.5 + (i * 0.4) / Math.max(1, flows.length), 0.62 + (i * 0.4) / Math.max(1, flows.length)))
              const a = px(f.from), b = px(f.to)
              const h = 60 + Math.abs(f.to - f.from) * 28
              const actu = f.kind === 'actualisation'
              const d = `M${a},${y - 70} C${a},${y - 70 - h} ${b},${y - 70 - h} ${b},${y - 70}`
              return (
                <g key={i} opacity={k > 0 ? 1 : 0}>
                  <path d={d} fill="none" stroke={actu ? SERIES[0] : SERIES[1]} strokeWidth={4} strokeDasharray={1400} strokeDashoffset={1400 * (1 - k)} markerEnd={k > 0.95 ? `url(#${actu ? 'arrA' : 'arrC'})` : undefined} />
                  <text x={(a + b) / 2} y={y - 80 - h * 0.75} textAnchor="middle" fontSize={24} fontWeight={800} fill={actu ? SERIES[0] : SERIES[1]} opacity={seg(k, 0.6, 1)}>{f.label}</text>
                </g>
              )
            })}
          </svg>
        </>
      )
    }

    /* ---------------------------------------------------------------- compare */
    case 'compare': {
      const count = easeOut(seg(t, 0.12, 0.6))
      const vk = easeOut(seg(t, 0.7, 0.85))
      const Side = ({ s, i }: { s: CompareSide; i: number }) => (
        <div className="flex-1 rounded-[36px] p-10 text-center" style={{ background: FILLS[i === 0 ? 3 : 2] + 'aa', ...fadeUp(easeOut(seg(t, 0.05 + i * 0.08, 0.2 + i * 0.08))) }}>
          <div className="text-[28px] font-extrabold opacity-80">{s.label}</div>
          <div className="mt-4 text-[84px] font-black tabular-nums leading-none">{fmt(s.value * count, s.format, s.decimals ?? 0)}</div>
        </div>
      )
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <div className="absolute left-16 right-16 top-[180px] flex items-stretch gap-10">
            <Side s={scene.left} i={0} />
            <div className="self-center text-[40px] font-black opacity-50">vs</div>
            <Side s={scene.right} i={1} />
          </div>
          <div className="absolute left-24 right-24 bottom-16 rounded-3xl px-8 py-5 text-center text-[32px] font-extrabold" style={{ background: '#FCE7A0', color: '#2E3138', ...fadeUp(vk) }}>
            {scene.verdict}
          </div>
        </>
      )
    }

    /* ---------------------------------------------------------------- chart */
    case 'chart':
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <div className="absolute left-12 right-12 top-[140px]" style={{ height: scene.caption ? 470 : 540 }}>
            <Chart spec={scene.chart} t={clamp(seg(t, 0.06, 0.95))} width={1180} height={scene.caption ? 470 : 540} fontScale={1.65} />
          </div>
          {scene.caption && (
            <div className="absolute left-24 right-24 bottom-8 text-center text-[26px] font-bold" style={fadeUp(easeOut(seg(t, 0.75, 0.9)))}>
              {scene.caption}
            </div>
          )}
        </>
      )

    /* ---------------------------------------------------------------- code */
    case 'code': {
      const total = scene.code.length
      const shown = Math.floor(total * easeInOut(seg(t, 0.08, 0.75)))
      const visible = scene.code.slice(0, shown)
      const outK = easeOut(seg(t, 0.8, 0.92))
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <div className="absolute left-16 right-16 top-[150px] bottom-10 flex flex-col gap-4">
            <div className="flex-1 overflow-hidden rounded-3xl bg-[#1f2230] p-7 text-[23px] leading-[1.5] font-mono text-white shadow-douxlg">
              <Highlight code={visible || ' '} language="python" theme={themes.nightOwl}>
                {({ tokens, getLineProps, getTokenProps }) => (
                  <pre style={{ background: 'transparent', margin: 0 }}>
                    {tokens.map((line, i) => (
                      <div key={i} {...getLineProps({ line })}>
                        {line.map((tk, k) => <span key={k} {...getTokenProps({ token: tk })} />)}
                        {i === tokens.length - 1 && shown < total && <span className="inline-block w-3 h-6 bg-white/80 align-middle ml-0.5" />}
                      </div>
                    ))}
                  </pre>
                )}
              </Highlight>
            </div>
            {scene.output && (
              <div className="rounded-3xl px-7 py-4 font-mono text-[22px] whitespace-pre" style={{ background: '#A8E6CF', color: '#1f3b30', ...fadeUp(outK) }}>
                {scene.output}
              </div>
            )}
          </div>
        </>
      )
    }

    /* ---------------------------------------------------------------- pipeline */
    case 'pipeline': {
      const n = scene.steps.length
      const w = (1280 - 128 - (n - 1) * 26) / n
      return (
        <>
          <SceneTitle title={scene.title} t={t} />
          <div className="absolute left-16 right-16 top-[230px] flex items-stretch gap-[26px]">
            {scene.steps.map((s, i) => {
              const on = seg(t, 0.1 + (i * 0.75) / n, 0.2 + (i * 0.75) / n)
              const k = easeOut(on)
              return (
                <div key={i} className="relative flex flex-col rounded-[28px] p-5 text-center" style={{
                  width: w, background: on > 0 ? FILLS[i % FILLS.length] : 'rgba(127,127,127,0.12)', color: on > 0 ? '#2E3138' : undefined,
                  transform: `scale(${0.92 + 0.08 * k})`, boxShadow: on > 0 ? `0 12px 30px ${SERIES[i % SERIES.length]}44` : 'none',
                }}>
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/70 text-[26px] font-black text-[#2E3138]">{i + 1}</div>
                  <div className="text-[25px] font-black leading-tight">{s.label}</div>
                  {s.detail && <div className="mt-3 text-[19px] font-semibold leading-snug" style={{ opacity: 0.3 + 0.6 * k }}>{s.detail}</div>}
                  {i < n - 1 && <div className="absolute -right-[24px] top-1/2 -translate-y-1/2 text-[30px] font-black" style={{ opacity: k }}>→</div>}
                </div>
              )
            })}
          </div>
        </>
      )
    }
  }
}

/** Remplace $…$ par du KaTeX dans une chaîne courte */
function inlineTex(s: string) {
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return s.split(/(\$[^$]+\$)/g).map((p) => (p.startsWith('$') ? tex(p.slice(1, -1)) : esc(p))).join('')
}
