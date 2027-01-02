// 골프랩 훈련량 초안 (GL-EDU, #21). 모든 횟수는 유실장 기획 초안이며 교안 원문 수치가 아닙니다. 근거와 대표 승인표는 docs/training-dose.md 에 있습니다.
// 대표 승인(approval.dose) 전에는 앱에 나오지 않습니다. 점검용 화면만 GOLFLAB_PREVIEW 로 '기획 초안' 표시와 함께 봅니다.
(function (root) {
"use strict";
// 한 세트 횟수, 세트 수, 세트 사이 휴식(분), 주당 횟수, 기간(주)
const d = (reps, sets, rest, weekly, weeks) => ({ reps, sets, rest, weekly, weeks });
const doses = {
  "long-aim": { unit: "구", load: "full", 일반: d(10, 2, 2, 2, 4), 선수: d(10, 3, 2, 3, 4), skip: "좌우로 고르게 빗나가면 조준보다 타이밍 훈련을 먼저 합니다." },
  "long-timing": { unit: "구", load: "full", 일반: d(10, 2, 2, 2, 4), 선수: d(10, 3, 2, 3, 4), skip: "어깨나 허리가 아프면 하지 않습니다." },
  "iron-strike": { unit: "구", load: "full", 일반: d(10, 2, 2, 2, 4), 선수: d(10, 3, 2, 3, 4), skip: "손목이나 팔꿈치가 아프면 하지 않습니다." },
  "iron-target": { unit: "구", load: "full", 일반: d(10, 2, 2, 2, 4), 선수: d(10, 3, 2, 3, 4), skip: "뒤땅이나 탑볼이 잦으면 '공 먼저 맞히기'부터 합니다." },
  "short-distance": { unit: "구", load: "short", 일반: d(10, 3, 1, 2, 4), 선수: d(10, 3, 1, 3, 4), skip: "뒤땅이나 탑볼이 잦으면 '뒤땅·탑볼 줄이기'부터 합니다." },
  "short-contact": { unit: "구", load: "short", 일반: d(10, 2, 1, 2, 4), 선수: d(10, 3, 1, 3, 4), skip: "손목이 아프면 하지 않습니다." },
  "putt-distance": { unit: "번", load: "putt", 일반: d(10, 3, 1, 3, 4), 선수: d(10, 3, 1, 4, 4), skip: "허리가 아프면 하지 않습니다." },
  "putt-aim": { unit: "번", load: "putt", 일반: d(10, 3, 1, 3, 4), 선수: d(10, 3, 1, 4, 4), skip: "허리가 아프면 하지 않습니다." },
  "mental-reset": { unit: "번", load: "process", 일반: d(5, 2, 1, 2, 4), 선수: d(5, 2, 1, 3, 4), skip: "두려움이나 불안이 일상에도 이어지면 전문가와 먼저 상담합니다." },
  "mental-focus": { unit: "구", load: "process", 일반: d(5, 2, 1, 2, 4), 선수: d(10, 2, 1, 3, 4), skip: "새 동작을 배우는 날에는 하지 않습니다." },
  "routine-order": { unit: "구", load: "process", 일반: d(5, 2, 1, 2, 4), 선수: d(10, 2, 1, 3, 4), skip: "새 동작을 배우는 날에는 하지 않습니다." },
  "routine-breath": { unit: "구", load: "process", 일반: d(5, 2, 1, 2, 4), 선수: d(10, 2, 1, 3, 4), skip: "숨을 조절할 때 어지러우면 멈춥니다." },
  "yips-4r": null,
  "course-plan": { unit: "홀", load: "process", 일반: d(9, 1, 0, 1, 4), 선수: d(9, 1, 0, 1, 4), skip: "골프장이나 스크린에 갈 수 없는 주는 건너뜁니다." },
  "course-review": { unit: "홀", load: "process", 일반: d(3, 1, 0, 1, 4), 선수: d(3, 1, 0, 1, 4), skip: "라운드를 하지 않은 주는 건너뜁니다." }
};
const holds = { "yips-4r": "4R은 근거 자료와 연습량을 정하지 못해 보류했습니다." };
// 훈련 메뉴는 묶음의 기본 훈련과 같은 양을 씁니다. 적는 훈련(N)은 공을 치지 않습니다.
const menuData = root.GolfLabTrainingData || (typeof require === "function" ? require("./training-data.js") : null);
for (const x of menuData.drills.filter(x => x.family)) {
  doses[x.id] = x.kind === "N" ? { unit: "가지", load: "note", 일반: d(3, 1, 0, 1, 4), 선수: d(3, 1, 0, 1, 4), skip: "세 가지가 떠오르지 않으면 하나만 적습니다." } : doses[x.family];
  if (!doses[x.id]) holds[x.id] = holds[x.family];
}
// 연습량을 바꾸는 규칙. 목표를 올리는 규칙은 training-engine.js 에 있고 여기서 바꾸지 않습니다.
const rules = ["목표를 두 번 이어서 못 채우면 다음에는 한 세트를 줄입니다.", "아프면 바로 멈추고, 그날은 다시 하지 않습니다.", "4주 뒤 최근 라운드 기록을 처음과 비교합니다."];
const approved = () => {
  const a = root.GolfLabTrainingData?.approval?.dose;
  return typeof a?.by === "string" && a.by.trim().length > 0 && a.version === api.version;
};
function doseFor(drillId, audience) {
  if (!Object.hasOwn(doses, drillId) || !["일반","선수"].includes(audience)) return null;
  const x = doses[drillId], preview = root.GOLFLAB_PREVIEW === true;
  if (!approved() && !preview) return null;
  if (!x) return holds[drillId] ? { hold: holds[drillId], draft: !approved() } : null;
  const v = x[audience];
  return { ...v, unit: x.unit, load: x.load, skip: x.skip, total: v.reps * v.sets, rules: v.sets > 1 ? rules : rules.slice(1), draft: !approved(),
    text: v.reps + x.unit + (v.sets > 1 ? " × " + v.sets + "세트" : "") };
}
// 한 번에 걸리는 시간(초). 준비와 공 줍기를 넣은 유실장 가정이며 현장에서 재지 않았습니다.
const SECONDS = { full: 40, short: 30, putt: 25, process: 45 };
const ROUND_BALLS = 20; // 90분 '실전' 30분 동안 치는 공 수(가정)
const WEEK_SWINGS = 200; // Gosheger 외(2003): 일주일 200구 넘게 친 골퍼에게 부상이 더 많았습니다. 원인을 증명한 수치는 아닙니다.
const swingOf = id => ["full", "process"].includes(doses[id]?.load) && !id.startsWith("course-");
// 고른 시간에 들어가는 만큼만 세트를 넣습니다. 결과 재기까지 넣을 수 없으면 연습만 합니다.
function sessionFor(drillId, audience, minutes) {
  const v = doseFor(drillId, audience), data = root.GolfLabTrainingData;
  if (!v || v.hold || !data) return null;
  if (v.load === "note") return { separate: "note" };
  if (drillId.startsWith("course-")) return { separate: true };
  const drill = data.drills.find(d => d.id === drillId), x = doses[drillId], sec = SECONDS[x.load];
  const tries = audience === "선수" ? drill.measure.elite.tries : drill.measure.tries;
  const practice = n => Math.ceil(n * v.reps * sec / 60 + (n - 1) * v.rest), test = Math.ceil(tries * sec / 60), warm = minutes >= 30 ? 5 : 0;
  const fit = room => { let n = v.sets; while (n > 0 && practice(n) > room) n--; return n; };
  let sets = fit(minutes - warm - test), measured = sets > 0;
  if (!measured) sets = fit(minutes - warm);
  const plan = [];
  if (warm) plan.push({ name: "몸풀기", minutes: warm, kind: "준비" });
  plan.push({ name: drill.name, minutes: practice(sets), kind: "핵심" });
  if (measured) plan.push({ name: "결과 재기", minutes: test, kind: "측정" });
  let left = minutes - plan.reduce((n, p) => n + p.minutes, 0), swings = swingOf(drillId) ? v.reps * sets + (measured ? tries : 0) : 0;
  if (minutes >= 90) { plan.push({ name: "실제 라운드처럼 클럽과 목표를 바꿔 가며 " + ROUND_BALLS + "구 치기", minutes: 30, kind: "실전" }); left -= 30; swings += ROUND_BALLS; }
  if (minutes >= 60 && left >= 10) {
    // 스윙이 많은 과제에는 같은 부담을 더하지 않고 퍼팅을 붙입니다.
    const extra = swingOf(drillId) ? data.drills.find(d => d.id === "putt-distance") : data.drills.find(d => d.area === drill.area && d.id !== drillId), n = Math.min(20, left);
    plan.push({ name: extra.name, minutes: n, kind: "보조" }); left -= n;
  }
  if (left > 0) plan.push({ name: "쉬는 시간과 정리", minutes: left, kind: "정리" });
  return { plan, sets, fullSets: v.sets, measured, tries, swings, warm: warm > 0, text: v.reps + x.unit + " × " + sets + "세트" + (measured ? ", 결과 재기 " + tries + x.unit : "") };
}
// 최근 기록으로 스윙이 몰리는지 봅니다. 저장한 계획 기준이라 실제로 친 수와 다를 수 있습니다.
function loadNotes(drillId, session, history, today) {
  if (!swingOf(drillId) || !session?.swings) return [];
  const from = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10), out = [];
  const list = history.filter(h => h && swingOf(h.drillId) || Number.isInteger(h?.swings)).filter(h => h.date >= from && h.date <= today);
  if (doses[drillId].load === "full" && list.some(h => h.date === today && doses[h.drillId]?.load === "full")) out.push("오늘 풀스윙 훈련을 이미 했습니다. 더 연습하려면 퍼팅을 고르세요.");
  const used = list.reduce((n, h) => n + (Number.isInteger(h.swings) ? h.swings : Number(h.tries) || 0), 0);
  if (used + session.swings > WEEK_SWINGS) out.push("최근 7일 훈련 기록이 약 " + used + "구입니다. 오늘 훈련을 더하면 " + WEEK_SWINGS + "구를 넘습니다. 퍼팅으로 바꾸거나 코치와 양을 정하세요.");
  return out;
}
const api = { version: "2026-12-28.1", doses, holds, rules, SECONDS, WEEK_SWINGS, doseFor, sessionFor, loadNotes };
root.GolfLabDose = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
