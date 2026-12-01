/**
 * 玲玲學習樂園 - 魔法貼紙圖鑑共用引擎 (sticker-engine.js v2.1 雲端自動備份版)
 * 支援：中文(肉桂狗10張)、英文(小馬寶莉10張)、數學(恐龍10張)、神秘獎勵頁(庫洛米10張)
 * 規則：每儲滿 9 張普通科貼紙，自動解鎖 1 個庫洛米神秘盲盒
 * 升級：每次變更自動同步備份到 Google Drive（Google 試算表「貼紙圖鑑備份」分頁）
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'lingling_magic_stickers_v2';
  const MYSTERY_THRESHOLD = 9;
  const CLOUD_API_URL = 'https://script.google.com/macros/s/AKfycbwQ2ddWL9Fgq_cwA5F_WFp5dPQ-lr0mjQAga8rlSxX2jiVBBVn82xo9oR0TRkCQTchafA/exec';

  const CATALOG = {
    cn: {
      key: 'cn',
      title: '中文科（肉桂狗風格）',
      shortTitle: '中文',
      themeColor: '#69c2f7',
      items: [
        { id: 'cn-1', name: '讀書小狗', img: 'stickers/cn-1.png' },
        { id: 'cn-2', name: '毛筆小畫家', img: 'stickers/cn-2.png' },
        { id: 'cn-3', name: '雲朵下午茶', img: 'stickers/cn-3.png' },
        { id: 'cn-4', name: '星星鉛筆小狗', img: 'stickers/cn-4.png' },
        { id: 'cn-5', name: '月亮晚安小狗', img: 'stickers/cn-5.png' },
        { id: 'cn-6', name: '蝴蝶結小狗', img: 'stickers/cn-6.png' },
        { id: 'cn-7', name: '草莓蛋糕小狗', img: 'stickers/cn-7.png' },
        { id: 'cn-8', name: '彩虹氣球小狗', img: 'stickers/cn-8.png' },
        { id: 'cn-9', name: '小花冠小狗', img: 'stickers/cn-9.png' },
        { id: 'cn-10', name: '金星學霸小狗', img: 'stickers/cn-10.png' }
      ]
    },
    en: {
      key: 'en',
      title: '英文科（小馬寶莉風格）',
      shortTitle: '英文',
      themeColor: '#d78ce8',
      items: [
        { id: 'en-1', name: '彩虹獨角小馬', img: 'stickers/en-1.png' },
        { id: 'en-2', name: '飛翔粉紅天馬', img: 'stickers/en-2.png' },
        { id: 'en-3', name: '星星魔法小馬', img: 'stickers/en-3.png' },
        { id: 'en-4', name: '皇冠公主小馬', img: 'stickers/en-4.png' },
        { id: 'en-5', name: '讀書聰明小馬', img: 'stickers/en-5.png' },
        { id: 'en-6', name: '蝴蝶結蝴蝶小馬', img: 'stickers/en-6.png' },
        { id: 'en-7', name: '雲朵彩虹小馬', img: 'stickers/en-7.png' },
        { id: 'en-8', name: '音樂唱歌小馬', img: 'stickers/en-8.png' },
        { id: 'en-9', name: '紙杯蛋糕小馬', img: 'stickers/en-9.png' },
        { id: 'en-10', name: '月亮晚安小馬', img: 'stickers/en-10.png' }
      ]
    },
    math: {
      key: 'math',
      title: '數學科（恐龍風格）',
      shortTitle: '數學',
      themeColor: '#6dd18c',
      items: [
        { id: 'math-1', name: '放大鏡探險暴龍', img: 'stickers/math-1.png' },
        { id: 'math-2', name: '博士帽星星恐龍', img: 'stickers/math-2.png' },
        { id: 'math-3', name: '積木三角龍', img: 'stickers/math-3.png' },
        { id: 'math-4', name: '間尺劍龍', img: 'stickers/math-4.png' },
        { id: 'math-5', name: '嫩葉長頸龍', img: 'stickers/math-5.png' },
        { id: 'math-6', name: '送星星翼龍', img: 'stickers/math-6.png' },
        { id: 'math-7', name: '破殼小恐龍', img: 'stickers/math-7.png' },
        { id: 'math-8', name: '眼鏡讀書暴龍', img: 'stickers/math-8.png' },
        { id: 'math-9', name: '彩色氣球恐龍', img: 'stickers/math-9.png' },
        { id: 'math-10', name: '月亮晚安恐龍', img: 'stickers/math-10.png' }
      ]
    },
    mystery: {
      key: 'mystery',
      title: '神秘獎勵頁（庫洛米風格）',
      shortTitle: '神秘頁',
      themeColor: '#9b6be8',
      items: [
        { id: 'mystery-1', name: '開盲盒小兔', img: 'stickers/mystery-1.png' },
        { id: 'mystery-2', name: '魔法藥水', img: 'stickers/mystery-2.png' },
        { id: 'mystery-3', name: '神秘寶箱', img: 'stickers/mystery-3.png' },
        { id: 'mystery-4', name: '星星權杖', img: 'stickers/mystery-4.png' },
        { id: 'mystery-5', name: '甜酷愛心', img: 'stickers/mystery-5.png' },
        { id: 'mystery-6', name: '吃紙杯蛋糕', img: 'stickers/mystery-6.png' },
        { id: 'mystery-7', name: '晚安月亮', img: 'stickers/mystery-7.png' },
        { id: 'mystery-8', name: '讀魔法書', img: 'stickers/mystery-8.png' },
        { id: 'mystery-9', name: '探險偵探', img: 'stickers/mystery-9.png' },
        { id: 'mystery-10', name: '快樂撒花', img: 'stickers/mystery-10.png' }
      ]
    }
  };

  function defaultState() {
    return {
      unlocked: [],
      mysteryEarnedCount: 0,
      pendingMysteryBoxes: 0,
      history: [],
      rewardedKeys: [],
      updatedAt: ''
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return defaultState();
    const uniqUnlocked = Array.from(new Set(Array.isArray(raw.unlocked) ? raw.unlocked : []));
    const uniqKeys = Array.from(new Set(Array.isArray(raw.rewardedKeys) ? raw.rewardedKeys : [])).slice(-120);
    return {
      unlocked: uniqUnlocked,
      mysteryEarnedCount: Number(raw.mysteryEarnedCount) || 0,
      pendingMysteryBoxes: Number(raw.pendingMysteryBoxes) || 0,
      history: Array.isArray(raw.history) ? raw.history.slice(-150) : [],
      rewardedKeys: uniqKeys,
      updatedAt: String(raw.updatedAt || '')
    };
  }

  function getState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }

  function syncToCloud(state) {
    if (!CLOUD_API_URL || CLOUD_API_URL.indexOf('https://script.google.com/') !== 0) {
      return Promise.resolve({ ok: false });
    }
    return fetch(CLOUD_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'saveStickers', state: state })
    })
      .then(r => r.json())
      .catch(() => ({ ok: false }));
  }

  function saveState(state, skipCloud) {
    const clean = normalizeState(state);
    clean.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch (e) {
      console.warn('無法儲存貼紙進度:', e);
    }
    if (!skipCloud) {
      syncToCloud(clean);
    }
    return clean;
  }

  function fetchCloudStickersJsonp() {
    return new Promise(function (resolve) {
      const cbName = 'llStickerCb_' + Math.floor(Math.random() * 100000);
      const script = document.createElement('script');
      let done = false;
      const timer = setTimeout(function () {
        if (done) return;
        done = true;
        cleanup();
        resolve({ ok: false });
      }, 6500);

      function cleanup() {
        clearTimeout(timer);
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }

      window[cbName] = function (data) {
        if (done) return;
        done = true;
        cleanup();
        resolve(data || { ok: false });
      };
      script.onerror = function () {
        if (done) return;
        done = true;
        cleanup();
        resolve({ ok: false });
      };
      script.src = CLOUD_API_URL + '?mode=stickers&t=' + Date.now() + '&callback=' + cbName;
      document.body.appendChild(script);
    });
  }

  function syncFromCloud() {
    if (!CLOUD_API_URL || CLOUD_API_URL.indexOf('https://script.google.com/') !== 0) {
      return Promise.resolve({ ok: false, source: 'local', state: getState() });
    }
    const url = CLOUD_API_URL + '?mode=stickers&t=' + Date.now();
    return fetch(url)
      .then(r => r.json())
      .catch(() => fetchCloudStickersJsonp())
      .then(function (data) {
        if (!data || !data.ok) {
          return { ok: false, source: 'local', state: getState() };
        }
        const local = getState();
        if (!data.state || !Array.isArray(data.state.unlocked)) {
          // 雲端仲未有紀錄，如果本機有貼紙就幫手自動上傳一次
          if (local.unlocked.length > 0) {
            syncToCloud(local);
            return { ok: true, source: 'uploaded', updatedAt: '剛剛', state: local };
          }
          return { ok: true, source: 'cloud_empty', updatedAt: '', state: local };
        }

        const cloud = normalizeState(data.state);
        // 合併本機同雲端已解鎖貼紙（取聯集，確保永唔會唔見貼紙）
        const mergedUnlocked = Array.from(new Set([...cloud.unlocked, ...local.unlocked]));
        const mergedKeys = Array.from(new Set([...cloud.rewardedKeys, ...local.rewardedKeys])).slice(-120);
        const normalCount = mergedUnlocked.filter(id => !id.startsWith('mystery-')).length;
        const mysteryUnlockedCount = mergedUnlocked.filter(id => id.startsWith('mystery-')).length;
        const earnedBoxes = Math.max(cloud.mysteryEarnedCount, local.mysteryEarnedCount, Math.floor(normalCount / MYSTERY_THRESHOLD));
        const pendingBoxes = Math.max(0, earnedBoxes - mysteryUnlockedCount);

        const merged = {
          unlocked: mergedUnlocked,
          mysteryEarnedCount: earnedBoxes,
          pendingMysteryBoxes: pendingBoxes,
          history: (cloud.history.length >= local.history.length ? cloud.history : local.history).slice(-150),
          rewardedKeys: mergedKeys,
          updatedAt: cloud.updatedAt || local.updatedAt || new Date().toISOString()
        };

        // 如果本機有雲端未有嘅新貼紙，回寫一次去雲端
        const needPushBack = mergedUnlocked.length > cloud.unlocked.length || pendingBoxes !== cloud.pendingMysteryBoxes;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch (e) {}
        if (needPushBack) {
          syncToCloud(merged);
        }

        return {
          ok: true,
          source: needPushBack ? 'merged' : 'cloud',
          updatedAt: data.updated_at || '剛剛',
          state: merged
        };
      });
  }

  function findStickerById(id) {
    for (const key of Object.keys(CATALOG)) {
      const found = CATALOG[key].items.find(item => item.id === id);
      if (found) return { ...found, subject: key };
    }
    return null;
  }

  function getProgress() {
    const state = getState();
    const set = new Set(state.unlocked);
    const cn = CATALOG.cn.items.filter(i => set.has(i.id)).length;
    const en = CATALOG.en.items.filter(i => set.has(i.id)).length;
    const math = CATALOG.math.items.filter(i => set.has(i.id)).length;
    const mystery = CATALOG.mystery.items.filter(i => set.has(i.id)).length;
    const normalTotal = cn + en + math;
    const remainder = normalTotal % MYSTERY_THRESHOLD;
    const nextMysteryIn = remainder === 0 && normalTotal > 0 ? MYSTERY_THRESHOLD : (MYSTERY_THRESHOLD - remainder);
    return {
      cn, en, math, mystery,
      normalTotal,
      total: cn + en + math + mystery,
      maxTotal: 40,
      pendingMysteryBoxes: state.pendingMysteryBoxes,
      nextMysteryIn,
      currentBarCount: remainder
    };
  }

  // --- Web Audio API 輕量音效 ---
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playFlipSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const duration = 0.16;
      const bufferSize = ctx.sampleRate * duration;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const env = Math.sin((i / bufferSize) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.25;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + duration);
      noise.connect(filter);
      filter.connect(ctx.destination);
      noise.start();
    } catch (e) {}
  }

  function playPopSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.17);
    } catch (e) {}
  }

  function playFanfareSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const start = ctx.currentTime + idx * 0.09;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.36);
      });
    } catch (e) {}
  }

  function speakCantonese(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-HK';
      utter.rate = 0.95;
      utter.pitch = 1.1;
      const voices = window.speechSynthesis.getVoices();
      const hkVoice = voices.find(v => v.lang && (v.lang.includes('zh-HK') || v.lang.includes('yue')));
      if (hkVoice) utter.voice = hkVoice;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  // --- 解鎖核心邏輯 ---
  function unlockNext(subject, lessonKey) {
    if (!CATALOG[subject]) return { ok: false, reason: 'invalid_subject' };
    const state = getState();
    if (lessonKey && state.rewardedKeys.includes(lessonKey)) {
      return { ok: false, reason: 'already_rewarded_today', subject };
    }
    const set = new Set(state.unlocked);
    const nextItem = CATALOG[subject].items.find(i => !set.has(i.id));
    if (!nextItem) {
      if (lessonKey) {
        state.rewardedKeys.push(lessonKey);
        saveState(state);
      }
      return { ok: false, reason: 'all_collected', subject };
    }

    state.unlocked.push(nextItem.id);
    if (lessonKey) state.rewardedKeys.push(lessonKey);
    state.history.push({ id: nextItem.id, time: new Date().toISOString() });

    let triggeredMystery = false;
    if (subject !== 'mystery') {
      const normalCount = state.unlocked.filter(id => !id.startsWith('mystery-')).length;
      const totalEarned = Math.floor(normalCount / MYSTERY_THRESHOLD);
      if (totalEarned > state.mysteryEarnedCount) {
        const newlyEarned = totalEarned - state.mysteryEarnedCount;
        state.pendingMysteryBoxes += newlyEarned;
        state.mysteryEarnedCount = totalEarned;
        triggeredMystery = true;
      }
    }

    saveState(state);
    return {
      ok: true,
      sticker: { ...nextItem, subject },
      triggeredMystery,
      progress: getProgress()
    };
  }

  function openMysteryBox() {
    const state = getState();
    if (state.pendingMysteryBoxes <= 0) {
      return { ok: false, reason: 'no_box' };
    }
    const set = new Set(state.unlocked);
    const lockedMysteries = CATALOG.mystery.items.filter(i => !set.has(i.id));
    if (lockedMysteries.length === 0) {
      state.pendingMysteryBoxes = Math.max(0, state.pendingMysteryBoxes - 1);
      saveState(state);
      return { ok: false, reason: 'all_mystery_collected' };
    }
    const picked = lockedMysteries[Math.floor(Math.random() * lockedMysteries.length)];
    state.unlocked.push(picked.id);
    state.pendingMysteryBoxes = Math.max(0, state.pendingMysteryBoxes - 1);
    state.history.push({ id: picked.id, time: new Date().toISOString() });
    saveState(state);
    return {
      ok: true,
      sticker: { ...picked, subject: 'mystery' },
      progress: getProgress()
    };
  }

  // --- 備份與還原（保留手動備份作雙保險） ---
  function exportBackupCode() {
    const state = getState();
    return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  }

  function importBackupCode(code) {
    try {
      const json = decodeURIComponent(escape(atob(code.trim())));
      const parsed = JSON.parse(json);
      if (!Array.isArray(parsed.unlocked)) return false;
      saveState(parsed, false);
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetAll() {
    saveState(defaultState(), false);
  }

  // --- 獨立彈窗 ---
  function ensureModalStyles() {
    if (document.getElementById('se-modal-styles')) return;
    const style = document.createElement('style');
    style.id = 'se-modal-styles';
    style.textContent = `
      .se-overlay {
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(34, 24, 52, 0.72);
        backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans TC", sans-serif;
        animation: seFadeIn 0.25s ease;
      }
      .se-card {
        background: linear-gradient(180deg, #fffdf9 0%, #fff4e8 100%);
        border: 5px solid #ffcf6e; border-radius: 30px;
        max-width: 400px; width: 100%; padding: 28px 22px;
        text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.35);
        animation: sePopIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .se-card.se-mystery {
        background: linear-gradient(180deg, #faf3ff 0%, #eedbff 100%);
        border-color: #b784f5;
      }
      .se-title { font-size: 24px; font-weight: 800; color: #5b3a29; margin: 0 0 8px; }
      .se-subtitle { font-size: 15px; color: #8c6652; margin: 0 0 18px; }
      .se-img-wrap {
        width: 190px; height: 190px; margin: 0 auto 14px;
        display: flex; align-items: center; justify-content: center;
        background: radial-gradient(circle, rgba(255,235,168,0.65) 0%, rgba(255,255,255,0) 72%);
      }
      .se-img-wrap img {
        max-width: 175px; max-height: 175px; object-fit: contain;
        filter: drop-shadow(0 8px 12px rgba(74,46,31,0.22));
        animation: seFloat 2.2s ease-in-out infinite;
      }
      .se-name {
        display: inline-block; background: #fff; border: 2px solid #f0d7b8;
        border-radius: 999px; padding: 6px 18px; font-size: 18px; font-weight: 700;
        color: #5b3a29; margin-bottom: 18px;
      }
      .se-btn {
        display: block; width: 100%; border: none; border-radius: 999px;
        padding: 14px 20px; font-size: 18px; font-weight: 800; cursor: pointer;
        color: #fff; background: linear-gradient(180deg, #ff9b54 0%, #ff7733 100%);
        box-shadow: 0 5px 0 #d45318; margin-bottom: 10px;
        transition: transform 0.1s;
      }
      .se-btn:active { transform: translateY(3px); box-shadow: 0 2px 0 #d45318; }
      .se-btn-purple {
        background: linear-gradient(180deg, #a76df2 0%, #7d42cc 100%);
        box-shadow: 0 5px 0 #582899;
      }
      .se-btn-purple:active { box-shadow: 0 2px 0 #582899; }
      .se-btn-sub {
        background: transparent; color: #7a5c4b; box-shadow: none;
        font-size: 15px; padding: 8px; margin-bottom: 0; font-weight: 700;
      }
      .se-gift-box {
        font-size: 96px; cursor: pointer; user-select: none;
        animation: seShake 1.2s ease-in-out infinite;
        display: inline-block; margin: 10px 0;
      }
      @keyframes seFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes sePopIn { from { transform: scale(0.7); opacity: 0; } to { transform: scale(1); opacity: 1; } }
      @keyframes seFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
      @keyframes seShake {
        0%,100% { transform: rotate(0deg) scale(1); }
        20% { transform: rotate(-10deg) scale(1.06); }
        40% { transform: rotate(10deg) scale(1.06); }
        60% { transform: rotate(-6deg) scale(1.03); }
        80% { transform: rotate(6deg) scale(1.03); }
      }
    `;
    document.head.appendChild(style);
  }

  function reward(subject, options) {
    options = options || {};
    const bookUrl = options.bookUrl || 'stickers.html';
    const basePath = options.basePath || '';
    const res = unlockNext(subject, options.lessonKey);
    ensureModalStyles();

    if (!res.ok) {
      if (res.reason === 'all_collected') {
        playFanfareSound();
        speakCantonese('哇！呢一科嘅貼紙你已經全部儲齊晒啦，真係超級叻呀！');
        showSimpleModal('🌟 呢科貼紙已儲齊！', '你已經收集晒全部 10 張貼紙，真係好犀利呀！', bookUrl, options.onClose);
      }
      return res;
    }

    playFanfareSound();
    speakCantonese('恭喜你獲得新貼紙：' + res.sticker.name + '！');

    const overlay = document.createElement('div');
    overlay.className = 'se-overlay';
    overlay.innerHTML = `
      <div class="se-card">
        <div class="se-title">🎉 恭喜獲得新貼紙！</div>
        <div class="se-subtitle">${CATALOG[subject].title}</div>
        <div class="se-img-wrap">
          <img src="${basePath}${res.sticker.img}" alt="${res.sticker.name}">
        </div>
        <div class="se-name">✨ ${res.sticker.name}</div>
        <button class="se-btn" id="se-stick-btn">✨ 貼落貼紙簿！</button>
        <button class="se-btn se-btn-sub" id="se-goto-book">📖 去睇我的貼紙圖鑑</button>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector('#se-stick-btn').onclick = function () {
      playPopSound();
      overlay.remove();
      if (res.triggeredMystery) {
        showMysteryBoxModal({ basePath, bookUrl, onClose: options.onClose });
      } else if (typeof options.onClose === 'function') {
        options.onClose(res);
      }
    };

    overlay.querySelector('#se-goto-book').onclick = function () {
      window.location.href = bookUrl + '?tab=' + encodeURIComponent(subject);
    };

    return res;
  }

  function rewardForLesson(subject, lessonKey, options) {
    const opts = Object.assign({}, options || {}, { lessonKey: lessonKey });
    return reward(subject, opts);
  }

  function showMysteryBoxModal(options) {
    options = options || {};
    const basePath = options.basePath || '';
    const bookUrl = options.bookUrl || 'stickers.html';
    ensureModalStyles();
    playFanfareSound();
    speakCantonese('嘩！你已經儲滿九張貼紙，獲得一個庫洛米神秘盲盒呀！快啲撳開佢啦！');

    const overlay = document.createElement('div');
    overlay.className = 'se-overlay';
    overlay.innerHTML = `
      <div class="se-card se-mystery" id="se-mystery-card">
        <div class="se-title" style="color:#5c2d91;">🔮 神秘盲盒出現啦！</div>
        <div class="se-subtitle" style="color:#7c52ab;">儲滿 9 張普通貼紙嘅特別驚喜</div>
        <div class="se-gift-box" id="se-open-box">🎁</div>
        <button class="se-btn se-btn-purple" id="se-open-btn">✨ 撳開神秘盲盒！</button>
      </div>
    `;
    document.body.appendChild(overlay);

    function triggerOpen() {
      const mRes = openMysteryBox();
      if (!mRes.ok) {
        overlay.remove();
        if (typeof options.onClose === 'function') options.onClose(mRes);
        return;
      }
      playFanfareSound();
      speakCantonese('恭喜你抽到神秘貼紙：' + mRes.sticker.name + '！');
      const card = overlay.querySelector('#se-mystery-card');
      card.innerHTML = `
        <div class="se-title" style="color:#5c2d91;">💜 抽到神秘限定貼紙！</div>
        <div class="se-subtitle" style="color:#7c52ab;">庫洛米神秘獎勵頁</div>
        <div class="se-img-wrap">
          <img src="${basePath}${mRes.sticker.img}" alt="${mRes.sticker.name}">
        </div>
        <div class="se-name" style="border-color:#d4b3ff; color:#5c2d91;">✨ ${mRes.sticker.name}</div>
        <button class="se-btn se-btn-purple" id="se-mystery-done">💜 收落神秘頁！</button>
        <button class="se-btn se-btn-sub" id="se-goto-mystery">📖 去睇神秘獎勵頁</button>
      `;
      card.querySelector('#se-mystery-done').onclick = function () {
        playPopSound();
        overlay.remove();
        if (typeof options.onClose === 'function') options.onClose(mRes);
      };
      card.querySelector('#se-goto-mystery').onclick = function () {
        window.location.href = bookUrl + '?tab=mystery';
      };
    }

    overlay.querySelector('#se-open-box').onclick = triggerOpen;
    overlay.querySelector('#se-open-btn').onclick = triggerOpen;
  }

  function showSimpleModal(title, msg, bookUrl, onClose) {
    const overlay = document.createElement('div');
    overlay.className = 'se-overlay';
    overlay.innerHTML = `
      <div class="se-card">
        <div class="se-title">${title}</div>
        <div class="se-subtitle">${msg}</div>
        <button class="se-btn" id="se-ok-btn">好耶！</button>
        <button class="se-btn se-btn-sub" id="se-ok-book">📖 去睇貼紙圖鑑</button>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector('#se-ok-btn').onclick = function () {
      overlay.remove();
      if (typeof onClose === 'function') onClose();
    };
    overlay.querySelector('#se-ok-book').onclick = function () {
      window.location.href = bookUrl;
    };
  }

  global.StickerEngine = {
    version: '2.1',
    CATALOG,
    MYSTERY_THRESHOLD,
    getState,
    saveState,
    syncToCloud,
    syncFromCloud,
    getProgress,
    findStickerById,
    unlockNext,
    openMysteryBox,
    reward,
    rewardForLesson,
    showMysteryBoxModal,
    exportBackupCode,
    importBackupCode,
    resetAll,
    playFlipSound,
    playPopSound,
    playFanfareSound,
    speakCantonese
  };
})(window);
