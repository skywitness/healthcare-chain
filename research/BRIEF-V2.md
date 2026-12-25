# 第二版補充說明（先讀 BRIEF.md、docs/CONTENT-GUIDE.md、docs/STYLE-zh-TW.md、docs/SEGMENTS.md、src/schemas/index.ts）

今天是 2026-12-25（台灣）。新檔案的 `asOf`、`lastVerified`、`accessed` 都寫實際讀取日（"2026-12-25"；用證據包裡 12-24 抓的資料就寫 "2026-12-24"）。所有新 id 已登記在 `src/data/ids.yaml`，只能引用裡面的 id。輸出到 `research/staging/content/<集合>/<id>.{yaml,mdx}`，`editorial: { status: researched, author: <你的代號> }`。寫之前先看一兩個 `src/content/` 裡同類的檔案當範本。

## 第一版查核最常抓到的錯，這次不要再犯
- 引用 AI 產生的摘要（富果直送、BriefGlance、AI 法說會整理等）。一律不可當來源。
- 把「宣布」「提案」「建議」「協商結果」寫成「已完成」「已核准」「已定案」。
- 核准日用新聞日；要用主管機關的日期。加速核准、有條件核准要標明。
- 寫了給藥頻率或劑量（「每週打一次」「每日一錠」）。不可以寫，連產品介紹也不行。
- 寫了財測、市場預估、股價、市值、評等、每股盈餘。不可以寫。
- 只寫好結果。寫療效就要有對照組、人數、時間、主要副作用；「不劣於」不能寫成「比較好」。
- 沒有來源的通則（「多數公司…」「幾乎都…」）。找不到依據就刪。
- 公司已被併購、改名、下市卻沒發現。每家公司先查 2026 年下半年近況。
- 藥物作用的對象寫「靶點」，藥名與療法寫「標靶藥」「標靶治療」。藥的中文名以台灣許可證為準；台灣沒有通用中文名就用英文學名。
- 台灣用語：品質、資料、程式、影像、胜肽、第二型糖尿病、生物相似藥、學名藥。

## 工作方式
- 自己的暫存檔放 `/tmp/claude-0/s/583772056076/scratchpad/<你的代號>/`，不要動別人的資料夾，不要改 `/dev`、系統檔或專案程式。
- 一次 shell 呼叫同時抓多個網頁（`curl … & curl … & wait`，加 `-m 40`），只印需要的段落。
- 網站回 403、要求驗證或顯示安全頁面，就換來源，**不要重試或繞過**。

## 證據包（已從官方資料抓好）
- `research/evidence/v2/tw-batch-<n>.json`：台灣公司的登記名稱、地址、成立與上市日期、前三季營收與毛利率、有效藥品／醫材許可證數與最近 12 張。來源網址見 `src/data/tw-companies.json` 的 `sources`。
- `research/evidence/v2/approvals.json`：80 種藥的 openFDA 原始核准與 EMA 紀錄。openFDA drugsfda 沒有細胞／基因治療與疫苗（CBER 產品），要到 fda.gov 查。
- `research/evidence/v2/tfda-licences.json`：新增 65 種藥在台灣的有效許可證（依發證日排序）。0 張代表台灣沒有有效許可證；細胞與基因治療請另外確認。
- `src/data/trials/<疾病>.json`：五個疾病專題的三期試驗快照（程式產生，不要改）。

## 簡短公司檔案（`depth: brief`）
讓讀者 30 秒看懂「這家公司在鏈上做什麼」。欄位：`depth: brief`、`name`（英文全名）、`nameZh`（台灣公司用通稱，例如「葡萄王」；完整名稱放 `aliases`）、`aliases`（代號、英文簡稱、品牌）、`website`、`hq`、`region`、`founded`、`ownership`、`listings`、`primarySegment`、`segments`、`role`（12–70 字）、`summary`（60–320 字，目標 90–180 字）、`products` 1–5 項、`facts` 0–3 個、`timeline` 0–4 筆（只放 2024–2026 年真正重要的事）、`relationships`（有來源才寫）、`sources` 至少 2 筆。**不要寫 `story`、`financials`、`financialsNote`**。
- 台灣公司的營收、毛利率、月營收、許可證數由頁面自動帶入，**不要在檔案裡重寫**。
- `role` 與 `summary` 要具體到換一家公司就不成立：賣什麼、賣給誰、自製還是代理、特色產品或進度。
- 有些台灣上市櫃「生技醫療業」公司其實主要賣保健食品、保養品、美容或寵物用品。照實寫，選最接近的環節：保健食品與保養品製造歸 `generics-biosimilars`（在 role 說明是保健食品／保養品，不是藥）；藥妝、直銷或零售通路歸 `distribution-pharmacy`；農業或動物用藥照實說明。
- 不寫公司宣稱的功效。新藥公司寫清楚最主要候選藥的階段（幾期、哪一國、是否送件），附試驗登錄或公司公告。
- 來源：公司網站、公開資訊觀測站重大訊息、證交所／櫃買開放資料、食藥署資料、openFDA、ClinicalTrials.gov、中央社等有記者署名的媒體。
- 每家公司大約開 3–5 個頁面就夠；重點是正確。

## 回報
寫完跑三個檢查腳本（BRIEF.md），0 錯誤。最後訊息只要：完成的檔案數、檢查結果、沒把握或查不到的地方、發現某公司已被併購或不該收錄的情況。
