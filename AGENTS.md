---
title: 《玲玲學習樂園》雲端工程代理施工守則
type: sop
category: 玲玲學習樂園
tags: [AGENTS, 施工守則, 全站規範, GitHub規範]
updated: 2026-12-18
---

# 《玲玲學習樂園》雲端工程代理施工守則 (AGENTS.md)

> 📅 最後更新：2026-12-18｜📌 來源：《玲玲學習樂園》全站共用工程規範（Antigravity 自動載入全局守則）

本倉庫為純靜態網頁幼兒教育平台（託管於 GitHub Pages，主要運行環境為 **iPad Safari 橫屏模式**）。所有進入本倉庫執行分析、修改或巡檢的 AI 代理，必須嚴格遵守以下全站共用核心守則：

---

## 🎯 核心重點

* **環境與語言**：全繁體中文（香港慣用語）輸出，所有操作指示對齊 iPad Safari 網頁版。
* **全倉 PR 防線**：所有倉庫改動——無論進度總庫（`docs/math-master.md`、`docs/cn-master.md`、`docs/en-master.md`）或網頁代碼（`*.html`、`*.js`、`*.css`）——**一律必須開新分支並建立 `Pull Request（合併請求）` 待維護者手動合併**，嚴禁直接推送 `main`，且總庫嚴禁刪減歷史。
* **分科隔離與防錯**：按當前任務**單科隔離，未經指示嚴禁跨科修改**，嚴禁修改或刪除任何舊單元網頁；嚴格執行共用檔防緩存 `?v=` 版本統一與 iPad 音頻防死鎖。

---

## 一、 溝通語言與操作環境規範
1. **語言強制要求**：所有對話回覆、修改計劃（Plan）、問題診斷及巡檢報告，一律使用**繁體中文（香港慣用語）**輸出。
2. **介面操作對照**：維護者完全使用 **iPad 網頁版介面**進行審核與操作，無電腦終端機環境。提及工具介面按鈕時，請保留原本英文名稱並於括號內附註中文意思（例如 `Pull Request（合併請求）`、`Merge pull request（合併請求）`）。
3. **修改前先出計劃**：涉及改動超過 3 個檔案或修改共用核心引擎前，必須先以條列式簡述修改範圍與預期影響，待確認後才執行寫入。
4. **跨專案個人守則連動**：所有對話與交付同時遵守帳號級技能 `yoyo-global-profile`（涵蓋 Yoyo 的 iPad 環境限制、廣東話平輩溝通風格、風險預警、私隱與代碼安全底線）；若本守則另有更嚴格的專案技術規範，以本守則為準。

---

## 二、 網站架構與核心檔案保護
1. **單檔自包含原則**：每個學習單元網頁（如各科 Day 練習頁或測驗頁）均為獨立自包含的單一 HTML 檔案（內嵌 CSS 與 JS，或引入共用引擎），切勿擅自將單頁代碼拆分成外部 `.css` 或 `.js` 檔案。
2. **核心共用引擎清單（高風險檔案）**：
   - `report-hub.js`：負責學習戰報數據上報至 Google Apps Script。**嚴禁**修改其上報欄位結構或破壞現有 API 接口。
   - `sticker-engine.js` / `stickers.html`：負責貼紙獎勵系統與本地／雲端進度同步。
   - `voice-engine.js`：負責全站語音播放與 Safari 音頻防死鎖封裝。
   - `math-engine.js`：負責數學互動組件渲染、點圖廣東話認名與講解暫停計時。
   - `cn-engine.js`：負責中文 AI 課堂與中文 3D 盲測闖關互動渲染、廣東話 TTS 語音池與戰報上報。
   - `en-engine.js`：負責英文闖關測驗與互動工作紙渲染、音頻調度與戰報上報。
3. **保護現有視覺風格**：保持既有幼兒友善配色、圓角卡片設計及大按鈕觸控區域（按鈕高度與間距需適合幼兒手指點擊）。

---

## 三、 防緩存版本號一致性鐵律 (Cache Busting)
1. **同步遞增原則**：凡修改任何共用 `.js` 或 `.css` 檔案（例如 `report-hub.js`、`sticker-engine.js`、`voice-engine.js`、`math-engine.js`、`cn-engine.js`、`en-engine.js`、`theme.css`）的內容，**必須**同步掃描全倉庫**凡引用該共用檔之 HTML 頁面**，將查詢參數版本號統一加一（例如將所有引用 `report-hub.js?v=4` 的頁面統一更新為 `report-hub.js?v=5`）。
2. **禁止遺漏引用頁**：凡引用同一共用腳本或樣式表的頁面，其 `?v=` 版本號必須保持一致，防止 iPad Safari 讀取舊版快取導致上報或互動失效（未引用該共用檔之早期舊單元網頁則切勿無故改動）。

---

## 四、 iPad Safari 專屬防錯鐵律
1. **音頻防死鎖機制**：
   - 嚴禁依賴頁面載入時自動播放（Autoplay）音頻。所有 `Audio()` 實例與語音播放必須綁定於明確的用戶觸控事件（如 `click` 或 `touchend`）內觸發，並具備防重複連點鎖（Debounce / 播放狀態檢查），避免快速連按導致 Safari 音頻通道死鎖。
2. **橫屏排版防走樣**：
   - 所有卡片網格（Grid / Flex）及摺疊溫習區（如 `溫習區：第X期` 展開條）必須明確設定外層容器寬度（如 `width: 100%`）與盒模型（`box-sizing: border-box`），嚴禁出現容器異常壓縮或按鈕文字被迫直排的情況。

---

## 五、 巡檢與修改交付標準
1. **修改後自檢清單**：每次提交代碼變更（Commit / PR）前，代理必須自動核對：
   - HTML 標籤是否完整閉合，無遺漏引號或語法錯誤。
   - 內部頁面跳轉連結、圖片與音頻檔案路徑（相對路徑大小寫）是否真實存在於倉庫中。
   - 凡引用同一共用引擎之頁面，其 `?v=` 版本號是否完全統一。
2. **全倉 PR 提交防線（防直接覆蓋 `main` 分支）**：
   - **進度總庫檔案（`docs/math-master.md`、`docs/cn-master.md`、`docs/en-master.md`）**：**一律必須由最新 `origin/main` 建立新分支並開啟 `Pull Request（合併請求）`**，嚴禁直接推送 `main` 分支，待維護者核對後手動合併入 `main`；同時**嚴禁刪減、精簡或覆蓋任何過往已完成的歷史紀錄**，只准在對應位置追加最新紀錄及更新進度摘要（若做冷熱分層歸檔，舊期紀錄須 100% 無損移入 `docs/archive/`）。
   - **網站網頁代碼（`*.html`、`*.js`、`*.css`）**：**必須先建立新分支並開啟 `Pull Request（合併請求）`**，嚴禁直接寫入或覆蓋 `main` 分支，須待維護者於 iPad Safari 預覽確認排版與語音正常後，方由維護者手動合併入 `main`。

---

## 六、 分科隔離與專屬工作流指引
所有科目任務均須嚴守**單科隔離**原則（未經維護者明確指示，嚴禁跨科讀取、修改或刪除其他科目檔案，亦嚴禁改動任何已畢業之舊單元網頁）：
1. **數學探索島（`math-day*.html`）**：遵循專屬技能 `lingling-math-quiz` 與同步鏡像規範 `docs/math-spec.md`，進度與 21 項微技能快照以 `docs/math-master.md` 為單一真相來源；`index.html` 只准改動 `#sec-math` 區塊。
2. **英文 AI 課堂（`en-unit*-day*.html`、`en-unit*.html`）、英文立體電子工作紙（`en-unit*-ws*.html`）與英文闖關測驗（`en-unit*-test*.html`）**：各自板塊嚴格隔離（互不修改對方檔案），分別遵循專屬技能 `lingling-en-class`、`lingling-en-worksheet` 與 `lingling-en-quiz`，共用底層規範 `docs/en-shared-standards.md` 與單一真相總庫 `docs/en-master.md`。
3. **魔法貼紙圖鑑（`stickers/`、`sticker-engine.js`、`stickers.html`）**：遵循專屬技能 `lingling-stickers`。
4. **中文 AI 課堂（`cn-p*-d*.html`）與中文闖關測驗（`cn-p*-test*.html`）**：各自板塊嚴格隔離（互不修改對方檔案），分別遵循專屬技能 `lingling-cn-class` 與 `lingling-cn-quiz`，共用底層規範 `docs/cn-shared-standards.md` 與動態總庫 `docs/cn-master.md`；每次出課／出題前必須先呈交方案並**停下等待媽媽明確回覆「OK」後，方可撰寫 HTML 及開立 `Pull Request（合併請求）`**。

---

## 🔗 相關連結

* [玲玲學習樂園首頁](https://yaoyaoou-create.github.io/Lingling-learning-/)
* [三科成長評估儀表板](https://yaoyaoou-create.github.io/Lingling-learning-/dashboard.html?v=4)
* [數學學習總庫（單一真相來源）](./docs/math-master.md)
* [數學測驗出題與出碼規範（Skill 同步鏡像）](./docs/math-spec.md)
* [英文學習總庫（單一真相來源）](./docs/en-master.md)
* [英文科共用底層規範（三駕馬車共用）](./docs/en-shared-standards.md)
* [中文學習總庫（中文 AI 課堂＋中文闖關測驗共用）](./docs/cn-master.md)
* [中文科共用底層規範（`lingling-cn-class`＋`lingling-cn-quiz` 共用）](./docs/cn-shared-standards.md)
