// Station pictures of 「新藥的一生」 (64 × 64, class letters as in plates.css).
import { ci, pa, r, times } from '../plates/draw';
import type { DrugLife } from '../../schemas/drug-life';

const head = (x: number, y: number, s = 1, c = 'a', k = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="0" r="6" class="k${k}"/><path d="M-10 20c0 -9 4 -12 10 -12s10 3 10 12z" class="${c}"/></g>`;
export const LIFE_ICONS: Record<DrugLife['stations'][number]['icon'], string> = {
  target: ci(32, 32, 24, 'c') + ci(32, 32, 16, 'b') + ci(32, 32, 8, 'a') + pa('M32 32l20 -20M46 8l6 4l4 6l-7 1l-4 -4z', 'sn'),
  mouse: `<ellipse cx="34" cy="40" rx="18" ry="12" class="b"/><circle cx="16" cy="36" r="9" class="b"/><circle cx="19" cy="25" r="6" class="a"/><circle cx="12" cy="35" r="1.8" class="n"/>` + pa('M52 42c9 0 8 -12 2 -14M10 40l-7 -1M10 42l-6 3', 'sn') + r(22, 50, 7, 4, 'd', 2) + r(40, 50, 7, 4, 'd', 2),
  people: head(20, 26, 1.1, 'a', 1) + head(44, 26, 1.1, 'b', 3) + r(12, 52, 40, 4, 'd', 2),
  dose: times(3, (i) => r(8 + i * 17, 38 - i * 9, 13, 18 + i * 9, ['c', 'b', 'a'][i]!, 3) + r(10 + i * 17, 33 - i * 9, 9, 6, 'm', 1)),
  crowd: times(4, (i) => head(12 + i * 13.5, 18, 0.72, i % 2 ? 'b' : 'a', (i % 3) + 1)) + times(4, (i) => head(12 + i * 13.5, 42, 0.72, i % 2 ? 'a' : 'm', ((i + 1) % 3) + 1)),
  stamp: r(10, 8, 34, 46, 'p', 3) + times(4, (i) => r(16, 16 + i * 7, 22 - (i % 2) * 6, 3, 'c', 1)) + `<g transform="rotate(-14 42 44)">${ci(42, 44, 13, 'a')}${pa('M35.500 44l5 5l8.500 -9', 'sp')}</g>`,
  pharmacy: r(8, 24, 48, 32, 'c', 2) + pa('M6 24l4 -12h44l4 12z', 'a') + times(3, (i) => r(12 + i * 15, 12, 7, 12, 'p')) + r(26, 36, 13, 20, 'd', 1) + r(12, 34, 10, 10, 'p', 1) + r(43, 34, 10, 10, 'p', 1),
  copies: times(3, (i) => `<g transform="translate(${18 + i * 14} 32) rotate(20)">${pa('M-6 0v-10a6 6 0 0 1 12 0v10z', ['a', 'b', 'c'][i]!)}${pa('M-6 0v10a6 6 0 0 0 12 0v-10z', i ? 'm' : 'p')}</g>`),
};
