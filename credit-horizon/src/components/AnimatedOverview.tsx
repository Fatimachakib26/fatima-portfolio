"use client";
import { useMemo, useState } from "react";
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell, LabelList, PieChart, Pie, Legend,
} from "recharts";
import { Play } from "lucide-react";
import { useApi } from "@/lib/client";
import { Card, Spinner, ErrorBox } from "@/components/ui";
import { LEVEL_STYLE } from "@/lib/scoring";
import Replay from "@/components/Replay";
import Term from "@/components/Term";

/* Vue d'ensemble animée : COSO, risques et contrôles, calculée sur les données en base.
   Les graphiques s'animent à l'ouverture ; « Rejouer l'animation » les relance (utile en présentation). */

const NATURE_COLORS = { Constat: "#83224f", "Constat et hypothèse": "#ec7fae", "Hypothèse à vérifier": "#94a3b8" } as const;
const CTRL_COLORS: Record<string, string> = { Préventif: "#c0407a", Détectif: "#2a78d6", "Détectif et correctif": "#6250d6", Correctif: "#eb6834" };
const SHORT: Record<string, string> = {
  "Environnement de contrôle": "Environnement",
  "Évaluation des risques": "Évaluation des risques",
  "Activités de contrôle": "Activités de contrôle",
  "Information et communication": "Information & comm.",
  "Pilotage": "Pilotage",
};
const short = (n: string) => SHORT[n] ?? n.replace("Information et communication", "Information & comm.").replace(/ et surveillance$/, "");

export default function AnimatedOverview() {
  const { data, error, loading, reload } = useApi<any>("/api/snapshot");
  const [run, setRun] = useState(0);

  const d = useMemo(() => {
    if (!data) return null;
    const comps = data.components as any[];
    const prins = data.principles as any[];
    const radar = comps.map((c) => ({ comp: short(c.name), Maturité: Number(c.maturity) }));
    const cosoBars = comps.map((c) => {
      const ps = prins.filter((p) => p.component_id === c.id);
      return {
        comp: short(c.name),
        Constat: ps.filter((p) => p.nature === "Constat").length,
        "Constat et hypothèse": ps.filter((p) => p.nature === "Constat et hypothèse").length,
        "Hypothèse à vérifier": ps.filter((p) => p.nature === "Hypothèse à vérifier").length,
      };
    });
    const risks = [...(data.risks as any[])].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    const riskBars = risks.map((r) => ({ id: r.id, score: r.score, fill: LEVEL_STYLE[r.level as keyof typeof LEVEL_STYLE].hex, level: r.level }));
    const ctrls = data.controls as any[];
    const natures: Record<string, number> = {};
    ctrls.forEach((c) => (natures[c.nature] = (natures[c.nature] || 0) + 1));
    const ctrlPie = Object.entries(natures).map(([name, value]) => ({ name, value }));
    const ids = (s: string) => String(s || "").split(/[,;\s]+/).filter(Boolean);
    const coverage = (data.risks as any[]).map((r) => {
      const n = ctrls.filter((c) => ids(c.risk_ids).includes(r.id)).length;
      return { id: r.id, n, fill: n <= 1 ? "#f59e0b" : "#c0407a" };
    });
    return { radar, cosoBars, riskBars, ctrlPie, coverage, nPrin: prins.length, nCtrl: ctrls.length };
  }, [data]);

  if (loading && !data) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!d) return null;

  const anim = (i: number) => ({ isAnimationActive: true, animationBegin: i * 250, animationDuration: 1100, animationEasing: "ease-out" as const });

  return (
    <Card
      className="mb-4"
      title="Vue d'ensemble animée du dispositif"
      subtitle="COSO 2013, criticité des risques et couverture par les contrôles, calculés sur les données actuelles."
      actions={<button className="btn-ghost" onClick={() => setRun((r) => r + 1)}><Play className="h-4 w-4" /> Rejouer l'animation</button>}
    >
      <div key={run} className="grid gap-4 lg:grid-cols-2">
        <Panel title={<><Term k="coso">COSO 2013</Term> : <Term k="maturite">maturité</Term> par composante</>} note="Échelle 1 (initiale) à 5 (optimisée).">
          <ResponsiveContainer>
            <RadarChart data={d.radar} outerRadius="70%">
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="comp" tick={{ fontSize: 11, fill: "#475569" }} />
              <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={{ fontSize: 9, fill: "#94a3b8" }} />
              <Radar dataKey="Maturité" stroke="#c0407a" fill="#ec7fae" fillOpacity={0.3} strokeWidth={2} dot={{ r: 4 }} {...anim(0)} animationDuration={1500} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title={<><Term k="coso">COSO 2013</Term> : les {d.nPrin} principes par composante</>} note="Faiblesses constatées dans le cas, ou hypothèses restant à vérifier.">
          <ResponsiveContainer>
            <BarChart data={d.cosoBars} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <YAxis type="category" dataKey="comp" width={140} tick={{ fontSize: 11, fill: "#475569" }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {(Object.keys(NATURE_COLORS) as (keyof typeof NATURE_COLORS)[]).map((k, i) => (
                <Bar key={k} dataKey={k} stackId="n" fill={NATURE_COLORS[k]} {...anim(i * 2)} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title={<><Term k="criticite">Criticité</Term> des risques (P × G, sur 25)</>} note="Couleur = niveau : critique, élevé, modéré, faible.">
          <ResponsiveContainer>
            <BarChart data={d.riskBars} margin={{ top: 20, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="id" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis domain={[0, 25]} tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip formatter={(v: any, _n: any, p: any) => [`${v} (${p.payload.level})`, "Criticité"]} />
              <Bar dataKey="score" radius={[6, 6, 0, 0]} {...anim(1)}>
                {d.riskBars.map((r) => <Cell key={r.id} fill={r.fill} />)}
                <LabelList dataKey="score" position="top" style={{ fontSize: 11, fill: "#334155", fontWeight: 600 }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <div className="grid gap-4 sm:grid-cols-2">
          <Panel title={<>Les {d.nCtrl} <Term k="controle">contrôles</Term> par nature</>}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={d.ctrlPie} dataKey="value" nameKey="name" innerRadius="48%" outerRadius="78%" paddingAngle={2} {...anim(2)} animationDuration={1300} label={{ fontSize: 12, fill: "#334155" }} labelLine={false}>
                  {d.ctrlPie.map((c) => <Cell key={c.name} fill={CTRL_COLORS[c.name] ?? "#94a3b8"} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </Panel>
          <Panel title="Contrôles par risque" note="En orange : un seul contrôle (vigilance).">
            <ResponsiveContainer>
              <BarChart data={d.coverage} margin={{ top: 20, right: 4, left: -28, bottom: 0 }}>
                <XAxis dataKey="id" tick={{ fontSize: 10, fill: "#475569" }} interval={0} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip formatter={(v: any) => [v, "Contrôles"]} />
                <Bar dataKey="n" radius={[5, 5, 0, 0]} {...anim(3)}>
                  {d.coverage.map((c) => <Cell key={c.id} fill={c.fill} />)}
                  <LabelList dataKey="n" position="top" style={{ fontSize: 11, fill: "#334155", fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        </div>
      </div>
    </Card>
  );
}

function Panel({ title, note, children }: { title: React.ReactNode; note?: string; children: React.ReactElement }) {
  return (
    <div className="animate-[fadeUp_.6s_ease-out_both] rounded-xl border border-slate-200 p-3">
      <div className="text-sm font-semibold text-slate-800">{title}</div>
      {note && <div className="text-xs text-slate-500">{note}</div>}
      <Replay className="mt-2 h-60">{children}</Replay>
    </div>
  );
}
