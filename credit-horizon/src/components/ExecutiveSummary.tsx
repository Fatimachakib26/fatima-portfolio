"use client";
import Link from "next/link";
import { Target, ShieldAlert, Flag, Quote } from "lucide-react";
import { LevelBadge } from "@/components/ui";
import Term from "@/components/Term";

/* Synthèse pour la direction : le message principal du projet, en haut du dashboard.
   Tout est calculé à partir des données (risques, COSO, contrôles, plan d'action). */
export default function ExecutiveSummary({ data }: { data: any }) {
  const risks = [...(data.risks as any[])].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const top3 = risks.slice(0, 3);

  const comps = [...(data.components as any[])].sort((a, b) => Number(a.maturity) - Number(b.maturity) || a.id - b.id);
  const weakest = comps[0];
  const ids = (s: string) => String(s || "").split(/[,;\s]+/).filter(Boolean);
  const thin = (data.risks as any[])
    .filter((r) => (data.controls as any[]).filter((c) => ids(c.risk_ids).includes(r.id)).length <= 1)
    .map((r) => r.id)
    .sort();

  const action = (data.actions as any[])
    .filter((a) => a.status !== "Terminé")
    .sort((a, b) => a.priority.localeCompare(b.priority) || a.id.localeCompare(b.id, "fr", { numeric: true }))[0];

  return (
    <section className="card mb-4 overflow-hidden border-brand-200 p-0">
      <div className="flex items-center gap-2 bg-brand-800 px-5 py-3 text-white">
        <Quote className="h-4 w-4 shrink-0 text-brand-300" />
        <p className="text-sm font-semibold sm:text-base">
          Ce qu'il faut retenir : la croissance reste possible si l'octroi de crédit est encadré par des règles explicites
          (charte d'appétence, rôles séparés, contrôles vérifiables).
        </p>
      </div>
      <div className="grid gap-0 divide-y divide-brand-100 md:grid-cols-3 md:divide-x md:divide-y-0">
        <Col icon={<Target className="h-4 w-4" />} title="Les 3 risques prioritaires">
          <ol className="space-y-2">
            {top3.map((r, i) => (
              <li key={r.id} className="flex items-start gap-2">
                <span className="mt-0.5 text-sm font-bold text-brand-600">{i + 1}.</span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800">{r.id} · {r.title}</div>
                  <LevelBadge level={r.level} score={r.score} />
                </div>
              </li>
            ))}
          </ol>
        </Col>
        <Col icon={<ShieldAlert className="h-4 w-4" />} title="Principale faiblesse de contrôle">
          {weakest && (
            <>
              <div className="text-sm font-semibold text-slate-800">
                <Term k="coso">COSO</Term> : {weakest.name} <span className="font-normal text-slate-500">(maturité {weakest.maturity}/5)</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{firstSentence(weakest.gaps || weakest.findings)}</p>
            </>
          )}
          {thin.length > 0 && (
            <p className="mt-2 text-sm text-slate-600">
              Point de vigilance : {thin.join(", ")} {thin.length > 1 ? "ne reposent" : "ne repose"} que sur un seul contrôle (ou aucun).
            </p>
          )}
        </Col>
        <Col icon={<Flag className="h-4 w-4" />} title="Action recommandée à la direction">
          {action ? (
            <>
              <div className="text-sm font-semibold text-slate-800">{action.id} · {action.title}</div>
              <p className="mt-1 text-sm text-slate-600">
                Priorité {action.priority} · {action.owner} · {action.due}
              </p>
              <Link href="/suivi" className="mt-2 inline-block text-xs font-semibold text-brand-700 hover:underline">
                Voir le plan d'action →
              </Link>
            </>
          ) : (
            <p className="text-sm text-slate-600">Toutes les actions du plan sont terminées.</p>
          )}
        </Col>
      </div>
    </section>
  );
}

function Col({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="p-4 sm:p-5">
      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-700">
        {icon} {title}
      </div>
      {children}
    </div>
  );
}

function firstSentence(t: string) {
  const s = String(t || "").split(/(?<=[.;])\s/)[0].replace(/\s*;\s*$/, ".");
  return s.length > 220 ? s.slice(0, 217) + "…" : s;
}
