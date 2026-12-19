/**
 * Exécution de Python dans le navigateur avec Pyodide.
 * Pyodide (~10 Mo) n'est téléchargé qu'au PREMIER clic sur « Exécuter ».
 * Les CSV de public/data cités dans le code sont copiés dans le système de fichiers virtuel
 * (dossier data/), si bien que pd.read_csv("data/credit_zenata.csv") fonctionne tel quel.
 */

const PYODIDE_VERSION = '0.27.7'
const BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`

interface PyodideLike {
  loadPackagesFromImports(code: string, opts?: { messageCallback?: (m: string) => void }): Promise<void>
  runPythonAsync(code: string): Promise<unknown>
  setStdout(o: { batched: (s: string) => void }): void
  setStderr(o: { batched: (s: string) => void }): void
  FS: { mkdirTree(p: string): void; writeFile(p: string, d: Uint8Array | string): void; analyzePath(p: string): { exists: boolean } }
}

let pyodidePromise: Promise<PyodideLike> | null = null

function getPyodide(onStatus: (s: string) => void): Promise<PyodideLike> {
  if (!pyodidePromise) {
    onStatus('Téléchargement de Python (Pyodide)… première fois uniquement')
    pyodidePromise = import(/* @vite-ignore */ `${BASE}pyodide.mjs`).then(
      (m: { loadPyodide: (o: { indexURL: string }) => Promise<PyodideLike> }) => m.loadPyodide({ indexURL: BASE }),
    )
    pyodidePromise.catch(() => (pyodidePromise = null)) // permet de réessayer
  }
  return pyodidePromise
}

/** Modules que Pyodide ne sait pas installer : on prévient l'utilisatrice */
const UNSUPPORTED = ['shap', 'xgboost', 'lightgbm', 'streamlit', 'statsmodels.tsa.statespace']

export async function runPython(code: string, onStatus: (s: string) => void): Promise<{ out: string; error?: string }> {
  const missing = UNSUPPORTED.filter((m) => new RegExp(`(^|\\n)\\s*(import|from)\\s+${m.replace('.', '\\.')}`).test(code))
  if (missing.length)
    return { out: '', error: `Ce code utilise ${missing.join(', ')}, non disponible dans le navigateur. Lance-le dans Jupyter ou VS Code (le résultat attendu est affiché sous le code).` }

  const py = await getPyodide(onStatus)
  let out = ''
  py.setStdout({ batched: (s) => (out += s + '\n') })
  py.setStderr({ batched: (s) => (out += s + '\n') })

  onStatus('Installation des bibliothèques nécessaires…')
  await py.loadPackagesFromImports(code)

  // Copie des jeux de données cités dans le code
  const files = Array.from(new Set(code.match(/[\w-]+\.csv/g) ?? []))
  for (const f of files) {
    if (py.FS.analyzePath(`data/${f}`).exists) continue
    const res = await fetch(`${import.meta.env.BASE_URL}data/${f}`)
    if (res.ok) {
      py.FS.mkdirTree('data')
      py.FS.writeFile(`data/${f}`, new Uint8Array(await res.arrayBuffer()))
    }
  }

  onStatus('Exécution…')
  try {
    // Affichage pandas lisible dans une zone étroite
    await py.runPythonAsync('import sys\ntry:\n import pandas as _pd; _pd.set_option("display.width", 100)\nexcept Exception: pass')
    await py.runPythonAsync(code)
    return { out }
  } catch (e) {
    const msg = String((e as Error).message ?? e)
    // On garde la fin de la trace Python (la ligne utile)
    return { out, error: msg.split('\n').slice(-6).join('\n') }
  }
}
