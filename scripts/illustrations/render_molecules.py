"""Pictures of real molecules → src/assets/molecules/<id>.webp, with their size in nanometres in index.json.

    python3 scripts/illustrations/render_molecules.py [id…]          (needs numpy and Pillow)

The list is scripts/illustrations/molecules.json. Every entry:
  id       file name
  pdb      RCSB PDB entry (coordinates are CC0), or "ligand": three-letter code for a small molecule,
           or "alphafold": UniProt accession (AlphaFold DB, CC BY 4.0: credit it on the page)
  colors   chain → colour (hex or a --hue-<segment> name); "*" is the default; small molecules use element symbols
  chains   optional string or list: draw only these chains
  het      optional list of ligand codes to draw too; each becomes its own "chain" for colours
  cif      true for structures that are too large for the PDB format
  biomt    true builds the whole biological assembly (virus shells)
  rot      [x, y, z] degrees after the molecule has been laid along its long axis; "raw": true keeps PDB axes
  ppn      pixels per nanometre of the finished picture
  title, source   shown in credits
"""
import json, re, sys, urllib.request
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from molecule import align, cif, pdb, render, rot, sdf

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / 'research/evidence/pdb'
OUT = ROOT / 'src/assets/molecules'
HUES = dict(re.findall(r'--hue-([a-z-]+): (#[0-9a-f]{6});', (ROOT / 'src/styles/tokens.css').read_text()))
ELEMENT = {'C': '#8763e0', 'N': '#3d86e6', 'O': '#ef6a5c', 'S': '#ffc53d', 'F': '#56ad48', 'Cl': '#56ad48', 'CL': '#56ad48', 'P': '#f0912d', 'BR': '#a34a2a', 'I': '#6b3fa0'}

def rgb(c):
    c = HUES.get(c, c)
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))

def fetch(url, name):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / name
    if not f.exists():
        req = urllib.request.Request(url, headers={'User-Agent': 'healthcare-chain-research'})
        f.write_bytes(urllib.request.urlopen(req, timeout=60).read())
    return f

def draw(m):
    if 'ligand' in m:
        P, C, E = sdf(fetch(f"https://files.rcsb.org/ligands/download/{m['ligand']}_ideal.sdf", f"{m['ligand']}.sdf"))
        C, inner = E, 1.2
        pal = {**ELEMENT, **m.get('colors', {})}
    else:
        if 'alphafold' in m:
            meta = json.loads(fetch(f"https://alphafold.ebi.ac.uk/api/prediction/{m['alphafold']}", f"AF-{m['alphafold']}.json").read_text())
            f = fetch(meta[0]['pdbUrl'], f"AF-{m['alphafold']}.pdb")
        else:
            ext = 'cif' if m.get('cif') else 'pdb'
            f = fetch(f"https://files.rcsb.org/download/{m['pdb']}.{ext}", f"{m['pdb']}.{ext}")
        P, C, E = (cif if str(f).endswith('.cif') else pdb)(f, m.get('chains'), het=m.get('het', False), biomt=m.get('biomt', False))
        inner = m.get('inner', 7 if m.get('biomt') else 4)
        pal = m['colors']
    P = P - P.mean(0) if m.get('raw') else align(P)
    P = rot(P, *m.get('rot', [0, 0, 0]))
    if m.get('biomt') and m.get('cycle'):
        color = lambda c: rgb(m['cycle'][(int(c) - 1) % len(m['cycle'])])
    else:
        color = lambda c: rgb(pal.get(str(c), pal.get('*', '#b3a5c0')))
    n = len(P); ppn = m['ppn']; ss = m.get('ss', 4 if n < 3000 else 3 if n < 30000 else 2)
    im = render(P, C, E, color, ppn, ss=ss, inner=inner)
    OUT.mkdir(parents=True, exist_ok=True)
    f = OUT / f"{m['id']}.webp"
    for q in (90, 82, 74, 66, 56):
        im.save(f, quality=q, method=6, alpha_quality=90)
        if f.stat().st_size <= 180 * 1024: break
    return {'w': round(im.width / ppn, 2), 'h': round(im.height / ppn, 2), 'title': m['title'], 'source': m.get('source') or (f"https://www.rcsb.org/structure/{m['pdb']}" if 'pdb' in m else f"https://www.rcsb.org/ligand/{m['ligand']}" if 'ligand' in m else f"https://alphafold.ebi.ac.uk/entry/{m['alphafold']}")}, f.stat().st_size

def safe(m):
    try: return draw(m)
    except Exception as e: return f'{type(e).__name__}: {e}'[:160]

if __name__ == '__main__':
    items = json.loads((Path(__file__).parent / 'molecules.json').read_text())
    want = set(sys.argv[1:])
    idx = OUT / 'index.json'
    index = json.loads(idx.read_text()) if idx.exists() else {}
    todo = [m for m in items if not want or m['id'] in want]
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as pool:
        for m, r in zip(todo, pool.map(safe, todo)):
            if isinstance(r, str): print('✗', m['id'], r); continue
            index[m['id']] = r[0]
            print(m['id'], r[0]['w'], '×', r[0]['h'], 'nm', r[1] // 1024, 'KB')
    # read again: other people may have added molecules meanwhile
    index = {**(json.loads(idx.read_text()) if idx.exists() else {}), **{m['id']: index[m['id']] for m in todo if m['id'] in index}}
    idx.write_text(json.dumps(dict(sorted(index.items())), ensure_ascii=False, indent=1) + '\n')
