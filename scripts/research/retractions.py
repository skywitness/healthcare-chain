#!/usr/bin/env python3
"""Asks PubMed whether any paper cited by the site, the drafts or the drawings has been retracted or carries an expression of concern.
  python3 scripts/research/retractions.py          exit code 1 when a retracted paper is cited"""
import collections, glob, json, os, re, ssl, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
R = Path(__file__).resolve().parents[2]
UA = {'User-Agent': 'Mozilla/5.0 (compatible; healthcare-chain-research)'}
CTX = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE'))
def get(url, data=None):
    for k in range(8):
        try: return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=90, context=CTX).read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code != 429 and e.code < 500: raise
        except (urllib.error.URLError, TimeoutError, ConnectionError): pass
        time.sleep(10)
    raise SystemExit('PubMed does not answer: nothing was concluded, run this again later')
files = [f for p in ('src/content/**/*.*', 'research/staging/content/**/*.*', 'src/components/plates/meta/*.json') for f in glob.glob(str(R / p), recursive=True) if os.path.isfile(f)]
pmid, pmc, doi = (collections.defaultdict(set) for _ in range(3))
for f in files:
    s, n = open(f, encoding='utf-8').read(), str(Path(f).relative_to(R))
    for m in re.finditer(r'pubmed\.ncbi\.nlm\.nih\.gov/(\d+)|europepmc\.org/(?:article|abstract)/MED/(\d+)', s, re.I): pmid[m.group(1) or m.group(2)].add(n)
    for m in re.finditer(r'PMC(\d{5,9})', s): pmc[m.group(1)].add(n)
    for m in re.finditer(r'doi\.org/(10\.\d{4,9}/[^\s"\'<>)]+)', s): doi[m.group(1).rstrip('.')].add(n)
# PMC numbers and DOIs → PubMed numbers
def convert(ids, prefix, table):
    L = list(ids)
    for i in range(0, len(L), 150):
        r = json.loads(get('https://pmc.ncbi.nlm.nih.gov/tools/idconv/api/v1/articles/?format=json&tool=healthcare-chain&ids=' + urllib.parse.quote(','.join(prefix + x for x in L[i:i + 150]))))
        for a in r.get('records', []):
            k = str(a.get('requested-id', a.get('pmcid' if prefix else 'doi', ''))).removeprefix('PMC')
            if a.get('pmid') and k in table: pmid[str(a['pmid'])].update(table[k])
        time.sleep(1)
for args in ((pmc, 'PMC', pmc), (doi, '', doi)):
    try: convert(*args)
    except Exception as e: print('could not convert', args[1] or 'DOI', 'numbers:', str(e)[:120])
# papers looked at in the last 14 days are not asked for again
STORE, DAY = R / 'research/evidence/retractions.json', 86400
done = json.loads(STORE.read_text()) if STORE.exists() else {}
fresh = {k for k, v in done.items() if time.time() - v < 14 * DAY}
ids, bad, seen = sorted(set(pmid) - fresh), [], 0
for i in range(0, len(ids), 200):
    x = get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi', urllib.parse.urlencode({'db': 'pubmed', 'retmode': 'xml', 'id': ','.join(ids[i:i + 200])}).encode())
    for a in re.findall(r'<PubmedArticle>.*?</PubmedArticle>|<PubmedBookArticle>.*?</PubmedBookArticle>', x, re.S):
        p = re.search(r'<PMID[^>]*>(\d+)', a).group(1); seen += 1; types = re.findall(r'<PublicationType[^>]*>(.*?)<', a); refs = re.findall(r'RefType="(\w+)"', a)
        why = 'RETRACTED' if 'Retracted Publication' in types or 'RetractionIn' in refs else 'expression of concern' if 'ExpressionOfConcernIn' in refs else ''
        if not why: done[p] = int(time.time())
        if why: bad.append((why, p, re.sub('<[^>]+>', '', (re.search(r'<ArticleTitle[^>]*>(.*?)</ArticleTitle>', a, re.S) or [None, ''])[1])[:110], sorted(pmid[p])))
    STORE.parent.mkdir(parents=True, exist_ok=True); STORE.write_text(json.dumps(done)); time.sleep(1.5)
for w, p, t, f in sorted(bad, reverse=True): print(f'✗ {w}  PMID {p}  {t}\n    ' + '\n    '.join(f))
print(f'{len(pmid)} papers · {len(pmid) - len(ids)} checked in the last 14 days · {seen} of {len(ids)} looked up now · {sum(b[0] == "RETRACTED" for b in bad)} retracted · {sum(b[0] != "RETRACTED" for b in bad)} with an expression of concern')
sys.exit(any(b[0] == 'RETRACTED' for b in bad))
