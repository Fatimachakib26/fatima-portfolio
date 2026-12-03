"use client";
import { useState, type ReactNode } from "react";

/* Graphique qui rejoue son animation quand on clique dessus (hors boutons et liens). */
export default function Replay({ children, className = "" }: { children: ReactNode; className?: string }) {
  const [n, setN] = useState(0);
  return (
    <div
      className={`cursor-pointer ${className}`}
      title="Cliquer pour rejouer l'animation"
      onClick={(e) => { if (!(e.target as HTMLElement).closest("button,a,select,input")) setN((x) => x + 1); }}
    >
      <div key={n} className="h-full animate-[fadeUp_.5s_ease-out_both]">{children}</div>
    </div>
  );
}
