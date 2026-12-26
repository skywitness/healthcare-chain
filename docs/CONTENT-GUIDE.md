# 內容撰寫與查核指南

撰稿與查核代理都要先讀這份，再讀 `docs/STYLE-zh-TW.md`（用字）、`docs/SEGMENTS.md`（環節邊界）和 `src/schemas/index.ts`（格式，strictObject，不可多欄位）。

讀者是對生技醫療好奇、**沒有醫藥背景**的台灣讀者。先講結論，再講原因；第一次出現的專有名詞用 `<Term>` 或一句話解釋。句子短、直接、具體，不誇張。

## 1. 流程

1. 先寫在 `research/staging/content/<集合>/<id>.{yaml,mdx}`，`editorial: { status: researched, author: <你的代號> }`。
2. 跑 `npx tsx scripts/validate-data.ts --only <檔案…>`、`npx tsx scripts/check-zh.ts <檔案…>`、`npx tsx scripts/check-content-rules.ts <檔案…>`，錯誤為 0 才交出。
3. **另一個**代理查核：打開每個來源，逐項比對數字、日期、名稱、單位、說法。對不上就改正；找不到依據就刪。完成後改成 `status: fact-checked`，填 `checkedBy`（不同於 author）與 `checkedOn`。
4. 主對話把檔案搬進 `src/content/`。

只能引用 `src/data/ids.yaml` 登記過的 id。

## 2. 法規界線（台灣《藥事法》§24、§65、§67、§68、§70）

- 藥物內容寫成產業與科學說明：作用方式、試驗設計、結果、副作用、核准狀態，每一項都附來源。
- 寫療效時**同時**寫：對照組是什麼、多少人、多久、主要副作用、台灣是否已核准。
- 不用：神藥、特效、根治、保證、最有效、推薦使用。
- 未核准的用途標明「台灣未核准」或「試驗中」。
- 不寫劑量、用法、換藥、停藥、購買方式，不放購買或掛號連結。
- 不寫病人故事。不寫目標價、評等、股價、買賣建議。

## 3. 數字與來源

- 每個數字都要有來源（`src` 或 `<Cite k="…"/>`）、日期（`asOf`）與讀取日（`accessed`，寫實際讀取那天）。查不到就省略，不猜。
- 優先順序：主管機關、試驗登錄、法規 → 公司財報、公告、新聞稿 → 期刊論文 → 媒體。
- `basis` 要標清楚：`company` 公司公布、`official` 官方資料、`study` 論文、`estimate` 第三方估計、`media` 媒體報導。
- **只引用真的打開看過的頁面。** 搜尋結果的摘要只能當線索，不能當來源。打不開的網址不要列為來源。
- 試驗登錄的完成日是估計，寫「預計」。
- 授權案把「頭期款」與「里程碑金上限」分開寫，不可只寫總額。
- 財務單位是原幣百萬元，取自公司財報或年報。
- 每個 `sources[]` 都要有 `key`，而且至少被引用一次。

```yaml
sources:
  - key: fy2025-results
    title: "Full year 2025 results"
    publisher: Lonza
    url: "https://…"
    type: press-release   # filing annual-report ir-presentation press-release monthly-revenue company-site paper registry regulator government law dataset association news analyst other
    lang: en
    published: "2026-01-28"
    accessed: "2026-12-24"
```

## 4. 各類內容

**公司** `companies/<id>.yaml`：`role` 一句話（12–70 字）；`summary` 60–320 字；`story` 2–4 段，標題用讀者會問的問題（例：怎麼賺錢、為什麼重要、要注意什麼）；`products` 2–8 項；`financials` 放最近 2–3 個完整會計年度（營收、毛利率、研發費用，沒揭露就省略）；`timeline` 3–10 筆，包含 2025–2026 年的重要事件，日期完整者會進「近期大事」。沒有財務資料時寫 `financialsNote` 說明原因。不寫股價、市值。

**簡短公司檔案** `depth: brief`：只有角色、簡介、1–5 項產品與最多 4 筆近期大事，沒有 `story` 和財務。台灣上市櫃公司的營收、毛利率與許可證數由頁面讀 `src/data/tw-*.json` 帶入，不要寫進檔案。

**環節** `segments/<id>.mdx`：內文三個 `<LevelSection level={1|2|3} title="…">` 加上 `## 台灣的角色`，共 900–2,800 字。第一段用生活化的說法講這個環節在做什麼。

**文章** `learn/<id>.mdx`：必須有 `## 一句話解釋` 與 `## 和產業鏈的關係`；入門 1,100–2,600 字，進階到 3,600 字。至少一個 `<Callout type="analogy" title="…">` 比喻，適合時放 `<Plate id="…"/>`。

**藥物** `drugs/<id>.yaml`：`approvals` 依 US、EU、JP、CN、TW 順序五筆都要有。已核准要有日期與來源；查不到寫 `unknown`，不要猜。`trials` 選 1–4 個關鍵試驗。`patent` 查不到可省略。

**疾病** `diseases/<id>.mdx`：怎麼發生 → 藥怎麼作用 → 誰付錢 → 對產業鏈的影響。藥物、試驗與公司清單由頁面自動帶入。

**病症** `conditions/<id>.yaml`（癌症 `kind: cancer`、疾病 `kind: disease`）：是什麼、為什麼、怎麼發現、現在怎麼治、研究走到哪、相關基因。格式在 `src/schemas/v3.ts`，寫法在 `research/BRIEF-V3.md`。名冊：`research/roster-cancers.txt`、`research/roster-diseases.txt`。發生率趨勢圖讀 `src/data/cancer-registry.json`，試驗數讀 `src/data/condition-trials/`，都由程式產生。

**基因** `genes/<符號小寫>.yaml` 與**基因主題** `gene-topics/<id>.mdx`：寫法在 `research/BRIEF-V3.md`。名冊：`research/roster-genes.txt`、`research/roster-gene-topics.txt`。

**制度** `policy/<id>.yaml`：五個地區並列；提案、定案、生效、訴訟中要用 `status` 分清楚。

## 5. MDX 元件（不用 import）

`<Term id>`（id 要列在 frontmatter `glossary`）、`<Cite k>`、`<CompanyChip id>`、`<DrugChip id>`、`<DiseaseLink id>`、`<SegmentChip id>`、`<LearnLink id>`、`<ConditionLink id>`、`<GeneLink id>`、`<TopicLink id>`、`<Callout type="info|tip|warn|analogy|data" title>`、`<DeepDive title>`、`<LevelSection level title>`、`<FlowSteps steps={[…]}>`、`<Compare left={{title,items}} right={{title,items}}>`、`<StatGrid items={[{label,value,note}]}>`、`<Plate id="chain-panorama|trial-funnel|drug-sizes|money-flow">`、`<Scene id="cell-cutaway" step={8}>`（3D 場景，`step` 與 `caption` 可省略）。

站內連結一律用元件，不寫 `](/…)`。內文從 `##` 開始。不用 emoji。
