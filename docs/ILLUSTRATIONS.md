# 圖解與版面規範

## 視覺概念
淺色模式像染色後的組織切片：白底、蘇木紫、伊紅粉。深色模式像同一張切片放在螢光顯微鏡下：近黑的底、發亮的標記。平塗色塊、清楚輪廓，不用漸層光暈、玻璃質感或裝飾線。

## 顏色
- 14 個環節與 5 層各有一個色相 `--hue-<id>`（只用來填色），文字用 `--seg-<id>`、`--layer-<id>`。
- 插畫在 `<svg class="art" style="--k: var(--hue-…)">` 裡用類別：`a` 強、`b` 中、`c` 淡、`d` 深、`p` 紙、`n` 墨、`m` 金屬、`g` 琥珀、`leaf` 植物；線條 `sa` `sp` `sn` `sm` `sg`。
- 琥珀色 `--art-glow` 只代表「錢」或重點，不當裝飾。

## 零件
- `segment-art.ts`：14 張環節插畫（200 × 122，地板線 y = 120），用 `<SegmentArt id="…"/>`。
- `draw.ts`：`person`、`plant`、`r`、`ci`、`pa`、`times` 等繪圖函式。
- 紅十字是受保護的標誌，醫院用「H」。

## 圖解（plate）
`art/<id>.astro` 畫圖，`meta/<id>.json` 放標題、完整文字說明、導覽步驟與來源。用 `data-on="1 2"` 標出哪些步驟保持明亮。樣式寫在 `<style is:inline>`，選擇器帶自己的前綴。圖裡的數字一定要在 `sources` 列來源。
文字優先用 HTML 排版，手機（容器小於 44rem）要能換行重排。直排文字用「一字寬＋換行」，不用 `writing-mode`。

`taiwan-map` 的家數讀 `src/data/tw-companies.json`，輪廓在 `taiwan-outline.json`（內政部縣市界線，經 taiwan-atlas 簡化）。`hospital-devices` 的等級查自食藥署醫療器材許可證資料。
