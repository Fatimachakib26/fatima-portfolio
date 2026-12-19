"""
Exécute TOUS les blocs ```python des leçons et compare la sortie au bloc ```output qui suit.
Usage : python3 scripts/run_lesson_code.py   (depuis le dossier apprentissage/)
Les blocs sont exécutés depuis public/ pour que pd.read_csv("data/...") fonctionne.
"""
import contextlib, io, os, re, sys, warnings
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
warnings.filterwarnings("ignore")
pattern = re.compile(r"```python\n(.*?)```\s*\n```output\n(.*?)```", re.S)
ok = ko = 0
os.chdir(ROOT / "public")
for mdx in sorted((ROOT / "src" / "content").glob("*/*.mdx")):
    if mdx.parent.name.startswith("_"):
        continue
    ns = {"__name__": "__main__"}  # espace partagé par leçon, comme Pyodide (globals communs)
    for i, (code, expected) in enumerate(pattern.findall(mdx.read_text(encoding="utf8")), 1):
        buf = io.StringIO()
        try:
            with contextlib.redirect_stdout(buf):
                exec(compile(code, f"{mdx.name}#{i}", "exec"), ns)
        except Exception as e:  # noqa: BLE001
            print(f"✗ {mdx.parent.name}/{mdx.name} bloc {i} : erreur {e!r}")
            ko += 1
            continue
        got = buf.getvalue().rstrip()
        if got == expected.rstrip():
            ok += 1
            print(f"✓ {mdx.parent.name}/{mdx.name} bloc {i}")
        else:
            ko += 1
            print(f"✗ {mdx.parent.name}/{mdx.name} bloc {i} : sortie différente\n--- attendu\n{expected.rstrip()}\n--- obtenu\n{got}\n")
print(f"\n{ok} bloc(s) conformes, {ko} en échec.")
sys.exit(1 if ko else 0)
