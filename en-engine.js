/**
 * 玲玲學習樂園 — 英文 AI 課堂與 3D 闖關全站共用引擎 (en-engine.js v1.0)
 * 設計鐵律：
 * 1. 全程透過 voice-engine.js?v=1 (window.LinglingVoice) 播音，嚴禁自寫 AudioContext
 * 2. 首次點擊啟動掣同步呼叫 LinglingVoice.unlock()，防 iPad Safari 無聲
 * 3. 答對／口語打卡均等待語音播完回調 + 700ms 緩衝才跳題，絕不寫死短秒數切斷語音
 * 4. 支援口語兩粒純事實掣（🌟 自己讀到 / 🌱 跟住媽媽讀），兩粒均即時放煙花
 * 5. 拼寫關卡自動歸類 BONUS 超前加分區（不亮紅燈、不扣核心準確率）
 * 6. 自動對接 report-hub.js?v=4 上報香港 K2 客觀五維微技能與錯題字詞
 */
(function (global) {
    'use strict';

    let cfg = null;
    let stageIdx = 0;
    let subIdx = 0;
    let runToken = 0;
    let stepTimer = null;
    let locked = false;
    let started = false;
    let stageStartMs = 0;
    let dotButtons = [];
    let stageDoneState = []; // 'ok' | 'hint' | null
    let skillBuckets = {};   // key: skill_id -> { dim, skill_id, level, total, correct, totalSec }
    let errorWords = [];
    let bonusNotes = [];
    let speakNotes = [];
    let currentReplayFn = null;
    let finalReportText = '';

    // 工具：安全呼叫 voice-engine.js
    function V() {
        return global.LinglingVoice || {
            unlock: function () {},
            stop: function () {},
            playZh: function (t, cb) { if (cb) setTimeout(cb, 500); },
            playMp3: function (f, cb) { if (cb) setTimeout(cb, 500); },
            playHybrid: function (z, f, cb) { if (cb) setTimeout(cb, 600); },
            playQueue: function (q, cb) { if (cb) setTimeout(cb, 600); }
        };
    }

    function clearTimersAndAudio() {
        runToken++;
        if (stepTimer) {
            clearTimeout(stepTimer);
            stepTimer = null;
        }
        V().stop();
    }

    function audioFile(key) {
        if (!key) return '';
        if (cfg && cfg.audioMap && cfg.audioMap[key]) return cfg.audioMap[key];
        return key;
    }

    function launchFireworks() {
        let layer = document.getElementById('llConfettiLayer');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'llConfettiLayer';
            layer.className = 'll-confetti-layer';
            document.body.appendChild(layer);
        }
        const icons = ['🌟', '✨', '🎉', '🎊', '💖', '🎈'];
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
                dim: meta.dim || 'VOC',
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

    function addErrorWord(w) {
        if (!w) return;
        const s = String(w).trim();
        if (s && errorWords.indexOf(s) === -1) errorWords.push(s);
    }

    function setAnnaText(text, replayFn) {
        const el = document.getElementById('llAnnaText');
        if (el) el.textContent = text || '';
        currentReplayFn = replayFn || null;
    }

    function setFeedback(text, type) {
        const slot = document.getElementById('llFeedbackSlot');
        if (!slot) return;
        if (!text) {
            slot.innerHTML = '';
            return;
        }
        slot.innerHTML = '<span class="ll-feedback-pill ' + (type === 'ok' ? 'ok' : 'hint') + '">' + text + '</span>';
    }

    function buildShell() {
        const root = document.getElementById('enApp') || document.body;
        document.body.classList.add('ll-app');
        root.innerHTML =
            '<div class="ll-shell">' +
                '<div class="ll-topbar">' +
                    '<div class="ll-top-row">' +
                        '<a class="ll-back-btn" id="llBackBtn" href="' + (cfg.backUrl || 'index.html') + '">🏠 返回</a>' +
                        '<h1 class="ll-title">' + (cfg.title || '英文魔法課堂') + '</h1>' +
                    '</div>' +
                    '<div class="ll-dots-row" id="llStepDots"></div>' +
                '</div>' +
                '<div id="llStartScreen" class="ll-start-card">' +
                    '<div class="ll-start-emoji">' + (cfg.heroEmoji || '🧚‍♀️') + '</div>' +
                    '<h2 class="ll-start-title">' + (cfg.title || '英文魔法課堂') + '</h2>' +
                    '<p class="ll-start-sub">' + (cfg.subtitle || '點擊下面大掣，同 Anna 老師一齊開始！') + '</p>' +
                    '<button type="button" class="ll-primary-btn" id="llStartBtn">' + (cfg.startBtnText || '🔊 開始上課！') + '</button>' +
                '</div>' +
                '<div id="llMainWrap" style="display:none; flex-direction:column; gap:12px;">' +
                    '<div class="ll-anna-banner" id="llAnnaBanner">' +
                        '<div class="ll-anna-left">' +
                            '<span class="ll-anna-avatar">🧚‍♀️</span>' +
                            '<div class="ll-anna-text" id="llAnnaText">準備好未呀？</div>' +
                        '</div>' +
                        '<span class="ll-replay-pill">🔊 重聽</span>' +
                    '</div>' +
                    '<div class="ll-stage-card">' +
                        '<div class="ll-feedback-slot" id="llFeedbackSlot"></div>' +
                        '<div id="llStageBody" style="width:100%; display:flex; flex-direction:column; align-items:center; gap:14px;"></div>' +
                    '</div>' +
                '</div>' +
                '<div id="llResultCard" class="ll-result-card" style="display:none;">' +
                    '<div style="font-size:3.5rem;">🏆</div>' +
                    '<h2 style="margin:0; font-size:1.6rem; color:#B45309;">太叻女喇！完成晒全部關卡！</h2>' +
                    '<span class="ll-cloud-badge">☁️ 戰報已自動同步至家長戰報箱與成長儀表板</span>' +
                    '<div class="ll-report-box" id="llReportBox"></div>' +
                    '<button type="button" class="ll-copy-btn" id="llCopyBtn">📋 一鍵複製進度暗號</button>' +
                '</div>' +
            '</div>';

        document.getElementById('llBackBtn').addEventListener('click', function () {
            clearTimersAndAudio();
        });
        document.getElementById('llStartBtn').addEventListener('click', startSession);
        document.getElementById('llAnnaBanner').addEventListener('click', function () {
            if (currentReplayFn) currentReplayFn();
        });
        document.getElementById('llCopyBtn').addEventListener('click', copyReport);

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
        const inResult = document.getElementById('llResultCard').style.display === 'flex';
        dotButtons.forEach(function (btn, idx) {
            btn.classList.remove('current', 'done-ok', 'done-hint');
            if (started && !inResult && idx === stageIdx) {
                btn.classList.add('current');
            } else if (stageDoneState[idx] === 'ok') {
                btn.classList.add('done-ok');
            } else if (stageDoneState[idx] === 'hint') {
                btn.classList.add('done-hint');
            }
        });
    }

    function startSession(targetIdx) {
        V().unlock();
        started = true;
        document.getElementById('llStartScreen').style.display = 'none';
        document.getElementById('llResultCard').style.display = 'none';
        document.getElementById('llMainWrap').style.display = 'flex';
        jumpToStage(typeof targetIdx === 'number' ? targetIdx : 0);
    }

    function jumpToStage(idx) {
        clearTimersAndAudio();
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

    function advanceAfterAudio(nextFn) {
        const myToken = runToken;
        stepTimer = setTimeout(function () {
            stepTimer = null;
            if (myToken !== runToken) return;
            locked = false;
            nextFn();
        }, 700);
    }

    function renderCurrentStage() {
        const st = cfg.stages[stageIdx];
        const body = document.getElementById('llStageBody');
        body.innerHTML = '';
        setFeedback('', '');
        stageStartMs = Date.now();

        if (st.type === 'vocab') renderVocab(st, body);
        else if (st.type === 'phonics_blocks') renderPhonicsBlocks(st, body);
        else if (st.type === 'phonics_drum') renderPhonicsDrum(st, body);
        else if (st.type === 'speaking') renderSpeaking(st, body);
        else if (st.type === 'listen_pick') renderListenPick(st, body);
        else if (st.type === 'yes_no') renderYesNo(st, body);
        else if (st.type === 'phonics_hide') renderPhonicsHide(st, body);
        else if (st.type === 'spell_speak') renderSpellSpeak(st, body);
    }

    // 1. Vocab / Preview Hall (Meaning + 視覺字形聯想口訣)
    function renderVocab(st, body) {
        const intro = st.introZh || '點一點下面嘅大圖卡，一齊聽下純正英文發音！';
        const replay = function () {
            clearTimersAndAudio();
            V().playZh(intro);
        };
        setAnnaText(intro, replay);
        V().playZh(intro);

        const grid = document.createElement('div');
        grid.className = (st.items.length <= 2) ? 'll-grid-2' : 'll-grid-2';
        const tapped = {};

        st.items.forEach(function (item, i) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'll-opt-btn';
            btn.innerHTML =
                '<span class="ll-opt-emoji">' + (item.emoji || '⭐') + '</span>' +
                '<span style="font-size:1.55rem; color:#0284C7;">' + item.word + '</span>' +
                (item.mnemonic ? '<span class="ll-opt-sub">' + item.mnemonic + '</span>' : '');
            btn.addEventListener('click', function () {
                clearTimersAndAudio();
                tapped[i] = true;
                btn.classList.add('selected-lit');
                const f = audioFile(item.audio);
                if (item.tipZh) {
                    setAnnaText(item.tipZh, function () { V().playHybrid(item.tipZh, f); });
                    V().playHybrid(item.tipZh, f);
                } else {
                    V().playMp3(f);
                }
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

    // 2. Phonics Letter Blocks
    function renderPhonicsBlocks(st, body) {
        const item = st.items[subIdx];
        const intro = item.introZh || ('逐粒點下 ' + item.word + ' 嘅字母積木，聽下佢嘅發音！');
        const replay = function () {
            clearTimersAndAudio();
            V().playHybrid(intro, audioFile(item.audio));
        };
        setAnnaText(intro, replay);
        V().playHybrid(intro, audioFile(item.audio));

        const hero = document.createElement('button');
        hero.type = 'button';
        hero.className = 'll-pulse-btn';
        hero.innerHTML = '<span class="ll-pulse-icon">' + (item.emoji || '🔤') + '</span><span class="ll-pulse-label">🔊 ' + item.word + '</span>';
        hero.addEventListener('click', function () {
            clearTimersAndAudio();
            V().playMp3(audioFile(item.audio));
        });
        body.appendChild(hero);

        const row = document.createElement('div');
        row.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:center; gap:10px;';
        item.letters.forEach(function (lt) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'll-tile-btn';
            b.style.fontSize = '1.8rem';
            b.textContent = lt.char;
            b.addEventListener('click', function () {
                clearTimersAndAudio();
                b.classList.add('correct-pop');
                V().playMp3(audioFile(lt.audio));
            });
            row.appendChild(b);
        });
        body.appendChild(row);

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'll-primary-btn';
        nextBtn.textContent = (subIdx + 1 < st.items.length) ? '下一個字 ➡️' : '下一關 ➡️';
        nextBtn.addEventListener('click', function () {
            if (subIdx + 1 < st.items.length) {
                subIdx++;
                renderCurrentStage();
            } else {
                stageDoneState[stageIdx] = 'ok';
                if (st.skill_id) recordSkill(st, true, (Date.now() - stageStartMs) / 1000);
                jumpToStage(stageIdx + 1);
            }
        });
        body.appendChild(nextBtn);
    }

    // 3. Phonics 3-Beat Glowing Rhythm Drum
    function renderPhonicsDrum(st, body) {
        const doneMap = {};
        let curW = 0;

        function drawDrum() {
            body.innerHTML = '';
            const item = st.items[curW];
            const intro = st.introZh || '試下逐個拍打 3 拍節奏鼓，或者撳「一鍵打 3 拍」！';
            setAnnaText(intro, function () { V().playZh(intro); });

            // 頂部單字切換標籤
            const tabs = document.createElement('div');
            tabs.className = 'll-drum-tabs';
            st.items.forEach(function (w, idx) {
                const t = document.createElement('button');
                t.type = 'button';
                t.className = 'll-drum-tab' + (idx === curW ? ' active' : '');
                t.textContent = (doneMap[idx] ? '✅ ' : '') + w.word;
                t.addEventListener('click', function () {
                    clearTimersAndAudio();
                    curW = idx;
                    drawDrum();
                });
                tabs.appendChild(t);
            });
            body.appendChild(tabs);

            // 3 個獨立 3D 大鼓面
            const grid = document.createElement('div');
            grid.className = 'll-grid-3';
            const pads = [];
            const beats = [
                { label: item.soundLabel || item.letter, sub: 'Beat 1', audio: item.soundAudio },
                { label: item.soundLabel || item.letter, sub: 'Beat 2', audio: item.soundAudio },
                { label: (item.emoji || '') + ' ' + item.word, sub: 'Beat 3', audio: item.wordAudio }
            ];
            beats.forEach(function (bt) {
                const pad = document.createElement('button');
                pad.type = 'button';
                pad.className = 'll-drum-pad';
                pad.innerHTML = '<span style="font-size:1.55rem;">' + bt.label + '</span><span style="font-size:0.85rem; opacity:0.8;">' + bt.sub + '</span>';
                pad.addEventListener('click', function () {
                    clearTimersAndAudio();
                    pad.classList.add('beat-lit');
                    V().playMp3(audioFile(bt.audio), function () {
                        pad.classList.remove('beat-lit');
                    });
                });
                pads.push(pad);
                grid.appendChild(pad);
            });
            body.appendChild(grid);

            // 一鍵打 3 拍節奏
            const autoBtn = document.createElement('button');
            autoBtn.type = 'button';
            autoBtn.className = 'll-copy-btn';
            autoBtn.textContent = '🥁 一鍵打 3 拍節奏';
            autoBtn.addEventListener('click', function () {
                clearTimersAndAudio();
                const myToken = runToken;
                function playBeat(bIdx) {
                    if (myToken !== runToken) return;
                    pads.forEach(function (p) { p.classList.remove('beat-lit'); });
                    if (bIdx >= 3) {
                        doneMap[curW] = true;
                        launchFireworks();
                        drawDrum();
                        return;
                    }
                    pads[bIdx].classList.add('beat-lit');
                    V().playMp3(audioFile(beats[bIdx].audio), function () {
                        if (myToken !== runToken) return;
                        pads[bIdx].classList.remove('beat-lit');
                        stepTimer = setTimeout(function () { playBeat(bIdx + 1); }, 180);
                    });
                }
                playBeat(0);
            });
            body.appendChild(autoBtn);

            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'll-primary-btn';
            nextBtn.textContent = '完成節奏鼓，下一關 ➡️';
            nextBtn.addEventListener('click', function () {
                stageDoneState[stageIdx] = 'ok';
                if (st.skill_id) recordSkill(st, true, (Date.now() - stageStartMs) / 1000);
                jumpToStage(stageIdx + 1);
            });
            body.appendChild(nextBtn);
        }
        drawDrum();
    }

    // 4. Speaking (兩粒純事實按鈕：🌟 自己讀到 / 🌱 跟住媽媽讀，兩粒均即時放煙花)
    function renderSpeaking(st, body) {
        const item = st.items[subIdx];
        const intro = item.introZh || '聽完示範之後，大聲讀出嚟畀媽媽聽！';
        const replay = function () {
            clearTimersAndAudio();
            V().playHybrid(intro, audioFile(item.audio));
        };
        setAnnaText(intro, replay);
        V().playHybrid(intro, audioFile(item.audio));

        const modelBtn = document.createElement('button');
        modelBtn.type = 'button';
        modelBtn.className = 'll-pulse-btn';
        modelBtn.innerHTML =
            '<span class="ll-pulse-icon">' + (item.emoji || '🎤') + '</span>' +
            '<span style="font-size:1.45rem; color:#0284C7;">' + item.text + '</span>' +
            '<span class="ll-pulse-label">🔊 點擊聽示範</span>';
        modelBtn.addEventListener('click', function () {
            clearTimersAndAudio();
            V().playMp3(audioFile(item.audio));
        });
        body.appendChild(modelBtn);

        const row = document.createElement('div');
        row.className = 'll-speak-row';

        function handleFact(isSelf) {
            if (locked) return;
            locked = true;
            clearTimersAndAudio();
            launchFireworks();
            const sec = (Date.now() - stageStartMs) / 1000;
            recordSkill({
                dim: st.dim || 'SPK',
                skill_id: item.skill_id || st.skill_id || 'EN-SPK-1',
                level: item.level || st.level || 'L1'
            }, isSelf, sec);
            speakNotes.push(item.text + ':' + (isSelf ? '自己讀到' : '跟住媽媽讀'));
            const praise = isSelf ? '嘩！玲玲自己讀得好大聲好標準呀，超級叻女！' : '好乖呀！跟住媽媽一齊讀得好清晰，繼續加油！';
            setFeedback(isSelf ? '🌟 自己讀到！超級棒！' : '🌱 跟住媽媽讀！好叻女！', 'ok');
            const myToken = runToken;
            V().playZh(praise, function () {
                if (myToken !== runToken) return;
                advanceAfterAudio(function () {
                    if (subIdx + 1 < st.items.length) {
                        subIdx++;
                        renderCurrentStage();
                    } else {
                        stageDoneState[stageIdx] = 'ok';
                        jumpToStage(stageIdx + 1);
                    }
                });
            });
        }

        const btnSelf = document.createElement('button');
        btnSelf.type = 'button';
        btnSelf.className = 'll-fact-btn-self';
        btnSelf.textContent = '🌟 自己讀到';
        btnSelf.addEventListener('click', function () { handleFact(true); });

        const btnMom = document.createElement('button');
        btnMom.type = 'button';
        btnMom.className = 'll-fact-btn-mom';
        btnMom.textContent = '🌱 跟住媽媽讀';
        btnMom.addEventListener('click', function () { handleFact(false); });

        row.appendChild(btnSelf);
        row.appendChild(btnMom);
        body.appendChild(row);
    }

    // 5. Listen & Pick (零劇透聽音選圖 / 圖文配對 / 聽音怪獸)
    function renderListenPick(st, body) {
        const q = st.questions[subIdx];
        let hadWrong = false;
        const promptZh = q.promptZh || '留心聽下英文聲音，揀出啱嘅圖卡啦！';
        const replay = function () {
            clearTimersAndAudio();
            V().playHybrid(promptZh, audioFile(q.audio));
        };
        setAnnaText(promptZh, replay);
        V().playHybrid(promptZh, audioFile(q.audio));

        const speaker = document.createElement('button');
        speaker.type = 'button';
        speaker.className = 'll-pulse-btn';
        speaker.innerHTML =
            '<span class="ll-pulse-icon">' + (q.centerEmoji || '👂') + '</span>' +
            '<span class="ll-pulse-label">' + (q.centerLabel || '🔊 再聽一次') + '</span>';
        speaker.addEventListener('click', function () {
            clearTimersAndAudio();
            V().playMp3(audioFile(q.audio));
        });
        body.appendChild(speaker);

        const grid = document.createElement('div');
        grid.className = 'll-grid-2';
        q.options.forEach(function (opt) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'll-opt-btn';
            btn.innerHTML =
                (opt.emoji ? '<span class="ll-opt-emoji">' + opt.emoji + '</span>' : '') +
                (opt.label ? '<span>' + opt.label + '</span>' : '');
            btn.addEventListener('click', function () {
                if (locked) return;
                clearTimersAndAudio();
                if (opt.value === q.answer) {
                    locked = true;
                    btn.classList.add('correct-pop');
                    launchFireworks();
                    const sec = (Date.now() - stageStartMs) / 1000;
                    recordSkill({
                        dim: q.dim || st.dim || 'LIS',
                        skill_id: q.skill_id || st.skill_id || 'EN-LIS-1',
                        level: q.level || st.level || 'L1'
                    }, !hadWrong, sec);
                    setFeedback('🎉 答啱咗！' + (q.revealText || q.answer), 'ok');
                    const praiseZh = q.praiseZh || '答啱咗，真係好叻女呀！';
                    const myToken = runToken;
                    V().playHybrid(praiseZh, audioFile(q.audio), function () {
                        if (myToken !== runToken) return;
                        advanceAfterAudio(function () {
                            if (subIdx + 1 < st.questions.length) {
                                subIdx++;
                                renderCurrentStage();
                            } else {
                                stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
                                jumpToStage(stageIdx + 1);
                            }
                        });
                    });
                } else {
                    hadWrong = true;
                    addErrorWord(q.answer);
                    btn.classList.add('wrong-shake');
                    setTimeout(function () { btn.classList.remove('wrong-shake'); }, 420);
                    const hintZh = q.hintZh || '試吓隔離嗰張圖卡啦，再留心聽一次！';
                    setFeedback('💡 ' + hintZh, 'hint');
                    V().playHybrid(hintZh, audioFile(q.audio));
                }
            });
            grid.appendChild(btn);
        });
        body.appendChild(grid);
    }

    // 6. Tickles Yes / No Trap Q&A
    function renderYesNo(st, body) {
        const q = st.questions[subIdx];
        let hadWrong = false;
        const promptZh = q.promptZh || '聽下 Tickles 貓咪問緊乜嘢，揀 Yes 定 No 呢？';
        const replay = function () {
            clearTimersAndAudio();
            V().playHybrid(promptZh, audioFile(q.audio));
        };
        setAnnaText(promptZh, replay);
        V().playHybrid(promptZh, audioFile(q.audio));

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'll-pulse-btn';
        card.innerHTML =
            '<span class="ll-pulse-icon">' + (q.sceneEmoji || '🐱') + '</span>' +
            '<span class="ll-pulse-label">🔊 點擊重聽問句</span>';
        card.addEventListener('click', function () {
            clearTimersAndAudio();
            V().playMp3(audioFile(q.audio));
        });
        body.appendChild(card);

        const grid = document.createElement('div');
        grid.className = 'll-grid-2';
        [{ val: 'yes', emoji: '⭕', label: 'Yes' }, { val: 'no', emoji: '🙅‍♀️', label: 'No' }].forEach(function (opt) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'll-opt-btn';
            btn.innerHTML = '<span class="ll-opt-emoji">' + opt.emoji + '</span><span>' + opt.label + '</span>';
            btn.addEventListener('click', function () {
                if (locked) return;
                clearTimersAndAudio();
                if (opt.val === q.answer) {
                    locked = true;
                    btn.classList.add('correct-pop');
                    launchFireworks();
                    const sec = (Date.now() - stageStartMs) / 1000;
                    recordSkill({
                        dim: q.dim || st.dim || 'QNA',
                        skill_id: q.skill_id || st.skill_id || 'EN-QNA-1',
                        level: q.level || st.level || 'L1'
                    }, !hadWrong, sec);
                    setFeedback('🎉 答啱咗！', 'ok');
                    const myToken = runToken;
                    const ansMp3 = q.answerAudio ? audioFile(q.answerAudio) : '';
                    const doneCb = function () {
                        if (myToken !== runToken) return;
                        advanceAfterAudio(function () {
                            if (subIdx + 1 < st.questions.length) {
                                subIdx++;
                                renderCurrentStage();
                            } else {
                                stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
                                jumpToStage(stageIdx + 1);
                            }
                        });
                    };
                    if (ansMp3) V().playHybrid(q.praiseZh || '答啱咗，好醒目呀！', ansMp3, doneCb);
                    else V().playZh(q.praiseZh || '答啱咗，好醒目呀！', doneCb);
                } else {
                    hadWrong = true;
                    addErrorWord(q.errorTag || 'QNA');
                    btn.classList.add('wrong-shake');
                    setTimeout(function () { btn.classList.remove('wrong-shake'); }, 420);
                    const hintZh = q.hintZh || '望真啲幅圖再聽一次，諗下係咪真係佢呢？';
                    setFeedback('💡 ' + hintZh, 'hint');
                    V().playHybrid(hintZh, audioFile(q.audio));
                }
            });
            grid.appendChild(btn);
        });
        body.appendChild(grid);
    }

    // 7. Phonics Hide-and-Seek (捉出目標首音，避開干擾字)
    function renderPhonicsHide(st, body) {
        let found = 0;
        let hadWrong = false;
        const targetCount = st.cards.filter(function (c) { return c.isTarget; }).length;
        const intro = st.introZh || '聽下目標首音，捉出全部同佢一樣開頭發音嘅圖卡！';
        const replay = function () {
            clearTimersAndAudio();
            V().playHybrid(intro, audioFile(st.soundAudio));
        };
        setAnnaText(intro, replay);
        V().playHybrid(intro, audioFile(st.soundAudio));

        const topBtn = document.createElement('button');
        topBtn.type = 'button';
        topBtn.className = 'll-pulse-btn';
        topBtn.innerHTML = '<span class="ll-pulse-icon">🔊</span><span class="ll-pulse-label">' + (st.soundLabel || '聽首音') + '</span>';
        topBtn.addEventListener('click', function () {
            clearTimersAndAudio();
            V().playMp3(audioFile(st.soundAudio));
        });
        body.appendChild(topBtn);

        const grid = document.createElement('div');
        grid.className = 'll-grid-2';
        st.cards.forEach(function (c) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'll-opt-btn';
            btn.innerHTML = '<span class="ll-opt-emoji">' + (c.emoji || '⭐') + '</span><span>' + c.word + '</span>';
            btn.addEventListener('click', function () {
                if (locked || btn.dataset.done === '1') return;
                clearTimersAndAudio();
                if (c.isTarget) {
                    btn.dataset.done = '1';
                    btn.classList.add('correct-pop');
                    found++;
                    launchFireworks();
                    if (found >= targetCount) {
                        locked = true;
                        const sec = (Date.now() - stageStartMs) / 1000;
                        recordSkill({
                            dim: st.dim || 'PHO',
                            skill_id: st.skill_id || 'EN-PHO-2',
                            level: st.level || 'L1'
                        }, !hadWrong, sec);
                        setFeedback('🎉 捉齊晒全部好朋友！', 'ok');
                        const myToken = runToken;
                        V().playHybrid('好犀利呀！捉齊晒全部首音好朋友！', audioFile(c.audio), function () {
                            if (myToken !== runToken) return;
                            advanceAfterAudio(function () {
                                stageDoneState[stageIdx] = hadWrong ? 'hint' : 'ok';
                                jumpToStage(stageIdx + 1);
                            });
                        });
                    } else {
                        setFeedback('✨ 搵到 ' + found + ' / ' + targetCount + ' 個喇！', 'ok');
                        V().playMp3(audioFile(c.audio));
                    }
                } else {
                    hadWrong = true;
                    addErrorWord(c.word);
                    btn.classList.add('wrong-shake');
                    setTimeout(function () { btn.classList.remove('wrong-shake'); }, 420);
                    const hintZh = c.hintZh || '呢個字開頭嘅聲音唔同喎，試吓隔離嗰張！';
                    setFeedback('💡 ' + hintZh, 'hint');
                    V().playQueue([
                        { type: 'mp3', file: audioFile(c.audio) },
                        { type: 'zh', text: hintZh }
                    ]);
                }
            });
            grid.appendChild(btn);
        });
        body.appendChild(grid);
    }

    // 8. Level 5A 超前拼寫加分區 (BONUS) + 5B 親子口語打卡 (EN-SPK-2)
    function renderSpellSpeak(st, body) {
        const word = String(st.word || '').toLowerCase();
        const letters = word.split('');
        let pos = 0;
        let wrongCount = 0;
        const intro = st.introZh || '✨ 超前拼寫彩蛋！聽下單字，按次序揀出字母積木啦！';
        const replay = function () {
            clearTimersAndAudio();
            V().playHybrid(intro, audioFile(st.wordAudio));
        };
        setAnnaText(intro, replay);
        V().playHybrid(intro, audioFile(st.wordAudio));

        const topBtn = document.createElement('button');
        topBtn.type = 'button';
        topBtn.className = 'll-pulse-btn';
        topBtn.innerHTML = '<span class="ll-pulse-icon">' + (st.emoji || '🧩') + '</span><span class="ll-pulse-label">🔊 聽單字</span>';
        topBtn.addEventListener('click', function () {
            clearTimersAndAudio();
            V().playMp3(audioFile(st.wordAudio));
        });
        body.appendChild(topBtn);

        const slotRow = document.createElement('div');
        slotRow.className = 'll-slot-row';
        const slots = letters.map(function () {
            const sp = document.createElement('span');
            sp.className = 'll-slot-chip';
            sp.textContent = '_';
            slotRow.appendChild(sp);
            return sp;
        });
        body.appendChild(slotRow);

        const pool = document.createElement('div');
        pool.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:center; gap:10px;';
        const scrambled = letters.slice().sort(function () { return Math.random() - 0.5; });
        scrambled.forEach(function (ch) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'll-tile-btn';
            b.textContent = ch;
            b.addEventListener('click', function () {
                if (locked || b.classList.contains('used')) return;
                clearTimersAndAudio();
                if (ch === letters[pos]) {
                    b.classList.add('used');
                    slots[pos].textContent = ch;
                    pos++;
                    const letterMp3 = audioFile('letter_' + ch) || ('en-' + ch + '.mp3');
                    if (pos >= letters.length) {
                        locked = true;
                        launchFireworks();
                        const sec = (Date.now() - stageStartMs) / 1000;
                        recordSkill({
                            dim: 'BONUS',
                            skill_id: letters.length <= 4 ? 'EN-SPE-1' : 'EN-SPE-2',
                            level: 'BONUS'
                        }, wrongCount === 0, sec);
                        bonusNotes.push(word + (wrongCount === 0 ? '(一次拼啱)' : '(提示後拼啱)'));
                        setFeedback('✨ 超級叻！拼出 ' + word + ' 喇！', 'ok');
                        const myToken = runToken;
                        V().playQueue([
                            { type: 'mp3', file: audioFile(st.wordAudio) },
                            { type: 'zh', text: '嘩！玲玲成功拼出呢個英文字，真係超前小天才！' }
                        ], function () {
                            if (myToken !== runToken) return;
                            locked = false;
                            if (st.sentenceText) showPart5B();
                            else {
                                stageDoneState[stageIdx] = 'ok';
                                jumpToStage(stageIdx + 1);
                            }
                        });
                    } else {
                        V().playMp3(letterMp3);
                    }
                } else {
                    wrongCount++;
                    b.classList.add('wrong-shake');
                    setTimeout(function () { b.classList.remove('wrong-shake'); }, 400);
                    setFeedback('💡 下一個字母係唔係呢粒呢？再試下！', 'hint');
                }
            });
            pool.appendChild(b);
        });
        body.appendChild(pool);

        function showPart5B() {
            const box = document.createElement('div');
            box.style.cssText = 'width:100%; margin-top:10px; padding:14px; background:#EFF6FF; border:3px solid #93C5FD; border-radius:22px; display:flex; flex-direction:column; align-items:center; gap:10px;';
            const sBtn = document.createElement('button');
            sBtn.type = 'button';
            sBtn.className = 'll-copy-btn';
            sBtn.textContent = '🔊 ' + st.sentenceText;
            sBtn.addEventListener('click', function () {
                clearTimersAndAudio();
                V().playMp3(audioFile(st.sentenceAudio));
            });
            box.appendChild(sBtn);

            const row = document.createElement('div');
            row.className = 'll-speak-row';
            function done5B(isSelf) {
                if (locked) return;
                locked = true;
                clearTimersAndAudio();
                launchFireworks();
                recordSkill({ dim: 'SPK', skill_id: 'EN-SPK-2', level: 'L2' }, isSelf, 5);
                speakNotes.push(st.sentenceText + ':' + (isSelf ? '自己讀到' : '跟住媽媽讀'));
                setFeedback(isSelf ? '🌟 自己讀到完整句子！' : '🌱 跟住媽媽讀得好棒！', 'ok');
                const myToken = runToken;
                V().playZh('太棒喇！完成晒口語打卡！', function () {
                    if (myToken !== runToken) return;
                    advanceAfterAudio(function () {
                        stageDoneState[stageIdx] = 'ok';
                        jumpToStage(stageIdx + 1);
                    });
                });
            }
            const b1 = document.createElement('button');
            b1.type = 'button';
            b1.className = 'll-fact-btn-self';
            b1.textContent = '🌟 自己讀到';
            b1.addEventListener('click', function () { done5B(true); });
            const b2 = document.createElement('button');
            b2.type = 'button';
            b2.className = 'll-fact-btn-mom';
            b2.textContent = '🌱 跟住媽媽讀';
            b2.addEventListener('click', function () { done5B(false); });
            row.appendChild(b1);
            row.appendChild(b2);
            box.appendChild(row);
            body.appendChild(box);
            V().playMp3(audioFile(st.sentenceAudio));
        }
    }

    function finishAll() {
        clearTimersAndAudio();
        document.getElementById('llMainWrap').style.display = 'none';
        document.getElementById('llResultCard').style.display = 'flex';
        updateDots();
        launchFireworks();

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

        const coreStats = skillStats.filter(function (s) { return s.dim !== 'BONUS'; });
        const coreTotal = coreStats.reduce(function (a, b) { return a + b.total; }, 0);
        const coreOk = coreStats.reduce(function (a, b) { return a + b.correct; }, 0);

        const lines = [
            '【' + (cfg.subject || '英文AI課堂') + '｜' + (cfg.lesson || cfg.title) + '】',
            '核心聽辨認字表現：' + coreOk + '/' + coreTotal + (errorWords.length ? '｜待重溫字詞：' + errorWords.join(', ') : '｜零錯題全通關')
        ];
        if (speakNotes.length) lines.push('口語打卡：' + speakNotes.join('；'));
        if (bonusNotes.length) lines.push('✨ 超前拼寫探索筆記：' + bonusNotes.join('；'));
        finalReportText = lines.join('\n');

        document.getElementById('llReportBox').textContent = finalReportText;

        if (global.LinglingReport && typeof global.LinglingReport.save === 'function') {
            global.LinglingReport.save(
                cfg.subject || '英文AI課堂',
                cfg.lesson || cfg.title || '英文課堂',
                finalReportText,
                {
                    term: cfg.term || 'K2-T1',
                    skill_stats: skillStats,
                    error_words: errorWords
                }
            );
        }

        V().playZh(cfg.finishSpeech || '嘩！玲玲完成晒今日嘅英文大挑戰喇，真係超級叻女！');
    }

    function copyReport() {
        const btn = document.getElementById('llCopyBtn');
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(finalReportText).then(function () {
                btn.textContent = '✅ 已複製進度暗號！';
                setTimeout(function () { btn.textContent = '📋 一鍵複製進度暗號'; }, 2000);
            }).catch(function () {});
        }
    }

    global.LinglingEnEngine = {
        init: function (userCfg) {
            cfg = userCfg || {};
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', buildShell);
            } else {
                buildShell();
            }
        }
    };
})(window);
