# 公司頁撰寫說明（先讀 BRIEF.md）

輸出：`research/staging/content/companies/<id>.yaml`，schema `company`。`asOf`、`lastVerified` 都是 "2026-12-24"。

- **財務**：若有 `research/evidence/financials/<id>.yaml`，把 `financials` 與 `source(s)` 原樣貼入（來源 key 保持不變，沒有用到的 profile 來源可刪）。沒有檔案的公司（roche、lonza、sartorius、bachem、sandoz、siemens-healthineers、samsung-biologics、wuxi-apptec、insilico、nhia）從公司年報或年度財報新聞稿取最近 2–3 個會計年度的營收、毛利率、研發費用；真的打不開就寫 `financialsNote`。單位是原幣百萬元。CVS、UnitedHealth、Elevance、HCA 的毛利率刻意不放。
- **不要寫**股價、市值、評等、目標價、投資看法、財測。
- `primarySegment` 與 `segments`：依 `src/data/ids.yaml` 的分組與 `docs/SEGMENTS.md`。`region`：TW US CN JP KR EU UK IN IL AU OTHER（瑞士、丹麥、德國等用 EU；愛爾蘭註冊但總部在美國營運的依實際總部）。
- `role` 12–70 字，說出它在鏈上做哪一段。`summary` 60–320 字。
- `story` 2–4 段，標題用讀者會問的問題，例如「錢從哪裡來」「為什麼別人離不開它」「最近在忙什麼」「要注意什麼」。每段 60–420 字，`src` 至少一個。要有這家公司特有的內容，換一家公司就不成立的句子不要寫。
- `products` 2–8 項，有對應藥物頁的填 `drug`（id 見 ids.yaml）。
- `facts` 0–6 個：公司公布或官方資料中的具體數字（員工數、工廠數、給付人數、某產品年銷售額…），都要有日期與來源。
- `timeline` 3–10 筆，至少 2 筆在 2025–2026 年，盡量給完整日期（YYYY-MM-DD，會進首頁「近期大事」）。先查 2026 年下半年的新事件：核准、試驗結果、併購、授權、分拆、新廠、法規。授權案把 `upfront` 與 `milestones` 分開寫，公司沒公布就說沒公布。
- `relationships`：只連 ids.yaml 裡有的公司，而且要有來源（同業可以不附）。
- `sources` 至少 3 筆，每筆都要被引用；優先順序是官方資料、公司公告、新聞稿平台，最後才是媒體。
- 台灣公司：證交所／櫃買開放資料、公司網站、公開資訊觀測站、openFDA（藥品 ANDA/NDA 與器材 510(k) 可查公司名稱）、食藥署資料、中央社等。未上市或公立機構寫 `financialsNote`。
- `editorial: { status: researched, author: <你的代號> }`

完成後三個檢查腳本 0 錯誤。最後回報：完成的檔案、檢查結果、沒有把握或找不到來源的地方。簡短即可。
