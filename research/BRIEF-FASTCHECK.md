# 省額度的查核法（第三版分批查核用）

你是獨立查核者，沒有寫過這些草稿。先讀 `docs/CONTENT-GUIDE.md` §2、`docs/STYLE-zh-TW.md`，以及 `research/BRIEF-V3.md` 裡和你這種檔案有關的段落與「查核者」一節，照著做。

## 怎麼核對
1. 所有引用來源已先存成純文字。用 `python3 scripts/research/check-sheet.py <草稿>` 一次看完「草稿＋它引用的原文」，一次看 2–3 個檔案。
2. 逐句比對：數字、年份、期別、藥名、核准狀態、基因、譯名、因果。預設每一句都可能是錯的。原文沒有的說法就改寫或刪掉。
3. 要找更多原文時用 `python3 scripts/research/check-sheet.py --grep '<正規式>' <草稿>`，不要印出整份文件。
4. 台灣許可證查 `research/evidence/tfda-licences.csv`（要看註銷狀態與有效日期）。
5. NCBI Gene 與 UniProt 的網頁沒有可讀文字，用它們的資料服務查。標示 `NOT SAVED` 的來源才需要自己上網打開。網站拒絕就換來源，不繞過、不重試。網路搜尋有額度，先試官方網站，真的找不到再搜尋；論文可用 Europe PMC 或 NCBI 的資料服務，每秒最多一次。
6. 原文最後的 Types 寫著 Retracted Publication 的論文已被撤稿，不能當證據：刪掉說法，或寫明已撤稿。
7. 只有摘要可讀時，內文不能寫得比摘要多。

## 改什麼
- **不可使用 `medlineplus.gov/ency/`（醫學百科）**：版權屬 A.D.A.M.，聲明禁止自動工具存取、保存與擷取。不要用程式或代理打開它，也不要引用。改用 MedlinePlus 健康主題頁（`medlineplus.gov/<主題>.html`）、MedlinePlus Genetics、NIH 各研究所、英國 NHS、世界衛生組織、論文摘要。其他網站頁尾若有同樣聲明，一樣不用。
- 錯的直接改在檔案裡，長度差不多，讀起來卡的句子改順，讓沒有背景的人看得懂。
- 研究項目的 `stage`：`new` 只給近兩年由主管機關核准的（頁面會顯示「新核准」）；新指引、真實世界資料、已在用的做法用 `practice`；檢驗、手術、照護等沒有藥物分期的研究用 `clinical`。
- 名稱統一：囊狀纖維化症、海洋性貧血、中節、基因體、攝護腺、疱（面皰除外）、退行分化型大細胞淋巴瘤、骨髓增生不良症候群、慢性淋巴球性白血病。病名以 `src/data/names.json` 為準。
- 一個檔案全部核對完，才把 `editorial` 改成 `fact-checked`，寫上你的代號、日期與一句話說明，並更新 `lastVerified`。做完一個再做下一個。

## 收尾
- 對你的檔案跑 `npx tsx scripts/validate-data.ts --only <你的檔案…>`（`--partial` 只檢查 `src/content/`，不會看草稿）、`check-zh.ts`、`check-content-rules.ts`，不能有錯誤。
- 不提交、不推送、不改程式或別人的檔案、不開其他代理、不留下還在跑的程式。暫存檔放 scratchpad 裡自己的資料夾。不要用 sed 改中文。
- 回報要短：主要更正（每項一行）、無法核對的說法。
