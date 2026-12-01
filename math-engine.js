/* =========================================================
 * 玲玲學習樂園 - 數學探索島全站共用引擎 (math-engine.js v1.0)
 * 內置防護：
 * 1. iPad Safari 防 GC 廣東話語音池 + 動態超時防截斷 + speakToken 場次隔離
 * 2. 頂部 40px 隨按即跳導航（一次生成 DOM，只切換狀態，絕不失靈）
 * 3. 靜音自主點數輕快音效（絕不報數）
 * 4. 自動結算成績表 + report-hub.js?v=4 雙保險上報 + 一鍵複製暗號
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
  let locked = false;
  let quizStarted = false;
  let finalReportText = '';
  let records = [];
  let dotButtons = [];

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

  // 確保頂部進度圓點具備 40px 觸控熱區（防單頁樣式過細）
  function ensureBaseStyles() {
    if (document.getElementById('math-engine-base-style')) return;
    const style = document.createElement('style');
    style.id = 'math-engine-base-style';
    style.textContent =
      '.step-dot { min-width: 40px; min-height: 40px; font-size: 0.95rem; touch-action: manipulation; }';
    document.head.appendChild(style);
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
    qStartTime = Date.now();

    const q = config.quizData[idx];
    const qTextEl = document.getElementById('qText');
    const feedbackEl = document.getElementById('feedbackSlot');
    const visualEl = document.getElementById('visualBox');
    const gridEl = document.getElementById('optionsGrid');

    if (qTextEl) qTextEl.textContent = 'Q' + (idx + 1) + '. ' + q.text;
    if (feedbackEl) feedbackEl.innerHTML = '';
    if (visualEl) {
      visualEl.innerHTML = typeof q.render === 'function' ? q.render() : (q.html || '');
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
      locked = true;
      btnEl.classList.add('correct');

      const elapsed = Math.max(1, Math.round((Date.now() - qStartTime) / 1000));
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
    const quizSection = document.getElementById('quizSection');
    const resultCard = document.getElementById('resultCard');
    if (quizSection) quizSection.style.display = 'none';
    if (resultCard) resultCard.style.display = 'flex';
    updateDotsState();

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
    finalReportText = '';

    ensureBaseStyles();
    initDots();
  }

  // 頁面離開或切換分頁時自動靜音清場
  global.addEventListener('pagehide', stopAllAudioAndTimers);
  global.addEventListener('beforeunload', stopAllAudioAndTimers);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllAudioAndTimers();
  });

  const engine = {
    init: init,
    startQuiz: startQuiz,
    jumpToQuestion: jumpToQuestion,
    replayCurrentQuestion: replayCurrentQuestion,
    stopAllAudioAndTimers: stopAllAudioAndTimers,
    speakCantonese: speakCantonese,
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
})(window);
