// <bm-plate>: progressive enhancement for the 2D plates (Plate.astro). Dispatches scene:step / scene:variant / scene:hotspot and accepts scene:command {type: 'step' | 'variant' | 'focus' | 'select' | 'reset' | 'play' | 'pause'}.
class BmPlate extends HTMLElement {
  private ready = false;

  connectedCallback() {
    if (this.ready) return;
    this.ready = true;
    this.addEventListener('click', (e) => {
      const t = (e.target as Element).closest<HTMLElement>('.plate__step, [data-cmd="motion"], [data-hotspot]');
      if (!t || !this.contains(t)) return;
      if (t.classList.contains('plate__step')) this.setStep(Number(t.dataset['index']));
      else if (t.dataset['cmd'] === 'motion') this.setPaused(!this.hasAttribute('data-paused'));
      else this.emit('scene:hotspot', { id: t.dataset['hotspot'], action: 'select', source: 'plate' });
    });
    const stage = this.querySelector('.stage');
    if (stage) new ResizeObserver(() => this.fitLabels()).observe(stage);
    const hover = (e: Event, action: 'hover' | 'leave') => {
      const t = (e.target as Element).closest?.<HTMLElement>('[data-hotspot]');
      if (t && this.contains(t)) this.emit('scene:hotspot', { id: t.dataset['hotspot'], action, source: 'plate' });
    };
    this.addEventListener('pointerover', (e) => hover(e, 'hover'));
    this.addEventListener('focusin', (e) => hover(e, 'hover'));
    this.addEventListener('pointerout', (e) => hover(e, 'leave'));
    this.addEventListener('scene:command', (e) => {
      const c = (e as CustomEvent<{ type: string; id?: string; index?: number; variant?: string }>).detail;
      if (c.type === 'step') this.setStep(c.index ?? 0);
      else if (c.type === 'reset') this.setStep(0);
      else if (c.type === 'variant' && c.variant) this.setVariant(c.variant);
      else if (c.type === 'play' || c.type === 'pause') this.setPaused(c.type === 'pause');
      else if ((c.type === 'focus' || c.type === 'select') && c.id) this.focusHotspot(c.id);
    });
  }

  /** Moves labels that the camera would cut off back inside the frame. Works from the target camera of the step, not from the moving picture. */
  private fitLabels() {
    for (const stage of this.querySelectorAll<HTMLElement>('.stage')) this.fitStage(stage);
  }

  private fitStage(stage: HTMLElement) {
    const labels = [...stage.querySelectorAll<HTMLElement>('.stage__lab')];
    const cam = stage.querySelector<HTMLElement>('.stage__cam');
    if (!labels.length || !cam || !stage.clientWidth) return;
    const v = getComputedStyle(stage);
    const n = (name: string) => Number(v.getPropertyValue(name));
    const k = stage.clientWidth / n('--vw');
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const c = getComputedStyle(cam);
    const cw = parseFloat(c.width);
    const ch = parseFloat(c.height);
    const gap = 5;
    const into = (start: number, size: number, frame: number) =>
      start < gap ? gap - start : start + size > frame - gap ? frame - gap - start - size : 0;
    const moves = labels.map((l) => {
      const s = getComputedStyle(l);
      const [tx = '0', ty = '0'] = s.translate.split(' ');
      const own = (t: string, size: number) => (t.endsWith('%') ? (parseFloat(t) / 100) * size : parseFloat(t) || 0);
      const w = l.offsetWidth;
      const h = l.offsetHeight;
      const x = ((parseFloat(s.left) / cw) * n('--W') - n('--vx')) * k + own(tx, w);
      const y = ((parseFloat(s.top) / ch) * n('--H') - n('--vy')) * k + own(ty, h);
      const seen = w > 0 && x < W && x + w > 0 && y < H && y + h > 0;
      return [l, seen ? into(x, w, W) : 0, seen ? into(y, h, H) : 0] as const;
    });
    for (const [l, dx, dy] of moves) l.style.transform = dx || dy ? `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` : '';
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
  }

  private setPaused(paused: boolean) {
    this.toggleAttribute('data-paused', paused);
    const b = this.querySelector('[data-cmd="motion"]');
    if (b) {
      b.setAttribute('aria-pressed', String(paused));
      b.textContent = paused ? '播放動畫' : '暫停動畫';
    }
  }

  private setVariant(v: string) {
    if (this.dataset['variant'] === v) return;
    this.dataset['variant'] = v;
    this.emit('scene:variant', { variant: v });
  }

  private setStep(index: number) {
    const buttons = [...this.querySelectorAll<HTMLButtonElement>('.plate__step')];
    const b = buttons[index];
    if (!b) return;
    this.dataset['step'] = String(index);
    this.fitLabels();
    for (const x of buttons) x === b ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current');
    const cap = this.querySelector('.plate__caption');
    if (cap) cap.textContent = b.dataset['caption'] ?? '';
    if (b.dataset['stepVariant']) this.setVariant(b.dataset['stepVariant']);
    this.emit('scene:step', { index, title: b.textContent?.trim() });
  }

  private focusHotspot(id: string) {
    this.querySelectorAll('.is-focus').forEach((x) => x.classList.remove('is-focus'));
    this.querySelectorAll(`[data-hotspot="${CSS.escape(id)}"]`).forEach((x) => x.classList.add('is-focus'));
  }

}

if (!customElements.get('bm-plate')) customElements.define('bm-plate', BmPlate);
