# 給撰稿與查核代理的共用說明

專案：`/home/user/healthcare-chain`，繁體中文生技醫療產業鏈教學網站，今天是 2026-12-24（UTC）。先讀 `docs/CONTENT-GUIDE.md`、`docs/STYLE-zh-TW.md`、`docs/SEGMENTS.md`、`src/schemas/index.ts`、`src/data/ids.yaml`。

## 規則
- 只寫 `research/staging/` 底下指派給你的檔案。不要改程式、文件、別人的檔案，也不要 commit。
- 讀者沒有醫藥背景。先講結論，再講原因；具體、短句、不誇張。不要寫「不僅…更是…」「扮演關鍵角色」這種空話，不要連續用破折號，不要三個一組的排比。
- 只引用你真的打開讀過的頁面；搜尋結果只能當線索。每個數字都要能在該來源裡找到。查不到就不寫。
- 你的訓練資料可能過時：核准、併購、人事、排名、金額都要查 2026 年的現況。
- 完成後跑 `npx tsx scripts/validate-data.ts --only <檔案…>`、`npx tsx scripts/check-zh.ts <檔案…>`、`npx tsx scripts/check-content-rules.ts <檔案…>`，0 錯誤才算完成。

## 連線
- 用 Bash 的 `curl -sL --compressed -m 40 -A "Mozilla/5.0 (compatible; healthcare-chain-research)" <url>` 讀網頁，用 `python3 -I` 去掉 HTML 標籤後再看需要的段落，不要把整頁印出來。Node 的 fetch 要設 `NODE_USE_ENV_PROXY=1`。
- 使用者已開放所有公開網站，可以直接讀公司投資人頁面、新聞稿平台、主管機關與期刊。網站自己回 403、要求登入或驗證時就放棄，不要用快取、轉址、代理服務或假冒瀏覽器繞過，換別的來源。（www.sec.gov 與 www.lonza.com 會拒絕自動讀取；data.sec.gov 可以。）
- 好用的官方 API：clinicaltrials.gov/api/v2、api.fda.gov（drug/label、drug/drugsfda、device/510k、device/pma）、data.sec.gov/api/xbrl、openapi.twse.com.tw、www.tpex.org.tw/openapi。
- 不要在任何請求裡放使用者的姓名或信箱，也不要編造聯絡資訊（例如假信箱）。User-Agent 只寫 `healthcare-chain-research`；對方要求聯絡信箱才給讀的，就放棄那個來源。
- WebSearch 可用來找線索，一般用 standard。

## 已查好的證據（直接用，仍要註明原始網址）
- `research/evidence/financials/<公司>.yaml`：官方財務數字與可直接貼上的 `financials`、`sources`。
- `research/evidence/approvals.json`：15 種藥的 openFDA 與 EMA 紀錄。
- `research/evidence/tfda-licences.json`：15 種藥在台灣有效的許可證（來源 https://data.fda.gov.tw/data/opendata/export/36/csv，資料集頁 https://data.gov.tw/dataset/9122）。
- `src/data/trials/obesity-diabetes.json`：進行中的 GLP-1 類三期試驗 135 筆，其中 13 筆在台灣有試驗點。
- `src/data/tw-revenue.json`：台灣 160 家生技醫療公司 2026 年 11 月營收（上市 62、上櫃 98）。
