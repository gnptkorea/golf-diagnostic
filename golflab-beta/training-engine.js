// 골프랩 훈련 추천 엔진 (GL-EDU). 화면과 저장을 직접 다루지 않는 순수 함수 모음입니다.
(function (root) {
"use strict";
const data = root.GolfLabTrainingData || (typeof require === "function" ? require("./training-data.js") : null);
if (!data) throw new Error("training-data.js를 먼저 불러와야 합니다.");
// 아래 기준값은 모두 제안값입니다. 바꿀 때는 이곳만 고칩니다.
const RULES = { recentRounds: 5, minHoles: 18, minCompare: 5, sideShare: 0.6, sideMin: 6, routineMin: 9, routineMiss: 0.3, retestDays: 7, sameBand: 2, avgSessions: 3, minGoalRounds: 3 };
const byId = new Map(data.drills.map(d => [d.id, d]));
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const validDate = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;
const addDays = (v, n) => { const d = new Date(v + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// 한 홀에서 파보다 더 친 타수를 겹치지 않게 나눕니다. 세 값의 합은 언제나 초과 타수와 같습니다.
function splitHole(h) {
  const over = Math.max(0, h.strokes - h.par), penalty = Math.min(over, h.penalty || 0), putting = Math.min(over - penalty, Math.max(0, h.putts - 2));
  return { over, penalty, putting, other: over - penalty - putting };
}
// 날짜순으로 정렬한 최근 라운드. 같은 날짜는 저장한 순서를 지킵니다. 화면도 이 함수를 씁니다.
const byDate = rounds => [...(rounds || [])].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const recentRounds = (rounds, n = RULES.recentRounds) => { const all = byDate(rounds).filter(r => r.holes.some(Boolean)); return n ? all.slice(-n) : all; };
const analyze = rounds => summarize(recentRounds(rounds));
// 실제로 친 순서의 홀. 스타트 홀이 없으면 1번부터입니다. 마지막 홀과 첫 홀은 이어지지 않습니다.
const playOrder = r => { const from = int(r.startHole, 1, 18) ? r.startHole - 1 : 0; return [...r.holes.slice(from), ...r.holes.slice(0, from)]; };
function summarize(recent) {
  const s = { rounds: recent.length, holes: 0, over: 0, penalty: 0, putting: 0, other: 0, penaltyHoles: 0, threePutts: 0, missedGreens: 0, tee: { left: 0, center: 0, right: 0 }, routine: { done: 0, missed: 0 }, afterMiss: { holes: 0, over: 0 }, afterOther: { holes: 0, over: 0 } };
  for (const r of recent) { const order = playOrder(r); order.forEach((h, i) => {
    if (!h) return;
    const x = splitHole(h);
    s.holes++; s.over += x.over; s.penalty += x.penalty; s.putting += x.putting; s.other += x.other;
    if (h.penalty > 0) s.penaltyHoles++;
    if (h.putts >= 3) s.threePutts++;
    if (h.strokes - h.putts > h.par - 2) s.missedGreens++;
    if (h.par > 3) { if (h.tee === "좌") s.tee.left++; else if (h.tee === "우") s.tee.right++; else if (h.tee === "페어웨이") s.tee.center++; }
    if (h.routine === "완료") s.routine.done++; else if (h.routine === "미완료") s.routine.missed++;
    const prev = i > 0 ? order[i - 1] : null;
    if (prev) { const t = prev.strokes - prev.par >= 2 ? s.afterMiss : s.afterOther; t.holes++; t.over += h.strokes - h.par; }
  }); }
  return s;
}
// 손실 순위. 오늘, 분석, 추천이 함께 씁니다. 타수가 같으면 벌타, 쓰리 퍼팅, 파온 미스와 그 밖의 샷 순서입니다.
const rankLosses = s => [{ key: "penalty", n: "벌타", total: s.penalty }, { key: "putting", n: "쓰리 퍼팅", total: s.putting }, { key: "other", n: "파온 미스와 그 밖의 샷", total: s.other }].sort((a, b) => b.total - a.total);
const lossesFor = rounds => rankLosses(summarize(rounds)).map(x => ({ ...x, v: rounds.length ? x.total / rounds.length : 0 }));
// 기록에서 본 신호. loss는 라운드가 아니라 최근 기록 전체의 타수입니다.
function signals(s) {
  const out = {}, base = "최근 " + s.rounds + "라운드 " + s.holes + "홀 중 ", tee = s.tee.left + s.tee.center + s.tee.right, side = Math.max(s.tee.left, s.tee.right);
  if (s.putting > 0) out.putting = { area: "퍼팅", drill: "putt-distance", loss: s.putting, reason: base + "쓰리 퍼팅이 " + s.threePutts + "홀입니다." };
  if (s.penalty > 0) {
    const biased = tee >= RULES.sideMin && side / tee >= RULES.sideShare;
    out.penalty = { area: biased ? "롱게임" : "경기 운영", drill: biased ? "long-aim" : "course-plan", loss: s.penalty, reason: base + "벌타가 " + s.penaltyHoles + "홀입니다." + (biased ? " 티샷 " + tee + "번 중 " + side + "번이 " + (s.tee.left >= s.tee.right ? "왼쪽" : "오른쪽") + "으로 갔습니다." : "") };
  }
  if (s.other > 0) out.other = { area: null, check: true, loss: s.other, reason: base + "파온 미스 홀이 " + s.missedGreens + "홀입니다." };
  return rankLosses(s).map(x => out[x.key]).filter(Boolean);
}
const CHECK = { question: "파온 미스 홀에서 주로 어디서 타수를 잃었나요?", options: [
  { value: "iron", label: "그린을 노린 샷", area: "아이언" }, { value: "short", label: "그린 주변 샷", area: "숏게임" }, { value: "tee", label: "티샷", area: "롱게임" }, { value: "unknown", label: "잘 모르겠음", area: "경기 운영" }] };

function scoreYips(answers) {
  const items = data.yips.items;
  if (!Array.isArray(answers) || answers.length !== items.length || !answers.every(v => int(v, 0, 3))) throw new Error("12문항에 모두 답해 주세요.");
  const domains = { A: 0, B: 0, C: 0, D: 0 };
  items.forEach((q, i) => { domains[q.id[0]] += answers[i]; });
  const order = Object.keys(domains).sort((a, b) => domains[b] - domains[a]), total = answers.reduce((a, b) => a + b, 0), top = order[0];
  const pattern = domains[top] === 0 ? "NONE" : domains[top] - domains[order[1]] <= 2 ? "SPREAD" : top;
  const level = data.yips.bands.findIndex(b => total >= b.min && total <= b.max);
  return { version: "s-lite-12", total, domains, top, topName: domains[top] ? data.yips.areas[top] : null, pattern, level, path: data.yips.bands[level].path, disclaimer: data.yips.disclaimer };
}

function contentFor(drill, includeDraft) {
  if (!data.approval.contentMapping && !includeDraft) return [];
  return drill.contentIds.map(id => {
    if (id.startsWith("mg-beginner-")) { const n = Number(id.slice(-2)); return { id, source: "초보탈출 30회", title: n + "회차 " + data.beginner[n - 1], url: null }; }
    const key = id.replace("c101-", ""); return { id, source: "클래스101", title: key + " " + data.class101.lectures[key], url: data.class101.url };
  });
}
function planFor(drill, minutes, audience) {
  const extra = data.drills.find(d => d.area === drill.area && d.id !== drill.id) || byId.get("routine-order");
  if (minutes === 15 && lineFor(drill, audience).tries >= 20) return [{ name: drill.name, minutes: 5, kind: "핵심" }, { name: "결과 재기", minutes: 10, kind: "측정" }];
  if (minutes === 15) return [{ name: drill.name, minutes: 10, kind: "핵심" }, { name: "결과 재기", minutes: 5, kind: "측정" }];
  const plan = [{ name: "몸풀기", minutes: 5, kind: "준비" }, { name: drill.name, minutes: minutes === 30 ? 15 : 25, kind: "핵심" }, { name: "결과 재기", minutes: 10, kind: "측정" }];
  if (minutes >= 60) plan.push({ name: extra.name, minutes: 20, kind: "보조" });
  if (minutes >= 90) plan.push({ name: "실제 라운드처럼 클럽과 목표를 바꿔 가며 치기", minutes: 30, kind: "실전" });
  return plan;
}
function present(drill, o, extra) {
  return { status: "recommend", auto: false, level: o.level, audience: o.audience, area: drill.area, drill, condition: drill.condition[o.audience], steps: drill.steps, plan: planFor(drill, o.minutes, o.audience), goal: goalFor(drill, o.history, o.audience, o.level), contents: contentFor(drill, o.includeDraft), safety: "아프면 바로 멈추세요.", ...extra };
}
// 목표 규칙 (2026-12-27 대표 확정): 타수대별 합격선으로 시작하고, 기록이 쌓이면 본인 평균에 타수대별 비율(data.growth)을 곱해 올립니다.
// 달성하면 직전 목표에도 같은 비율 이상으로 올리고, 못 하면 올리지 않습니다. 비율은 소수로 이어 가고 화면에는 횟수로 올림합니다.
const checkLevel = v => { if (v != null && !data.levels.includes(v)) throw new Error("타수대가 올바르지 않습니다."); return v || null; };
// 골프장과 티의 차이를 뺀 스코어. 파 72, 보통 난이도, 기준 티(남자 화이트, 여자 레드)에서 친 것으로 바꿉니다.
function adjustScore(x) {
  const R = data.registration, par = x.par ?? 72, difficulty = x.difficulty || "보통", gender = x.gender || "남자";
  if (!int(x.score, 50, 200)) throw new Error("스코어를 확인해 주세요.");
  if (!int(par, 60, 80)) throw new Error("골프장 파를 확인해 주세요.");
  if (!Object.hasOwn(R.difficulty, difficulty)) throw new Error("골프장 난이도를 골라 주세요.");
  if (!Object.hasOwn(R.tees, gender)) throw new Error("남자 또는 여자를 골라 주세요.");
  const tee = x.tee || R.defaultTee[gender];
  if (!Object.hasOwn(R.tees[gender], tee)) throw new Error("사용한 티를 골라 주세요.");
  return x.score - par + 72 + R.difficulty[difficulty] + R.tees[gender][tee];
}
const bandOf = avg => avg < 70 ? "69타 이하" : avg < 72 ? "70~71타" : avg < 75 ? "72~74타" : avg < 78 ? "75~77타" : avg < 80 ? "78~79타" : avg < 90 ? "80대" : avg < 100 ? "90대" : "100대";
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
// 첫 등록: 최근 라운드 1~5개로 시작 수준을 정합니다.
function register(entries) {
  if (!Array.isArray(entries) || !entries.length || entries.length > data.registration.maxRounds) throw new Error("최근 라운드를 1개에서 5개까지 적어 주세요.");
  const list = entries.map(x => ({ ...x, adjusted: adjustScore(x) })), average = mean(list.map(x => x.score)), adjusted = mean(list.map(x => x.adjusted)), level = bandOf(adjusted);
  const enough = list.length >= data.registration.enoughRounds, r1 = v => Math.round(v * 10) / 10;
  return { level, audience: audienceFor("일반", level), rounds: list.length, average: r1(average), adjusted: r1(adjusted), enough,
    text: "최근 " + list.length + "라운드 평균 " + r1(average) + "타, 골프장과 티를 반영하면 " + r1(adjusted) + "타입니다.",
    note: enough ? null : "라운드가 적어 임시로 정했습니다. 3라운드가 쌓이면 다시 맞춥니다." };
}
// 앱에 3라운드가 쌓이면 등록할 때 정한 수준보다 실제 기록을 먼저 씁니다. 77타 이하는 선수 조건으로 훈련합니다.
// profile: { gender, tee }. 라운드에 티를 적지 않았으면 등록한 티를 씁니다.
function levelFor(rounds, chosen, profile) {
  checkLevel(chosen);
  const list = fullRounds(rounds);
  if (list.length < RULES.minGoalRounds) return chosen || null;
  // 저장된 기록은 막지 않고 읽습니다. 알 수 없는 티나 난이도는 보정하지 않습니다.
  const R = data.registration, sum = (r, k) => r.holes.reduce((n, h) => n + h[k], 0), at = (o, k) => o && Object.hasOwn(o, k) ? o[k] : null;
  const tees = at(R.tees, profile && profile.gender) || R.tees.남자;
  return bandOf(mean(list.map(r => sum(r, "strokes") - sum(r, "par") + 72 + (at(R.difficulty, r.difficulty) ?? 0) + (at(tees, r.teeSet) ?? at(tees, profile && profile.tee) ?? 0))));
}
const fullRounds = rounds => recentRounds((rounds || []).filter(r => r.holes.every(Boolean)));
const ceiling = tries => Math.max(1, Math.floor(tries * 0.9));
const needed = (rate, tries) => Math.max(1, Math.min(ceiling(tries), Math.ceil(rate * tries - 1e-9)));
const audienceFor = (audience, level) => { const a = audience === "일반 골퍼" ? "일반" : audience; return a === "일반" && data.eliteLevels.includes(level) ? "선수" : a; };
// 훈련 조건별 시도 횟수와 시작 합격선. 선수 조건에 처음 온 일반 골퍼는 선수용 가장 낮은 합격선에서 시작합니다.
function lineFor(drill, audience, level) {
  const m = drill.measure;
  if (audience === "선수") return { tries: m.elite.tries, need: m.elite.start[level] ?? m.elite.start[data.eliteLevels[0]] };
  return { tries: m.tries, need: m.start[level] };
}
function progress(drill, list, level, audience) {
  const m = drill.measure, lv = (list[0] && list[0].level) || level;
  if (!lv) return null;
  const line = lineFor(drill, audience, lv);
  if (!m.grow) return { need: line.need, last: list.length ? { need: line.need, reached: list.at(-1).success >= line.need } : null, source: "fixed", harder: false };
  let rate = line.need / line.tries, last = null, source = "level", harder = false;
  list.forEach((x, i) => {
    const need = needed(rate, x.tries), reached = x.success >= need, growth = data.growth[x.level || level || lv], raised = rate * growth;
    last = { need, reached };
    harder = reached && need >= ceiling(x.tries);
    if (i + 1 < RULES.avgSessions) { if (reached) rate = raised; }
    else {
      const r = list.slice(i + 1 - RULES.avgSessions, i + 1), own = r.reduce((n, y) => n + y.success / y.tries, 0) / r.length * growth;
      rate = reached ? Math.max(own, raised) : Math.min(rate, own); source = "average";
    }
    rate = Math.min(1, rate);
  });
  return { need: needed(rate, line.tries), last, source, harder };
}
function goalFor(drill, history, audience, level) {
  const p = progress(drill, sessions(history, drill, audience), level, audience), tries = lineFor(drill, audience).tries;
  if (!p) return { type: "choose-level", text: "평소 타수를 골라 주세요.", options: data.levels, target: null, tries };
  if (p.harder && audience === "일반") return { type: "harder", text: "이 조건은 충분히 해냈습니다. 더 어려운 조건으로 넘어가세요.", next: drill.condition.선수, target: p.need, tries };
  return { type: p.source, text: tries + "번 중 " + p.need + "번", target: p.need, tries };
}
// 분석표 목표: 3라운드부터 최근 평균에 타수대별 비율을 곱합니다. 쓰리 퍼팅처럼 적을수록 좋은 항목은 같은 폭만큼 줄입니다.
function analysisGoals(rounds, level, profile) {
  level = levelFor(rounds, level, profile);
  const growth = data.growth[level], recent = fullRounds(rounds), h = recent.flatMap(r => r.holes), n = recent.length;
  const gir = h.filter(x => x.strokes - x.putts <= x.par - 2), miss = h.filter(x => x.strokes - x.putts > x.par - 2), tee = h.filter(x => x.par > 3 && ["좌", "페어웨이", "우"].includes(x.tee)), B = data.benchmarks;
  const row = (name, unit, value, start, lower) => {
    const own = n >= RULES.minGoalRounds && value !== null;
    const goal = own ? (lower ? value * (2 - growth) : value * growth) : start;
    return { name, unit, average: value, goal: goal == null ? null : unit === "%" ? Math.min(100, Math.round(goal * 10) / 10) : Math.round(goal * 10) / 10, source: own ? "average" : goal == null ? "none" : "level" };
  };
  const pct = (a, b) => b ? a / b * 100 : null;
  return [
    row("파온", "개", n ? gir.length / n : null, level ? B.greens[level] : null),
    row("쓰리 퍼팅", "개", n ? h.filter(x => x.putts >= 3).length / n : null, level ? B.threePutts[level] : null, true),
    row("페어웨이 안착률", "%", pct(tee.filter(x => x.tee === "페어웨이").length, tee.length), null),
    row("세이브율", "%", pct(miss.filter(x => x.strokes <= x.par).length, miss.length), null)
  ];
}
function sessions(history, drill, audience) {
  return (Array.isArray(history) ? history : []).filter(x => x && x.drillId === drill.id && x.drillVersion === drill.version && (audience === undefined || x.audience === audience) && validDate(x.date) && int(x.tries, 1, 1000) && int(x.success, 0, x.tries)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}
function pick(area, history, preferred) {
  if (preferred && byId.has(preferred)) return byId.get(preferred);
  const list = data.drills.filter(d => d.area === area);
  return list.reduce((a, b) => sessions(history, b).length < sessions(history, a).length ? b : a);
}

function recommend(input) {
  const o = { rounds: [], history: [], area: "자동", minutes: 30, audience: "일반", level: null, profile: null, drillId: null, check: null, yips: null, safetyFlag: false, junior: false, includeDraft: false, ...input };
  if (o.audience === "일반 골퍼") o.audience = "일반";
  if (!["일반", "선수"].includes(o.audience)) throw new Error("사용자 구분이 올바르지 않습니다.");
  o.level = levelFor(o.rounds, o.level, o.profile);
  o.audience = audienceFor(o.audience, o.level);
  if (![15, 30, 60, 90].includes(o.minutes)) throw new Error("훈련 시간이 올바르지 않습니다.");
  if (o.area !== "자동" && !data.areas.includes(o.area)) throw new Error("훈련 영역이 올바르지 않습니다.");
  if (o.safetyFlag) return { status: "stop", message: "오늘은 훈련을 추천하지 않습니다. 통증이나 일상 동작의 떨림이 있으면 전문가와 먼저 상담하세요.", safety: data.yips.safety };
  if (o.junior) return { status: "junior", message: "초등학생은 주니어 12회 과정으로 코치와 함께 연습하세요.", course: data.junior };
  const yips = o.yips ? scoreYips(o.yips) : null;
  const chosen = o.drillId ? byId.get(o.drillId) : null;
  if (o.drillId && !chosen) throw new Error("훈련을 찾을 수 없습니다.");
  if (chosen) o.area = chosen.area;
  if (o.area !== "자동") {
    const drill = chosen || pick(o.area, o.history), notes = [];
    if (o.area === "입스" && !yips) notes.push("먼저 12문항 자가점검을 하면 연습할 단계를 고르기 쉽습니다.");
    return present(drill, o, { reasons: ["직접 고른 훈련입니다."], notes, yips: o.area === "입스" ? yips : null });
  }
  const s = analyze(o.rounds);
  if (s.holes < RULES.minHoles) return present(byId.get("putt-distance"), o, { status: "insufficient", auto: true, reasons: ["아직 " + s.holes + "홀만 기록되어 약점을 고를 수 없습니다. 18홀부터 추천합니다. 그동안은 기초 퍼팅을 재 보세요."], summary: s });
  const top = signals(s)[0];
  if (!top) {
    const last = data.areas.filter(a => a !== "입스").map(a => ({ a, d: data.drills.filter(d => d.area === a).flatMap(d => sessions(o.history, d)).map(x => x.date).sort().at(-1) || "" })).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0)[0].a;
    return present(pick(last, o.history), o, { status: "maintain", auto: true, reasons: ["최근 기록에서 파보다 더 친 홀이 없습니다. 가장 오래 쉰 영역을 연습하세요."], summary: s });
  }
  if (top.check) {
    const opt = CHECK.options.find(x => x.value === o.check);
    if (!opt) return { status: "check", auto: true, reasons: [top.reason], check: CHECK, summary: s };
    return present(pick(opt.area, o.history, opt.value === "unknown" ? "course-review" : null), o, { auto: true, reasons: [top.reason, "'" + opt.label + "'이라고 답했습니다."], summary: s });
  }
  return present(byId.get(top.drill), o, { auto: true, reasons: [top.reason], summary: s });
}

// 타수 원인이 아니라 함께 볼 만한 관찰입니다. 자동 추천 순위에는 쓰지 않습니다.
function observations(rounds) {
  const s = analyze(rounds), out = [], r = s.routine.done + s.routine.missed, f = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1);
  if (r >= RULES.routineMin && s.routine.missed / r >= RULES.routineMiss) out.push({ area: "루틴", text: "루틴을 기록한 " + r + "홀 중 " + s.routine.missed + "홀에서 루틴을 지키지 못했습니다." });
  if (s.afterMiss.holes >= RULES.minCompare && s.afterOther.holes >= RULES.minCompare) {
    const a = s.afterMiss.over / s.afterMiss.holes, b = s.afterOther.over / s.afterOther.holes;
    if (a > b) out.push({ area: "멘탈", text: "더블보기 이상 다음 홀은 평균 " + f(a) + "타, 다른 홀 다음은 " + f(b) + "타였습니다. 원인이라고 단정할 수는 없습니다." });
  }
  return out;
}

// 기존 training.history 항목(date, area, minutes)에 필드만 더한 형식이라 저장 구조 버전을 바꾸지 않습니다.
function createSession(x) {
  const drill = byId.get(x.drillId);
  if (!drill) throw new Error("훈련을 찾을 수 없습니다.");
  if (!validDate(x.date)) throw new Error("날짜를 확인해 주세요.");
  if (!int(x.tries, 1, 1000) || !int(x.success, 0, x.tries)) throw new Error("성공 횟수는 시도 횟수보다 많을 수 없습니다.");
  if (![15, 30, 60, 90].includes(x.minutes)) throw new Error("훈련 시간이 올바르지 않습니다.");
  const audience = audienceFor(x.audience, x.level);
  if (!["일반", "선수"].includes(audience)) throw new Error("사용자 구분이 올바르지 않습니다.");
  return { date: x.date, area: drill.area, minutes: x.minutes, drillId: drill.id, drillVersion: drill.version, audience, tries: x.tries, success: x.success, retestOn: addDays(x.date, RULES.retestDays), ...(checkLevel(x.level) ? { level: x.level } : {}) };
}
function evaluate(history, drillId, audience, level) {
  checkLevel(level);
  const drill = byId.get(drillId);
  if (!drill) throw new Error("훈련을 찾을 수 없습니다.");
  // 타수대를 넘기지 않으면 마지막 기록의 타수대로 조건을 정합니다.
  const latest = sessions(history, drill).at(-1), list = sessions(history, drill, audienceFor(audience, level || (latest && latest.level))), now = list.at(-1), before = list.at(-2);
  if (!now) return { status: "none", text: "아직 잰 기록이 없습니다." };
  const same = list.filter(x => x.audience === now.audience), p = progress(drill, same, level, now.audience), goal = goalFor(drill, history, now.audience, level);
  const praise = p && p.last.reached ? "목표 " + p.last.need + "번을 달성했습니다. " + (goal.type === "harder" ? goal.text : goal.target > p.last.need ? "다음 목표는 " + goal.target + "번입니다." : goal.type === "fixed" ? "잘하셨습니다." : p.harder ? "이 수준을 유지하세요." : goal.target + "번을 다시 해내면 다음 목표에 가까워집니다.") : null;
  const base = { now, before: before || null, reached: p ? p.last.reached : null, praise, goal, retestOn: now.retestOn || addDays(now.date, RULES.retestDays) };
  if (!before) return { status: "first", text: "첫 기록입니다. 7일 뒤 같은 조건으로 다시 재세요.", ...base };
  if (before.audience !== now.audience) return { status: "changed", text: "연습 조건이 달라 지난번과 비교하지 않습니다.", ...base };
  if (before.tries !== now.tries) return { status: "changed", text: "시도 횟수가 달라 지난번과 비교하지 않습니다.", ...base };
  const diff = now.success - before.success;
  if (Math.abs(diff) < RULES.sameBand) return { status: "same", diff, text: "지난번과 비슷합니다.", ...base };
  return diff > 0 ? { status: "better", diff, text: "지난번보다 " + diff + "번 더 성공했습니다.", ...base } : { status: "worse", diff, text: "지난번보다 " + -diff + "번 적습니다. 거리를 줄여 다시 해 보세요.", ...base };
}
const api = { RULES, playOrder, recentRounds, lossesFor, register, adjustScore, levelFor, analysisGoals, CHECK, splitHole, analyze, signals, scoreYips, recommend, observations, createSession, evaluate, contentFor, planFor };
root.GolfLabTraining = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
