---
title: 中文 AI 課堂出題與自檢憲法
type: spec
category: 玲玲學習樂園
tags: [中文AI課堂, 出題規範, 自檢紅線, cn-engine]
updated: 2026-12-10
---

# 🎓 中文 AI 課堂出題與自檢憲法 (`cn-pX-pX-dX.html`)

## 一、 兩步審批工作流（最高鐵律）
1. **第一步（讀取戰報＋擬定每日微課堂教案＋強制停下等批核）**：
   - 每次開課前，必須先讀取 Google Sheet《玲玲K2_每日學習戰報》中最新的中文科紀錄（科目為 `中文AI課堂` 或 `中文闖關測驗`）及共用總庫 `docs/cn-master.md`。
   - 同步更新 `docs/cn-master.md` 的「每日微課堂進度紀錄」、「已學未圈生疏字（需強化）」與熟字總庫（允許直接 Commit 至 `main`，**嚴禁刪減、精簡或覆蓋過往歷史紀錄**）。
   - 向媽媽提出該日微課堂教案方案（包含課本對應頁數、各關卡模組選用、具體題目與微技能配置），**必須強制停下等待媽媽明確回覆「OK」或「批核」後，才可建立新分支、撰寫 HTML 代碼及開啟 `Pull Request（合併請求）`**。
2. **第二步（建立新分支＋寫純數據網頁＋更新導覽頁與入口＋開 PR）**：
   - 獲批准後，建立新分支（如 `feat/cn-p10-p15-d1`），生成每日微課堂 `cn-pX-pX-dX.html`，並按需新建／更新單元導覽頁及 `index.html` 的 `#sec-cn-class` 區塊，開啟一個 `Pull Request（合併請求）` 供媽媽於 iPad Safari 預覽確認並 Merge。

## 二、 課本原頁優先，杜絕流水線刷題
- **嚴禁機械式套用測驗 5 關模板**；必須忠實按課本原頁內容與教學節奏，靈活選用 `cn-engine.js?v=2` 支援的互動模組：
  - **生字拆字／詞語預習**：`split_learn`（`CN-MOR-1`）
  - **睇圖開口講句（單／雙空格揭曉）**：`oral_blank`（`CN-SEN-1` / `CN-SEN-2`）
  - **兒歌逐句慢速跟讀（支援圖示配句）**：`poem_read`（`CN-CTX-1`）
  - **靜音紅圈認字方格牆**：`red_circle`（`CN-REC-2` / `CN-REC-3`）
  - **句式積木重組（零劇透）**：`sentence_blocks`（`CN-SEN-1` / `CN-SEN-2` / `CN-CTX-2`）
  - **無圖盲聽辨字／辨詞（零劇透）**：`listen_pick`（`CN-LIS-1` / `CN-LIS-2`）
  - **雙字詞語小火車構詞**：`word_train`（`CN-MOR-2` / `CN-MOR-3`）
  - **4×4 語境尋寶**：`grid_hunt`（`CN-CTX-2`）
  - **10 秒純文字閃卡（按需選用）**：`flashcard`（`CN-REC-1`）
  - **自由創作舞台（課本專屬玩法，如兒歌接龍大匯演、親子繪畫分享互動等）**：`custom`（傳入 `render(container, api)`，直接複用引擎 `api.speak` / `api.fireworks` / `api.playTapPop` / `api.recordSkill` / `api.recordError` / `api.next`）

## 三、 共用引擎瘦身架構與真實欄位接口
- **強制引入**：`theme.css?v=3`、`report-hub.js?v=4`、`cn-engine.js?v=2`。
- **`<body>` 瘦身結構**：僅放置 `<div id="cnApp"></div>`，並於 `<script>` 呼叫 `window.LinglingCnEngine.init({ subject: '中文AI課堂', ... })`。
- **嚴禁重寫底層水電**：嚴禁在單頁 HTML 重寫廣東話 TTS 播音、`utterancePool`、`speakToken`、動態保險秒數、煙花特效、錯題統計或 `LinglingReport.save` 上報函數（全部由 `cn-engine.js?v=2` 接管）。
- **寫碼前必核對真實接口**：每次撰寫 HTML 前，必須先核對 `cn-engine.js` 的真實欄位名，並參照 2026-12-03 後的瘦身版課堂頁（如 `cn-p5-p9-d5.html`、`cn-p5-p9-d6.html`），嚴禁參照舊版肥厚單頁：
  - `init` 頂層常用欄位：`subject: '中文AI課堂'`、`lesson`、`title`、`subtitle`、`heroEmoji`、`startBtnText`、`backUrl`、`term: 'K2-T1'`、`rate`（預設 `0.76`）、`allLearnedWords`、`finishSpeech`、`stages`。
  - `split_learn`：`dotLabel`、`introZh`、`nextLabel`、`dim`、`skill_id`、`level`、`items: [{ word, emoji, parts, tip, speech }]`。
  - `oral_blank`：`dotLabel`、`stageIntro`、`tagPrefix`、`bannerText`、`btnText`、`dim`、`skill_id`、`level`、`items: [{ questionSpeech, bannerText, parts: ['文字', { placeholder, answer }], scene, sceneHtml, hint, btnText, revealBanner, revealSpeech }]`。
  - `poem_read`：`dotLabel`、`poemTitle`、`introZh`、`nextLabel`、`dim`、`skill_id`、`level`、`lines: [{ icon, text }]`（或純字串陣列）。
  - `red_circle`：`dotLabel`、`introZh`、`nextLabel`、`dim`、`skill_id`、`level`、`chars: [...]`（上報時自動寫入 `meta.circled_chars`）。
  - `listen_pick`：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`questions: [{ bannerText, speech, sceneEmoji, options, answer, hint, praise, dim, skill_id, level }]`。
  - `word_train`：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`questions: [{ fixed, blankPos: 'first'|'second', answer, fullWord, options, bannerText, speech, praise, dim, skill_id, level }]`。
  - `sentence_blocks`：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`questions: [{ blocks, bannerText, speech, praise, dim, skill_id, level }]`。
  - `grid_hunt`：`dotLabel`、`dim`、`skill_id`、`level`、`questions: [{ bannerText, speech, answer, grid, praise, dim, skill_id, level }]`。
  - `custom`：`dotLabel`、`render: function(container, api) { ... }`。

## 四、 精準查漏與滾動字庫規則
1. **熟字自動滾動擴充**：每次課後從 Google Sheet《玲玲K2_每日學習戰報》讀取 `circled_chars`（靜音紅圈牆圈出字），將新認出的字加入 `docs/cn-master.md` 的熟字總庫（`ALL_LEARNED_WORDS`）。
2. **生疏字精準判定**：僅當「兒歌／紅圈牆未圈字」與「已學熟字總庫（`ALL_LEARNED_WORDS`）」重疊時，才標記為「已學未圈生疏字（需強化）」並安排於下一日微課堂熱身／鞏固；未學過的新字不得誤判為生疏字。

## 五、 K2 中文五維 12 項微技能代碼表
所有關卡必須正確綁定 `dim`、`skill_id` 與 `level`：
- **聽辨（`LIS`）**：`CN-LIS-1`（L1 單／雙字盲聽）、`CN-LIS-2`（L2 多字詞／易混詞盲聽）
- **字形構詞（`MOR`）**：`CN-MOR-1`（L1 部件拆字）、`CN-MOR-2`（L1 雙字火車）、`CN-MOR-3`（L2 跨單元合體字構詞）
- **句式重組與表達（`SEN`）**：`CN-SEN-1`（L1 2–3 塊短句重組／睇圖講短句）、`CN-SEN-2`（L2 4 塊以上長句重組／睇圖講長句）
- **認讀與紅圈自查（`REC`）**：`CN-REC-1`（L1 10 秒閃卡）、`CN-REC-2`（L1 當週生字紅圈）、`CN-REC-3`（L2 跨單元熟字紅圈）
- **兒歌與語境理解（`CTX`）**：`CN-CTX-1`（L1 兒歌跟讀）、`CN-CTX-2`（L2 兒歌接龍／4×4 語境尋寶）

## 六、 導覽頁與命名規範
1. **每日微課堂命名**：統一為 `cn-pX-pX-dX.html`（例如 `cn-p10-p15-d1.html`）。
2. **新單元導覽頁**：開啟新單元時須新建單元導覽頁（例如 `cn-hedgehog.html`），統一採用 `cn-comparing.html` 的 `day-card unlocked` / `day-card locked` 黃金樣板，內頁 `backUrl` 指向該單元導覽頁並帶 `?v=1`。
3. **`index.html` 入口更新**：新增單元入口前，必須先讀取 `index.html` 真實結構，僅於中文課堂區（`#sec-cn-class`）加入新單元入口卡片，嚴禁觸碰 `#sec-cn-quiz`、數學區或英文區。
4. **防緩存參數**：所有新建或更新的站內連結必須加上 `?v=1`（如 `cn-p10-p15-d1.html?v=1`、`cn-hedgehog.html?v=1`）；每次修訂已上線課件後，對應導覽頁連結須遞增版本號（`?v=2`、`?v=3`），防止 iPad Safari 讀取舊緩存。

## 七、 交貨前強制自檢紅線（開啟 PR 前必核）
1. **紅圈牆絕對靜音**：`red_circle` 靜音認字方格牆點擊時**絕對禁止發聲讀字**（僅允許引擎內建的輕快 `playTapPop()` 點擊音效）。
2. **盲聽與拼句嚴格零劇透**：`listen_pick` 與 `sentence_blocks` 的 `bannerText`、`promptZh`、`hint`、`hintZh` **嚴禁印出目標答案或完整句序**，只能由語音讀出，僅於答對後揭曉。
3. **相鄰防撞題**：相鄰兩題不可重複考同一個字詞或同一句兒歌。
4. **公開倉庫私隱脫敏**：本倉庫為公開倉庫，**嚴禁**在任何文案、標題、註釋或代碼中寫入真實姓名或真實幼稚園全名。
5. **代碼與結構完整**：檢查所有引號、括號、HTML 標籤閉合及 `</script></body></html>` 結尾完整無截斷，且無觸碰數學、英文或舊單元網頁。
6. **本地圖片核實紅線（嚴禁盲目重用外鏈）**：課件使用自訂圖片時，**必須優先引用本倉庫本地 `image/` 檔案**，嚴禁直接重用舊課件的第三方圖床外鏈（如 `postimg.cc`）；寫碼前必須核對 `image/` 內**精確檔名與大小寫**（GitHub Pages 區分大小寫，如 `image/ME.jpeg`），確認檔案真實存在。
7. **人物與全身插畫防切頭紅線**：嵌入人物或全身插畫前，**必須先檢查原圖實際寬高比**；相框一律預設使用 `object-fit: contain; object-position: center;` 搭配白底與內距，並按原圖比例配直向／橫向相框，**嚴禁對全身人像使用正方形框＋`object-fit: cover` 居中裁切**；所有文字標籤須獨立置於圖片下方，絕不疊加遮擋五官。
8. **`custom` 互動舞台零干擾簡化原則**：設計 `custom` 自由創作／配對舞台時，**預設保持乾淨空白起點**讓小朋友由零開始選取；選項卡片只呈現**清晰圖片＋大字詞彙**，**嚴禁堆砌多餘狀態提示字（如「已在屋內／放入小屋」）或裝飾性綠色剔號**，做到認到字就直接點對應圖片。
