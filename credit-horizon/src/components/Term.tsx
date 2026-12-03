"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GLOSSARY } from "@/lib/glossary";

/* Terme financier cliquable : un clic affiche une définition d'une phrase. */
export default function Term({ k, children }: { k: string; children?: ReactNode }) {
  const g = GLOSSARY[k];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    const hide = () => setOpen(false);
    window.addEventListener("scroll", hide, true);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); window.removeEventListener("scroll", hide, true); };
  }, [open]);
  if (!g) return <>{children}</>;
  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          const b = e.currentTarget.getBoundingClientRect();
          setPos({ top: b.bottom + 6, left: Math.max(8, Math.min(b.left, window.innerWidth - 272)) });
          setOpen((o) => !o);
        }}
        className="cursor-help border-b border-dotted border-current text-left hover:text-brand-700"
      >
        {children ?? g.term}
      </button>
      {open && (
        <span role="tooltip" style={{ top: pos.top, left: pos.left }} className="fixed z-50 block w-64 animate-[fadeUp_.2s_ease-out_both] rounded-xl border border-brand-100 bg-white p-3 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-slate-700 shadow-lg">
          <b className="mb-0.5 block text-brand-900">{g.term}</b>
          {g.def}
        </span>
      )}
    </span>
  );
}
