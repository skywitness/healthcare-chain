#!/usr/bin/env python3
"""Saves the plain text of every source cited by the unchecked drafts in research/staging/content/ → research/evidence/text/, with index.tsv (url, file, status).
  python3 scripts/research/source-texts.py      then: check-sheet.py
One request at a time per site with a pause; a site that refuses is left alone."""
import urllib.error,json,re,os,hashlib,html,time,threading,collections,urllib.request,urllib.parse,ssl
P=str(__import__('pathlib').Path(__file__).resolve().parents[2])+'/'; R=P+'research/evidence/text/'; os.makedirs(R,exist_ok=True); UA={'User-Agent':'Mozilla/5.0 (compatible; healthcare-chain-research)'}
U=set()
for d in __import__('glob').glob(P+'research/staging/content/*/*.*'):
    s=open(d,encoding='utf-8').read()
    if 'fact-checked' not in s: U.update(re.findall(r'url:\s*["\']?(https?://[^"\'\s}]+)',s))
IDX={}; L=threading.Lock()
if os.path.exists(R+'index.tsv'):
    for l in open(R+'index.tsv',encoding='utf-8'): a=l.rstrip('\n').split('\t'); IDX[a[0]]=a[1:]
ctx=ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE'))
def get(u,t=40): 
    r=urllib.request.urlopen(urllib.request.Request(urllib.parse.quote(u,safe=':/?&=%#+,;@!$()*~[]\'"'),headers=UA),timeout=t,context=ctx); return r.read(),r.headers.get('content-type','')
def put(u,text,st='ok'):
    n=hashlib.sha1(u.encode()).hexdigest()[:12]+'.txt'
    if st=='ok': open(R+n,'w',encoding='utf-8').write(u+'\n'+text)
    with L: IDX[u]=[n if st=='ok' else '-',st]
def flush():
    with L:
        open(R+'index.tsv','w',encoding='utf-8').write(''.join('\t'.join([k]+v)+'\n' for k,v in sorted(IDX.items())))
strip=lambda s: re.sub(r'[ \t]*\n\s*','\n',re.sub(r'[ \t\r]+',' ',html.unescape(re.sub(r'<[^>]+>','\n',re.sub(r'<(script|style|noscript|svg)\b.*?</\1>',' ',s,flags=re.S|re.I))))).strip()
# pages whose terms forbid automated access are never fetched: MedlinePlus' medical encyclopedia belongs to A.D.A.M. (its health topics and genetics pages are free to use)
FORBIDDEN=re.compile(r'medlineplus\.gov/(?:spanish/)?ency/')
for u in U:
    if FORBIDDEN.search(u): IDX[u]=['-','not saved: the page forbids automated access']
todo=[u for u in U if not FORBIDDEN.search(u) and IDX.get(u,['',''])[1]!='ok']
pm={}; ct={}; rest=[]
for u in todo:
    m=re.search(r'pubmed\.ncbi\.nlm\.nih\.gov/(\d+)|europepmc\.org/(?:article|abstract)/MED/(\d+)',u,re.I); c=re.search(r'clinicaltrials\.gov/.*?(NCT\d{8})',u)
    if m: pm.setdefault(m.group(1) or m.group(2),[]).append(u)
    elif c: ct.setdefault(c.group(1),[]).append(u)
    else: rest.append(u)
def pubmed():
    ids=list(pm)
    for i in range(0,len(ids),150):
        for k in range(8):
            try: x=get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id='+','.join(ids[i:i+150]),90)[0].decode('utf-8','replace'); break
            except urllib.error.HTTPError as e:
                if e.code!=429: raise
                time.sleep(20)
        else: return
        for a in re.findall(r'<PubmedArticle>.*?</PubmedArticle>|<PubmedBookArticle>.*?</PubmedBookArticle>',x,re.S):
            p=re.search(r'<PMID[^>]*>(\d+)',a).group(1); g=lambda t: ' '.join(strip(y) for y in re.findall(rf'<{t}\b[^>]*>(.*?)</{t}>',a,re.S))
            au=[strip(y) for y in re.findall(r'<LastName>(.*?)</LastName>',a)][:4]
            d=re.search(r'<PubDate>(.*?)</PubDate>',a,re.S); ab=re.findall(r'<AbstractText([^>]*)>(.*?)</AbstractText>',a,re.S)
            t='\n'.join([g('ArticleTitle') or g('BookTitle'),g('Title')+' | '+(strip(d.group(1)).replace('\n',' ') if d else ''),', '.join(au),*[(re.search('Label="([^"]*)"',k).group(1)+': ' if 'Label=' in k else '')+strip(v).replace('\n',' ') for k,v in ab], 'Types: '+'; '.join(re.findall(r'<PublicationType[^>]*>(.*?)<',a))])
            for u in pm.get(p,[]): put(u,t)
        flush(); time.sleep(5)
def trials():
    ids=list(ct)
    for i in range(0,len(ids),50):
        j=json.loads(get('https://clinicaltrials.gov/api/v2/studies?pageSize=60&filter.ids='+','.join(ids[i:i+50]),90)[0])
        for s in j['studies']:
            s.pop('derivedSection',None); p=s['protocolSection']; p.pop('contactsLocationsModule',None) if len(json.dumps(p.get('contactsLocationsModule',{})))>20000 else 0
            for u in ct.get(p['identificationModule']['nctId'],[]): put(u,json.dumps(s,ensure_ascii=False,indent=0)[:120000])
        flush(); time.sleep(1)
def host(us):
    bad=0
    for u in us:
        if bad>=4: put(u,'','skipped: site refused'); continue
        try:
            b,t=get(u)
            if b[:4]==b'%PDF':
                import subprocess; txt=subprocess.run(['pdftotext','-layout','-','-'],input=b,capture_output=True,timeout=60).stdout.decode('utf-8','replace')
            else:
                e=re.search(rb'charset=["\']?([\w-]+)',b[:3000]); s=b.decode((e.group(1).decode() if e else 'utf-8'),'replace'); txt=s if 'json' in t else strip(s)
            bot=len(txt)<400 or re.search('verify you are human|captcha|Access Denied|Just a moment',txt[:3000],re.I)
            put(u,txt[:400000],'ok' if not bot else 'thin or bot page'); bad=bad+1 if bot else 0
        except Exception as x:
            c=str(x)[:60]; put(u,'',c); bad=bad+1 if '403' in c or '429' in c else bad
        time.sleep(0.6)
G=collections.defaultdict(list)
for u in rest: G[urllib.parse.urlsplit(u).netloc].append(u)
T=[threading.Thread(target=f) for f in (pubmed,trials)]+[threading.Thread(target=host,args=(v,)) for v in G.values()]
q=list(T); run=[]
while q or any(t.is_alive() for t in run):
    run=[t for t in run if t.is_alive()]
    while q and len(run)<14: t=q.pop(0); t.start(); run.append(t)
    time.sleep(2); flush()
flush(); print(len(IDX),collections.Counter(v[1] for v in IDX.values()).most_common(12))
