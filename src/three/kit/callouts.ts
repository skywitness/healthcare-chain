/**
 * Callouts: the names on a guided scene (a chip with a line to the thing, a few per step) and the clickable parts. Hovering lights a
 * part up; a click opens a short card that links to the page about it. Card texts are the `hotspots` of meta.json, so the list under
 * the picture says the same.
 */
import { Box3, Object3D, Vector3 } from 'three';
import type { LabelHandle, SceneContext, ThemeName } from '../core/types';
import type { Pair, Skin } from './clay';

type Away = readonly [x: number, y: number];
export interface Tag {
  step: number;
  text: string;
  /** smaller second line, left out on phones */
  sub?: string;
  /** the part it points at; `at` is then measured inside it */
  on?: Object3D;
  at: Vector3;
  /** where the chip stands, seen from the point: fractions of the stage's shorter side (y down); `tall` = on phones, false = left out there */
  go: Away;
  tall?: Away | false;
  /** hotspot that this name belongs to */
  id?: string;
  color?: Pair;
}
export interface Spot { on: Object3D; at: Vector3; parts: readonly [Object3D, Skin][]; color: Pair; link?: string }

const swatch = (p: Pair | undefined, t: ThemeName) => (p ? { swatch: p[t === 'dark' ? 1 : 0] } : {});

export class Callouts {
  private readonly tags: [Tag, LabelHandle][];
  constructor(private readonly ctx: SceneContext, tags: readonly Tag[], spots: Readonly<Record<string, Spot>>) {
    this.tags = tags.map((t, i) => [t, ctx.labels.add({ text: t.text, ...(t.sub && { sub: t.sub }), ...(t.on && { object: t.on }), position: t.at, leader: t.go, kind: 'strong', priority: 90 - i, visible: false, ...(t.id && { hotspot: t.id }), ...swatch(t.color, ctx.theme) })]);
    for (const h of ctx.json.hotspots ?? []) {
      const s = spots[h.id]; if (!s) continue;
      const anchor = new Object3D(); anchor.position.copy(s.at); s.on.add(anchor);
      // the card stands at the part itself, or at whatever stands in for it in this step
      const where = () => { const o = s.on.visible ? undefined : s.parts.find(([p]) => p.visible)?.[0]; return o ? new Box3().setFromObject(o).getCenter(new Vector3()) : anchor.getWorldPosition(new Vector3()); };
      const card = () => ({ title: h.label, ...(h.detail && { body: h.detail }), ...swatch(s.color, ctx.theme), ...(h.href && { href: h.href, ...(s.link && { linkLabel: s.link }) }) });
      ctx.hotspots.register(h.id, {
        anchor, card,
        onHighlight: (on) => { for (const [, skin] of s.parts) skin.hot = on ? 1 : 0; ctx.invalidate(); },
        onSelect: () => { ctx.card.show(card(), where(), { interactive: true }); return true; },
      });
      for (const [o, skin] of s.parts) ctx.picker.add(o, { id: () => (skin.fade > 0.5 ? h.id : null) });
    }
  }
  /** swap to the names of a step, once things have nearly arrived */
  show(step: number, delay: number): void {
    this.ctx.card.hide(); for (const [, h] of this.tags) h.set({ visible: false });
    this.ctx.tween.run((k) => { if (k === 1) for (const [t, h] of this.tags) if (t.step === step && !(t.tall === false && this.ctx.size.portrait)) h.set({ visible: true, leader: (this.ctx.size.portrait && t.tall) || t.go }); }, { delay, duration: delay ? 1 : 0, fade: true });
  }
  apply(theme: ThemeName): void { for (const [t, h] of this.tags) h.set(swatch(t.color, theme)); }
}
