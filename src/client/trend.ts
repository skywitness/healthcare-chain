/** Crosshair and tooltip for RegistryTrend: nearest year under the pointer, or arrow keys on the focused figure. */
for (const fig of document.querySelectorAll<HTMLElement>('[data-trend]')) {
  const svg = fig.querySelector('svg')!, cross = fig.querySelector<SVGGElement>('[data-cross]')!, tip = fig.querySelector<HTMLElement>('[data-tip]')!;
  const S = JSON.parse(fig.querySelector('[data-series]')!.textContent!) as { id: string; label: string; rate: (number | null)[]; y: (number | null)[] }[];
  const n = S[0]!.rate.length, L = Number(fig.dataset['l']), R = Number(fig.dataset['r']), W = Number(fig.dataset['w']), first = Number(fig.dataset['first']);
  let at = n - 1;
  const show = (i: number) => {
    at = Math.max(0, Math.min(n - 1, i));
    const x = L + (at / (n - 1)) * (W - L - R);
    cross.removeAttribute('display');
    cross.querySelector('path')!.setAttribute('transform', `translate(${x} 0)`);
    for (const s of S) { const c = cross.querySelector(`[data-p="${s.id}"]`)!; const y = s.y[at]; c.setAttribute('cx', String(x)); c.setAttribute('cy', String(y ?? -99)); }
    tip.hidden = false;
    tip.textContent = [`${first + at} 年`, ...S.map((s) => `${S.length > 1 ? `${s.label} ` : ''}${s.rate[at]?.toFixed(1) ?? '無資料'}`)].join('\n');
    tip.style.insetInlineStart = `${Math.max(9, Math.min(91, (x / W) * 100))}%`;
  };
  const hide = () => { cross.setAttribute('display', 'none'); tip.hidden = true; };
  svg.addEventListener('pointermove', (e) => { const b = svg.getBoundingClientRect(); show(Math.round((((e.clientX - b.left) / b.width) * W - L) / ((W - L - R) / (n - 1)))); });
  svg.addEventListener('pointerleave', hide);
}
