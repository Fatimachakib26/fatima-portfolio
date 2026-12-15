"""Génère Credit_Horizon_Rapport_25_pages.pdf à partir de rapport25.html.
1) Chromium (Playwright) rend le HTML en PDF A4.
2) PyMuPDF ajoute l'en-tête (titre courant + logo EMSI) et le numéro de page, sauf sur la couverture.
Usage : python3 build.py   (depuis ce dossier)"""
import pathlib, re, subprocess, sys
import pymupdf

HERE = pathlib.Path(__file__).resolve().parent
RAW = HERE / "_raw.pdf"
OUT = HERE.parent.parent.parent / "Credit_Horizon_Rapport_25_pages.pdf"
FONT = "/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf"
FONT_R = "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"
PURPLE = (0x57 / 255, 0x36 / 255, 0x9a / 255)

js = f"""
const {{ chromium }} = require('playwright');
(async () => {{
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://{HERE / "rapport25.html"}', {{ waitUntil: 'networkidle' }});
  await p.pdf({{ path: '{RAW}', format: 'A4', preferCSSPageSize: true, printBackground: true }});
  await b.close();
}})();
"""
subprocess.run(["node", "-e", js], check=True, env={**__import__("os").environ, "NODE_PATH": subprocess.check_output(["npm", "root", "-g"], text=True).strip()})

doc = pymupdf.open(RAW)
TITLES = [("Résumé", "Résumé et abstract"), ("Sommaire", "Sommaire"), ("Remerciements", "Remerciements et acronymes"), ("Introduction générale", "Introduction générale"),
          ("Chapitre 1 :", "Chapitre 1 – Présentation de Crédit Horizon et cadre du projet"),
          ("Chapitre 2 :", "Chapitre 2 – Cadre théorique et référentiels"), ("Chapitre 3 :", "Chapitre 3 – Méthodologie"),
          ("Chapitre 4 :", "Chapitre 4 – Résultats du diagnostic"), ("Chapitre 5 :", "Chapitre 5 – Dispositif proposé"),
          ("Conclusion générale", "Conclusion générale"), ("Références bibliographiques", "Références bibliographiques")]
logo = (HERE / "logo_header.png").read_bytes()
current = ""
for i, page in enumerate(doc):
    if i == 0:
        continue
    top = page.get_text("text", clip=pymupdf.Rect(0, 0, page.rect.width, 140))
    for key, title in TITLES:
        if key in top:
            current = title
    w = page.rect.width
    page.insert_text((71, 45), current, fontsize=9, fontfile=FONT, fontname="LSI", color=PURPLE)
    page.insert_image(pymupdf.Rect(w - 62 - 69, 31, w - 62, 50), stream=logo)
    page.draw_line((71, 55), (w - 62, 55), color=(0.75, 0.7, 0.85), width=0.6)
    num = str(i + 1)
    tw = pymupdf.get_text_length(num, fontsize=10, fontname="tiro")
    page.insert_text(((w - tw) / 2, page.rect.height - 28), num, fontsize=10, fontfile=FONT_R, fontname="LSR", color=(0.2, 0.2, 0.2))
doc.set_metadata({"title": "Crédit Horizon – Rapport de projet (version condensée)", "author": "Fatima Zahrae Chakib et Inass Mouichou"})
doc.save(OUT, garbage=4, deflate=True)
print(OUT, doc.page_count, "pages")
RAW.unlink()
