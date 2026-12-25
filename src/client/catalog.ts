/** Search in the disease catalogue. The file is loaded on first use: rows [english, chinese | 0, mondo number, orpha | 0, icd10 | 0, synonyms | 0, page | 0]. */
type Row = [string, string | 0, number, number | 0, string | 0, string | 0, string | 0];
const root = document.querySelector<HTMLElement>('[data-catalog]');
if (root) {
  const input = root.querySelector('input')!, list = root.querySelector<HTMLOListElement>('[data-list]')!, note = root.querySelector<HTMLElement>('[data-n]')!;
  const base = root.dataset['base']!;
  let rows: Row[] | undefined, hay: string[] = [], loading: Promise<void> | undefined;
  const norm = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const load = () => (loading ??= fetch(root.dataset['catalog']!).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); rows = (await r.json()) as Row[]; hay = rows.map((x) => norm([x[0], x[1] || '', x[5] || '', `mondo:${String(x[2]).padStart(7, '0')}`, x[3] ? `orpha:${x[3]}` : '', x[4] || ''].join('|'))); }).catch((e) => { loading = undefined; throw e; }));
  const LIMIT = 100;
  const run = async () => {
    const q = norm(input.value.trim());
    history.replaceState(history.state, '', q ? `?q=${encodeURIComponent(input.value.trim())}` : location.pathname);
    if (q.length < 2) { list.replaceChildren(); note.textContent = '輸入兩個字以上開始搜尋。'; return; }
    if (!rows) { note.textContent = '下載目錄中…'; try { await load(); } catch { note.textContent = '目錄下載失敗，請稍後再試。'; return; } if (norm(input.value.trim()) !== q) return; }
    const terms = q.split(/\s+/), hit: number[] = [];
    hay.forEach((h, i) => { if (terms.every((t) => h.includes(t))) hit.push(i); });
    // own pages first, then names that start with the query, then shorter names
    const score = (i: number) => (rows![i]![6] ? 0 : 1000) + (norm(rows![i]![0]).startsWith(q) || (rows![i]![1] && String(rows![i]![1]).startsWith(q)) ? 0 : 500) + Math.min(rows![i]![0].length, 400);
    hit.sort((a, b) => score(a) - score(b));
    note.textContent = hit.length ? `找到 ${hit.length.toLocaleString('zh-TW')} 個${hit.length > LIMIT ? `，先列出 ${LIMIT} 個，多打幾個字可以縮小範圍` : ''}` : '沒有找到。換英文名、縮寫，或少打幾個字試試。';
    list.replaceChildren(...hit.slice(0, LIMIT).map((i) => {
      const [en, zh, mondo, orpha, icd, syn, page] = rows![i]!; const li = document.createElement('li'), name = document.createElement(page ? 'a' : 'b'), small = document.createElement('small');
      if (page) (name as HTMLAnchorElement).href = base + page;
      name.textContent = zh || en; li.append(name);
      const id = String(mondo).padStart(7, '0'), parts = [zh ? en : '', syn ? `也叫 ${syn.split('|').slice(0, 3).join('、')}` : '', icd ? `ICD-10 ${icd}` : ''].filter(Boolean);
      small.append(parts.join('・'), parts.length ? '・' : '');
      const a = document.createElement('a'); a.href = `https://monarchinitiative.org/MONDO:${id}`; a.rel = 'noopener noreferrer'; a.textContent = `MONDO:${id}`; small.append(a);
      if (orpha) { const o = document.createElement('a'); o.href = `https://www.orpha.net/en/disease/detail/${orpha}`; o.rel = 'noopener noreferrer'; o.textContent = `ORPHA:${orpha}`; small.append('・', o); }
      li.append(small); return li;
    }));
  };
  let t = 0;
  input.addEventListener('focus', () => void load().catch(() => {}), { once: true });
  input.addEventListener('input', () => { clearTimeout(t); t = window.setTimeout(() => void run(), 160); });
  const q0 = new URLSearchParams(location.search).get('q');
  if (q0) { input.value = q0; void run(); }
}
