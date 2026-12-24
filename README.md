# 生技醫療產業鏈全景

一顆藥、一台醫材，從想法走到病人身上，中間經過誰、花多久、誰付錢。寫給沒有醫藥背景的台灣讀者。

網站：<https://skywitness.github.io/healthcare-chain/>

內容供認識產業與科學，不是醫療建議，也不是投資建議。

## 開發

需要 Node.js 22.12 以上。

```bash
npm ci
npm run dev
```

`npm run verify` 檢查型別、資料格式、用字與法規用語。`BASE_PATH=/healthcare-chain/ npm run build && npm run verify:dist` 檢查建置結果。撰寫規範見 `docs/CONTENT-GUIDE.md`。
