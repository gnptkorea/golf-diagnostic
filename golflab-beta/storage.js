/* Local persistence and portable backup. No network access. */
(function (root) {
  "use strict";
  const VERSION = 2, MAX_BYTES = 5 * 1024 * 1024;
  const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const num = (x, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof x === "number" && Number.isFinite(x) && x >= min && x <= max;
  const int = (x, min, max) => num(x, min, max) && Number.isInteger(x);
  const str = x => typeof x === "string";
  // 형식뿐 아니라 달력에 있는 날짜인지 확인합니다.
  const date = x => str(x) && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x+"T00:00:00Z")) && new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
  const one = (x, list) => list.includes(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  function requireData(ok) { if (!ok) throw new Error("기록 데이터 형식이 올바르지 않습니다."); }
  const has = (o, k) => str(k) && Object.prototype.hasOwnProperty.call(o, k);
  // 훈련 기능이 더한 선택 필드. 있으면 검사하고, 없으면 예전 기록으로 봅니다.
  function trainingFields(d) {
    const rounds=[...d.rounds,d.draft], h=d.training.history ?? [], extra=["drillId","drillVersion","audience","level","tries","success","retestOn"];
    const sessions=h.filter(x=>extra.some(k=>x[k]!==undefined)), marked=rounds.filter(r=>r.teeSet!==undefined||r.difficulty!==undefined);
    if (d.golfer===undefined && d.yips12===undefined && d.training.hard===undefined && !sessions.length && !marked.length) return;
    const T=root.GolfLabTrainingData; requireData(T);
    const tees=T.registration.tees, levels=T.levels, difficulty=T.registration.difficulty;
    for (const r of marked) {
      requireData(r.teeSet===undefined || Object.values(tees).some(t=>has(t,r.teeSet)));
      requireData(r.difficulty===undefined || has(difficulty,r.difficulty));
    }
    if (d.golfer!==undefined) {
      const g=d.golfer;
      requireData(object(g) && one(g.level,levels) && has(tees,g.gender) && has(tees[g.gender],g.tee) && date(g.date));
      requireData(Array.isArray(g.entries) && g.entries.length<=T.registration.maxRounds && g.entries.every(e=>object(e) && int(e.score,50,200) && has(difficulty,e.difficulty) && has(tees,e.gender) && has(tees[e.gender],e.tee)));
      const t=g.detail;
      requireData(t===undefined || (object(t) && (t.three===null||int(t.three,0,18)) && (t.penalty===null||int(t.penalty,0,40)) && (t.feel===null||one(t.feel,["tee","green","short","putting","focus"]))));
    }
    if (d.yips12!==undefined) requireData(object(d.yips12) && date(d.yips12.date) && Array.isArray(d.yips12.answers) && d.yips12.answers.length===12 && d.yips12.answers.every(x=>int(x,0,3)));
    if (d.training.hard!==undefined) requireData(Array.isArray(d.training.hard) && d.training.hard.length<=200 && d.training.hard.every(x=>T.drills.some(y=>y.id===x)));
    for (const x of sessions) {
      requireData(T.drills.some(y=>y.id===x.drillId) && int(x.drillVersion,1,1000) && one(x.audience,["일반","선수"]) && (x.level===undefined || one(x.level,levels)));
      requireData(int(x.tries,1,1000) && int(x.success,0,x.tries) && date(x.date) && date(x.retestOn) && x.retestOn>=x.date);
    }
  }
  function hole(h, complete) {
    requireData(object(h) && int(h.par,1,20) && int(h.strokes,1,20) && int(h.putts,0,20) && int(h.penalty,0,20));
    requireData(!complete || (h.putts <= h.strokes && h.penalty <= h.strokes-h.putts));
    requireData(h.first === null || num(h.first));
    requireData(h.penaltyAt===undefined || one(h.penaltyAt,["티샷","그린 공략","그린 주변","기타","미기록"]));
    const choices = {tee:["좌","중앙","페어웨이","우","그린 온"],shape:["주구질","반대구질"],good:["예","아니오"],routine:["완료","미완료"],wind:["맞바람","뒷바람","옆바람","훅바람","슬라이스바람","무풍"]};
    for (const k of Object.keys(choices)) requireData(one(h[k],[...choices[k],"미기록"]));
    return clone(h);
  }
  function round(r, complete, base) {
    requireData(object(r) && date(r.date) && str(r.course) && str(r.event) && one(r.kind,["연습","대회"]));
    requireData(r.time === undefined || str(r.time));
    requireData((r.front===undefined||str(r.front)) && (r.back===undefined||str(r.back)));
    requireData(r.startHole===undefined||int(r.startHole,1,18));
    requireData(r.duration===undefined||int(r.duration,1,1440));
    requireData(r.parEdits===undefined || (object(r.parEdits) && Object.entries(r.parEdits).every(([k,v])=>/^(?:[0-9]|1[0-7])$/.test(k) && int(v,3,5))));
    const mental = r.mental ?? base.mental;
    requireData(r.reviewed===undefined || typeof r.reviewed==="boolean");
    const keys=["focus","tension","confidence"];
    requireData(object(mental) && (keys.every(k=>int(mental[k],1,5)) || (r.reviewed!==true && keys.every(k=>mental[k]===null))));

    requireData(Array.isArray(r.holes) && r.holes.length===18);
    return {...clone(r),time:r.time ?? "",mental:clone(mental),holes:r.holes.map(h=>h===null&&!complete?null:hole(h,true))};
  }
  function normalize(raw, fallback) {
    requireData(object(raw));
    const version = raw.schemaVersion ?? 1;
    requireData(int(version,1,VERSION));
    const d = {...clone(fallback),...clone(raw),schemaVersion:VERSION};
    // Never silently discard a malformed existing record.
    requireData(Array.isArray(d.rounds));
    d.rounds=d.rounds.map(r=>round(r,true,fallback.draft));
    d.draft=round(d.draft,false,fallback.draft);
    requireData(int(d.hole,0,17)); d.form=hole(d.form,false);
    requireData(object(d.training) && date(d.training.date) && one(d.training.minutes,[15,30,60,90]) && Array.isArray(d.training.checked) && d.training.checked.every(x=>int(x,0,1000)));
    if(d.training.history!==undefined) requireData(Array.isArray(d.training.history) && d.training.history.every(x=>object(x)&&date(x.date)&&str(x.area)&&num(x.minutes,0,1440)));
    trainingFields(d);
    requireData(d.yips===null || (object(d.yips)&&date(d.yips.date)&&one(d.yips.area,["퍼팅","어프로치","풀스윙"])&&Array.isArray(d.yips.values)&&d.yips.values.length===6&&d.yips.values.every(x=>int(x,0,3))));
    requireData(object(d.tests)&&Object.values(d.tests).every(x=>object(x)&&int(x.tries,1,1000)&&int(x.success,0,x.tries)));
    requireData(Array.isArray(d.clubs)&&d.clubs.every(x=>object(x)&&str(x.club)&&num(x.carry,0)));
    requireData(object(d.notes)&&Object.values(d.notes).every(str));
    requireData(d.learning===undefined || str(d.learning));
    // 긍정 회상 카드. 없으면 예전 기록으로 봅니다.
    if(d.recall!==undefined) requireData(Array.isArray(d.recall)&&d.recall.length<=300&&new Set(d.recall.map(c=>c?.id)).size===d.recall.length&&d.recall.every(c=>object(c)&&str(c.id)&&/^[a-z0-9]{1,24}$/.test(c.id)&&date(c.date)
      &&one(c.kind,["드라이버","우드·유틸리티","아이언","어프로치","벙커샷","퍼팅","그 밖의 샷"])&&["course","event","club"].every(k=>str(c[k])&&c[k].length<=200)&&["lie","scene","cue","feel"].every(k=>str(c[k])&&c[k].length<=500)
      &&(c.clip===undefined||int(c.clip,1,60))&&[["hole",18],["shotNo",20],["distance",500],["power",120]].every(([k,top])=>c[k]===null||int(c[k],1,top))));
    requireData(num(d.goal,50,180)&&str(d.plan));
    if (d.goalPlan!=null) {
      const p=d.goalPlan;
      requireData(object(p)&&date(p.start)&&int(p.weeks,1,12)&&num(p.target,50,180)&&num(p.baseline,18,360)&&int(p.count,0,Number.MAX_SAFE_INTEGER));
    }
    requireData(d.windSheets===undefined||Array.isArray(d.windSheets));
    for (const w of [d.wind,...(d.windSheets??[])]) {
      requireData(object(w)&&str(w.course)&&date(w.date)&&int(w.hole,0,17)&&Array.isArray(w.data)&&w.data.length===18);
      requireData(w.startHole===undefined||int(w.startHole,1,18));
      requireData(w.factor===undefined||w.factor===null||num(w.factor));
      if (["time","front","back","duration"].some(k=>w[k]!==undefined)) {
        requireData(str(w.time)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(w.time)&&int(w.duration,1,1440));
        requireData([w.course,w.front,w.back].every(x=>str(x)&&x.trim().length));
      }
      for(const x of w.data){
        requireData(object(x)&&num(x.speed)&&num(x.gust)&&num(x.dir,0,359));
        requireData(["measured","directed","gustSet"].every(k=>x[k]===undefined||typeof x[k]==="boolean"));
        requireData(!x.gustSet||x.gust>=x.speed);
      }
    }
    return d;
  }
  function load(storage,key,fallback) {
    let raw=null;
    try {
      raw=storage.getItem(key);
      return {data:normalize(raw===null?fallback:JSON.parse(raw),fallback),raw,blocked:false,error:""};
    } catch(e) {
      return {data:normalize(fallback,fallback),raw,blocked:true,error:"기존 기록을 읽을 수 없습니다. 원본은 덮어쓰지 않습니다."};
    }
  }
  function write(storage,key,data) {
    storage.setItem(key,JSON.stringify({...data,schemaVersion:VERSION}));
  }
  function backup(data,mode) {
    return {format:"golflab-backup",schemaVersion:VERSION,mode,exportedAt:new Date().toISOString(),data:clone(data)};
  }
  function parseBackup(text,mode,fallback) {
    if(typeof text!=="string" || new TextEncoder().encode(text).length>MAX_BYTES) throw new Error("백업 파일은 5MB 이하만 복원할 수 있습니다.");
    const b=JSON.parse(text);
    if(!object(b)||b.format!=="golflab-backup"||!int(b.schemaVersion,1,VERSION)) throw new Error("골프랩 백업 형식 또는 버전을 확인해 주세요.");
    if(b.mode!==mode) throw new Error("예시 데이터와 내 기록은 서로 복원할 수 없습니다.");
    if(!object(b.data)||!Array.isArray(b.data.rounds)||!object(b.data.draft)) throw new Error("백업에 필수 기록이 없습니다.");
    return normalize(b.data,fallback);
  }
  root.GolfLabStorage={validDate:date,VERSION,MAX_BYTES,load,write,normalize,backup,parseBackup,clone};
})(globalThis);
