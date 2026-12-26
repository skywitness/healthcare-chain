# 圖解與版面規範（第三版）

## 目標
每張圖都要做到三件事：看一眼就懂主題、放大看有東西可看、每按一步畫面都真的改變。參考站是 <https://skywitness.github.io/ai-chain/>，我們要比它更精緻。人體與分子一律用真實資料畫成的圖庫，不要自己用橢圓形代替器官或蛋白質。

## 視覺語言
- 淺色模式像染色標本與解剖圖譜：粉白底、柔和立體、細墨線。深色模式像螢光顯微鏡與 X 光：近黑的底、邊緣發亮。
- 一張圖就是一個完整的場景，不是一排卡片加小圖示。物件之間有前後、有大小、有環境。背景可以有很淡的組織紋理或剖面，不要一片空白，也不要裝飾用的漸層光斑。
- 立體感：主體用兩到三階明暗加一條墨線；同一張圖的光都從左上方來。
- 琥珀色 `--art-glow` 只給「正在看的重點」或「錢」。同一種東西在全站用同一個色：癌細胞與疾病粉紅 `pharma`、T 細胞與免疫紫 `biotech`、DNA 靛藍 `research-tools`、RNA 橘 `payers`、病毒載體綠 `medical-devices`、藥物藍 `api-materials`、檢驗青 `cdmo`。
- 色碼只寫在 `src/styles/tokens.css`；圖裡用 `var(--hue-…)`、`var(--art-…)`、`color-mix(in oklab, …)`。

## 圖庫（先看有什麼可用：開發伺服器的 /lab/library/all/）
`src/components/plates/library.ts`：
- `mol(id, x, y, 每奈米幾單位)`：真實分子（RCSB PDB 座標算圖）。清單與寫法在 `scripts/illustrations/molecules.json`；要新增時先用 RCSB API 確認每條鏈是什麼，再跑 `python3 scripts/illustrations/render_molecules.py <id>`。
- `organ(id, x, y, 寬)`：器官特寫。`spot(id, x, y, 寬)`：透明人體上亮著某個器官。清單與視角在 `scripts/illustrations/anatomy/views.json`；要新視角就加一筆再跑 `node scripts/illustrations/anatomy/render.mjs <id>`（先 `ls research/evidence/anatomy/body.glb`，沒有就依 `build.mjs` 開頭說明重建）。
- 細胞與微生物也在圖庫，用 `organ()` 放：`cell-t`、`cell-b`、`cell-cancer`、`cell-macrophage`、`cell-red`、`cell-red-side`、`cell-platelet`、`cell-cutaway`（剖開的細胞）、`neuron`、`virus`、`bacterium`、`chromosome`、`helix`（長段 DNA）。
- 需要圖庫沒有的立體東西（血管斷面、組織切面、突觸、腎絲球…）就自己雕：在 `scripts/illustrations/shapes/<名稱>.mjs` 用 `sculpt.mjs`（距離場、管子、組合、`write()`）做模型，在 `scripts/illustrations/anatomy/views/<名稱>.json` 寫視角，再跑 `render.mjs <id>`。零件寫成 `"<名稱>/<零件>"`，可以切開（`cut`）、變透明（`look: glass|ghost`）。範例：`shapes/cells.mjs`、`views/cells.json`。成品單張 ≤ 180 KB。一個場景裡的主角都應該是這種立體圖，SVG 只畫流動、訊號、箭頭、背景與示意線。
- 用了圖庫就在 meta 的 `sources` 列出來源：分子列 PDB 編號網址；人體列「BodyParts3D，© 日本生命科學資料庫中心（CC BY 4.0）」與「Human Reference Atlas，HuBMAP（CC BY 4.0）」。

## 寫一張圖
`src/components/plates/art/<id>.astro` 用 `<Stage>`（說明在 `Stage.astro` 開頭），`meta/<id>.json` 放標題、完整文字說明、步驟與來源。範例：`art/drug-sizes.astro`。
- `<Stage w={1200} h={675} cams={[…]} camsNarrow={[…]} labels={[…]}>`：一張連續的大圖，每一步鏡頭推到不同地方。手機另外設定鏡頭（畫面 1:1），重點要占滿畫面。
- 標籤用 `labels`（HTML 文字，縮放時大小不變），引線指到東西。每一步亮著的標籤 2–5 個，短句。不要把字畫進 SVG。
- 狀態變化：`data-show="2 3"` 出現或消失，`data-on="2"` 亮或淡，或用 `bm-plate[data-step='2'] .x { … }` 移動、變形。會動的東西用 CSS 動畫並放在 `@media (prefers-reduced-motion: no-preference)` 裡；暫停鈕會自動處理 `.flow`、`.scan` 等 class，自訂動畫也要在 `bm-plate[data-paused]` 時停住（看 `plates.css`）。
- 第 0 步是總覽，之後 3–6 步由淺到深。說明文字講「發生什麼事、為什麼重要」，不要只描述畫面。
- 示意的地方要在說明裡講清楚（大小、數量、位置哪些是示意）。圖裡的數字都要有來源。
- 圖片捲到附近才下載，而且先只抓目前主題、目前步驟看得到的；讀者碰過圖或換步驟後才抓其他步驟（`Stage.astro` 把 `href` 換成 `data-src`，`plate-element.ts` 負責載入）。所以 `<image>` 的第一個屬性一定要是 `href`。
- 樣式寫 `<style is:inline>`，class 用自己的前綴。隨機形狀用 `seeded()`，每次建置要一樣。SVG 字串保持在 60 KB 以內；大量重複圖形用 `<symbol>`／`<use>`。
- 分子、細胞、比例、解剖位置要正確。拿不準就查來源，不要編。
- 紅十字是受保護的標誌，醫院用「H」。不畫血腥畫面，不畫裸露的真人。

## 自己先看過
開發伺服器在 4400 埠（`curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:4400/lab/library/all/`，沒開才用 `npx astro dev --port 4400 --host 127.0.0.1` 開）。
`node scripts/illustrations/shot.mjs plate <id> <輸出資料夾>` 會拍淺色、深色、桌面、手機每一步，並列出被切掉或重疊的標籤。用 Read 看圖，改到四種畫面都好看、警告為零。同時只開一個截圖程式。
自評五題，每題要 4 分以上（滿分 5）才交件：一眼看懂、細節耐看、構圖飽滿、步驟有意義、手機好讀。

## 3D 場景
`src/three/scenes/<id>/`（`index.ts`＋`meta.json`），引擎在 `src/three/core/`（搬自姊妹站）。先顯示靜態海報，讀者捲到附近才載入。範例：分子場景看 `antibody-pd1`、`glp1-receptor`、`crispr-cut`、`aav-capsid`，整顆細胞看 `cell-cutaway`，人體看 `body-atlas`。

分子場景的做法：
1. 模型：`scripts/illustrations/scenes/<id>.mjs` 從 PDB 座標（或 `sculpt.mjs` 雕的形狀）做出零件，用同一個座標系擺好，再用 `scene-kit.mjs` 減面（`lighten`）、烘進陰影與重點標記（`paint`）、壓縮（`pack`）成 `public/models/<id>.glb`，全部合計 700 KB 以內。鏈的編號、缺掉的殘基先查清楚；同一個分子在不同結構裡長得不一樣時，用對應那一步的結構。會變形的分子用兩個真實結構疊好，`twin`（螺旋與鏈）或 `bend`（表面）把第二個樣子一起存進模型，場景裡用 `skin.morph` 移動，範例：`glp1-receptor`。
2. 外觀：`src/three/kit/clay.ts` 是共用的陶土材質、打光、背景、柔和陰影與遠處淡出，顏色寫成 `[淺色, 深色]`，和 2D 圖解同一種分子同一個色。`membrane.ts` 畫細胞膜（`gates` 是蛋白質站的洞，可以開關），`cast.ts` 載入模型並負責移動、淡入淡出，`callouts.ts` 放名稱標籤（帶引線）與可點的卡片，`strands.ts` 在瀏覽器裡畫 DNA 與 RNA（每個字只要兩個點），可以掀開、折彎、剪斷，範例：`crispr-cut`。`capsid.ts` 畫 60 個相同零件拼成的病毒殼（零件只存一份，看不見的不畫，可以打開、抽掉一塊），`membrane.ts` 的 `Heads` 把脂質排在任何曲面上（小泡、核膜），範例：`aav-capsid`。大量的小東西（脂質、核糖體、染色質、微管）也用 `Heads`，一顆兩個三角形，可以給兩種顏色；曲面的膜切開時用 `Tails` 補上脂質的尾巴，範例：`cell-cutaway`。場景比分子大很多時，用 `clay.room` 放寬背景讓路的距離。
3. 步驟：每一步都寫成完整的狀態（鏡頭、位置、亮著什麼、標籤），從哪一步跳過來畫面都一樣。鏡頭分寬螢幕 `wide` 與手機 `tall`。文字、熱點、來源、示意之處寫在 `meta.json`。
4. 效能：`loop: 'demand'`，動畫播完就停。中等畫質三角形 20 萬、繪製 100 次以內；低畫質（`ctx.quality === 'low'`）三角形 8 萬以內，用簡化零件、少放背景。場景 JS 不超過 `budgetKB`。
5. 檢查：`shot.mjs scene <id>` 拍四種畫面（名稱標籤被切掉或重疊會列出來），再看低畫質（網址加 `?quality=low`）、轉到背面和正上方、來回跳步驟、切換主題。
6. 海報：`posters.mjs <id>`；頁面從別的步驟開始時再拍那一步，`posters.mjs <id>:4`。
7. 放進頁面：疾病、癌症、基因、基因主題的 `scenes:` 欄位；藥物頁在 `src/lib/drug-plates.ts` 的 `DRUG_SCENES`；文章內文用 `<Scene id="…" step={8} />`。

## 舊元件
`segment-art.ts`（14 張環節插畫，200 × 122）與 `draw.ts` 的人物、植物、建築仍可用在產業類圖解。`taiwan-map` 的家數讀 `src/data/tw-companies.json`；底圖由 `scripts/illustrations/shapes/taiwan.mjs` 產生，再用 `taiwan-shots.mjs --kb 128` 轉檔（先設 `TW_DATA`）。`hospital-devices` 的等級查自食藥署醫療器材許可證資料。
