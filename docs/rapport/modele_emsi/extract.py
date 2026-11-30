import pymupdf, re, json, sys
SRC='../rap/src.pdf'
d=pymupdf.open(SRC)
PURPLE=0x57369a; DARK=0x24233a; LAV=(0.9176,0.9059,0.9490)
def is_bold(s): return 'Bold' in s['font']
def is_ital(s): return 'Italic' in s['font']
figno=[0]
def page_items(pn):
    p=d[pn-1]; H=p.rect.height
    tabs=[t for t in p.find_tables().tables]
    tb=[pymupdf.Rect(t.bbox) for t in tabs]
    # boîtes « note » (fond lavande)
    notes=[pymupdf.Rect(x['rect']) for x in p.get_drawings() if x.get('fill') and all(abs(a-b)<0.02 for a,b in zip(x['fill'],LAV)) and x['rect'].width>300]
    items=[]
    for t,r in zip(tabs,tb):
        rows=[]
        for row in t.rows:
            cells=[]
            for c in row.cells:
                if c is None: cells.append(None); continue
                cr=pymupdf.Rect(c)
                lines=[]
                for b in p.get_text('dict',clip=cr)['blocks']:
                    for l in b.get('lines',[]):
                        if not pymupdf.Rect(l['bbox']).intersects(cr): continue
                        sp=[s for s in l['spans'] if s['text'].strip()]
                        if not sp: continue
                        lines.append((''.join(s['text'] for s in l['spans']), any(is_bold(s) for s in sp), round(sp[0]['size'],1), sp[0]['color']))
                txt=join_lines([x[0] for x in lines])
                cells.append({'t':txt,'b':bool(lines) and all(x[1] for x in lines),'sz':min([x[2] for x in lines]) if lines else 9,'hdr': bool(lines) and lines[0][3]==0xffffff})
            rows.append(cells)
        xs=[ (c[0],c[2]) for c in t.rows[0].cells if c]
        items.append({'k':'table','y':r.y0,'rows':rows,'w':[b-a for a,b in xs]})
    # images (figures) hors en-tête
    seen=set()
    for im in p.get_images(full=True):
        for rr in p.get_image_rects(im[0]):
            if rr.y1<60 or rr.width<120: continue
            key=(round(rr.x0),round(rr.y0))
            if key in seen: continue
            seen.add(key); figno[0]+=1
            fn=f'figs/fig{figno[0]:02d}.png'
            p.get_pixmap(clip=rr, dpi=220).save(fn)
            items.append({'k':'img','y':rr.y0,'f':fn,'wpt':rr.width,'hpt':rr.height})
    for b in p.get_text('dict')['blocks']:
        if b['type']!=0: continue
        br=pymupdf.Rect(b['bbox'])
        if br.y0<60 or br.y0>790: continue
        if any(br.intersects(t) and (br & t).get_area()>0.5*br.get_area() for t in tb): continue
        lines=[]
        for l in b['lines']:
            sp=[s for s in l['spans'] if s['text'].strip()]
            if not sp: continue
            lines.append((l,sp))
        if not lines: continue
        s0=lines[0][1][0]; size=round(s0['size'],1); col=s0['color']; bold=is_bold(s0)
        text_runs=[]
        for l,sp in lines:
            for s in l['spans']:
                text_runs.append([s['text'], is_bold(s), is_ital(s)])
            text_runs.append(['\n',False,False])
        plain=join_lines([''.join(s['text'] for s in l['spans']) for l,sp in lines])
        if size>=100 or (size==14 and 'C H A P' in plain): continue
        note=any(br.intersects(n) and (br&n).get_area()>0.5*br.get_area() for n in notes)
        if size>=21.5: k='h1'
        elif size==15.0 and col==PURPLE: k='h2'
        elif size==12.5 and bold: k='h3'
        elif re.match(r'^Tableau [0-9A-G]+\.\d+ –',plain): k='capt'
        elif re.match(r'^Figure [0-9A-G]+\.\d+ –',plain): k='capf'
        elif plain.startswith('•'): k='li'
        elif is_ital(s0) and size<=9.5 and plain.startswith('Source'): k='src'
        elif note: k='note'
        else: k='p'
        if re.fullmatch(r'[ivxlcdm\d]+',plain.strip()): continue
        if k=='note' and items and items[-1]['k']=='note' and abs(items[-1].get('y1',0)-br.y0)<30:
            items[-1]['t']+=' '+plain; items[-1]['runs']+=[[' ',False,False]]+norm_runs(text_runs); items[-1]['y1']=br.y1; continue
        items.append({'k':k,'y':br.y0,'y1':br.y1,'x':br.x0,'t':plain,'runs':norm_runs(text_runs),'sz':size})
    items.sort(key=lambda i:i['y'])
    return items
def join_lines(ls):
    out=''
    for l in ls:
        l=l.rstrip()
        if not out: out=l.lstrip(); continue
        if out.endswith('-') and l[:1].islower() and ('http' in out[-60:] or '/' in out[-30:]): out+=l.strip()
        elif re.search(r'(https?://\S*|www\.\S*)$',out) and not l.startswith(('[','(')) and ' ' not in l.strip()[:25]: out+=l.strip()
        else: out+=' '+l.strip()
    return re.sub(r'\s+',' ',out).strip()
def norm_runs(rr):
    # fusion des lignes en runs (texte, gras, italique) avec espaces
    out=[]
    for t,b,i in rr:
        if t=='\n':
            if out and not out[-1][0].endswith(' '): out[-1][0]+=' '
            continue
        if out and out[-1][1]==b and out[-1][2]==i: out[-1][0]+=t
        else: out.append([t,b,i])
    for o in out: o[0]=re.sub(r'\s+',' ',o[0])
    if out:
        out[0][0]=out[0][0].lstrip(); out[-1][0]=out[-1][0].rstrip()
    # puce
    if out and out[0][0].startswith('•'): out[0][0]=out[0][0][1:].lstrip()
    if out and out[0][0]=='' : out=out[1:]
    return [o for o in out if o[0]]
PARTS={'remerciements':[4],'resume':[2],'abstract':[3],'sigles':[10],'intro':[11,12,13],'ch1':[15,16,17,18],'ch2':list(range(20,26)),'ch3':list(range(27,31)),'ch4':list(range(32,45)),'ch5':list(range(46,60)),'concl':[60,61],'refs':[62,63],'annA':[68,69,70],'annBE':list(range(71,80)),'annF':[80,81],'annG':list(range(82,88))}
res={}
for part,pages in PARTS.items():
    items=[]
    for pn in pages:
        its=page_items(pn)
        if items and its:
            a,b=items[-1],its[0]
            if a['k'] in('p','li','note') and b['k']=='p' and not re.search(r'[.:;!?»)\]]$',a['t']):
                a['t']+=' '+b['t']; a['runs']+=[[' ',False,False]]+b['runs']; its=its[1:]
            elif a['k']=='table' and b['k']=='table' and len(a['rows'][0])==len(b['rows'][0]):
                rows=b['rows']
                if [c and c['t'] for c in rows[0]]==[c and c['t'] for c in a['rows'][0]]: rows=rows[1:]
                a['rows']+=rows; its=its[1:]
        items+=its
    res[part]=items
json.dump(res,open('content.json','w'),ensure_ascii=False,indent=0)
for part,items in res.items():
    c={}
    for i in items: c[i['k']]=c.get(i['k'],0)+1
    print(part,c)
