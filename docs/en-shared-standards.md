# 🇬🇧 玲玲英文科共用底層規範（`docs/en-shared-standards.md`）

> 📅 最後更新：2026-12-25｜📌 定位：`lingling-en-class`（英文 AI 課堂）、`lingling-en-worksheet`（立體電子工作紙）與 `lingling-en-quiz`（標準測驗）三駕馬車共用單一真相來源（Single Source of Truth）

---

## 1. 英文三駕馬車教學順序與職責邊界
1. **① 英文課堂（`en-unitX-dayX.html`、`en-unitX.html`，由 `lingling-en-class` 負責）**：學新知、戲劇沉浸（故事劇場、兒歌、實景微課堂、TPR 體感、Phonics 啟蒙）；主頁入口標示 **`📖 課堂`**。
2. **② 英文工作紙（`en-unitX-wsX.html`，由 `lingling-en-worksheet` 負責）**：視覺鞏固、互動玩熟（將幼稚園立體電子工作紙搬上 iPad）；彈窗標示 **`🎨 工作紙`**。
   - *註：既有已上線之 `en-unit5-test2.html` 維持原名不動，以免破壞舊連結與戰報紀錄；後續全新工作紙一律命名 `en-unitX-wsX.html`。*
3. **③ 英文測驗（`en-unitX-testX.html`，由 `lingling-en-quiz` 負責）**：抽走圖片提示，進行香港 K2 五維無圖真實把關；彈窗標示 **`🏆 測驗`**。

---

## 2. 最高安全紅線與 PR 審批鐵律
1. **嚴格單板塊隔離**：三駕馬車各自隔離、**互不修改對方檔案**（課堂不改工作紙／測驗，工作紙／測驗亦嚴禁觸碰任何 `en-unitX-dayX.html` 或 `en-unitX.html`），並嚴禁觸碰中／數科檔案、已畢業舊單元或共用核心引擎（`voice-engine.js`、`report-hub.js`）。
2. **PR 審批鐵律**：所有網頁與規範修改一律開新分支（`feat/en-unitX-dayX`、`feat/en-unitX-wsX`、`feat/en-unitX-testX` 或 `docs/...`）並建立 `Pull Request（合併請求）`；**未獲媽媽明確回覆「OK / 可以 Merge」前，絕對禁止 Merge**。
3. **閘口停步鐵律**：每個審批閘口必須停低等媽媽確認，未獲點頭絕不偷跑進入下一步。
4. **權威資料來源（嚴禁亂搜或新建同名檔；按需只讀英文資料以省 Token）**：
   - **英文學習總庫（單一真相來源）**：倉庫 `docs/en-master.md`（由原 Google Doc 於 2026-12-15 100% 無損搬遷；一律由最新 `origin/main` 開新分支並建立 `Pull Request（合併請求）` 待媽媽手動 Merge，嚴禁直接推送 `main` 或刪減歷史）。
   - **每日學習戰報（讀取最新錯題）**：`https://docs.google.com/spreadsheets/d/1Gh0HwlkfsD4KHEdQvEGun5ZHSRQD80KQrewtnG57dRE/edit`
   - **網站解鎖總表（唯讀參考）**：`https://docs.google.com/document/d/1ORIEP0ndwMiFko6Wz7vqJFLZoai3pHh9uHiK75nItD0/edit`
   - **專案倉庫**：`yaoyaoou-create/Lingling-learning-` 根目錄（`audio/` 與 `image/` 資料夾為檔案存在與命名的唯一真相來源）。
   - *舊 Google Doc《英文學習總庫》（歷史封存參考，不再作為主要寫入點）*：`https://docs.google.com/document/d/1PnQLPN9uiHeq7IqjrLM_aiQyGtxiRRnkD6dKkeC8Vvw/edit`

---

## 3. 語音與音檔鐵律
1. **100% 優先重用倉庫現有原聲**：開工前必先掃描倉庫真實 `audio/` 資料夾，精準核對 MP3 檔名與大小寫，優先重用既有課堂原聲；全新剪輯／補錄之英文 MP3 一律以 **`en-`** 開頭命名。
2. **補錄鎖定聲線**：僅針對 `audio/` 欠缺的新字／新句，使用 `edge-tts` 英式溫柔女聲 **`en-GB-SoniaNeural`**，固定語速 **`-10%`**。**全面禁用 `en-US-AnaNeural`（Ana）**。
3. **Phonics 單音禁用紅線**：凡屬純 Phonics 單音（`en-*-sound.mp3`），**一律禁用 `edge-tts`**（免誤讀為字母名），只重用 `audio/` 已有檔或列清單交由媽媽於 ElevenLabs 補錄。
4. **零 Token iPad 試聽卡片**：如需補錄新音檔，以 Python 腳本於後台打包成獨立 inline HTML Artifact 試聽卡片（嚴禁 LLM 輸出 Base64），等媽媽在 iPad 試聽確認 OK 後才存入 `audio/`。
5. **路徑規範**：`audioMap` 內僅填檔名（如 `spring: 'en-spring.mp3'`），**嚴禁重複加上 `audio/` 前綴**（由 `voice-engine.js?v=1` 自動補齊）。

---

## 4. 圖片壓縮與命名規格
1. **全小寫規範命名**：統一採用全小寫連字號命名存入 `image/`（例如 `image/u5d8-spring.jpg`、`image/u5ws2-xxx.png`、`image/u5t3-xxx.png`），插畫必須為純物件／純圖、**不帶任何英文字母或中文字**。
2. **體積與尺寸標準**：
   - **獨立物件透明圖卡／手繪透明線稿疊層**：縮放至 `~480–512px`，壓縮至 **30–100 KB**（保留乾淨透明底、無白邊）。
   - **大底圖／主場景**：放寬至 `~800–1024px`，控制在 **150 KB 內**（確保 iPad Retina 清晰不糊）。

---

## 5. 全站共用技術水電、現行學期與 11 項微技能戰報規範
1. **強制依序引入全站共用檔（嚴禁重寫底層水電）**：
   - 課堂頁：`theme.css?v=3`、`voice-engine.js?v=1`、`report-hub.js?v=4`（按需接入或單檔自包含）。
   - 工作紙與測驗頁：`theme.css?v=3`、`voice-engine.js?v=1`、`report-hub.js?v=4`、`en-engine.js?v=2`（保留英文闖關經典藍紫漸變配色；`<body>` 僅放 `<div id="enApp"></div>`）。
2. **`index.html` / `en-unitX.html` 入口與防緩存版本號**：
   - 寫碼前必先讀取倉庫真實 `index.html` 或 `en-unitX.html`，按現有 class 與結構更新對應入口。
   - 圖示清晰區分：**`📖 課堂`** vs **`🎨 工作紙`** vs **`🏆 測驗`**。
   - **防緩存版本號鐵律**：全新頁面一律使用 **`?v=1`**；若為修改覆蓋舊頁面，必須遞增版本號（如 **`?v=2`**、**`?v=3`**）。
3. **現行學期與香港 K2 客觀五維（11 項）＋ BONUS 戰報規範**：
   - **現行學期（`term` 欄位唯一真相）**：**`K2-T1`**（日後轉學期時只須更新此處，各 Skill 不寫死）。
   - **戰報 `subject` 與 `lesson` 前綴**：
     - 課堂：`subject: '英文AI課堂'`，`lesson: 'Unit X Day Y: ...'`。
     - 工作紙：`subject: '英文闖關測驗'`，`lesson: '[工作紙] Unit X WSY：...'`。
     - 測驗：`subject: '英文闖關測驗'`，`lesson: '[測驗] Unit X Test Y：...'`。
   - **香港 K2 英文 5 維 11 項核心微技能代碼（對齊 `dashboard.html`）＋ 2 項 BONUS**：

| 維度 | 代碼 | 層級 | 指標說明 |
| :--- | :--- | :---: | :--- |
| **LIS 聽音辨字力** | `EN-LIS-1` | L1 | 單字無圖盲聽辨識（盲聽尋寶） |
| **LIS 聽音辨字力** | `EN-LIS-2` | L2 | 易混音與跨單元詞彙盲聽辨析 |
| **PHO 自然拼讀力** | `EN-PHO-1` | L1 | 單字母首音辨識與節奏律動 |
| **PHO 自然拼讀力** | `EN-PHO-2` | L1 | 跨單元首音捉迷藏（避開干擾字） |
| **PHO 自然拼讀力** | `EN-PHO-3` | L2 | 基礎韻母詞族拼讀（-at / -it） |
| **VOC 字形認讀力** | `EN-VOC-1` | L1 | 視覺字形圖像認讀與圖文配對 |
| **VOC 字形認讀力** | `EN-VOC-2` | L2 | 跨單元純英文單字速閃認讀 |
| **QNA 聽句對答力** | `EN-QNA-1` | L1 | Tickles 情境陷阱問答（Yes / No） |
| **QNA 聽句對答力** | `EN-QNA-2` | L2 | 跨單元日常問答聽辨（How old / Do you like） |
| **SPK 獨立開口力** | `EN-SPK-1` | L1 | 核心單字獨立大聲讀（自己讀到 vs 跟讀） |
| **SPK 獨立開口力** | `EN-SPK-2` | L2 | 核心句型獨立大聲說（自己讀到 vs 跟讀） |
| **BONUS 超前拼寫** | `EN-SPE-1` / `EN-SPE-2` | BONUS | 3–4 / 5–7 字母積木拼寫（永不亮紅燈、不拉低核心準確率） |

4. **K2 幼兒通用教學與觸控紅線**：
   - **斬斷中英 `=` 硬譯**：圖卡與題目不寫 `spring = 春天` 式硬譯。
   - **零劇透**：聽辨題題幹、提示與按鈕嚴禁洩漏答案文字或中文意思；純英文字形認讀（`EN-VOC-2`）同題選項避開相同首字母干擾字。
   - **口語打卡雙事實按鈕**：必配「🌟 自己讀到／自己演到大樹」與「🌱 跟住媽媽讀／跟住媽媽一齊演」兩粒**均即時放煙花**的純事實按鈕。
   - **iPad 觸控保底**：互動拖曳／連線嚴禁只寫電腦版 HTML5 原生 Drag & Drop；必用相容 iPad Safari 的 **Pointer / Touch 事件**，並強制保留 **「點選物件 ➔ 再點目標格」雙模式防誤觸**。
   - **故事／場景延伸短句自然入課與入題（由單字擴展至短句）**：除課本核心單字與指定句型外，主動將課本故事及生活場景中反覆出現之高頻動作短句（例如 `He is washing the dishes.`、`She is cleaning the floor.`、`He is feeding the cat.`）融入熱身、點頭搖頭問答、無字牌聽辨及壓軸開口挑戰，並嚴守文法自然一致（如 `Is he...?` 配 `Yes, he is. / No, he is not.`），協助幼兒由單字自然過渡至生活短句。

---

## 6. 雙重 QA 驗收、預覽連結與 Merge 後同步
1. **靜態代碼審計**：核對共用檔版本號、`en-engine.js` 接口、`audioMap` 與真實 `audio/` 100% 吻合（無 `audio/` 前綴）、所有 `image/` 路徑真實存在且達標、零劇透、40px 圓點導航、iPad 觸控雙模式、戰報結構與前綴正確、內嵌 JS 通過 `node --check`。
2. **沙盒瀏覽器實機跑測**：1024×768 iPad 橫屏全關卡跑通至結算頁，親自檢視截圖確認排版與畫質無穿崩、資源 HTTP 200（無破圖、無 404 音檔）、無未捕獲 JS Console 報錯。
3. **開 PR 預覽連結與 Merge 後總庫同步**：
   - 開啟或更新 PR 後，於 PR 說明附上對應最新 Commit Hash 嘅零緩存 `raw.githack.com` 預覽連結，方便媽媽於 iPad 未 Merge 前直接試玩。
   - PR 正式 Merge 後，統一將最新完成進度、新檔名及新增之 `audio/` / `image/` 資產**追加更新至 `docs/en-master.md`**（嚴禁刪減任何歷史紀錄）。
4. **Skill 雙邊備份規則**：每次建立或更新雲端 Skill，同步輸出符合媽媽 Obsidian 標準格式的完整 `.md` 備份（含 YAML `title`/`name`/`description`/`type: skill`/`category`/`tags`/`updated`、速覽列、`## 🎯 核心重點`、`## 🔗 相關連結` 與實際改動明細）。
