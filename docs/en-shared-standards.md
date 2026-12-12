# 🇬🇧 玲玲英文科共用底層規範（`docs/en-shared-standards.md`）

> 📅 最後更新：2026-12-12｜📌 定位：`lingling-en-quiz`（標準測驗）與 `lingling-en-worksheet`（立體電子工作紙）共用單一真相來源（Single Source of Truth）

---

## 1. 英文三駕馬車教學順序與職責邊界
1. **① 英文課堂（`en-unitX-dayX.html`，由 Gemini 英文老師負責）**：學新知（兒歌、實景微課堂、TPR 體感、Phonics 啟蒙）。
2. **② 英文工作紙（`en-unitX-wsX.html`，由 `lingling-en-worksheet` 負責）**：視覺鞏固、互動玩熟（將幼稚園立體電子工作紙搬上 iPad）。
   - *註：既有已上線之 `en-unit5-test2.html` 維持原名不動，以免破壞舊連結與戰報紀錄；後續全新工作紙一律命名 `en-unitX-wsX.html`。*
3. **③ 英文測驗（`en-unitX-testX.html`，由 `lingling-en-quiz` 負責）**：抽走圖片提示，進行香港 K2 五維無圖真實把關。

---

## 2. 最高安全紅線與 PR 審批鐵律
1. **嚴格範圍分家**：**絕對禁止修改任何英文課堂檔案（`en-unitX-dayX.html`）**、中／數課件或其他無關檔案。
2. **PR 審批鐵律**：所有倉庫修改一律開新分支（`feat/en-unitX-testX`、`feat/en-unitX-wsX` 或 `docs/...`）並建立 Pull Request；**未獲媽媽明確回覆「OK / 可以 Merge」前，絕對禁止 Merge**。
3. **閘口停步鐵律**：每個審批閘口必須停低等媽媽確認，未獲點頭絕不偷跑進入下一步。
4. **權威資料來源（嚴禁亂搜或新建同名檔；按需只讀英文資料以省 Token）**：
   - 英文學習總庫（唯讀參考）：`https://docs.google.com/document/d/1PnQLPN9uiHeq7IqjrLM_aiQyGtxiRRnkD6dKkeC8Vvw/edit`
   - 每日學習戰報（讀取最新錯題）：`https://docs.google.com/spreadsheets/d/1Gh0HwlkfsD4KHEdQvEGun5ZHSRQD80KQrewtnG57dRE/edit`
   - 網站解鎖總表（唯讀參考）：`https://docs.google.com/document/d/1ORIEP0ndwMiFko6Wz7vqJFLZoai3pHh9uHiK75nItD0/edit`
   - 專案倉庫：`yaoyaoou-create/Lingling-learning-` 根目錄（`audio/` 與 `image/` 資料夾為檔案存在與命名的唯一真相來源）。

---

## 3. 語音與音檔鐵律
1. **100% 優先重用倉庫現有原聲**：開工前必先掃描倉庫真實 `audio/` 資料夾，精準核對 MP3 檔名與大小寫，優先重用既有課堂原聲。
2. **補錄鎖定聲線**：僅針對 `audio/` 欠缺的新字／新句，使用 `edge-tts` 英式溫柔女聲 **`en-GB-SoniaNeural`**，固定語速 **`-10%`**。**全面禁用 `en-US-AnaNeural`（Ana）**。
3. **Phonics 單音禁用紅線**：凡屬純 Phonics 單音（`en-*-sound.mp3`），**一律禁用 `edge-tts`**（免誤讀為字母名），只重用 `audio/` 已有檔或列清單交由媽媽於 ElevenLabs 補錄。
4. **零 Token iPad 試聽卡片**：如需補錄新音檔，以 Python 腳本於後台打包成獨立 inline HTML Artifact 試聽卡片（嚴禁 LLM 輸出 Base64），等媽媽在 iPad 試聽確認 OK 後才存入 `audio/`。
5. **路徑規範**：`audioMap` 內僅填檔名（如 `spring: 'en-spring.mp3'`），**嚴禁重複加上 `audio/` 前綴**（由 `voice-engine.js?v=1` 自動補齊）。

---

## 4. 圖片壓縮與命名規格
1. **全小寫規範命名**：統一採用全小寫連字號命名存入 `image/`（例如 `image/u5ws2-xxx.png`、`image/u5t3-xxx.png`），插畫必須為純物件／純圖、**不帶任何英文字母或中文字**。
2. **體積與尺寸標準**：
   - **獨立物件透明圖卡**：縮放至 `~480–512px`，壓縮至 **30–100 KB**（保留乾淨透明底、無白邊）。
   - **大底圖／主場景**：放寬至 `~800–1024px`，控制在 **150 KB 內**（確保 iPad Retina 清晰不糊）。

---

## 5. 全站共用技術水電與戰報規範
1. **強制依序引入全站共用檔（嚴禁重寫底層水電）**：
   - `theme.css?v=3`
   - `voice-engine.js?v=1`
   - `report-hub.js?v=4`
   - `en-engine.js?v=2`
   - 保留英文闖關經典藍紫漸變配色；`<body>` 僅放 `<div id="enApp"></div>`。
2. **`index.html` 入口與防緩存版本號**：
   - 寫碼前必先讀取倉庫真實 `index.html`，按現有 class 與結構更新對應單元彈窗。
   - 彈窗圖示清晰區分：**`🎨 工作紙`** vs **`🏆 測驗`**。
   - **防緩存版本號鐵律**：全新頁面一律使用 **`?v=1`**；若為修改覆蓋舊頁面，必須遞增版本號（如 **`?v=2`**、**`?v=3`**）。
3. **香港 K2 客觀五維評估與戰報前綴**：
   - `subject` 一律維持 `'英文闖關測驗'`（確保 `dashboard.html` 與 `report-hub.js` 統計不中斷）。
   - `lesson` 欄位開頭必加前綴區分：**`[工作紙]`** vs **`[測驗]`**（例如 `lesson: '[工作紙] Unit 5 WS2：...'`），方便於 Google Sheet 一眼區分「視覺玩學練習」與「無圖真實考核」。
   - **準確標註維度**：按真實考核能力歸類（`LIS` 純聽辨、`PHO` 自然拼讀、`VOC` 詞彙／睇圖配字牌認讀、`QNA` 句型問答、`SPK` 口語表達）；拼寫關卡自動歸類 `dim: 'BONUS', level: 'BONUS'`（永不亮紅燈）。
4. **K2 幼兒通用教學與觸控紅線**：
   - **斬斷中英 `=` 硬譯**：圖卡與題目不寫 `spring = 春天` 式硬譯。
   - **零劇透**：聽辨題題幹、提示與按鈕嚴禁洩漏答案文字或中文意思；純英文字形認讀（`EN-VOC-2`）同題選項避開相同首字母干擾字。
   - **口語打卡雙事實按鈕**：必配「🌟 自己讀到」與「🌱 跟住媽媽讀」兩粒**均即時放煙花**的純事實按鈕。
   - **iPad 觸控保底**：互動拖曳／連線嚴禁只寫電腦版 HTML5 原生 Drag & Drop；必用相容 iPad Safari 的 **Pointer / Touch 事件**，並強制保留 **「點選物件 ➔ 再點目標格」雙模式防誤觸**。

---

## 6. 雙重 QA 驗收與 Merge 後同步
1. **靜態代碼審計**：核對共用檔版本號、`en-engine.js` 接口、`audioMap` 與真實 `audio/` 100% 吻合（無 `audio/` 前綴）、所有 `image/` 路徑真實存在且達標、零劇透、40px 圓點導航、iPad 觸控雙模式、戰報結構與 `[工作紙]`/`[測驗]` 前綴正確。
2. **沙盒瀏覽器實機跑測**：全關卡跑通至結算獎盃頁，確認所有資源 HTTP 200（無破圖、無 404 音檔）、無未捕獲 JS Console 報錯。
3. **Merge 後預設「只吐摘要、不自動改寫 Google Doc」**：PR 正式 Merge 後，於對話輸出精簡的**「📋 貼畀 Gemini 英文老師同步用摘要」**（含新檔名、類型、考核範圍、新增 MP3 與圖片清單），僅在媽媽明確要求時才寫入 Google Doc。
4. **Skill 雙邊備份規則**：每次更新雲端 Skill，同步輸出符合媽媽 Obsidian 標準格式的完整 `.md` 備份（含 YAML `title`/`name`/`description`/`type: skill`/`category`/`tags`/`updated`、速覽列、`## 🎯 核心重點` 與 `## 🔗 相關連結`）。
