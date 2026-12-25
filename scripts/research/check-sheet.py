#!/usr/bin/env python3
"""Check sheet: a draft followed by the saved text of each source it cites.
  python3 scripts/research/check-sheet.py <draft…>              draft + sources (short texts in full, long ones: the sentences that share numbers or names with the draft)
  python3 scripts/research/check-sheet.py --grep <regex> <draft> search all sources of a draft, with context
Texts live in research/evidence/text/ (index.tsv: url, file, status)."""
import re, sys
from pathlib import Path
R = str(Path(__file__).resolve().parents[2]) + '/'; I = {}
for l in open(R+'research/evidence/text/index.tsv',encoding='utf-8'):
    a=l.rstrip('\n').split('\t'); I[a[0]]=a[1:]
def sources(s):
    out=[]
    for b in re.split(r'\n\s*- (?=\{?\s*key:|key:)',s)[1:]:
        k=re.search(r'key:\s*["\']?([\w.-]+)',b); u=re.search(r'url:\s*["\']?(https?://[^"\'\s}]+)',b)
        if k and u: out.append((k.group(1),u.group(1)))
    return out
def text(u):
    f=I.get(u); return open(R+'research/evidence/text/'+f[0],encoding='utf-8').read().split('\n',1)[1] if f and f[1]=='ok' else None
A=sys.argv[1:]
if A and A[0]=='--grep':
    s=open(A[2],encoding='utf-8').read()
    for k,u in sources(s):
        t=text(u)
        for m in list(re.finditer(A[1],t or '',re.I))[:4]: print(f'[{k}] …{t[max(0,m.start()-200):m.end()+250]}…'.replace('\n',' '))
    sys.exit()
for f in A:
    s=open(f,encoding='utf-8').read(); body=re.sub(r'\nsources:\n(?:[ \t-].*\n)+','\n',s); print('='*20,f); print(body)
    nums=set(re.findall(r'\d[\d,.]*\d|\d',re.sub(r'\d{4}-\d\d-\d\d','',body))); names=set(w.lower() for w in re.findall(r'[A-Za-z][A-Za-z0-9-]{3,}',body))-{'text','name','conditions','condition','medicines','sources','story','taiwan','testing','changes','does','with','from','gene'}
    for k,u in sources(s):
        t=text(u); print(f'\n--- [{k}] {u}')
        if t is None: print('    NOT SAVED:',(I.get(u) or ['','not fetched'])[1]); continue
        if len(t)<=3200: print(t); continue
        P=[p for p in re.split(r'\n+|(?<=[.。])\s+',t) if len(p)>25]; sc=[]
        for i,p in enumerate(P):
            n=len(nums&set(re.findall(r'\d[\d,.]*\d|\d',p))); w=len(names&set(x.lower() for x in re.findall(r'[A-Za-z][A-Za-z0-9-]{3,}',p))); sc.append((min(n,3)*2+min(w,4),i))
        keep=sorted(i for _,i in sorted(sc,reverse=True)[:9]); print(f'    (long: {len(t)} characters, best matches; file {I[u][0]})'); print('\n'.join('  • '+P[i][:330] for i in keep))
