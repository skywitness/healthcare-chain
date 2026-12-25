#!/usr/bin/env python3
"""Asks PubMed whether any paper cited by the site, the drafts or the drawings has been retracted or carries an expression of concern.
  python3 scripts/research/retractions.py          exit code 1 when a retracted paper is cited"""
import collections, glob, json, os, re, ssl, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
R = Path(__file__).resolve().parents[2]
UA = {'User-Agent': 'Mozilla/5.0 (compatible; healthcare-chain-research)'}
CTX = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE'))
def get(url, data=None, tries=8):
    for k in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=90, context=CTX).read().decode('utf-8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code != 429 and e.code < 500: raise
        except (urllib.error.URLError, TimeoutError, ConnectionError): pass
        time.sleep(10)
    raise SystemExit('the service does not answer: nothing was concluded, run this again later')
files = [f for p in ('src/content/**/*.*', 'research/staging/content/**/*.*', 'src/components/plates/meta/*.json', 'src/three/scenes/*/meta.json') for f in glob.glob(str(R / p), recursive=True) if os.path.isfile(f)]
pmid, pmc, doi = (collections.defaultdict(set) for _ in range(3))
for f in files:
    s, n = open(f, encoding='utf-8').read(), str(Path(f).relative_to(R))
    for m in re.finditer(r'pubmed\.ncbi\.nlm\.nih\.gov/(\d+)|europepmc\.org/(?:article|abstract)/MED/(\d+)', s, re.I): pmid[m.group(1) or m.group(2)].add(n)
    for m in re.finditer(r'PMC(\d{5,9})', s): pmc[m.group(1)].add(n)
    for m in re.finditer(r'doi\.org/(10\.\d{4,9}/[^\s"\'<>)]+)', s): doi[m.group(1).rstrip('.')].add(n)
# PMC numbers and DOIs → PubMed numbers; answers are kept, and Europe PMC steps in while NCBI's converter is down
MAP = R / 'research/evidence/pmid-map.json'
known = json.loads(MAP.read_text()) if MAP.exists() else {}
def ncbi(chunk, prefix):
    r = json.loads(get('https://pmc.ncbi.nlm.nih.gov/tools/idconv/api/v1/articles/?format=json&tool=healthcare-chain&ids=' + urllib.parse.quote(','.join(prefix + x for x in chunk)), tries=2))
    return {str(a.get('requested-id', a.get('pmcid' if prefix else 'doi', ''))).removeprefix('PMC'): str(a.get('pmid') or '') for a in r.get('records', [])}
def epmc(chunk, prefix):
    q = ' OR '.join(f'PMCID:PMC{x}' if prefix else f'DOI:"{x}"' for x in chunk)
    r = json.loads(get('https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=lite&pageSize=200&query=' + urllib.parse.quote(q)))['resultList']['result']
    return {(x.get('pmcid', '').removeprefix('PMC') if prefix else x.get('doi', '').lower()): x.get('pmid', '') for x in r}
for table, prefix in ((pmc, 'PMC'), (doi, '')):
    L = [x for x in table if prefix + x not in known]
    for i in range(0, len(L), 40):
        chunk = L[i:i + 40]
        try: found = ncbi(chunk, prefix)
        except (SystemExit, OSError, ValueError): found = epmc(chunk, prefix)
        low = {k.lower(): v for k, v in found.items()}
        for x in chunk: known[prefix + x] = low.get(x.lower(), '')
        time.sleep(1)
    for x in table:
        if known.get(prefix + x): pmid[known[prefix + x]].update(table[x])
MAP.parent.mkdir(parents=True, exist_ok=True); MAP.write_text(json.dumps(known))
# papers looked at in the last 14 days are not asked for again
STORE, DAY = R / 'research/evidence/retractions.json', 86400
done = json.loads(STORE.read_text()) if STORE.exists() else {}
fresh = {k for k, v in done.items() if time.time() - v < 14 * DAY}
ids, bad, seen = sorted(set(pmid) - fresh), [], 0
def pubmed(chunk):
    """{number: (title, why)} from PubMed itself"""
    out = {}
    x = get('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi', urllib.parse.urlencode({'db': 'pubmed', 'retmode': 'xml', 'id': ','.join(chunk)}).encode(), tries=3)
    for a in re.findall(r'<PubmedArticle>.*?</PubmedArticle>|<PubmedBookArticle>.*?</PubmedBookArticle>', x, re.S):
        types, refs = re.findall(r'<PublicationType[^>]*>(.*?)<', a), re.findall(r'RefType="(\w+)"', a)
        why = 'RETRACTED' if 'Retracted Publication' in types or 'RetractionIn' in refs else 'expression of concern' if 'ExpressionOfConcernIn' in refs else ''
        out[re.search(r'<PMID[^>]*>(\d+)', a).group(1)] = (re.sub('<[^>]+>', '', (re.search(r'<ArticleTitle[^>]*>(.*?)</ArticleTitle>', a, re.S) or [None, ''])[1])[:110], why)
    return out
def europepmc(chunk):
    """the same from Europe PMC, which mirrors PubMed's records: used while PubMed is down"""
    out, base = {}, 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=lite&pageSize=200&query='
    q = '(' + ' OR '.join('EXT_ID:' + p for p in chunk) + ') AND SRC:MED'
    for r in json.loads(get(base + urllib.parse.quote(q)))['resultList']['result']: out[r['id']] = (r.get('title', '')[:110], '')
    for r in json.loads(get(base + urllib.parse.quote(q + ' AND PUB_TYPE:"Retracted Publication"')))['resultList']['result']: out[r['id']] = (r.get('title', '')[:110], 'RETRACTED')
    return out
for i in range(0, len(ids), 100):
    chunk = ids[i:i + 100]
    try: found = pubmed(chunk)
    except (SystemExit, OSError): print('PubMed is down, asking Europe PMC'); found = europepmc(chunk)
    seen += len(found)
    for p, (title, why) in found.items():
        if why: bad.append((why, p, title, sorted(pmid[p])))
        else: done[p] = int(time.time())
    STORE.parent.mkdir(parents=True, exist_ok=True); STORE.write_text(json.dumps(done)); time.sleep(1.5)
for w, p, t, f in sorted(bad, reverse=True): print(f'✗ {w}  PMID {p}  {t}\n    ' + '\n    '.join(f))
print(f'{len(pmid)} papers · {len(pmid) - len(ids)} checked in the last 14 days · {seen} of {len(ids)} looked up now · {sum(b[0] == "RETRACTED" for b in bad)} retracted · {sum(b[0] != "RETRACTED" for b in bad)} with an expression of concern')
sys.exit(any(b[0] == 'RETRACTED' for b in bad))
