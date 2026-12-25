# 進度

網站：<https://skywitness.github.io/healthcare-chain/>。第一版與第二版都在 2026-12-25 上線。

| 項目 | 第一版 | 目前 |
|---|---|---|
| 環節 | 14 | 14 |
| 公司 | 60 | 260（完整檔案 80、簡短檔案 180；台灣 161） |
| 文章 | 10 | 24 |
| 疾病專題 | 1 | 5 |
| 藥物 | 15 | 80 |
| 名詞 | 61 | 161 |
| 圖解 | 5 | 12 |
| 制度比較 | 3 | 4（審查、專利與保護、藥價、給付），五個地區並列 |

每個內容檔都由一個代理撰寫、另一個代理打開來源查核（`editorial.author` 與 `checkedBy`）。沒有經過醫師、藥師或律師審閱。

## 和原規劃的差異
- repo 用使用者已建立的 `healthcare-chain`，網址跟著改。
- 沒有 3D 場景。規劃表寫第二版累計 2–3 個，改列入第三版（5 個）。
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

## 第三版
計畫在 `docs/PLAN-V3.md`，等使用者確認規模。

## 怎麼更新
1. 新 id 先登記在 `src/data/ids.yaml`，內容寫在 `research/staging/content/`。給代理的說明在 `research/BRIEF*.md`。
2. 換一個代理查核，標成 `fact-checked`，再用 `npx tsx scripts/publish-staging.ts <檔案>` 搬進 `src/content/`。
3. `npm run verify`，建置後 `npm run verify:dist` 與 `npm run a11y`。分批發布時可用 `npx tsx scripts/validate-data.ts --partial`。
4. 在 `src/data/updates.yaml` 加一筆，更新 `src/lib/seo.ts` 的 `DATA_DATE`，push 到 `main` 就會部署。
