/**
 * Mini-rendu de texte enrichi pour les données (QCM, glossaire, entretiens, flashcards) :
 *   $x^2$      → formule KaTeX en ligne
 *   **gras**   → <strong>
 *   `code`     → <code>
 *   ligne vide → nouveau paragraphe ; "- " en début de ligne → puce
 */
import katex from 'katex'
import { Fragment, type ReactNode } from 'react'

export function tex(src: string, display = false) {
  return katex.renderToString(src, { throwOnError: false, displayMode: display, strict: false })
}

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  // découpe sur $…$, **…**, `…`
  const re = /(\$[^$]+\$|\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    const k = `${keyBase}-${i++}`
    if (tok.startsWith('$')) out.push(<span key={k} dangerouslySetInnerHTML={{ __html: tex(tok.slice(1, -1)) }} />)
    else if (tok.startsWith('**')) out.push(<strong key={k}>{tok.slice(2, -2)}</strong>)
    else out.push(<code key={k} className="inline-code">{tok.slice(1, -1)}</code>)
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Rich({ text, className }: { text: string; className?: string }) {
  const paras = text.split(/\n\s*\n/)
  if (paras.length === 1 && !text.includes('\n- ') && !text.startsWith('- ')) return <span className={className}>{inline(text, 'r')}</span>
  return (
    <div className={`space-y-2 ${className ?? ''}`}>
      {paras.map((p, pi) => {
        const lines = p.split('\n')
        if (lines.every((l) => l.trim().startsWith('- ')))
          return (
            <ul key={pi} className="list-disc pl-5 space-y-1">
              {lines.map((l, li) => (
                <li key={li}>{inline(l.trim().slice(2), `${pi}-${li}`)}</li>
              ))}
            </ul>
          )
        return (
          <p key={pi}>
            {lines.map((l, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {inline(l, `${pi}-${li}`)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

/** Version texte brut (pour la recherche) */
export const plain = (s: string) => s.replace(/\$([^$]+)\$/g, '$1').replace(/\*\*|`/g, '')
