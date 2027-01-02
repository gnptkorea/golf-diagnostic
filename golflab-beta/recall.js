"use strict";
// 긍정 회상 카드. 종이 카드의 항목(일시·골프장·시합·홀·클럽·거리·강도, 볼 라이 상황, 신체·기술 느낌, 스윙 후 감정)을 질문 순서로 옮겼습니다.
// app.js의 공용 함수(db, commitDB, esc, btn, card, section, render 등)를 실행 시점에 사용합니다.
const RecallUI = (() => {
  const KINDS = ['드라이버', '우드·유틸리티', '아이언', '어프로치', '벙커샷', '퍼팅', '그 밖의 샷'];
  const ENDING = { '드라이버': '드라이버 샷을', '우드·유틸리티': '우드·유틸리티 샷을', '아이언': '아이언 샷을', '어프로치': '어프로치를', '벙커샷': '벙커샷을', '퍼팅': '퍼팅을', '그 밖의 샷': '샷을' };
  const MAX = 500, LIMIT = 300;
  const QUESTIONS = [
    { key: 'lie', name: '라이', ask: () => draft.kind === '퍼팅' ? '공에서 홀까지 라이는 어땠나요?' : '공은 어떤 곳에 놓여 있었나요?',
      hint: () => draft.kind === '퍼팅' ? '예: 내리막 3미터, 왼쪽이 조금 높았어요.' : '예: 왼발 오르막, 짧은 러프에 살짝 잠겨 있었어요.',
      chips: () => draft.kind === '퍼팅' ? ['오르막', '내리막', '훅 라이', '슬라이스 라이', '평지'] : draft.kind === '드라이버' ? ['티 위', '평평함', '살짝 오르막', '살짝 내리막'] : ['페어웨이', '러프', '벙커', '오르막', '내리막', '발끝 내리막'] },
    { key: 'scene', name: '상황', ask: () => '어떤 상황이었고, 무엇이 앞에 있었나요?', hint: () => '예: 그린 앞이 해저드였고 핀은 뒤쪽, 맞바람이 불었어요.', chips: () => draft.kind === '퍼팅' ? ['버디 퍼트', '파 세이브', '긴 거리', '꼭 넣고 싶던 퍼트'] : ['해저드', '벙커', '나무', 'OB', '맞바람', '좁은 페어웨이', '핀이 가까움'] },
    { key: 'cue', name: '스윙 Cue', ask: () => '칠 때 떠올린 스윙 Cue와 몸의 느낌은요?', hint: () => '예: 백스윙은 천천히, 왼쪽 어깨가 부드럽게 돌아갔어요.', chips: () => ['천천히', '부드럽게', '끝까지', '목표만 보기', '리듬 하나 둘', '힘 빼기'] },
    { key: 'feel', name: '치고 나서', ask: () => '공은 어떻게 갔고, 그 순간 기분은 어땠나요?', hint: () => '예: 낮게 쭉 뻗어 핀 옆에 섰어요. 온몸이 짜릿했어요.', chips: () => ['짜릿했어요', '손맛이 가벼웠어요', '뿌듯했어요', '마음이 편했어요', '해낼 줄 알았어요'] }
  ];
  const LAST = QUESTIONS.length + 1;
  const question = () => QUESTIONS[step - 2];
  let draft = null, step = 0, saved = null, pick = '전체', asking = '', at = 0;
  const cards = () => (db.recall || []).slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const day = d => Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8, 10)) + '일';
  const year = d => d.slice(0, 4) === today.slice(0, 4) ? '' : d.slice(0, 4) + '년 ';
  const where = c => year(c.date) + day(c.date) + (c.course ? ' ' + c.course : '') + (c.hole ? ' ' + c.hole + '번 홀' : '');
  const headline = c => '최고의 ' + ENDING[c.kind] + ' 만들었어요';
  const facts = c => [c.event, c.shotNo && c.shotNo + '번째 샷', c.club, c.distance && c.distance + 'm', c.power && '스윙 강도 ' + c.power + '%'].filter(Boolean).join(' · ');
  const hasText = c => QUESTIONS.some(q => c[q.key].trim());

  /* 말로 적기: 클로드 화면에서는 받아쓰기 기능, 일반 브라우저에서는 브라우저 음성 인식을 씁니다. 소리는 저장하지 않고 글자만 남깁니다. */
  const voice = { engine: null, on: false, guess: '', key: '' };
  function put(text) {
    if (!draft || !voice.key) return;
    const old = draft[voice.key];
    draft[voice.key] = (old && !/\s$/.test(old) ? old + ' ' + text.trim() : old + text.trim()).slice(0, MAX);
    const el = document.getElementById('recall-text');
    if (el && el.dataset.key === voice.key) el.value = draft[voice.key];
  }
  function paintVoice() {
    const b = document.getElementById('recall-mic'), g = document.getElementById('recall-guess');
    if (b) { b.hidden = !voice.engine; b.setAttribute('aria-pressed', voice.on); b.lastElementChild.textContent = voice.on ? '듣고 있어요. 누르면 멈춰요' : '말로 남기기'; }
    if (g) g.textContent = voice.guess || (voice.engine ? '' : '자판에 있는 마이크를 누르면 말로도 적을 수 있어요.');
  }
  function voiceFailed(code) {
    if (['stopped', 'viewer_stopped', 'hidden', 'aborted', 'dismissed', 'no-speech'].includes(code)) return;
    if (['not_granted', 'unavailable', 'not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(code)) { voice.engine = null; toast('여기서는 마이크를 쓸 수 없어요. 글로 적어 주세요.'); }
    else toast('잘 듣지 못했어요. 다시 눌러 주세요.');
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (window.claude?.use) {
    window.claude.use('dictation').then(d => {
      if (!d) return;
      d.onPartial(e => { voice.guess = e.text; paintVoice(); });
      d.onFinal(e => { voice.guess = ''; put(e.text); paintVoice(); });
      d.onState(e => { voice.on = e.state === 'starting' || e.state === 'listening'; if (e.state === 'idle') voice.guess = ''; paintVoice(); });
      voice.engine = { start: () => d.start({ language: 'ko' }).catch(e => { voiceFailed(e?.code); paintVoice(); }), stop: () => d.stop().catch(() => {}) };
      paintVoice();
    }).catch(() => {});
  } else if (SR) {
    let r = null, ended = null;
    voice.engine = {
      start() {
        r = new SR(); r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true;
        r.onresult = e => { voice.guess = ''; for (let i = e.resultIndex; i < e.results.length; i++) e.results[i].isFinal ? put(e.results[i][0].transcript) : voice.guess += e.results[i][0].transcript; paintVoice(); };
        r.onerror = e => voiceFailed(e.error);
        r.onend = () => { voice.on = false; voice.guess = ''; paintVoice(); ended?.(); ended = null; };
        try { r.start(); voice.on = true; } catch { voiceFailed('start'); }
        paintVoice();
      },
      stop() { return new Promise(done => { ended = done; r?.stop(); }); }
    };
  }
  function mic() { if (!voice.engine) return; if (voice.on) voice.engine.stop(); else { hush(); voice.key = question().key; voice.engine.start(); } }
  // 다음 질문으로 넘어갈 때, 마지막 말까지 앞 질문의 답에 담은 뒤 넘어갑니다.
  async function quiet() { if (voice.on) await Promise.race([Promise.resolve(voice.engine?.stop()), new Promise(r => setTimeout(r, 1500))]); }

  /* 내 목소리 녹음: 소리는 이 기기 안에만 두고 서버로 보내지 않습니다. */
  const CLIP_MAX = 60;
  let clip = null, rec = null, recStart = 0, recTimer = 0, player = null, playing = '';
  const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.indexedDB);
  const clipKey = id => storageKey() + '/' + id;
  const clips = (mode, act) => new Promise((ok, no) => {
    const q = indexedDB.open('golflab-voice', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('clips');
    q.onerror = () => no(q.error);
    q.onsuccess = () => { const d = q.result, t = d.transaction('clips', mode), x = act(t.objectStore('clips')); t.oncomplete = () => { d.close(); ok(x?.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; };
  });
  const loadClip = id => clips('readonly', s => s.get(clipKey(id)));
  const clock = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  function clipView() {
    if (!canRecord()) return '<h3 class="rc-ask">그 순간을 글로 남겨 보세요</h3><p class="small">이 기기에서는 녹음할 수 없어요. 다음을 눌러 글로 적어 주세요.</p>';
    return '<h3 class="rc-ask">그 샷을 내 목소리로 들려주세요</h3><p class="small">어떤 상황이었고, 어떻게 쳤고, 기분이 어땠는지 편하게 말해 보세요. 라운드 전에 30초 떠올리기를 누르면 이 목소리가 나와요.</p>'
      + '<button type="button" id="recall-rec" class="rc-mic" aria-pressed="' + !!rec + '" onclick="RecallUI.record()"><svg viewBox="0 0 24 24" aria-hidden="true">' + (rec ? '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>' : '<circle cx="12" cy="12" r="7" fill="currentColor"/>') + '</svg><span id="rec-label">' + (rec ? '녹음 중 · 누르면 끝나요' : clip ? '다시 녹음하기' : '녹음 시작') + '</span></button>'
      + (clip && !rec ? '<button type="button" class="btn full secondary" onclick="RecallUI.playDraft(this)">녹음 들어 보기 · ' + clock(clip.sec) + '</button>' : '')
      + '<p class="small">최대 ' + CLIP_MAX + '초. 녹음은 이 기기에만 저장돼요.</p>';
  }
  async function record() {
    if (rec) { rec.stop(); return; }
    hush(); stopClip();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { toast(e?.name === 'NotAllowedError' ? '마이크를 허용해 주세요. 주소창 옆 설정에서 바꿀 수 있어요.' : '마이크를 찾지 못했어요.'); return; }
    if (modal !== 'recall' || step !== 1) { stream.getTracks().forEach(t => t.stop()); return; }
    const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '', parts = [];
    const now = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 64000 });
    rec = now; recStart = Date.now();
    now.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    now.onstop = async () => {
      clearInterval(recTimer); stream.getTracks().forEach(t => t.stop());
      const sec = Math.round((Date.now() - recStart) / 1000), blob = new Blob(parts, { type: now.mimeType || type });
      rec = null;
      if (sec < 1 || !blob.size) toast('녹음이 너무 짧아요. 다시 눌러 주세요.');
      else if (draft) clip = { data: await blob.arrayBuffer(), type: blob.type, sec: Math.max(1, Math.min(CLIP_MAX, sec)), fresh: true };
      now.done?.();
      if (modal === 'recall' && step === 1) render();
    };
    now.start(); render();
    recTimer = setInterval(() => {
      const n = (Date.now() - recStart) / 1000, el = document.getElementById('rec-label');
      if (el) el.textContent = '녹음 중 ' + clock(n) + ' · 누르면 끝나요';
      if (n >= CLIP_MAX && rec) rec.stop();
    }, 250);
  }
  const stopRec = () => rec ? new Promise(done => { rec.done = done; rec.stop(); }) : Promise.resolve();
  function stopClip() { if (player) { player.pause(); URL.revokeObjectURL(player.src); player = null; } playing = ''; document.querySelectorAll('.rc-play').forEach(b => { b.textContent = b.dataset.label; }); }
  async function playClip(c, onend) {
    stopClip(); hush();
    const a = new Audio(URL.createObjectURL(new Blob([c.data], { type: c.type })));
    player = a; a.onended = () => { if (player === a) { stopClip(); onend?.(); } };
    try { await a.play(); return true; } catch { if (player === a) stopClip(); toast('소리를 재생하지 못했어요. 한 번 더 눌러 주세요.'); return false; }
  }
  function playDraft(b) { const label = '녹음 들어 보기 · ' + clock(clip.sec); if (player) { stopClip(); b.textContent = label; } else { b.textContent = '멈추기'; playClip(clip, () => { b.textContent = label; }); } }
  async function playCard(id, b) {
    if (playing === id) { stopClip(); return; }
    const c = await loadClip(id).catch(() => null);
    if (!c) { toast('이 녹음은 남긴 기기에서만 들을 수 있어요.'); return; }
    if (await playClip(c)) { playing = id; b.textContent = '멈추기'; }
  }

  /* 읽어 주기: 기기에 한국어 음성이 있을 때만 버튼이 보입니다. */
  const synth = window.speechSynthesis;
  const korean = () => { try { return synth?.getVoices().find(v => /^ko/i.test(v.lang)); } catch { return null; } };
  try { synth?.addEventListener?.('voiceschanged', () => document.querySelectorAll('.rc-say').forEach(b => { b.hidden = !korean(); })); } catch {}
  function hush() { try { synth?.cancel(); } catch {} }
  function say(id) {
    const c = cards().find(x => x.id === id), v = korean();
    if (!c || !v) return;
    if (synth.speaking) { hush(); return; }
    const u = new SpeechSynthesisUtterance([where(c) + '에서 ' + headline(c), ...QUESTIONS.map(q => c[q.key])].filter(Boolean).join('. '));
    u.voice = v; u.lang = v.lang; u.rate = .9; synth.speak(u);
  }

  /* 30초 떠올리기 */
  let timer = 0;
  function stopTimer() { clearInterval(timer); timer = 0; }
  // 녹음이 있으면 내 목소리를 들으며 떠올린다. 30초보다 길면 녹음이 끝날 때까지.
  async function imagine(b) {
    if (timer) { stopTimer(); stopClip(); b.textContent = '30초 떠올리기'; return; }
    const c = shown()[at], sound = c?.clip ? await loadClip(c.id).catch(() => null) : null;
    if (modal !== 'recallView' || timer) return;
    if (c?.clip && !sound) toast('이 카드의 녹음은 남긴 기기에서만 들을 수 있어요.');
    if (sound) playClip(sound);
    const end = Date.now() + Math.max(30, (sound?.sec || 0) + 1) * 1000, tick = () => {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 0) { stopTimer(); b.textContent = '좋아요. 이 느낌 그대로!'; return; }
      b.textContent = (sound ? '눈을 감고 내 목소리를 들어 보세요 · ' : '눈을 감고 그 샷을 그려 보세요 · ') + left;
    };
    tick(); timer = setInterval(tick, 250);
  }

  /* 쓰기 */
  function blank(from = {}) { return { id: '', date: today, course: '', event: '', hole: null, kind: '', shotNo: null, club: '', distance: null, power: null, lie: '', scene: '', cue: '', feel: '', ...from }; }
  function start(from) {
    saved = null;
    if (!(draft && !draft.id && (hasText(draft) || clip))) { draft = blank(from); step = 0; clip = null; }
    openModal('recall');
  }
  const startRound = i => { const r = db.rounds[i]; start(r && { date: r.date, course: r.course, event: r.kind === '대회' ? r.event : '' }); };
  const startHole = () => { const d = db.draft; start({ date: d.date, course: d.course, event: d.kind === '대회' ? d.event : '', hole: db.hole + 1 }); };
  function startNew() {
    const r = db.draft.holes.some(Boolean) ? db.draft : db.rounds.at(-1);
    start(r && { date: r.date, course: r.course });
  }
  function edit(id) { const c = (db.recall || []).find(x => x.id === id); if (!c) return; draft = { ...c }; step = 0; saved = null; clip = null; openModal('recall'); if (c.clip) loadClip(id).then(x => { if (x && draft?.id === id && !clip) { clip = x; if (step === 1) render(); } }).catch(() => {}); }
  function set(k, v) { if (draft) draft[k] = ['hole', 'shotNo', 'distance', 'power'].includes(k) ? number(k, v) : String(v).slice(0, k === 'date' ? 10 : QUESTIONS.some(q => q.key === k) ? MAX : 60); }
  function number(k, v) {
    const n = Math.round(Number(v)), top = { hole: 18, shotNo: 20, distance: 500, power: 120 }[k];
    return v === '' || !Number.isFinite(n) || n < 1 ? null : Math.min(n, top);
  }
  function kind(v) { draft.kind = v; render(); }
  function chip(v) {
    const k = question().key, old = draft[k].trim();
    draft[k] = (old ? old + (/[.,!?]$/.test(old) ? ' ' : ', ') : '') + v;
    draft[k] = draft[k].slice(0, MAX);
    const el = document.getElementById('recall-text'); if (el) el.value = draft[k];
  }
  async function go(n) {
    if (!step && n > 0) {
      if (!draft.kind) { toast('어떤 샷이었는지 골라 주세요.'); return; }
      if (!GolfLabStorage.validDate(draft.date)) { toast('날짜를 확인해 주세요.'); return; }
    }
    await quiet(); await stopRec(); stopClip();
    if (!draft) return;
    step = Math.max(0, Math.min(LAST, step + n)); render();
    const m = document.querySelector('.modal'); if (m) m.scrollTop = 0;
  }
  async function finish() {
    await quiet(); await stopRec(); stopClip();
    if (!draft) return;
    if (!hasText(draft) && !clip) { toast('녹음하거나 한 가지라도 적어 주세요.'); return; }
    const next = GolfLabStorage.clone(db), list = next.recall || [], c = { ...draft };
    for (const q of QUESTIONS) c[q.key] = c[q.key].trim();
    if (!c.id && list.length >= LIMIT) { toast('카드는 ' + LIMIT + '장까지 담을 수 있어요. 오래된 카드를 지워 주세요.'); return; }
    if (c.id) next.recall = list.map(x => x.id === c.id ? c : x);
    else { c.id = 'r' + Date.now().toString(36); next.recall = [...list, c]; }
    if (clip?.fresh) {
      const { fresh, ...data } = clip;
      try { await clips('readwrite', s => s.put(data, clipKey(c.id))); c.clip = clip.sec; }
      catch { toast('녹음을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.'); return; }
    }
    if (!commitDB(next)) return;
    saved = c; draft = null; clip = null; step = 0; render();
  }
  function another() { const c = saved; saved = null; draft = blank({ date: c.date, course: c.course, event: c.event }); step = 0; clip = null; render(); }
  function writeView() {
    if (saved) return '<div class="rc"><p class="rc-ok">' + icon('check') + '카드에 담았어요. 다음 라운드 전에 꺼내 보세요.</p>' + face(saved) + '<div class="rc-foot">' + btn('하나 더 남기기', 'RecallUI.another()', 'secondary') + btn('다 했어요', 'closeModal()') + '</div></div>';
    if (!draft) return '';
    const bar = '<div class="rc-steps" role="img" aria-label="' + (LAST + 1) + '단계 중 ' + (step + 1) + '단계">' + Array.from({ length: LAST + 1 }, (_, i) => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') + '</div>';
    if (!step) return '<div class="rc">' + bar + '<h3 class="rc-ask">어떤 샷이 가장 좋았나요?</h3>' + about()
      + '<div class="rc-chips" role="group" aria-label="샷 종류">' + KINDS.map(k => '<button type="button" aria-pressed="' + (k === draft.kind) + '" onclick="RecallUI.kind(\'' + k + '\')">' + k + '</button>').join('') + '</div>'
      + '<div class="rc-pair">' + small('날짜', 'date', 'date', draft.date, 'max="' + today + '"') + small('홀', 'hole', 'number', draft.hole, 'min="1" max="18" inputmode="numeric" placeholder="선택"') + '</div>'
      + small('골프장', 'course', 'text', draft.course, 'maxlength="60" placeholder="골프장이나 연습장"')
      + '<details class="rc-more"' + (facts(draft) ? ' open' : '') + '><summary>클럽, 거리까지 적기</summary><div class="rc-pair">' + small('사용한 클럽', 'club', 'text', draft.club, 'maxlength="60" placeholder="예: 7번 아이언"') + small('거리 (m)', 'distance', 'number', draft.distance, 'min="1" inputmode="numeric"')
      + small('몇 번째 샷', 'shotNo', 'number', draft.shotNo, 'min="1" inputmode="numeric"') + small('스윙 강도 (%)', 'power', 'number', draft.power, 'min="1" inputmode="numeric" placeholder="예: 80"') + '</div>' + small('시합 이름', 'event', 'text', draft.event, 'maxlength="60" placeholder="선택"') + '</details>'
      + '<div class="rc-foot">' + btn('나중에', 'closeModal()', 'secondary') + btn('다음', 'RecallUI.go(1)') + '</div></div>';
    if (step === 1) return '<div class="rc">' + bar + clipView() + '<div class="rc-foot">' + btn('이전', 'RecallUI.go(-1)', 'secondary') + btn(clip ? '다음 · 글로도 남기기' : '녹음 없이 다음', 'RecallUI.go(1)') + '</div>' + (clip ? btn('녹음만 저장하고 끝내기', 'RecallUI.finish()', 'full secondary') : '') + '</div>';
    const q = question();
    return '<div class="rc">' + bar + '<label class="rc-ask" for="recall-text">' + q.ask() + '</label>'
      + '<button type="button" id="recall-mic" class="rc-mic" aria-pressed="' + voice.on + '" onclick="RecallUI.mic()"' + (voice.engine ? '' : ' hidden') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg><span>말로 남기기</span></button>'
      + '<textarea id="recall-text" data-key="' + q.key + '" rows="4" maxlength="' + MAX + '" placeholder="' + esc(q.hint()) + '" oninput="RecallUI.set(\'' + q.key + '\',this.value)">' + esc(draft[q.key]) + '</textarea><p class="small" id="recall-guess" aria-live="polite"></p>'
      + '<div class="rc-chips light" role="group" aria-label="눌러서 넣기">' + q.chips().map(x => '<button type="button" onclick="RecallUI.chip(\'' + x + '\')">' + x + '</button>').join('') + '</div>'
      + '<div class="rc-foot">' + btn('이전', 'RecallUI.go(-1)', 'secondary') + (step === LAST ? btn('카드 저장하기', 'RecallUI.finish()') : btn('다음', 'RecallUI.go(1)')) + '</div></div>';
  }
  const small = (label, key, type, value, rest) => '<div class="field"><label for="rc-' + key + '">' + label + '</label><input id="rc-' + key + '" type="' + type + '" value="' + esc(value) + '" oninput="RecallUI.set(\'' + key + '\',this.value)" ' + rest + '></div>';
  const about = () => '<details class="rc-about"><summary>긍정 회상 카드가 뭐예요?</summary><p>잘 친 샷을 그때의 장면과 느낌까지 함께 담아 두는 카드예요. 티샷, 벙커샷, 퍼팅, 무엇이든 좋아요. 다음 라운드 전에 꺼내 보면서 내가 해낸 샷을 떠올리고 자신감을 채워 보세요.</p></details>';

  /* 보기 */
  const face = c => '<article class="rc-card"><p class="rc-where">' + esc(where(c)) + '에서</p><h3>' + headline(c) + '</h3>' + (facts(c) ? '<p class="rc-facts">' + esc(facts(c)) + '</p>' : '')
    + '<dl>' + QUESTIONS.filter(q => c[q.key]).map(q => '<div class="rc-' + q.key + '"><dt>' + q.name + '</dt><dd>' + esc(c[q.key]) + '</dd></div>').join('') + '</dl>' + (c.clip ? '<button type="button" class="btn full secondary rc-play" data-label="내 목소리 듣기 · ' + clock(c.clip) + '" onclick="RecallUI.playCard(\'' + c.id + '\',this)">내 목소리 듣기 · ' + clock(c.clip) + '</button>' : '') + '</article>';
  const shown = () => cards().filter(c => pick === '전체' || c.kind === pick);
  function open(id) { pick = '전체'; at = Math.max(0, cards().findIndex(c => c.id === id)); openModal('recallView'); }
  function filter(k) { pick = k; at = 0; render(); }
  function move(n) { const t = document.querySelector('.rc-track'); if (t) t.scrollTo({ left: t.clientWidth * Math.max(0, Math.min(shown().length - 1, at + n)), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); }
  function scrolled(t) {
    const n = Math.round(t.scrollLeft / t.clientWidth); if (n === at) return;
    at = n; stopTimer(); stopClip(); hush(); count();
    const b = document.getElementById('rc-imagine'); if (b) b.textContent = '30초 떠올리기';
  }
  function count() {
    const n = shown().length, el = document.getElementById('rc-count'); if (!el) return;
    el.textContent = (at + 1) + ' / ' + n; el.previousElementSibling.disabled = at < 1; el.nextElementSibling.disabled = at >= n - 1;
  }
  function viewView() {
    const list = shown(), kinds = KINDS.filter(k => cards().some(c => c.kind === k));
    if (!list.length) return noData('아직 카드가 없어요.') + btn('최고의 샷 남기기', 'RecallUI.startNew()', 'full');
    return '<div class="rc">' + (kinds.length > 1 ? '<div class="rc-chips line" role="group" aria-label="샷 종류로 보기">' + ['전체', ...kinds].map(k => '<button type="button" aria-pressed="' + (k === pick) + '" onclick="RecallUI.filter(\'' + k + '\')">' + k + '</button>').join('') + '</div>' : '')
      + '<div class="rc-track" tabindex="0" role="region" aria-label="긍정 회상 카드" onscroll="RecallUI.scrolled(this)" onkeydown="if(event.key===\'ArrowRight\'||event.key===\'ArrowLeft\'){event.preventDefault();RecallUI.move(event.key===\'ArrowRight\'?1:-1)}">' + list.map(c => '<div class="rc-slide">' + face(c) + '<button type="button" class="text-link rc-say"' + (korean() ? '' : ' hidden') + ' onclick="RecallUI.say(\'' + c.id + '\')">소리로 듣기</button></div>').join('') + '</div>'
      + '<div class="rc-pager"' + (list.length < 2 ? ' hidden' : '') + '><button type="button" aria-label="이전 카드" onclick="RecallUI.move(-1)">‹</button><span id="rc-count"></span><button type="button" aria-label="다음 카드" onclick="RecallUI.move(1)">›</button></div>'
      + '<button type="button" class="btn full" id="rc-imagine" onclick="RecallUI.imagine(this)">30초 떠올리기</button></div>';
  }
  /* 다른 화면에 놓는 조각 */
  const writing = () => draft && !draft.id && (hasText(draft) || clip);
  const writeLabel = () => writing() ? '쓰던 카드 이어 쓰기' : '최고의 샷 남기기';
  function homeCard() {
    const c = cards()[0];
    return '<section class="rc-home">' + (c
      ? '<button type="button" class="rc-last" onclick="RecallUI.open(\'' + c.id + '\')"><small>' + esc(where(c)) + '에서</small><strong>' + headline(c) + '</strong>' + (c.cue || c.feel ? '<span>' + esc(c.cue || c.feel) + '</span>' : '') + '</button>'
      : '<h2>최고의 샷을 기억해 두세요</h2><p>좋았던 샷을 내 목소리로 녹음하거나 글로 남기고, 다음 라운드 전에 꺼내 보세요.</p>')
      + '<div class="rc-two">' + (c ? btn('라운드 전에 보기', "RecallUI.open('')") : '') + btn(writeLabel(), 'RecallUI.startNew()', c ? 'secondary' : '') + '</div></section>';
  }
  function before(done) { return !done && cards().length ? '<div class="rc-before">' + btn('라운드 전, 내 최고의 샷 보기', "RecallUI.open('')", 'full secondary') + '</div>' : ''; }
  const inRound = () => btn('이 홀의 좋은 샷 남기기', 'RecallUI.startHole()', 'secondary full');
  function ask(id) { asking = asking === id ? '' : id; render(); }
  function remove(id) { asking = ''; const next = GolfLabStorage.clone(db); next.recall = (next.recall || []).filter(c => c.id !== id); if (commitDB(next)) { clips('readwrite', s => s.delete(clipKey(id))).catch(() => {}); render(); toast('카드를 지웠습니다.'); } else render(); }
  function library() {
    const list = cards();
    return section('긍정 회상 카드', card(about() + '<div class="rc-two">' + (list.length ? btn('카드 넘겨 보기', "RecallUI.open('')") : '') + btn(writeLabel(), 'RecallUI.startNew()', list.length ? 'secondary' : '') + '</div>'
      + list.map(c => '<div class="rc-row"><button type="button" class="rc-last" onclick="RecallUI.open(\'' + c.id + '\')"><small>' + esc(where(c)) + '</small><strong>' + c.kind + '</strong></button>'
        + (asking === c.id ? btn('지우기', "RecallUI.remove('" + c.id + "')", 'smallbtn') + btn('취소', "RecallUI.ask('" + c.id + "')", 'secondary smallbtn')
          : btn('수정', "RecallUI.edit('" + c.id + "')", 'secondary smallbtn') + btn('삭제', "RecallUI.ask('" + c.id + "')", 'secondary smallbtn')) + '</div>').join('')));
  }
  function afterRender() {
    stopTimer();
    if (modal !== 'recall') { if (voice.on) voice.engine?.stop(); if (draft?.id) draft = null; saved = null; }
    if (modal !== 'recall' && rec) rec.stop();
    if (modal !== 'recallView' && modal !== 'recall') { hush(); stopClip(); }
    if (modal === 'recall') paintVoice();
    const t = document.querySelector('.rc-track'); if (t) { t.scrollLeft = t.clientWidth * at; count(); }
  }
  function reset() { clip = null; stopClip(); draft = null; saved = null; step = 0; asking = ''; pick = '전체'; at = 0; }
  const samples = () => [
    { kind: '아이언', date: '2026-12-18', hole: 7, club: '7번 아이언', distance: 145, power: 80, shotNo: 1, lie: '티 위, 평평했어요.', scene: '그린 앞이 해저드였고 핀은 오른쪽 뒤, 맞바람이 살짝 불었어요.', cue: '백스윙은 천천히, 끝까지 부드럽게.', feel: '높게 떠서 핀 옆 2미터에 섰어요. 손맛이 가볍고 온몸이 짜릿했어요.' },
    { kind: '퍼팅', date: '2026-12-06', hole: 18, club: '퍼터', distance: 4, lie: '내리막, 오른쪽으로 조금 휘는 라이였어요.', scene: '마지막 홀 파 세이브 퍼트였어요.', cue: '리듬 하나 둘. 공이 구를 길만 봤어요.', feel: '톡 떨어지는 소리에 주먹을 쥐었어요. 해낼 줄 알았어요.' },
    { kind: '드라이버', date: '2026-11-24', hole: 1, club: '드라이버', distance: 215, power: 85, shotNo: 1, lie: '티 위.', scene: '왼쪽은 OB, 첫 홀이라 조금 떨렸어요.', cue: '어깨 힘을 빼고 멀리 나무 하나만 봤어요.', feel: '가운데로 쭉 뻗었어요. 그날 하루가 편해졌어요.' }
  ].map((c, i) => ({ ...blank(), course: '예시 골프장', ...c, id: 'sample' + (3 - i) }));
  return { record, playDraft, playCard, samples, start, startRound, startHole, startNew, edit, set, kind, chip, go, finish, another, mic, say, imagine, open, filter, move, scrolled, ask, remove, homeCard, before, inRound, library, writeView, viewView, afterRender, reset };
})();
