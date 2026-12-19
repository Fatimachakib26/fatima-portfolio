/**
 * Schémas SVG faits main, réutilisables dans les leçons.
 * Ils utilisent currentColor pour s'adapter au mode sombre.
 */
import { fmt } from '@/lib/format'

const Fig = ({ children, caption, vb }: { children: React.ReactNode; caption?: string; vb: string }) => (
  <figure className="card my-6 p-4">
    <svg viewBox={vb} width="100%" role="img" aria-label={caption} style={{ fontFamily: 'Nunito, sans-serif', display: 'block' }}>
      {children}
    </svg>
    {caption && <figcaption className="mt-2 text-center text-sm text-muted">{caption}</figcaption>}
  </figure>
)

/** Courbe logistique : score z → probabilité de défaut, avec des points annotés */
export function SchemaSigmoide({ points = [], caption }: { points?: { z: number; label: string }[]; caption?: string }) {
  const W = 760, H = 330, L = 60, R = 20, T = 20, B = 50
  const sx = (z: number) => L + ((z + 6) / 12) * (W - L - R)
  const sy = (p: number) => T + (1 - p) * (H - T - B)
  const sig = (z: number) => 1 / (1 + Math.exp(-z))
  const d = Array.from({ length: 121 }, (_, i) => -6 + i * 0.1).map((z, i) => `${i ? 'L' : 'M'}${sx(z)},${sy(sig(z))}`).join('')
  return (
    <Fig vb={`0 0 ${W} ${H}`} caption={caption ?? 'La fonction logistique transforme un score z (de −∞ à +∞) en probabilité (de 0 à 1).'}>
      <g fill="currentColor" fontSize={14}>
        {[0, 0.25, 0.5, 0.75, 1].map((p) => (
          <g key={p}>
            <line x1={L} x2={W - R} y1={sy(p)} y2={sy(p)} stroke="currentColor" strokeOpacity={0.08} />
            <text x={L - 8} y={sy(p) + 5} textAnchor="end" opacity={0.7}>{fmt(p * 100)} %</text>
          </g>
        ))}
        {[-6, -4, -2, 0, 2, 4, 6].map((z) => <text key={z} x={sx(z)} y={H - B + 22} textAnchor="middle" opacity={0.7}>{z}</text>)}
        <text x={(W + L) / 2} y={H - 6} textAnchor="middle" fontWeight={700}>score linéaire z</text>
        <path d={d} fill="none" stroke="#7B5FC9" strokeWidth={4} />
        {points.map((p, i) => (
          <g key={i}>
            <line x1={sx(p.z)} x2={sx(p.z)} y1={sy(0)} y2={sy(sig(p.z))} stroke="#2E9E74" strokeDasharray="4 4" />
            <circle cx={sx(p.z)} cy={sy(sig(p.z))} r={7} fill="#A8E6CF" stroke="#2E9E74" strokeWidth={2.5} />
            <text x={sx(p.z) + 10} y={sy(sig(p.z)) - 10} fontWeight={800}>{p.label}</text>
          </g>
        ))}
      </g>
    </Fig>
  )
}

/** Matrice de confusion annotée */
export function MatriceConfusion({ tp, fp, fn, tn, pos = 'Défaut', neg = 'Sain', caption }: { tp: number; fp: number; fn: number; tn: number; pos?: string; neg?: string; caption?: string }) {
  const cell = (x: number, y: number, v: number, title: string, sub: string, color: string) => (
    <g>
      <rect x={x} y={y} width={230} height={110} rx={16} fill={color} />
      <text x={x + 115} y={y + 42} textAnchor="middle" fontSize={30} fontWeight={900} fill="#2E3138">{fmt(v)}</text>
      <text x={x + 115} y={y + 70} textAnchor="middle" fontSize={15} fontWeight={800} fill="#2E3138">{title}</text>
      <text x={x + 115} y={y + 92} textAnchor="middle" fontSize={13} fill="#2E3138" opacity={0.75}>{sub}</text>
    </g>
  )
  return (
    <Fig vb="0 0 680 330" caption={caption}>
      <g fill="currentColor" fontSize={15} fontWeight={800}>
        <text x={420} y={22} textAnchor="middle">Réalité</text>
        <text x={305} y={50} textAnchor="middle" opacity={0.8}>{pos}</text>
        <text x={545} y={50} textAnchor="middle" opacity={0.8}>{neg}</text>
        <text x={40} y={190} textAnchor="middle" transform="rotate(-90 40 190)">Prédiction du modèle</text>
        <text x={120} y={125} textAnchor="middle" opacity={0.8}>« {pos} »</text>
        <text x={120} y={245} textAnchor="middle" opacity={0.8}>« {neg} »</text>
      </g>
      {cell(190, 65, tp, 'Vrais positifs (VP)', 'bien détectés', '#A8E6CF')}
      {cell(430, 65, fp, 'Faux positifs (FP)', 'fausses alertes', '#FFC8A8')}
      {cell(190, 185, fn, 'Faux négatifs (FN)', 'ratés : le plus cher', '#F4B8C8')}
      {cell(430, 185, tn, 'Vrais négatifs (VN)', 'bien laissés passer', '#A8D8F0')}
    </Fig>
  )
}

/** Découpage temporel train / validation / test et zone de fuite */
export function SchemaDecoupage({ caption }: { caption?: string }) {
  const seg = (x: number, w: number, color: string, label: string, sub: string) => (
    <g>
      <rect x={x} y={70} width={w} height={70} rx={14} fill={color} />
      <text x={x + w / 2} y={100} textAnchor="middle" fontSize={17} fontWeight={900} fill="#2E3138">{label}</text>
      <text x={x + w / 2} y={123} textAnchor="middle" fontSize={13} fill="#2E3138">{sub}</text>
    </g>
  )
  return (
    <Fig vb="0 0 760 230" caption={caption ?? 'On apprend sur le passé, on règle sur une période plus récente, on juge sur la période la plus récente, jamais vue.'}>
      <g fill="currentColor">
        <text x={20} y={40} fontSize={15} fontWeight={800}>Date de décision du crédit →</text>
        {seg(20, 380, '#C9B8F0', 'Entraînement', '2021 – 2023 : le modèle apprend')}
        {seg(410, 160, '#FCE7A0', 'Validation', '2024 : réglages')}
        {seg(580, 160, '#A8E6CF', 'Test (hors temps)', '2025 : note finale')}
        <line x1={20} x2={740} y1={165} y2={165} stroke="currentColor" strokeWidth={2} />
        <text x={20} y={200} fontSize={13.5} opacity={0.85}>⚠️ Fuite de données : utiliser une information connue APRÈS la date de décision (ex. « nb de relances » ou « statut contentieux »).</text>
      </g>
    </Fig>
  )
}

/** Petit arbre de décision de scoring */
export function SchemaArbre({ caption }: { caption?: string }) {
  const node = (x: number, y: number, text: string, sub: string, color: string, w = 210) => (
    <g>
      <rect x={x - w / 2} y={y} width={w} height={58} rx={14} fill={color} />
      <text x={x} y={y + 25} textAnchor="middle" fontSize={15} fontWeight={900} fill="#2E3138">{text}</text>
      <text x={x} y={y + 45} textAnchor="middle" fontSize={12.5} fill="#2E3138">{sub}</text>
    </g>
  )
  const edge = (x1: number, y1: number, x2: number, y2: number, label: string) => (
    <g>
      <path d={`M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
      <text x={(x1 + x2) / 2 + (x2 > x1 ? 10 : -10)} y={(y1 + y2) / 2} textAnchor={x2 > x1 ? 'start' : 'end'} fontSize={13} fontWeight={700} fill="currentColor">{label}</text>
    </g>
  )
  return (
    <Fig vb="0 0 760 330" caption={caption ?? 'Un arbre pose des questions successives ; chaque feuille donne un taux de défaut observé.'}>
      {edge(380, 78, 200, 140, 'oui')}
      {edge(380, 78, 560, 140, 'non')}
      {edge(200, 198, 110, 255, 'oui')}
      {edge(200, 198, 290, 255, 'non')}
      {node(380, 20, 'Incidents de paiement ≥ 1 ?', '3 000 dossiers · défaut 8,2 %', '#C9B8F0', 260)}
      {node(200, 140, 'Endettement > 40 % ?', '864 dossiers · défaut 12,7 %', '#FFC8A8')}
      {node(560, 140, 'Aucun incident', '2 136 dossiers · défaut 6,3 %', '#A8E6CF')}
      {node(110, 255, 'Risque très élevé', '107 dossiers · 23,4 %', '#F4B8C8', 170)}
      {node(290, 255, 'Risque modéré', '757 dossiers · 11,2 %', '#FCE7A0', 170)}
    </Fig>
  )
}
