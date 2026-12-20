/**
 * 玲玲學習樂園 — 魔法貼紙圖鑑共用引擎 (sticker-engine.js v3.0)
 * 升級功能：
 * 1. 多季分冊架構（第 1 季永久保留於 stickers/，第 2 季起放 stickers/s2/、s3/...）
 * 2. 單科自動接力派發（某科儲滿第 1 季後，自動接力派發第 2 季新貼紙）
 * 3. 儲滿 10 張自動彈出「🎟️ 魔法許願券」彈窗（廣東話語音＋大圖示點菜＋自訂許願）
 * 4. 100% 向下相容 report-hub.js v3.1 與 AppsScript_v2.2（自動備份至 Google Drive「貼紙圖鑑備份」分頁）
 */
(function () {
  var CLOUD_API_URL = "https://script.google.com/macros/s/AKfycbwQ2ddWL9Fgq_cwA5F_WFp5dPQ-lr0mjQAga8rlSxX2jiVBBVn82xo9oR0TRkCQTchafA/exec";
  var STORAGE_KEY = "lingling_stickers_v2";

  // ==================== 多季貼紙資料庫 ====================
  // 註：新增第 2 季時，保留 s1 並在此陣列尾端加入 s2 物件即可（神秘貼紙 ID 維持以 mystery- 開頭以相容 AppsScript v2.2）
  var SEASONS = [
    {
      id: "s1",
      title: "第 1 季",
      subtitle: "夢幻初登場",
      folder: "stickers",
      themes: {
        cn: { name: "中文", themeName: "肉桂狗", icon: "☁️", color: "#0284C7", bg: "#E0F2FE", border: "#7DD3FC" },
        en: { name: "英文", themeName: "小馬寶莉", icon: "🦄", color: "#DB2777", bg: "#FCE7F3", border: "#F9A8D4" },
        math: { name: "數學", themeName: "小恐龍", icon: "🦕", color: "#059669", bg: "#D1FAE5", border: "#6EE7B7" },
        mystery: { name: "神秘盲盒", themeName: "庫洛米", icon: "🎁", color: "#7C3AED", bg: "#EDE9FE", border: "#C4B5FD" }
      },
      stickers: [
        // 中文：肉桂狗 (10)
        { id: "cn-1", subject: "cn", label: "飛天肉桂狗", img: "stickers/cn-1.png" },
        { id: "cn-2", subject: "cn", label: "睇書肉桂狗", img: "stickers/cn-2.png" },
        { id: "cn-3", subject: "cn", label: "食雪糕肉桂狗", img: "stickers/cn-3.png" },
        { id: "cn-4", subject: "cn", label: "星星肉桂狗", img: "stickers/cn-4.png" },
        { id: "cn-5", subject: "cn", label: "彩虹肉桂狗", img: "stickers/cn-5.png" },
        { id: "cn-6", subject: "cn", label: "畫畫肉桂狗", img: "stickers/cn-6.png" },
        { id: "cn-7", subject: "cn", label: "唱歌肉桂狗", img: "stickers/cn-7.png" },
        { id: "cn-8", subject: "cn", label: "派對肉桂狗", img: "stickers/cn-8.png" },
        { id: "cn-9", subject: "cn", label: "雲朵肉桂狗", img: "stickers/cn-9.png" },
        { id: "cn-10", subject: "cn", label: "皇冠肉桂狗", img: "stickers/cn-10.png" },
        // 英文：小馬寶莉 (10)
        { id: "en-1", subject: "en", label: "彩虹小馬", img: "stickers/en-1.png" },
        { id: "en-2", subject: "en", label: "紫悅公主", img: "stickers/en-2.png" },
        { id: "en-3", subject: "en", label: "碧琪派對馬", img: "stickers/en-3.png" },
        { id: "en-4", subject: "en", label: "柔柔小馬", img: "stickers/en-4.png" },
        { id: "en-5", subject: "en", label: "珍奇小馬", img: "stickers/en-5.png" },
        { id: "en-6", subject: "en", label: "蘋果嘉兒", img: "stickers/en-6.png" },
        { id: "en-7", subject: "en", label: "雲寶飛馬", img: "stickers/en-7.png" },
        { id: "en-8", subject: "en", label: "星光小馬", img: "stickers/en-8.png" },
        { id: "en-9", subject: "en", label: "魔法獨角馬", img: "stickers/en-9.png" },
        { id: "en-10", subject: "en", label: "月亮公主馬", img: "stickers/en-10.png" },
        // 數學：小恐龍 (10)
        { id: "math-1", subject: "math", label: "開心暴龍仔", img: "stickers/math-1.png" },
        { id: "math-2", subject: "math", label: "長頸小恐龍", img: "stickers/math-2.png" },
        { id: "math-3", subject: "math", label: "三角龍寶寶", img: "stickers/math-3.png" },
        { id: "math-4", subject: "math", label: "劍龍小博士", img: "stickers/math-4.png" },
        { id: "math-5", subject: "math", label: "飛天翼龍仔", img: "stickers/math-5.png" },
        { id: "math-6", subject: "math", label: "蛋殼小恐龍", img: "stickers/math-6.png" },
        { id: "math-7", subject: "math", label: "數數小恐龍", img: "stickers/math-7.png" },
        { id: "math-8", subject: "math", label: "踩滑板恐龍", img: "stickers/math-8.png" },
        { id: "math-9", subject: "math", label: "太空小恐龍", img: "stickers/math-9.png" },
        { id: "math-10", subject: "math", label: "冠軍金恐龍", img: "stickers/math-10.png" },
        // 神秘盲盒：庫洛米 (10)
        { id: "mystery-1", subject: "mystery", label: "魔法庫洛米", img: "stickers/mystery-1.png" },
        { id: "mystery-2", subject: "mystery", label: "蝴蝶結庫洛米", img: "stickers/mystery-2.png" },
        { id: "mystery-3", subject: "mystery", label: "甜品庫洛米", img: "stickers/mystery-3.png" },
        { id: "mystery-4", subject: "mystery", label: "星星庫洛米", img: "stickers/mystery-4.png" },
        { id: "mystery-5", subject: "mystery", label: "搖滾庫洛米", img: "stickers/mystery-5.png" },
        { id: "mystery-6", subject: "mystery", label: "公主庫洛米", img: "stickers/mystery-6.png" },
        { id: "mystery-7", subject: "mystery", label: "氣球庫洛米", img: "stickers/mystery-7.png" },
        { id: "mystery-8", subject: "mystery", label: "愛心庫洛米", img: "stickers/mystery-8.png" },
        { id: "mystery-9", subject: "mystery", label: "彩虹庫洛米", img: "stickers/mystery-9.png" },
        { id: "mystery-10", subject: "mystery", label: "閃耀女王庫洛米", img: "stickers/mystery-10.png" }
      ]
    },
    {
      id: "s2",
      title: "第 2 季",
      subtitle: "童話夢幻季",
      folder: "stickers/s2",
      themes: {
        cn: { name: "中文", themeName: "Hello Kitty", icon: "🎀", color: "#E11D48", bg: "#FFE4E6", border: "#FDA4AF" },
        en: { name: "英文", themeName: "美樂蒂", icon: "🌸", color: "#DB2777", bg: "#FCE7F3", border: "#F9A8D4" },
        math: { name: "數學", themeName: "夢幻獨角獸", icon: "🦄", color: "#7C3AED", bg: "#F3E8FF", border: "#C4B5FD" }
      },
      stickers: [
        // 中文：Hello Kitty (10)
        { id: "cn-s2-1", subject: "cn", label: "睇書凱蒂貓", img: "stickers/s2/cn-1.png" },
        { id: "cn-s2-2", subject: "cn", label: "士多啤梨凱蒂貓", img: "stickers/s2/cn-2.png" },
        { id: "cn-s2-3", subject: "cn", label: "寫字凱蒂貓", img: "stickers/s2/cn-3.png" },
        { id: "cn-s2-4", subject: "cn", label: "氣球凱蒂貓", img: "stickers/s2/cn-4.png" },
        { id: "cn-s2-5", subject: "cn", label: "蛋糕凱蒂貓", img: "stickers/s2/cn-5.png" },
        { id: "cn-s2-6", subject: "cn", label: "唱歌凱蒂貓", img: "stickers/s2/cn-6.png" },
        { id: "cn-s2-7", subject: "cn", label: "雪糕凱蒂貓", img: "stickers/s2/cn-7.png" },
        { id: "cn-s2-8", subject: "cn", label: "彩虹凱蒂貓", img: "stickers/s2/cn-8.png" },
        { id: "cn-s2-9", subject: "cn", label: "畫畫凱蒂貓", img: "stickers/s2/cn-9.png" },
        { id: "cn-s2-10", subject: "cn", label: "皇冠公主凱蒂貓", img: "stickers/s2/cn-10.png" },
        // 英文：美樂蒂 Melody (10)
        { id: "en-s2-1", subject: "en", label: "花花美樂蒂", img: "stickers/s2/en-1.png" },
        { id: "en-s2-2", subject: "en", label: "睇書美樂蒂", img: "stickers/s2/en-2.png" },
        { id: "en-s2-3", subject: "en", label: "冬甩美樂蒂", img: "stickers/s2/en-3.png" },
        { id: "en-s2-4", subject: "en", label: "愛心美樂蒂", img: "stickers/s2/en-4.png" },
        { id: "en-s2-5", subject: "en", label: "彈結他美樂蒂", img: "stickers/s2/en-5.png" },
        { id: "en-s2-6", subject: "en", label: "氣球美樂蒂", img: "stickers/s2/en-6.png" },
        { id: "en-s2-7", subject: "en", label: "雪糕美樂蒂", img: "stickers/s2/en-7.png" },
        { id: "en-s2-8", subject: "en", label: "茶會美樂蒂", img: "stickers/s2/en-8.png" },
        { id: "en-s2-9", subject: "en", label: "彩虹美樂蒂", img: "stickers/s2/en-9.png" },
        { id: "en-s2-10", subject: "en", label: "皇冠公主美樂蒂", img: "stickers/s2/en-10.png" },
        // 數學：夢幻獨角獸 (10)
        { id: "math-s2-1", subject: "math", label: "飛天獨角獸", img: "stickers/s2/math-1.png" },
        { id: "math-s2-2", subject: "math", label: "星星獨角獸", img: "stickers/s2/math-2.png" },
        { id: "math-s2-3", subject: "math", label: "彩虹獨角獸", img: "stickers/s2/math-3.png" },
        { id: "math-s2-4", subject: "math", label: "雪糕獨角獸", img: "stickers/s2/math-4.png" },
        { id: "math-s2-5", subject: "math", label: "數數獨角獸", img: "stickers/s2/math-5.png" },
        { id: "math-s2-6", subject: "math", label: "雲朵獨角獸", img: "stickers/s2/math-6.png" },
        { id: "math-s2-7", subject: "math", label: "月亮獨角獸", img: "stickers/s2/math-7.png" },
        { id: "math-s2-8", subject: "math", label: "氣球獨角獸", img: "stickers/s2/math-8.png" },
        { id: "math-s2-9", subject: "math", label: "蛋糕獨角獸", img: "stickers/s2/math-9.png" },
        { id: "math-s2-10", subject: "math", label: "皇冠公主獨角獸", img: "stickers/s2/math-10.png" }
      ]
    },
    {
      id: "s3",
      title: "第 3 季",
      subtitle: "可愛好朋友季",
      folder: "stickers/s3",
      themes: {
        cn: { name: "中文", themeName: "布丁狗", icon: "🍮", color: "#B45309", bg: "#FEF3C7", border: "#FCD34D" },
        en: { name: "英文", themeName: "Chiikawa", icon: "🐹", color: "#DB2777", bg: "#FCE7F3", border: "#F9A8D4" },
        math: { name: "數學", themeName: "冰雪奇緣 Frozen", icon: "❄️", color: "#0284C7", bg: "#E0F2FE", border: "#7DD3FC" },
        mystery: { name: "神秘盲盒", themeName: "夢幻公主", icon: "👑", color: "#9333EA", bg: "#FAF5FF", border: "#D8B4FE" }
      },
      stickers: [
        // 中文：布丁狗 (10)
        { id: "cn-s3-1", subject: "cn", label: "睇書布丁狗", img: "stickers/s3/cn-1.png" },
        { id: "cn-s3-2", subject: "cn", label: "焦糖布丁狗", img: "stickers/s3/cn-2.png" },
        { id: "cn-s3-3", subject: "cn", label: "寫字布丁狗", img: "stickers/s3/cn-3.png" },
        { id: "cn-s3-4", subject: "cn", label: "雪糕布丁狗", img: "stickers/s3/cn-4.png" },
        { id: "cn-s3-5", subject: "cn", label: "氣球布丁狗", img: "stickers/s3/cn-5.png" },
        { id: "cn-s3-6", subject: "cn", label: "唱歌布丁狗", img: "stickers/s3/cn-6.png" },
        { id: "cn-s3-7", subject: "cn", label: "士多啤梨布丁狗", img: "stickers/s3/cn-7.png" },
        { id: "cn-s3-8", subject: "cn", label: "畫畫布丁狗", img: "stickers/s3/cn-8.png" },
        { id: "cn-s3-9", subject: "cn", label: "星星布丁狗", img: "stickers/s3/cn-9.png" },
        { id: "cn-s3-10", subject: "cn", label: "皇冠布丁狗", img: "stickers/s3/cn-10.png" },
        // 英文：Chiikawa 全員大集合 (10)
        { id: "en-s3-1", subject: "en", label: "開心吉伊", img: "stickers/s3/en-1.png" },
        { id: "en-s3-2", subject: "en", label: "唱歌小八貓", img: "stickers/s3/en-2.png" },
        { id: "en-s3-3", subject: "en", label: "精靈兔兔", img: "stickers/s3/en-3.png" },
        { id: "en-s3-4", subject: "en", label: "撒嬌飛鼠", img: "stickers/s3/en-4.png" },
        { id: "en-s3-5", subject: "en", label: "暖茶栗子饅頭", img: "stickers/s3/en-5.png" },
        { id: "en-s3-6", subject: "en", label: "勇敢海獺師傅", img: "stickers/s3/en-6.png" },
        { id: "en-s3-7", subject: "en", label: "勤力獅薩", img: "stickers/s3/en-7.png" },
        { id: "en-s3-8", subject: "en", label: "睇書古本屋", img: "stickers/s3/en-8.png" },
        { id: "en-s3-9", subject: "en", label: "溫柔盔甲先生", img: "stickers/s3/en-9.png" },
        { id: "en-s3-10", subject: "en", label: "皇冠好朋友", img: "stickers/s3/en-10.png" },
        // 數學：冰雪奇緣 Frozen (10)
        { id: "math-s3-1", subject: "math", label: "魔法愛莎", img: "stickers/s3/math-1.png" },
        { id: "math-s3-2", subject: "math", label: "雪花愛莎", img: "stickers/s3/math-2.png" },
        { id: "math-s3-3", subject: "math", label: "開朗安娜", img: "stickers/s3/math-3.png" },
        { id: "math-s3-4", subject: "math", label: "暖茶安娜", img: "stickers/s3/math-4.png" },
        { id: "math-s3-5", subject: "math", label: "開心雪寶", img: "stickers/s3/math-5.png" },
        { id: "math-s3-6", subject: "math", label: "雪糕雪寶", img: "stickers/s3/math-6.png" },
        { id: "math-s3-7", subject: "math", label: "紅蘿蔔斯特", img: "stickers/s3/math-7.png" },
        { id: "math-s3-8", subject: "math", label: "彈琴基斯托夫", img: "stickers/s3/math-8.png" },
        { id: "math-s3-9", subject: "math", label: "火精靈布魯尼", img: "stickers/s3/math-9.png" },
        { id: "math-s3-10", subject: "math", label: "冰雪好朋友", img: "stickers/s3/math-10.png" },
        // 神秘盲盒：夢幻公主 (10，由第 2 季無損搬入，沿用原 ID 與路徑確保雲端 100% 相容)
        { id: "mystery-s2-1", subject: "mystery", label: "玫瑰公主", img: "stickers/s2/mystery-1.png" },
        { id: "mystery-s2-2", subject: "mystery", label: "冰雪公主", img: "stickers/s2/mystery-2.png" },
        { id: "mystery-s2-3", subject: "mystery", label: "人魚公主", img: "stickers/s2/mystery-3.png" },
        { id: "mystery-s2-4", subject: "mystery", label: "星月公主", img: "stickers/s2/mystery-4.png" },
        { id: "mystery-s2-5", subject: "mystery", label: "陽光公主", img: "stickers/s2/mystery-5.png" },
        { id: "mystery-s2-6", subject: "mystery", label: "蝴蝶公主", img: "stickers/s2/mystery-6.png" },
        { id: "mystery-s2-7", subject: "mystery", label: "糖果公主", img: "stickers/s2/mystery-7.png" },
        { id: "mystery-s2-8", subject: "mystery", label: "天鵝公主", img: "stickers/s2/mystery-8.png" },
        { id: "mystery-s2-9", subject: "mystery", label: "彩虹公主", img: "stickers/s2/mystery-9.png" },
        { id: "mystery-s2-10", subject: "mystery", label: "水晶女王公主", img: "stickers/s2/mystery-10.png" }
      ]
    }
  ];

  // 魔法許願券預設熱門公仔靈感（全新 6 款未畫過主題）
  var WISH_PRESETS = [
    { emoji: "🦊", name: "Duffy 與好友", bg: "#FCE7F3", border: "#F472B6", color: "#BE185D" },
    { emoji: "🐻", name: "角落生物", bg: "#FEF3C7", border: "#FBBF24", color: "#B45309" },
    { emoji: "🎀", name: "雙子星 Little Twin Stars", bg: "#F3E8FF", border: "#C084FC", color: "#7E22CE" },
    { emoji: "🐾", name: "帕恰狗", bg: "#E0F2FE", border: "#38BDF8", color: "#0369A1" },
    { emoji: "🐶", name: "汪汪隊", bg: "#FFE4E6", border: "#FB7185", color: "#BE123C" },
    { emoji: "⚡", name: "比卡超精靈", bg: "#FEF9C3", border: "#EAB308", color: "#854D0E" }
  ];

  var SUBJECT_LABELS = {
    cn: "中文",
    en: "英文",
    math: "數學",
    mystery: "神秘盲盒"
  };

  function formatNow() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
           p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  function getLocalToday() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function defaultState() {
    return {
      unlocked: [],
      pendingMysteryBoxes: 0,
      mysteryMilestones: 0,
      rewardedLessons: {},
      dailySubjectRewarded: {},
      wishes: [],
      wishTriggeredKeys: {},
      updatedAt: ""
    };
  }

  function normalizeState(raw) {
    var base = defaultState();
    if (!raw || typeof raw !== "object") return base;
    if (Array.isArray(raw.unlocked)) {
      var seen = {};
      raw.unlocked.forEach(function (id) {
        var s = String(id || "").trim();
        if (s && !seen[s]) {
          seen[s] = true;
          base.unlocked.push(s);
        }
      });
    }
    base.pendingMysteryBoxes = Math.max(0, Number(raw.pendingMysteryBoxes) || 0);
    base.mysteryMilestones = Math.max(0, Number(raw.mysteryMilestones) || 0);
    if (raw.rewardedLessons && typeof raw.rewardedLessons === "object") {
      base.rewardedLessons = Object.assign({}, raw.rewardedLessons);
    }
    if (raw.dailySubjectRewarded && typeof raw.dailySubjectRewarded === "object") {
      base.dailySubjectRewarded = Object.assign({}, raw.dailySubjectRewarded);
    }
    if (Array.isArray(raw.wishes)) {
      base.wishes = raw.wishes.slice();
    }
    if (raw.wishTriggeredKeys && typeof raw.wishTriggeredKeys === "object") {
      base.wishTriggeredKeys = Object.assign({}, raw.wishTriggeredKeys);
    }
    base.updatedAt = String(raw.updatedAt || "");
    if (raw.resetAt) base.resetAt = String(raw.resetAt);
    return base;
  }

  function getState() {
    try {
      var str = localStorage.getItem(STORAGE_KEY);
      return normalizeState(str ? JSON.parse(str) : null);
    } catch (e) {
      return defaultState();
    }
  }

  function saveLocalState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function saveToCloud(state) {
    if (!CLOUD_API_URL || CLOUD_API_URL.indexOf("https://script.google.com/") !== 0) {
      return Promise.resolve({ ok: false, offline: true });
    }
    return fetch(CLOUD_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "saveStickers", state: state })
    })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false }; });
  }

  function saveState(state, skipCloud) {
    state.updatedAt = formatNow();
    saveLocalState(state);
    if (!skipCloud) {
      saveToCloud(state);
    }
    return state;
  }

  function mergeStates(localSt, cloudSt) {
    if (!cloudSt) return localSt;
    // 若雲端執行過清空重來且時間較新，以雲端為準
    if (cloudSt.resetAt && (!localSt.updatedAt || cloudSt.resetAt >= localSt.updatedAt)) {
      return cloudSt;
    }
    if (localSt.resetAt && (!cloudSt.updatedAt || localSt.resetAt >= cloudSt.updatedAt)) {
      return localSt;
    }

    var merged = defaultState();
    var seen = {};
    (cloudSt.unlocked || []).concat(localSt.unlocked || []).forEach(function (id) {
      if (id && !seen[id]) {
        seen[id] = true;
        merged.unlocked.push(id);
      }
    });

    // 盲盒里程碑底線校正：取 Math.min(應得數, 已拆數)，防止雲端漏記重派亦唔倒扣舊債
    var mergedNormal = countNormalUnlocked(merged);
    var mergedMystery = countMysteryUnlocked(merged);
    var milestoneFloor = Math.min(Math.floor(mergedNormal / 9), mergedMystery);
    merged.mysteryMilestones = Math.max(
      localSt.mysteryMilestones || 0,
      cloudSt.mysteryMilestones || 0,
      milestoneFloor
    );

    // 待拆盲盒數：改以 updatedAt 較新一方為準（同時間以已拆盲盒數較多一方為準），避免拆完復活且保留家長按鈕送出的盲盒
    var localTime = String(localSt.updatedAt || "");
    var cloudTime = String(cloudSt.updatedAt || "");
    if (localTime > cloudTime) {
      merged.pendingMysteryBoxes = localSt.pendingMysteryBoxes || 0;
    } else if (cloudTime > localTime) {
      merged.pendingMysteryBoxes = cloudSt.pendingMysteryBoxes || 0;
    } else {
      var localMys = countMysteryUnlocked(localSt);
      var cloudMys = countMysteryUnlocked(cloudSt);
      if (localMys > cloudMys) {
        merged.pendingMysteryBoxes = localSt.pendingMysteryBoxes || 0;
      } else if (cloudMys > localMys) {
        merged.pendingMysteryBoxes = cloudSt.pendingMysteryBoxes || 0;
      } else {
        merged.pendingMysteryBoxes = Math.min(localSt.pendingMysteryBoxes || 0, cloudSt.pendingMysteryBoxes || 0);
      }
    }

    merged.rewardedLessons = Object.assign({}, cloudSt.rewardedLessons || {}, localSt.rewardedLessons || {});
    merged.dailySubjectRewarded = Object.assign({}, cloudSt.dailySubjectRewarded || {}, localSt.dailySubjectRewarded || {});
    merged.wishTriggeredKeys = Object.assign({}, cloudSt.wishTriggeredKeys || {}, localSt.wishTriggeredKeys || {});

    // 合併許願單（以 id 去重，保留較新狀態）
    var wishMap = {};
    (cloudSt.wishes || []).concat(localSt.wishes || []).forEach(function (w) {
      if (w && w.id) {
        if (!wishMap[w.id] || w.fulfilled) wishMap[w.id] = w;
      }
    });
    merged.wishes = Object.keys(wishMap).map(function (k) { return wishMap[k]; });
    merged.wishes.sort(function (a, b) { return String(b.time || "").localeCompare(String(a.time || "")); });

    merged.updatedAt = (localTime >= cloudTime) ? localTime : cloudTime;
    return merged;
  }

  function fetchCloudJsonp() {
    return new Promise(function (resolve) {
      var cbName = "llStickerCb_" + Math.floor(Math.random() * 100000);
      var sc = document.createElement("script");
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        cleanup();
        resolve({ ok: false });
      }, 6500);

      function cleanup() {
        clearTimeout(timer);
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (sc.parentNode) sc.parentNode.removeChild(sc);
      }

      window[cbName] = function (data) {
        if (done) return;
        done = true;
        cleanup();
        resolve(data || { ok: false });
      };
      sc.onerror = function () {
        if (done) return;
        done = true;
        cleanup();
        resolve({ ok: false });
      };
      sc.src = CLOUD_API_URL + "?mode=stickers&t=" + Date.now() + "&callback=" + cbName;
      document.body.appendChild(sc);
    });
  }

  function syncFromCloud() {
    var localSt = getState();
    if (!CLOUD_API_URL || CLOUD_API_URL.indexOf("https://script.google.com/") !== 0) {
      return Promise.resolve({ source: "local", state: localSt });
    }
    return fetch(CLOUD_API_URL + "?mode=stickers&t=" + Date.now())
      .then(function (r) { return r.json(); })
      .catch(function () { return fetchCloudJsonp(); })
      .then(function (data) {
        if (data && data.ok && data.mode === "stickers") {
          var cloudSt = data.state ? normalizeState(data.state) : null;
          var merged = mergeStates(localSt, cloudSt);
          saveLocalState(merged);
          // 若本機有雲端未有嘅新紀錄，順手補傳一次
          var localDailyCount = Object.keys(merged.dailySubjectRewarded || {}).length;
          var cloudDailyCount = cloudSt ? Object.keys(cloudSt.dailySubjectRewarded || {}).length : 0;
          if (cloudSt && (merged.unlocked.length > cloudSt.unlocked.length || merged.wishes.length > cloudSt.wishes.length || localDailyCount > cloudDailyCount)) {
            saveToCloud(merged);
          } else if (!cloudSt && (merged.unlocked.length > 0 || merged.wishes.length > 0)) {
            saveToCloud(merged);
          }
          return { source: "cloud", state: merged, updatedAt: data.updated_at || merged.updatedAt };
        }
        return { source: "local", state: localSt };
      })
      .catch(function () {
        return { source: "local", state: localSt };
      });
  }

  // ==================== 查詢與輔助函式 ====================
  function getAllStickers() {
    var list = [];
    SEASONS.forEach(function (season) {
      season.stickers.forEach(function (st) {
        list.push(Object.assign({ seasonId: season.id, seasonTitle: season.title }, st));
      });
    });
    return list;
  }

  function getSeasonById(seasonId) {
    for (var i = 0; i < SEASONS.length; i++) {
      if (SEASONS[i].id === seasonId) return SEASONS[i];
    }
    return SEASONS[0];
  }

  function findStickerById(id) {
    var all = getAllStickers();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    return null;
  }

  function countNormalUnlocked(state) {
    var count = 0;
    (state.unlocked || []).forEach(function (id) {
      if (String(id).indexOf("mystery-") !== 0) count++;
    });
    return count;
  }

  function countMysteryUnlocked(state) {
    var count = 0;
    (state.unlocked || []).forEach(function (id) {
      if (String(id).indexOf("mystery-") === 0) count++;
    });
    return count;
  }

  function isSubjectCompleteInSeason(state, seasonId, subjCode) {
    var season = getSeasonById(seasonId);
    var items = season.stickers.filter(function (s) { return s.subject === subjCode; });
    if (!items.length) return false;
    return items.every(function (s) { return state.unlocked.indexOf(s.id) !== -1; });
  }

  function isSeasonComplete(state, seasonId) {
    var season = getSeasonById(seasonId);
    return season.stickers.every(function (s) { return state.unlocked.indexOf(s.id) !== -1; });
  }

  // 單科自動接力：由第 1 季起搵第一個仲有未解鎖貼紙嘅季度
  function pickNextLockedSticker(state, subjCode) {
    for (var i = 0; i < SEASONS.length; i++) {
      var season = SEASONS[i];
      var locked = season.stickers.filter(function (s) {
        return s.subject === subjCode && state.unlocked.indexOf(s.id) === -1;
      });
      if (locked.length > 0) {
        var picked = locked[Math.floor(Math.random() * locked.length)];
        return { sticker: picked, season: season };
      }
    }
    return null;
  }

  // 取得指定科目最後一個有貼紙嘅季度（支援單科先行開新季時，其餘科目儲滿舊季仍可觸發許願券）
  function getLatestSeasonForSubject(subjCode) {
    for (var i = SEASONS.length - 1; i >= 0; i--) {
      var hasSubj = SEASONS[i].stickers.some(function (s) { return s.subject === subjCode; });
      if (hasSubj) return SEASONS[i];
    }
    return SEASONS[SEASONS.length - 1];
  }

  // 檢查是否剛儲滿該科最新一季（10/10）而觸發魔法許願券
  function checkNewWishEligibility(state, seasonId, subjCode) {
    if (subjCode === "mystery") return false;
    var latestSeason = getLatestSeasonForSubject(subjCode);
    if (seasonId !== latestSeason.id) return false;
    if (!isSubjectCompleteInSeason(state, seasonId, subjCode)) return false;
    var key = seasonId + "|" + subjCode;
    return !state.wishTriggeredKeys[key];
  }

  // ==================== 廣東話語音 ====================
  function speakCantonese(text) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text || ""));
      u.lang = "zh-HK";
      u.rate = 0.95;
      var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      var hk = voices.find(function (v) { return /zh[-_]?hk/i.test(v.lang); });
      if (hk) u.voice = hk;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ==================== 共用彈窗樣式注入 ====================
  function injectModalStyles() {
    if (document.getElementById("ll-sticker-engine-css")) return;
    var style = document.createElement("style");
    style.id = "ll-sticker-engine-css";
    style.textContent = [
      ".ll-st-overlay{position:fixed;inset:0;background:rgba(15,23,42,0.72);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;font-family:-apple-system,BlinkMacSystemFont,'PingFang HK','Microsoft JhengHei',sans-serif;touch-action:manipulation;}",
      ".ll-st-card{background:linear-gradient(180deg,#FFFDF7 0%,#FFF7E6 100%);width:100%;max-width:440px;border-radius:30px;padding:24px 20px;border:5px solid #FBBF24;border-bottom-width:11px;border-bottom-color:#D97706;text-align:center;position:relative;box-shadow:0 20px 50px rgba(0,0,0,0.3);animation:llStPop .38s cubic-bezier(.34,1.56,.64,1);max-height:92vh;overflow-y:auto;}",
      ".ll-st-card.wish-card{background:linear-gradient(180deg,#FFF5FA 0%,#FEF3C7 100%);border-color:#F472B6;border-bottom-color:#DB2777;max-width:500px;}",
      "@keyframes llStPop{0%{transform:scale(.65);opacity:0}100%{transform:scale(1);opacity:1}}",
      "@keyframes llStFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}",
      ".ll-st-badge{display:inline-block;background:#FEF3C7;color:#B45309;border:2px solid #F59E0B;border-radius:999px;padding:4px 14px;font-size:13px;font-weight:900;margin-bottom:8px;}",
      ".ll-st-title{margin:0 0 6px;font-size:24px;font-weight:900;color:#92400E;}",
      ".ll-st-sub{margin:0 0 14px;font-size:15px;font-weight:700;color:#64748B;line-height:1.45;}",
      ".ll-st-img-wrap{width:170px;height:170px;margin:8px auto 12px;border-radius:26px;background:radial-gradient(circle,#FFFFFF 35%,#FEF3C7 100%);border:4px dashed #FCD34D;display:flex;align-items:center;justify-content:center;padding:10px;}",
      ".ll-st-img-wrap img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,0.16));animation:llStFloat 2.4s ease-in-out infinite;}",
      ".ll-st-name{font-size:21px;font-weight:900;color:#1E293B;margin-bottom:14px;}",
      ".ll-st-bonus{background:#EDE9FE;color:#6D28D9;border:2px solid #C4B5FD;border-radius:16px;padding:10px 12px;font-size:14px;font-weight:900;margin-bottom:14px;}",
      ".ll-st-btns{display:flex;flex-direction:column;gap:10px;}",
      ".ll-st-btn{width:100%;border:none;border-radius:18px;padding:13px 16px;font-size:17px;font-weight:900;cursor:pointer;font-family:inherit;border-bottom:5px solid rgba(0,0,0,0.18);touch-action:manipulation;text-decoration:none;display:inline-block;box-sizing:border-box;}",
      ".ll-st-btn:active{transform:translateY(3px);border-bottom-width:2px;}",
      ".ll-st-btn-primary{background:linear-gradient(135deg,#F59E0B,#F97316);color:#fff;}",
      ".ll-st-btn-pink{background:linear-gradient(135deg,#EC4899,#F43F5E);color:#fff;}",
      ".ll-st-btn-secondary{background:#EEF2FF;color:#4338CA;border:2px solid #C7D2FE;border-bottom-width:5px;}",
      ".ll-wish-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0;}",
      ".ll-wish-opt{border-radius:18px;padding:12px 8px;border:3px solid #F9A8D4;border-bottom-width:6px;font-weight:900;font-size:15px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;touch-action:manipulation;font-family:inherit;}",
      ".ll-wish-opt:active{transform:translateY(3px);border-bottom-width:3px;}",
      ".ll-wish-emoji{font-size:32px;line-height:1.1;}",
      ".ll-wish-custom-box{margin-top:10px;background:#fff;border:3px dashed #F472B6;border-radius:18px;padding:12px;display:none;}",
      ".ll-wish-custom-box.show{display:block;}",
      ".ll-wish-input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:2px solid #CBD5E1;font-size:16px;font-weight:700;margin-bottom:8px;font-family:inherit;}",
      ".ll-wish-stamp{display:inline-block;border:4px solid #EC4899;color:#BE185D;background:#FFF1F2;border-radius:18px;padding:10px 18px;font-size:20px;font-weight:900;transform:rotate(-4deg);margin:14px 0;box-shadow:0 6px 14px rgba(236,72,153,0.2);}"
    ].join("");
    document.head.appendChild(style);
  }

  function showRewardModal(opts) {
    injectModalStyles();
    var old = document.getElementById("ll-st-reward-modal");
    if (old) old.remove();

    var sticker = opts.sticker;
    var season = opts.season;
    var unlockedBox = opts.unlockedBox;
    var triggerWish = opts.triggerWish;
    var onClose = opts.onClose;
    var subjTheme = season.themes[sticker.subject] || { name: "貼紙", icon: "✨" };

    var overlay = document.createElement("div");
    overlay.id = "ll-st-reward-modal";
    overlay.className = "ll-st-overlay";
    overlay.innerHTML = [
      '<div class="ll-st-card">',
      '  <div class="ll-st-badge">' + season.title + ' · ' + subjTheme.icon + ' ' + subjTheme.name + '</div>',
      '  <h2 class="ll-st-title">🎉 恭喜獲得新貼紙！</h2>',
      '  <div class="ll-st-img-wrap"><img src="' + sticker.img + '" alt="' + sticker.label + '"></div>',
      '  <div class="ll-st-name">✨ ' + sticker.label + ' ✨</div>',
      unlockedBox ? '<div class="ll-st-bonus">🎁 嘩！儲滿 9 張貼紙，額外送你 1 個神秘盲盒！</div>' : '',
      triggerWish ? '<div class="ll-st-bonus" style="background:#FCE7F3;color:#BE185D;border-color:#F9A8D4;">🎟️ 嘩！' + subjTheme.name + ' 儲滿 10 張啦！仲有一張「魔法許願券」等緊你！</div>' : '',
      '  <div class="ll-st-btns">',
      '    <button type="button" id="ll-st-ok-btn" class="ll-st-btn ll-st-btn-primary">' + (triggerWish ? '🎟️ 即刻拆開魔法許願券！' : '✨ 貼落貼紙簿！') + '</button>',
      '    <a href="stickers.html?v=7" class="ll-st-btn ll-st-btn-secondary">📖 去睇我的魔法貼紙圖鑑</a>',
      '  </div>',
      '</div>'
    ].join("");
    document.body.appendChild(overlay);

    var speech = "嘩！恭喜玲玲獲得新貼紙，" + sticker.label + "！";
    if (unlockedBox) speech += "仲額外獲得一個神秘盲盒呀！";
    if (triggerWish) speech += "而且" + subjTheme.name + "儲滿十張啦，你得到一張魔法許願券呀！";
    speakCantonese(speech);

    document.getElementById("ll-st-ok-btn").addEventListener("click", function () {
      overlay.remove();
      if (triggerWish) {
        openWishModal(sticker.subject, season.id, false, onClose);
      } else if (typeof onClose === "function") {
        onClose();
      }
    });
  }

  // ==================== 🎟️ 魔法許願券彈窗 ====================
  function openWishModal(subjCode, seasonId, isPreview, onDone) {
    injectModalStyles();
    var old = document.getElementById("ll-st-wish-modal");
    if (old) old.remove();

    var subjName = SUBJECT_LABELS[subjCode] || "今次";
    var season = getSeasonById(seasonId || SEASONS[SEASONS.length - 1].id);

    var overlay = document.createElement("div");
    overlay.id = "ll-st-wish-modal";
    overlay.className = "ll-st-overlay";

    var gridHtml = WISH_PRESETS.map(function (p, idx) {
      return '<button type="button" class="ll-wish-opt" data-idx="' + idx + '" style="background:' + p.bg + ';border-color:' + p.border + ';color:' + p.color + ';">' +
        '<span class="ll-wish-emoji">' + p.emoji + '</span><span>' + p.name + '</span></button>';
    }).join("");

    overlay.innerHTML = [
      '<div class="ll-st-card wish-card" id="ll-wish-card-body">',
      '  <div class="ll-st-badge" style="background:#FCE7F3;color:#BE185D;border-color:#F472B6;">🎟️ 隱藏大獎 · 魔法許願券' + (isPreview ? '（家長預覽）' : '') + '</div>',
      '  <h2 class="ll-st-title" style="color:#BE185D;">👑 ' + subjName + '儲滿 10 張貼紙啦！</h2>',
      '  <p class="ll-st-sub">玲玲好叻呀！下一季嘅<strong>' + subjName + '貼紙</strong>，你想魔法師幫你畫咩公仔呢？</p>',
      '  <div class="ll-wish-grid">' + gridHtml + '</div>',
      '  <div class="ll-st-btns">',
      '    <button type="button" id="ll-wish-custom-toggle" class="ll-st-btn ll-st-btn-pink">🎤 話畀媽媽聽我想畫其他公仔</button>',
      '    <div class="ll-wish-custom-box" id="ll-wish-custom-box">',
      '      <input type="text" id="ll-wish-custom-input" class="ll-wish-input" placeholder="例如：汪汪隊、佩佩豬、玉桂狗朋友...">',
      '      <button type="button" id="ll-wish-custom-submit" class="ll-st-btn ll-st-btn-primary">✨ 送出我的特別願望</button>',
      '    </div>',
      '    <button type="button" id="ll-wish-later" class="ll-st-btn ll-st-btn-secondary" style="font-size:14px;padding:10px;">遲啲再諗（稍後可喺貼紙簿打開）</button>',
      '  </div>',
      '</div>'
    ].join("");
    document.body.appendChild(overlay);

    speakCantonese("嘩！玲玲好叻呀，" + subjName + "儲滿十張貼紙啦！你獲得一張魔法許願券，快啲揀下或者話畀媽媽聽，下一季你想畫咩公仔啦！");

    function finishWish(themeName, emoji) {
      if (!isPreview) {
        var st = getState();
        st.wishTriggeredKeys[season.id + "|" + subjCode] = true;
        st.wishes.unshift({
          id: "wish-" + Date.now(),
          seasonId: season.id,
          subject: subjCode,
          subjectName: subjName,
          theme: themeName,
          emoji: emoji || "🌟",
          time: formatNow(),
          fulfilled: false
        });
        saveState(st);
      }

      var card = document.getElementById("ll-wish-card-body");
      card.innerHTML = [
        '<div class="ll-st-badge" style="background:#FCE7F3;color:#BE185D;border-color:#F472B6;">🎟️ 魔法許願券</div>',
        '<div style="font-size:56px;margin:6px 0;">' + (emoji || "🌟") + '</div>',
        '<h2 class="ll-st-title" style="color:#BE185D;">收到你的願望啦！</h2>',
        '<div class="ll-wish-stamp">✨ 許願成功！等魔法師畫緊俾你 🎨</div>',
        '<p class="ll-st-sub">下一季<strong>' + subjName + '貼紙</strong>已點菜：<strong>' + themeName + '</strong>' + (isPreview ? '<br><span style="color:#94A3B8;font-size:12px;">（預覽模式唔會寫入正式許願單）</span>' : '<br>媽媽可以喺「⚙️ 家長工具」隨時睇到你嘅願望！') + '</p>',
        '<button type="button" id="ll-wish-done-btn" class="ll-st-btn ll-st-btn-primary">💖 好期待呀！</button>'
      ].join("");

      speakCantonese("許願成功！我哋已經將" + themeName + "記低咗啦，等魔法師幫你畫新貼紙啦！");

      document.getElementById("ll-wish-done-btn").addEventListener("click", function () {
        overlay.remove();
        if (typeof onDone === "function") onDone();
      });
    }

    var opts = overlay.querySelectorAll(".ll-wish-opt");
    for (var i = 0; i < opts.length; i++) {
      opts[i].addEventListener("click", function () {
        var idx = Number(this.getAttribute("data-idx"));
        var p = WISH_PRESETS[idx];
        finishWish(p.name, p.emoji);
      });
    }

    document.getElementById("ll-wish-custom-toggle").addEventListener("click", function () {
      var box = document.getElementById("ll-wish-custom-box");
      box.classList.toggle("show");
      if (box.classList.contains("show")) {
        document.getElementById("ll-wish-custom-input").focus();
      }
    });

    document.getElementById("ll-wish-custom-submit").addEventListener("click", function () {
      var val = String(document.getElementById("ll-wish-custom-input").value || "").trim();
      if (!val) {
        finishWish("玲玲親口話畀媽媽聽嘅神秘公仔", "🎤");
      } else {
        finishWish(val, "🎤");
      }
    });

    document.getElementById("ll-wish-later").addEventListener("click", function () {
      overlay.remove();
      if (typeof onDone === "function") onDone();
    });
  }

  // ==================== 核心派發邏輯 ====================
  function grantSticker(subjCode, lessonKey, isTest, onClose) {
    var state = getState();
    var dailyKey = (!isTest && subjCode && subjCode !== "mystery")
      ? (getLocalToday() + "|" + subjCode)
      : "";

    if (!isTest) {
      if (lessonKey && state.rewardedLessons[lessonKey]) {
        return { granted: false, reason: "already_rewarded_today" };
      }
      if (dailyKey && state.dailySubjectRewarded && state.dailySubjectRewarded[dailyKey]) {
        return { granted: false, reason: "subject_daily_limit_reached" };
      }
    }

    var pickedObj = pickNextLockedSticker(state, subjCode);
    if (!pickedObj) {
      // 如果該科所有現有季度都已經儲滿，檢查有冇未許願，順便打開許願券
      var latest = getLatestSeasonForSubject(subjCode);
      if (!isTest) {
        openWishModal(subjCode, latest.id, false, onClose);
      }
      return { granted: false, reason: "all_collected" };
    }

    var sticker = pickedObj.sticker;
    var season = pickedObj.season;
    state.unlocked.push(sticker.id);
    if (!isTest) {
      if (lessonKey) {
        state.rewardedLessons[lessonKey] = sticker.id;
      }
      if (dailyKey) {
        if (!state.dailySubjectRewarded || typeof state.dailySubjectRewarded !== "object") {
          state.dailySubjectRewarded = {};
        }
        state.dailySubjectRewarded[dailyKey] = sticker.id;
      }
    }

    // 檢查是否每集滿 9 張普通貼紙解鎖 1 個神秘盲盒
    // 先以派發前普通貼紙數與已拆盲盒數嘅較細值校正底線，避免雲端漏記重派同時唔倒扣舊債
    var unlockedBox = false;
    if (subjCode !== "mystery") {
      var normalCount = countNormalUnlocked(state);
      var mysteryCount = countMysteryUnlocked(state);
      var prevMilestoneFloor = Math.min(Math.floor(Math.max(0, normalCount - 1) / 9), mysteryCount);
      if (state.mysteryMilestones < prevMilestoneFloor) {
        state.mysteryMilestones = prevMilestoneFloor;
      }
      var targetMilestones = Math.floor(normalCount / 9);
      if (targetMilestones > state.mysteryMilestones) {
        var diff = targetMilestones - state.mysteryMilestones;
        state.pendingMysteryBoxes += diff;
        state.mysteryMilestones = targetMilestones;
        unlockedBox = true;
      }
    }

    // 檢查是否剛好儲滿最新一季的該科 10/10 -> 觸發魔法許願券
    var triggerWish = checkNewWishEligibility(state, season.id, subjCode);
    saveState(state);

    showRewardModal({
      sticker: sticker,
      season: season,
      unlockedBox: unlockedBox,
      triggerWish: triggerWish,
      onClose: onClose
    });

    return { granted: true, sticker: sticker, season: season, unlockedBox: unlockedBox, triggerWish: triggerWish };
  }

  function openMysteryBox(onClose) {
    var state = getState();
    if (state.pendingMysteryBoxes <= 0) {
      alert("目前仲未有待開嘅神秘盲盒喔！每儲滿 9 張普通貼紙就會自動送 1 個！");
      return { granted: false };
    }
    var pickedObj = pickNextLockedSticker(state, "mystery");
    if (!pickedObj) {
      alert("嘩！你已經儲齊晒全部神秘盲盒貼紙啦！等魔法師出新一季啦 ✨");
      return { granted: false };
    }
    state.pendingMysteryBoxes = Math.max(0, state.pendingMysteryBoxes - 1);
    state.unlocked.push(pickedObj.sticker.id);
    saveState(state);

    showRewardModal({
      sticker: pickedObj.sticker,
      season: pickedObj.season,
      unlockedBox: false,
      triggerWish: false,
      onClose: onClose
    });
    return { granted: true, sticker: pickedObj.sticker };
  }

  function grantTestMysteryBox(onClose) {
    var state = getState();
    state.pendingMysteryBoxes += 1;
    saveState(state);
    if (typeof onClose === "function") onClose();
    return state;
  }

  function fulfillWish(wishId) {
    var state = getState();
    state.wishes.forEach(function (w) {
      if (w.id === wishId) w.fulfilled = true;
    });
    saveState(state);
    return state;
  }

  function deleteWish(wishId) {
    var state = getState();
    state.wishes = state.wishes.filter(function (w) { return w.id !== wishId; });
    saveState(state);
    return state;
  }

  function resetAll() {
    var empty = defaultState();
    empty.resetAt = formatNow();
    empty.updatedAt = empty.resetAt;
    saveLocalState(empty);
    return saveToCloud(empty).then(function () { return empty; });
  }

  // 取得各科最新一季中「已儲滿 10/10 但未許願」的科目清單
  function getPendingWishSubjects(state) {
    var out = [];
    ["cn", "en", "math"].forEach(function (subj) {
      var latest = getLatestSeasonForSubject(subj);
      if (latest && isSubjectCompleteInSeason(state, latest.id, subj)) {
        var key = latest.id + "|" + subj;
        if (!state.wishTriggeredKeys[key]) {
          out.push({ seasonId: latest.id, subject: subj, subjectName: SUBJECT_LABELS[subj] });
        }
      }
    });
    return out;
  }

  window.StickerEngine = {
    version: "3.5",
    SEASONS: SEASONS,
    WISH_PRESETS: WISH_PRESETS,
    SUBJECT_LABELS: SUBJECT_LABELS,
    getState: getState,
    saveState: saveState,
    syncFromCloud: syncFromCloud,
    getAllStickers: getAllStickers,
    getSeasonById: getSeasonById,
    findStickerById: findStickerById,
    countNormalUnlocked: countNormalUnlocked,
    countMysteryUnlocked: countMysteryUnlocked,
    isSubjectCompleteInSeason: isSubjectCompleteInSeason,
    isSeasonComplete: isSeasonComplete,
    getPendingWishSubjects: getPendingWishSubjects,
    rewardForLesson: function (subjCode, lessonKey) {
      return grantSticker(subjCode, lessonKey, false);
    },
    testReward: function (subjCode, onClose) {
      return grantSticker(subjCode, null, true, onClose);
    },
    openMysteryBox: openMysteryBox,
    grantTestMysteryBox: grantTestMysteryBox,
    openWishModal: openWishModal,
    fulfillWish: fulfillWish,
    deleteWish: deleteWish,
    resetAll: resetAll,
    speakCantonese: speakCantonese
  };
})();
