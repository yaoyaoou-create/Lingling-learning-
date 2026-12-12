/* =========================================================
 * 玲玲學習樂園 - 數學探索島全站共用引擎 (math-engine.js v2.0)
 * 內置防護與功能：
 * 1. iPad Safari 防 GC 廣東話語音池 + 動態超時防截斷 + speakToken 場次隔離
 * 2. 頂部 40px 隨按即跳導航（一次生成 DOM，只切換狀態，絕不失靈）
 * 3. 靜音自主點數輕快音效（.tap-item / 立體積木絕不報數）
 * 4. 物件圖卡與規律純圖案「點圖廣東話認名」（自動過濾 Emoji 防怪讀 + 輕量 🔊 提示）
 * 5. 右上角「媽媽講解暫停／繼續計時」（accumulatedMs 累計有效秒數 + 跳題自動重置）
 * 6. 自動結算成績表 + report-hub.js?v=4 雙保險上報 + 一鍵複製暗號
 * ========================================================= */

(function (global) {
  'use strict';

  // 防 iPad Safari 垃圾回收語音物件池
  global.utterancePool = global.utterancePool || [];

  let config = {
    day: 1,
    theme: '數學大挑戰',
    term: 'K2-T1',
    rate: 0.75,
    pitch: 1.05,
    finishSpeech: '',
    quizData: []
  };

  let speakToken = 0;
  let speakDelayTimer = null;
  let activeTimer = null;
  let fallbackTimer = null;

  let currentIndex = 0;
  let qStartTime = 0;
  let accumulatedMs = 0;
  let isPaused = false;
  let locked = false;
  let quizStarted = false;
  let finalReportText = '';
  let records = [];
  let dotButtons = [];

  // 內置香港廣東話圖案詞庫（供規律題純圖案及未寫字圖示點讀使用，避免 iPad 讀出怪異 Emoji 描述）
  const EMOJI_NAME_MAP = {
    '✈️': '飛機', '✈': '飛機', '🛫': '飛機',
    '🌞': '太陽', '☀️': '太陽', '☀': '太陽',
    '🌙': '月亮', '⭐': '星星', '🌟': '星星',
    '🧳': '行李箱', '🌳': '大樹', '🎫': '登機證',
    '🛂': '護照', '🧢': '機長帽', '👟': '波鞋',
    '🐼': '熊貓', '🐨': '樹熊', '🐰': '白兔', '🐻': '小熊',
    '🦊': '狐狸', '🐥': '小雞', '🐱': '貓咪', '🐶': '狗狗',
    '🐬': '海豚', '🐢': '海龜', '🐠': '小魚', '🐟': '小魚',
    '🐚': '貝殼', '🐙': '章魚', '🦞': '龍蝦', '🐳': '鯨魚',
    '🐧': '企鵝', '🪼': '水母', '🦀': '螃蟹', '🦋': '蝴蝶', '🐝': '蜜蜂',
    '✉️': '信封', '✉': '信封', '📦': '包裹', '📮': '郵筒', '🚲': '單車',
    '🚒': '消防車', '🚑': '救護車', '🚗': '私家車', '🚌': '巴士',
    '⛵': '帆船', '🚀': '火箭', '🛸': '飛碟', '🚂': '火車',
    '🔔': '警鐘', '🪜': '雲梯', '🧯': '滅火筒', '⛑️': '頭盔', '⛑': '頭盔',
    '⛺': '帳篷', '🔥': '營火', '🎒': '背囊', '🔦': '電筒', '🧭': '指南針',
    '🍓': '士多啤梨', '🍇': '提子', '🍎': '蘋果', '🍌': '香蕉',
    '🍊': '橙', '🍉': '西瓜', '🍒': '車厘子', '🫐': '藍莓',
    '🍬': '糖果', '🍪': '餅乾', '🍫': '朱古力', '🍦': '雪糕', '🧁': '紙杯蛋糕',
    '🎈': '氣球', '🎁': '禮物', '🧸': '熊仔', '🌸': '花朵', '🌻': '太陽花',
    '🥤': '水壺', '🥾': '行山鞋'
  };

  // 輕快無語音點擊音效（實物靜音自主點數用）
  let audioCtx = null;

  function playTapPop() {
    try {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(580, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(860, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.09);
    } catch (e) {}
  }

  function toggleLit(el) {
    if (!el) return;
    playTapPop();
    el.classList.toggle('lit');
  }

  // 過濾 Emoji 與變體選擇符，防止 iPad Safari 連 Emoji 描述一併讀出
  function stripEmojis(str) {
    if (!str) return '';
    return String(str)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{2300}-\u{23FF}\u{2B00}-\u{2BFF}\u{E0020}-\u{E007F}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function lookupEmojiName(raw) {
    if (!raw) return '';
    const trimmed = String(raw).trim();
    if (EMOJI_NAME_MAP[trimmed]) return EMOJI_NAME_MAP[trimmed];
    const noVs = trimmed.replace(/\uFE0F/g, '');
    if (EMOJI_NAME_MAP[noVs]) return EMOJI_NAME_MAP[noVs];
    return '';
  }

  function extractSpeakText(el) {
    if (!el) return '';
    const explicit = el.getAttribute('data-speak');
    if (explicit && explicit.trim()) return stripEmojis(explicit.trim()) || explicit.trim();

    // 優先讀取物件卡片內的純文字標籤
    const labelEl = el.querySelector(
      '.classify-name, .dir-label, .dir-name, .parity-title, .ordinal-name, .sea-row-name, .orchard-row-name, .camp-row-name'
    );
    if (labelEl) {
      const cleanLabel = stripEmojis(labelEl.textContent);
      if (cleanLabel) return cleanLabel;
    }

    // 若為純圖案規律元素，查香港廣東話圖案詞庫（絕不直接送 raw Emoji 畀 speechSynthesis）
    const rawText = (el.textContent || '').trim();
    if (el.classList.contains('plain-pattern-item') || el.classList.contains('pattern-icon')) {
      return lookupEmojiName(rawText);
    }

    const cleanText = stripEmojis(rawText);
    if (cleanText) return cleanText;
    return lookupEmojiName(rawText);
  }

  // 強制清空所有計時器、遞增場次鎖並停止語音
  function stopAllAudioAndTimers() {
    speakToken++;
    if (speakDelayTimer) {
      clearTimeout(speakDelayTimer);
      speakDelayTimer = null;
    }
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (global.speechSynthesis) {
      try {
        global.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  // 廣東話安全發音（動態保險秒數 + speakToken 場次隔離，絕不截斷長句）
  function speakCantonese(text, onDone) {
    stopAllAudioAndTimers();
    const myToken = speakToken;

    if (!global.speechSynthesis) {
      if (onDone) {
        activeTimer = setTimeout(function () {
          activeTimer = null;
          if (myToken !== speakToken) return;
          onDone();
        }, 1200);
      }
      return;
    }

    const safeText = String(text || '');
    // 按字數動態計算防卡死保險秒數（rate ~0.75 保守預留，最低 12 秒）
    const fallbackMs = Math.max(12000, safeText.length * 480 + 3000);

    speakDelayTimer = setTimeout(function () {
      speakDelayTimer = null;
      if (myToken !== speakToken) return;

      const u = new SpeechSynthesisUtterance(safeText);
      u.lang = 'zh-HK';
      u.rate = config.rate;
      u.pitch = config.pitch;

      global.utterancePool.push(u);
      if (global.utterancePool.length > 20) global.utterancePool.shift();

      let finished = false;
      const doneOnce = function () {
        if (myToken !== speakToken || finished) return;
        finished = true;
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        if (onDone) {
          activeTimer = setTimeout(function () {
            activeTimer = null;
            if (myToken !== speakToken) return;
            onDone();
          }, 700);
        }
      };

      u.onend = doneOnce;
      u.onerror = doneOnce;

      if (onDone) {
        fallbackTimer = setTimeout(doneOnce, fallbackMs);
      }

      try {
        global.speechSynthesis.speak(u);
      } catch (e) {
        doneOnce();
      }
    }, 100);
  }

  // 點圖廣東話認名（暫停期間亦可隨時點讀；答對轉場鎖定期間不觸發）
  function speakItem(text, el) {
    if (locked) return;
    const clean = stripEmojis(text) || lookupEmojiName(text);
    if (!clean) return;

    if (el) {
      el.classList.remove('ll-speaking');
      void el.offsetWidth;
      el.classList.add('ll-speaking');
      clearTimeout(el._llSpeakTimer);
      el._llSpeakTimer = setTimeout(function () {
        el.classList.remove('ll-speaking');
      }, 650);
    }

    speakCantonese(clean);
  }

  // 自動為題目舞台內物件圖卡與規律純圖案綁定點讀（嚴格排除靜音點數 .tap-item 與立體積木）
  function bindSpeakableItems(visualEl) {
    if (!visualEl) return;

    const boundSet = new Set();

    function attachTap(el, isPatternIcon) {
      if (!el || boundSet.has(el)) return;
      if (
        el.classList.contains('tap-item') ||
        el.classList.contains('cube-unit') ||
        el.classList.contains('plain-pattern-q') ||
        el.classList.contains('pattern-q') ||
        el.classList.contains('pattern-qmark') ||
        el.hasAttribute('onclick')
      ) {
        return;
      }

      const speakText = extractSpeakText(el);
      if (!speakText) return;

      boundSet.add(el);
      el.classList.add(isPatternIcon ? 'll-speak-pattern' : 'll-speak-card');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', '聽下讀音：' + speakText);

      const trigger = function (e) {
        if (e && e.target && e.target.closest && e.target.closest('.tap-item, .cube-unit')) {
          return;
        }
        speakItem(speakText, el);
      };

      el.addEventListener('click', trigger);
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger(e);
        }
      });
    }

    // 1. 明確標記 data-speak 的元素
    visualEl.querySelectorAll('[data-speak]').forEach(function (el) {
      const isPattern =
        el.classList.contains('plain-pattern-item') || el.classList.contains('pattern-icon');
      attachTap(el, isPattern);
    });

    // 2. 常見帶字物件圖卡（分類卡、方位卡、單雙數標題、層架物件）
    visualEl
      .querySelectorAll('.classify-card, .dir-card, .parity-title, .shelf-fruit, .shelf-item')
      .forEach(function (el) {
        attachTap(el, false);
      });

    // 3. 規律題純圖案（如 ✈️ 🌞 🧳 🌳，點擊單個圖案即讀香港廣東話名稱）
    visualEl.querySelectorAll('.plain-pattern-item, .pattern-icon').forEach(function (el) {
      attachTap(el, true);
    });
  }

  // 確保基礎樣式：40px 圓點熱區 + 右上角暫停掣 + 講解提示條 + 點圖認名回饋
  function ensureBaseStyles() {
    if (document.getElementById('math-engine-base-style')) return;
    const style = document.createElement('style');
    style.id = 'math-engine-base-style';
    style.textContent =
      '.step-dot { min-width: 40px; min-height: 40px; font-size: 0.95rem; touch-action: manipulation; }\n' +
      '.ll-math .top-row { flex-wrap: wrap; }\n' +
      '.ll-math .page-title { flex: 1; text-align: center; min-width: 140px; }\n' +
      '.ll-pause-btn {' +
      '  display: none; align-items: center; justify-content: center; gap: 4px;' +
      '  background: #EFF6FF; color: #1D4ED8; border: 2px solid #93C5FD;' +
      '  border-radius: 999px; padding: 7px 14px; font-weight: 800; font-size: 0.92rem;' +
      '  box-shadow: 0 3px 0 #60A5FA; cursor: pointer; white-space: nowrap; flex-shrink: 0;' +
      '  touch-action: manipulation; -webkit-tap-highlight-color: transparent;' +
      '  transition: transform 0.12s ease, background-color 0.15s ease, border-color 0.15s ease;' +
      '}\n' +
      '.ll-pause-btn:active { transform: translateY(2px); }\n' +
      '.ll-pause-btn.paused {' +
      '  background: #FEF3C7; color: #B45309; border-color: #F59E0B;' +
      '  box-shadow: 0 3px 0 #D97706;' +
      '}\n' +
      '.ll-pause-banner {' +
      '  width: 100%; box-sizing: border-box; text-align: center;' +
      '  background: #FFFBEB; border: 2.5px solid #F59E0B; color: #B45309;' +
      '  border-radius: 14px; padding: 7px 12px; margin-bottom: 10px;' +
      '  font-size: 0.95rem; font-weight: 900;' +
      '}\n' +
      '.ll-speak-card {' +
      '  position: relative; cursor: pointer; user-select: none;' +
      '  touch-action: manipulation; -webkit-tap-highlight-color: transparent;' +
      '  transition: transform 0.15s ease, box-shadow 0.15s ease;' +
      '}\n' +
      '.ll-speak-card::after {' +
      '  content: "🔊"; position: absolute; top: 5px; right: 7px;' +
      '  font-size: 0.78rem; line-height: 1; opacity: 0.55; pointer-events: none;' +
      '}\n' +
      '.ll-speak-card:active { transform: scale(0.97); }\n' +
      '.ll-speak-pattern {' +
      '  display: inline-flex; align-items: center; justify-content: center;' +
      '  cursor: pointer; user-select: none; border-radius: 12px; padding: 3px 4px;' +
      '  touch-action: manipulation; -webkit-tap-highlight-color: transparent;' +
      '  transition: transform 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;' +
      '}\n' +
      '.ll-speak-pattern:active { transform: scale(1.12); }\n' +
      '.ll-speaking {' +
      '  transform: scale(1.07) !important;' +
      '  box-shadow: 0 0 0 3px #FBBF24, 0 4px 12px rgba(245, 158, 11, 0.35) !important;' +
      '  background-color: #FEF9C3 !important;' +
      '}';
    document.head.appendChild(style);
  }

  // 自動掛載右上角「暫停／繼續計時」按鈕與講解提示條
  function ensurePauseControls() {
    const topRow = document.querySelector('.top-nav .top-row');
    if (topRow && !document.getElementById('mathPauseBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'mathPauseBtn';
      btn.className = 'll-pause-btn';
      btn.textContent = '⏸️ 講解暫停';
      btn.setAttribute('aria-label', '媽媽講解暫停或繼續計時');
      btn.addEventListener('click', togglePause);
      topRow.appendChild(btn);
    }

    const quizInner = document.querySelector('#quizSection .quiz-inner') || document.getElementById('quizSection');
    if (quizInner && !document.getElementById('mathPauseBanner')) {
      const banner = document.createElement('div');
      banner.id = 'mathPauseBanner';
      banner.className = 'll-pause-banner';
      banner.style.display = 'none';
      banner.textContent = '⏸️ 媽媽講解中（已暫停計時）';
      quizInner.insertBefore(banner, quizInner.firstChild);
    }
  }

  function updatePauseUI() {
    const btn = document.getElementById('mathPauseBtn');
    const banner = document.getElementById('mathPauseBanner');
    const resultCard = document.getElementById('resultCard');
    const inResult = resultCard && resultCard.style.display === 'flex';
    const shouldShowBtn = quizStarted && !inResult && !locked;

    if (btn) {
      btn.style.display = shouldShowBtn ? 'inline-flex' : 'none';
      if (isPaused) {
        btn.classList.add('paused');
        btn.textContent = '▶️ 繼續計時';
      } else {
        btn.classList.remove('paused');
        btn.textContent = '⏸️ 講解暫停';
      }
    }

    if (banner) {
      banner.style.display = shouldShowBtn && isPaused ? 'block' : 'none';
    }
  }

  function resetPauseState() {
    isPaused = false;
    accumulatedMs = 0;
    qStartTime = Date.now();
    updatePauseUI();
  }

  function togglePause() {
    const resultCard = document.getElementById('resultCard');
    const inResult = resultCard && resultCard.style.display === 'flex';
    if (!quizStarted || inResult || locked) return;

    if (!isPaused) {
      accumulatedMs += Math.max(0, Date.now() - qStartTime);
      isPaused = true;
      stopAllAudioAndTimers();
    } else {
      isPaused = false;
      qStartTime = Date.now();
    }
    updatePauseUI();
  }

  function getElapsedSeconds() {
    const runningMs = isPaused ? 0 : Math.max(0, Date.now() - qStartTime);
    return Math.max(1, Math.round((accumulatedMs + runningMs) / 1000));
  }

  // 頂部進度圓點：初始化時只建立一次 DOM，之後僅切換 class
  function initDots() {
    const container = document.getElementById('stepDots');
    if (!container) return;
    container.innerHTML = '';
    dotButtons = [];

    config.quizData.forEach(function (_, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'step-dot';
      btn.textContent = String(idx + 1);
      btn.setAttribute('aria-label', '跳去第 ' + (idx + 1) + ' 題');
      btn.addEventListener('click', function () {
        jumpToQuestion(idx);
      });
      container.appendChild(btn);
      dotButtons.push(btn);
    });

    updateDotsState();
  }

  function updateDotsState() {
    const resultCard = document.getElementById('resultCard');
    const inResult = resultCard && resultCard.style.display === 'flex';

    dotButtons.forEach(function (btn, idx) {
      btn.classList.remove('current', 'done-ok', 'done-hint');
      if (quizStarted && !inResult && idx === currentIndex) {
        btn.classList.add('current');
      } else if (records[idx] && records[idx].done) {
        btn.classList.add(records[idx].firstTry ? 'done-ok' : 'done-hint');
      }
    });
  }

  function startQuiz() {
    quizStarted = true;
    const startScreen = document.getElementById('startScreen');
    const resultCard = document.getElementById('resultCard');
    const quizSection = document.getElementById('quizSection');

    if (startScreen) startScreen.style.display = 'none';
    if (resultCard) resultCard.style.display = 'none';
    if (quizSection) quizSection.style.display = 'flex';

    loadQuestion(0);
  }

  function jumpToQuestion(idx) {
    if (idx < 0 || idx >= config.quizData.length) return;
    stopAllAudioAndTimers();

    if (!quizStarted) {
      quizStarted = true;
      const startScreen = document.getElementById('startScreen');
      if (startScreen) startScreen.style.display = 'none';
    }
    const resultCard = document.getElementById('resultCard');
    const quizSection = document.getElementById('quizSection');
    if (resultCard) resultCard.style.display = 'none';
    if (quizSection) quizSection.style.display = 'flex';

    loadQuestion(idx);
  }

  function loadQuestion(idx) {
    stopAllAudioAndTimers();
    currentIndex = idx;
    locked = false;
    resetPauseState();

    const q = config.quizData[idx];
    const qTextEl = document.getElementById('qText');
    const feedbackEl = document.getElementById('feedbackSlot');
    const visualEl = document.getElementById('visualBox');
    const gridEl = document.getElementById('optionsGrid');

    if (qTextEl) qTextEl.textContent = 'Q' + (idx + 1) + '. ' + q.text;
    if (feedbackEl) feedbackEl.innerHTML = '';
    if (visualEl) {
      visualEl.innerHTML = typeof q.render === 'function' ? q.render() : (q.html || '');
      bindSpeakableItems(visualEl);
    }

    if (gridEl) {
      gridEl.innerHTML = '';
      q.options.forEach(function (opt) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'opt-btn';
        btn.textContent = opt;
        btn.addEventListener('click', function () {
          handleAnswer(opt, btn);
        });
        gridEl.appendChild(btn);
      });
    }

    updateDotsState();
    speakCantonese(q.speech);
  }

  function replayCurrentQuestion() {
    if (!quizStarted) return;
    const q = config.quizData[currentIndex];
    if (q) speakCantonese(q.speech);
  }

  function handleAnswer(selected, btnEl) {
    if (locked) return;
    const q = config.quizData[currentIndex];
    const slot = document.getElementById('feedbackSlot');

    if (selected === q.answer) {
      const elapsed = getElapsedSeconds();
      locked = true;
      isPaused = false;
      updatePauseUI();
      btnEl.classList.add('correct');

      if (!records[currentIndex].done) {
        records[currentIndex].done = true;
        records[currentIndex].sec = elapsed;
      }

      updateDotsState();
      if (slot) {
        slot.innerHTML = '<div class="praise-banner">🌟 ' + q.praise + '</div>';
      }

      speakCantonese(q.praise, function () {
        const nextUnfinished = records.findIndex(function (r, i) {
          return i > currentIndex && !r.done;
        });
        if (nextUnfinished !== -1) {
          loadQuestion(nextUnfinished);
        } else {
          const anyUnfinished = records.findIndex(function (r) {
            return !r.done;
          });
          if (anyUnfinished !== -1) {
            loadQuestion(anyUnfinished);
          } else {
            finishQuiz();
          }
        }
      });
    } else {
      if (!records[currentIndex].done) {
        records[currentIndex].firstTry = false;
      }
      btnEl.classList.remove('wrong-shake');
      void btnEl.offsetWidth;
      btnEl.classList.add('wrong-shake');

      if (slot) {
        slot.innerHTML = '<div class="gentle-hint-box">💡 ' + q.hint + '</div>';
      }
      speakCantonese(q.hint);
    }
  }

  function finishQuiz() {
    stopAllAudioAndTimers();
    isPaused = false;
    accumulatedMs = 0;
    const quizSection = document.getElementById('quizSection');
    const resultCard = document.getElementById('resultCard');
    if (quizSection) quizSection.style.display = 'none';
    if (resultCard) resultCard.style.display = 'flex';
    updateDotsState();
    updatePauseUI();

    const tbody = document.getElementById('reportTbody');
    if (tbody) tbody.innerHTML = '';

    const parts = [];
    const skillMap = {};

    config.quizData.forEach(function (q, idx) {
      const rec = records[idx] || { done: true, firstTry: true, sec: 1 };
      const sec = rec.sec || 1;
      const statusStr = rec.firstTry ? '1次答對' : '需提示';
      const statusBadge = rec.firstTry ? '✅ 1次答對' : '💡 需提示';
      parts.push('Q' + (idx + 1) + ' ' + q.reportLabel + ': ' + sec + 's(' + statusStr + ')');

      if (tbody) {
        const tr = document.createElement('tr');
        tr.innerHTML =
          '<td>Q' + (idx + 1) + '</td>' +
          '<td>' + q.reportLabel + '</td>' +
          '<td>' + statusBadge + '</td>' +
          '<td>' + sec + 's</td>';
        tbody.appendChild(tr);
      }

      if (!skillMap[q.skill_id]) {
        skillMap[q.skill_id] = {
          dim: q.dim,
          skill_id: q.skill_id,
          level: q.level,
          total: 0,
          correct: 0,
          sumSec: 0
        };
      }
      skillMap[q.skill_id].total += 1;
      if (rec.firstTry) skillMap[q.skill_id].correct += 1;
      skillMap[q.skill_id].sumSec += sec;
    });

    const skillStats = Object.keys(skillMap).map(function (key) {
      const item = skillMap[key];
      return {
        dim: item.dim,
        skill_id: item.skill_id,
        level: item.level,
        total: item.total,
        correct: item.correct,
        avg_sec: Number((item.sumSec / item.total).toFixed(1))
      };
    });

    finalReportText =
      '【數學測驗回報】Day ' + config.day + '（' + config.theme + '） | ' + parts.join(' | ');

    if (global.LinglingReport && typeof global.LinglingReport.save === 'function') {
      global.LinglingReport.save(
        '數學探索島',
        'Maths Day ' + config.day + '（' + config.theme + '）',
        finalReportText,
        {
          term: config.term,
          skill_stats: skillStats
        }
      );
    }

    const closingLine =
      config.finishSpeech ||
      '嘩！玲玲完成晒全部' + config.theme + '挑戰喇，真係超級叻女！';
    speakCantonese(closingLine);
  }

  function copyReportCode() {
    if (!finalReportText) return;
    const btn = document.getElementById('copyBtn');
    const doneUI = function () {
      if (!btn) return;
      btn.textContent = '✅ 已複製進度暗號！';
      setTimeout(function () {
        btn.textContent = '📋 一鍵複製進度暗號俾 Anna 老師';
      }, 2200);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(finalReportText).then(doneUI).catch(function () {
        fallbackCopy(doneUI);
      });
    } else {
      fallbackCopy(doneUI);
    }
  }

  function fallbackCopy(cb) {
    const ta = document.createElement('textarea');
    ta.value = finalReportText;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(ta);
    if (cb) cb();
  }

  function init(userConfig) {
    config = Object.assign(
      {
        day: 1,
        theme: '數學大挑戰',
        term: 'K2-T1',
        rate: 0.75,
        pitch: 1.05,
        finishSpeech: '',
        quizData: []
      },
      userConfig || {}
    );

    records = config.quizData.map(function () {
      return { done: false, firstTry: true, sec: 0 };
    });

    currentIndex = 0;
    locked = false;
    quizStarted = false;
    isPaused = false;
    accumulatedMs = 0;
    qStartTime = 0;
    finalReportText = '';

    ensureBaseStyles();
    ensurePauseControls();
    initDots();
    updatePauseUI();
  }

  // 頁面離開或切換分頁時自動靜音清場
  global.addEventListener('pagehide', stopAllAudioAndTimers);
  global.addEventListener('beforeunload', stopAllAudioAndTimers);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllAudioAndTimers();
  });

  const engine = {
    version: '2.0',
    init: init,
    startQuiz: startQuiz,
    jumpToQuestion: jumpToQuestion,
    replayCurrentQuestion: replayCurrentQuestion,
    stopAllAudioAndTimers: stopAllAudioAndTimers,
    speakCantonese: speakCantonese,
    speakItem: speakItem,
    togglePause: togglePause,
    playTapPop: playTapPop,
    toggleLit: toggleLit,
    copyReportCode: copyReportCode
  };

  global.LinglingMathEngine = engine;

  // 兼容單頁 HTML inline onclick 呼叫
  global.startQuiz = startQuiz;
  global.replayCurrentQuestion = replayCurrentQuestion;
  global.stopAllAudioAndTimers = stopAllAudioAndTimers;
  global.copyReportCode = copyReportCode;
  global.toggleBlockLit = toggleLit;
  global.toggleCubeLit = toggleLit;
  global.speakItem = speakItem;
  global.toggleMathPause = togglePause;
})(window);
