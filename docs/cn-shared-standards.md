---
title: 玲玲中文科共用底層規範
type: spec
category: 玲玲學習樂園
tags: [中文AI課堂, 中文闖關測驗, 共用規範, cn-engine, 雙重QA]
updated: 2026-12-13
---

# 🏮 玲玲中文科共用底層規範（`docs/cn-shared-standards.md`）

> 📅 最後更新：2026-12-13｜📌 定位：`lingling-cn-class`（中文 AI 課堂）與 `lingling-cn-quiz`（中文 3D 魔法盲測闖關）共用單一真相來源（Single Source of Truth）

---

## 1. 中文兩大板塊定位與職責邊界
1. **中文 AI 課堂（`cn-pX-pX-dX.html`，由 `lingling-cn-class` 負責）**：
   - 緊貼課本原頁內容與教學節奏，靈活選用 `cn-engine.js?v=2` 互動模組與 `custom` 自由創作舞台（含睇圖開口講句、兒歌跟讀、靜音紅圈認字牆等）。
   - 只更新對應單元導覽頁（如 `cn-hedgehog.html`）及 `index.html` 的 **`#sec-cn-class`** 區塊。
2. **中文 3D 魔法盲測闖關（`cn-pX-pX-testX.html`，由 `lingling-cn-quiz` 負責）**：
   - 採事件觸發制（由媽媽指定單元與 Test 編號），預設標準 5 關無圖盲測（`enableShuffle: true`）；僅於 Test 2/3 經媽媽於閘口 ① 明確同意下可替換最多 1 關為無圖零劇透 `custom` 互動（並須正常上報微技能與錯題）。
   - 只更新 `index.html` 的 **`#sec-cn-quiz`** 區塊及底部對應測驗彈窗區。
3. **嚴格板塊隔離**：兩大板塊互不修改對方檔案，亦**絕對禁止觸碰數學科、英文科、任何已畢業舊單元網頁、`report-hub.js` 上報結構或 `AppsScript`**。

---

## 2. 權威資料來源與 PR 防撞審批鐵律
1. **權威資料來源（按需只讀中文紀錄以省 Token）**：
   - 每日學習戰報 Google Sheet（只篩選 `中文AI課堂`／`中文闖關測驗`）：`https://docs.google.com/spreadsheets/d/1Gh0HwlkfsD4KHEdQvEGun5ZHSRQD80KQrewtnG57dRE/edit`（Spreadsheet ID：`1Gh0HwlkfsD4KHEdQvEGun5ZHSRQD80KQrewtnG57dRE`，`Sheet1`）
   - 中文學習動態總庫（單一真相來源）：倉庫 `docs/cn-master.md`（冷歸檔路徑：`docs/archive/cn-completed-units.md`）
   - 專案倉庫：`yaoyaoou-create/Lingling-learning-`（`cn-engine.js`、`index.html`、`image/` 為真實接口與本地圖片存在之唯一真相來源）
2. **兩步審批與防撞順序（最高鐵律）**：
   - **階段 0 掃描**：開工前必先執行 `gh pr list --state open`，確認無會撞 `docs/cn-master.md` 或 `index.html` 的未合併 PR。
   - **閘口 ①（總庫開 PR＋停低等批核）**：同步更新 `docs/cn-master.md` **一律由最新 `origin/main` 開新分支並建立 `Pull Request（合併請求）` 待媽媽手動 Merge，嚴禁直接推送 `main`**，亦**嚴禁刪減、精簡或覆蓋過往歷史紀錄**；呈交教案／出題方案後，**必須強制停低等待媽媽合併總庫 PR 及明確回覆「OK」或「批核」**，方可寫碼。
   - **「只總結戰報」快捷出口**：若媽媽當日僅要求總結中文戰報而暫不出課／測驗，完成總庫更新並開立總庫 PR（連同 `.url.json` 預覽卡）及精簡診斷即可收工。
   - **閘口 ②（先同步 `main` 再切分支＋開 PR 待審）**：開新分支前**必須先執行 `git pull origin main`**，確保基於最新 `origin/main`（包含第一步剛合併的 `docs/cn-master.md`）切分支，防止合併衝突；開立 `Pull Request（合併請求）` 時同步於 Artifact 目錄建立 `.url.json` 預覽卡（**切勿 Commit 入倉庫**），並在回覆中**強制列出「本次只修改了哪幾個檔案」**。**未獲媽媽明確回覆「OK / 可以 Merge」前，絕對禁止 Merge**。

---

## 3. 共用引擎瘦身架構與真實欄位接口 (`cn-engine.js?v=2`)
- **強制依序引入**：`theme.css?v=3`、`report-hub.js?v=4`、`cn-engine.js?v=2`。
- **`<body>` 瘦身結構**：僅放置 `<div id="cnApp"></div>`，並於 `<script>` 呼叫 `window.LinglingCnEngine.init({ ... })`。
- **嚴禁重寫底層水電**：嚴禁在單頁 HTML 重寫廣東話 TTS 播音、`utterancePool`、`speakToken`、動態保險秒數公式、洗牌邏輯、煙花特效、錯題統計或 `LinglingReport.save` 上報函數（全部由 `cn-engine.js?v=2` 接管）。
- **寫碼前必核對真實接口**（參照 `cn-engine.js` 及 2026-12-03 後瘦身課件如 `cn-p5-p9-d5.html`、`cn-p5-p9-d6.html`、`cn-p5-p9-test1.html`，嚴禁參照舊版肥厚單頁）：
  - **`init` 頂層常用欄位**：`subject`（`'中文AI課堂'` 或 `'中文闖關測驗'`）、`lesson`、`title`、`subtitle`、`heroEmoji`、`startBtnText`、`backUrl`、`term: 'K2-T1'`、`rate`（預設 `0.76`）、`enableShuffle`（測驗為 `true`）、`allLearnedWords`、`finishSpeech`、`stages`。
  - **`split_learn`**：`dotLabel`、`introZh`、`nextLabel`、`dim`、`skill_id`、`level`、`items: [{ word, emoji, parts, tip, speech }]`。
  - **`oral_blank`**：`dotLabel`、`stageIntro`、`tagPrefix`、`bannerText`、`btnText`、`dim`、`skill_id`、`level`、`items: [{ questionSpeech, bannerText, parts: ['文字', { placeholder, answer }], scene, sceneHtml, hint, btnText, revealBanner, revealSpeech }]`。
  - **`poem_read`**：`dotLabel`、`poemTitle`、`introZh`、`nextLabel`、`dim`、`skill_id`、`level`、`lines: [{ icon, text }]`（亦相容純字串陣列）。
  - **`red_circle`**：`dotLabel`、`introZh`、`nextLabel`、`dim`、`skill_id`、`level`、`chars: [...]`（上報時自動寫入 `meta.circled_chars`；點擊絕對靜音，僅播 `playTapPop()`）。
  - **`flashcard`**：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`items: [{ word, ... }]`（10 秒純文字無圖閃卡）。
  - **`listen_pick`**：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`questions: [{ bannerText, speech, sceneEmoji, options, answer, hint, praise, dim, skill_id, level }]`。
  - **`word_train`**：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`questions: [{ fixed, blankPos: 'first'|'second', answer, fullWord, options, bannerText, speech, praise, dim, skill_id, level }]`。
  - **`sentence_blocks`**：`dotLabel`、`stageIntro`、`dim`、`skill_id`、`level`、`questions: [{ blocks, bannerText, speech, praise, dim, skill_id, level }]`。
  - **`grid_hunt`**：`dotLabel`、`dim`、`skill_id`、`level`、`questions: [{ bannerText, speech, answer, grid, praise, dim, skill_id, level }]`。
  - **`custom`**：`dotLabel`、`render: function(container, api) { ... }`；引擎實傳 `api` 方法包括 `api.speak(text, onDone, customRate)`、`api.stop()`、`api.setAnna(text)`、`api.setFeedback(html)`、`api.playTapPop()`、`api.fireworks()`、`api.recordSkill(meta, isCorrect, sec)`、`api.recordError(stageTag, word)`、`api.stageIndex`、`api.stage`、`api.next(hadHint)`。凡涉及考核互動，**必須正常呼叫 `api.recordSkill` 與 `api.recordError`** 以確保儀表板數據完整。

---

## 4. K2 中文五維 12 項微技能代碼表
所有關卡必須正確綁定 `dim`、`skill_id` 與 `level`：
- **聽辨（`LIS`）**：`CN-LIS-1`（L1 單／雙字盲聽）、`CN-LIS-2`（L2 多字詞／易混詞盲聽）
- **字形構詞（`MOR`）**：`CN-MOR-1`（L1 部件拆字）、`CN-MOR-2`（L1 雙字火車）、`CN-MOR-3`（L2 跨單元合體字構詞）
- **句式重組與表達（`SEN`）**：`CN-SEN-1`（L1 2–3 塊短句重組／睇圖講短句）、`CN-SEN-2`（L2 4 塊以上長句重組／睇圖講長句）
- **認讀與紅圈自查（`REC`）**：`CN-REC-1`（L1 10 秒閃卡）、`CN-REC-2`（L1 當週生字紅圈）、`CN-REC-3`（L2 跨單元熟字紅圈）
- **兒歌與語境理解（`CTX`）**：`CN-CTX-1`（L1 兒歌跟讀）、`CN-CTX-2`（L2 兒歌接龍／4×4 語境尋寶）

---

## 5. 兩板塊對稱自檢紅線（開 PR 前必核）
1. **盲聽與拼句嚴格零劇透**：`listen_pick` 與 `sentence_blocks` 的 `bannerText`、`promptZh`、`hint`、`hintZh` **絕對不可印出目標答案或完整句序**，只能由語音讀出，答對後才揭曉。
2. **相鄰防撞題**：相鄰兩題不可重複考同一個字詞或同一句兒歌。
3. **公開倉庫私隱脫敏**：本倉庫為公開倉庫，**嚴禁**在任何文案、標題、註釋或代碼中寫入真實姓名或真實幼稚園全名。
4. **`?v=` 防緩存版本號精準遞增**：全新頁面連結一律帶 `?v=1`；僅於修訂已上線頁面或共用檔時，遞增對應受影響連結的 `?v=` 版本號，**嚴禁無故改動無關頁面**。
5. **廣東話多音字防呆**：撰寫 `speech` 欄位前，主動檢查常見廣東話多音字（如「長高」之長、「快樂／音樂」之樂、「重要／重複」之重、「好朋友／好奇」之好等）；若頁面含高危多音字，開 PR 回覆結尾順手列 1–2 句提媽媽於 iPad Safari 試聽確認（無則免塞）。
6. **代碼結構完整**：檢查所有引號、括號、HTML 標籤閉合及 `</script></body></html>` 結尾完整無截斷。

---

## 6. 雙重 QA 驗收標準（沙盒 vs iPad 真機分工）
每次開立網頁 PR 前，必須完成以下兩重驗收且全部 PASS：
1. **靜態代碼審計**：
   - 共用資源版本號齊全（`theme.css?v=3`、`report-hub.js?v=4`、`cn-engine.js?v=2`），無覆寫底層水電函數。
   - 所有 `answer` 均存在於 `options`／`grid`；相鄰兩題無重複答案；`listen_pick`／`sentence_blocks` 零劇透。
   - 若引用本地 `image/` 圖片，確認檔案與大小寫真實存在、無外鏈圖床、全身人像符合防切頭規範。
   - 若含 `custom` 考核關卡，確認有呼叫 `api.recordSkill` 與 `api.recordError`。
2. **沙盒瀏覽器實機跑測**：
   - 啟動本地伺服器載入目標頁面並跑測各關卡至結算頁，確認：**JS Console 零報錯、本地圖片 HTTP 200 零破圖、紅圈牆點擊零 `speechSynthesis.speak` 觸發、DOM 無劇透、iPad 橫屏無爆框壓縮**。
   - *邊界說明*：Linux 沙盒無法實測 iPad Safari 香港廣東話語音包（`zh-HK`）與真機觸控音效解鎖，故高危多音字語音由媽媽於 iPad Safari 預覽 PR 時順手把關。

---

## 7. 總庫冷熱歸檔機制（`docs/cn-master.md`）
- **觸發條件**：當 `docs/cn-master.md` 累積**已結業超過 2–3 個單元**時啟動無損冷歸檔（目前份量仍輕，暫無須提前拆檔）。
- **歸檔分工**：
  - **移入冷檔（`docs/archive/cn-completed-units.md`）**：已結業舊單元之「每日微課堂流水帳」與「舊 Test 微技能表現細項」，必須 **100% 無損搬移**並於提交說明附上行數核對。
  - **永久保留於熱檔（`docs/cn-master.md`）**：`ALL_LEARNED_WORDS` 熟字總庫、待強化生疏字、最新 1–2 個單元進度摘要，以及「**五、K2 中文課本單元總目錄與逐字原文**」（方便跨單元複習與構詞查閱）。
