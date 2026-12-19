/**
 * Bloc de code avec coloration syntaxique, bouton « Copier » et, pour Python,
 * bouton « Exécuter » (Pyodide chargé au premier clic).
 * Les blocs ```output affichent le « Résultat attendu ».
 */
import { Highlight, themes } from 'prism-react-renderer'
import { useState, type ReactNode, isValidElement } from 'react'
import { runPython } from '@/lib/pyodide'
import { useIsDark } from '@/lib/theme'

export function CodeView({ code, lang = 'python' }: { code: string; lang?: string }) {
  const dark = useIsDark()
  return (
    <Highlight code={code} language={lang === 'py' ? 'python' : lang} theme={dark ? themes.nightOwl : themes.github}>
      {({ tokens, getLineProps, getTokenProps }) => (
        <pre className="scroll-thin overflow-x-auto p-4 text-[0.84rem] leading-relaxed font-mono" style={{ background: 'transparent' }}>
          {tokens.map((line, i) => (
            <div key={i} {...getLineProps({ line })}>
              {line.map((token, k) => (
                <span key={k} {...getTokenProps({ token })} />
              ))}
            </div>
          ))}
        </pre>
      )}
    </Highlight>
  )
}

export function CodeBlock({ code, lang = 'python', runnable = lang === 'python' }: { code: string; lang?: string; runnable?: boolean }) {
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [result, setResult] = useState<{ out: string; error?: string } | null>(null)
  const [running, setRunning] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      /* presse-papiers indisponible (contexte non sécurisé) */
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const run = async () => {
    setRunning(true)
    setResult(null)
    try {
      setResult(await runPython(code, setStatus))
    } catch (e) {
      setResult({ out: '', error: `Impossible de charger Python dans le navigateur (connexion requise). ${String((e as Error).message ?? e)}` })
    } finally {
      setStatus(null)
      setRunning(false)
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-line bg-[#FBFAF7] dark:bg-[#1f2128]">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5 text-xs">
        <span className="font-bold text-muted">{lang === 'python' ? '🐍 Python' : lang}</span>
        <div className="flex gap-1.5">
          {runnable && (
            <button className="btn-soft !py-1 !px-3 !text-xs" onClick={run} disabled={running} aria-label="Exécuter le code dans le navigateur">
              {running ? '⏳ …' : '▶ Exécuter'}
            </button>
          )}
          <button className="btn-soft !py-1 !px-3 !text-xs" onClick={copy} aria-label="Copier le code">
            {copied ? '✓ Copié' : '⧉ Copier'}
          </button>
        </div>
      </div>
      <CodeView code={code} lang={lang} />
      {(status || result) && (
        <div className="border-t border-line bg-ink/[0.03] px-4 py-3 text-[0.82rem]">
          <div className="mb-1 text-xs font-black uppercase tracking-wide text-muted">{status ? 'Python' : 'Ta sortie'}</div>
          {status && <div className="animate-pulse">{status}</div>}
          {result?.out && <pre className="scroll-thin overflow-x-auto font-mono whitespace-pre">{result.out}</pre>}
          {result?.error && <pre className="scroll-thin overflow-x-auto font-mono whitespace-pre-wrap text-[#B5462F] dark:text-[#FFB49A]">{result.error}</pre>}
          {result && !result.out && !result.error && <div className="text-muted">(aucune sortie)</div>}
        </div>
      )}
    </div>
  )
}

export function OutputBlock({ text }: { text: string }) {
  return (
    <div className="-mt-3 mb-5 overflow-hidden rounded-b-2xl rounded-t-md border border-line border-t-0 bg-menthe/20 dark:bg-menthe/10">
      <div className="px-4 pt-2 text-xs font-black uppercase tracking-wide text-muted">Résultat attendu</div>
      <pre className="scroll-thin overflow-x-auto px-4 pb-3 pt-1 font-mono text-[0.82rem] whitespace-pre">{text.replace(/\n$/, '')}</pre>
    </div>
  )
}

/** Remplace l'élément <pre> généré par MDX pour les blocs de code ``` */
export function Pre({ children, mermaid: MermaidComp }: { children?: ReactNode; mermaid: (p: { chart: string }) => ReactNode }) {
  if (isValidElement(children)) {
    const props = children.props as { className?: string; children?: string }
    const lang = (props.className ?? '').replace('language-', '') || 'text'
    const code = String(props.children ?? '').replace(/\n$/, '')
    if (lang === 'output') return <OutputBlock text={code} />
    if (lang === 'mermaid') return <>{MermaidComp({ chart: code })}</>
    return <CodeBlock code={code} lang={lang} />
  }
  return <pre>{children}</pre>
}
