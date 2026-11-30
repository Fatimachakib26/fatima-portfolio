import pymupdf
FD='/usr/share/fonts/truetype/liberation/'
REG=pymupdf.Font(fontfile=FD+'LiberationSerif-Regular.ttf'); BOLD=pymupdf.Font(fontfile=FD+'LiberationSerif-Bold.ttf'); ITAL=pymupdf.Font(fontfile=FD+'LiberationSerif-Italic.ttf')
ARCH=pymupdf.Archive(FD)
CSS="""@font-face{font-family:LS;src:url(LiberationSerif-Regular.ttf);} @font-face{font-family:LS;font-weight:bold;src:url(LiberationSerif-Bold.ttf);} @font-face{font-family:LS;font-style:italic;src:url(LiberationSerif-Italic.ttf);}
* {font-family:LS; font-size:11.5pt; color:#222222; line-height:1.27;} p{margin:0 0 7pt 0; text-align:justify;}"""
SRC='/home/user/fatima-portfolio/Credit_Horizon_Rapport_Academique_mis_a_jour.pdf'
d=pymupdf.open(SRC)
def center(page,y,text,font,size,color):
    w=font.text_length(text,size); tw=pymupdf.TextWriter(page.rect,color=color); tw.append((297.6-w/2,y),text,font=font,fontsize=size); tw.write_text(page)
# page de garde : « Encadrée par » sous les noms
p=d[0]
PURPLE=(0x57/255,0x36/255,0x9a/255); DARK=(0x24/255,0x23/255,0x3a/255)
lbl='E n c a d r é   p a r'
center(p,579.0,lbl,BOLD,11.0,PURPLE)
center(p,596.5,'Mme Zineb ELMENZHI',BOLD,14.0,DARK)
# décaler « Tanger · Novembre 2026 » et l'année
for r in (pymupdf.Rect(150,612,450,646),):
    p.add_redact_annot(r,fill=(1,1,1))
p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
center(p,640.0+0.891*12-10,'Tanger · Novembre 2026',REG,12.0,(0x22/255,)*3)
center(p,656.0+0.891*11.5-10,'Année universitaire 2026-2027',REG,11.5,(0x55/255,)*3)
# Remerciements
p=d[3]
p.add_redact_annot(pymupdf.Rect(60,115,535,265),fill=(1,1,1)); p.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
h=("<p>Nous tenons à exprimer notre profonde gratitude à <b>Mme Zineb ELMENZHI</b>, professeure du module « Contrôle et gestion des risques financiers », pour la qualité de ses enseignements en gestion des risques financiers et en contrôle interne, qui fondent ce travail, ainsi que pour son encadrement, sa disponibilité et ses précieux conseils tout au long de ce projet.</p>"
   "<p>Nous remercions également l'équipe pédagogique de l'École Marocaine des Sciences de l'Ingénieur (EMSI) de Tanger pour le cadre méthodologique fourni par le livret de projet.</p>"
   "<p>Nos remerciements vont également à nos camarades de la promotion de Génie Financier pour les échanges qui ont nourri notre réflexion, ainsi qu'à nos proches pour leur soutien tout au long de ce projet.</p>"
   "<p style='text-align:right;font-style:italic;margin-top:14pt'>Fatima Zahrae Chakib et Inass Mouichou</p>")
r=p.insert_htmlbox(pymupdf.Rect(70.9,119.4,527.5,760),h,css=CSS,archive=ARCH); assert r[0]>=0
d.save('/home/user/fatima-portfolio/Credit_Horizon_Rapport_Academique_final.pdf',garbage=3,deflate=True)
print('ok',d.page_count)
