// Filter, search and URL state for <FilterBar>. Items stay in the page; only `hidden` changes. Groups whose items are all
// hidden ([data-group]) are hidden too.
const norm = (s: string) => s.normalize('NFKC').toLowerCase().trim();

document.querySelectorAll<HTMLElement>('[data-filter]').forEach((root) => {
  const form = root.querySelector('form')!;
  const items = [...root.querySelectorAll<HTMLElement>('[data-item]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')];
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  const unit = root.dataset['unit'] ?? '';
  // [data-text]: the item's own text is searched too, so data-q only needs what is not on the page (aliases)
  const text = items.map((el) => norm(`${el.dataset['q'] ?? ''} ${el.hasAttribute('data-text') ? el.textContent : ''}`));

  new URLSearchParams(location.search).forEach((v, k) => {
    const el = form.elements.namedItem(k) as RadioNodeList | HTMLInputElement | null;
    if (el) el.value = v;
  });

  const apply = () => {
    const fd = [...new FormData(form)].map(([k, v]) => [k, String(v).trim()] as const).filter(([, v]) => v);
    const terms = norm(fd.find(([k]) => k === 'q')?.[1] ?? '').split(/\s+/).filter(Boolean);
    const picks = fd.filter(([k]) => k !== 'q');
    let n = 0;
    items.forEach((el, i) => {
      const ok = terms.every((t) => text[i]!.includes(t)) && picks.every(([k, v]) => (el.dataset[k] ?? '').split(' ').includes(v));
      el.hidden = !ok;
      if (ok) n++;
    });
    for (const g of groups) g.hidden = !g.querySelector('[data-item]:not([hidden])');
    count.textContent = fd.length ? `符合 ${n}／${items.length} ${unit}` : `共 ${items.length} ${unit}`;
    empty.hidden = n > 0;
    const qs = new URLSearchParams(fd.map(([k, v]) => [k, v])).toString();
    history.replaceState(history.state, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`);
  };
  let t = 0;
  form.addEventListener('input', () => {
    clearTimeout(t);
    t = window.setTimeout(apply, 120);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    apply();
  });
  apply();
});
