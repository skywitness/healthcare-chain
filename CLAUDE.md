# 生技醫療產業鏈全景

繁體中文（台灣用語）的生技醫療產業鏈教學網站。Astro 7 靜態輸出，35 張 2D 圖解、6 個 3D 場景。和 [AI 產業鏈全景](https://github.com/skywitness/ai-chain) 是姊妹站，骨架取自該站 `4d93ad8`。

- 進度、範圍與待辦：`PROGRESS.md`。原始規劃檔由使用者保管，不放進公開 repo。
- 上線：push 到 `main` 會由 `.github/workflows/deploy.yml` 自動部署到 <https://skywitness.github.io/healthcare-chain/>。使用者已同意直接在 `main` 上工作、完成後直接上線。
- 每次上線都要在 `src/data/updates.yaml` 加一筆，並更新 `src/lib/seo.ts` 的 `DATA_DATE`。

## 規則

- 內容與回覆都用繁體中文（台灣用語）。
- 改內容前先讀 `docs/CONTENT-GUIDE.md`。藥物內容有法規界線（§2），不能放寬。
- 撰寫與查核要由不同代理完成；只有 `fact-checked` 的內容能上線，`npm run validate` 會擋下其他狀態。
- 新內容先寫在 `research/staging/`，通過檢查再搬進 `src/content/`。新 id 先登記在 `src/data/ids.yaml`。
- 公司頁只放公司公布的營收、毛利率、研發費用，不放股價、評等、目標價。
- 色碼只寫在 `src/styles/tokens.css`。圖解規範見 `docs/ILLUSTRATIONS.md`。
- `src/data/trials/*.json` 與 `src/data/tw-*.json` 由 `npm run harvest` 產生，不手改。台灣資料每月 12 日由 `.github/workflows/refresh-taiwan.yml` 自動更新（`npm run harvest:tw`）。

## 指令

```bash
npm run dev            # 開發伺服器
npm run build          # astro build + Pagefind 索引
npm run verify         # 型別、資料、用字、法規用語
npm run verify:dist    # 站內連結、頁面大小（先 build，並設 BASE_PATH=/healthcare-chain/）
npm run harvest        # 更新試驗快照與台灣月營收
npm run shots          # 截圖（深色／淺色、桌面／手機）
npm run a11y           # axe 無障礙檢查
```
