# 第三版撰稿與查核說明（病症、基因、基因主題）

先讀 `research/BRIEF.md`（連線規則、不繞過拒絕、不編造聯絡資訊）、`docs/CONTENT-GUIDE.md`（尤其第 2 節）、`docs/STYLE-zh-TW.md`、`src/schemas/v3.ts`、`src/data/ids.yaml`。今天是 2026-12-25（UTC）。這份說明和 BRIEF.md 不同時，以這份為準。

## 寫給誰
沒有醫學背景的台灣讀者，想知道「這是什麼病、怎麼發生、現在怎麼治、研究走到哪裡」。先給結論，再講原因。第一次出現的專有名詞用幾個字解釋。短句，具體，不誇張，不嚇人，也不報喜不報憂。

## 絕對規則
- 只寫 `research/staging/content/<conditions|genes|gene-topics>/` 裡指派給你的檔案。不改程式、文件、別人的檔案，不 commit。不用 `sed` 改中文（這台機器會把中文當位元組），用 Python 或 Edit。
- 每一段都要有 `src`，而且你真的打開讀過那一頁、那句話真的在裡面。查不到就不寫，少一段比寫錯好。你記得的內容只能當線索。
- 不寫劑量、給藥頻率、療程長度、買藥、偏方、「你應該」。不對個人下診斷或治療建議。寫療效數字要有對照組、人數（或試驗名稱）、時間和主要副作用；做不到就只寫「核准用於什麼」。
- 台灣還沒核准或健保沒給付的治療要寫明。別國核准不代表台灣能用。台灣的核准看食藥署許可證檔 `/tmp/claude-0/s/583772056076/scratchpad/tw/d1/36_2.csv`（用成分英文名查，欄位有「註銷狀態」）；寫的時候來源網址用 https://data.gov.tw/dataset/9122 。
- 存活率要寫清楚是哪一國、哪幾年、哪一期別、相對或絕對存活率。沒有台灣數字時可用美國 SEER，並寫明是美國。
- 症狀段落只列官方衛教寫的常見表現，不要寫成自我診斷清單。
- 新療法的階段要查 2026 年的現況：核准、撤回、三期成功或失敗都可能變了。加速核准要寫明。

## 好用的來源
- 癌症：NCI 的 PDQ 頁（www.cancer.gov/types/…，醫療人員版 `/hp/` 較完整）、SEER Stat Facts（seer.cancer.gov/statfacts/html/…）、FDA 腫瘤核准清單（https://www.fda.gov/drugs/resources-information-approved-drugs/oncology-cancer-hematologic-malignancies-approval-notifications）、EMA 的 EPAR、IARC、國健署 www.hpa.gov.tw（篩檢、癌症登記報告）、衛福部新聞稿、https://nhi.hematology.tw（只能引用它逐字轉載的健保條文）。
- 國健署癌症登記的數字已整理在 `src/data/cancer-registry.json`（1979–2023，發生數 n、年齡標準化發生率 rate、診斷年齡中位數 median）。引用時來源寫「衛生福利部國民健康署癌症登記資料」https://data.gov.tw/dataset/6399 。頁面會自動畫趨勢圖，所以 `registry` 要填對應的類別名稱（鍵名）；類別比這個癌症大（例如「白血病」包含好幾種）時仍可填，並在 numbers 的 note 寫明「包含…」。
- 疾病：疾管署 www.cdc.gov.tw、國健署、WHO fact sheets、NIH 各所（NHLBI、NIDDK、NINDS、NIAMS、NIMH、NEI、NIDCD、NIAID）、MedlinePlus、CDC、NICE、GeneReviews（NCBI Bookshelf）、Orphanet、期刊。
- 基因：MedlinePlus Genetics、NCBI Gene、HGNC（https://rest.genenames.org/fetch/symbol/<SYMBOL>，加 `Accept: application/json`）、UniProt（rest.uniprot.org）、ClinVar、ClinGen、GeneReviews、OMIM 不可引用、NHGRI、諾貝爾獎官網、期刊。
- 試驗：clinicaltrials.gov/api/v2 ；FDA openFDA 。
- 已在本站的藥（`src/content/drugs/`）已查證過，可以沿用裡面的核准資訊與來源，寫 `drugs: [id]` 會自動連結。沒有登記的藥只寫名字，不要填 id。

- **不可使用 `medlineplus.gov/ency/`（醫學百科）**：版權屬 A.D.A.M.，聲明禁止自動工具存取、保存與擷取。不要用程式或代理打開它，也不要引用。改用 MedlinePlus 健康主題頁（`medlineplus.gov/<主題>.html`）、MedlinePlus Genetics、NIH 各研究所、英國 NHS、世界衛生組織、論文摘要。其他網站頁尾若有同樣聲明，一樣不用。

## 病症頁（conditions，YAML）
- 格式：`src/schemas/v3.ts` 的 `condition`。`nameZh` 用名冊的名稱。`depth: full` 寫完整（mechanism、types、causes 3–5、signs 1–3、detection 2–4、numbers 3–5、care 3–5、treatments 4–8、taiwan 1–3、research 3–6、genes 3–8）；`short` 寫精簡（每項 1–3 則，research 1–3 則，總字數約 700–1,000 字）。
- `care` 依情況寫（早期、局部晚期、轉移、復發，或輕度、重度），講清楚目前的標準做法。`treatments` 依治療種類寫：是什麼、怎麼作用、用在誰身上、代表藥物。
- `research` 要具體：在研究什麼、為什麼、走到哪個階段（`stage`：lab 實驗室與動物、phase1、phase2、phase3、review 送審中、new 近兩年剛由主管機關核准、clinical 在病人身上的研究但沒有藥物分期（檢驗、手術、照護）、practice 已在使用或指引更新）、已知的結果或限制。至少一則引用 2025–2026 年的來源。失敗的方向也值得寫。
- `spot`、`picture` 從 schema 的清單選最接近的器官；沒有合適的就省略。例：陰莖癌用 spot m-torso-prostate、不放 picture。
- `plates` 最多放兩張，選最切題的；`inheritance`、`gene-delivery`、`rna-medicines`、`mutation-types` 都很大，任選其中兩張為上限，頁面才不會超過 60 KB。
- `trials.cond` 填 ClinicalTrials.gov 的英文病名查詢字串，先用 API 試過，確定結果相符。
- `related` 只填名冊裡有的病症 id。`glossary` 只填已登記的名詞 id。
- `editorial: {status: researched, author: <你的代號>}`。

### 疾病（kind: disease）另外注意
- 名冊：`research/roster-diseases.txt`（`id|中文名|分組|篇幅`，f = full，s = short）。`registry` 不填（那是癌症用的）。
- full：mechanism、types 2–6、causes 3–5、signs 1–3、detection 2–4、numbers 2–4（優先台灣數字：國健署、疾管署、衛福部死因統計、健保統計、國家衛生研究院）、care 2–5、treatments 4–7、taiwan 1–3、research 2–5、genes 0–6。
- short：每項 1–2 則，treatments 2–4 則，research 1–2 則，總字數 500–800 字。寧可短而準。
- 傳染病要寫台灣現況：法定傳染病分類、公費疫苗對象與近年病例數（疾管署），寫明年份。旅遊與疫情建議會變，只寫事實不寫指示。
- 精神疾病：不貼標籤，不寫自傷方法或細節。憂鬱、雙相、思覺失調、產後憂鬱、創傷後壓力、飲食障礙、酒精與鴉片類使用障礙的頁面，在 `taiwan` 放一則求助資源（衛福部 1925 依舊愛我安心專線），來源引用衛福部網頁。
- 中毒、燒燙傷、熱傷害、過敏性休克、毒蛇咬傷：處置只寫官方機關公布的內容，並寫明立即就醫或撥 119。不寫會讓人自行用藥的內容。
- 已有專題的疾病（肥胖與糖尿病、自體免疫、腦與神經、罕見疾病）可在內文提到，不必重複專題的長篇分析。

## 基因頁（genes，YAML）
- 檔名是基因符號的小寫（`research/roster-genes.txt`，`符號|分組`）。格式：`src/schemas/v3.ts` 的 `gene`。
- `symbol`、`hgnc`、`location` 以 HGNC 為準；`aminoAcids` 以 UniProt 標準異構體為準；`product` 用中文寫出蛋白質或 RNA 的名字。`location` 只留染色體帶，例如 `17q21.31`。
- `oneLiner`：這個基因做什麼，40 字以內，不用術語。`does`：正常時做什麼。`changes`：改變時會怎樣（哪一類改變、影響多大；帶有變化不等於一定生病）。`conditions`：相關病症，有登記的填 `condition: <id>`（看 `src/data/ids.yaml` 的 conditions），沒有就只寫 `name`。`medicines`：針對它的藥或治療，台灣有沒有核准要查證。`testing`：什麼情況會驗、限制是什麼，不寫價格與推薦。`taiwan`：台灣人比較常見的變異、頻率、健保或公費檢測，有可靠來源才寫。`story`：一段真實的發現故事或轉折。
- 有對應的分子圖（`src/assets/molecules/index.json`）就填 `molecule`，例如 TP53 → p53-dna、KRAS → kras-sotorasib、EGFR → egfr-osimertinib、ABL1 → abl-imatinib、ERBB2 → her2-trastuzumab、CFTR → cftr、HBB → hemoglobin、GLP1R → glp1-receptor、INS → insulin、APP → amyloid-beta、PDCD1 → pd1-pdl1、TNF → tnf-adalimumab。
- 每頁 6–12 個來源，總字數約 700–1,100 字。

## 基因主題（gene-topics，MDX）
- 名冊：`research/roster-gene-topics.txt`（`id|中文標題|英文標題|part|order|可用圖解`）。frontmatter 格式：`src/schemas/v3.ts` 的 `geneTopic`；`plates` 填名冊最後一欄的圖解 id。
- 內文 1,100–1,800 字，從 `##` 開始，分 4–6 節。學術領域寫：在研究什麼問題、怎麼研究、已經知道什麼、還不知道什麼、和醫療或生活有什麼關係。技術寫：解決什麼問題、一步一步怎麼做、能做到什麼、做不到什麼、誰在做、花費或規模（有來源）、下一步。社會寫：爭論是什麼、各國怎麼規定、台灣怎麼規定（條文與日期）、還沒解決的問題。
- 引用用 `<Cite k="來源鍵" />` 緊跟在句子後面。名詞第一次出現用 `<Term id="…">字</Term>`（id 要登記過，並列進 frontmatter 的 `glossary`）。站內連結用 `<GeneLink id="tp53" />`、`<ConditionLink id="breast-cancer" />`、`<TopicLink id="crispr-cas" />`、`<DrugChip id="…" />`、`<CompanyChip id="…" />`，不要寫生的站內網址。
- `players` 寫真的在做的公司或機構（有登記的公司填 `company`），`milestones` 寫 3–8 個年份與事件。
- 用「基因體」，不用「基因組」。「基因剪輯」「基因編輯」在同一頁只用一種。涉及真實人物只寫公開、可查證的專業事實。涉及族群差異時只寫頻率與醫療意義，不做價值判斷。

## 途中補充（2026-12-25 晚）
- 食藥署許可證檔：`註銷狀態` 空白不代表仍有效，還要看 `有效日期` 有沒有過期。
- 網路搜尋額度可能已經用完。改成直接開官方網站、PubMed（用 NCBI E-utilities 或 Europe PMC 的 API 讀摘要）、ClinicalTrials.gov、openFDA、FDA 核准清單。只讀到摘要的論文，來源 `publisher` 或 `note` 註明「摘要」。
- `oneLiner` 句尾不加句號。
- 譯名統一：骨髓增生不良症候群（MDS）、慢性淋巴球性白血病（CLL）、急性淋巴性白血病（ALL）、何杰金氏淋巴瘤、攝護腺、疱疹與水疱（不寫皰；「面皰」例外）、李－佛美尼症候群、貝克威思－韋德曼症候群。其他譯名以食藥署仿單與健保條文用字為準。
- 免疫檢查點抑制劑的健保條文 2027-01-01 有新版，頁面寫明引用的版本日期。

## 檢查
`npx tsx scripts/validate-data.ts --only <檔案…>`、`npx tsx scripts/check-zh.ts <檔案…>`、`npx tsx scripts/check-content-rules.ts <檔案…>`，都要 0 錯誤。

## 查核者
你和撰稿者是不同代理。逐條打開來源核對：數字、年份、期別、藥名、核准狀態、基因、譯名。預設每一句都可能是錯的。特別找：把「研究中」寫成「已核准」、把美國的核准寫成台灣的、少了病人條件、過期的標準治療、存活率沒寫國家或期別、來源頁面根本沒有那句話、中國用語、難懂的句子、空話。錯的直接改在檔案裡；來源撐不住的刪掉。讀起來卡的句子改順。全部核對完，才把 `editorial` 改成 `status: fact-checked`、`checkedBy: <你的代號>`、`checkedOn: <查核日期>`、`notes: <改了什麼，一句話>`，並更新 `lastVerified`。
