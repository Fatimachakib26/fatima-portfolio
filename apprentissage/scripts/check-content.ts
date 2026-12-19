/**
 * Contrôle qualité des leçons : npm run check
 * Vérifie, pour chaque fichier src/content/<matière>/<leçon>.mdx :
 *  - objectifs (1 à 3) et idée en une phrase ;
 *  - vidéo : 7 à 9 scènes, texte lu (say) sans symboles mathématiques ;
 *  - exercices : 3 à 4, chacun avec énoncé, 2 indices et une solution dans le corps ;
 *  - QCM : exactement 10 questions, 4 options, une explication par option ;
 *  - sections du corps dans l'ordre exact ; formules citées bien définies.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { evaluate } from '@mdx-js/mdx'
import * as runtime from 'react/jsx-runtime'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkHeadingId from '../remark-heading-id.ts'
import { SUBJECTS } from '../src/data/curriculum.ts'
import type { LessonModule } from '../src/lib/types.ts'

const root = new URL('../src/content/', import.meta.url)
const modules: Record<string, LessonModule> = {}
for (const dir of readdirSync(root)) {
  if (dir.startsWith('_') || dir.includes('.')) continue
  for (const f of readdirSync(new URL(`${dir}/`, root)).filter((x) => x.endsWith('.mdx'))) {
    const src = readFileSync(new URL(`${dir}/${f}`, root), 'utf8')
    modules[`/src/content/${dir}/${f}`] = (await evaluate(src, { ...runtime, remarkPlugins: [remarkGfm, remarkMath, remarkHeadingId] } as never)) as unknown as LessonModule
  }
}
const MDX_COMPONENTS = ['Definition', 'EnClair', 'Piege', 'Entretien', 'ARetenir', 'EnPython', 'FormuleLibre', 'Highlight',
  'Mermaid', 'Exercise', 'Enonce', 'Indice', 'Solution', 'Formule', 'Graphique',
  'SchemaSigmoide', 'MatriceConfusion', 'SchemaDecoupage', 'SchemaArbre']
const SECTIONS = ['definitions', 'schema', 'formules', 'exemple', 'pieges', 'retenir', 'exercices']
let errors = 0
const fail = (file: string, msg: string) => {
  errors++
  console.error(`✗ ${file} : ${msg}`)
}

for (const [path, mod] of Object.entries(modules)) {
  const file = path.replace('/src/content/', '')
  const [subjectId, slugMdx] = file.split('/')
  const slug = slugMdx.replace('.mdx', '')
  const raw = readFileSync(new URL(`..${path}`, import.meta.url), 'utf8')
  const subject = SUBJECTS.find((s) => s.id === subjectId)
  if (!subject?.chapters.some((c) => c.slug === slug)) fail(file, 'aucun chapitre correspondant dans curriculum.ts')

  // Rendu complet du corps avec des composants factices : détecte les expressions {…} invalides
  // (ex. « {A, B} » dans le texte) et les composants inconnus, qui ne cassent qu'à l'affichage.
  const stub = ({ children }: { children?: unknown }) => createElement('div', null, children as never)
  const components = Object.fromEntries(MDX_COMPONENTS.map((c) => [c, stub]))
  try {
    renderToStaticMarkup(createElement((mod as unknown as { default: (p: { components: object }) => never }).default, { components }))
  } catch (e) {
    fail(file, `rendu du corps impossible : ${(e as Error).message}`)
  }

  const { meta, video, quiz, exercises, interview, glossary, formulas } = mod
  if (!meta?.objectives?.length || meta.objectives.length > 3) fail(file, 'meta.objectives : 1 à 3 objectifs')
  if (!meta?.idea) fail(file, 'meta.idea manquant')

  const n = video?.scenes?.length ?? 0
  if (n < 7 || n > 9) fail(file, `vidéo : ${n} scènes (attendu 7 à 9)`)
  video?.scenes?.forEach((s, i) => {
    if (!s.say?.trim()) fail(file, `scène ${i + 1} sans texte lu`)
    if (/[$\\=×÷^<>%+*/]/.test(s.say)) fail(file, `scène ${i + 1} : symbole mathématique dans le texte lu → « ${s.say.match(/.{0,20}[$\\=×÷^<>%+*/].{0,20}/)?.[0]} »`)
  })

  if (!exercises || exercises.length < 3 || exercises.length > 4) fail(file, `exercices : ${exercises?.length ?? 0} (attendu 3 à 4)`)
  for (const e of exercises ?? []) {
    const block = raw.split(`<Exercise id="${e.id}">`)[1]?.split('</Exercise>')[0]
    if (!block) { fail(file, `exercice ${e.id} absent du corps`); continue }
    if (!block.includes('<Enonce>')) fail(file, `exercice ${e.id} sans <Enonce>`)
    if ((block.match(/<Indice>/g) ?? []).length !== 2) fail(file, `exercice ${e.id} : il faut exactement 2 <Indice>`)
    if (!block.includes('<Solution>')) fail(file, `exercice ${e.id} sans <Solution>`)
  }

  if (quiz?.length !== 10) fail(file, `QCM : ${quiz?.length ?? 0} questions (attendu 10)`)
  quiz?.forEach((q, i) => {
    if (q.options.length !== 4) fail(file, `QCM q${i + 1} : ${q.options.length} options`)
    if (q.answer < 0 || q.answer > 3) fail(file, `QCM q${i + 1} : answer hors limites`)
    q.options.forEach((o, j) => !o.why?.trim() && fail(file, `QCM q${i + 1} option ${j + 1} sans explication`))
  })
  const answers = (quiz ?? []).map((q) => q.answer)
  if (new Set(answers).size < 3) fail(file, `QCM : bonnes réponses peu variées (${answers.join(',')})`)

  if ((interview?.length ?? 0) < 3) fail(file, 'au moins 3 questions d’entretien')
  if ((glossary?.length ?? 0) < 6) fail(file, 'au moins 6 termes de glossaire')

  const ids = [...raw.matchAll(/^## .*\{\/\* #([\w-]+) \*\/\}/gm)].map((m) => m[1])
  if (ids.join() !== SECTIONS.join()) fail(file, `sections du corps : ${ids.join(' → ')} (attendu ${SECTIONS.join(' → ')})`)
  for (const m of raw.matchAll(/<Formule id="([\w-]+)"/g)) if (!formulas?.some((f) => f.id === m[1])) fail(file, `formule ${m[1]} non définie`)

  console.log(`✓ ${file} — ${n} scènes, ${exercises?.length} exercices, ${quiz?.length} questions, ${glossary?.length} termes`)
}

if (errors) {
  console.error(`\n${errors} problème(s) trouvé(s).`)
  process.exit(1)
}
console.log('\nToutes les leçons sont complètes.')
