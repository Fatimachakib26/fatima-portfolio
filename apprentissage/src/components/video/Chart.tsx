/**
 * Graphiques SVG animés. Le rendu est une FONCTION PURE de t ∈ [0, 1] :
 * t = 0 → rien n'est dessiné, t = 1 → graphique complet.
 * Utilisé par la scène vidéo `chart` et par le composant statique <Graphique> (t = 1).
 */
import type { ChartSpec } from '@/lib/types'
import { easeOut, fmt, seg } from '@/lib/format'

export const SERIES = ['#7B5FC9', '#2E9E74', '#D9693B', '#2F86B8', '#C9487A', '#B38B12']
export const FILLS = ['#C9B8F0', '#A8E6CF', '#FFC8A8', '#A8D8F0', '#F4B8C8', '#FCE7A0']

interface Props {
  spec: ChartSpec
  t?: number
  width?: number
  height?: number
  fontScale?: number
}

const M = { l: 70, r: 30, t: 34, b: 56 }

function ticks(min: number, max: number, n = 5) {
  const span = max - min || 1
  const step0 = span / n
  const mag = Math.pow(10, Math.floor(Math.log10(step0)))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= step0) ?? step0
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(10))
  return out
}

const shortNum = (v: number) =>
  Math.abs(v) >= 1e6 ? `${fmt(v / 1e6, 'num', 1)} M` : Math.abs(v) >= 1e4 ? `${fmt(v / 1e3, 'num', 0)} k` : fmt(v, 'num', Math.abs(v) < 10 && v % 1 ? 2 : 0)

export function Chart({ spec, t = 1, width = 900, height = 460, fontScale = 1 }: Props) {
  const W = width
  const H = height
  const pw = W - M.l - M.r
  const ph = H - M.t - M.b
  const fs = 15 * fontScale
  const clipId = `clip-${spec.kind}-${Math.round(W)}-${Math.round(H)}`

  const axes = (xs: { v: number; label: string }[], ys: number[], sx: (v: number) => number, sy: (v: number) => number, xLabel?: string, yLabel?: string, yf = shortNum) => (
    <g fontSize={fs * 0.85} fill="currentColor">
      {ys.map((v) => (
        <g key={`y${v}`}>
          <line x1={M.l} x2={W - M.r} y1={sy(v)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.08} />
          <text x={M.l - 10} y={sy(v) + 5} textAnchor="end" opacity={0.7}>{yf(v)}</text>
        </g>
      ))}
      {xs.map((x, i) => (
        <text key={`x${i}`} x={sx(x.v)} y={H - M.b + 22} textAnchor="middle" opacity={0.7}>{x.label}</text>
      ))}
      <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="currentColor" strokeOpacity={0.35} />
      {xLabel && <text x={M.l + pw / 2} y={H - 8} textAnchor="middle" fontWeight={700} opacity={0.8}>{xLabel}</text>}
      {/* libellé de l'axe Y au-dessus de l'axe (horizontal) : ne chevauche jamais les graduations */}
      {yLabel && <text x={M.l} y={M.t - 12} textAnchor="start" fontWeight={700} opacity={0.8}>{yLabel}</text>}
    </g>
  )

  let body: React.ReactNode = null

  switch (spec.kind) {
    /* ------------------------------------------------------------ barres */
    case 'bar': {
      const max = Math.max(...spec.data.map((d) => d.value), 0) * 1.15 || 1
      const min = Math.min(0, ...spec.data.map((d) => d.value))
      const sy = (v: number) => M.t + ph - ((v - min) / (max - min)) * ph
      const bw = (pw / spec.data.length) * 0.62
      body = (
        <>
          {axes([], ticks(min, max), () => 0, sy, undefined, undefined, (v) => fmt(v, spec.format === 'pct' ? 'num' : 'num', 0) + (spec.format === 'pct' ? ' %' : ''))}
          {spec.data.map((d, i) => {
            const k = easeOut(seg(t, 0.05 + (i * 0.6) / spec.data.length, 0.35 + (i * 0.6) / spec.data.length))
            const x = M.l + (i + 0.5) * (pw / spec.data.length) - bw / 2
            const y0 = sy(0)
            const y1 = sy(d.value * k)
            return (
              <g key={i}>
                <rect x={x} y={Math.min(y0, y1)} width={bw} height={Math.abs(y0 - y1)} rx={8} fill={d.color ?? FILLS[i % FILLS.length]} stroke={SERIES[i % SERIES.length]} strokeOpacity={0.5} />
                <text x={x + bw / 2} y={H - M.b + 22} textAnchor="middle" fontSize={fs * 0.9} fill="currentColor" opacity={0.8}>{d.label}</text>
                {k > 0.95 && (
                  <text x={x + bw / 2} y={Math.min(y0, y1) - 8} textAnchor="middle" fontSize={fs} fontWeight={800} fill="currentColor">
                    {fmt(d.value, spec.format, spec.decimals ?? 0)}
                  </text>
                )}
              </g>
            )
          })}
        </>
      )
      break
    }

    /* ------------------------------------------------------------ courbes */
    case 'line': {
      const all = spec.series.flatMap((s) => s.points)
      const xmin = Math.min(...all.map((p) => p[0])), xmax = Math.max(...all.map((p) => p[0]))
      const ymin = Math.min(0, ...all.map((p) => p[1])), ymax = Math.max(...all.map((p) => p[1])) * 1.1
      const sx = (v: number) => M.l + ((v - xmin) / (xmax - xmin || 1)) * pw
      const sy = (v: number) => M.t + ph - ((v - ymin) / (ymax - ymin || 1)) * ph
      const xt = ticks(xmin, xmax, 6).map((v) => ({ v, label: shortNum(v) }))
      body = (
        <>
          <defs><clipPath id={clipId}><rect x={M.l - 5} y={0} width={(pw + 10) * easeOut(seg(t, 0.05, 0.85))} height={H} /></clipPath></defs>
          {axes(xt, ticks(ymin, ymax), sx, sy, spec.xLabel, spec.yLabel, spec.yFormat === 'pct' ? (v) => `${fmt(v)} %` : shortNum)}
          <g clipPath={`url(#${clipId})`}>
            {spec.series.map((s, i) => (
              <path key={s.name} d={s.points.map((p, j) => `${j ? 'L' : 'M'}${sx(p[0])},${sy(p[1])}`).join('')} fill="none" stroke={s.color ?? SERIES[i % SERIES.length]} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </g>
          <Legend items={spec.series.map((s, i) => ({ name: s.name, color: s.color ?? SERIES[i % SERIES.length] }))} x={M.l + 10} y={M.t + 6} fs={fs} opacity={seg(t, 0.6, 0.9)} />
        </>
      )
      break
    }

    /* ------------------------------------------------------------ distributions (ex. scores des bons / mauvais payeurs) */
    case 'distribution': {
      const xmin = Math.min(...spec.series.map((s) => s.mean - 3.2 * s.sd))
      const xmax = Math.max(...spec.series.map((s) => s.mean + 3.2 * s.sd))
      const dens = (x: number, m: number, sd: number) => Math.exp(-0.5 * ((x - m) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI))
      const ymax = Math.max(...spec.series.map((s) => dens(s.mean, s.mean, s.sd))) * 1.15
      const sx = (v: number) => M.l + ((v - xmin) / (xmax - xmin)) * pw
      const sy = (v: number) => M.t + ph - (v / ymax) * ph
      const N = 120
      const xs = Array.from({ length: N + 1 }, (_, i) => xmin + ((xmax - xmin) * i) / N)
      const xt = ticks(xmin, xmax, 6).map((v) => ({ v, label: shortNum(v) }))
      const thrK = seg(t, 0.65, 0.85)
      body = (
        <>
          <defs><clipPath id={clipId}><rect x={0} y={0} width={M.l + pw * easeOut(seg(t, 0.05, 0.6))} height={H} /></clipPath></defs>
          {axes(xt, [], sx, sy, spec.xLabel)}
          <g clipPath={`url(#${clipId})`}>
            {spec.series.map((s, i) => {
              const d = xs.map((x, j) => `${j ? 'L' : 'M'}${sx(x)},${sy(dens(x, s.mean, s.sd))}`).join('')
              return (
                <g key={s.name}>
                  <path d={`${d}L${sx(xmax)},${sy(0)}L${sx(xmin)},${sy(0)}Z`} fill={s.color ?? FILLS[i]} opacity={0.45} />
                  <path d={d} fill="none" stroke={SERIES[i]} strokeWidth={3.5} />
                </g>
              )
            })}
          </g>
          {spec.threshold !== undefined && thrK > 0 && (
            <g opacity={thrK}>
              <line x1={sx(spec.threshold)} x2={sx(spec.threshold)} y1={M.t} y2={H - M.b} stroke="currentColor" strokeWidth={3} strokeDasharray="8 6" />
              <text x={sx(spec.threshold) + 8} y={M.t + 18} fontSize={fs} fontWeight={800} fill="currentColor">seuil {fmt(spec.threshold, 'num', spec.threshold % 1 ? 2 : 0)}</text>
            </g>
          )}
          <Legend items={spec.series.map((s, i) => ({ name: s.name, color: SERIES[i] }))} x={W - M.r - 260} y={M.t + 6} fs={fs} opacity={seg(t, 0.4, 0.7)} />
        </>
      )
      break
    }

    /* ------------------------------------------------------------ cascade (Budget vs Réalisé, décomposition SHAP…) */
    case 'waterfall': {
      const bars: { label: string; from: number; to: number; type: 'total' | 'up' | 'down' }[] = []
      let cur = spec.start.value
      const base = spec.baseline ?? 0 // axe tronqué possible (ex. 500 points) pour lire de petits écarts
      bars.push({ label: spec.start.label, from: base, to: cur, type: 'total' })
      for (const s of spec.steps) {
        bars.push({ label: s.label, from: cur, to: cur + s.value, type: s.value >= 0 ? 'up' : 'down' })
        cur += s.value
      }
      bars.push({ label: spec.endLabel, from: base, to: cur, type: 'total' })
      const vals = bars.flatMap((b) => [b.from, b.to])
      const vmin = Math.min(base, ...vals), vmax = base + (Math.max(...vals) - base) * 1.12
      const wf = (v: number) => (spec.decimals != null ? fmt(v, 'num', spec.decimals) : shortNum(v))
      const sy = (v: number) => M.t + ph - ((v - vmin) / (vmax - vmin)) * ph
      const slot = pw / bars.length
      const bw = slot * 0.6
      body = (
        <>
          {axes([], ticks(vmin, vmax), () => 0, sy, undefined, undefined, shortNum)}
          {bars.map((b, i) => {
            const k = easeOut(seg(t, 0.05 + (i * 0.75) / bars.length, 0.05 + ((i + 1) * 0.75) / bars.length))
            if (k <= 0) return null
            const x = M.l + i * slot + (slot - bw) / 2
            const to = b.from + (b.to - b.from) * k
            const fill = b.type === 'total' ? '#C9B8F0' : b.type === 'up' ? '#A8E6CF' : '#FFC8A8'
            const delta = b.to - b.from
            return (
              <g key={i}>
                <rect x={x} y={Math.min(sy(b.from), sy(to))} width={bw} height={Math.max(2, Math.abs(sy(b.from) - sy(to)))} rx={6} fill={fill} stroke="currentColor" strokeOpacity={0.15} />
                {i < bars.length - 1 && k >= 1 && <line x1={x + bw} x2={x + slot} y1={sy(b.to)} y2={sy(b.to)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 4" />}
                <text x={x + bw / 2} y={H - M.b + 20} textAnchor="middle" fontSize={fs * 0.78} fill="currentColor" opacity={0.85}>{b.label}</text>
                {k >= 1 && (
                  <text x={x + bw / 2} y={Math.min(sy(b.from), sy(b.to)) - 8} textAnchor="middle" fontSize={fs * 0.9} fontWeight={800} fill="currentColor">
                    {b.type === 'total' ? wf(b.to) : `${delta > 0 ? '+' : '−'}${wf(Math.abs(delta))}`}
                  </text>
                )}
              </g>
            )
          })}
        </>
      )
      break
    }

    /* ------------------------------------------------------------ prévision contre réel, avec intervalle */
    case 'forecast': {
      const n = spec.labels.length
      const vals = [...spec.actual, ...spec.forecast, ...spec.lower, ...spec.upper].filter((v): v is number => v !== null)
      const ymin = Math.min(...vals) * 0.92, ymax = Math.max(...vals) * 1.06
      const sx = (i: number) => M.l + (i / (n - 1)) * pw
      const sy = (v: number) => M.t + ph - ((v - ymin) / (ymax - ymin)) * ph
      const path = (arr: (number | null)[]) => arr.map((v, i) => (v === null ? '' : `${arr[i - 1] == null ? 'M' : 'L'}${sx(i)},${sy(v)}`)).join('')
      const idx = spec.upper.map((v, i) => (v === null ? -1 : i)).filter((i) => i >= 0)
      const band = idx.length ? `M${idx.map((i) => `${sx(i)},${sy(spec.upper[i]!)}`).join('L')}L${[...idx].reverse().map((i) => `${sx(i)},${sy(spec.lower[i]!)}`).join('L')}Z` : ''
      const step = Math.ceil(n / 8)
      body = (
        <>
          <defs><clipPath id={clipId}><rect x={0} y={0} width={M.l + pw * easeOut(seg(t, 0.05, 0.85))} height={H} /></clipPath></defs>
          {axes(spec.labels.map((l, i) => ({ v: i, label: i % step === 0 ? l : '' })), ticks(ymin, ymax), sx, sy, undefined, undefined, shortNum)}
          <g clipPath={`url(#${clipId})`}>
            <path d={band} fill="#C9B8F0" opacity={0.35 * seg(t, 0.3, 0.6)} />
            <path d={path(spec.actual)} fill="none" stroke={SERIES[1]} strokeWidth={4} />
            <path d={path(spec.forecast)} fill="none" stroke={SERIES[0]} strokeWidth={4} strokeDasharray="10 7" />
          </g>
          <Legend items={[{ name: 'Réel', color: SERIES[1] }, { name: 'Prévision', color: SERIES[0] }, { name: 'Intervalle', color: '#C9B8F0' }]} x={M.l + 10} y={M.t + 6} fs={fs} opacity={seg(t, 0.5, 0.8)} />
        </>
      )
      break
    }

    /* ------------------------------------------------------------ frontière efficiente */
    case 'frontier': {
      const pts = spec.points
      const rmax = Math.max(...pts.map((p) => p.risk)) * 1.1, emax = Math.max(...pts.map((p) => p.ret)) * 1.15
      const sx = (v: number) => M.l + (v / rmax) * pw
      const sy = (v: number) => M.t + ph - (v / emax) * ph
      const sorted = [...pts].sort((a, b) => a.risk - b.risk)
      body = (
        <>
          {axes(ticks(0, rmax).map((v) => ({ v, label: `${fmt(v)} %` })), ticks(0, emax), sx, sy, 'Risque (volatilité)', 'Rendement espéré', (v) => `${fmt(v)} %`)}
          <path d={sorted.map((p, i) => `${i ? 'L' : 'M'}${sx(p.risk)},${sy(p.ret)}`).join('')} fill="none" stroke={SERIES[0]} strokeWidth={4} strokeDasharray={2000} strokeDashoffset={2000 * (1 - easeOut(seg(t, 0.1, 0.7)))} />
          {pts.map((p, i) => (
            <g key={i} opacity={seg(t, 0.1 + i * 0.05, 0.25 + i * 0.05)}>
              <circle cx={sx(p.risk)} cy={sy(p.ret)} r={7} fill={FILLS[i % FILLS.length]} stroke={SERIES[i % SERIES.length]} strokeWidth={2} />
              {p.label && <text x={sx(p.risk) + 10} y={sy(p.ret) + 5} fontSize={fs * 0.85} fill="currentColor">{p.label}</text>}
            </g>
          ))}
          {spec.highlight && (
            <g opacity={seg(t, 0.75, 0.9)}>
              <circle cx={sx(spec.highlight.risk)} cy={sy(spec.highlight.ret)} r={12} fill="#FCE7A0" stroke="currentColor" strokeWidth={2.5} />
              <text x={sx(spec.highlight.risk) + 16} y={sy(spec.highlight.ret) - 10} fontSize={fs} fontWeight={800} fill="currentColor">{spec.highlight.label}</text>
            </g>
          )}
        </>
      )
      break
    }

    /* ------------------------------------------------------------ courbe ROC */
    case 'roc': {
      const sx = (v: number) => M.l + v * pw
      const sy = (v: number) => M.t + ph - v * ph
      const pct = [0, 0.2, 0.4, 0.6, 0.8, 1]
      body = (
        <>
          {axes(pct.map((v) => ({ v, label: `${v * 100} %` })), pct, sx, sy, 'Faux positifs (bons clients refusés)', 'Vrais positifs (défauts détectés)', (v) => `${Math.round(v * 100)} %`)}
          <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(1)} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="6 6" />
          <text x={sx(0.62)} y={sy(0.55)} fontSize={fs * 0.85} fill="currentColor" opacity={0.6} transform={`rotate(-${(Math.atan(ph / pw) * 180) / Math.PI} ${sx(0.62)} ${sy(0.55)})`}>hasard (AUC = 0,5)</text>
          {spec.curves.map((c, i) => {
            const k = easeOut(seg(t, 0.1 + i * 0.25, 0.55 + i * 0.25))
            const n = Math.max(2, Math.ceil(c.points.length * k))
            const pts = c.points.slice(0, n)
            const col = c.color ?? SERIES[i % SERIES.length]
            return (
              <g key={c.name}>
                <path d={pts.map((p, j) => `${j ? 'L' : 'M'}${sx(p[0])},${sy(p[1])}`).join('')} fill="none" stroke={col} strokeWidth={4} strokeLinejoin="round" />
                {k >= 1 && <text x={sx(0.55)} y={sy(0.12 + i * 0.1)} fontSize={fs} fontWeight={800} fill={col}>{c.name} : AUC = {fmt(c.auc, 'num', 2)}</text>}
              </g>
            )
          })}
        </>
      )
      break
    }

    /* ------------------------------------------------------------ nuage de points (segmentation) */
    case 'scatter': {
      const xs = spec.points.map((p) => p.x), ys = spec.points.map((p) => p.y)
      const xmin = Math.min(...xs), xmax = Math.max(...xs), ymin = Math.min(...ys), ymax = Math.max(...ys)
      const padx = (xmax - xmin) * 0.06, pady = (ymax - ymin) * 0.08
      const sx = (v: number) => M.l + ((v - xmin + padx) / (xmax - xmin + 2 * padx)) * pw
      const sy = (v: number) => M.t + ph - ((v - ymin + pady) / (ymax - ymin + 2 * pady)) * ph
      const colorK = seg(t, 0.45, 0.75) // les points prennent la couleur de leur segment
      body = (
        <>
          {axes(ticks(xmin, xmax).map((v) => ({ v, label: shortNum(v) })), ticks(ymin, ymax), sx, sy, spec.xLabel, spec.yLabel)}
          {spec.points.map((p, i) => (
            <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={6} opacity={seg(t, (i / spec.points.length) * 0.35, (i / spec.points.length) * 0.35 + 0.1)}
              fill={colorK > 0.5 ? FILLS[p.group % FILLS.length] : '#BFC2C8'} stroke={colorK > 0.5 ? SERIES[p.group % SERIES.length] : '#8A8E97'} strokeWidth={1.5} />
          ))}
          {spec.centers?.map((c, i) => (
            <g key={i} opacity={seg(t, 0.75 + i * 0.04, 0.85 + i * 0.04)}>
              <circle cx={sx(c.x)} cy={sy(c.y)} r={14} fill="none" stroke={SERIES[i % SERIES.length]} strokeWidth={4} />
              <text x={sx(c.x)} y={sy(c.y) + 6} textAnchor="middle" fontSize={fs} fontWeight={900} fill={SERIES[i % SERIES.length]}>✕</text>
            </g>
          ))}
        </>
      )
      break
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Graphique" style={{ display: 'block', fontFamily: 'Nunito, sans-serif' }}>
      {body}
    </svg>
  )
}

function Legend({ items, x, y, fs, opacity = 1 }: { items: { name: string; color: string }[]; x: number; y: number; fs: number; opacity?: number }) {
  return (
    <g opacity={opacity} fontSize={fs * 0.9} fill="currentColor">
      {items.map((it, i) => (
        <g key={it.name} transform={`translate(${x}, ${y + i * (fs * 1.5)})`}>
          <rect width={fs * 1.6} height={fs * 0.55} y={fs * 0.2} rx={3} fill={it.color} />
          <text x={fs * 2.1} y={fs * 0.75} fontWeight={700}>{it.name}</text>
        </g>
      ))}
    </g>
  )
}

/** Composant MDX : graphique statique (t = 1) dans une carte */
export function Graphique({ spec, caption }: { spec: ChartSpec; caption?: string }) {
  return (
    <figure className="card my-6 p-3 sm:p-5">
      <Chart spec={spec} />
      {caption && <figcaption className="mt-2 text-center text-sm text-muted">{caption}</figcaption>}
    </figure>
  )
}
