// Share image (1200 × 630) → public/og/default.png.  npx tsx scripts/make-og.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { SEGMENT_ART } from '../src/components/plates/segment-art.ts';
const { chromium } = createRequire(import.meta.url)('playwright');
const HUE = { 'drug-discovery': '#5f6ce8', biotech: '#b152cf', cdmo: '#1fb0b4', pharma: '#dc3f7d', 'medical-devices': '#14a47c', providers: '#dfae1d' };
const css = `*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#fff;color:#241530;font-family:'Noto Sans TC','Noto Sans CJK TC','WenQuanYi Zen Hei',sans-serif;overflow:hidden;display:flex;flex-direction:column}
h1{padding:88px 72px 0;font-size:84px;line-height:1.25}p{padding:22px 72px 0;font-size:31px;color:#574661}
.row{flex:1;display:flex;align-items:flex-end;gap:14px;padding:0 36px}.row svg{flex:none;width:176px;height:107px;overflow:visible;margin-bottom:-2px}h1{-webkit-text-stroke:2.4px #241530}.g{height:76px;background:#2f1a45;color:#fff;font-size:27px;line-height:76px;padding:0 72px;font-weight:700}
svg{--art-paper:#fff;--art-ink:#2f1a45;--art-night:#2a1842;--art-metal:#b3a5c0;--art-glow:#ffc53d;--ka:var(--k);--kb:color-mix(in oklab,var(--k) 58%,#fff);--kc:color-mix(in oklab,var(--k) 26%,#fff);--kd:color-mix(in oklab,var(--k) 62%,#2f1a45)}
.a{fill:var(--ka)}.b{fill:var(--kb)}.c{fill:var(--kc)}.d{fill:var(--kd)}.p{fill:#f3e6ee}.n{fill:#2f1a45}.night{fill:#2a1842}.m{fill:#b3a5c0}.g2,.art .g{fill:#ffc53d}.leaf{fill:#3fa66a}.k1{fill:#f2c7a2}.k2{fill:#d79a6c}.k3{fill:#a86d47}
.sk1,.sk2,.sk3,.sp,.sn,.sm,.sa,.sg,.arm{fill:none;stroke-linecap:round;stroke-linejoin:round}.sk1{stroke:#f2c7a2;stroke-width:3}.sk2{stroke:#d79a6c;stroke-width:3}.sk3{stroke:#a86d47;stroke-width:3}.sp{stroke:#fff;stroke-width:1.2}.sn{stroke:#2f1a45;stroke-width:1.6}.sm{stroke:#b3a5c0;stroke-width:2.4}.sa{stroke:var(--ka);stroke-width:1.4}.sg{stroke:#ffc53d;stroke-width:1.6}.arm{stroke:var(--ka);stroke-width:7}`;
const art = Object.entries(HUE).map(([id, h]) => `<svg class="art" viewBox="0 0 200 121" style="--k:${h}">${SEGMENT_ART[id].replaceAll('class="g"', 'class="g2"')}</svg>`).join('');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<meta charset="utf-8"><style>${css}</style><body><h1>一顆藥、一台醫材，<br>從想法走到病人身上</h1><p>中間經過誰、花多久、誰付錢</p><div class="row">${art}</div><div class="g">生技醫療產業鏈全景</div>`);
mkdirSync('public/og', { recursive: true });
await p.screenshot({ path: 'public/og/default.png' });
await b.close();
