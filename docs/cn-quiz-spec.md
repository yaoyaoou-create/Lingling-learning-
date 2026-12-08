---
title: 中文 3D 魔法盲測闖關出題與自檢憲法
type: spec
category: 玲玲學習樂園
tags: [中文闖關測驗, 出題規範, 自檢紅線, cn-engine]
updated: 2026-12-08
---

# 🛡️ 中文 3D 魔法盲測闖關出題與自檢憲法 (`cn-pX-pX-testX.html`)

## 一、 審批關卡與工作流紀律（最高鐵律）
1. **事件觸發制**：僅當媽媽在對話中指定單元與 Test 編號時啟動（無需設定夜間定時任務）。
2. **第一步（讀取戰報＋擬定 5 關方案＋強制停下等批核）**：
   - 先讀取 Google Sheet《玲玲K2_每日學習戰報》中最新的中文紀錄（科目為 `中文闖關測驗` 或 `中文AI課堂`），同步更新 `docs/cn-quiz-master.md`（直接 Commit 至 `main`，嚴禁刪改過往紀錄）。
   - 讀取倉庫內現有範例（如 `cn-engine.js` 與 `cn-p5-p9-d6.html`）確認數據結構，嚴禁參照 2026-12-03 前建立的舊版 test HTML。
   - 向媽媽列出本測驗 5 關題目設計方案與微技能配置，**必須強制停下等待媽媽明確回覆「OK」或「批核」後，才可生成任何 HTML 代碼及開啟 Pull Request**。
3. **第二步（生成純數據網頁＋更新彈窗入口＋建 PR）**：
   - 獲批准後，建立新分支（如 `feat/cn-p5-p9-test1`）生成 `cn-pX-pX-testX.html` 並更新 `index.html` 的 `#sec-cn-quiz` 區塊，開啟一個 Pull Request，並在回覆中明確列出「只修改了哪幾個檔案」供媽媽檢查並 Merge。

## 二、 技術瘦身架構紅線（嚴禁重寫底層水電）
- 必須引入：`theme.css?v=3`、`report-hub.js?v=4`、`cn-engine.js?v=2`。
- `<body>` 僅放 `<div id="cnApp"></div>`，並於 `<script>` 呼叫 `window.LinglingCnEngine.init({ subject: '中文闖關測驗', enableShuffle: true, allLearnedWords: [...], stages: [...] })`。
- **嚴禁**在單頁 HTML 重寫廣東話 TTS 播音、`speakToken`、洗牌邏輯、煙花特效、錯題統計或 `LinglingReport.save` 上報函數（全部由 `cn-engine.js?v=2` 接管）。

## 三、 5 大盲測關卡結構與 K2 中文 12 項微技能代碼
- **Step 0 預習大廳**（`type: 'split_learn'`, `dotLabel: '預習'`）：本單元核心字詞 3D 字卡。
- **Level 1 魔法蛋 10 秒閃卡**（`type: 'flashcard'`, `dotLabel: '1.閃卡'`, `CN-REC-1` L1）：10 秒純文字無圖大聲讀。
- **Level 2 無圖聽音選字**（`type: 'listen_pick'`, `dotLabel: '2.聽音'`, `CN-LIS-1` L1 / `CN-LIS-2` L2）：純文字 3 選 1 / 4 選 1 盲聽，嚴格零劇透。
- **Level 3 雙字詞語小火車**（`type: 'word_train'`, `dotLabel: '3.火車'`, `CN-MOR-2` L1 / `CN-MOR-3` L2）：雙字構詞配對，自動從 `allLearnedWords` 抽取干擾字。
- **Level 4 4×4 語境尋寶**（`type: 'grid_hunt'`, `dotLabel: '4.尋寶'`, `CN-CTX-2` L2）：4×4 全字庫陣列尋寶（建議 4 題，防過長耗時）。
- **Level 5 句式積木重組**（`type: 'sentence_blocks'`, `dotLabel: '5.句式'`, `CN-SEN-1` L1 / `CN-SEN-2` L2）：零劇透聽句排積木，答對後揭曉完整句子。
- **標準微技能代碼表**：`CN-LIS-1`（單/雙字盲聽）、`CN-LIS-2`（多字詞/易混詞盲聽）、`CN-MOR-1`（部件拆字）、`CN-MOR-2`（雙字火車）、`CN-MOR-3`（跨單元合體字構詞）、`CN-SEN-1`（2–3塊短句重組）、`CN-SEN-2`（4塊以上長句重組）、`CN-REC-1`（10秒閃卡）、`CN-REC-2`（當週生字紅圈）、`CN-REC-3`（跨單元熟字紅圈）、`CN-CTX-1`（兒歌跟讀）、`CN-CTX-2`（兒歌接龍/4×4尋寶）。

## 四、 交貨前強制自檢紅線（開啟 PR 前必核）
1. **盲測零劇透**：`listen_pick` 與 `sentence_blocks` 的標題、提示字（`bannerText`、`promptZh`、`hint`、`hintZh`）絕對不可印出目標字詞或完整句子，只能由語音讀出，答對後才揭曉。
2. **防撞題**：相鄰兩題不可考同一個字詞或同一句子。
3. **`index.html` 彈窗黃金樣板**（僅限修改 `#sec-cn-quiz` 區塊及底部彈窗區，嚴禁觸碰 `#sec-cn-class` 課堂區、數學區或英文區）：
   - 入口卡片：`<a href="javascript:void(0)" onclick="openModal('modal-cn-pX')" class="unit-card card-cn-quiz"><span class="unit-card-icon">🌙</span><span class="unit-tag">單元闖關</span><h3 class="unit-name">單元名稱</h3><p class="unit-desc">點擊展開 Test 1-3 列表</p></a>`
   - 彈窗外殼（置於 `index.html` 底部 `<script>` 之前）：
     `<div id="modal-cn-pX" class="modal-overlay" onclick="closeModal('modal-cn-pX', event)"><div class="modal-content" style="border-color: #6EE7B7; border-bottom-color: #10B981;"><button class="modal-close" onclick="closeModal('modal-cn-pX')">×</button><h2 class="modal-title">🌙 單元闖關標題</h2><div class="modal-list"><a href="cn-pX-pX-test1.html?v=1" class="modal-item unlocked"><span class="text-xl mr-2">🏆</span> Test 1：測驗標題</a><a href="javascript:void(0)" class="modal-item locked"><span class="text-xl mr-2">🔒</span> Test 2：進階綜合盲測（預留）</a><a href="javascript:void(0)" class="modal-item locked"><span class="text-xl mr-2">🔒</span> Test 3：全單元錯字特訓（預留）</a></div></div></div>`
4. **代碼完整性**：檢查所有引號、括號閉合及 `</script></body></html>` 結尾完整無截斷。
