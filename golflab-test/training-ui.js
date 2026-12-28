"use strict";
// 골프랩 훈련 화면 (GL-EDU). app.js의 공용 함수(card, btn, seg, db, commitDB 등)를 실행 시점에 사용합니다.
const TrainingUI = (() => {
  const D = GolfLabTrainingData, T = GolfLabTraining;
  let areaPick = "자동", drillPick = null, answer = null, success = null, pain = false, saved = null, openVideo = null, moreOpen = false, form = null, yipsAnswers = Array(12).fill(null);
  const blank = () => ({ gender: "남자", tee: "화이트", rounds: [0, 1, 2].map(() => ({ score: "", difficulty: "보통" })) });

  // 저장된 값은 백업 파일에서 올 수 있어 쓸 때마다 확인합니다.
  function golfer() {
    const g = db.golfer, R = D.registration;
    return g && D.levels.includes(g.level) && R.tees[g.gender] && Object.hasOwn(R.tees[g.gender], g.tee) ? g : null;
  }
  const checkup = () => { try { return db.yips12 ? (T.scoreYips(db.yips12.answers), db.yips12.answers) : null; } catch { return null; } };
  const history = () => Array.isArray(db.training.history) ? db.training.history : [];
  const level = () => T.levelFor(db.rounds, golfer()?.level ?? null, golfer());
  const hard = () => Array.isArray(db.training.hard) ? db.training.hard : [];
  function current() {
    const g = golfer(), o = { rounds: db.rounds, history: history(), area: areaPick, drillId: drillPick, minutes: [15, 30, 60, 90].includes(db.training.minutes) ? db.training.minutes : 30, audience: prefs.mode, level: g?.level ?? null, profile: g, check: answer, yips: checkup(), safetyFlag: pain };
    const r = T.recommend(o);
    if (saved && r.drill) r.reasons = ["방금 마친 훈련입니다."];
    return r.drill && r.audience === "일반" && hard().includes(r.drill.id) ? T.recommend({ ...o, drillId: drillPick || (areaPick === "자동" ? null : r.drill.id), audience: "선수" }) : r;
  }
  function store(change) {
    const next = GolfLabStorage.clone(db);
    change(next);
    return commitDB(next);
  }
  const reset = () => { success = null; saved = null; openVideo = null; moreOpen = false; };

  function taskInfo() {
    const r = current();
    if (r.status === "stop") return { name: "오늘은 쉬기", tasks: [r.message], reason: "통증이 있다고 표시했습니다." };
    if (r.status === "check") return { name: "질문 하나에 답하기", tasks: [r.check.question], reason: r.reasons[0] };
    return { name: r.drill.name, tasks: r.steps, reason: r.reasons.join(" ") };
  }

  // 첫 등록
  function registerCard() {
    if (level()) return "";
    return card('<h2>내 실력 등록</h2><p class="body spaced">최근 스코어를 적으면 내 수준에 맞는 목표로 시작합니다.</p><div class="spaced">' + btn("등록하기", "TrainingUI.openRegister()", "full") + "</div>", "register-card");
  }
  function openRegister() {
    const g = golfer();
    form = blank();
    if (g) { form.gender = g.gender; form.tee = g.tee; }
    openModal("golfer");
  }
  function setGender(v) { form.gender = v; form.tee = D.registration.defaultTee[v]; render(); }
  function setTee(v) { form.tee = v; render(); }
  function setScore(i, v) { form.rounds[i].score = v; }
  function setDifficulty(i, v) { form.rounds[i].difficulty = v; render(); }
  function addRound() { if (form.rounds.length < D.registration.maxRounds) form.rounds.push({ score: "", difficulty: "보통" }); render(); }
  function saveRegister() {
    const list = form.rounds.filter(r => String(r.score).trim() !== "").map(r => ({ score: Number(r.score), difficulty: r.difficulty, gender: form.gender, tee: form.tee }));
    if (!list.length) { toast("스코어를 하나 이상 적어 주세요."); return; }
    let result;
    try { result = T.register(list); } catch (e) { toast(e.message); return; }
    finishRegister(result.level, list, result);
  }
  function chooseLevel(v) { if (D.levels.includes(v)) finishRegister(v, [], null); }
  function finishRegister(lv, entries, result) {
    if (!store(d => { d.golfer = { level: lv, gender: form.gender, tee: form.tee, entries, date: today }; })) { render(); return; }
    form = { ...form, done: { level: lv, text: result ? result.text : "고른 타수로 시작합니다.", note: result ? result.note : "3라운드가 쌓이면 실제 기록으로 다시 맞춥니다." } };
    reset(); render();
  }
  function registerForm() {
    if (!form) form = blank();
    if (form.done) return '<p class="body">' + esc(form.done.text) + '</p><div class="scorebig spaced">' + esc(form.done.level) + "</div>" + (form.done.note ? '<p class="small spaced">' + esc(form.done.note) + "</p>" : "") + '<div class="stack spaced">' + (registeredScores().length ? btn("스코어 분석 보기", "navigate('analysis','요약')", "full") : "") + btn("훈련 시작", "TrainingUI.start()", "full secondary") + "</div>";
    const tees = Object.keys(D.registration.tees[form.gender]);
    return '<p class="body">' + D.registration.intro + "</p>"
      + field("성별 (티 기준)", seg(["남자", "여자"], form.gender, "TrainingUI.setGender")) + field("평소 치는 티", seg(tees, form.tee, "TrainingUI.setTee"))
      + form.rounds.map((r, i) => '<div class="field reg-round"><label for="reg' + i + '">라운드 ' + (i + 1) + '</label><input id="reg' + i + '" type="number" inputmode="numeric" min="50" max="200" placeholder="스코어 (파 72 기준)" value="' + esc(r.score) + '" oninput="TrainingUI.setScore(' + i + ',this.value)"><div class="seg" role="group" aria-label="라운드 ' + (i + 1) + ' 골프장 난이도">' + ["쉬움", "보통", "어려움"].map(x => choice(x, r.difficulty, "TrainingUI.setDifficulty(" + i + ",'" + x + "')")).join("") + "</div></div>").join("")
      + (form.rounds.length < D.registration.maxRounds ? btn("라운드 추가", "TrainingUI.addRound()", "full secondary") : "") + '<div class="spaced">' + btn("내 수준 보기", "TrainingUI.saveRegister()", "full") + "</div>"
      + field("스코어를 모르면 평소 타수를 고르세요", '<select aria-label="평소 타수" onchange="TrainingUI.chooseLevel(this.value)"><option value="">평소 타수 선택</option>' + D.levels.map(x => "<option>" + x + "</option>").join("") + "</select>");
  }
  function start() { modal = ""; areaPick = "자동"; drillPick = null; reset(); navigate("training", "오늘의 훈련"); }

  // 오늘의 훈련
  function setArea(v) { areaPick = v; drillPick = null; answer = null; reset(); render(); }
  function setAnswer(v) { answer = v; reset(); render(); }
  function setPain(v) { pain = v; reset(); render(); }
  function retest(id) { drillPick = id; reset(); render(); window.scrollTo({ top: 0, behavior: "instant" }); }
  function setSuccess(v, max) { const n = Math.round(Number(v)); success = v === "" || !Number.isFinite(n) ? null : Math.max(0, Math.min(max, n)); render(); }
  // 글자를 칠 때마다 다시 그리면 키보드가 닫히므로 값만 바꿉니다. 저장 버튼을 바로 눌러도 방금 친 값이 들어갑니다.
  function typeSuccess(v, max) { const n = Math.round(Number(v)); success = v === "" || !Number.isFinite(n) ? null : Math.max(0, Math.min(max, n)); }
  function stepSuccess(by, max) { setSuccess(success === null ? Math.max(0, by) : success + by, max); $(by > 0 ? "#success-up" : "#success-down")?.focus(); }
  function saveResult() {
    const r = current();
    if (!r.drill || r.goal.target === null || success === null || success > r.goal.tries) { toast("성공한 횟수를 적어 주세요."); return; }
    const s = T.createSession({ drillId: r.drill.id, date: today, minutes: db.training.minutes, audience: r.audience, level: r.level, tries: r.goal.tries, success });
    if (!store(d => { d.training.history = [...(Array.isArray(d.training.history) ? d.training.history : []), s]; })) { render(); return; }
    saved = T.evaluate(history(), r.drill.id, r.audience, r.level); drillPick = r.drill.id; success = null; render(); window.scrollTo({ top: 0, behavior: "instant" }); toast("훈련 결과를 저장했습니다.");
  }
  function goHarder(id) { if (store(d => { d.training.hard = [...new Set([...(Array.isArray(d.training.hard) ? d.training.hard : []), id])]; })) { drillPick = id; reset(); } render(); }
  function due() {
    const last = new Map();
    for (const x of history()) if (x && x.drillId && D.drills.some(d => d.id === x.drillId) && /^\d{4}-\d{2}-\d{2}$/.test(x.retestOn)) last.set(x.drillId, x);
    return [...last.values()].filter(x => x.retestOn <= today);
  }
  const areaLabel = x => x === "입스" ? "내 감각 느끼기" : x;
  function controls() {
    return field("훈련 영역", '<select aria-label="훈련 영역" onchange="TrainingUI.setArea(this.value)">' + ["자동", ...D.areas].map(x => '<option value="' + esc(x) + '"' + (areaPick === x ? " selected" : "") + ">" + esc(areaLabel(x)) + "</option>").join("") + "</select>") + field("훈련 시간 (분)", seg(["15", "30", "60", "90"], String(db.training.minutes), "setMinutes"));
  }
  function resultCard(e) {
    return section("이번 결과", card('<div class="scorebig">' + e.now.success + '<span class="goal-unit"> / ' + e.now.tries + '번</span></div><p class="body spaced"><strong>' + esc(e.praise || (e.reached === false ? "이번 목표에는 닿지 못했습니다. 같은 목표에 다시 도전하세요." : "")) + '</strong></p><p class="body">' + esc(e.text) + '</p><p class="small spaced">다시 재는 날: ' + esc(e.retestOn) + "</p>"));
  }
  function todayView() {
    const r = current();
    if (r.status === "stop") return card("<h2>오늘은 쉬세요</h2><p class=\"body spaced\">" + esc(r.message) + '</p><ul class="plain-list">' + r.safety.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" + btn("통증 표시 해제", "TrainingUI.setPain(false)", "full secondary"));
    const top = registerCard();
    if (r.status === "check") return top + card('<p class="body">' + esc(r.reasons[0]) + '</p><h2 class="spaced">' + esc(r.check.question) + '</h2><div class="stack spaced">' + r.check.options.map(x => btn(x.label, "TrainingUI.setAnswer('" + x.value + "')", "full secondary")).join("") + "</div>" + controls()) + dueView() + othersView(null) + historyView();
    if (r.goal.tries < success) success = null;
    const g = r.goal, ready = g.target !== null, h = g.type === "harder";
    const goalBox = !ready ? "" : '<div class="goal-box"><small>오늘의 목표</small><div class="scorebig">' + g.target + '<span class="goal-unit"> / ' + g.tries + '번</span></div><p class="body">' + esc(r.drill.measure.metric) + " · " + esc(r.condition) + "</p>" + (D.approval.startLines ? "" : '<p class="small">목표 횟수는 시험 중인 기준입니다.</p>') + (h ? '<p class="body spaced">' + esc(g.text) + " (" + esc(g.next) + ")</p>" + btn("더 어려운 조건으로", "TrainingUI.goHarder('" + r.drill.id + "')", "full") : "") + "</div>";
    const entry = !ready ? '<p class="body spaced">실력을 등록하면 목표와 결과 기록이 나옵니다.</p>' : '<div class="field"><label for="train-success">성공한 횟수 (' + g.tries + '번 중)</label><div class="counter"><button id="success-down" aria-label="성공 횟수 줄이기" onclick="TrainingUI.stepSuccess(-1,' + g.tries + ')">−</button><input id="train-success" type="number" inputmode="numeric" min="0" max="' + g.tries + '" value="' + (success ?? "") + '" placeholder="—" oninput="TrainingUI.typeSuccess(this.value,' + g.tries + ')"><button id="success-up" aria-label="성공 횟수 늘리기" onclick="TrainingUI.stepSuccess(1,' + g.tries + ')">+</button></div></div>' + btn("결과 저장", "TrainingUI.saveResult()", "full");
    return top + (saved ? resultCard(saved) : "") + '<div class="two">' + card('<div class="between"><h2>' + esc(r.drill.name) + '</h2><span class="tag">' + esc(areaLabel(r.area)) + '</span></div><p class="body spaced">' + esc(r.drill.purpose) + '</p><p class="small spaced">' + (r.level ? esc(r.level) + " 기준 · " : "") + esc(r.reasons.join(" ")) + "</p>" + (r.yips ? '<p class="body spaced"><strong>지난 자가점검 결과 먼저 연습할 것:</strong> ' + esc(r.yips.path) + "</p>" : "") + goalBox + '<h3 class="spaced">방법</h3><ol class="plain-list">' + r.steps.map(x => "<li>" + esc(x) + "</li>").join("") + "</ol>" + doseView(r.drill.id, r.audience) + materialsView(r.drill.id) + entry)
      + card("<h2>훈련 구성</h2>" + controls() + r.plan.map(p => line(esc(p.name), "<strong>" + p.minutes + "분</strong>", esc(p.kind))).join("") + (r.notes || []).map(x => '<p class="small spaced">' + esc(x) + "</p>").join("") + '<p class="small spaced">' + esc(r.safety) + "</p>" + btn("오늘 통증이 있어요", "TrainingUI.setPain(true)", "full secondary") + (golfer() ? '<div class="spaced">' + btn("내 실력 다시 등록", "TrainingUI.openRegister()", "full secondary") + "</div>" : "")) + "</div>" + dueView() + othersView(r.drill.id) + historyView();
  }

  // 이 훈련의 영상과 교재 (training-content.js). 영상은 누를 때만 불러옵니다.
  function materialsView(drillId) {
    const C = globalThis.GolfLabContent;
    if (!C) return "";
    const list = C.materialsFor(drillId);
    if (!list.length) return '<h3 class="spaced">영상과 교재</h3><p class="body">' + esc(C.holds[drillId] || "연결한 자료가 없습니다. 위의 방법대로 연습하세요.") + "</p>";
    const item = x => {
      if (x.type === "episode") return '<small>60초 골프 신경과학 ' + x.no + '편</small><h3>' + esc(x.title) + '</h3><p class="body">' + esc(x.tip) + "</p>" + (openVideo === x.id ? '<div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/' + x.youtube + '?playsinline=1&rel=0" title="' + esc(x.title) + '" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' + btn("영상 닫기", "TrainingUI.playVideo(null)", "full secondary") : btn("영상 보기", "TrainingUI.playVideo('" + x.id + "')", "full secondary")) + '<a class="material-link" href="https://www.youtube.com/watch?v=' + x.youtube + '" target="_blank" rel="noopener">유튜브에서 열기</a>';
      if (x.type === "class101") return '<small>클래스101 강의 ' + esc(x.lecture) + '</small><h3>' + esc(x.title) + '</h3><p class="body">' + esc(x.tip) + '</p><a class="material-link" href="' + esc(C.class101Url) + '" target="_blank" rel="noopener">클래스101 강의 페이지 열기 (수강권 필요)</a>';
      return "<small>" + esc(x.book) + (x.lesson ? " " + x.lesson + "회차" : "") + " · " + esc(x.page) + esc(x.unit || "쪽") + '</small><p class="body">' + esc(x.tip) + "</p>";
    };
    const box = x => '<div class="material">' + item(x) + "</div>", rest = list.slice(1);
    return '<div id="materials"><h3>영상과 교재</h3>' + box(list[0]) + (!rest.length ? "" : moreOpen ? rest.map(box).join("") + '<button id="materials-less" class="btn full secondary" onclick="TrainingUI.showMore(false)">접기</button>' : '<button id="materials-more" class="btn full secondary" onclick="TrainingUI.showMore(true)">자료 ' + rest.length + "개 더 보기</button>") + "</div>";
  }
  function playVideo(id) { openVideo = id; render(); $("#materials .btn")?.focus({ preventScroll: true }); }
  function showMore(v) { moreOpen = v; render(); $(v ? "#materials-less" : "#materials-more")?.focus({ preventScroll: true }); }
  // 훈련량 (training-dose.js). 대표 승인 전에는 점검용 화면에만 '기획 초안'으로 나옵니다.
  function doseView(drillId, audience) {
    const x = globalThis.GolfLabDose?.doseFor(drillId, audience);
    if (!x) return "";
    const head = '<div id="dose"><div class="between"><h3>연습량</h3>' + (x.draft ? '<span class="tag">기획 초안 · 승인 전</span>' : "") + "</div>";
    if (x.hold) return head + '<p class="body">' + esc(x.hold) + "</p></div>";
    return head + '<div class="scorebig">' + esc(x.text) + '</div><p class="body">' + (x.rest ? "세트 사이 " + x.rest + "분 쉬기 · " : "") + "일주일에 " + x.weekly + "번 · " + x.weeks + '주</p><p class="small">' + esc(x.skip) + "</p><details class=\"unfold\"><summary>연습량을 바꾸는 때</summary><ul class=\"plain-list\">" + x.rules.map(y => "<li>" + esc(y) + "</li>").join("") + "</ul></details></div>";
  }
  // 최근 기록에서 함께 보인 다른 후보. 자동 추천은 바꾸지 않고 고를 수 있게만 합니다.
  function othersView(drillId) {
    if (areaPick !== "자동" || drillPick || !db.rounds.length) return "";
    const s = T.analyze(db.rounds);
    if (s.holes < T.RULES.minHoles) return "";
    const list = T.signals(s).filter(x => x.drill && x.drill !== drillId).slice(0, 2);
    return list.length ? section("다른 추천", card(list.map(x => line(esc(D.drills.find(d => d.id === x.drill).name), btn("고르기", "TrainingUI.retest('" + x.drill + "')", "smallbtn secondary"), esc(x.reason))).join(""))) : "";
  }
  // 오늘 화면: 다시 잴 날이 된 훈련
  function dueCard() {
    const list = due();
    return list.length ? card('<div class="between"><div><h2>다시 잴 훈련 ' + list.length + '개</h2><p class="body">' + esc(D.drills.find(d => d.id === list[0].drillId).name) + (list.length > 1 ? " 외" : "") + "</p></div>" + btn("다시 재기", "TrainingUI.openDue()", "smallbtn secondary") + "</div>", "due-card") : "";
  }
  function openDue() { const x = due()[0]; if (!x) return; areaPick = "자동"; drillPick = x.drillId; reset(); navigate("training", "오늘의 훈련"); }
  function dueView() {
    const list = due();
    return list.length ? section("다시 잴 훈련", card(list.map(x => line(esc(D.drills.find(d => d.id === x.drillId).name), btn("다시 재기", "TrainingUI.retest('" + x.drillId + "')", "smallbtn secondary"), "지난 결과 " + Number(x.success) + "/" + Number(x.tries) + "번")).join(""))) : "";
  }
  function historyView() {
    const list = history().filter(Boolean).slice(-10).reverse();
    return section("훈련 기록", card(list.length ? list.map(x => { const d = D.drills.find(y => y.id === x.drillId); return line(esc(d ? d.name : areaLabel(x.area)), "<strong>" + (d ? Number(x.success) + "/" + Number(x.tries) : Number(x.minutes) + "분") + "</strong>", esc(x.date)); }).join("") : noData("결과를 저장하면 여기에 쌓입니다.")));
  }

  // 샷할 때 내 느낌
  function setYips(i, v) { yipsAnswers[i] = v; render(); }
  function saveYips() {
    const left = yipsAnswers.filter(v => v === null).length;
    if (left) { toast("답하지 않은 문항이 " + left + "개 있습니다."); return; }
    if (store(d => { d.yips12 = { answers: [...yipsAnswers], date: today }; })) { yipsAnswers = Array(12).fill(null); render(); toast("자가점검을 저장했습니다."); $("#yips-result")?.scrollIntoView(); } else render();
  }
  function yipsResult() {
    const y = db.yips12;
    if (!y) return "";
    let r; try { r = T.scoreYips(y.answers); } catch { return ""; }
    const text = r.pattern === "NONE" ? "불편한 신호가 있다고 답한 문항이 없습니다." : r.pattern === "SPREAD" ? "여러 영역이 비슷하게 나왔습니다." : "'" + r.topName + "' 영역이 가장 높게 나왔습니다.";
    return '<div id="yips-result">' + section("자가점검 결과", card('<small>' + esc(y.date) + '</small><div class="scorebig">' + r.total + '<span class="goal-unit"> / 36점</span></div><p class="body spaced">' + text + "</p>" + Object.entries(D.yips.areas).map(([k, n]) => bar(n, r.domains[k], 9, "점")).join("") + '<p class="body spaced"><strong>먼저 연습할 것:</strong> ' + esc(r.path) + '</p><div class="spaced">' + btn("4R 훈련 시작", "TrainingUI.startYips()", "full") + '</div><h3 class="spaced">이럴 때는 전문가와 상담하세요</h3><ul class="plain-list">' + D.yips.safety.map(x => "<li>" + esc(x) + "</li>").join("") + '</ul><p class="small spaced">' + esc(r.disclaimer) + "</p>")) + "</div>";
  }
  function startYips() { areaPick = "입스"; drillPick = null; reset(); navigate("training", "오늘의 훈련"); }
  function yipsView() {
    const short = ["전혀", "드물게", "자주", "거의 항상"];
    return yipsResult() + card('<h2>샷할 때 내 느낌 · 12문항</h2><p class="body spaced">' + esc(D.yips.period) + '</p><p class="small spaced">' + D.yips.scale.map((x, i) => short[i] + ": " + esc(x)).join("<br>") + "</p>" + D.yips.items.map((q, i) => '<div class="field yips-q"><p id="yq' + i + '" class="body"><strong>' + (i + 1) + ". " + esc(q.text) + '</strong></p><div class="seg" role="group" aria-labelledby="yq' + i + '">' + short.map((x, n) => '<button aria-pressed="' + (yipsAnswers[i] === n) + '" class="choice ' + (yipsAnswers[i] === n ? "active" : "") + '" onclick="TrainingUI.setYips(' + i + "," + n + ')">' + x + "</button>").join("") + "</div></div>").join("") + btn("결과 보기", "TrainingUI.saveYips()", "full") + '<p class="small spaced">' + esc(D.yips.disclaimer) + "</p>");
  }

  // 분석 화면의 목표
  function goalsView() {
    const show = (v, u) => v === null ? "—" : (Math.round(v * 10) / 10) + u;
    return section("다음 목표", '<div class="metric-grid goal-grid">' + T.analysisGoals(db.rounds, golfer()?.level ?? null, golfer()).map(x => '<div class="metric"><small>' + x.name + (x.name === "3퍼트" ? " (줄이기)" : "") + "</small><strong>" + show(x.goal, x.unit) + '</strong><div class="tiny">' + (x.average === null ? "기록 없음" : "내 평균 " + show(x.average, x.unit)) + (x.source === "level" ? " · 해외 골퍼 평균" : "") + "</div></div>").join("") + '</div><p class="small spaced">파온과 3퍼트는 라운드당 개수입니다. 목표는 분석 기간과 관계없이 최근 5라운드로 정하며, 3라운드부터 내 평균에 맞춰 올립니다.</p>', level() ? '<span class="tag">' + esc(level()) + "</span>" : "");
  }
  function modeChanged() { areaPick = "자동"; drillPick = null; answer = null; pain = false; form = null; yipsAnswers = Array(12).fill(null); reset(); }
  return { taskInfo, registerCard, registerForm, openRegister, setGender, setTee, setScore, setDifficulty, addRound, saveRegister, chooseLevel, start, setArea, setAnswer, setPain, retest, setSuccess, saveResult, goHarder, todayView, playVideo, showMore, typeSuccess, stepSuccess, dueCard, openDue, setYips, saveYips, startYips, yipsView, goalsView, modeChanged, tees: () => Object.keys(D.registration.tees[golfer()?.gender ?? "남자"]), defaultTee: () => golfer()?.tee ?? "화이트" };
})();
