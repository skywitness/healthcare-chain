# 進度

網站：<https://skywitness.github.io/healthcare-chain/>。第一版與第二版在 2026-12-25 上線，第三版從 2026-12-26 起分批上線。

| 項目 | 第一版 | 目前 |
|---|---|---|
| 環節 | 14 | 14 |
| 公司 | 60 | 288（完整檔案 80、簡短檔案 208；台灣 161） |
| 文章 | 10 | 24 |
| 疾病專題 | 1 | 15 |
| 癌症頁 | 0 | 80 |
| 基因主題 | 0 | 50 |
| 基因頁 | 0 | 119 |
| 疾病頁 | 0 | 339 |
| 藥物 | 15 | 80 |
| 名詞 | 61 | 161 |
| 圖解 | 5 | 35，另有 6 個可以轉動的 3D 場景 |
| 制度比較 | 3 | 4（審查、專利與保護、藥價、給付），五個地區並列 |

每個內容檔都由一個代理撰寫、另一個代理打開來源查核（`editorial.author` 與 `checkedBy`）。沒有經過醫師、藥師或律師審閱。

## 和原規劃的差異
- repo 用使用者已建立的 `healthcare-chain`，網址跟著改。
- 3D 場景改列入第三版。
- 舊的 `healthcare-stocks` 研究在使用者電腦上，沒有使用；公司資料全部從官方來源重新查。

## 自動更新
每月 12 日由 `.github/workflows/refresh-taiwan.yml` 更新台灣月營收、累計財報與許可證數，檢查通過才提交並部署。

## 要定期重查的內容
- 台灣健保 2027-01-01 生效的給付變動：rituximab、免疫檢查點抑制劑（nivolumab、pembrolizumab）、GLP-1 針劑。
- 台灣暫停藥價調查三年：法規條文何時修正。2027 年健保總額與費率：等衛福部與行政院核定。
- 再生醫療製劑條例：第一張有附款許可何時發出（向榮生技 2026-12-17 送件）。
- 美國 GLOBE 藥價模式的訴訟：下一次書狀期限 2027-01-07。美國 BIOSECURE Act 的公司名單。
- 進行中的併購：賽諾菲–Insmed、EQT–QIAGEN、Curium–Lantheus、波士頓科技–Penumbra、默克–龍沙的 CDMO 出售、三星生物製劑–PolyPeptide、恒瑞–諾和諾德。完成後，被併的公司要移出名冊、寫進母公司時間軸。
- 北極星藥業 2026-12-28 法說會；FDA 對安進 nivolumab 生物相似藥、povetacicept（2027-02-28 前）、camrelizumab（2027-04-09）、泰合 BEQIA（2027-04-22）的決定。
- 國健署 2024 年癌症登記報告（往年在 12 月底公布）。
- 試驗快照：`npm run harvest`。更新後要核對疾病專題內文引用的筆數。

## 已知限制
- 80 種藥的五地適應症與台灣健保給付都已逐筆對照官方文字。台灣與美國 160 筆修正 21 筆；歐盟、日本、中國與健保 302 筆，第一輪改 216 處，另一個代理反向查證再改 88 處，多為漏寫病人條件、治療線數或主要用途。仍找不到主管機關原文的有：中國的 apixaban、empagliflozin、icotrokinra、lenacapavir、tofersen 等（來源是公司或媒體，頁面有註明），以及 eladocagene、elexacaftor、onasemnogene、resmetirom、tisagenlecleucel、tozinameran、vutrisiran 在中國的狀態（標示不明或未核准）。
- 日本與中國的核准日期，有些只有年或月，頁面有註明。
- 健保署、美國 SEC 主站、公開資訊觀測站與部分公司網站會拒絕自動讀取，改用法規資料庫、衛福部新聞稿、開放資料或具名媒體。
- 拜耳只有營收，沒有毛利率與研發費用。

## 第三版（2026-12-26 完成）
計畫在 `docs/PLAN-V3.md`，寫法在 `research/BRIEF-V3.md`，圖解規範在 `docs/ILLUSTRATIONS.md`。使用者 2026-12-26 要求：完成的先上線，剩下的分批做，避免額度耗光。

| 項目 | 已上線 | 還沒完成 |
|---|---|---|
| 癌症頁 | 80 | 無 |
| 疾病專題 | 15 | 無 |
| 疾病頁 | 339 | 0（其中 0 個有草稿、還沒查核） |
| 基因主題 | 50 | 無 |
| 基因頁 | 119 | 無 |
| 基因公司 | 28 | 無 |
| 新圖解 | 35 | 無 |
| 3D 場景 | 6（人體、抗體與 PD-1、GLP-1 受體、CRISPR、AAV 病毒殼、細胞剖面） | 無 |

- `medlineplus.gov/ency/`（醫學百科）條款禁止自動工具存取，2026-12-25 起不再使用。只靠它的 126 句已換成其他來源並重新查核；其餘句子另有來源，連結先保留，更新到那些頁面時一併換掉。
- 撤稿檢查：`python3 scripts/research/retractions.py` 向 PubMed 確認全站引用的論文有沒有被撤稿，大量新增內容前要跑一次。
- 查核流程：`scripts/research/source-texts.py` 先把草稿引用的來源存成純文字，查核者用 `scripts/research/check-sheet.py` 並排比對，照 `research/BRIEF-FASTCHECK.md` 做。
- 還沒查核的草稿放在 `research/staging/`（不進版本庫）。名冊在 `research/roster-*.txt`，尚未發布的名稱在 `src/data/names.json`，頁面會先顯示成純文字。
- 頁面引用到還沒畫好的圖會自動略過（`src/components/plates/registry.ts`），畫好放進來就會出現。
- 2027-01-01 起要重查：免疫檢查點抑制劑（條文 9.69）、ponatinib、Pola-R-CHP、tolvaptan 的健保條文版本。
- 其他有日期的重查：英國 NICE 子宮內膜異位症唾液檢測（2027-01-21）、AMT-130（2027-05-01）、mRNA-3927 關鍵試驗結果、ST-920 向美國 FDA 送件、Zolgensma 腫瘤風險調查（美國 FDA 2026-11-06 公告）。
- 頁面速度：圖解的圖片捲到附近才下載，只抓目前主題與步驟。癌症基礎頁剛打開時的下載量從 13.4 MB 降到 0.6 MB。

## 怎麼更新
1. 新 id 先登記在 `src/data/ids.yaml`，內容寫在 `research/staging/content/`。給代理的說明在 `research/BRIEF*.md`。
2. 換一個代理查核，標成 `fact-checked`，再用 `npx tsx scripts/publish-staging.ts <檔案>` 搬進 `src/content/`。
3. `npm run verify`，建置後 `npm run verify:dist` 與 `npm run a11y`。分批發布時可用 `npx tsx scripts/validate-data.ts --partial`。
4. 在 `src/data/updates.yaml` 加一筆，更新 `src/lib/seo.ts` 的 `DATA_DATE`，push 到 `main` 就會部署。
