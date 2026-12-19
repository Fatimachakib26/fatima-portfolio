/**
 * Composants disponibles dans TOUS les fichiers MDX, sans import.
 */
import type { MDXComponents } from 'mdx/types'
import { ARetenir, Definition, EnClair, EnPython, Entretien, FormuleLibre, Highlight, Piege } from './Callouts'
import { Pre } from './CodeBlock'
import { Mermaid } from './Mermaid'
import { Enonce, Exercise, Indice, Solution } from './Exercise'
import { Formule } from './Formula'
import { Graphique } from '../video/Chart'
import { MatriceConfusion, SchemaArbre, SchemaDecoupage, SchemaSigmoide } from './Schemas'

export const mdxComponents: MDXComponents = {
  pre: (props) => <Pre {...props} mermaid={(p) => <Mermaid chart={p.chart} />} />,
  table: (props) => (
    <div className="table-wrap scroll-thin overflow-x-auto">
      <table {...props} />
    </div>
  ),
  Definition, EnClair, Piege, Entretien, ARetenir, EnPython, FormuleLibre, Highlight,
  Mermaid, Exercise, Enonce, Indice, Solution, Formule, Graphique,
  SchemaSigmoide, MatriceConfusion, SchemaDecoupage, SchemaArbre,
}
