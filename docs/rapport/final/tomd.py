"""Version Markdown du rapport (texte intégral et tableaux) à partir de rapport.html."""
import re, subprocess, pathlib
s = pathlib.Path(__file__).with_name('rapport.html').read_text()
s = re.sub(r'<svg.*?</svg>', '<p>[Schéma : voir la figure 3.1 du PDF. À gauche, la situation actuelle : direction générale sous objectifs de volume, pression commerciale sur une autorisation sans titulaire clair (D5), avis des risques non opposable, dossiers incomplets (D1), registre des anomalies absent (D3). À droite, l’organisation proposée : DG / comité de crédit (A/R) qui autorise dans une délégation écrite, avis motivé obligatoire des risques (C01, C02), décaissement par la finance sur décision conforme, registre C04 et escalade N1–N3, revue indépendante du contrôle interne (C03).]</p>', s, flags=re.S)
s = re.sub(r'<section class="chap toc">.*?</section>', '', s, flags=re.S)
s = s.replace('<img src="fig41.png"', '<p>[Matrice 5 × 5 : voir la figure 2.1 du PDF – R01 en P5/G3 ; R02 et R08 en P4/G3 ; R07 en P4/G4 ; R03 en P4/G5 ; R04 en P3/G3 ; R05 en P3/G4 ; R06 en P2/G5.]</p><img')
s = re.sub(r'<img[^>]*>', '', s)
s = re.sub(r'</?(span|figure)[^>]*>', '', s)
s = re.sub(r'<figcaption>(.*?)</figcaption>', r'<p><b>\1</b></p>', s)
s = re.sub(r' style="[^"]*"', '', s)
s = re.sub(r'<table([^>]*)>\s*<caption>(.*?)</caption>', r'<p><b>\2</b></p><table\1>', s, flags=re.S)
out = subprocess.run(['pandoc', '-f', 'html', '-t', 'gfm', '--wrap=none'], input=s, capture_output=True, text=True).stdout
out = re.sub(r'</?div[^>]*>', '', out)
out = re.sub(r'\n{3,}', '\n\n', out).replace('Décembre 2026Année', 'Décembre 2026 · Année').replace('5<sup>e</sup>', '5e')
pathlib.Path(__file__).resolve().parents[3].joinpath('Credit_Horizon_Rapport_Final.md').write_text(out.strip() + '\n')
