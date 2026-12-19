/**
 * Schéma Mermaid, rendu côté client. La bibliothèque (lourde) est chargée à la demande.
 */
import { useEffect, useId, useState } from 'react'
import { useIsDark } from '@/lib/theme'

let mermaidLib: Promise<typeof import('mermaid')['default']> | null = null
const load = () => (mermaidLib ??= import('mermaid').then((m) => m.default))

export function Mermaid({ chart, caption }: { chart: string; caption?: string }) {
  const dark = useIsDark()
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [svg, setSvg] = useState<string>('')
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    load().then(async (mermaid) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        fontFamily: 'Nunito, sans-serif',
        themeVariables: dark
          ? { primaryColor: '#3a3550', primaryTextColor: '#ECE8DF', primaryBorderColor: '#C9B8F0', lineColor: '#A9ADB6', secondaryColor: '#2f4a40', tertiaryColor: '#252830', background: '#252830', mainBkg: '#3a3550', edgeLabelBackground: '#252830' }
          : { primaryColor: '#EFE8FC', primaryTextColor: '#2E3138', primaryBorderColor: '#C9B8F0', lineColor: '#8A8E97', secondaryColor: '#E3F7EF', tertiaryColor: '#FFFCF5', background: '#FFFFFF', mainBkg: '#EFE8FC', edgeLabelBackground: '#FFFCF5' },
        flowchart: { curve: 'basis' },
      })
      try {
        const { svg } = await mermaid.render(`m${id}${dark ? 'd' : 'l'}`, chart)
        if (alive) {
          setSvg(svg)
          setErr(null)
        }
      } catch (e) {
        if (alive) setErr(String((e as Error).message ?? e))
      }
    })
    return () => {
      alive = false
    }
  }, [chart, dark, id])

  return (
    <figure className="my-6 card p-4 overflow-x-auto scroll-thin">
      {err ? (
        <pre className="text-xs text-red-600 whitespace-pre-wrap">Schéma invalide : {err}</pre>
      ) : svg ? (
        <div className="flex justify-center [&_svg]:max-w-full [&_svg]:h-auto" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="h-40 animate-pulse rounded-xl bg-ink/5" aria-label="Chargement du schéma" />
      )}
      {caption && <figcaption className="mt-2 text-center text-sm text-muted">{caption}</figcaption>}
    </figure>
  )
}
