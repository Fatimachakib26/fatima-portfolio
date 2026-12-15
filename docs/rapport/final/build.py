"""Génère Credit_Horizon_Rapport_Final.pdf à partir de rapport.html.
Passe 1 : rendu, repérage des pages des titres ; passe 2 : sommaire renseigné.
PyMuPDF ajoute ensuite l'en-tête (partie en cours + logo EMSI) et le numéro de page.
Usage : python3 build.py (depuis ce dossier)"""
import html, os, pathlib, re, subprocess
import pymupdf

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent.parent.parent / "Credit_Horizon_Rapport_Final.pdf"
FONT = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
FONT_R = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
PURPLE = (0x57 / 255, 0x36 / 255, 0x9a / 255)
NODE_PATH = subprocess.check_output(["npm", "root", "-g"], text=True).strip()


def render(src, dst):
    js = f"""const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage();
await p.goto('file://{src}', {{ waitUntil: 'networkidle' }});
await p.pdf({{ path: '{dst}', format: 'A4', preferCSSPageSize: true, printBackground: true }});
await b.close(); }})();"""
    subprocess.run(["node", "-e", js], check=True, env={**os.environ, "NODE_PATH": NODE_PATH})


def heading_pages(pdf):
    """Texte des titres (taille >= 12 pt, couleur violette) -> numéro de page (1 = couverture)."""
    found = {}
    for i, page in enumerate(pymupdf.open(pdf)):
        if i < 3:  # couverture, résumé, sommaire
            continue
        for b in page.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"]).strip()
                if l["spans"] and l["spans"][0]["size"] >= 12 and l["spans"][0]["color"] == 0x57369A:
                    found.setdefault(t, i + 1)
    return found


src = (HERE / "rapport.html").read_text()
tmp_html, raw = HERE / "_tmp.html", HERE / "_raw.pdf"
render(HERE / "rapport.html", raw)
pages = heading_pages(raw)
missing = []

def fill(m):
    key = html.unescape(m.group(1))
    if key not in pages:
        missing.append(key)
        return m.group(0)
    return f'<span class="pg" data-h="{m.group(1)}">{pages[key]}</span>'

tmp_html.write_text(re.sub(r'<span class="pg" data-h="([^"]+)">\d+</span>', fill, src))
if missing:
    print("TITRES NON TROUVÉS :", missing)
render(tmp_html, raw)
assert heading_pages(raw) == pages, "la pagination a changé entre les deux passes"

doc = pymupdf.open(raw)
TITLES = [("Résumé exécutif", "Résumé exécutif"), ("Sommaire", "Sommaire"), ("Introduction", "Introduction"),
          ("1. Présentation de l’organisation", "Partie 1 – Présentation de l’organisation et méthode"),
          ("2. Analyse des risques", "Partie 2 – Analyse des risques"), ("3. Gouvernance", "Partie 3 – Gouvernance"),
          ("4. Diagnostic du contrôle interne", "Partie 4 – Diagnostic du contrôle interne"),
          ("5. Plan d’amélioration", "Partie 5 – Plan d’amélioration"), ("Conclusion", "Conclusion"),
          ("Références bibliographiques", "Références bibliographiques")] + \
         [(f"Annexe {x} –", f"Annexe {x}") for x in "ABCDE"]
logo = (HERE / "logo_header.png").read_bytes()
current = ""
for i, page in enumerate(doc):
    if i == 0:
        continue
    label, last = current, current
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            if l["spans"] and l["spans"][0]["size"] >= 15:
                t = "".join(s["text"] for s in l["spans"]).strip()
                for key, title in TITLES:
                    if t.startswith(key):
                        if l["bbox"][1] < 130 and label == current:
                            label = title  # titre en haut de page : il donne son nom à la page
                        last = title
    current = last
    w = page.rect.width
    page.insert_text((65, 42), label, fontsize=9, fontfile=FONT, fontname="LSI", color=PURPLE)
    page.insert_image(pymupdf.Rect(w - 57 - 69, 28, w - 57, 47), stream=logo)
    page.draw_line((65, 52), (w - 57, 52), color=(0.75, 0.7, 0.85), width=0.6)
    num = str(i + 1)
    tw = pymupdf.get_text_length(num, fontsize=10)
    page.insert_text(((w - tw) / 2, page.rect.height - 26), num, fontsize=10, fontfile=FONT_R, fontname="LSR", color=(0.2, 0.2, 0.2))
doc.set_metadata({"title": "Crédit Horizon – Rapport de projet", "author": "Fatima Zahrae Chakib et Inass Mouichou"})
doc.save(OUT, garbage=4, deflate=True)
print(OUT, doc.page_count, "pages")
for k, v in sorted(pages.items(), key=lambda kv: kv[1]):
    print(v, k)
raw.unlink(); tmp_html.unlink()
