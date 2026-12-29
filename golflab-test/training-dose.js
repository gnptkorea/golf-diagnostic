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
  return { ...v, unit: x.unit, skip: x.skip, total: v.reps * v.sets, rules: v.sets > 1 ? rules : rules.slice(1), draft: !approved(),
    text: v.reps + x.unit + (v.sets > 1 ? " × " + v.sets + "세트" : "") };
}
const api = { version: "2026-12-28.1", doses, holds, rules, doseFor };
root.GolfLabDose = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
