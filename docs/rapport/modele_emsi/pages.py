import pymupdf, json, re, sys
d=pymupdf.open(sys.argv[1])
norm=lambda s: re.sub(r'\s+',' ',s.replace(' ',' ')).strip().lower()
texts=[]; labels=[]
for p in d:
    texts.append(norm(p.get_text()))
    ws=[w for w in p.get_text('words') if w[1]>p.rect.height-70]
    labels.append(ws[-1][4] if ws else '')
toc=json.load(open('toc_keys.json')); caps=json.load(open('cap_keys.json'))
# début du corps : page intercalaire « Introduction Générale » après la liste des abréviations
abbr=max(i for i,t in enumerate(texts) if 'liste des abréviations' in t and i<25)
res={}; cur=abbr+1
FRONT=('Résumé','Abstract','Liste des figures','Liste des tableaux','Liste des abréviations')
def find(key,start):
    k=norm(key)[:60]
    for i in range(start,len(texts)):
        if k in texts[i]: return i
    return None
for s,t,k in toc:
    if t in FRONT:
        i=next((j for j in range(len(texts)) if norm(k) in texts[j] and len(texts[j])<70), None)
        if i is None: print('introuvable',k); continue
        res[k]=labels[i]; continue
    i=find(k,cur)
    if i is None: print('introuvable',k); continue
    res[k]=labels[i]; cur=i
cur=abbr+1
for kind,lst in (('F',caps['figs']),('T',caps['tabs'])):
    cur=abbr+1
    for t in lst:
        i=find(t,cur)
        if i is None: print('introuvable',t); continue
        res[kind+':'+t]=labels[i]; cur=i
json.dump(res,open('pages.json','w'),ensure_ascii=False,indent=0)
print(len(res), list(res.items())[:8])
