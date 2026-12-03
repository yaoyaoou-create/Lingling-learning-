/**
 * 玲玲學習樂園 — 中文 AI 課堂與 3D 盲測闖關全站共用引擎 (cn-engine.js v2.0)
 * 100% 向下相容 v1.0，舊課件無需修改
 *
 * v2.0 核心理念：「只抽底層水電，絕不鎖死課本玩法」
 * 1. 底層水電：iPad Safari 廣東話原生 TTS 防 GC 語音池 + speakToken 場次隔離 + 動態保險秒數公式
 *    Math.max(12000, text.length * 480 + 3000)，絕不切斷長句讚美
 * 2. 新增 oral_blank：課本睇圖開口填空揭曉（支援單空格／雙空格＋大圖卡＋讀完揭曉放煙花播答案）
 * 3. 升級 poem_read：支援每句配生活圖示（物件陣列）亦相容純字串陣列
 * 4. 新增 custom 自由舞台：單頁可自由編寫任何課本專屬互動，並直接調用引擎 api（speak/fireworks/next 等）
 * 5. 靜音紅圈認字牆、零劇透盲聽與拼句、自動對接 report-hub.js?v=4 與貼紙獎勵
 */
(function (global) {
  'use strict';

  global.utterancePool = global.utterancePool || [];

  let cfg = null;
  let stageIdx = 0;
  let subIdx = 0;
  let speakToken = 0;
  let speakDelayTimer = null;
  let activeTimer = null;
  let fallbackTimer = null;
  let countdownTimer = null;
  let locked = false;
  let started = false;
  let stageStartMs = 0;
  let dotButtons = [];
  let stageDoneState = [];
  let skillBuckets = {};
  let circledSet = {};
  let errorWords = [];
  let errorDetailTags = [];
  let originalQuestionSpeech = '';
  let finalReportText = '';

  // 輕快點擊音效（靜音紅圈認字與點數用，絕不讀字）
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
      osc.frequency.setValueAtTime(560, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(840, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.09);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.09);
    } catch (e) {}
  }

  function stopAllAudioAndTimers() {
    speakToken++;
    if (speakDelayTimer) { clearTimeout(speakDelayTimer); speakDelayTimer = null; }
    if (activeTimer) { clearTimeout(activeTimer); activeTimer = null; }
    if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (global.speechSynthesis) {
      try { global.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function speakCantonese(text, onDone, customRate) {
    stopAllAudioAndTimers();
    const myToken = speakToken;
    const safeText = String(text || '');
    if (!global.speechSynthesis || !safeText) {
      if (onDone) {
        activeTimer = setTimeout(function () {
          activeTimer = null;
          if (myToken !== speakToken) return;
          onDone();
        }, 800);
      }
      return;
    }

    // 強制動態保險秒數公式：Math.max(12000, text.length * 480 + 3000)
    const fallbackMs = Math.max(12000, safeText.length * 480 + 3000);

    speakDelayTimer = setTimeout(function () {
      speakDelayTimer = null;
      if (myToken !== speakToken) return;

      const u = new SpeechSynthesisUtterance(safeText);
      u.lang = 'zh-HK';
      u.rate = typeof customRate === 'number' ? customRate : ((cfg && cfg.rate) || 0.76);
      u.pitch = (cfg && cfg.pitch) || 1.05;

      const voices = global.speechSynthesis.getVoices();
      const hk = voices.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('zh-hk') !== -1; }) ||
                 voices.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('yue') !== -1; });
      if (hk) u.voice = hk;

      global.utterancePool.push(u);
      if (global.utterancePool.length > 20) global.utterancePool.shift();

      let finished = false;
      function doneOnce() {
        if (myToken !== speakToken || finished) return;
        finished = true;
        if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
        if (onDone) {
          activeTimer = setTimeout(function () {
            activeTimer = null;
            if (myToken !== speakToken) return;
            onDone();
          }, 700);
        }
      }

      u.onend = doneOnce;
      u.onerror = doneOnce;
      if (onDone) fallbackTimer = setTimeout(doneOnce, fallbackMs);

      try { global.speechSynthesis.speak(u); } catch (e) { doneOnce(); }
    }, 90);
  }

  function launchFireworks() {
    let layer = document.getElementById('llConfettiLayer');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'llConfettiLayer';
      layer.className = 'll-confetti-layer';
      document.body.appendChild(layer);
    }
    const icons = ['🌟', '🏮', '🎉', '✨', '💖', '🎊'];
    for (let i = 0; i < 18; i++) {
      const sp = document.createElement('span');
      sp.className = 'll-confetti-piece';
      sp.textContent = icons[i % icons.length];
      sp.style.left = (5 + Math.random() * 90) + '%';
      sp.style.animationDelay = (Math.random() * 0.25) + 's';
      layer.appendChild(sp);
      setTimeout(function () { sp.remove(); }, 1600);
    }
  }

  function recordSkill(meta, isCorrect, sec) {
    if (!meta || !meta.skill_id) return;
    const id = meta.skill_id;
    if (!skillBuckets[id]) {
      skillBuckets[id] = {
        dim: meta.dim || 'LIS',
        skill_id: id,
        level: meta.level || 'L1',
        total: 0,
        correct: 0,
        totalSec: 0
      };
    }
    skillBuckets[id].total += 1;
    if (isCorrect) skillBuckets[id].correct += 1;
    skillBuckets[id].totalSec += Math.max(0.5, sec || 1);
  }

  function recordError(stageTag, word) {
    if (!word) return;
    const w = String(word).trim();
    if (w && errorWords.indexOf(w) === -1) errorWords.push(w);
    const tag = stageTag ? (stageTag + ':' + w) : w;
    if (errorDetailTags.indexOf(tag) === -1) errorDetailTags.push(tag);
  }

  function setAnnaText(text, speechToSave) {
    const el = document.getElementById('llAnnaText');
    if (el) el.textContent = text || '';
    if (speechToSave !== undefined) originalQuestionSpeech = speechToSave;
  }

  function setFeedback(text, type) {
    const slot = document.getElementById('llFeedbackSlot');
    if (!slot) return;
    if (!text) { slot.innerHTML = ''; return; }
    slot.innerHTML = '<span class="ll-feedback-pill ' + (type === 'ok' ? 'ok' : 'hint') + '">' + text + '</span>';
  }

  function pickDistractors(excludeArr, count) {
    const pool = (cfg.allLearnedWords || []).filter(function (w) {
      return excludeArr.indexOf(w) === -1;
    });
    const shuffled = pool.slice().sort(function () { return Math.random() - 0.5; });
    return shuffled.slice(0, count);
  }

  function buildShell() {
    const root = document.getElementById('cnApp') || document.body;
    document.body.classList.add('ll-app');
    root.innerHTML =
      '<div class="ll-shell">' +
        '<div class="ll-topbar">' +
          '<div class="ll-top-row">' +
            '<a class="ll-back-btn" id="llBackBtn" href="' + (cfg.backUrl || 'index.html') + '">🏠 返回</a>' +
            '<h1 class="ll-title">' + (cfg.title || '中文 AI 課堂') + '</h1>' +
            (cfg.enableShuffle ? '<button type="button" class="ll-aux-btn" id="llShuffleBtn">🎲 洗牌</button>' : '') +
          '</div>' +
          '<div class="ll-dots-row" id="llStepDots"></div>' +
        '</div>' +
        '<div id="llStartScreen" class="ll-start-card">' +
          '<div class="ll-start-emoji">' + (cfg.heroEmoji || '🏮') + '</div>' +
          '<h2 class="ll-start-title">' + (cfg.title || '中文 AI 課堂') + '</h2>' +
          '<p class="ll-start-sub">' + (cfg.subtitle || '點擊下面大掣，同 Anna 老師開始今日中文課！') + '</p>' +
          '<button type="button" class="ll-primary-btn" id="llStartBtn">' + (cfg.startBtnText || '🔊 開始上課！') + '</button>' +
        '</div>' +
        '<div id="llMainWrap" style="display:none; flex-direction:column; gap:12px;">' +
          '<div class="ll-anna-banner" id="llAnnaBanner">' +
            '<div class="ll-anna-left">' +
              '<span class="ll-anna-avatar">👩‍🏫</span>' +
              '<div class="ll-anna-text" id="llAnnaText">準備好未呀？</div>' +
            '</div>' +
            '<span class="ll-replay-pill">🔊 聽題目</span>' +
          '</div>' +
          '<div class="ll-stage-card">' +
            '<div class="ll-feedback-slot" id="llFeedbackSlot"></div>' +
            '<div id="llStageBody" style="width:100%; display:flex; flex-direction:column; align-items:center; gap:14px;"></div>' +
          '</div>' +
        '</div>' +
        '<div id="llResultCard" class="ll-result-card" style="display:none;">' +
          '<div style="font-size:3.5rem;">🏆</div>' +
          '<h2 style="margin:0; font-size:1.6rem; color:#B45309;">好叻女呀！今日中文大成功！</h2>' +
          '<span class="ll-cloud-badge">☁️ 戰報已自動同步至家長戰報箱與成長儀表板</span>' +
          '<div class="ll-report-box" id="llReportBox"></div>' +
          '<button type="button" class="ll-copy-btn" id="llCopyBtn">📋 一鍵複製進度暗號</button>' +
          '<a class="ll-back-btn" id="llResultBackBtn" href="' + (cfg.backUrl || 'index.html') + '">🏠 返回單元頁</a>' +
        '</div>' +
      '</div>';

    document.getElementById('llBackBtn').addEventListener('click', stopAllAudioAndTimers);
    document.getElementById('llResultBackBtn').addEventListener('click', stopAllAudioAndTimers);
    document.getElementById('llStartBtn').addEventListener('click', function () { startSession(0); });
    document.getElementById('llAnnaBanner').addEventListener('click', function () {
      if (originalQuestionSpeech) speakCantonese(originalQuestionSpeech);
    });
    document.getElementById('llCopyBtn').addEventListener('click', copyReport);

    const shBtn = document.getElementById('llShuffleBtn');
    if (shBtn) {
      shBtn.addEventListener('click', function () {
        cfg.stages.forEach(function (st) {
          if (Array.isArray(st.questions)) st.questions.sort(function () { return Math.random() - 0.5; });
        });
        jumpToStage(stageIdx);
      });
    }

    initDots();
  }

  function initDots() {
    const container = document.getElementById('llStepDots');
    if (!container) return;
    container.innerHTML = '';
    dotButtons = [];
    stageDoneState = cfg.stages.map(function () { return null; });
    cfg.stages.forEach(function (st, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'll-dot';
      btn.textContent = st.dotLabel || String(idx + 1);
      btn.addEventListener('click', function () {
        if (!started) startSession(idx);
        else jumpToStage(idx);
      });
      container.appendChild(btn);
      dotButtons.push(btn);
    });
    updateDots();
  }

  function updateDots() {
    const resEl = document.getElementById('llResultCard');
    const inResult = resEl && resEl.style.display === 'flex';
    dotButtons.forEach(function (btn, idx) {
      btn.classList.remove('current', 'done-ok', 'done-hint');
      if (started && !inResult && idx === stageIdx) btn.classList.add('current');
      else if (stageDoneState[idx] === 'ok') btn.classList.add('done-ok');
      else if (stageDoneState[idx] === 'hint') btn.classList.add('done-hint');
    });
  }

  function startSession(targetIdx) {
    started = true;
    document.getElementById('llStartScreen').style.display = 'none';
    document.getElementById('llResultCard').style.display = 'none';
    document.getElementById('llMainWrap').style.display = 'flex';
    jumpToStage(typeof targetIdx === 'number' ? targetIdx : 0);
  }

  function jumpToStage(idx) {
    stopAllAudioAndTimers();
    locked = false;
    if (idx >= cfg.stages.length) {
      finishAll();
      return;
    }
    stageIdx = idx;
    subIdx = 0;
    setFeedback('', '');
    updateDots();
    renderCurrentStage();
  }

  function renderCurrentStage() {
    const st = cfg.stages[stageIdx];
    const body = document.getElementById('llStageBody');
    body.innerHTML = '';
    setFeedback('', '');
    stageStartMs = Date.now();

    if (st.type === 'custom' && typeof st.render === 'function') renderCustomStage(st, body);
    else if (st.type === 'oral_blank') renderOralBlank(st, body);
    else if (st.type === 'split_learn') renderSplitLearn(st, body);
    else if (st.type === 'flashcard') renderFlashcard(st, body);
    else if (st.type === 'listen_pick') renderListenPick(st, body);
    else if (st.type === 'word_train') renderWordTrain(st, body);
    else if (st.type === 'sentence_blocks') renderSentenceBlocks(st, body);
    else if (st.type === 'poem_read') renderPoemRead(st, body);
    else if (st.type === 'red_circle') renderRedCircle(st, body);
    else if (st.type === 'grid_hunt') renderGridHunt(st, body);
  }

  // 0A. 自由創作舞台（v2.0 新增：100% 開放俾單頁按課本自由畫互動）
  function renderCustomStage(st, body) {
    const api = {
      speak: speakCantonese,
      stop: stopAllAudioAndTimers,
      setAnna: setAnnaText,
      setFeedback: setFeedback,
      playTapPop: playTapPop,
      fireworks: launchFireworks,
      recordSkill: recordSkill,
      recordError: recordError,
      stageIndex: stageIdx,
      stage: st,
      next: function (hadHint) {
        stageDoneState[stageIdx] = hadHint ? 'hint' : 'ok';
        jumpToStage(stageIdx + 1);
      }
    };
    st.render(body, api);
  }

  // 0B. 課本睇圖開口填空揭曉（v2.0 新增：支援單空格／雙空格＋大圖卡＋讀完揭曉）
  function renderOralBlank(st, body) {
    const items = st.items || [];
    const item = items[subIdx];
    if (!item) {
      stageDoneState[stageIdx] = 'ok';
      jumpToStage(stageIdx + 1);
      return;
    }

    const introPrefix = (subIdx === 0 && st.stageIntro) ? (st.stageIntro + ' ') : '';
    const qSpeech = item.questionSpeech || item.speech || '睇下下面幅圖，大聲講出完整句子啦！';
    setAnnaText(item.bannerText || st.bannerText || '睇下下面幅圖，自己大聲講出完整句子！', qSpeech);
    speakCantonese(introPrefix + qSpeech);

    const tag = document.createElement('div');
    tag.className = 'll-progress-tag';
    tag.textContent = (st.tagPrefix || ('第 ' + (stageIdx + 1) + ' 關')) + ' · 第 ' + (subIdx + 1) + ' / ' + items.length + ' 題';
    body.appendChild(tag);

    const board = document.createElement('div');
    board.className = 'll-sentence-board';
    const blankNodes = [];

    (item.parts || []).forEach(function (part) {
      if (typeof part === 'string') {
        const sp = document.createElement('span');
        sp.textContent = part;
        board.appendChild(sp);
      } else if (part && typeof part === 'object') {
        const slot = document.createElement('span');
        slot.className = 'll-blank-slot';
        slot.textContent = part.placeholder || '？';
        board.appendChild(slot);
        blankNodes.push({ el: slot, answer: part.answer || '' });
      }
    });
    body.appendChild(board);

    const picCard = document.createElement('div');
    picCard.className = 'll-picture-card';
    if (item.sceneHtml) {
      picCard.innerHTML = item.sceneHtml;
    } else {
      picCard.innerHTML =
        '<div class="ll-picture-scene">' + (item.scene || '🖼️') + '</div>' +
        (item.hint ? '<div class="ll-picture-hint">' + item.hint + '</div>' : '');
    }
    body.appendChild(picCard);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'll-speak-done-btn';
    btn.textContent = item.btnText || st.btnText || '🌟 我已經讀出嚟喇！';
    btn.addEventListener('click', function () {
      if (locked) return;
      locked = true;
      btn.disabled = true;

      blankNodes.forEach(function (b) {
        b.el.textContent = b.answer;
        b.el.classList.add('revealed');
      });

      const fullSentence = (item.parts || []).map(function (p) {
        return typeof p === 'string' ? p : (p.answer || '');
      }).join('');

      const sec = (Date.now() - stageStartMs) / 1000;
      recordSkill({
        dim: item.dim || st.dim || 'SEN',
        skill_id: item.skill_id || st.skill_id || 'CN-SEN-1',
        level: item.level || st.level || 'L1'
      }, true, sec);

      setFeedback('🌟 ' + (item.revealBanner || fullSentence), 'ok');
      launchFireworks();

      speakCantonese(item.revealSpeech || ('好叻女呀！' + fullSentence), function () {
        locked = false;
        if (subIdx + 1 < items.length) {
          subIdx++;
          renderCurrentStage();
        } else {
          stageDoneState[stageIdx] = 'ok';
          jumpToStage(stageIdx + 1);
        }
      });
    });
    body.appendChild(btn);
  }

  // 1. 視覺拆字 / 詞語預習 (CN-MOR-1)
  function renderSplitLearn(st, body) {
    const intro = st.introZh || '點一點下面嘅字卡，聽下 Anna 老師點樣用故事記住佢！';
    setAnnaText(intro, intro);
    speakCantonese(intro);

    const grid = document.createElement('div');
    grid.className = 'll-grid-2';
    st.items.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'll-opt-btn';
      btn.innerHTML =
        (item.emoji ? '<span class="ll-opt-emoji">' + item.emoji + '</span>' : '') +
        '<span style="font-size:2rem; color:#B45309;">' + item.word + '</span>' +
        (item.parts ? '<span class="ll-opt-sub">' + item.parts + '</span>' : '');
      btn.addEventListener('click', function () {
        btn.classList.add('selected-lit');
        const sp = item.speech || item.word;
        setAnnaText(item.tip || sp, sp);
        speakCantonese(sp);
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'll-primary-btn';
    nextBtn.textContent = st.nextLabel || '下一關 ➡️';
    nextBtn.addEventListener('click', function () {
      stageDoneState[stageIdx] = 'ok';
      if (st.skill_id) recordSkill(st, true, (Date.now() - stageStartMs) / 1000);
      jumpToStage(stageIdx + 1);
    });
    body.appendChild(nextBtn);
  }

  // 2. 10 秒純文字閃卡 (CN-REC-1)
  function renderFlashcard(st, body) {
    const item = st.items[subIdx];
    const intro = '魔法蛋孵出嚟喇！睇下 10 秒內認唔認得呢個字，大聲讀出嚟！';
    setAnnaText(intro, intro);
    if (subIdx === 0) speakCantonese(intro);

    let secLeft = 10;
    const timerBadge = document.createElement('div');
    timerBadge.style.cssText = 'font-size:1.1rem; font-weight:900; color:#EA580C;';
    timerBadge.textContent = '⏱️ 10 秒';
    body.appendChild(timerBadge);

    const card = document.createElement('div');
    card.style.cssText = 'font-size:4.2rem; font-weight:900; color:#1E293B; padding:24px 44px; background:#FFFBEB; border:4px solid #FCD34D; border-radius:28px;';
    card.textContent = item.word;
    body.appendChild(card);

    countdownTimer = setInterval(function () {
      secLeft--;
      timerBadge.textContent = secLeft > 0 ? ('⏱️ ' + secLeft + ' 秒') : '⏰ 時間到，慢慢讀都得！';
      if (secLeft <= 0) { clearInterval(countdownTimer); countdownTimer = null; }
    }, 1000);

    const row = document.createElement('div');
    row.className = 'll-speak-row';
    function judge(ok) {
      if (locked) return;
      locked = true;
      stopAllAudioAndTimers();
      const sec = (Date.now() - stageStartMs) / 1000;
      recordSkill({ dim: st.dim || 'REC', skill_id: st.skill_id || 'CN-REC-1', level: st.level || 'L1' }, ok, sec);
      if (!ok) recordError('閃卡', item.word);
      if (ok) launchFireworks();
      setFeedback(ok ? '🌟 認得啦：' + item.word : '🌱 記住佢係：' + item.word, ok ? 'ok' : 'hint');
      speakCantonese(ok ? ('好叻女呀！呢個字就係' + item.word + '！') : ('唔緊要，呢個字係' + item.word + '，一齊讀一次！'), function () {
        locked = false;
        if (subIdx + 1 < st.items.length) {
          subIdx++;
          renderCurrentStage();
        } else {
          stageDoneState[stageIdx] = 'ok';
          jumpToStage(stageIdx + 1);
        }
      });
    }
    const b1 = document.createElement('button');
    b1.type = 'button';
    b1.className = 'll-fact-btn-self';
    b1.textContent = '🌟 自己讀啱';
    b1.addEventListener('click', function () { judge(true); });
    const b2 = document.createElement('button');
    b2.type = 'button';
    b2.className = 'll-fact-btn-mom';
    b2.textContent = '🌱 聽老師提示';
    b2.addEventListener('click', function () { judge(false); });
    row.appendChild(b1);
    row.appendChild(b2);
    body.appendChild(row);
  }

  // 3. 無圖聽音辨字／辨詞（嚴格零劇透，答對後先揭曉）
  function renderListenPick(st, body) {
    const q = st.questions[subIdx];
    let hadWrong = false;
    const displayBanner = q.bannerText || '留心聽下 Anna 老師讀咩字詞，揀出啱嘅字卡！';
    const fullSpeech = (subIdx === 0 && st.stageIntro ? (st.stageIntro + ' ') : '') + q.speech;
    setAnnaText(displayBanner, q.speech);
    speakCantonese(fullSpeech);

    const listenBtn = document.createElement('button');
    listenBtn.type = 'button';
    listenBtn.className = 'll-pulse-btn';
    listenBtn.innerHTML = '<span class="ll-pulse-icon">' + (q.sceneEmoji || '👂') + '</span><span class="ll-pulse-label">🔊 重聽題目</span>';
    listenBtn.addEventListener('click', function () { speakCantonese(originalQuestionSpeech); });
    body.appendChild(listenBtn);

    const grid = document.createElement('div');
    grid.className = q.options.length === 3 ? 'll-grid-3' : 'll-grid-2';
    q.options.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'll-opt-btn';
      btn.style.fontSize = '1.9rem';
      btn.textContent = opt;
      btn.addEventListener('click', function () {
        if (locked) return;
        if (opt === q.answer) {
          locked = true;
          btn.classList.add('correct-pop');
          launchFireworks();
          const sec = (Date.now() - stageStartMs) / 1000;
          recordSkill({ dim: q.dim || st.dim || 'LIS', skill_id: q.skill_id || st.skill_id || 'CN-LIS-1', level: q.level || st.level || 'L1' }, !hadWrong, sec);
          setFeedback('🎉 答啱咗！係「' + q.answer + '」', 'ok');
          speakCantonese(q.praise || ('答啱咗！呢個就係' + q.answer + '，好叻女呀！'), function () {
            locked = false;
            if (subIdx + 1 < st.questions.length) {
              subIdx++;
              renderCurrentStage();
            } else {
              stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
              jumpToStage(stageIdx + 1);
            }
          });
        } else {
          hadWrong = true;
          recordError('聽音', q.answer);
          btn.classList.add('wrong-shake');
          setTimeout(function () { btn.classList.remove('wrong-shake'); }, 420);
          const hint = q.hint || '試吓隔離嗰張字卡啦，再留心聽多一次！';
          setFeedback('💡 ' + hint, 'hint');
          speakCantonese(hint);
        }
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);
  }

  // 4. 雙字詞語小火車 (CN-MOR-2 / CN-MOR-3)
  function renderWordTrain(st, body) {
    const q = st.questions[subIdx];
    let hadWrong = false;
    const displayBanner = q.bannerText || '幫小火車搵返啱嘅車廂，拼成一個完整詞語！';
    const fullSpeech = q.speech || ('請幫「' + q.fixed + '」字搵佢嘅好朋友！');
    setAnnaText(displayBanner, fullSpeech);
    speakCantonese(fullSpeech);

    const train = document.createElement('div');
    train.style.cssText = 'display:flex; align-items:center; justify-content:center; gap:10px; font-size:2.4rem; font-weight:900;';
    const leftBox = '<span style="padding:12px 22px; background:#FEF3C7; border:4px solid #F59E0B; border-radius:18px;">' + (q.blankPos === 'first' ? '？' : q.fixed) + '</span>';
    const rightBox = '<span style="padding:12px 22px; background:#DBEAFE; border:4px solid #3B82F6; border-radius:18px;">' + (q.blankPos === 'first' ? q.fixed : '？') + '</span>';
    train.innerHTML = '🚂 ' + leftBox + ' + ' + rightBox;
    body.appendChild(train);

    let opts = Array.isArray(q.options) && q.options.length ? q.options.slice() : null;
    if (!opts) {
      opts = [q.answer].concat(pickDistractors([q.answer, q.fixed], 3));
      opts.sort(function () { return Math.random() - 0.5; });
    }

    const grid = document.createElement('div');
    grid.className = 'll-grid-2';
    opts.forEach(function (opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'll-opt-btn';
      btn.style.fontSize = '2rem';
      btn.textContent = opt;
      btn.addEventListener('click', function () {
        if (locked) return;
        if (opt === q.answer) {
          locked = true;
          btn.classList.add('correct-pop');
          launchFireworks();
          const fullWord = q.blankPos === 'first' ? (q.answer + q.fixed) : (q.fixed + q.answer);
          const sec = (Date.now() - stageStartMs) / 1000;
          recordSkill({ dim: q.dim || st.dim || 'MOR', skill_id: q.skill_id || st.skill_id || 'CN-MOR-2', level: q.level || st.level || 'L1' }, !hadWrong, sec);
          setFeedback('🚂 嘟嘟！拼成「' + fullWord + '」！', 'ok');
          speakCantonese(q.praise || ('好叻女呀！小火車拼成咗' + fullWord + '！'), function () {
            locked = false;
            if (subIdx + 1 < st.questions.length) {
              subIdx++;
              renderCurrentStage();
            } else {
              stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
              jumpToStage(stageIdx + 1);
            }
          });
        } else {
          hadWrong = true;
          recordError('火車', q.fullWord || (q.fixed + q.answer));
          btn.classList.add('wrong-shake');
          setTimeout(function () { btn.classList.remove('wrong-shake'); }, 420);
          setFeedback('💡 呢節車廂唔太夾喎，試吓第二張！', 'hint');
          speakCantonese('呢個唔係佢嘅好朋友喎，試吓隔離嗰張啦！');
        }
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);
  }

  // 5. 句式積木重組（零劇透，答對後揭曉）
  function renderSentenceBlocks(st, body) {
    const q = st.questions[subIdx];
    let hadWrong = false;
    const chosen = [];
    const displayBanner = q.bannerText || '聽下 Anna 老師讀嘅句子，按次序排好積木！';
    setAnnaText(displayBanner, q.speech);
    speakCantonese(q.speech);

    const slotRow = document.createElement('div');
    slotRow.className = 'll-slot-row';
    body.appendChild(slotRow);

    const pool = document.createElement('div');
    pool.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:center; gap:10px;';
    const scrambled = q.blocks.slice().sort(function () { return Math.random() - 0.5; });

    function refreshSlots() {
      slotRow.innerHTML = '';
      if (chosen.length === 0) {
        slotRow.innerHTML = '<span style="color:#94A3B8; font-weight:700;">點下面積木放上嚟…</span>';
        return;
      }
      chosen.forEach(function (item, idx) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'll-slot-chip';
        chip.textContent = item.text;
        chip.addEventListener('click', function () {
          if (locked) return;
          item.btn.classList.remove('used');
          chosen.splice(idx, 1);
          refreshSlots();
        });
        slotRow.appendChild(chip);
      });
    }
    refreshSlots();

    scrambled.forEach(function (txt) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'll-tile-btn';
      b.textContent = txt;
      b.addEventListener('click', function () {
        if (locked || b.classList.contains('used')) return;
        playTapPop();
        b.classList.add('used');
        chosen.push({ text: txt, btn: b });
        refreshSlots();

        if (chosen.length === q.blocks.length) {
          const built = chosen.map(function (c) { return c.text; }).join('');
          const target = q.blocks.join('');
          if (built === target) {
            locked = true;
            launchFireworks();
            const sec = (Date.now() - stageStartMs) / 1000;
            recordSkill({ dim: q.dim || st.dim || 'SEN', skill_id: q.skill_id || st.skill_id || 'CN-SEN-1', level: q.level || st.level || 'L1' }, !hadWrong, sec);
            setFeedback('🎉 排啱咗！「' + target + '」', 'ok');
            speakCantonese(q.praise || ('好犀利呀！句子係：' + target), function () {
              locked = false;
              if (subIdx + 1 < st.questions.length) {
                subIdx++;
                renderCurrentStage();
              } else {
                stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
                jumpToStage(stageIdx + 1);
              }
            });
          } else {
            hadWrong = true;
            recordError('句式', target);
            setFeedback('💡 次序差少少喎，點上面積木攞返落嚟再排！', 'hint');
            speakCantonese('次序差少少喎，再聽一次句說話慢慢排！');
          }
        }
      });
      pool.appendChild(b);
    });
    body.appendChild(pool);
  }

  // 6. 兒歌逐句慢速跟讀 (CN-CTX-1，v2.0 支援圖示物件或純字串)
  function renderPoemRead(st, body) {
    const intro = st.introZh || '可以撳「聽全首」，或者逐句慢慢跟住讀！';
    const rawTexts = (st.lines || []).map(function (line) {
      return typeof line === 'string' ? line : (line.text || '');
    });
    const fullPoem = (st.poemTitle ? (st.poemTitle + '。') : '') + rawTexts.join('');
    setAnnaText(intro, fullPoem);
    speakCantonese(intro);

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'll-copy-btn';
    allBtn.textContent = '🎵 聽全首兒歌';
    allBtn.addEventListener('click', function () { speakCantonese(fullPoem, null, 0.78); });
    body.appendChild(allBtn);

    const list = document.createElement('div');
    list.className = 'll-poem-list';
    (st.lines || []).forEach(function (line) {
      const isObj = line && typeof line === 'object';
      const lineText = isObj ? (line.text || '') : String(line || '');
      const lineIcon = isObj && line.icon ? line.icon : '';

      const row = document.createElement('div');
      row.className = 'll-poem-line';

      const left = document.createElement('div');
      left.className = 'll-poem-left';
      if (lineIcon) {
        const ic = document.createElement('span');
        ic.className = 'll-poem-icon';
        ic.textContent = lineIcon;
        left.appendChild(ic);
      }
      const tx = document.createElement('span');
      tx.className = 'll-poem-text';
      tx.textContent = lineText;
      left.appendChild(tx);

      const sp = document.createElement('button');
      sp.type = 'button';
      sp.className = 'll-poem-speak-btn';
      sp.textContent = '🔊 聽呢句';
      sp.addEventListener('click', function () { speakCantonese(lineText, null, 0.78); });

      row.appendChild(left);
      row.appendChild(sp);
      list.appendChild(row);
    });
    body.appendChild(list);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'll-primary-btn';
    nextBtn.textContent = st.nextLabel || '讀完喇，下一關 ➡️';
    nextBtn.addEventListener('click', function () {
      stageDoneState[stageIdx] = 'ok';
      recordSkill({ dim: st.dim || 'CTX', skill_id: st.skill_id || 'CN-CTX-1', level: st.level || 'L1' }, true, (Date.now() - stageStartMs) / 1000);
      jumpToStage(stageIdx + 1);
    });
    body.appendChild(nextBtn);
  }

  // 7. 靜音紅圈認字方格牆 (CN-REC-2 / CN-REC-3，嚴禁發聲讀字)
  function renderRedCircle(st, body) {
    const intro = st.introZh || '睇下字牆入面邊啲字你認得，自己大聲讀出嚟再點佢畫個紅圈！';
    setAnnaText(intro, intro);
    speakCantonese(intro);

    const wall = document.createElement('div');
    wall.className = 'll-char-wall';
    st.chars.forEach(function (ch) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'll-char-cell' + (circledSet[ch] ? ' circled' : '');
      cell.textContent = ch;
      cell.addEventListener('click', function () {
        playTapPop();
        if (circledSet[ch]) {
          delete circledSet[ch];
          cell.classList.remove('circled');
        } else {
          circledSet[ch] = true;
          cell.classList.add('circled');
        }
      });
      wall.appendChild(cell);
    });
    body.appendChild(wall);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'll-primary-btn';
    nextBtn.textContent = st.nextLabel || '圈好晒，完成！🏆';
    nextBtn.addEventListener('click', function () {
      const total = st.chars.length;
      const okCount = st.chars.filter(function (c) { return !!circledSet[c]; }).length;
      const sec = (Date.now() - stageStartMs) / 1000;
      const sid = st.skill_id || 'CN-REC-2';
      if (!skillBuckets[sid]) {
        skillBuckets[sid] = {
          dim: st.dim || 'REC',
          skill_id: sid,
          level: st.level || 'L1',
          total: total,
          correct: okCount,
          totalSec: sec
        };
      }
      stageDoneState[stageIdx] = 'ok';
      jumpToStage(stageIdx + 1);
    });
    body.appendChild(nextBtn);
  }

  // 8. 4×4 語境尋寶 (CN-CTX-2)
  function renderGridHunt(st, body) {
    const q = st.questions[subIdx];
    let hadWrong = false;
    const displayBanner = q.bannerText || '喺 4×4 字寶寶陣列入面，搵出老師讀嘅嗰隻字！';
    setAnnaText(displayBanner, q.speech);
    speakCantonese(q.speech);

    let cells = Array.isArray(q.grid) && q.grid.length ? q.grid.slice() : null;
    if (!cells) {
      cells = [q.answer].concat(pickDistractors([q.answer], 15));
      cells.sort(function () { return Math.random() - 0.5; });
    }

    const grid = document.createElement('div');
    grid.className = 'll-grid-4';
    cells.forEach(function (ch) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'll-opt-btn';
      btn.style.minHeight = '66px';
      btn.style.fontSize = '1.75rem';
      btn.textContent = ch;
      btn.addEventListener('click', function () {
        if (locked) return;
        if (ch === q.answer) {
          locked = true;
          btn.classList.add('correct-pop');
          launchFireworks();
          const sec = (Date.now() - stageStartMs) / 1000;
          recordSkill({ dim: q.dim || st.dim || 'CTX', skill_id: q.skill_id || st.skill_id || 'CN-CTX-2', level: q.level || st.level || 'L2' }, !hadWrong, sec);
          setFeedback('🎉 尋寶成功！搵到「' + q.answer + '」字！', 'ok');
          speakCantonese(q.praise || ('好眼力呀！搵到' + q.answer + '字喇！'), function () {
            locked = false;
            if (subIdx + 1 < st.questions.length) {
              subIdx++;
              renderCurrentStage();
            } else {
              stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
              jumpToStage(stageIdx + 1);
            }
          });
        } else {
          hadWrong = true;
          recordError('尋寶', q.answer);
          btn.classList.add('wrong-shake');
          setTimeout(function () { btn.classList.remove('wrong-shake'); }, 400);
          setFeedback('💡 再仔細望望周圍嘅字寶寶！', 'hint');
        }
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);
  }

  function finishAll() {
    stopAllAudioAndTimers();
    document.getElementById('llMainWrap').style.display = 'none';
    document.getElementById('llResultCard').style.display = 'flex';
    updateDots();
    launchFireworks();

    const circledArr = Object.keys(circledSet);
    const skillStats = Object.keys(skillBuckets).map(function (k) {
      const b = skillBuckets[k];
      return {
        dim: b.dim,
        skill_id: b.skill_id,
        level: b.level,
        total: b.total,
        correct: b.correct,
        avg_sec: Math.round((b.totalSec / Math.max(1, b.total)) * 10) / 10
      };
    });

    const lines = ['【' + (cfg.subject || '中文AI課堂') + '｜' + (cfg.lesson || cfg.title) + '】'];
    if (circledArr.length) lines.push('圈出識字清單: ' + circledArr.join('、'));
    lines.push('錯誤字詞: ' + (errorDetailTags.length ? errorDetailTags.join(', ') : '無（全數通過）'));
    finalReportText = lines.join('\n');

    document.getElementById('llReportBox').textContent = finalReportText;

    if (global.LinglingReport && typeof global.LinglingReport.save === 'function') {
      const meta = {
        term: cfg.term || 'K2-T1',
        skill_stats: skillStats,
        error_words: errorWords
      };
      if (circledArr.length) meta.circled_chars = circledArr;
      global.LinglingReport.save(
        cfg.subject || '中文AI課堂',
        cfg.lesson || cfg.title || '中文課堂',
        finalReportText,
        meta
      );
    }

    speakCantonese(cfg.finishSpeech || '嘩！玲玲完成晒今日嘅中文任務喇，真係超級叻女！');
  }

  function fallbackCopy(cb) {
    const ta = document.createElement('textarea');
    ta.value = finalReportText;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    if (cb) cb();
  }

  function copyReport() {
    if (!finalReportText) return;
    const btn = document.getElementById('llCopyBtn');
    const doneUI = function () {
      if (!btn) return;
      btn.textContent = '✅ 已複製進度暗號！';
      setTimeout(function () { btn.textContent = '📋 一鍵複製進度暗號'; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(finalReportText).then(doneUI).catch(function () { fallbackCopy(doneUI); });
    } else {
      fallbackCopy(doneUI);
    }
  }

  global.addEventListener('pagehide', stopAllAudioAndTimers);
  global.addEventListener('beforeunload', stopAllAudioAndTimers);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllAudioAndTimers();
  });

  global.LinglingCnEngine = {
    init: function (userCfg) {
      cfg = userCfg || {};
      stageIdx = 0;
      subIdx = 0;
      locked = false;
      started = false;
      skillBuckets = {};
      circledSet = {};
      errorWords = [];
      errorDetailTags = [];
      originalQuestionSpeech = '';
      finalReportText = '';

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', buildShell);
      } else {
        buildShell();
      }
    },
    speak: speakCantonese,
    stop: stopAllAudioAndTimers,
    playTapPop: playTapPop,
    fireworks: launchFireworks
  };
})(window);
