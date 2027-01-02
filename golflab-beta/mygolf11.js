"use strict";
// 내 골프 화면과 음영 그래프. app.js의 공용 함수(measured, loss10, card, btn 등)를 실행 시점에 사용합니다.
// 색의 뜻은 화면 전체에서 같습니다: 초록 = 좋아짐·선택, 산호 = 잃은 타수·나빠짐, 모래 = 목표.
const areas11 = [
  { name: '티샷', note: '페어웨이', key: 'r0' }, { name: '아이언', note: '파온', key: 'r1' },
  { name: '숏게임', note: '세이브', key: 'r2' }, { name: '퍼팅', note: '원퍼트', key: 'r3' }, { name: '마음', note: '5점 만점', key: 'mind' }
];
const lossShort11 = { penalty: '벌타', putting: '쓰리 퍼팅', green: '파온 미스', other: '그 밖의 샷' };
// 라운드마다 생기는 작은 흔들림을 좋아짐·나빠짐으로 읽지 않도록 이보다 작은 차이는 '비슷'으로 둔다. 통계 기준이 아닌 화면 표시 기준.
const band11 = key => key === 'mind' ? .5 : 5;
// 꺾이는 곳을 부드럽게 잇되 기록에 없는 높낮이를 만들지 않는다(단조 3차 곡선).
function curve11(pts) {
  const n = pts.length;
  if (n < 2) return n ? 'M' + pts[0].join(' ') : '';
  const d = [], m = [], f = v => +v.toFixed(2);
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) {
    const a = d[i - 1] ?? d[i], b = d[i] ?? d[i - 1];
    m.push(i && i < n - 1 && a * b > 0 ? 2 * a * b / (a + b) : i && i < n - 1 ? 0 : (a + b) / 2);
  }
  return pts.reduce((s, [x, y], i) => {
    if (!i) return 'M' + f(x) + ' ' + f(y);
    const [px, py] = pts[i - 1], h = (x - px) / 3;
    return s + ' C' + [px + h, py + h * m[i - 1], x - h, y - h * m[i], x, y].map(f).join(' ');
  }, '');
}
const mind11 = v => { const a = ['focus', 'tension', 'confidence'].map(k => v[k]).filter(Number.isFinite); return a.length ? avg(a) : null; };
function state11(rounds) {
  const all = GolfLabTraining.recentRounds(rounds.filter(r => r.holes.every(Boolean)), 0);
  const now = all.slice(-5), before = all.slice(-10, -5), a = measured(now), b = before.length === 5 ? measured(before) : {};
  const value = (v, k) => k === 'mind' ? mind11(v) : v[k];
  return {
    all, now, score: a.score, was: b.score,
    areas: areas11.map(x => {
      const v = value(a, x.key), p = value(b, x.key), top = x.key === 'mind' ? 5 : 100;
      const diff = Number.isFinite(v) && Number.isFinite(p) ? Math.round((v - p) * 10) / 10 : null;
      return { ...x, v, diff, fill: Number.isFinite(v) ? Math.max(2, Math.min(100, v / top * 100)) : 0, trend: diff === null ? '' : Math.abs(diff) < band11(x.key) ? 'same' : diff > 0 ? 'up' : 'down' };
    })
  };
}
function heroChart11(rounds, goal) {
  const rows = rounds.slice(-10), v = rows.map(r => r.holes.reduce((n, h) => n + h.strokes, 0)), n = v.length;
  const lo = Math.min(...v, goal) - 1, hi = Math.max(...v, goal) + 1, x = i => n === 1 ? 170 : 14 + 312 * i / (n - 1), y = s => 14 + 92 * (hi - s) / (hi - lo);
  const pts = v.map((s, i) => [x(i), y(s)]), line = curve11(pts), last = pts.at(-1), g = y(goal);
  const below = last[1] < 34;
  return '<svg class="hero-chart" viewBox="0 0 340 128" role="img" aria-label="최근 ' + n + '라운드 스코어 ' + v.join(', ') + '타. 목표 ' + goal + '타">'
    + '<defs><linearGradient id="heroShade" x2="0" y2="1"><stop stop-color="var(--up)" stop-opacity=".42"/><stop offset=".55" stop-color="var(--up)" stop-opacity=".12"/><stop offset="1" stop-color="var(--up)" stop-opacity="0"/></linearGradient></defs>'
    + (n > 1 ? '<path d="' + line + ' V122 H' + x(0) + ' Z" fill="url(#heroShade)"/>' : '')
    + '<path class="goal-line" d="M0 ' + g.toFixed(1) + 'H340"/><path class="glow" d="' + line + '"/><path class="trace" d="' + line + '"/>'
    + pts.slice(0, -1).map(p => '<circle class="past" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="2.4"/>').join('')
    + '<circle class="halo" cx="' + last[0] + '" cy="' + last[1].toFixed(1) + '" r="9"/><circle class="now" cx="' + last[0] + '" cy="' + last[1].toFixed(1) + '" r="4.5"/>'
    + '<text class="now-label" x="' + (last[0] + 6) + '" y="' + (last[1] + (below ? 25 : -14)).toFixed(1) + '" text-anchor="end">' + v.at(-1) + '</text>'
    + '<text class="goal-label" x="2" y="' + (g > 112 ? g - 6 : g + 15).toFixed(1) + '">목표 ' + goal + '</text></svg>';
}
function areaMeters11(s) {
  const text = x => !Number.isFinite(x.v) ? '—' : x.key === 'mind' ? fmt(x.v) : String(Math.round(x.v));
  const word = { up: '좋아짐', down: '나빠짐', same: '차이, 비슷함', '': '' }, mark = { up: '▲', down: '▼' };
  return '<div class="meters11">' + s.areas.map(x => {
    const unit = x.key === 'mind' ? '점' : '%', go = x.key === 'mind' ? "navigate('analysis','멘탈·루틴')" : "chooseMetric('" + x.key + "',true)";
    const label = x.name + ' ' + x.note + ' ' + (Number.isFinite(x.v) ? text(x) + unit : '기록 없음') + (x.diff === null ? '' : ', 이전 5라운드보다 ' + Math.abs(x.diff) + unit + ' ' + word[x.trend]);
    return '<button type="button" class="meter11 ' + x.trend + '" aria-label="' + label + '" onclick="' + go + '"><span class="tube"><i style="height:' + x.fill.toFixed(0) + '%"></i></span>'
      + '<strong>' + text(x) + (Number.isFinite(x.v) ? '<small>' + unit + '</small>' : '') + '</strong><b>' + x.name + '</b><em>' + x.note + '</em>'
      + (x.diff === null ? '' : '<span class="move">' + (x.trend === 'same' ? '비슷' : mark[x.trend] + ' ' + (x.key === 'mind' ? fmt(Math.abs(x.diff)) : Math.round(Math.abs(x.diff)))) + '</span>') + '</button>';
  }).join('') + '</div>';
}
function hero11(s, registered) {
  if (!s.now.length) return homeFocus(stats([]), {}, registered);
  const gap = Math.round((s.score - db.goal) * 10) / 10, d = Number.isFinite(s.was) ? Math.round((s.score - s.was) * 10) / 10 : null;
  const move = d === null ? '' : '<span class="pill11 ' + (Math.abs(d) < .5 ? '' : d < 0 ? 'up' : 'down') + '">' + (Math.abs(d) < .5 ? '이전과 비슷해요' : fmt(Math.abs(d)) + '타 ' + (d < 0 ? '줄었어요' : '늘었어요')) + '</span>';
  return '<section class="hero11"><button type="button" class="hero-top11" onclick="chooseMetric(\'score\',true)" aria-label="평균 스코어 분석 보기"><span>평균 스코어<small>최근 ' + s.now.length + '라운드</small></span>'
    + '<span class="goal11">목표 ' + db.goal + '타<small>' + (gap > 0 ? fmt(gap) + '타 남았어요' : '달성했어요') + '</small></span></button>'
    + '<div class="score11"><strong>' + fmt(s.score) + '</strong>' + move + '</div>' + heroChart11(s.all, db.goal) + '</section>';
}
function tiles11(done) {
  const d = db.draft, top = loss10(chosenRounds('최근 5회'))[0];
  const list = [
    ['analysis', 'chart', '분석', top ? '1순위 ' + lossShort11[top.key] : db.rounds.length ? '파보다 더 친 홀 없음' : '첫 라운드를 기다려요', "navigate('analysis','요약')"],
    ['record', 'flag', '기록', done === 18 ? '18홀 완료, 마무리하기' : done ? done + '/18홀 이어서 쓰기' : '새 라운드 시작', "navigate('record')"],
    ['training', 'target', '훈련', db.training.minutes + '분 맞춤 연습', "navigate('training','오늘의 훈련')"],
    ['wind', 'wind', '바람', d.course ? d.course + (d.time ? ' ' + d.time : '') : '홀별 바람 보기', "navigate('wind')"]
  ];
  return '<div class="tiles11">' + list.map(([k, i, name, sub, go]) => '<button type="button" class="tile11 tile-' + k + '" onclick="' + go + '">' + icon(i) + '<strong>' + name + '</strong><small>' + esc(sub) + '</small></button>').join('') + '</div>';
}
function homeWhy11(t) {
  const top = loss10(chosenRounds('최근 5회'))[0];
  return top ? '<p class="why11">가장 많이 잃은 곳<br><span class="loss-name">' + top.label + '</span> 라운드당 ' + fmt(top.value) + '타</p>' : '<p class="why11">' + esc(t.reason) + '</p>';
}
function home11() {
  if (TrainingUI.needsStart()) return TrainingUI.startView();
  const s = state11(db.rounds), registered = registeredScores(), done = db.draft.holes.filter(Boolean).length;
  return '<div class="topline home-title"><h1>내 골프</h1>' + btn(done ? '라운드 이어가기' : '라운드 기록', "navigate('record')", 'smallbtn secondary') + '</div>'
    + (!s.now.length ? TrainingUI.registerCard() : '')
    + hero11(s, registered)
    + (s.now.length ? '<section class="state11"><div class="head11"><h2>경기력 상태</h2><small>' + (s.areas.some(x => x.diff !== null) ? '이전 5라운드와 비교' : '최근 ' + s.now.length + '라운드') + '</small></div>' + areaMeters11(s) + '</section>' : '')
    + '<div class="home-task">' + solutionCard(taskInfo(), true) + '</div>' + TrainingUI.dueLink() + RecallUI.homeCard() + tiles11(done);
}
// 잃은 타수 막대. 가장 긴 막대만 산호색으로 강조한다.
function lossBars11(rows) {
  const losses = loss10(rows), max = losses[0]?.value || 1;
  return losses.map((x, i) => '<button class="rank10 bar11' + (i ? '' : ' top') + '" onclick="chooseMetric(\'' + x.key + '\',true)"><span>' + x.label + '</span><strong>' + fmt(x.value) + '타</strong><i><u style="width:' + (x.value / max * 100).toFixed(0) + '%"></u></i></button>').join('');
}
function analysis11(registered) {
  const groups = chartGroups(), scoped = groups.flatMap(g => g.rows), all = measured(scoped), recent = chosenRounds('최근 5회'), top = loss10(recent)[0];
  const labels = ['평균 스코어', '페어웨이', '파온율', '세이브율', '원퍼트율', '굿롤률', '루틴 수행률'];
  const chips = measures.slice(0, 7).map((m, i) => '<button onclick="chooseMetric(\'' + m.key + '\')" aria-label="' + m.name + ' ' + measureText(m, all[m.key]) + '" aria-pressed="' + (m.key === metric) + '"><span>' + labels[i] + '</span><b>' + measureText(m, all[m.key]) + '</b></button>').join('');
  const history = scoped.slice().reverse().map(r => line(esc(r.course || '골프장 미입력'), '<strong class="num">' + sum10(r.holes, x => x.strokes) + '타</strong>', esc(r.date))).join('');
  return '<section class="focus-plot" aria-label="경기력 변화">' + plotBody(groups) + '</section><div class="strip11" role="group" aria-label="주요 지표 · 선택 기간 ' + scoped.length + '라운드"><div class="metrics10">' + chips + '</div></div>' + paceSwitch()
    + '<div class="two"><div>' + rank10(recent) + '</div><div>' + solutionCard(taskInfo()) + '</div></div>'
    + '<div class="links11">' + btn('거리별 원퍼트율과 버디 트라이 존', "navigate('analysis','퍼팅')", 'full secondary') + btn('목표까지 줄일 타수 보기', "navigate('analysis','목표·리포트')", 'full secondary') + '</div>'
    + fold('라운드 기록', history + registrationSummary(registered, scoped.length));
}
// 가로로 넘기는 줄에서 지금 고른 항목이 보이게 한다.
function alignStrips11() {
  for (const q of ['.strip11 [aria-pressed="true"]', '.page-record .hole-btn.active', '.yard-grid:not(.yard-atlas) [aria-pressed="true"]']) {
    const el = document.querySelector(q), box = q[1] === 's' ? el?.closest('.strip11') : el?.parentElement;
    if (box?.scrollWidth > box?.clientWidth) box.scrollLeft = el.offsetLeft - box.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
  }
}
