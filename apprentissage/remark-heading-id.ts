/**
 * Plugin remark : identifiant explicite d'un titre dans le MDX.
 *
 *   ## 📘 Définitions {/* #definitions *\/}
 *
 * Le commentaire MDX {/* #id *\/} est valide et invisible ; le plugin le retire et
 * pose id="definitions" sur le titre (sommaire, liens #definitions, bouton « Aller aux exercices »).
 */
interface Node {
  type: string
  value?: string
  children?: Node[]
  data?: { hProperties?: Record<string, unknown> }
}

const RE = /^\s*\/\*\s*#([\w-]+)\s*\*\/\s*$/

export default function remarkHeadingId() {
  return (tree: Node) => {
    const walk = (node: Node) => {
      if (node.type === 'heading' && node.children?.length) {
        const i = node.children.findIndex((c) => c.type === 'mdxTextExpression' && RE.test(c.value ?? ''))
        if (i >= 0) {
          const id = (node.children[i].value ?? '').match(RE)![1]
          node.children.splice(i, 1)
          const last = node.children[node.children.length - 1]
          if (last?.type === 'text' && last.value) last.value = last.value.replace(/\s+$/, '')
          node.data = { ...(node.data ?? {}), hProperties: { ...(node.data?.hProperties ?? {}), id } }
        }
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}
