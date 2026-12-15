"use client";
import { useState } from "react";
import { Card, LevelBadge, Badge } from "@/components/ui";
import Term from "@/components/Term";
import { CATEGORY_TERM } from "@/lib/glossary";

/* « Pourquoi ces risques ? » : on choisit un risque et on voit d'où il vient et pourquoi il est coté ainsi. */
export default function RiskChoice({ risks }: { risks: any[] }) {
  const sorted = [...risks].sort((a, b) => a.id.localeCompare(b.id));
  const [id, setId] = useState(sorted[0]?.id);
  const r = sorted.find((x) => x.id === id) ?? sorted[0];
  if (!r) return null;
  return (
    <Card
      className="mt-4"
      title="Pourquoi ces risques ? Choisissez un risque"
      subtitle="Chaque risque est déduit d'un dysfonctionnement du cas ; chaque note P et G est justifiée par un fait du cas ou une hypothèse signalée."
    >
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Choix du risque">
        {sorted.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={x.id === r.id}
            onClick={() => setId(x.id)}
            className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${x.id === r.id ? "border-brand-700 bg-brand-700 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-brand-400"}`}
          >
            {x.id}
          </button>
        ))}
      </div>
      <div key={r.id} className="grid animate-[fadeUp_.35s_ease-out_both] gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <div className="text-xl font-bold text-brand-950">{r.id} · {r.title}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Badge tone="slate"><Term k={CATEGORY_TERM[r.category] ?? "risque"}>{r.category}</Term></Badge>
            <LevelBadge level={r.level} score={r.score} />
            <Badge tone={r.basis === "Constat" ? "emerald" : "amber"}>{r.basis === "Constat" ? "Fait du cas" : r.basis}</Badge>
          </div>
          <div className="mt-3 text-base text-slate-700">
            <Term k="probabilite">P</Term> = <b>{r.probability}</b> · <Term k="gravite">G</Term> = <b>{r.gravity}</b> · <Term k="criticite">Criticité</Term> = <b>{r.score}</b>
          </div>
        </div>
        <Block title="D'où vient ce risque (causes)" text={r.causes} />
        <Block title="Pourquoi ces notes P et G" text={r.justification} />
        <Block title="Ce qui peut arriver" text={r.event} />
        <Block title="Conséquences" text={r.consequences} />
        <Block title="Réponse prévue" text={r.recommendation} />
      </div>
    </Card>
  );
}

function Block({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="text-sm font-bold uppercase tracking-wide text-brand-800">{title}</div>
      <p className="mt-1 text-base leading-relaxed text-slate-800 md:text-[17px]">{text || "–"}</p>
    </div>
  );
}
