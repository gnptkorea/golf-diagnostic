"use strict";
// 골프랩 훈련 화면 (GL-EDU). app.js의 공용 함수(card, btn, seg, db, commitDB 등)를 실행 시점에 사용합니다.
const TrainingUI = (() => {
  const D = GolfLabTrainingData, T = GolfLabTraining;
  let areaPick = "자동", drillPick = null, answer = null, success = null, pain = false, saved = null, form = null, yipsAnswers = Array(12).fill(null);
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
  let taskIndex=0, swapIndex=-1;
  function plan10(primary=false) {
    const plan=practicePlan10(db.rounds, db.training.minutes, level(), primary?'':practiceFocus, history(), primary?null:drillPick);
    const i=primary||taskIndex>=plan.list.length?0:taskIndex;
    const task={...plan.list[i]};
    if(!primary&&i===swapIndex&&task.alternate)task.id=task.alternate;
    return {...plan,i,task};
  }
  function current(primary=false) {
    const g=golfer(), p=plan10(primary);
    const o={rounds:db.rounds,history:history(),drillId:p.task.id,minutes:db.training.minutes,audience:hard().includes(p.task.id)?"선수":prefs.mode,level:g?.level??null,profile:g,yips:checkup(),safetyFlag:pain};
    const r=T.recommend(o);
    if (!r.drill) return r;
    r.practice=p;
    r.reasons=[p.task.reason];
    const details=drillDetail10(r,p.task,p);
    Object.assign(r,details);
    return r;
  }
  // 저장 전 성공 횟수는 과제·연습 조건·시도 횟수가 모두 같을 때만 이어 씁니다.
  const ENTRY="golflab-training-entry";
  let entryKey=null;
  function conditionKey(r=current()) { return r.drill?JSON.stringify([r.drill.id,r.audience,r.goal.tries]):null; }
  const taskKey=()=>JSON.stringify([conditionKey(),plan10().task.dist]);
  function settle(r) { if(success!==null&&entryKey!==conditionKey(r))success=null; }
  // 같은 과제로 이어지면 입력을 지키고, 다른 과제면 먼저 묻습니다. 거절하면 고르기 전으로 되돌립니다.
  function switchTask(change,message) {
    const old=[practiceFocus,taskIndex,swapIndex,drillPick,db.training.minutes], was=success===null?null:taskKey();
    change();
    if(was!==null&&taskKey()===was)return true;
    if(was!==null&&!window.confirm(message)){[practiceFocus,taskIndex,swapIndex,drillPick,db.training.minutes]=old;return false;}
    reset();return true;
  }
  function chooseTask(i,swap=false) {
    if(switchTask(()=>{taskIndex=i;swapIndex=swap&&swapIndex!==i?i:-1;},"결과를 저장하지 않고 연습을 바꿀까요?"))render();
  }
  function startFocus(key=""){
    if(switchTask(()=>{practiceFocus=key;taskIndex=0;swapIndex=-1;drillPick=null;},"결과를 저장하지 않고 연습을 바꿀까요?"))navigate("training","오늘의 훈련");
  }
  function changeTime(v) {
    if(+v===db.training.minutes)return;
    const id=success===null?null:current().drill?.id;
    if(switchTask(()=>{
      taskIndex=0;swapIndex=-1;drillPick=null;db.training.minutes=+v;
      if(id)taskIndex=Math.max(0,plan10().list.findIndex(t=>t.id===id));
    },"결과를 저장하지 않고 연습 시간을 바꿀까요?"))setMinutes(v);
  }
  // 새로고침이나 외부 화면에서 돌아올 때를 위해 이 탭에만 둡니다. 기록·백업에는 넣지 않습니다.
  const entryMode=()=>season10&&prefs.demo?"demo60":storageMode();
  function keepEntry() {
    settle();
    try {
      if(success===null){sessionStorage.removeItem(ENTRY);return;}
      sessionStorage.setItem(ENTRY,JSON.stringify({mode:entryMode(),date:today,key:entryKey,id:current().drill.id,success,minutes:db.training.minutes,
        focus:practiceFocus,task:taskIndex,swap:swapIndex,pick:drillPick,tab:page==="training"?trainingTab:null}));
    } catch { /* 임시 저장이 막혀도 훈련과 결과 저장은 그대로 됩니다. */ }
  }
  function restoreEntry() {
    let e=null;
    try { e=JSON.parse(sessionStorage.getItem(ENTRY)); } catch { return; }
    const known=id=>D.drills.some(d=>d.id===id);
    if(!e||e.mode!==entryMode()||e.date!==today||!known(e.id)||!Number.isInteger(e.success)||e.success<0)return;
    // 60라운드 예시는 저장하지 않으므로 고른 시간도 함께 되돌립니다.
    if(e.mode==="demo60"&&[15,30,60,90].includes(e.minutes))db.training.minutes=e.minutes;
    practiceFocus=typeof e.focus==="string"?e.focus:"";
    taskIndex=Number.isInteger(e.task)&&e.task>=0?e.task:0;
    swapIndex=Number.isInteger(e.swap)?e.swap:-1;
    drillPick=known(e.pick)?e.pick:null;
    if(conditionKey()!==e.key){practiceFocus="";taskIndex=0;swapIndex=-1;drillPick=e.id;}
    const r=current();
    if(conditionKey(r)!==e.key||e.success>r.goal.tries){drillPick=null;return;}
    success=e.success;entryKey=e.key;
    if(["오늘의 훈련","연습 자료"].includes(e.tab)){page="training";trainingTab=e.tab;}
  }
  function store(change) {
    const next = GolfLabStorage.clone(db);
    change(next);
    return commitDB(next);
  }
  const reset = () => { success = null; saved = null; };

  function taskInfo() {
    const r = current(page!=="training");
    if (r.status === "stop") return { name: "오늘은 쉬기", tasks: [r.message], reason: "통증이 있다고 표시했습니다." };
    if (r.status === "check") return { name: "질문 하나에 답하기", tasks: [r.check.question], reason: r.reasons[0] };
    return { name: r.drill.name, minutes:r.practice.task.minutes, tasks: r.steps, reason: r.practice.notes[r.practice.count?1:0] };
  }

  // 처음 시작: 최근 스코어 → 최근 라운드 떠올리기 → 맞춤 훈련
  let detail = null;
  const needsStart = () => !prefs.demo && !db.rounds.length && !db.draft.holes.some(Boolean) && !(golfer() && db.golfer.detail);
  function startView() {
    const g = golfer(), head = n => '<div class="topline home-title"><h1>내 기록부터 넣어 주세요</h1></div><p class="small start-step">' + n + " / 2 단계</p>";
    if (!g) return head(1) + card('<h2>최근 스코어</h2>' + registerForm(), "start-card");
    if (!detail) detail = { three: "", penalty: "", feel: null };
    const num = (k, label, max) => '<div class="field"><label for="st-' + k + '">' + label + '</label><input id="st-' + k + '" type="number" inputmode="numeric" min="0" max="' + max + '" placeholder="기억나지 않으면 비워 두세요" value="' + esc(detail[k]) + '" oninput="TrainingUI.setDetail(\'' + k + '\',this.value)"></div>';
    const feels = Object.entries(feelName10).map(([k, v]) => '<button type="button" aria-pressed="' + (detail.feel === k) + '" onclick="TrainingUI.setFeel(\'' + k + '\')">' + v + "</button>").join("");
    return head(2) + card('<h2>가장 최근 라운드를 떠올려 보세요</h2><p class="body spaced">' + (g.entries?.length ? "적어 주신 스코어로 보면 " : "") + "<strong>" + esc(g.level) + "</strong> 수준이에요. 어디서 타수를 잃었는지 알려 주시면 그 연습부터 골라 드려요.</p>"
      + num("three", "쓰리 퍼팅을 한 홀 수", 18) + num("penalty", "OB·해저드 벌타 수", 40)
      + '<div class="field"><label id="st-feel">타수를 가장 많이 잃은 곳</label><div class="start-feel" role="group" aria-labelledby="st-feel">' + feels + "</div></div>"
      + '<div class="stack spaced">' + btn("내 훈련 보기", "TrainingUI.saveDetail()", "full") + btn("기억나지 않아요", "TrainingUI.saveDetail(true)", "full secondary") + btn("스코어 다시 적기", "TrainingUI.openRegister()", "full secondary") + "</div>", "start-card");
  }
  function setDetail(k, v) { detail[k] = v; }
  function setFeel(k) { detail.feel = detail.feel === k ? null : k; render(); }
  function saveDetail(skip = false) {
    const read = (k, max) => { const t = String(detail[k]).trim(), n = Number(t); return skip || t === "" ? null : Number.isInteger(n) && n >= 0 && n <= max ? n : NaN; };
    const d = { three: read("three", 18), penalty: read("penalty", 40), feel: skip ? null : detail.feel };
    if (Number.isNaN(d.three)) { toast("쓰리 퍼팅은 0부터 18까지 적어 주세요."); return; }
    if (Number.isNaN(d.penalty)) { toast("벌타 수를 확인해 주세요."); return; }
    if (!skip && d.three === null && d.penalty === null && !d.feel) { toast("하나만 알려 주셔도 돼요. 모르면 '기억나지 않아요'를 눌러 주세요."); return; }
    if (!store(x => { x.golfer.detail = d; })) { render(); return; }
    detail = null; reset(); navigate("today"); toast("기록에 맞춰 훈련을 골랐습니다.");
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
    if (needsStart()) { form = null; detail = null; reset(); modal = ""; render(); window.scrollTo({ top: 0, behavior: "instant" }); return; }
    form = { ...form, done: { level: lv, text: result ? result.text : "고른 타수로 시작합니다.", note: result ? result.note : "3라운드가 쌓이면 실제 기록으로 다시 맞춥니다." } };
    reset(); render();
  }
  function registerForm() {
    if (!form) form = blank();
    if (form.done) return '<p class="body">' + esc(form.done.text) + '</p><div class="scorebig spaced">' + esc(form.done.level) + "</div>" + (form.done.note ? '<p class="small spaced">' + esc(form.done.note) + "</p>" : "") + '<div class="stack spaced">' + (registeredScores().length ? btn("스코어 분석 보기", "navigate('analysis','요약')", "full") : "") + btn("훈련 시작", "TrainingUI.start()", "full secondary") + "</div>";
    const tees = Object.keys(D.registration.tees[form.gender]);
    return '<p class="body">' + D.registration.intro + "</p>"
      + field("성별 (티 기준)", seg(["남자", "여자"], form.gender, "TrainingUI.setGender")) + field("평소 치는 티", seg(tees, form.tee, "TrainingUI.setTee"))
      + form.rounds.map((r, i) => '<div class="field reg-round"><label for="reg' + i + '">' + (i ? "라운드 " + (i + 1) : "가장 최근 라운드") + '</label><input id="reg' + i + '" type="number" inputmode="numeric" min="50" max="200" placeholder="스코어 (파 72 기준)" value="' + esc(r.score) + '" oninput="TrainingUI.setScore(' + i + ',this.value)"><div class="seg" role="group" aria-label="라운드 ' + (i + 1) + ' 골프장 난이도">' + ["쉬움", "보통", "어려움"].map(x => choice(x, r.difficulty, "TrainingUI.setDifficulty(" + i + ",'" + x + "')")).join("") + "</div></div>").join("")
      + (form.rounds.length < D.registration.maxRounds ? btn("라운드 추가", "TrainingUI.addRound()", "full secondary") : "") + '<div class="spaced">' + btn("내 수준 보기", "TrainingUI.saveRegister()", "full") + "</div>"
      + field("스코어를 모르면 평소 타수를 고르세요", '<select aria-label="평소 타수" onchange="TrainingUI.chooseLevel(this.value)"><option value="">평소 타수 선택</option>' + D.levels.map(x => "<option>" + x + "</option>").join("") + "</select>");
  }
  function start() { modal = ""; startFocus(); }

  // 오늘의 훈련
  function setArea(v) { const d=D.drills.find(x=>x.area===v); if(d)openDrill(d.id);else startFocus(); }
  function setAnswer(v) { answer = v; reset(); render(); }
  function setPain(v) { pain = v; reset(); render(); }
  function retest(id) { openDrill(id); }
  // 입력 중에는 화면을 다시 그리지 않는다. 범위를 벗어난 결과는 임의로 보정하지 않는다.
  function setSuccess(v, max) {
    const n = Number(v);
    success = String(v).trim() !== "" && Number.isInteger(n) && n >= 0 && n <= max ? n : null;
    entryKey = success === null ? null : conditionKey();
    keepEntry();
  }
  function stepSuccess(step, max) {
    const input = $("#train-success");
    if (!input) return;
    input.value = Math.min(max, Math.max(0, (success ?? 0) + step));
    setSuccess(input.value, max);
  }
  function saveResult() {
    const r = current(), input = $("#train-success");
    if (input && r.goal) {
      if (!input.reportValidity()) return;
      setSuccess(input.value, r.goal.tries);
    }
    if (!r.drill || r.goal.target === null || success === null || success > r.goal.tries) { toast("성공한 횟수를 적어 주세요."); return; }
    const swings = sessionOf(r)?.swings;
    const s = T.createSession({ drillId: r.drill.id, date: today, minutes: db.training.minutes, audience: r.audience, level: r.level, tries: r.goal.tries, success });
    s.minutes=r.practice.task.minutes;
    if (swings) s.swings = swings;
    if (!store(d => { d.training.history = [...(Array.isArray(d.training.history) ? d.training.history : []), s]; })) { render(); return; }
    saved = T.evaluate(history(), r.drill.id, r.audience, r.level); success = null; render(); window.scrollTo({ top: 0, behavior: "instant" }); toast("훈련 결과를 저장했습니다.");
  }
  function goHarder(id) { if (store(d => { d.training.hard = [...new Set([...(Array.isArray(d.training.hard) ? d.training.hard : []), id])]; })) { reset(); } render(); }
  function due() {
    const last = new Map();
    for (const x of history()) if (x && x.drillId && D.drills.some(d => d.id === x.drillId && (x.drillVersion == null || x.drillVersion === d.version)) && /^\d{4}-\d{2}-\d{2}$/.test(x.retestOn)) last.set(x.drillId, x);
    return [...last.values()].filter(x => x.retestOn <= today);
  }
  const areaLabel = x => x === "입스" ? "내 감각 느끼기" : x;
  function controls(p) {
    const time=field("연습할 시간 (분)",seg(["15","30","60","90"],String(db.training.minutes),"TrainingUI.changeTime"));
    const rows=p.list.map((t,i)=>{
      const d=D.drills.find(x=>x.id===(p.i===i?p.task:t).id);
      return '<button type="button" class="practice-row" aria-pressed="'+(p.i===i)+'" onclick="TrainingUI.chooseTask('+i+')"><span>'+(i+1)+'</span><span>'+esc(t.dist?t.dist+" 첫 퍼팅":d.name)+'<small>'+esc(t.reason)+'</small></span><strong>'+t.minutes+'분</strong></button>';
    }).join('');
    return card(time+'<div class="practice-rank">'+rows+'</div>'+fold(p.count?"이렇게 고른 이유 · 최근 "+p.count+"라운드":"이렇게 고른 이유",'<div class="practice-summary">'+p.notes.map(x=>'<p>'+esc(x)+'</p>').join('')+'<p>권장 시간이에요. 순위를 누르면 연습 방법이 바뀌어요.</p></div>'),'practice-card plan11');
  }
  function resultCard(e) {
    return section("이번 결과", card('<div class="scorebig">' + e.now.success + '<span class="goal-unit"> / ' + e.now.tries + '번</span></div><p class="body spaced"><strong>' + esc(e.praise || (e.reached === false ? "이번 목표에는 닿지 못했습니다. 같은 목표에 다시 도전하세요." : "")) + '</strong></p><p class="body">' + esc(e.text) + '</p><p class="small spaced">다시 재는 날: ' + esc(e.retestOn) + "</p>"));
  }
  function todayView() {
    if (needsStart() && !drillPick) return card('<h2>내 기록부터 넣어 주세요</h2><p class="body spaced">최근 라운드를 적으면 나에게 맞는 훈련을 골라 드려요. 1분이면 끝나요.</p><div class="spaced">' + btn("기록 넣기", "navigate('today')", "full") + "</div>", "start-card") + libraryLink();
    const r = current();
    if (r.status === "stop") return card("<h2>오늘은 쉬세요</h2><p class=\"body spaced\">" + esc(r.message) + '</p><ul class="plain-list">' + r.safety.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" + btn("통증 표시 해제", "TrainingUI.setPain(false)", "full secondary"));
    const p=r.practice, t=p.task;
    const top=controls(p)+registerCard();
    settle(r);
    const session = sessionOf(r);
    const g = r.goal, ready = g.target !== null, h = g.type === "harder";
    const goalBox = !ready ? "" : '<div class="goal-box"><small>오늘의 목표 · 시범 기준</small><div class="scorebig">' + g.target + '<span class="goal-unit"> / ' + g.tries + '번</span></div><p class="body">' + esc(r.drill.measure.metric) + " · " + esc(r.condition) + "</p>" + (h ? '<p class="body spaced">' + esc(g.text) + " (" + esc(g.next) + ")</p>" + btn("더 어려운 조건으로", "TrainingUI.goHarder('" + r.drill.id + "')", "full") : "") + "</div>";
    const entry = !ready ? '<p class="body spaced">실력을 등록하면 목표와 결과 기록이 나옵니다.</p>'
      : '<div class="field"><label for="train-success">성공한 횟수 (' + g.tries + '번 중)</label><div class="counter">'
      + '<button aria-label="성공 횟수 줄이기" onclick="TrainingUI.stepSuccess(-1,' + g.tries + ')">−</button>'
      + '<input id="train-success" type="number" inputmode="numeric" min="0" step="1" required max="' + g.tries + '" value="' + (success ?? "") + '" placeholder="—" oninput="TrainingUI.setSuccess(this.value,' + g.tries + ')">'
      + '<button aria-label="성공 횟수 늘리기" onclick="TrainingUI.stepSuccess(1,' + g.tries + ')">+</button></div></div>'
      + btn("결과 저장", "TrainingUI.saveResult()", "full");
    const swap=t.alternate?btn(swapIndex===p.i?"원래 방법 보기":"다른 추천 방법 보기","TrainingUI.chooseTask("+p.i+",true)","full secondary"):"";
    const title=t.dist?t.dist+' 첫 퍼팅':r.drill.name;
    const note=drillPick||practiceFocus?btn("기본 추천으로 돌아가기","TrainingUI.startFocus()","full secondary"):"";
    const test=t.dist?'<p class="small spaced">거리 연습 후 아래 기본 조건으로 따로 측정해 주세요.</p>':"";
    const guide=guideFor(r), more=
      test+
      (r.notes||[]).map(x=>'<p class="small">'+esc(x)+'</p>').join('')+
      (drillPick?doseView(r.drill.id,r.audience):"")+sessionView(r,session)+'<p class="small">'+esc(r.safety)+'</p>';
    return top+(saved?resultCard(saved):"")+card(
      '<div class="between"><h2>'+esc(title)+'</h2><strong>'+t.minutes+'분</strong></div>'+
      '<p class="body lead11">'+esc(t.dist?'시작 방향과 거리감을 함께 확인해요.':r.drill.purpose)+(r.level?' <span class="small">'+esc(r.level)+' 기준</span>':'')+'</p>'+
      (r.yips?'<p class="body spaced">지난 자가점검 결과 먼저 연습할 것 · '+esc(r.yips.path)+'</p>':'')+
      videoPart(guide,r.drill.id)+
      '<section class="part11"><h3>훈련 방법</h3>'+gearNote(r.drill.id)+'<ol class="steps11">'+r.steps.map(x=>'<li><span>'+esc(x)+'</span></li>').join("")+'</ol>'+(guide.way?'<p class="way11"><b>'+['90대 이상이면','80대라면','70대라면'][guide.tier]+'</b>'+esc(guide.way)+'</p>':'')+(guide.tip?'<p class="way11"><b>연습할 때</b>'+esc(guide.tip)+'</p>':'')+'</section>'+
      roundTip(r.drill.id)+
      loadWarning(r,session)+goalBox+entry+
      '<div class="more11">'+fold("자세히 보기",more)+'</div>'+
      '<div class="stack">'+swap+note+btn("오늘 통증이 있어요","TrainingUI.setPain(true)","full secondary")+
      (golfer()?btn("내 실력 다시 등록","TrainingUI.openRegister()","full secondary"):"")+'</div>',"practice-card")+
      (drillPick?"":homework())+libraryLink()+dueView()+historyView();
  }

  // 훈련량 (training-dose.js). 대표 승인 전에는 점검용 화면에만 '기획 초안'으로 나옵니다.
  function sessionOf(r) {
    return r.drill ? globalThis.GolfLabDose?.sessionFor(r.drill.id, r.audience, r.practice.task.minutes) || null : null;
  }
  function sessionView(r, s) {
    if (!s) return "";
    if(s.sets===0)return '<p class="small spaced">시간이 짧으니 기본 동작만 천천히 확인해 보세요.</p>';
    const say = x => '<p class="body spaced">' + esc(x) + "</p>";
    if (s.separate === "note") return say("멘탈 노트예요. 공을 치지 않고 집에서 종이나 휴대폰에 적으면 돼요.");
    if (s.separate) return say("골프장이나 스크린에서 하는 과제입니다. 훈련 시간과 따로 하세요.");
    return say("오늘 " + r.practice.task.minutes + "분 · " + s.text)
      + (s.sets < s.fullSets ? say("시간에 맞춰 " + s.fullSets + "세트를 " + s.sets + "세트로 줄였습니다.") : "")
      + (s.measured ? "" : say("결과를 따로 잴 시간이 없으면 오늘은 연습만 하세요.")) + (s.warm ? "" : say("몸풀기는 시작 전에 따로 하세요."));
  }
  // 최근 연습이 많다는 주의는 접지 않고 바로 보여 줍니다.
  const loadWarning = (r, s) => s && s.sets !== 0 && !s.separate ? GolfLabDose.loadNotes(r.drill.id, s, history(), today).map(x => '<p class="body spaced load-note" role="note"><strong>' + esc(x) + "</strong></p>").join("") : "";
  // 영상 하나, 방법 하나, 팁 하나를 골퍼에 맞춰 고르고 날마다 다음 편으로 넘깁니다. 하루 안에서는 바뀌지 않습니다.
  // 90타 이상은 기본편, 80타 미만과 선수는 심화편. 80대는 그 항목에서 타수를 많이 잃으면 기본편, 아니면 심화편입니다.
  const drillLoss = { "putt-distance": "putting", "putt-aim": "putting", "iron-strike": "green", "iron-target": "green", "short-distance": "green", "short-contact": "green", "long-aim": "penalty", "long-timing": "penalty" };
  function isWeak(r) {
    const recent = T.recentRounds(db.rounds.filter(x => x.holes.length === 18 && x.holes.every(Boolean)), 5);
    if (!recent.length) return true;
    const mind = { "mental-reset": "confidence", "mental-focus": "focus", "routine-breath": "tension" }[r.drill.family || r.drill.id];
    if (mind) { const v = recent.map(x => rating10(x, mind)).filter(Number.isFinite); return !v.length || v.reduce((a, b) => a + b, 0) / v.length < 3.5; }
    const key = drillLoss[r.drill.family || r.drill.id];
    return !key || loss10(recent)[0]?.key === key;
  }
  function guideFor(r) {
    const x = globalThis.GolfLabContent?.guides?.[r.drill.id] || {}, lessons = globalThis.GOLFLAB_LESSONS || {};
    const tier = r.audience === "선수" || D.eliteLevels.includes(r.level) || r.level === "78~79타" ? 2 : r.level === "80대" ? 1 : 0;
    const weak = isWeak(r), day = Math.floor(Date.parse(today + "T00:00:00Z") / 864e5);
    const deepList = (x.deep || []).filter(g => lessons["심화 " + g.lecture]), basicList = (x.basic || []).filter(g => lessons[g.lecture]);
    const deep = deepList.length > 0 && (!basicList.length || tier === 2 || tier === 1 && !weak), list = deep ? deepList : basicList, g = list[day % (list.length || 1)] || {};
    const spare = basicList[day % (basicList.length || 1)] || {};
    return { deep, tier, weak, ...g, tip: (tier && g.pro) || g.tip || spare.tip || x.tip || r.drill.purpose, way: x.levels?.[tier] || "" };
  }
  function videoPart(g, drillId) {
    if (!g.lecture) return '<p class="small spaced">' + esc(globalThis.GolfLabContent?.holds[drillId] || "아래 방법대로 연습하세요.") + "</p>";
    const name = (g.deep ? D.class101.deep : D.class101.lectures)[g.lecture];
    return '<section class="part11 video11" id="materials"><h3>영상</h3><strong class="name11">' + esc(name) + "</strong>"
      + (g.gist ? "<p>" + esc(g.gist) + "</p>" : "") + coachPlayer(g.lecture, "영상 보기", g.deep) + "</section>";
  }
  // 이번 라운드에서 신경 쓸 한 가지. 연습할 때 챙길 점과 나눠 보여 줍니다.
  const roundTip = id => { const x = globalThis.GolfLabRound?.tips?.[id]; return x ? '<section class="part11 tip11"><h3>라운드 팁</h3><p>' + esc(x) + '</p></section>' : ''; };
  const gearNote = id => { const x = globalThis.GolfLabContent?.gear?.[id]; return x ? '<p class="small">준비물 · ' + esc(x) + '</p>' : ''; };
  function doseView(drillId, audience) {
    const x = globalThis.GolfLabDose?.doseFor(drillId, audience);
    if (!x) return "";
    const head = '<div id="dose"><div class="between"><h3>연습량</h3>' + (x.draft ? '<span class="tag">기획 초안 · 승인 전</span>' : "") + "</div>";
    if (x.hold) return head + '<p class="body">' + esc(x.hold) + "</p></div>";
    return head + '<div class="scorebig">' + esc(x.text) + '</div><p class="body">' + (x.rest ? "세트 사이 " + x.rest + "분 쉬기 · " : "") + "일주일에 " + x.weekly + "번 · " + x.weeks + '주</p><p class="small">' + esc(x.skip) + "</p><details class=\"unfold\"><summary>연습량을 바꾸는 때</summary><ul class=\"plain-list\">" + x.rules.map(y => "<li>" + esc(y) + "</li>").join("") + "</ul></details></div>";
  }
  // 연습 자료는 라운드 수와 관계없이 볼 수 있습니다. 읽거나 영상을 열어도 훈련 선택·입력은 유지합니다.
  const libraryKinds = {class101: "강의 영상", deep: "심화편", episode: "짧은 영상", book: "교재", drill: "연습법"};
  const kindOpen = k => k === "deep" ? hasDeep() : k === "class101" ? hasBasic() : true;
  const firstKind = () => Object.keys(libraryKinds).find(kindOpen);
  let libraryKind = "";
  function openLibrary(kind = firstKind()) {
    if (!Object.hasOwn(libraryKinds, kind) || !kindOpen(kind)) return;
    libraryKind = kind;
    navigate("training", "연습 자료");
    $("#kind-" + kind)?.focus({ preventScroll: true });
  }
  const hasDeep = () => Object.keys(globalThis.GOLFLAB_LESSONS || {}).some(k => k.startsWith("심화 "));
  const hasBasic = () => Object.keys(globalThis.GOLFLAB_LESSONS || {}).some(k => /^\d/.test(k));
  function libraryLink() {
    if (pain || !globalThis.GolfLabContent?.catalogue) return "";
    return '<button class="library-shortcut" onclick="TrainingUI.openLibrary()">'
      + '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M10 8L16 12L10 16Z" fill="currentColor"/></svg>'
      + '<span>영상 · 강의 · 교재 · 연습법</span><strong>모두 보기</strong></button>';
  }
  function player(x) {
    return '<div class="video-box"><iframe src="https://www.youtube-nocookie.com/embed/' + x.youtube + '?playsinline=1&rel=0" title="' + esc(x.title) + '" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
  }
  function youtubeLink(x) {
    return '<a class="material-link" href="https://www.youtube.com/watch?v=' + x.youtube + '" target="_blank" rel="noopener">유튜브에서 열기</a>';
  }
  // Only request media on a user gesture. The player never changes the selected drill or its score.
  const playMark='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M10 7L17 12L10 17Z" fill="var(--paper)"/></svg>';
  function coachPlayer(key, label="강의 영상 보기", deep=false) {
    // GOLFLAB_LESSONS 는 비공개 점검 화면에서만 넣는 영상 주소입니다. 저장소에는 주소를 두지 않습니다.
    const link=globalThis.GOLFLAB_LESSONS?.[deep?"심화 "+key:key];
    if(link?.endsWith(".mp4"))return playButton(key,label,deep);
    if(link)return '<div class="coach-lesson"><a class="coach-open" href="'+esc(link)+'" target="_blank" rel="noopener">'+playMark+'<span>'+esc(label)+'</span></a></div>';
    const name=D.class101.lectures[key];
    return name&&!deep?'<p class="small spaced">이 영상은 준비하고 있어요.</p>':"";
  }
  function playButton(key,label,deep){
    return '<div class="coach-lesson"><button type="button" class="coach-open" data-lecture="'+key+'"'+(deep?' data-deep="1"':'')+' aria-expanded="false" onclick="TrainingUI.playCoach(this)">'
      +playMark+'<span>'+esc(label)+'</span></button><div class="coach-stage"></div></div>';
  }
  function closeCoach(){
    const active=document.querySelector('.coach-open[aria-expanded="true"]');
    if(!active)return;
    active.setAttribute('aria-expanded','false');
    active.querySelector('span').textContent=active.dataset.before;
    const stage=active.nextElementSibling;
    stage.querySelector('video')?.pause();
    stage.replaceChildren();
  }
  function playCoach(button){
    const key=button.dataset.lecture,deep=button.dataset.deep==='1',link=globalThis.GOLFLAB_LESSONS?.[deep?"심화 "+key:key];
    if(!link?.endsWith(".mp4")&&(deep||!lectureKeys.has(key)))return;
    const closing=button.getAttribute('aria-expanded')==='true';
    closeCoach();
    if(closing)return;
    const previous=document.querySelector('.lesson-body button[aria-expanded="true"]');
    if(previous?.id?.startsWith('play-'))toggleLesson(previous.id.slice(5),true);
    button.dataset.before=button.querySelector('span').textContent;
    button.querySelector('span').textContent="영상 닫기";
    button.setAttribute('aria-expanded','true');
    const stage=button.nextElementSibling;
    const video=document.createElement('video');
    video.controls=true;
    video.playsInline=true;
    video.preload="metadata";
    video.setAttribute('aria-label', (deep?D.class101.deep:D.class101.lectures)[key]);
    video.setAttribute('controlsList','nodownload');
    const info=document.createElement("p");
    info.setAttribute("role","status");
    info.textContent="영상을 불러오는 중이에요.";
    const message=t=>{info.textContent=t;info.hidden=!t};
    video.oncanplay=video.onplaying=()=>message("");
    video.onerror=()=>message("재생할 수 없어요. 연결을 확인하고 영상을 닫았다가 다시 열어 주세요.");
    stage.replaceChildren(video,info);
    GolfLabMedia.url(link).then(src=>{if(!video.isConnected)return;video.src=src;return video.play()}).catch(e=>message(e?.name==='NotAllowedError'?"화면의 재생 버튼을 눌러 주세요.":"재생할 수 없어요. 연결을 확인하고 영상을 닫았다가 다시 열어 주세요."));
    const parent=button.closest('details');
    if(parent)parent.ontoggle=()=>{if(!parent.open&&button.getAttribute('aria-expanded')==='true')closeCoach()};
    video.scrollIntoView?.({block:"nearest"});
  }
  const lectureKeys=new Set(Object.values(globalThis.GolfLabContent?.links||{}).flat()
    .filter(x=>x.type==="class101"&&/^\d+-\d+$/.test(x.lecture)).map(x=>x.lecture));
  function toggleLesson(id, close = false) {
    const x = globalThis.GolfLabContent?.episodes.find(e => e.id === id);
    if (pain || !x) return;
    const el = $("#lesson-" + id), button = $("#play-" + id);
    if (!el || !button) return;
    const active = button.getAttribute("aria-expanded") === "true";
    if (!active && close) return;
    if (!active) {
      closeCoach();
      for (const e of GolfLabContent.episodes) if (e.id !== id) toggleLesson(e.id, true);
    }
    el.innerHTML = active ? "" : player(x);
    button.setAttribute("aria-expanded", String(!active));
    button.textContent = active ? "영상 보기" : "영상 닫기";
  }
  function libraryItem(x, i) {
    const drill = x.drills[0], isVideo = x.type === "episode", isDrill = x.type === "drill";
    const area = areaLabel(drill.area);
    let title = x.title, tag = area, content = "";
    if (isVideo) {
      tag = "60초 골프 신경과학 " + x.no + "편 · " + area;
      content = '<button class="btn full" id="play-' + x.id + '" onclick="TrainingUI.toggleLesson(\'' + x.id + '\')" aria-controls="lesson-' + x.id + '" aria-expanded="false">영상 보기</button>'
        + '<div id="lesson-' + x.id + '"></div>' + youtubeLink(x);
    } else if (x.type === "class101") {
      tag = x.lecture + "강 · " + area;
      content = coachPlayer(x.lecture);
    } else if (x.type === "deep") {
      tag = x.lecture + "강 · " + area;
      title = D.class101.deep[x.lecture];
      content = coachPlayer(x.lecture, "영상 보기", true);
    } else if (x.type === "book") {
      tag = x.book + " · " + x.page + (x.unit || "쪽");
      title = (x.lesson ? x.lesson + "회차 · " : "") + drill.name;
      if (x.book.includes("코치용") && x.tip.includes(":")) title = x.tip.split(":")[0] + " 점검";
    } else {
      content = gearNote(drill.id) + '<ol class="plain-list">' + drill.steps.map(s => "<li>" + esc(s) + "</li>").join("") + "</ol>" + roundTip(drill.id);
    }
    const close = isVideo ? ' ontoggle="if (!this.open) TrainingUI.toggleLesson(\'' + x.id + '\',true)"' : "";
    const actions = x.drills.map(d => btn(isDrill ? "이 연습 시작하기" : "연습하기 · " + esc(d.name), "TrainingUI.openDrill('" + d.id + "')", "secondary full")).join("");
    return '<details class="lesson-row"' + (i === 0 ? " open" : "") + close + '><summary><span><small>' + esc(tag)
      + "</small>" + esc(title) + '</span></summary><div class="lesson-body"><p>' + (x.gist ? esc(x.gist) + '</p><p>' : '') + esc(x.tip)
      + '</p>' + content + '<div class="lesson-actions">' + actions + "</div></div></details>";
  }
  // 연습법은 많아서 영역으로 나눠 봅니다.
  let drillArea = "";
  function setDrillArea(v) { drillArea = D.areas.includes(v) ? v : ""; render(); }
  const areaFilter = () => '<div class="lesson-filters area-filters" role="group" aria-label="연습 영역">' + ["", ...D.areas].map(a =>
    '<button type="button" aria-pressed="' + (a === drillArea) + '" onclick="TrainingUI.setDrillArea(\'' + a + '\')">' + esc(a ? areaLabel(a) : "전체") + '</button>').join("") + '</div>';
  // 적는 훈련은 연습장 시간에 넣지 않고 집에서 할 것으로 하루 하나씩 보여 줍니다.
  function homework() {
    const all = D.drills.filter(d => d.kind === "N"), seen = d => history().filter(x => x.drillId === d.id && x.date < today).at(-1)?.date || "";
    const day = Math.floor(Date.parse(today + "T00:00:00Z") / 864e5);
    const d = all.map((x, i) => ({ x, at: (i - day % all.length + all.length) % all.length, seen: seen(x) })).sort((a, b) => a.seen < b.seen ? -1 : a.seen > b.seen ? 1 : a.at - b.at)[0]?.x;
    return d ? card('<small>오늘의 멘탈 노트 · 집에서 3분</small><h3>' + esc(d.name) + '</h3><p class="body">' + esc(d.purpose) + '</p>' + btn("노트 쓰기", "TrainingUI.openDrill('" + d.id + "')", "full secondary"), "homework") : "";
  }
  function libraryView() {
    if (pain) return todayView();
    const C = globalThis.GolfLabContent;
    if (!C?.catalogue) return card('<p class="body">자료를 불러오지 못했어요. 화면을 새로고침해 주세요.</p>');
    if (!libraryKind || !kindOpen(libraryKind)) libraryKind = firstKind();
    const groups = C.catalogue(D.drills);
    const headings = {episode:"짧은 레슨 영상", class101:"유충경 프로의 레슨", deep:"유충경 프로의 심화편", book:"교재에서 뽑은 연습 팁", drill:"따라 하는 연습법"};
    const filters = Object.entries(libraryKinds).filter(([key]) => kindOpen(key)).map(([key,label]) =>
      '<button type="button" id="kind-' + key + '" aria-pressed="' + (key === libraryKind) + '" onclick="TrainingUI.openLibrary(\'' + key + '\')">' + label + '</button>').join("");
    const lessons = globalThis.GOLFLAB_LESSONS || {}, rows = groups[libraryKind].filter(x => x.type !== "deep" || lessons["심화 " + x.lecture]).filter(x => x.type !== "class101" || lessons[x.lecture]).filter(x => x.type !== "drill" || !drillArea || x.drills[0].area === drillArea);
    return '<section class="lesson-library"><div class="lesson-filters" role="group" aria-label="자료 종류">' + filters
      + '</div>' + (libraryKind === "drill" ? areaFilter() : "") + '<div class="between"><h2>' + headings[libraryKind] + '</h2><small>' + rows.length + (["episode","class101","deep"].includes(libraryKind) ? "편" : "개")
      + '</small></div><div class="lesson-list">' + rows.map(libraryItem).join("") + "</div></section>";
  }
  function pendingId() { return success === null ? null : current().drill?.id; }
  function roundAdded(previousId) {
    // 저장 전 훈련이 있으면 해당 과제와 횟수를 보존한다.
    if (success !== null && previousId) { practiceFocus="";taskIndex=0;swapIndex=-1;drillPick = previousId; return; }
    practiceFocus="";taskIndex=0;swapIndex=-1;areaPick = "자동"; drillPick = null; answer = null; reset();
  }
  function dueLink() {
    const list = due();
    if (pain || !list.length) return "";
    return '<div class="recheck">' + fold('다시 잴 훈련 · ' + list.length + '개', list.map(x => {
      const d = D.drills.find(d => d.id === x.drillId);
      return btn(esc(d.name) + " 다시 재기", "TrainingUI.openDrill('" + d.id + "')", "secondary full");
    }).join("")) + "</div>";
  }
  function openDrill(id) {
    if (pain || !D.drills.some(d => d.id === id)) return;
    if (success !== null && current().drill?.id === id) {
      navigate("training", "오늘의 훈련");
      return;
    }
    if (success !== null && !window.confirm("저장하지 않은 성공 횟수가 있습니다. 다른 훈련으로 바꿀까요?")) return;
    practiceFocus="";taskIndex=0;swapIndex=-1;areaPick = "자동"; answer = null; drillPick = id; reset();
    navigate("training", "오늘의 훈련");
  }
  // 기존 손실 순위를 따른다. 원인이 불명확한 초과타로 임의의 과제를 만들지 않는다.
  function alternatives() {
    if (pain) return "";
    const summary = T.analyze(db.rounds);
    if (summary.holes < T.RULES.minHoles) return "";
    const active = current().drill?.id;
    const other = T.signals(summary).filter(x => x.drill && x.drill !== active).slice(0, 2);
    if (!other.length) return "";
    return fold("다른 추천 훈련 · " + other.length + "개", other.map(x => {
      const d = D.drills.find(d => d.id === x.drill);
      return '<div class="extra-material"><small>' + esc(x.reason) + "</small>" + btn(esc(d.name), "TrainingUI.openDrill('" + d.id + "')", "secondary full") + "</div>";
    }).join(""));
  }
  function dueView() {
    const list = due();
    return list.length ? section("다시 잴 훈련", card(list.map(x => line(esc(D.drills.find(d => d.id === x.drillId).name), btn("다시 재기", "TrainingUI.retest('" + x.drillId + "')", "smallbtn secondary"), "지난 결과 " + Number(x.success) + "/" + Number(x.tries) + "번")).join(""))) : "";
  }
  function historyView() {
    const list = history().filter(Boolean).slice(-10).reverse();
    return fold("훈련 기록"+(list.length?" · 최근 "+list.length+"개":""), card(list.length ? list.map(x => { const d = D.drills.find(y => y.id === x.drillId); return line(esc(d ? d.name : areaLabel(x.area)), "<strong>" + (d ? Number(x.success) + "/" + Number(x.tries) : Number(x.minutes) + "분") + "</strong>", esc(x.date)); }).join("") : noData("결과를 저장하면 여기에 쌓입니다.")));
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
  function startYips() { openDrill("yips-4r"); }
  function yipsView() {
    const short = ["전혀", "드물게", "자주", "거의 항상"];
    return yipsResult() + card('<h2>샷할 때 내 느낌 · 12문항</h2><p class="body spaced">' + esc(D.yips.period) + '</p><p class="small spaced">' + D.yips.scale.map((x, i) => short[i] + ": " + esc(x)).join("<br>") + "</p>" + D.yips.items.map((q, i) => '<div class="field yips-q"><p id="yq' + i + '" class="body"><strong>' + (i + 1) + ". " + esc(q.text) + '</strong></p><div class="seg" role="group" aria-labelledby="yq' + i + '">' + short.map((x, n) => '<button aria-pressed="' + (yipsAnswers[i] === n) + '" class="choice ' + (yipsAnswers[i] === n ? "active" : "") + '" onclick="TrainingUI.setYips(' + i + "," + n + ')">' + x + "</button>").join("") + "</div></div>").join("") + btn("결과 보기", "TrainingUI.saveYips()", "full") + '<p class="small spaced">' + esc(D.yips.disclaimer) + "</p>");
  }

  // 분석 화면의 목표
  function goalsView() {
    const show = (v, u) => v === null ? "—" : (Math.round(v * 10) / 10) + u;
    return section("다음 목표", '<div class="metric-grid goal-grid">' + T.analysisGoals(db.rounds, golfer()?.level ?? null, golfer()).map(x => '<div class="metric"><small>' + x.name + (x.name === "쓰리 퍼팅" ? " (줄이기)" : "") + "</small><strong>" + show(x.goal, x.unit) + '</strong><div class="tiny">' + (x.average === null ? "기록 없음" : "내 평균 " + show(x.average, x.unit)) + (x.source === "level" ? " · 해외 골퍼 평균" : "") + "</div></div>").join("") + '</div><p class="small spaced">파온과 쓰리 퍼팅은 라운드당 개수입니다. 목표는 분석 기간과 관계없이 최근 5라운드로 정하며, 3라운드부터 내 평균에 맞춰 올립니다.</p>', level() ? '<span class="tag">' + esc(level()) + "</span>" : "");
  }
  function modeChanged() { practiceFocus="";taskIndex=0;swapIndex=-1;libraryKind = ""; areaPick = "자동"; drillPick = null;  answer = null; pain = false; form = null; yipsAnswers = Array(12).fill(null); reset(); }
  return { playerLevel: level, needsStart, startView, setDetail, setFeel, saveDetail, keepEntry, restoreEntry, startFocus, chooseTask, changeTime, coachPlayer, playCoach, libraryLink, openLibrary, libraryView, toggleLesson, taskInfo, pendingId, roundAdded, dueLink, alternatives, openDrill, stepSuccess, registerCard, registerForm, openRegister, setGender, setTee, setScore, setDifficulty, addRound, saveRegister, chooseLevel, start, setArea, setAnswer, setPain, retest, setSuccess, saveResult, goHarder, todayView, setYips, saveYips, startYips, yipsView, goalsView, modeChanged, tees: () => Object.keys(D.registration.tees[golfer()?.gender ?? "남자"]), defaultTee: () => golfer()?.tee ?? "화이트", setDrillArea };
})();
