"""Reconstruit le rapport Crédit Horizon dans le modèle EMSI (même page de garde, mêmes pages
intercalaires, mêmes styles). Usage : build.py pages.json|- sortie.docx"""
import json, re, sys, copy, zipfile, shutil, os
from lxml import etree
from PIL import Image

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
NS = {'w': W}
q = lambda t: '{%s}%s' % (W, t)
HERE = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(os.path.join(HERE, 'content.json')))
PAGES = json.load(open(sys.argv[1])) if sys.argv[1] != '-' else {}
OUT = sys.argv[2]

src = os.path.join(HERE, 'u')
work = os.path.join(HERE, 'build_tmp')
shutil.rmtree(work, ignore_errors=True); shutil.copytree(src, work)
doc = etree.parse(os.path.join(work, 'word/document.xml'))
body = doc.getroot().find('w:body', NS)
els = list(body)

def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
NSDECL = 'xmlns:w="%s" xmlns:r="%s" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"' % (W, R)
def X(xml):
    return etree.fromstring('<w:root %s>%s</w:root>' % (NSDECL, xml))[0]

RPR = '<w:rFonts w:asciiTheme="majorBidi" w:hAnsiTheme="majorBidi" w:cstheme="majorBidi"/>%s<w:color w:val="000000"/>%s<w:lang w:val="fr-MA"/>'
def run(t, b=False, i=False, sz=None):
    bi = ('<w:b/><w:bCs/>' if b else '') + ('<w:i/><w:iCs/>' if i else '')
    s = '<w:sz w:val="%d"/><w:szCs w:val="%d"/>' % (sz, sz) if sz else ''
    return '<w:r><w:rPr>%s</w:rPr><w:t xml:space="preserve">%s</w:t></w:r>' % (RPR % (bi, s), esc(t))
def runs_xml(runs, sz=None, force_b=False, force_i=False):
    return ''.join(run(t, b or force_b, i or force_i, sz) for t, b, i in runs)

def para(runs, first=True, jc='both', extra_ppr='', sz=None, b=False, i=False, before=120, after=0, keep=False):
    ind = '' if first else '<w:ind w:firstLine="576"/>'
    kn = '<w:keepNext/>' if keep else ''
    return X('<w:p><w:pPr><w:pStyle w:val="NormalWeb"/>%s%s<w:spacing w:before="%d" w:beforeAutospacing="0" w:after="%d" w:afterAutospacing="0" w:line="276" w:lineRule="auto"/>%s<w:jc w:val="%s"/></w:pPr>%s</w:p>'
             % (kn, extra_ppr, before, after, ind, jc, runs_xml(runs, sz, b, i)))
def bullet(runs, lvl=0):
    return X('<w:p><w:pPr><w:pStyle w:val="NormalWeb"/><w:numPr><w:ilvl w:val="%d"/><w:numId w:val="42"/></w:numPr><w:spacing w:before="40" w:beforeAutospacing="0" w:after="0" w:afterAutospacing="0" w:line="276" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr>%s</w:p>' % (lvl, runs_xml(runs)))
def heading(style, text):
    return X('<w:p><w:pPr><w:pStyle w:val="%s"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="0"/></w:numPr><w:ind w:left="0" w:firstLine="0"/></w:pPr><w:r><w:t xml:space="preserve">%s</w:t></w:r></w:p>' % (style, esc(text)))
def caption(style, text):
    return X('<w:p><w:pPr><w:pStyle w:val="%s"/><w:keepNext/></w:pPr><w:r><w:t xml:space="preserve">%s</w:t></w:r></w:p>' % (style, esc(text))) if style == 'Tableaux' else \
           X('<w:p><w:pPr><w:pStyle w:val="%s"/></w:pPr><w:r><w:t xml:space="preserve">%s</w:t></w:r></w:p>' % (style, esc(text)))
def note(runs):
    return X('<w:p><w:pPr><w:pStyle w:val="NormalWeb"/><w:pBdr><w:left w:val="single" w:sz="24" w:space="8" w:color="385623"/></w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="E2EFD9"/><w:spacing w:before="160" w:beforeAutospacing="0" w:after="160" w:afterAutospacing="0" w:line="264" w:lineRule="auto"/><w:ind w:left="170" w:right="113"/><w:jc w:val="both"/></w:pPr>%s</w:p>' % runs_xml(runs, sz=22, force_i=True))
def source(text):
    return X('<w:p><w:pPr><w:pStyle w:val="NormalWeb"/><w:spacing w:before="40" w:beforeAutospacing="0" w:after="160" w:afterAutospacing="0"/><w:jc w:val="center"/></w:pPr>%s</w:p>' % run(text, i=True, sz=18))

TEXTW = 9070
def table(item):
    rows = item['rows']; n = len(rows[0])
    ws = item['w'] if len(item['w']) == n else [1] * n
    tot = sum(ws); grid = [max(300, int(TEXTW * w / tot)) for w in ws]; grid[-1] += TEXTW - sum(grid)
    out = '<w:tbl><w:tblPr><w:tblStyle w:val="Grilledutableau"/><w:tblW w:w="5000" w:type="pct"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>%s</w:tblGrid>' % ''.join('<w:gridCol w:w="%d"/>' % g for g in grid)
    for ri, row in enumerate(rows):
        hdr = all((c is None) or c.get('hdr') for c in row) and any(c and c.get('hdr') for c in row)
        out += '<w:tr><w:trPr><w:cantSplit/>%s<w:jc w:val="center"/></w:trPr>' % ('<w:tblHeader/>' if hdr else '')
        for ci, c in enumerate(row):
            t = (c or {}).get('t', ''); b = bool(c and (c.get('b') or hdr))
            sz = int(round(max(7.0, (c or {}).get('sz', 9)) * 2))
            shd = '<w:shd w:val="clear" w:color="auto" w:fill="385623"/>' if hdr else ''
            col = 'FFFFFF' if hdr else '000000'
            out += '<w:tc><w:tcPr><w:tcW w:w="%d" w:type="dxa"/>%s</w:tcPr><w:p><w:pPr><w:spacing w:before="20" w:after="20" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:asciiTheme="majorBidi" w:hAnsiTheme="majorBidi" w:cstheme="majorBidi"/>%s<w:color w:val="%s"/><w:sz w:val="%d"/><w:szCs w:val="%d"/><w:lang w:val="fr-MA"/></w:rPr><w:t xml:space="preserve">%s</w:t></w:r></w:p></w:tc>' % (
                grid[ci], shd, '<w:b/><w:bCs/>' if b else '', col, sz, sz, esc(t))
        out += '</w:tr>'
    return X(out + '</w:tbl>')

# ---- images
rels = etree.parse(os.path.join(work, 'word/_rels/document.xml.rels'))
RELNS = 'http://schemas.openxmlformats.org/package/2006/relationships'
nimg = [0]
def image(path, wpt):
    nimg[0] += 1
    name = 'fig_ch_%02d.png' % nimg[0]
    shutil.copy(os.path.join(HERE, path), os.path.join(work, 'word/media', name))
    rid = 'rIdImg%d' % nimg[0]
    e = etree.SubElement(rels.getroot(), '{%s}Relationship' % RELNS); e.set('Id', rid)
    e.set('Type', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'); e.set('Target', 'media/' + name)
    im = Image.open(os.path.join(HERE, path)); w, h = im.size
    wemu = int(min(wpt, 450) * 12700 * 1.0); hemu = int(wemu * h / w)
    return X('<w:p><w:pPr><w:pStyle w:val="NormalWeb"/><w:keepNext/><w:spacing w:before="120" w:beforeAutospacing="0" w:after="60" w:afterAutospacing="0"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="%d" cy="%d"/><wp:docPr id="%d" name="Figure %d"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="%d" name="%s"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="%s"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="%d" cy="%d"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
             % (wemu, hemu, 1000 + nimg[0], nimg[0], 2000 + nimg[0], name, rid, wemu, hemu))

# ---- conversion d'une partie
def render(items, mode='chapter', skip_title=True):
    out = []; prev = None; drop_sections = False; pending_li = False
    for it in items:
        k = it['k']
        if k == 'h1' and skip_title: prev = 'h'; continue
        if k == 'p' and it['t'].startswith(('Ce chapitre est organisé', 'Cette annexe est organisée')):
            drop_sections = True; continue
        if drop_sections and k == 'li' and re.match(r'^•?\s*([0-9]+|G)\.\d', it['t']): continue
        drop_sections = False
        if k == 'h1':
            out.append(heading('TitredAnnexe', it['t'])); prev = 'h'; continue
        if k == 'h2':
            if mode == 'chapter': out.append(heading('Titre2', it['t']))
            elif mode == 'annex': out.append(heading('Titre3', it['t']))
            else: out.append(para([[it['t'], True, False]], keep=True, before=240))
            prev = 'h'; continue
        if k == 'h3':
            out.append(heading('Titre3' if mode == 'chapter' else 'Titre4', it['t']) if mode in ('chapter', 'annex') else para([[it['t'], True, False]], keep=True, before=200))
            prev = 'h'; continue
        if k == 'p':
            hang = mode == 'refs'
            if hang:
                out.append(X('<w:p><w:pPr><w:pStyle w:val="NormalWeb"/><w:spacing w:before="80" w:beforeAutospacing="0" w:after="0" w:afterAutospacing="0" w:line="252" w:lineRule="auto"/><w:ind w:left="425" w:hanging="425"/></w:pPr>%s</w:p>' % runs_xml(it['runs'], sz=22)))
            else:
                out.append(para(it['runs'], first=(prev != 'p')))
            prev = 'p'; continue
        if k == 'li' and not it['runs']: pending_li = True; continue
        if k == 'p' and pending_li: out.append(bullet(it['runs'])); pending_li = False; prev = 'li'; continue
        if k == 'li': out.append(bullet(it['runs'])); prev = 'li'; continue
        if k == 'note': out.append(note(it['runs'])); prev = 'n'; continue
        if k == 'src': out.append(source(it['t'])); prev = 's'; continue
        if k == 'capt': out.append(caption('Tableaux', it['t'])); prev = 'c'; continue
        if k == 'capf': out.append(caption('Figures', it['t'])); prev = 'c'; continue
        if k == 'table': out.append(table(it)); out.append(X('<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>')); prev = 't'; continue
        if k == 'img': out.append(image(it['f'], it['wpt'])); prev = 'i'; continue
    return out

def set_text(p, text):
    ts = p.findall('.//w:t', NS)
    if not ts: return
    ts[0].text = text
    for t in ts[1:]: t.text = ''

def replace_in(el, mapping):
    for p in el.iter(q('p')):
        if p.find('.//w:p', NS) is not None: continue
        t = ''.join(x.text or '' for x in p.findall('.//w:t', NS)).strip()
        for k, v in mapping.items():
            if t == k: set_text(p, v)

# ---- page de garde
COVER = {
    'Rapport de stage': 'Rapport de projet',
    'Intitulé de sujet de projet de PFE': 'Crédit Horizon : risque de crédit, responsabilités et appétence qualitative au risque',
    'Prénom1 NOM1': 'Fatima Zahrae CHAKIB',
    'Tuteur dans l’entreprise': 'Organisme étudié', 'Affiliation': 'Cas fictif (TPE)',
    'Juillet / Septembre 2024': 'Novembre 2026', 'Année Universitaire 2023-2024': 'Année Universitaire 2026-2027',
    '4GF': '5GF', 'iIIR': '',
}
for e in els[:35]: replace_in(e, COVER)
# « Tuteur dans l'entreprise » : nom = Crédit Horizon (2e occurrence de « Mme. /M. Prénom NOM » dans chaque bloc)
# second nom : nouveau paragraphe après « Fatima Zahrae CHAKIB » dans chaque cadre
for e in els[:35]:
    for p in list(e.iter(q('p'))):
        if ''.join(x.text or '' for x in p.findall('.//w:t', NS)).strip() == 'Fatima Zahrae CHAKIB':
            p2 = copy.deepcopy(p); set_text(p2, 'Inass MOUICHOU'); p.addnext(p2)
for e in els[:35]:
    for tx in e.iter(q('txbxContent')):
        ps = [p for p in tx.findall('w:p', NS)]
        texts = [''.join(x.text or '' for x in p.findall('.//w:t', NS)).strip() for p in ps]
        if 'Tuteur pédagogique' in texts:
            i = texts.index('Tuteur pédagogique'); set_text(ps[i], 'Encadrante')
            if i + 1 < len(ps) and texts[i + 1].startswith('Mme.'): set_text(ps[i + 1], 'Mme Zineb ELMENZHI')
        if 'Organisme étudié' in texts:
            i = texts.index('Organisme étudié')
            if i + 1 < len(ps) and texts[i + 1].startswith('Mme.'): set_text(ps[i + 1], 'Crédit Horizon')
for e in els[:35]:
    for t in e.iter(q('t')):
        if t.text and t.text.strip() in ('Intitulé de sujet de projet de PFE',): pass
    for p in e.iter(q('p')):
        st = p.find('w:pPr/w:pStyle', NS)
        if st is not None and st.get(q('val')) == 'Titre':
            for r in p.findall('.//w:rPr', NS):
                for tag in ('sz', 'szCs'):
                    x = r.find('w:' + tag, NS)
                    if x is None: x = etree.SubElement(r, q(tag))
                    x.set(q('val'), '30')
# année : « 4 » + « ème » en exposant -> « 5 »
for e in els[:35]:
    for p in e.iter(q('p')):
        full = ''.join(x.text or '' for x in p.findall('.//w:t', NS))
        if 'Année Cycle' in full:
            for t in p.findall('.//w:t', NS):
                if t.text and t.text.strip() == '4': t.text = t.text.replace('4', '5')
                elif t.text and t.text.startswith('4') and 'Année' not in t.text: t.text = '5' + t.text[1:]
# agrandir le cadre « Réalisé par » pour deux noms
WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
for e in els[:35]:
    for anc in e.iter('{%s}anchor' % WP):
        txt = ''.join(t.text or '' for t in anc.iter(q('t')))
        if 'Réalisé par' in txt and 'Tuteur' not in txt:
            for ext in list(anc.iter('{%s}extent' % WP)) + list(anc.iter('{%s}ext' % A)):
                if ext.get('cy'): ext.set('cy', str(int(int(ext.get('cy')) * 1.7)))
    for sh in e.iter('{urn:schemas-microsoft-com:vml}shape'):
        txt = ''.join(t.text or '' for t in sh.iter(q('t')))
        if 'Réalisé par' in txt and 'Tuteur' not in txt:
            st = sh.get('style', '')
            m = re.search(r'height:([\d.]+)pt', st)
            if m: sh.set('style', st.replace(m.group(0), 'height:%.1fpt' % (float(m.group(1)) * 1.7)))
# ---- pages liminaires
def items(part): return C[part]
new = []
def keep(i): new.append(els[i])
for i in range(0, 37): keep(i)
# Remerciements : contenu inséré avant l'élément 37 (qui porte la fin de section)
for it in items('remerciements'):
    if it['k'] == 'p':
        new.append(para(it['runs'], jc='both' if not it['runs'][0][2] else 'right'))
p37 = copy.deepcopy(els[37]); set_text(p37, ''); new.append(p37)
for i in range(38, 42): keep(i)
for it in items('resume'):
    if it['k'] == 'p': new.append(para(it['runs']))
keep(48)
for i in range(49, 51): keep(i)
for it in items('abstract'):
    if it['k'] == 'p': new.append(para(it['runs']))
keep(56)
# Sommaire, listes : reconstruits plus loin (placeholders)
SOMMAIRE_POS = len(new); keep(57); keep(58); keep(59); keep(60)
FIG_POS = len(new); keep(61); keep(62); keep(63); keep(64); keep(65)
TAB_POS = len(new); keep(66); keep(67); keep(68); keep(69); keep(70); keep(71)
for i in range(72, 77): keep(i)
# Abréviations : tableau alphabétique
sig = {}
for it in items('sigles'):
    if it['k'] == 'table':
        for row in it['rows'][1:]:
            if row[0] and row[1]: sig[row[0]['t']] = row[1]['t']
    if it['k'] == 'p' and ' : ' in it['t'] and not it['t'].startswith('Sigles'):
        a, b = it['t'].split(' : ', 1); sig[a.strip()] = b.strip()
rows = [[{'t': 'Sigle', 'hdr': True, 'sz': 11}, {'t': 'Signification', 'hdr': True, 'sz': 11}]] + \
       [[{'t': k, 'b': True, 'sz': 11}, {'t': v, 'sz': 11}] for k, v in sorted(sig.items(), key=lambda x: x[0].lower())]
new.append(table({'rows': rows, 'w': [1, 4]}))
p77 = copy.deepcopy(els[77]); set_text(p77, '')
# retirer le champ résiduel du paragraphe d'exemple
new.append(p77)
keep(78)
# Introduction
keep(79); keep(80)
new += render(items('intro'), mode='intro')
p88 = copy.deepcopy(els[88]); set_text(p88, ''); new.append(p88)
# Chapitres
TITLES = {}
for n in range(1, 6):
    its = items('ch%d' % n)
    h1 = next(i for i in its if i['k'] == 'h1')['t']
    num, title = re.match(r'Chapitre (\d) : (.*)', h1).groups()
    TITLES[n] = title
    if n == 1: keep(89)
    else:
        for i in range(133, 138): new.append(copy.deepcopy(els[i]))
    dv = copy.deepcopy(els[138]); set_text(dv, 'Chapitre %d : %s' % (n, title))
    for bm in list(dv.iter(q('bookmarkStart'))) + list(dv.iter(q('bookmarkEnd'))): bm.getparent().remove(bm)
    new.append(dv)
    nb = copy.deepcopy(els[139]); set_text(nb, str(n)); new.append(nb)
    tt = copy.deepcopy(els[140]); set_text(tt, title); new.append(tt)
    first_p = next(i for i in its if i['k'] == 'p')
    rs = copy.deepcopy(els[141])
    for r in rs.findall('w:r', NS): rs.remove(r)
    for x in X('<w:p>%s%s</w:p>' % (run('Résumé : ', b=True), runs_xml(first_p['runs']))).findall('w:r', NS): rs.append(x)
    new.append(rs)
    rest = [i for i in its if i is not first_p]
    new += render(rest, mode='chapter')
# Conclusion générale
for i in range(148, 152): keep(i)
new += render(items('concl'), mode='intro')
keep(161); keep(162)
# Références
keep(163)
new += render(items('refs'), mode='refs')
keep(164)
# Annexes
keep(165); keep(166); keep(167)
for part in ('annA', 'annBE', 'annF', 'annG'):
    new += render(items(part), mode='annex', skip_title=False)
final_sect = els[-1]
for e in list(body): body.remove(e)
for e in new: body.append(e)
body.append(final_sect)

# ---- numérotation des pages continue (romaine puis arabe à partir de l'introduction)
sects = [s for s in body.iter(q('sectPr'))]
intro_idx = None
for idx, s in enumerate(sects):
    pg = s.find('w:pgNumType', NS)
    if pg is None: continue
    if q('start') in pg.attrib: del pg.attrib[q('start')]
first_front = sects[1].find('w:pgNumType', NS)
if first_front is not None: first_front.set(q('start'), '1')
# première section arabe = celle qui contient la page intercalaire de l'introduction
for s in sects:
    pg = s.find('w:pgNumType', NS)
    if pg is not None and pg.get(q('fmt')) is None:
        pg.set(q('start'), '1'); break

# ---- sommaire et listes (pages calculées au 2e passage)
def toc_par(style, text, page, first=False, last=False, instr=None, ind=0):
    beg = '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> %s </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' % instr if first else ''
    end = '<w:r><w:fldChar w:fldCharType="end"/></w:r>' if last else ''
    return X('<w:p><w:pPr><w:pStyle w:val="%s"/><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9060"/></w:tabs><w:spacing w:before="60" w:after="40"/><w:ind w:left="%d"/></w:pPr>%s<w:r><w:t xml:space="preserve">%s</w:t></w:r><w:r><w:tab/></w:r><w:r><w:t>%s</w:t></w:r>%s</w:p>'
             % (style, ind, beg, esc(text), esc(str(page)), end))
def pg(key): return PAGES.get(key, '')
toc = [('TM1', 'Résumé', 'Résumé'), ('TM1', 'Abstract', 'Abstract'), ('TM1', 'Liste des figures', 'Liste des figures'), ('TM1', 'Liste des tableaux', 'Liste des tableaux'),
       ('TM1', 'Liste des abréviations', 'Liste des abréviations'), ('TM1', 'Introduction générale', 'Introduction Générale')]
for n in range(1, 6):
    toc.append(('TM1', 'Chapitre %d : %s' % (n, TITLES[n]), 'Chapitre %d :' % n))
    for it in items('ch%d' % n):
        if it['k'] == 'h2': toc.append(('TM2', it['t'], it['t']))
toc += [('TM1', 'Conclusion générale', 'Conclusion générale'), ('TM1', 'Références bibliographiques', 'Références bibliographiques'), ('TM1', 'Annexes', 'Annexes')]
for part in ('annA', 'annBE', 'annF', 'annG'):
    for it in items(part):
        if it['k'] == 'h1': toc.append(('TM2', it['t'], it['t']))
json.dump([[s, t, k] for s, t, k in toc], open(os.path.join(HERE, 'toc_keys.json'), 'w'), ensure_ascii=False)
figs = [i['t'] for part in C for i in C[part] if i['k'] == 'capf']
tabs = [i['t'] for part in C for i in C[part] if i['k'] == 'capt']
json.dump({'figs': figs, 'tabs': tabs}, open(os.path.join(HERE, 'cap_keys.json'), 'w'), ensure_ascii=False)

ch = list(body)
def rebuild_sdt(sdt):
    cont = sdt.find('w:sdtContent', NS)
    ps = cont.findall('w:p', NS)
    title = ps[0]
    for p in ps: cont.remove(p)
    # le 1er paragraphe du modèle contient le titre « Sommaire » puis le début du champ : on garde le titre seul
    t_xml = etree.tostring(title, encoding='unicode')
    keep_title = X('<w:p><w:pPr><w:pStyle w:val="En-ttedetabledesmatires"/></w:pPr></w:p>')
    cont.append(X('<w:p><w:pPr><w:spacing w:after="240"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:asciiTheme="majorBidi" w:hAnsiTheme="majorBidi" w:cstheme="majorBidi"/><w:b/><w:bCs/><w:sz w:val="36"/></w:rPr><w:t>Sommaire</w:t></w:r></w:p>'))
    for j, (s, t, k) in enumerate(toc):
        cont.append(toc_par(s, t, pg(k), first=j == 0, last=j == len(toc) - 1, instr='TOC \\o "1-2" \\h \\z \\u', ind=0 if s == 'TM1' else 284))
for e in ch:
    if e.tag == q('sdt'): rebuild_sdt(e); break

def rebuild_list(pos_marker_text, entries, instr):
    # remplace le paragraphe-champ de la liste (TM1 contenant 'TOC')
    for e in list(body):
        if e.tag != q('p'): continue
        it = ''.join(x.text or '' for x in e.iter(q('instrText')))
        if 'TOC' in it and pos_marker_text in it:
            parent = e.getparent(); idx = parent.index(e)
            parent.remove(e)
            for j, (t, pgn) in enumerate(entries):
                parent.insert(idx + j, toc_par('TM1', t, pgn, first=j == 0, last=j == len(entries) - 1, instr=instr))
            return True
    return False
assert rebuild_list('Figures', [(t, PAGES.get('F:' + t, '')) for t in figs], 'TOC \\h \\z \\t "Figures,1"')
assert rebuild_list('Tableaux', [(t, PAGES.get('T:' + t, '')) for t in tabs], 'TOC \\h \\z \\t "Tableaux,1"')

doc.write(os.path.join(work, 'word/document.xml'), xml_declaration=True, encoding='UTF-8', standalone=True)
rels.write(os.path.join(work, 'word/_rels/document.xml.rels'), xml_declaration=True, encoding='UTF-8', standalone=True)
# png dans [Content_Types]
ct = open(os.path.join(work, '[Content_Types].xml'), encoding='utf8').read()
if 'Extension="png"' not in ct:
    ct = ct.replace('<Default ', '<Default Extension="png" ContentType="image/png"/><Default ', 1)
    open(os.path.join(work, '[Content_Types].xml'), 'w', encoding='utf8').write(ct)
# mise à jour des champs à l'ouverture dans Word
st = open(os.path.join(work, 'word/settings.xml'), encoding='utf8').read()
if 'updateFields' not in st:
    m = re.search(r'<w:(hdrShapeDefaults|footnotePr|endnotePr|compat)\b', st)
    st = st[:m.start()] + '<w:updateFields w:val="true"/>' + st[m.start():]
    open(os.path.join(work, 'word/settings.xml'), 'w', encoding='utf8').write(st)
# docProps
cp = open(os.path.join(work, 'docProps/core.xml'), encoding='utf8').read()
cp = re.sub(r'<dc:title>.*?</dc:title>', '<dc:title>Crédit Horizon – Rapport de projet</dc:title>', cp)
open(os.path.join(work, 'docProps/core.xml'), 'w', encoding='utf8').write(cp)
if os.path.exists(OUT): os.remove(OUT)
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(work):
        for f in files:
            full = os.path.join(root, f); z.write(full, os.path.relpath(full, work))
print('ok', OUT, 'images', nimg[0], 'toc', len(toc), 'figs', len(figs), 'tabs', len(tabs))
