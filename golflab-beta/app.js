"use strict";
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), fmt=v=>Number.isFinite(v)?v.toFixed(1):'—', pct=(a,b)=>b?Math.round(a/b*100)+'%':'—', avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:NaN;
const icons={home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',chart:'<path d="M3 3v18h18M7 15l4-4 4 2 6-7"/>',flag:'<path d="M5 22V3m0 1h13l-3 4 3 4H5"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',wind:'<path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 16h6a3 3 0 1 1-3 3"/>',user:'<circle cx="12" cy="8" r="3.2"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',moon:'<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z"/>',mental:'<path d="M12 20c-3-2-9-7-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5-6 10-9 12z"/><path d="M5 11h4l2-3 2 6 2-3h4"/>',check:'<path d="m5 12 4 4L20 5"/>',clipboard:'<rect x="5" y="5" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="5" rx="1"/><path d="M9 12h6m-6 4h6"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',arrow:'<path d="M12 21V3m-7 7 7-7 7 7"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',book:'<path d="M3 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H3zm18 0h-6a3 3 0 0 0-3 3v14a4 4 0 0 1 4-3h5z"/>',club:'<path d="m16 2-7 16m0 0-4-2a2 2 0 0 0-2 3l4 2a2 2 0 0 0 3-1l1-2"/>',share:'<path d="M12 15V3m-5 5 5-5 5 5M5 13v8h14v-8"/>'};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.target)+'</svg>';
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const pars=[4,4,3,5,4,4,3,5,4,4,3,4,5,4,3,4,5,4];
const makeHole=(i)=>({par:pars[i],strokes:pars[i],putts:2,tee:'미기록',shape:'미기록',first:null,good:'미기록',penalty:0,routine:'미기록',wind:'미기록'});
const emptyRound=()=>({date:today,course:'',time:'',event:'',kind:'연습',reviewed:false,mental:{focus:null,tension:null,confidence:null},holes:Array(18).fill(null)});
function demoRounds(){return Array.from({length:5},(_,r)=>({date:'2026-12-'+String(3+r*5).padStart(2,'0'),course:'예시 골프장',kind:r%2?'대회':'연습',event:'예시 라운드',mental:{focus:2+r%3,tension:2+r%3,confidence:3+r%3},holes:pars.map((p,i)=>{let x=(i*13+r*17)%19,strokes=p+(x<5?2:x<12?1:x===18?-1:0)-(r>2&&x===7?1:0),putts=x<4?3:x>15?1:2;return {par:p,strokes,putts,tee:x<4?'좌':x<7?'우':'페어웨이',shape:x%4?'주구질':'반대구질',first:putts===1?[.6,1,2][x-16]:putts===3?8+i%5:[2,3,4,7,9,12][x%6],good:x%3?'예':'아니오',penalty:x===1?1:0,routine:x%4?'완료':'미완료',wind:['맞바람','뒷바람','훅바람','슬라이스바람','무풍'][(i+r)%5]}})}))}
// Opt-in, deterministic, disposable data. No writes to demo or personal storage.
let season10=false; // 로그인판: 항상 내 기록으로 시작한다.
function exampleSeason10(){
 let seed=10872;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 return Array.from({length:60},(_,i)=>{
  const target=80+Math.floor(random()*13);
  const r={...emptyRound(),date:new Date(Date.UTC(2025+Math.floor(i/30),0,4+(i%30)*12)).toISOString().slice(0,10),
   course:'예시 골프장',event:'두 시즌 연습용 예시',kind:i%3?'연습':'대회',reviewed:true,
   mental:{focus:2+Math.floor(random()*4),tension:2+Math.floor(random()*4),confidence:2+Math.floor(random()*4)}};
  r.holes=pars.map((p,j)=>{
   const bucket=Math.floor(random()*7),first=[.7,1.5,2.5,4,6,9,13][bucket];
   const putts=random()<[.95,.67,.41,.21,.095,.06,.018][bucket]?1:random()<[0,0,.01,.03,.08,.16,.34][bucket]?3:2;
   return {...makeHole(j),first,putts,tee:p===3?'미기록':random()<.58?'페어웨이':random()<.54?'우':'좌',
    wind:['맞바람','뒷바람','훅바람','슬라이스바람','무풍'][Math.floor(random()*5)],
    shape:random()<.72?'주구질':'반대구질',good:random()<(putts===1?.85:.56)?'예':'아니오',
    routine:random()<.76?'완료':'미완료',strokes:p-2+putts};
  });
  let diff=target-r.holes.reduce((n,h)=>n+h.strokes,0);
  for(let j=0;diff>0;j++){
   const h=r.holes[Math.floor(random()*18)];
   if(h.strokes-h.par>=3)continue;
   h.strokes++;diff--;
   if(h.tee!=='페어웨이'&&!h.penalty&&random()<.2){h.penalty=1;h.penaltyAt=h.par>3?'티샷':'그린 공략'}
  }
  return r;
 });
}

const defaultDB=demo=>({schemaVersion:GolfLabStorage.VERSION,rounds:demo?(season10?exampleSeason10():demoRounds()):[],draft:emptyRound(),hole:0,form:makeHole(0),training:{date:today,minutes:30,checked:[]},yips:null,tests:{},clubs:demo?[{club:'드라이버',carry:218},{club:'7번 아이언',carry:145},{club:'PW',carry:105}]:[],notes:{},recall:demo?RecallUI.samples():[],goal:80,wind:{course:demo?'예시 골프장':'',date:today,hole:0,data:Array.from({length:18},(_,i)=>demo?demoRoundsWind(i):{speed:0,gust:0,dir:0})},plan:'무료',session:null});
function read(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
let detailOpen=false;
let puttingZone={mode:'all',target:40,period:'전체'};
function setPuttingZoneMode(v){if(v==='all'||v==='birdie'){puttingZone.mode=v;render()}}
function setPuttingZoneTarget(v){if(GolfLabPuttingZone.TARGETS.includes(v)){puttingZone.target=v;render()}}
function setAnalysisPeriod(v){cursor=-1;if(analysisTab==='퍼팅')puttingZone.period=v;else period=v;render()}
let storedPrefs=read('golflab-prefs',{}), prefs={demo:season10?true:false,theme:storedPrefs?.theme==='light'?'light':'dark',mode:storedPrefs?.mode==='선수'?'선수':'일반 골퍼'}, storageState=GolfLabStorage.load(localStorage,storageKey(),defaultDB(prefs.demo)), db=storageState.data,storageError=storageState.error,page='today',analysisTab='요약',trainingTab='오늘의 훈련',period='최근 5회',modal='', sim=[0,0,0], noticeTimeout;
function storageKey(){return prefs.demo?'golflab-demo':GolfLabCloud.key()}
function storageMode(){return prefs.demo?'demo':'real'}
function storageBanner(){return storageError?'<div class="storage-warning" role="alert"><strong>기록 저장 확인 필요</strong><p>'+esc(storageError)+'</p>'+btn('기록 백업 및 복원',"openModal('backup')",'full secondary')+'</div>':''}
function showStorageError(message){storageError=message;const el=$('#storage-notice');if(el)el.innerHTML=storageBanner()}
function commitDB(candidate,restore=false){
  if(storageState.blocked&&!restore){showStorageError(storageState.error);toast('원본 보호를 위해 저장을 중단했습니다.');return false}
  if(season10&&prefs.demo){db=candidate;return true}
  try{GolfLabStorage.write(localStorage,storageKey(),candidate)}catch(e){showStorageError('기기에 저장하지 못했습니다. 기록을 유지한 상태에서 다시 시도하거나 백업하세요.');toast('저장하지 못했습니다.');return false}
  db=candidate;storageState={data:db,raw:null,blocked:false,error:''};showStorageError('');if(!prefs.demo)GolfLabCloud.changed();
  try{localStorage.setItem('golflab-prefs',JSON.stringify(prefs))}catch(e){showStorageError('기록은 저장했지만 화면 설정을 저장하지 못했습니다.')}
  return true
}
function save(){return commitDB(db)}
function downloadBackup(raw=false){
  if(storageState.blocked&&!raw){toast('기존 기록 원본을 먼저 내려받아 주세요.');return}
  const data=raw?storageState.raw:JSON.stringify(GolfLabStorage.backup(db,storageMode()),null,2);
  if(data===null){toast('읽을 수 있는 원본이 없습니다.');return}
  try{const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='골프랩_'+(prefs.demo?'예시':'내기록')+'_'+today+(raw?'_원본':'_백업')+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('파일 내려받기를 요청했습니다.')}catch(e){toast('파일 내려받기를 지원하지 않는 환경입니다.')}
}
async function importBackup(file){
  if(!file)return;
  const mode=storageMode(),key=storageKey();
  try{
    if(file.size>GolfLabStorage.MAX_BYTES)throw new Error('백업 파일은 5MB 이하만 복원할 수 있습니다.');
    const candidate=GolfLabStorage.parseBackup(await file.text(),mode,defaultDB(mode==='demo'));
    if(storageKey()!==key)throw new Error('데이터 모드가 변경되었습니다. 다시 선택해 주세요.');
    if(!window.confirm((prefs.demo?'예시 데이터':'내 기록')+' 모드에 라운드 '+candidate.rounds.length+'개와 진행 중 기록을 복원합니다. 현재 모드의 기존 기록 전체를 교체합니다. 먼저 별도 백업을 저장했나요?'))return;
    if(commitDB(candidate,true)){RecallUI.reset();windPreview=null;windState='';windRequest++;TrainingUI.modeChanged();modal='';render();toast('기록을 복원했습니다.')}
  }catch(e){toast(e instanceof SyntaxError?'읽을 수 없는 백업 파일입니다.':e.message||'복원하지 못했습니다.')}
  finally{const input=$('#backup-file');if(input)input.value=''}
}
function backupPanel(){
 return '<p class="body spaced">'+(prefs.demo?'예시 데이터':'내 기록')+' 모드의 라운드, 진행 중 기록, 훈련, 긍정 회상 카드, 바람 메모를 JSON 파일로 보관합니다.</p><p class="small spaced">파일에는 개인 기록이 들어 있습니다. 안전한 위치에 보관하세요.</p><div class="stack spaced">'+(storageState.blocked?btn('기존 원본 파일 내려받기','downloadBackup(true)','full secondary'):btn('기록 백업 파일 내려받기','downloadBackup()','full'))+'</div><div class="field"><label for="backup-file">백업 파일에서 복원</label><input id="backup-file" type="file" accept=".json,application/json" onchange="importBackup(this.files[0])"><small>복원하면 현재 모드의 기록을 교체합니다. 먼저 백업을 보관하세요.</small></div>'+btn('닫기','closeModal()','full secondary')
}
function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(noticeTimeout);noticeTimeout=setTimeout(()=>t.classList.remove('show'),2300)}
function navigate(p,sub){cursor=-1;windState='';windPreview=null;windRequest++;page=p;modal='';if(p==='analysis'&&sub)analysisTab=sub;if(p==='training'&&sub)trainingTab=sub;render();window.scrollTo({top:0,behavior:'instant'});if(p==='wind')windAuto=autoWind()}
function changeMode(){prefs.mode=prefs.mode==='일반 골퍼'?'선수':'일반 골퍼';save();render();toast(prefs.mode+' 모드')}
function toggleDemo(){RecallUI.reset();if(season10&&prefs.demo){season10=false;windPreview=null;windState='';windRequest++;cursor=-1;metric='score';TrainingUI.modeChanged();prefs.demo=false;storageState=GolfLabStorage.load(localStorage,storageKey(),defaultDB(false));db=storageState.data;weeks10=db.goalPlan?.weeks||4;storageError=storageState.error;history.replaceState(null,'',location.pathname);try{localStorage.setItem('golflab-prefs',JSON.stringify(prefs))}catch{storageError=storageError||'화면 설정을 저장하지 못했습니다.'}navigate('today');return}cursor=-1;metric='score';if(!storageState.blocked&&!save())return;windPreview=null;windState="";windRequest++;prefs.demo=!prefs.demo;TrainingUI.modeChanged();storageState=season10?{data:defaultDB(true),error:''}:GolfLabStorage.load(localStorage,storageKey(),defaultDB(prefs.demo));db=storageState.data;weeks10=db.goalPlan?.weeks||4;storageError=storageState.error;try{localStorage.setItem('golflab-prefs',JSON.stringify(prefs))}catch(e){storageError=storageError||'화면 설정을 저장하지 못했습니다.'}render();toast(prefs.demo?'예시 데이터 모드':'내 기록 모드')}
function chosenRounds(scope=period){return GolfLabTraining.recentRounds(db.rounds.filter(r=>r.holes.every(Boolean)),scope==='전체'?0:Number(scope.match(/\d+/)?.[0]||5))}
function stats(rounds){let h=rounds.flatMap(r=>r.holes.filter(Boolean)),gir=h.filter(x=>x.strokes-x.putts<=x.par-2),miss=h.filter(x=>x.strokes-x.putts>x.par-2),fair=h.filter(x=>x.par>3&&['좌','페어웨이','우'].includes(x.tee)),main=h.filter(x=>x.shape==='주구질'),other=h.filter(x=>x.shape==='반대구질'),n=rounds.length;const scores=rounds.map(r=>r.holes.reduce((s,h)=>s+h.strokes,0));return {h,gir,miss,n,scores,score:avg(scores),losses:GolfLabTraining.lossesFor(rounds),metrics:[['파온율',gir.length,h.length],['파온 후 원퍼트율',gir.filter(x=>x.putts===1).length,gir.length],['굿롤률',h.filter(x=>x.good==='예').length,h.filter(x=>x.good==='예'||x.good==='아니오').length],['세이브율',miss.filter(x=>x.strokes<=x.par).length,miss.length],['페어웨이 안착률',fair.filter(x=>x.tee==='페어웨이').length,fair.filter(x=>x.tee!=='미기록').length],['주구질 파온율',main.filter(x=>x.strokes-x.putts<=x.par-2).length,main.length],['반대구질 파온율',other.filter(x=>x.strokes-x.putts<=x.par-2).length,other.length]]}}
const section=(t,ct,right='')=>'<section class="section"><div class="section-title"><h2>'+t+'</h2>'+right+'</div>'+ct+'</section>';
const card=(html,cls='')=>'<div class="card '+cls+'">'+html+'</div>';
const btn=(t,act,cls='')=>'<button class="btn '+cls+'" onclick="'+act+'">'+t+'</button>';
const tab=(t,active,act)=>'<button class="'+(active?'active':'')+'" onclick="'+act+'">'+t+'</button>';
const line=(t,content,sub='')=>'<div class="listrow"><div class="grow"><strong>'+t+'</strong>'+(sub?'<div class="small">'+sub+'</div>':'')+'</div>'+content+'</div>';
const choice=(label,val,act)=>'<button class="choice '+(label===val?'active':'')+'" onclick="'+act+'">'+esc(label==='슬라이스바람'?'슬라이스 바람':label)+'</button>';
const seg=(arr,val,act)=>'<div class="seg">'+arr.map(x=>choice(x,val,act+"('"+x+"')")).join('')+'</div>';
const field=(label,html)=>'<div class="field"><label>'+label+'</label>'+html+'</div>';
const pickInput=(type,html)=>type==='date'||type==='time'?'<span class="pick11">'+html+(type==='date'?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>')+'</span>':html;
const input=(type,value,act,rest='')=>pickInput(type,'<input type="'+type+'" value="'+esc(value)+'" onchange="'+act+'(this.value)" '+rest+'>');
const rating=(label,value,key,method)=>'<div class="rating"><label>'+label+'</label>'+[1,2,3,4,5].map(n=>'<button aria-label="'+label+' '+n+'점" class="choice '+(n===value?'active':'')+'" onclick="'+method+'(\''+key+'\','+n+')">'+n+'</button>').join('')+'</div>';
const noData=(t)=>'<div class="empty">'+icon('clipboard')+'<p>'+t+'</p></div>';
const bar=(label,v,den,suffix='%',cls='')=>'<div class="bar-row"><div class="bar-top"><span>'+label+'</span><span>'+v+suffix+'</span></div><div class="bar"><i class="'+cls+'" style="width:'+Math.min(100,den?v/den*100:0)+'%"></i></div></div>';
function taskInfo(){return TrainingUI.taskInfo()}
function setMental(k,n){db.draft.mental[k]=n;save();render()}

// Course names are in playing order, while holes are indexed by scorecard number.
function roundLayout10(d){
  const list=globalThis.GolfLabWindSource?.courseLayout?.(null,d) || [];
  return Array.from({length:18},(_,i)=>{
    const h=list[i],got=GolfLabPar.at(d,i,db.rounds,h?.par||(h?.shape?.shots?h.shape.shots+2:0));
    return got?{...h,par:got.par,parFrom:got.from}:h;
  });
}
// 골프장을 고르면 홀별 파를 찾아 아직 적지 않은 홀에만 채운다.
function findPars10(){
  const d=db.draft,sign=x=>[x.course,x.front,x.back,x.startHole].join('|'),was=sign(d);
  if(!d.course)return;
  GolfLabPar.load(d).then(found=>{
    if(!found||sign(db.draft)!==was)return;
    const next=GolfLabStorage.clone(db);refreshCard10(next);
    if(!commitDB(next))return;
    const el=document.querySelector('#round-par');
    if(el)el.textContent=parSummary10();else if(page==='record'&&!modal&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||''))render();
  }).catch(()=>{});
}
function roundBlank10(i,d){
  const h=makeHole(i), p=roundLayout10(d)[i]?.par;
  if([3,4,5].includes(p))h.par=h.strokes=p;
  return h;
}
function nextForm10(i,d){
  if(d.holes[i])return {...d.holes[i]};
  const f=roundBlank10(i,d);
  f.par=d.parEdits?.[i]??f.par;
  return f;
}
function cardPar10(d,i,layout){
  return d.holes[i]?.par??d.parEdits?.[i]??layout[i]?.par??pars[i];
}
function parSummary10(item=db){
  const d=item.draft,layout=roundLayout10(d);
  let verified=0,changed=0,total=0;
  pars.forEach((p,i)=>{
    const value=i===item.hole?item.form.par:cardPar10(d,i,layout);
    if(layout[i]?.par)verified++;
    if(value!==(layout[i]?.par??p))changed++;
    total+=value;
  });
  const guessed=layout.some(h=>h?.parFrom==='map');
  const basis=verified===18?guessed?'지도로 추정한 파':'코스 자료 기준':verified===0?'기본 파 72 기준':'일부 기본 파 적용';
  return '총 파 '+total+' · '+basis+(changed?' · '+changed+'홀 변경':'');
}
function refreshCard10(candidate){
  // A schedule change must never erase previous shots or manual construction edits.
  const i=candidate.hole, d=candidate.draft;
  if(d.holes[i])return;
  const f=nextForm10(i,d);
  if(i!==db.hole||!currentHoleChanged())candidate.form=f;
  else candidate.form.par=f.par;
}
function commitSetup10(candidate){
  if(!commitDB(candidate))return;
  const summary=document.querySelector('#round-par');
  if(summary)summary.textContent=parSummary10();
}
function setDraft(k,v){
  if(k==='date'&&!GolfLabStorage.validDate(v)){toast('날짜를 입력해 주세요.');return}
  const candidate=GolfLabStorage.clone(db);
  candidate.draft[k]=v;
  const place=['course','front','back'].includes(k);
  if(place)refreshCard10(candidate);
  commitSetup10(candidate);
  if(place)findPars10();
}
function parConfig10(){
  return '<div class="rd-course"><strong id="round-par" aria-live="polite">'+esc(parSummary10())+'</strong><p class="small">현장과 다르면 기록 화면에서 파를 바꿔 주세요.</p></div>';
}
function setForm(k,v){
  if(k==='par'){
    if(![3,4,5].includes(v))return;
    const next=GolfLabStorage.clone(db);
    (next.draft.parEdits??={})[db.hole]=v;
    next.form.par=v;
    if(next.form.tee===(v===3?'페어웨이':'그린 온'))next.form.tee='미기록';
    commitDB(next);
  }else{db.form[k]=v;save()}
  render();
}
function setPenaltyAt10(v){setForm('penaltyAt',v)}

function setFormNumber(k,v){db.form[k]=Math.max(0,Number(v)||0);save();render()}
function bump(k,n){db.form[k]=Math.max(k==='strokes'||k==='par'?1:0,Math.min(k==='putts'?db.form.strokes:20,(Number(db.form[k])||0)+n));if(db.form.putts>db.form.strokes)db.form.putts=db.form.strokes;if(!db.form.penalty)delete db.form.penaltyAt;save();render()}
function currentHoleChanged(){
  // 아직 저장하지 않은 홀에서 파만 바꾼 것은 기록으로 보지 않습니다. 치지 않은 홀에 기본 타수가 남기 때문입니다.
  const saved=db.draft.holes[db.hole],base=saved||roundBlank10(db.hole,db.draft);
  return Object.keys(db.form).some(key=>(saved||key!=='par')&&db.form[key]!==base[key]);
}
function selectHole(i){
  if(i===db.hole)return;
  // Switching by number must not discard edits or count untouched defaults.
  const changed=currentHoleChanged();
  const candidate=changed?withCurrentHole():GolfLabStorage.clone(db);
  if(!candidate)return;
  candidate.hole=i;
  candidate.form=nextForm10(i,candidate.draft);
  if(!commitDB(candidate))return;
  render();
  if(changed)toast('이전 홀의 변경 내용을 저장했습니다.');
}
// Keep the active form and the round commit in the same storage write.
function withCurrentHole(){
  if(db.form.putts>db.form.strokes||db.form.penalty>db.form.strokes-db.form.putts){
    toast('타수, 퍼팅, 벌타를 확인해 주세요.');
    return null;
  }
  const candidate=GolfLabStorage.clone(db);
  candidate.draft.holes[candidate.hole]={...candidate.form};
  return candidate;
}
function canFinish(){
  return db.draft.holes.every((h,i)=>h||i===db.hole);
}
function saveHole(next){
  const candidate=withCurrentHole();
  if(!candidate)return;
  if(next){
    const holes=candidate.draft.holes;
    const missing=holes.findIndex(h=>!h);
    if(missing!==-1){
      const i=Array.from({length:18},(_,offset)=>(candidate.hole+1+offset)%18).find(j=>!holes[j]);
      candidate.hole=i;
      candidate.form=nextForm10(i,candidate.draft);
    }
  }
  if(!commitDB(candidate))return;
  render();
  toast(db.draft.holes.every(Boolean)?'18홀 저장 완료. 라운드를 완료하면 분석이 열립니다.':'홀 기록을 저장했습니다.');
}
function finishRound(){
  if(!canFinish()){toast('빠진 홀을 먼저 기록해 주세요.');return}
  const candidate=withCurrentHole();
  if(!candidate)return;
  const pendingTraining=TrainingUI.pendingId();
  delete candidate.draft.parEdits;
  if(candidate.draft.reviewed===false)candidate.draft.mental={focus:null,tension:null,confidence:null};
  const finished=candidate.draft;
  candidate.rounds.push(finished);
  candidate.draft=emptyRound();
  candidate.hole=0;
  candidate.form=makeHole(0);
  if(!commitDB(candidate))return;
  GolfLabPar.share(finished);
  TrainingUI.roundAdded(pendingTraining);
  reviewRound10(db.rounds.length-1,true);
}
function finishLabel(){
 return db.draft.holes[db.hole]&&!currentHoleChanged()?'라운드 저장하고 돌아보기':(db.hole+1)+'번 저장하고 라운드 마치기';
}
const reviewScale10={
 focus:['집중','샷을 준비할 때 어디에 집중했나요?',[
 '생각이 복잡해 공에 집중하기 어려웠어요.','다른 생각이 자주 끼어들었어요.','집중이 흐트러져도 종종 되찾았어요.','대부분 목표와 공에 집중했어요.','샷을 정한 뒤 공에만 온전히 집중했어요.']],
 tension:['긴장 조절','샷을 할 때 몸은 어땠나요?',[
 '몸이 굳거나 손이 떨려 스윙하기 어려웠어요.','몸이 자주 굳어 스윙이 끊겼어요.','때때로 몸에 힘이 들어갔어요.','조금 긴장해도 내 리듬을 지켰어요.','연습장처럼 편하고 매끄럽게 움직였어요.']],
 confidence:['자신감','선택한 샷을 얼마나 믿었나요?',[
 '샷을 고른 뒤에도 계속 망설였어요.','결과가 걱정돼 결정을 자주 바꿨어요.','익숙한 샷은 믿고 칠 수 있었어요.','대부분 결정한 대로 자신 있게 쳤어요.','어려운 상황에서도 내 선택을 믿고 쳤어요.']]
};
let reviewState10=null;
function reviewRound10(index,after=false){
  const r=db.rounds[index];
  if(!r)return;
  const previous=r.reviewed===true?r.mental:{};
  reviewState10={index,after,r,answers:{...previous}};
  openModal('review10');
}
function reviewBody10(){
  const {r,answers,after}=reviewState10;
  return '<div class="rd-reflect"><p class="small">'+esc(r.date)+' · '+esc(r.course||'골프장 미입력')+' · 18홀 저장 완료</p><p>이번 라운드 전체를 떠올리며 골라 주세요.</p>'+
    Object.entries(reviewScale10).map(([key,[label,prompt,anchors]])=>'<fieldset><legend>'+label+'</legend><p>'+prompt+'</p>'+
      anchors.map((a,i)=>'<label><input type="radio" name="'+key+'" value="'+(i+1)+'" '+(answers[key]===i+1?'checked':'')+' onchange="reviewState10.answers[this.name]=+this.value"><span>'+(i+1)+'</span>'+a+'</label>').join('')+
    '</fieldset>').join('')+
    '<div class="rd-footer">'+btn(after?'나중에 · 분석 보기':'닫기','closeModal()','secondary')+btn('저장하고 분석 보기','commitReview10()')+'</div></div>';
}
function commitReview10(){
  const state=reviewState10;
  if(!state||db.rounds[state.index]!==state.r){toast('기록을 다시 열어 주세요.');return}
  if(!Object.keys(reviewScale10).every(k=>[1,2,3,4,5].includes(state.answers[k]))){toast('세 항목을 모두 선택해 주세요.');return}
  const next=GolfLabStorage.clone(db);
  Object.assign(next.rounds[state.index],{mental:{...state.answers},reviewed:true});
  if(!commitDB(next))return;
  reviewState10=null;
  navigate('analysis','멘탈·루틴');
  if(state.after)RecallUI.startRound(state.index);
}
function reviewHistory10(){
  const rows=db.rounds.map((r,i)=>({r,i})).reverse().filter(({r})=>r.reviewed!==undefined);
  if(!rows.length)return '';
  return section('라운드 돌아보기',card('<details><summary>최근 기록 · 마음 상태 입력 및 수정</summary>'+
   rows.map(({r,i})=>line(esc(r.date)+' · '+esc(r.course||'골프장 미입력'),btn(r.reviewed?'수정':'입력','reviewRound10('+i+')','secondary smallbtn'),r.holes.reduce((n,h)=>n+h.strokes,0)+'타')).join('')+'</details>'));
}
function recordActions(){
  const primary=canFinish()
    ?btn(finishLabel(),'finishRound()','full')
    :btn('저장하고 다음 홀','saveHole(true)','full');
  return primary+btn('현재 홀만 저장','saveHole(false)','secondary full');
}
function spark(scores){if(!scores.length)return '';let max=Math.max(...scores)+1,min=Math.min(...scores)-1,x=i=>4+(scores.length===1?48:i*94/(scores.length-1)),y=v=>4+26*(max-v)/(max-min);return '<svg class="spark" viewBox="0 0 102 35" role="img" aria-label="최근 스코어 추이"><path d="'+scores.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ')+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+x(scores.length-1)+'" cy="'+y(scores[scores.length-1])+'" r="3" fill="currentColor"/></svg>'}
// Registration totals have no dates or hole data. Never merge them into db.rounds.
function registeredScores(){
  return (db.golfer?.entries||[]).map(e=>e.score).filter(Number.isFinite);
}
function registrationSummary(scores,hasRounds){
  if(!scores.length)return '';
  const heading='실력 등록 스코어 · '+scores.length+'라운드';
  const body='<div class="between spaced"><h3>평균 스코어</h3><strong class="scorebig">'+fmt(avg(scores))+'타</strong></div>'
    +(scores.length>1?line('베스트 스코어','<strong>'+Math.min(...scores)+'타</strong>')+lineChart(scores):'')
    +'<p class="small spaced">입력 순서 · '+scores.join('타, ')+'타</p>';
  if(hasRounds)return card('<details><summary>'+heading+'</summary>'+body+'<p class="small spaced">홀별 라운드 평균과 따로 계산합니다.</p></details>','score-note');
  return card('<h2>'+heading+'</h2>'+body,'score-note');
}
function draftNotice(){
  const holes=db.draft.holes, done=holes.filter(Boolean).length;
  if(!done&&!currentHoleChanged())return '';
  const saved=holes.reduce((sum,h)=>sum+(h?.strokes||0),0);
  const info=done+'/18홀 저장'+(done?' · '+saved+'타':'')
    +(currentHoleChanged()?' · '+(db.hole+1)+'번 홀 수정 중':'');
  const action=done===18&&!currentHoleChanged()
    ?btn('라운드 완료하고 분석 보기','finishRound()','full')
    :btn((canFinish()?'마지막 기록 확인':'기록 이어가기')+' · '+(db.hole+1)+'번 홀',"navigate('record')",'full');
  return card('<h2>진행 중인 라운드</h2><p class="body spaced">'+info+'</p><div class="spaced">'+action+'</div>','score-note');
}
function fold(title,body){
  return '<details class="unfold"><summary>'+title+'</summary>'+body+'</details>';
}
function solutionCard(t,home=false){
  const check=t.name==='질문 하나에 답하기',rest=t.name==='오늘은 쉬기';
  return card('<div class="task-heading"><h2>'+icon('target')+(home?'오늘의 연습':'내게 맞는 연습')+'</h2>'
    +(check||rest?'':'<span class="tag task-time">'+(t.minutes||db.training.minutes)+'분</span>')+'</div>'
    +'<div class="task-title">'+esc(check?t.tasks[0]:t.name)+'</div>'
    +(!home&&(pace!=='라운드'||period!=='최근 5회')?'<small>훈련 추천은 최근 5라운드 기준입니다.</small>':'')
    +(rest?'<p>'+esc(t.tasks[0])+'</p>':check?'':home?homeWhy11(t):fold('추천 이유','<p>'+esc(t.reason)+'</p>'))
    +(!home&&!rest&&db.rounds.length>0&&db.rounds.length<GolfLabTraining.RULES.minGoalRounds?'<small>아직 '+db.rounds.length+'라운드 기록입니다. 반복되는 패턴인지 더 확인해 보세요.</small>':'')
    +btn(check?'답하고 연습 찾기':rest?'안내 보기': '맞춤 훈련 시작',"TrainingUI.startFocus('')",'full task-action')+(rest?'':TrainingUI.libraryLink()),'task-card solution');
}
function home(){return home11()}
function lineChart(scores){if(!scores.length)return noData('완료한 라운드가 필요합니다.');let W=320,H=126,min=Math.min(...scores)-2,max=Math.max(...scores)+2,px=i=>25+(scores.length===1?135:i*270/(scores.length-1)),py=v=>12+(max-v)/(max-min)*83;return '<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="스코어 추이">'+[min,(min+max)/2,max].map(v=>'<line class="grid" x1="25" x2="300" y1="'+py(v)+'" y2="'+py(v)+'"/><text x="0" y="'+(py(v)+4)+'">'+Math.round(v)+'</text>').join('')+'<path d="'+scores.map((v,i)=>(i?'L':'M')+px(i)+' '+py(v)).join(' ')+'"/>'+scores.map((v,i)=>'<circle cx="'+px(i)+'" cy="'+py(v)+'" r="4"/><text text-anchor="middle" x="'+px(i)+'" y="'+(py(v)-8)+'">'+v+'</text><text text-anchor="middle" x="'+px(i)+'" y="119">'+(i+1)+'회</text>').join('')+'</svg>'}
function compareRows(s,group,groups){return groups.map(g=>{let a=s.h.filter(h=>h[group]===g);return '<tr><td>'+g+'</td><td>'+a.length+'홀</td><td>'+pct(a.filter(h=>h.strokes-h.putts<=h.par-2).length,a.length)+'</td><td>'+fmt(avg(a.map(h=>h.strokes-h.par)))+'</td></tr>'}).join('')}
function patternRows(rounds){let pairs=rounds.flatMap(r=>GolfLabTraining.playOrder(r).map((h,i,a)=>[h,a[i+1]]).filter(a=>a.every(Boolean)));let result=[['버디 후 보기 이상',pairs.filter(([a])=>a.strokes<a.par),([,b])=>b.strokes>b.par],['보기 후 연속 보기 이상',pairs.filter(([a])=>a.strokes>a.par),([,b])=>b.strokes>b.par],['더블보기 후 파 이하 회복',pairs.filter(([a])=>a.strokes>=a.par+2),([,b])=>b.strokes<=b.par]];return result.map(([label,arr,f])=>line(label,'<strong class="num">'+pct(arr.filter(f).length,arr.length)+'</strong>',arr.filter(f).length+'/'+arr.length+'회')).join('')}
// 직접 기록된 기회만 분모에 넣는다. 0퍼트 홀에는 퍼팅 기회가 없다.
function keyRates(s){
  const putting=s.h.filter(x=>x.putts>0);
  return [['페어웨이 안착률',...s.metrics[4].slice(1)],s.metrics[0],
    ['어프로치 세이브율',...s.metrics[3].slice(1)],
    ['원퍼트율',putting.filter(x=>x.putts===1).length,putting.length]];
}
function rateGraph([title,a,b],index){
  const rate=pct(a,b);
  return '<div class="rate"><div>'+title+(index===0||index===2?' <small>추정</small>':'')+'</div>'
    +'<div class="rate-value"><strong>'+rate+'</strong><small>'+(b?a+' / '+b+'홀':'기록 없음')+'</small></div>'
    +'<div class="rate-track" aria-hidden="true">'+(b?'<i style="width:'+a/b*100+'%"></i>':'')+'</div></div>';
}
// 값이 없는 라운드는 점도 선도 그리지 않는다. 0%는 기록이다.
function trendLine(values,low=0,high=100){
  const n=values.length, x=i=>n===1?150:150/n*(2*i+1);
  const y=v=>106-88*(v-low)/(high-low||1);
  const valid=Number.isFinite;
  let d='',dots='',area='',from=0;
  values.forEach((v,i)=>{
    if(!valid(v))return;
    const a=x(i),b=y(v);
    d+=(valid(values[i-1])?' L':' M')+a+' '+b;
    if(!valid(values[i-1])){from=a;area+=' M'+a+' '+b}else area+=' L'+a+' '+b;
    if(!valid(values[i+1]))area+=' V106H'+from+'Z';
    if(n<=20||i===n-1||!valid(values[i+1])||!valid(values[i-1]))
      dots+='<circle cx="'+a+'" cy="'+b+'" r="'+(i===n-1?5:3.4)+'" vector-effect="non-scaling-stroke"/>';
  });
  return '<svg class="gl-line" aria-hidden="true" viewBox="0 0 300 124" preserveAspectRatio="none">'+
    '<path class="guide" d="M0 18H300M0 62H300M0 106H300"/><path class="shade11" d="'+area+'"/><path class="trace" d="'+d+'"/>'+dots+'</svg>';
}
function distanceBins(rounds){
  const holes=rounds.flatMap(r=>r.holes).filter(h=>h&&Number.isFinite(h.first)&&h.first>0&&Number.isInteger(h.putts)&&h.putts>0);
  const edges=[0,1,2,3,5,7,Infinity];
  return edges.slice(1).map((hi,i)=>{
    const lo=edges[i],rows=holes.filter(h=>h.first>lo&&h.first<=hi);
    const n=rows.length,made=rows.filter(h=>h.putts===1).length;
    return {n,made,rate:n?100*made/n:null,label:hi===Infinity?'7 초과':lo+'~'+hi};
  });
}
function puttByDistance(rounds){
  const bins=distanceBins(rounds);
  const head='<div class="between"><h2>거리별 원퍼트율</h2><small>단위 m</small></div>';
  if(!bins.some(b=>b.n))return head+'<p class="body spaced">기록 화면에서 첫 퍼팅 거리를 입력하면 거리별 성공률이 보여요.</p>';
  return head+'<p class="small spaced">첫 퍼팅으로 공을 넣은 비율이에요.</p>'
    +'<div class="distance-plot">'+trendLine(bins.map(b=>b.rate))
    +bins.map((b,i)=>'<strong style="left:'+((i+.5)*100/6)+'%;top:'+(b.n?(106-.88*b.rate)*100/124:50)+'%">'+pct(b.made,b.n)+'</strong>').join('')+'</div>'
    +'<div class="distance-labels">'+bins.map(b=>'<div>'+b.label+'<small>'+(b.n?b.made+'/'+b.n:'—')+'</small></div>').join('')+'</div>'
    +'<p class="small spaced">성공 / 시도 · 예를 들어 3m는 2~3m에 넣어요.</p>';
}
const trendTips=[
  '파4·5에서 좌·페어웨이·우 중 페어웨이를 선택한 비율이에요. 예전 중앙 표시는 제외해요.',
  '파3는 한 번, 파4는 두 번, 파5는 세 번 안에 공을 그린에 올린 비율이에요.',
  '파온을 놓치고도 파나 더 좋은 점수로 마친 비율이에요.',
  '퍼팅한 홀 중 한 번에 넣은 비율이에요.'
];
// Calendar buckets follow the date entered at the course, independent of the device time zone.
let pace='라운드', metric='score', cursor=-1, span=6;
const unitNames={주간:'주',월간:'개월',라운드:'회'};
function calendarKey(date,mode){
  if(mode==='월간')return date.slice(0,7)+'-01';
  const d=new Date(date+'T00:00:00Z');
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
function offsetDate(key,mode,count){
  const d=new Date(key+'T00:00:00Z');
  if(mode==='월간')d.setUTCMonth(d.getUTCMonth()+count);
  else d.setUTCDate(d.getUTCDate()+count*7);
  return d.toISOString().slice(0,10);
}
const monthDay=k=>Number(k.slice(5,7))+'.'+Number(k.slice(8,10));
function groupRounds(rounds,mode,n){
  if(!rounds.length)return [];
  if(mode==='라운드')return rounds.map((r,i)=>({key:r.date,label:monthDay(r.date),title:r.date.replaceAll('-','.')+' · '+(i+1)+'회차',rows:[r]}));
  const end=calendarKey(rounds.at(-1).date,mode);
  const groups=Array.from({length:n},(_,i)=>{
    const key=offsetDate(end,mode,i+1-n), month=Number(key.slice(5,7))+'월';
    const until=new Date(key+'T00:00:00Z');until.setUTCDate(until.getUTCDate()+6);
    return {key,label:mode==='월간'?month:monthDay(key),title:mode==='월간'?key.slice(0,4)+'년 '+month:
      key.slice(0,4)+'.'+monthDay(key)+' ~ '+monthDay(until.toISOString()),rows:[]};
  });
  const map=new Map(groups.map(g=>[g.key,g]));
  rounds.forEach(r=>map.get(calendarKey(r.date,mode))?.rows.push(r));
  return groups;
}
const lossLabels={penalty:'벌타',putting:'쓰리 퍼팅',green:'파온 미스',other:'그 밖의 샷'};
const lossHelp={penalty:'벌타로 잃은 타수예요.',putting:'한 홀에서 퍼팅을 세 번 이상 해서 잃은 타수예요.',green:'파온을 놓친 홀에서 잃은 타수예요. 벌타와 쓰리 퍼팅은 뺐어요.',other:'위 세 가지에 들지 않는 타수예요.'};
const measures=[
  ['score','평균 스코어','18홀을 마친 라운드의 평균 타수예요.','타'],
  ...['페어웨이 안착률','파온율','어프로치 세이브율','원퍼트율'].map((name,i)=>['r'+i,name,trendTips[i],'%']),
  ['roll','굿롤률','굿롤 여부를 답한 홀 중 잘 굴렸다고 기록한 비율이에요.','%'],
  ['routine','루틴 수행률','루틴을 기록한 홀 중 끝까지 지킨 비율이에요.','%'],
  ['girPutt','파온 후 원퍼트율','파온한 홀 중 한 번에 넣은 비율이에요.','%'],
  ['main','주구질 파온율','주구질로 친 홀 중 파온한 비율이에요.','%'],
  ['opposite','반대구질 파온율','반대구질로 친 홀 중 파온한 비율이에요.','%'],
  ...Object.keys(lossLabels).map(k=>[k,lossLabels[k],lossHelp[k],'타']),
  ...['집중','긴장 조절','자신감'].map((t,i)=>[['focus','tension','confidence'][i],t,'라운드 뒤 입력한 점수의 평균이에요. 미응답은 제외해요.','점'])
].map(([key,name,help,unit])=>({key,name,help,unit}));
const getMeasure=k=>measures.find(m=>m.key===k);
function measured(rows){
  if(!rows.length)return {};
  const s=stats(rows), values={score:s.score};
  const routine=s.h.filter(h=>h.routine==='완료'||h.routine==='미완료');
  const rates=[...keyRates(s),s.metrics[2],['',routine.filter(h=>h.routine==='완료').length,routine.length],s.metrics[1],s.metrics[5],s.metrics[6]];
  rates.forEach(([,a,b],i)=>{values[measures[i+1].key]=b?a*100/b:null});
  Object.keys(lossLabels).forEach(k=>values[k]=0);loss10(rows).forEach(x=>values[x.key]=x.value);
  for(const k of ['focus','tension','confidence']){
    const nums=rows.map(r=>rating10(r,k)).filter(v=>v>=1&&v<=5);
    values[k]=nums.length?avg(nums):null;
  }
  return values;
}
function measureText(m,v){
  return Number.isFinite(v)?(m.unit==='%'?String(+fmt(v)):fmt(v))+m.unit:'—';
}
function deltaText(m,a,b,mode){
  if(!Number.isFinite(a)||!Number.isFinite(b))return '';
  const delta=Math.round(Number(fmt(a))*10)-Math.round(Number(fmt(b))*10);
  const prior={주간:'전주',월간:'전월',라운드:'직전 라운드'}[mode];
  const good=m.unit==='타'?delta<0:delta>0;
  return '<span class="pace-delta '+(!delta?'even':good?'gain':'drop')+'">'+prior+' 대비 '+(!delta?'같음':(delta>0?'+':'−')+Math.abs(delta)/10+(m.unit==='%'?'%p':m.unit))+'</span>';
}
function setPace(v){
  pace=v;cursor=-1;render();
  document.querySelector('.pace-toggle [aria-pressed="true"]')?.focus?.({preventScroll:true});
}
function setSpan(n){span=Number(n);cursor=-1;render()}
function chooseMetric(k,fromHome=false){
  metric=k;cursor=-1;
  if(fromHome){pace='라운드';period='최근 5회';navigate('analysis','요약')}
  else render();
  if(fromHome)document.querySelector('.focus-plot')?.scrollIntoView?.({block:'start'});
}
function probe(i){
  cursor=i;
  const el=document.querySelector('.focus-plot');
  const groups=chartGroups();
  const scroll=el.querySelector('.plot-scroll')?.scrollLeft||0;
  el.innerHTML=plotBody(groups);
  const track=el.querySelector('.plot-scroll');if(track)track.scrollLeft=scroll;
  el.querySelector('[aria-current="true"]')?.focus({preventScroll:true});
}
function chartGroups(){
  const rounds=chosenRounds(pace==='라운드'?period:'전체');
  return groupRounds(rounds,pace,span).map(g=>({...g,v:measured(g.rows)}));
}
// Break both the line and its shaded area wherever there is no measurement.
function plotLevel(v,min,max){
  return !Number.isFinite(v)||max===min?60:+(98-74*(v-min)/(max-min)).toFixed(2);
}
function plotLine(values,selected,uid){
  const finite=values.filter(Number.isFinite);
  if(!finite.length)return '';
  const min=Math.min(...finite),max=Math.max(...finite);
  const x=i=>+(300*(i+.5)/values.length).toFixed(2);
  const y=v=>plotLevel(v,min,max);
  let line='',area='',dots='',start,run=[];
  values.forEach((v,i)=>{
    if(!Number.isFinite(v))return;
    const prev=Number.isFinite(values[i-1]),next=Number.isFinite(values[i+1]);
        if(!prev){start=x(i);run=[]}
    run.push([x(i),y(v)]);
    if(!next){const path=curve11(run);line+=' '+path;area+=' '+path+' V120 H'+start+' Z'}
    dots+='<i class="plot-dot'+(i===selected?' picked':'')+'" style="left:'+x(i)/3+'%;top:'+y(v)/1.2+'%"></i>';
  });
  return '<svg aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="none"><defs><linearGradient id="'+uid+'" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".4"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>'
   +'<path class="plot-grid" d="M0 24H300M0 61H300M0 98H300"/><path fill="url(#'+uid+')" d="'+area+'"/><path class="path-glow" d="'+line+'"/><path class="path-main" d="'+line+'"/></svg>'+dots;
}
function plotBody(groups){
  const m=getMeasure(metric), vals=groups.map(g=>g.v[metric]);
  const i=cursor>=0&&cursor<groups.length?cursor:groups.length-1, g=groups[i];
  const title=m.name+(['r2'].includes(metric)?' · 추정':'');
  const view='<div class="plot-controls"><label class="metric-picker"><select aria-label="그래프 지표" onchange="chooseMetric(this.value)">'+measures.map(o=>'<option value="'+o.key+'" '+(o===m?'selected':'')+'>'+o.name+(['r2'].includes(o.key)?' · 추정':'')+'</option>').join('')+'</select></label></div>';
  const value=vals[i], valid=Number.isFinite(value);
  const active='<div class="plot-read" aria-live="polite"><div><strong>'+ (valid?measureText(m,value).slice(0,-1):'—')+'</strong><b>'+m.unit+'</b></div>'
    +deltaText(m,value,vals[i-1],pace)+'</div><div class="plot-date">'+esc(g.title)+' · '+(g.rows.length?g.rows.length+'라운드':'기록 없음')+(valid||!g.rows.length?'':' · 항목 미기록')+'</div>';
  const count=vals.filter(Number.isFinite).length;
  const finite=vals.filter(Number.isFinite);
  const min=Math.min(...finite), max=Math.max(...finite);
  const level=v=>plotLevel(v,min,max)/1.2;
  const track='<div class="plot-scroll"><div class="plot-track" style="min-width:'+groups.length*44+'px"><div class="plot-ink">'+plotLine(vals,i,'measureFill')+'</div>'
    +groups.map((p,j)=>'<button type="button" aria-label="'+esc(p.title)+' '+title+' '+measureText(m,vals[j])+'" aria-current="'+(j===i)+'" onclick="probe('+j+')"><span class="plot-num" style="--v:'+level(vals[j])+'">'+(vals[j]==null?'—':+fmt(vals[j]))+'</span><span>'+p.label+'</span></button>').join('')+'</div></div>';
  return view+active+(count?track:'<p class="plot-missing">이 기간에 '+title+' 기록이 없어요.</p>')
    +(count===1?'<p class="plot-note">'+(pace==='월간'?'한 달치 기록이에요. 주간이나 라운드별로 비교해 보세요.':pace==='주간'?'한 주치 기록이에요. 라운드별로 비교해 보세요.':'다음 라운드부터 변화를 볼 수 있어요.')+'</p>':'')
    +'<details class="plot-info"><summary>수치 읽는 법</summary><p>'+m.help+' '+(pace==='주간'?'월요일부터 일요일까지 묶어요. ':'')+(pace==='라운드'?'':'마지막 라운드가 속한 기간부터 거꾸로 세요. ')+'기록이 없는 구간은 비워 둬요.'+(m.unit==='%'?' %p는 두 비율의 차이예요.':'')+'</p></details>';
}
function paceSwitch(){
  const options=pace==='라운드'?['최근 5회','최근 10회','최근 20회','전체']:[6,12].map(n=>'최근 '+n+unitNames[pace]);
  return '<div class="pace-row"><div class="pace-toggle" role="group" aria-label="그래프 간격">'+['라운드','주간','월간'].map(v=>
    '<button aria-pressed="'+(pace===v)+'" onclick="setPace(\''+v+'\')">'+v+'</button>').join('')+'</div>'
    +'<label class="pace-range"><select aria-label="그래프 기간" onchange="'+(pace==='라운드'?'setAnalysisPeriod(this.value)':'setSpan(this.value.match(/\\d+/)[0])')+'">'
    +options.map((v,i)=>'<option '+((pace==='라운드'?v===period:span===[6,12][i])?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>';
}
function homeFocus(s,top,registered){
  if(!s.n)return '<section class="pulse-home blank"><h2>'+(registered.length?'등록 평균':'나의 경기력')+'</h2>'
    +(registered.length?'<strong>'+fmt(avg(registered))+'<b>타</b></strong>'+spark(registered):'')
    +'<p>18홀을 마치면 어디서 타수를 잃었는지, 지난 라운드와 어떻게 달라졌는지 보여드려요.</p>'+btn('전체 분석',"navigate('analysis','요약')",'pulse-link')+'</section>';
  const rows=chosenRounds('최근 5회'), key=top.value?top.key:'score';
  const values=rows.map(r=>+fmt(measured([r])[key]));
  const label=top.value?lossLabels[key]:'파보다 더 친 홀 없음';
  const lo=Math.min(...values),hi=Math.max(...values);
  return '<section class="pulse-home"><div class="pulse-head"><h2>'+(top.value?'가장 많이 잃은 타수':'평균 스코어')+'</h2><small>최근 '+s.n+'라운드 평균</small></div>'
    +'<div class="pulse-main"><div><strong>'+fmt(top.value||s.score)+'<b>타</b></strong><div class="loss-name">'+label+'</div></div>'
    +(top.value?'<div class="pulse-side">평균 스코어<b>'+fmt(s.score)+'<small>타</small></b></div>':'')+'</div>'
    +'<div class="pulse-graph" role="img" aria-label="'+esc(getMeasure(key).name)+' 라운드별 변화 '+values.join(', ')+'타">'+plotLine(values,values.length-1,'homeFill')
    +rows.map((r,i)=>'<span style="left:'+100*(i+.5)/rows.length+'%">'+monthDay(r.date)+'</span><em style="left:'+100*(i+.5)/rows.length+'%;top:'+plotLevel(values[i],lo,hi)/1.2+'%">'+values[i]+'</em>').join('')+'</div>'
    +'<div class="pulse-bottom">'+(deltaText(getMeasure(key),values.at(-1),values.at(-2),'라운드')||'<small>첫 라운드</small>')+btn('전체 분석',"chooseMetric('"+key+"',true)",'pulse-link')+'</div></section>';
}
let practiceFocus='';
const onGreen10=h=>h.strokes-h.putts<=h.par-2;
const sum10=(a,get)=>a.reduce((n,x)=>n+get(x),0);
const rating10=(r,k)=>r.reviewed===false||(!r.reviewed&&['focus','tension','confidence'].every(x=>r.mental?.[x]===3))?null:r.mental?.[k];
const percent10=(a,test)=>a.length?Math.round(100*a.filter(test).length/a.length):null;
const percentText10=n=>n==null?'—':n+'%';
const focusBtn10=(key,label)=>btn(label,"TrainingUI.startFocus('"+key+"')",'full spaced');
function loss10(rounds){
  const totals={penalty:0,putting:0,green:0,other:0};
  for(const r of rounds)for(const h of r.holes){
    if(!h)continue;
    const x=GolfLabTraining.splitHole(h);
    totals.penalty+=x.penalty;totals.putting+=x.putting;
    totals[onGreen10(h)?'other':'green']+=x.other;
  }
  return Object.entries(totals).filter(([,n])=>n).map(([key,n])=>({key,label:lossLabels[key],value:n/rounds.length})).sort((a,b)=>b.value-a.value);
}
function rank10(rows){
 const losses=loss10(rows);
 return section('타수를 잃는 순서',card(
 (losses.length?lossBars11(rows)+
 fold('어떻게 나눴나요','<p>최근 '+rows.length+'라운드 평균이에요. 파보다 더 친 타수에서 벌타, 쓰리 퍼팅을 먼저 빼고 나머지를 파온 미스로 봐요.</p>'):'<p>파보다 더 친 홀이 없어요.</p>')));
}
function analysisSummary(registered){return analysis11(registered)}
function puttInsight10(rounds){
 const b=distanceBins(rounds), holes=rounds.flatMap(r=>r.holes).filter(h=>h.first>5&&h.first<=10&&h.putts>0);
 const far=percent10(holes,h=>h.putts===1);
 let text='첫 퍼팅 거리를 더 기록하면 약한 거리를 알려 드려요.',key='';
 if(b[2].n>=5&&b[3].n>=5){
   const diff=Math.round(b[2].rate)-Math.round(b[3].rate);
   text=diff>0?'3~5m가 2~3m보다 '+diff+'%p 낮아요.':'2~3m와 3~5m 차이가 크지 않아요.';
   if(diff>=15&&holes.length>=5&&Math.abs(far-Math.round(b[3].rate))<=10){
    key='3~5m';text+=' 3m와 5m를 번갈아 치며 출발 방향을 맞춰 보세요.';
   }
 }
 if(!key){
  const weak=b.slice(0,3).find(x=>x.n>=5&&x.rate<50);
  if(weak){key=weak.label+'m';text=key+'에서 절반 넘게 놓쳤어요. 출발 방향부터 맞춰 보세요.'}
 }
 return section('퍼팅 종합 분석',card('<p class="body">'+text+'</p>'+(key?focusBtn10(key,key+' 추천 연습'):b.some(x=>x.n)?focusBtn10('putting','퍼팅 연습 보기'):'')));
}
// 한 화면에 그림 하나, 한 줄 결론 하나. 버튼으로 넘겨 본다.
let patternPick='홀 종류', mentalPick='focus', comparePick='wind';
const pick11=(items,now,name)=>'<div class="pick-row" role="group">'+items.map(([k,t,sub])=>'<button aria-pressed="'+(k===now)+'" onclick="'+name+'=\''+k+'\';render()">'+t+(sub?'<b>'+sub+'</b>':'')+'</button>').join('')+'</div>';
const barRow11=(name,value,text,sub='',top=false)=>'<div class="brow11'+(top?' top':'')+(sub.length<12?' in':'')+'"><span>'+name+'</span><i><u style="width:'+Math.max(0,Math.min(100,value||0)).toFixed(0)+'%"></u></i><b>'+text+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>';
function patterns10(rounds){
 const h=rounds.flatMap(r=>r.holes);
 const views={
  '홀 종류':()=>{
   const par=[3,4,5].map(p=>{const a=h.filter(x=>x.par===p);return {p,n:a.length,g:percent10(a,onGreen10),score:avg(a.map(x=>x.strokes))}});
   const order=par.filter(x=>x.n>=5).sort((a,b)=>a.g-b.g),weak=order.length>1&&order[0].g<order.at(-1).g?order[0]:null;
   return [weak?'파'+weak.p+'에서 파온 미스가 가장 많아요':'아직 뚜렷한 차이가 없어요',
    '<p class="small">파온율</p>'+par.map(x=>barRow11('파'+x.p,x.g,percentText10(x.g),x.n?'평균 '+fmt(x.score)+'타':'기록 없음',x===weak)).join(''),'green'];
  },
  '티샷':()=>{
   const tee=h.filter(x=>x.par>3&&['좌','우','페어웨이'].includes(x.tee));
   if(!tee.length)return ['티샷 방향을 기록해 주세요','','tee'];
   const n=v=>tee.filter(x=>x.tee===v).length,parts=[['왼쪽',n('좌')],['페어웨이',n('페어웨이')],['오른쪽',n('우')]],l=parts[0][1],r=parts[2][1];
   const side=l+r>=6&&Math.max(l,r)/(l+r)>=.6?(l>r?'왼쪽':'오른쪽'):'';
   const share=parts.map(x=>Math.round(100*x[1]/tee.length)),miss=tee.filter(x=>x.tee!=='페어웨이');
   return [side?'티샷 미스는 '+side+'이 많아요':'한쪽으로 쏠리지 않아요',
    '<div class="tee-fan" role="img" aria-label="'+parts.map((x,i)=>x[0]+' '+share[i]+'%').join(', ')+'">'+parts.map((x,i)=>'<div class="'+(i===1?'mid':x[0]===side?'top':'')+'" style="flex-grow:'+Math.max(12,share[i])+'"><b>'+share[i]+'%</b><span>'+x[0]+'</span></div>').join('')+'</div>'+
    barRow11('페어웨이 놓친 뒤 파온',percent10(miss,onGreen10),percentText10(percent10(miss,onGreen10))),'tee'];
  },
  '경기 흐름':()=>{
   const group=rounds.map(r=>GolfLabTraining.playOrder(r));
   const data=[[0,3,'시작 3홀'],[3,15,'중간 12홀'],[15,18,'마지막 3홀']].map(([a,b,title])=>{
    const part=group.flatMap(x=>x.slice(a,b));
    return {title,over:avg(part.map(x=>x.strokes-x.par)),g:percent10(part,onGreen10),pen:sum10(part,x=>x.penalty),putt:part.filter(x=>x.putts>=3).length};
   });
   const worst=data.slice().sort((a,b)=>b.over-a.over)[0],same=data.every(x=>Math.abs(x.over-worst.over)<.05),max=Math.max(.1,...data.map(x=>x.over));
   return [same?'처음부터 끝까지 비슷해요':worst.title+'에서 가장 많이 잃어요',
    '<p class="small">한 홀에 파보다 더 친 타수</p>'+data.map(x=>barRow11(x.title,x.over/max*100,(x.over>0?'+':'')+fmt(x.over)+'타','파온 '+percentText10(x.g)+' · 벌타 '+x.pen+' · 쓰리 퍼팅 '+x.putt,!same&&x===worst)).join(''),worst.title==='시작 3홀'?'tension':'routine'];
  }
 };
 if(patternPick==='퍼팅')return pick11(patternTabs11,patternPick,'patternPick')+card(puttByDistance(rounds))+puttInsight10(rounds);
 const [head,body,key]=(views[patternPick]||views['홀 종류'])();
 return pick11(patternTabs11,patternPick,'patternPick')+card('<h2 class="one-line">'+head+'</h2>'+body+focusBtn10(key,'추천 연습 보기'),'one-view');
}
const patternTabs11=['홀 종류','티샷','경기 흐름','퍼팅'].map(x=>[x,x]);
function mental10(rounds){
 const names={focus:'집중',tension:'긴장 조절',confidence:'자신감'},key=names[mentalPick]?mentalPick:'focus';
 const list=Object.keys(names).map(k=>({k,vals:rounds.map(r=>rating10(r,k))})).map(x=>({...x,v:avg(x.vals.filter(Number.isFinite))}));
 const now=list.find(x=>x.k===key),valid=now.vals.filter(Number.isFinite),delta=valid.at(-1)-valid[0];
 const score=test=>rounds.filter((r,i)=>Number.isFinite(now.vals[i])&&test(now.vals[i])).map(r=>sum10(r.holes,h=>h.strokes)),high=score(v=>v>=4),low=score(v=>v<=2);
 const cue={focus:'치기 전에 목표 한 곳만 보세요.',tension:'길게 내쉬고 어깨 힘을 빼세요.',confidence:'잘 맞았던 샷 하나를 떠올리세요.'}[key];
 const holes=rounds.flatMap(r=>r.holes),did=['완료','미완료'].map(k=>percent10(holes.filter(h=>h.routine===k),h=>h.strokes<=h.par));
 const box=(t,a)=>a.length?'<div><small>'+t+'</small><b>'+fmt(avg(a))+'타</b></div>':'';
 const buttons=pick11(list.map(x=>[x.k,names[x.k],Number.isFinite(x.v)?fmt(x.v)+'점':'—']),key,'mentalPick');
 return card(valid.length?'<h2 class="one-line">'+names[key]+' '+(valid.length<2?fmt(now.v)+'점':delta?Math.abs(delta)+'점 '+(delta>0?'올랐어요':'낮아졌어요'):'그대로예요')+'</h2>'+'<div class="vivid11">'+smallPlot10(rounds,now.vals,1,5,'점')+'</div>'+buttons+
  '<div class="duo11">'+box('4~5점인 날',high)+box('1~2점인 날',low)+'</div><p class="cue11">'+cue+'</p>'+focusBtn10(key,'추천 훈련 보기')
  :'<h2 class="one-line">아직 기록이 없어요</h2><p>18홀을 저장한 뒤 돌아보기를 적으면 보여요.</p>'+buttons,'one-view')+
 section('루틴을 지킨 홀',card('<p class="small">파 또는 더 좋은 점수로 마친 비율</p>'+barRow11('지킨 홀',did[0],percentText10(did[0]),'',true)+barRow11('못 지킨 홀',did[1],percentText10(did[1])),'good-bars'));
}
function smallPlot10(rows,vals,low,high,unit=''){
 if(!vals.some(Number.isFinite))return '<p class="small spaced">선택한 조건은 아직 기록이 없어요.</p>';
 const ticks=arr=>'<div class="ticks10">'+arr.map(x=>'<span>'+x+'</span>').join('')+'</div>';
 return '<div class="chart10"><div style="min-width:'+rows.length*52+'px">'+ticks(vals.map(v=>v==null?'—':(+fmt(v))+unit))+trendLine(vals,low,high)+ticks(rows.map(r=>monthDay(r.date)))+'</div></div>';
}
let filter10={wind:'맞바람',shape:'주구질'},axis10={wind:0,shape:0};
function splitCompare10(rounds){
 const metrics=[['파온율',a=>percent10(a,onGreen10)],['파 비율',a=>percent10(a,x=>x.strokes===x.par)],['파 대비',a=>a.length?avg(a.map(h=>h.strokes-h.par)):null]];
 const kinds={wind:['바람별','맞바람','뒷바람','훅바람','슬라이스바람','무풍'],shape:['구질별','주구질','반대구질']},key=kinds[comparePick]?comparePick:'wind',opts=kinds[key].slice(1);
 const ix=axis10[key],get=metrics[ix][1],display=v=>v==null?'—':ix===2?(v>0?'+':'')+fmt(v)+'타':v+'%';
 const holes=v=>rounds.flatMap(r=>r.holes.filter(h=>h[key]===v)),data=opts.map(k=>{const a=holes(k);return {k,n:a.length,v:get(a)}});
 const top=pick11(Object.entries(kinds).map(([k,v])=>[k,v[0]]),key,'comparePick');
 if(!data.some(x=>x.n))return top+card('<h2 class="one-line">아직 기록이 없어요</h2><p>라운드 기록의 상세 기록에서 '+(key==='wind'?'바람':'구질')+'을 고르면 보여요.</p>','one-view');
 const good=data.filter(x=>x.n>=5).sort((a,b)=>ix===2?b.v-a.v:a.v-b.v),worst=good.length>1&&good[0].v!==good[1].v&&ix!==1?good[0]:null;
 const max=ix===2?Math.max(.1,...data.map(x=>Math.abs(x.v||0))):100;
 const chips='<div class="chip-row" role="group">'+metrics.map(([m],j)=>'<button aria-pressed="'+(ix===j)+'" onclick="axis10.'+key+'='+j+';render()">'+m+'</button>').join('')+'</div>';
 return top+card('<h2 class="one-line">'+(worst?worst.k+(key==='wind'?'일 때':'에서')+' 가장 어려워요':metrics[ix][0]+' 비교')+'</h2>'+chips+
  data.map(x=>barRow11(x.k,x.v==null?0:Math.abs(x.v)/max*100,display(x.v),x.n?x.n+'홀':'기록 없음',x===data.find(y=>y.k===worst?.k))).join('')+
  (key==='wind'?'<p class="small">훅바람은 왼쪽, 슬라이스바람은 오른쪽으로 불어요.</p>':''),'one-view');
}
// Largest remainder rounding in tenths of a stroke.
function allocate10(rows,gap){
 const losses=loss10(rows),sum=sum10(losses,x=>x.value);
 if(!sum||gap<=0)return [];
 const units=Math.round(10*Math.min(sum,gap));
 const parts=losses.map(x=>{const v=x.value*units/sum;return {...x,t:Math.floor(v),rest:v%1}});
 const left=units-sum10(parts,x=>x.t);
 parts.slice().sort((a,b)=>b.rest-a.rest).slice(0,left).forEach(x=>x.t++);
 return parts.filter(x=>x.t);
}
let weeks10=db.goalPlan?.weeks||4;
function startGoal10(){
 const rows=chosenRounds(),s=stats(rows);
 if(!rows.length||db.goal>=s.score)return;
 const goalPlan={start:today,weeks:weeks10,target:db.goal,baseline:s.score,count:db.rounds.length};
 if(commitDB({...db,goalPlan})){render();toast('목표를 저장했어요.')}
}
function goals10(rows,registered){
 const base=rows.length?stats(rows).score:avg(registered),gap=Math.round((base-db.goal)*10)/10,plan=allocate10(rows,gap);
 let body=field('목표 스코어',input('number',db.goal,'setGoal','min="50" max="180"'))+line(rows.length?'평균 스코어':'등록 평균',fmt(base)+'타');
 if(!rows.length)body+='<p>18홀을 저장하면 목표까지 어느 부분에서 줄일지 계산해요.</p>';
 else if(gap<=0)body+='<h3>평균 스코어가 목표에 도달했어요.</h3>';
 else {
  const assigned=sum10(plan,x=>x.t);
  body+='<div class="goal10"><small>목표까지</small><strong>'+fmt(gap)+'타</strong></div>'+plan.map(x=>bar(x.label,(x.t/10).toFixed(1),gap,'타')).join('')+
  '<p class="small spaced">파보다 많이 친 홀에서 잃은 타수 비중에 따라 나눈 연습 목표예요. '+(gap*10>assigned?'남은 '+fmt(gap-assigned/10)+'타는 버디 등 추가 득점이 필요해요.':'')+'</p>'+
  field('연습 후 다시 확인할 기간',seg(['1주','2주','3주','4주','6주','8주'],weeks10+'주','selectWeeks10'))+
  btn(db.goalPlan?'기준을 오늘로 다시 설정':'오늘부터 목표 기록','startGoal10()','full secondary')+
  (plan.length?focusBtn10(plan[0].key,'1순위 연습 보기'):'');
 }
 const p=db.goalPlan;
 if(p){
  const end=offsetDate(p.start,'주간',p.weeks),after=GolfLabTraining.recentRounds(db.rounds.slice(p.count).filter(r=>r.date>=end),0).slice(0,3);
  body+=line(p.weeks+'주 후 비교',p.target+'타 목표',p.start+' 시작 · 처음 평균 '+fmt(p.baseline)+'타')+'<p>'+end+'부터 첫 3라운드 중 '+after.length+'회 기록'+(after.length?' · 평균 '+fmt(stats(after).score)+'타':'')+'</p>';
 }
 return section('목표까지 줄일 타수',card(body))+(rows.length?rank10(rows):'')+btn('리포트 복사','copyReport()','full spaced');
}
function selectWeeks10(v){weeks10=parseInt(v);render()}

function alignPlot(){
  const active=document.querySelector('.tabs .active');
  if(active?.parentElement?.scrollWidth>active?.parentElement?.clientWidth)
    active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-25;
  const box=document.querySelector('.plot-scroll');
  if(box?.scrollWidth>box?.clientWidth)box.scrollLeft=box.scrollWidth;
}
function analysis(){let scope=analysisTab==='퍼팅'?puttingZone.period:period,rounds=chosenRounds(scope),s=stats(rounds),tabs=['요약','퍼팅','실수 패턴','멘탈·루틴','세부 비교','목표·리포트'],h='<div class="topline"><div><div class="eyebrow" hidden>나의 경기력</div><h1>경기력 분석</h1></div><select '+(s.n&&!['요약','멘탈·루틴'].includes(analysisTab)?'':'hidden ')+'aria-label="분석 기간" style="width:112px" onchange="setAnalysisPeriod(this.value)">'+['최근 5회','최근 10회','최근 20회','전체'].map(x=>'<option '+(x===scope?'selected':'')+'>'+x+'</option>').join('')+'</select></div><div class="tabs" role="tablist">'+tabs.map(x=>tab(x,analysisTab===x,"analysisTab='"+x+"';render()")).join('')+'</div>';
const registered=registeredScores(), pending=draftNotice();
h+=pending;
if(analysisTab==='요약'){
  if(!s.n)h+=registrationSummary(registered,s.n);
  if(!s.n){
    const hint=card('<h2>홀별 분석</h2><p class="body spaced">18홀을 기록하고 라운드를 완료하면 어디서 타수를 잃었는지 볼 수 있어요.</p>'
      +(pending?'':'<div class="spaced">'+btn('라운드 기록 시작',"navigate('record')",'full')+'</div>'));
    return h+hint+TrainingUI.libraryLink()+(registered.length?'':TrainingUI.registerCard())+TrainingUI.goalsView();
  }
} else if(!s.n){
  h+='<div class="score-note">'+btn(registered.length?'등록 스코어 보기':'분석 요약 보기',"navigate('analysis','요약')",'full secondary')+'</div>';
}
if(analysisTab==='퍼팅')return h+card(puttByDistance(rounds))+puttInsight10(rounds)+GolfLabPuttingZone.render(rounds,puttingZone);
if(analysisTab==='요약')return h+analysisSummary(registered);
if(analysisTab==='목표·리포트')return h+goals10(rounds,registered);
if(!s.n&&analysisTab==='멘탈·루틴')return h+RecallUI.library();
if(!s.n)return h+noData('18홀을 마치면 이곳에 분석이 표시돼요.');
if(analysisTab==='실수 패턴')return h+patterns10(rounds);
if(analysisTab==='멘탈·루틴')return h+mental10(chosenRounds('최근 5회'))+RecallUI.library();
return h+splitCompare10(rounds);
}
function setGoal(v){const goal=Math.max(50,Math.min(180,+v||80));if(goal!==db.goal)commitDB({...db,goal,goalPlan:null});render()}
function setTee(v){setForm('tee',v)}function setShape(v){setForm('shape',v)}function setGood(v){setForm('good',v)}function setRoutine(v){setForm('routine',v)}function setWindType(v){setForm('wind',v)}function setFirst(v){v=String(v).trim();if(v!==''&&(!Number.isFinite(Number(v))||Number(v)<0)){toast('첫 퍼팅 거리를 확인해 주세요.');return}db.form.first=v===''?null:Number(v);save()}
const counter=(label,k)=>'<div><div class="small" style="font-weight:700;margin-bottom:6px">'+label+'</div><div class="counter"><button aria-label="'+label+' 줄이기" onclick="bump(\''+k+'\',-1)">−</button><strong>'+db.form[k]+'</strong><button aria-label="'+label+' 늘리기" onclick="bump(\''+k+'\',1)">+</button></div></div>';

function record(){
 const detail=prefs.mode==='선수'||detailOpen;
 const d=db.draft,f=db.form,done=d.holes.filter(Boolean).length;
 const saved=d.holes.map((h,i)=>h&&i===db.hole?f:h).filter(Boolean);
 const score=saved.reduce((a,h)=>a+h.strokes,0), diff=score-saved.reduce((a,h)=>a+h.par,0);
 const name=esc(holeName(d,db.hole));
 const legacyTee=f.tee==='중앙'?'<p class="small">이전 기록 · 중앙</p>':'';
 const legacyWind=f.wind==='옆바람'?'<p class="small">이전 기록 · 옆바람</p>':'';
 const start='<div class="topline"><div><div class="eyebrow">'+esc(d.course||'골프장 미설정')+' · '+esc(d.date)+'</div><h1>라운드 기록</h1></div>'+btn('설정',"openModal('round')",'secondary smallbtn')+'</div>';
 const summary=card('<div class="between"><h3>'+done+'/18홀 완료</h3><strong class="rd-score">'+score+'타'+(done?' ('+(diff>0?'+':'')+diff+')':'')+'</strong></div>'+
   '<div class="progress"><i style="width:'+done/18*100+'%"></i></div><div class="hole-grid" role="group" aria-label="홀 선택">'+playingOrder(d).map(i=>'<button aria-label="'+(i+1)+'번 홀'+(d.holes[i]?', 저장됨':'')+'" class="hole-btn '+(db.hole===i?'active':'')+(d.holes[i]?' done':'')+'" onclick="selectHole('+i+')">'+(i+1)+'</button>').join('')+'</div>'+
   (done===18?'<div class="spaced">'+btn(finishLabel(),'finishRound()','full')+'</div>':''),'rd-top');
 const fields=card('<div class="rd-hole"><h2>'+name+'</h2><div class="seg">'+[3,4,5].map(p=>choice('파'+p,'파'+f.par,"setForm('par',"+p+')')).join('')+'</div></div>'+
   '<div class="rd-counter spaced">'+counter('타수','strokes')+counter('퍼팅','putts')+'</div><div class="spaced">'+counter('벌타','penalty')+'</div>'+
   (f.penalty?field('벌타가 나온 곳 · 선택',seg(['티샷','그린 공략','그린 주변','기타','미기록'],f.penaltyAt||'미기록','setPenaltyAt10')):'')+
   (f.par===3?field('티샷 결과',(f.tee==='페어웨이'?'<p class="small">이전 기록 · 페어웨이. 파3는 그린 온, 좌, 우 중에서 다시 골라 주세요.</p>':legacyTee)+seg(['좌','그린 온','우','미기록'],f.tee,'setTee')+'<p class="small">좌·우는 그린을 놓친 쪽이에요.</p>'):field('티샷 방향',legacyTee+seg(['좌','페어웨이','우','미기록'],f.tee,'setTee')))+
   field('첫 퍼팅 거리 (m)',input('number',f.first,'setFirst','min="0" inputmode="decimal" step="any" placeholder="미기록"'))+
   (prefs.mode==='일반 골퍼'?'<div class="spaced">'+btn(detail?'더 적기 접기':'구질·굿롤·루틴·바람 적기 (선택)','detailOpen=!detailOpen;render()','full secondary')+'</div>':'')+
   (detail?field('구질',seg(['주구질','반대구질','미기록'],f.shape,'setShape'))+field('굿롤',seg(['예','아니오','미기록'],f.good,'setGood'))+
     field('루틴 수행',seg(['완료','미완료','미기록'],f.routine,'setRoutine'))+field('바람',legacyWind+seg(['맞바람','뒷바람','훅바람','슬라이스바람','무풍','미기록'],f.wind,'setWindType')):'')+
   '<div class="stack rd-save">'+recordActions()+RecallUI.inRound()+'</div>'+
   fold('기록 도움말','<p>홀을 옮기면 수정한 기록이 저장됩니다. 기본 타수 그대로라면 저장 버튼을 눌러 주세요.</p>')+
   '<div class="rd-round"><small class="rd-par">'+esc(parSummary10())+'</small>'+'</div>','rd-main');
 return start+RecallUI.before(done)+summary+fields+reviewHistory10();
}

function setMinutes(v){db.training.minutes=Number(v);save();render()}
const skillTests=[['드라이버','목표 구역 안착'],['아이언','목표 구역 안착'],['웨지','거리 목표 달성'],['어프로치','목표 반경 내 안착'],['퍼팅','홀인 성공'],['루틴','목표 행동 수행']];
function setTest(i,k,v){let o=db.tests[i]??{tries:10,success:0};o[k]=Math.max(0,Math.min(1000,Math.round(+v||0)));o.tries=Math.max(1,o.tries);o.success=Math.min(o.tries,o.success);db.tests[i]=o;save();render()}
function addClub(){let club=$('#newclub').value.trim(),carry=+$('#carry').value;if(!club||!Number.isFinite(carry)||carry<=0){toast('클럽과 캐리 거리를 입력해 주세요.');return}db.clubs.push({club,carry});if(save()){render();toast('클럽을 저장했습니다.')}else{render()}}
function deleteClub(i){db.clubs.splice(i,1);save();render()}
function training(){let tabs=['오늘의 훈련','연습 자료','샷할 때 내 느낌','실력 테스트','클럽 비거리','학습 노트'],h='<div class="topline"><div><div class="eyebrow">나를 위한 연습</div><h1>훈련</h1></div></div><div class="tabs">'+tabs.map(x=>tab(x,trainingTab===x,"trainingTab='"+x+"';render()")).join('')+'</div>';
if(trainingTab==='연습 자료')return h+TrainingUI.libraryView();
if(trainingTab==='오늘의 훈련')return h+TrainingUI.todayView();
if(trainingTab==='샷할 때 내 느낌')return h+TrainingUI.yipsView();
if(trainingTab==='실력 테스트'){return h+card('<h2>골프 실력 테스트</h2><p class="small spaced">동일한 거리·목표 조건에서 시도 및 성공 횟수를 기록하세요. 점수는 단순 성공률입니다.</p>'+skillTests.map(([n,d],i)=>{let o=db.tests[i]||{tries:10,success:0};return '<div class="rowline"><div class="grow"><h3>'+n+'</h3><small>'+d+'</small><div class="flex spaced">'+field('시도','<input type="number" min="1" value="'+o.tries+'" onchange="setTest('+i+',\'tries\',this.value)">')+field('성공','<input type="number" min="0" max="'+o.tries+'" value="'+o.success+'" onchange="setTest('+i+',\'success\',this.value)">')+'</div></div><strong class="num" style="font-size:24px">'+(db.tests[i]?pct(o.success,o.tries):'—')+'</strong></div>'}).join('')+'<p class="small spaced">입력 시 자동 저장됩니다. 테스트 간 난이도가 다르므로 단순 점수의 직접 비교는 주의하세요.</p>')}
if(trainingTab==='클럽 비거리')return h+clubs10();
return h+section('학습 콘텐츠',card('<h3>나의 연습 메모</h3><p class="small spaced">루틴, 집중, 거리 조절 중 오늘 확인하고 싶은 내용을 기록하세요.</p>'+field('메모','<textarea rows="5" onchange="db.learning=this.value;save()" placeholder="오늘의 연습 과정과 느낀 점">'+esc(db.learning||'')+'</textarea>')+btn('메모 저장','if(save())toast(\'저장했습니다.\')','full')))+section('레슨 영상',card(btn('강의 영상 보기',"TrainingUI.openLibrary('class101')",'full')))}
function windDirection(deg){return deg<=45||deg>=315?'뒷바람':deg>=135&&deg<=225?'맞바람':'옆바람'}
function windComponents(w){const r=w.dir*Math.PI/180;return {along:w.speed*Math.cos(r),cross:w.speed*Math.sin(r),label:w.speed===0?'무풍':windDirection(w.dir)}}
// Wind sheets are keyed by the tee time and course order. A different round
// never inherits a wind reading from the previous one.
const windArrows=['↑','↗','→','↘','↓','↙','←','↖'];
// An approved source resolves the course order and supplies hourly KST data.
// Forecasts are read-only overlays. Never persist them as player observations.
let windPreview=null, windRequest=0, windState='', windAuto=null, windCheck=null;
// 다른 예보와 비교. 풍속은 예보마다 달라 비교하지 않는다. 약한 바람은 방향이 자주 바뀌어 판정하지 않는다.
const compassNames=['북','북북동','북동','동북동','동','동남동','남동','남남동','남','남남서','남서','서남서','서','서북서','북서','북북서'];
const compassText=from=>windArrows[Math.round((from+180)/45)%8]+' '+compassNames[Math.round(from/22.5)%16]+'풍';
function checkRows(base,result){
  const at=(hourly,t,k)=>{const v=hourly[k]?.[hourly.time.indexOf(t)];return Number.isFinite(v)?v:null};
  return result.times.map(t=>{
    const from=at(base,t,'wind_direction_10m'),speed=at(base,t,'wind_speed_10m');
    const others=result.sources.map(s=>at(s.hourly,t,'wind_direction_10m'));
    const gaps=from===null?[]:others.filter(v=>v!==null).map(v=>Math.abs((v-from+540)%360-180)),gap=gaps.length?Math.max(...gaps):null;
    return {time:t,from,others,gap,result:gap===null?'—':speed!==null&&speed<2?'약풍':gap<=22.5?'같음':gap<=45?'비슷':'다름'};
  });
}
// 홀마다 티박스에서 그린을 본 방향이 다르므로, 화살표는 홀 기준으로 바꿔 보여 주고 판정은 같은 시각의 풍향 차이로 한다.
function holeChecks(app,others){
  const has=r=>r&&Number.isFinite(r.speed),angle=r=>!has(r)?null:r.directed?r.dir:Number.isFinite(r.from)?r.from:null;
  return app.map((mine,i)=>{
    const list=[mine,...others.map(o=>o[i])],a=angle(mine);
    const gaps=a===null?[]:list.slice(1).filter(r=>angle(r)!==null&&!!r.directed===!!mine.directed).map(r=>Math.abs((angle(r)-a+540)%360-180)),gap=gaps.length?Math.max(...gaps):null;
    return {dirs:list.map(r=>has(r)&&r.directed?r.dir:null),result:gap===null?'—':mine.speed<2?'약풍':gap<=22.5?'같음':gap<=45?'비슷':'다름'};
  });
}
async function checkWind(){
  if(!previewActive()||windCheck?.state==='loading')return;
  const {course,date,time,duration}=db.wind,key=windPreview.key,base=windPreview.data.hourly;
  const mine=windCheck={key,state:'loading'};render();
  try{
    const r=await globalThis.GolfLabWindSource.compare({course,date,time,duration},windPreview.provider);
    if(windCheck!==mine)return;
    windCheck=r.sources.length?{key,state:'done',names:r.sources.map(s=>s.name),rows:checkRows(base,r),holes:holeChecks(windPreview.rows,r.sources.map(s=>withDirections(db.wind,{...windPreview.data,hourly:s.hourly})))}:{key,state:'error'};
  }catch{if(windCheck===mine)windCheck={key,state:'error'}}
  if(page==='wind')render();
}
function internalWindReview(){
  return globalThis.location?.origin==='https://gnpt-golflab-pilot.proudcorn64.chatgpt.site';
}
function windCheckView(){
  const api=globalThis.GolfLabWindSource;
  if(!previewActive()||!api?.compare)return '';
  const c=windCheck?.key===windPreview.key?windCheck:null,p=api.place(db.wind.course);
  const dir=v=>v===null?'—':compassText(v),rows=c?.rows||[];
  const order=playingOrder(db.wind),holes=c?.holes||[],count=x=>holes.filter(h=>h.result===x).length,judgedHoles=holes.filter(h=>h.result!=='약풍'&&h.result!=='—').length;
  const summary=!holes.some(h=>h.result!=='—')?'같은 시각의 비교 예보가 없습니다.':(judgedHoles?'비교한 '+judgedHoles+'개 홀 중 같음 '+count('같음')+', 비슷 '+count('비슷')+', 다름 '+count('다름')+'.':'')+(count('약풍')?' 바람이 약해 판정하지 않은 홀 '+count('약풍')+'개.':'');
  const cell=v=>v===null?'—':arrowCell({dir:v},{label:windDirection(v),arrow:'↑'}),names=c?.names||[];
  const table=(label,first,body)=>'<table class="table wind-check" aria-label="'+label+'"><thead><tr><th>'+first+'</th><th>앱</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'<th>결과</th></tr></thead><tbody>'+body+'</tbody></table>';
  const body=!c?btn('다른 예보와 풍향 비교','checkWind()','full secondary spaced')
    :c.state==='loading'?'<p role="status" class="spaced">다른 예보를 받는 중입니다.</p>'
    :c.state==='error'?'<p role="alert" class="spaced">다른 예보를 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.</p>'+btn('다시 비교','checkWind()','full secondary spaced')
    :'<p class="body spaced"><strong>'+summary.trim()+'</strong></p>'
      +table('홀별 풍향 비교','코스',order.map(j=>'<tr><td>'+esc(holeName(db.wind,j))+'</td>'+holes[j].dirs.map(v=>'<td>'+cell(v)+'</td>').join('')+'<td><b>'+holes[j].result+'</b></td></tr>').join(''))
      +'<p class="small">화살표는 티박스에서 그린을 본 기준입니다. ↓ 맞바람, ↑ 뒷바람. 화살표가 —인 홀은 그린 방향을 몰라 풍향만 비교했습니다. 차이가 22.5도 이하면 같음, 45도 이하면 비슷입니다. 초속 2m 미만은 판정하지 않습니다.</p>'
      +(internalWindReview()?fold('윈디와 비교할 시간별 풍향',table('시간별 풍향 비교','시각',rows.map(r=>'<tr><td>'+r.time.slice(11,13)+'시</td><td>'+dir(r.from)+'</td>'+r.others.map(v=>'<td>'+dir(v)+'</td>').join('')+'<td><b>'+r.result+'</b></td></tr>').join(''))
      +'<p class="small">이 표의 화살표만 지도처럼 위가 북쪽입니다.</p>'):'')
      +'<p class="small">유럽: ECMWF(Open-Meteo 제공), 노르웨이: MET Norway · CC BY 4.0</p>';
  return '<div class="spaced">'+card('<h2>다른 예보와 비교</h2>'+body
    +(internalWindReview()&&p?'<a class="material-link" href="https://www.windy.com/'+p.lat.toFixed(3)+'/'+p.lon.toFixed(3)+'?'+p.lat.toFixed(3)+','+p.lon.toFixed(3)+',11" target="_blank" rel="noopener noreferrer">윈디에서 이 골프장 열기</a><p class="small">윈디에서 날짜와 시각을 맞춘 뒤, 위의 시간별 풍향과 비교하세요. 윈디 값은 앱에 가져오지 않습니다.</p>':''),'wind-check-card')+'</div>';
}
function hasWindSource(){
  return typeof globalThis.GolfLabWindSource?.forecast==='function';
}
// Physical hole indices never move in storage. Rotate only the playing order.
function orderIndex(w,i){return (i+19-(w.startHole||1))%18}
function playingOrder(w){return Array.from({length:18},(_,j)=>(j+(w.startHole||1)-1)%18)}
// 시작 홀은 1번과 10번만 고른다. 예전 기록의 다른 시작 홀은 지우지 않고 함께 보여 준다.
function startOptions(r){const now=r.startHole||1;return [1,10,...(now===1||now===10?[]:[now])].map(n=>({n,on:n===now}))}
function startPicker(r){
  return '<div class="field" role="group" aria-label="시작 홀"><label>시작 홀</label><div class="seg">'+startOptions(r).map(({n,on})=>'<button type="button" class="choice '+(on?'active':'')+'" aria-pressed="'+on+'" onclick="setStartHole('+n+');render()">'+n+'번 홀</button>').join('')+'</div></div>';
}
function setStartHole(v){
  const next=GolfLabStorage.clone(db);
  if(v)next.draft.startHole=Number(v);else delete next.draft.startHole;
  if(!currentHoleChanged()&&!db.draft.holes.some(Boolean)){
    next.hole=(next.draft.startHole||1)-1;
  }
  refreshCard10(next);commitSetup10(next);
}
function windMinutes(w,i){
  const [h,m]=w.time.split(':').map(Number);
  return 60*h+m+orderIndex(w,i)*w.duration/18;
}
function forecastRows(plan,{hourly,bearings,hourlyMax=false}){
  if(!Array.isArray(bearings)||bearings.length!==18||!Array.isArray(hourly?.time))throw Error('FORMAT');
  const hourKey=h=>new Date(Date.parse(plan.date+'T00:00:00Z')+h*3600000).toISOString().slice(0,16);
  const angle=x=>Number.isFinite(x)&&x>=0&&x<=360;
  return Array.from({length:18},(_,i)=>{
    const at=windMinutes(plan,i)/60,h=Math.floor(at),t=at-h;
    const a=hourly.time.indexOf(hourKey(h)),b=t===0?a:hourly.time.indexOf(hourKey(h+1));
    if(a<0||b<0)return null;
    const blend=(values,circular=false)=>{
      const x=values?.[a],y=values?.[b];
      if(![x,y].every(v=>circular?angle(v):Number.isFinite(v)&&v>=0))return null;
      return circular?(x+t*((y-x+540)%360-180)+360)%360:x+t*(y-x);
    };
    const speed=blend(hourly.wind_speed_10m);
    // Open-Meteo reports the maximum for the preceding hour, not an instantaneous gust.
    const end=hourKey(h+1);
    const peak=hourly.gustByEnd?.[end]??hourly.wind_gusts_10m?.[hourly.time.indexOf(end)];
    const gust=hourlyMax?(Number.isFinite(peak)&&peak>=0?peak:null):blend(hourly.wind_gusts_10m);
    const from=blend(hourly.wind_direction_10m,true);
    if(speed===null)return null;
    if(!angle(bearings[i])||from===null)return {area:true,from,speed,gust};
    return {speed,gust:gust??0,dir:speed===0?0:(from+540-bearings[i])%360,
      measured:true,directed:true,gustSet:gust!==null};
  });
}
function previewKey(w){return JSON.stringify([storageMode(),sheetKey(w),w.duration])}
function previewActive(){return windPreview?.key===previewKey(db.wind)&&page==='wind'}
function windRows(){return previewActive()?windPreview.rows:db.wind.data}
function useManualWind(){windRequest++;windPreview=null;windState='';render()}
function forecastProblem(code){
  return ({__proto__:null,LOCATION:'이 골프장의 좌표를 아직 확인하지 못했습니다. 라운드 설정에서 골프장을 검색해 목록에서 골라 주세요.',
    LIST:'골프장 목록을 받지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',
    DATE:'예보 제공 기간을 벗어났습니다. 라운드 날짜를 확인해 주세요.',
    FORMAT:'날짜 또는 예보 단위를 확인할 수 없습니다.',NO_DATA:'해당 라운드 시간에 제공되는 풍속이 없습니다.',
    LIMIT:'예보 요청이 많습니다. 잠시 후 다시 시도해 주세요.'})[code]||'기상 예보를 가져오지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.';
}
// 야디지북에 있는 그린 방위각만 기기에 저장한다. 예보와 수동 입력은 분리한다.
function directionKey(w,i){
  return 'golflab-bearing:'+JSON.stringify([storageMode(),w.course,windCourse(w,i),i%9]);
}
function withDirections(plan,data){
  const bearings=data.bearings.map((v,i)=>{
    const local=read(directionKey(plan,i),null);
    return Number.isFinite(local)&&local>=0&&local<360?local:v;
  });
  return forecastRows(plan,{...data,bearings});
}
function applyBearingInput(){
  const field=$('#bearing');
  if(field?.reportValidity())setGreenBearing(field.value);
}
function setGreenBearing(v){
  if(!sheetConfigured(db.wind))return;
  const w=db.wind,key=directionKey(w,w.hole);
  if(v!==''&&(!Number.isFinite(+v)||+v<0||+v>=360))return toast('0도 이상 360도 미만으로 입력해 주세요.');
  try{if(v==='')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(+v))}
  catch{return toast('그린 방향을 저장하지 못했습니다.')}
  if(previewActive())windPreview.rows=withDirections(w,windPreview.data);
  render();
}
async function lookupWind(){
  if(!hasWindSource()||!sheetConfigured(db.wind)||windState==='loading')return;
  const {course,date,time,front,back,duration,startHole}=db.wind;
  const plan={course,date,time,front,back,duration,startHole};
  const key=previewKey(plan),request=++windRequest;
  windState='loading';windPreview=null;render();
  const current=()=>request===windRequest&&page==='wind'&&previewKey(db.wind)===key;
  try{
    const data=await globalThis.GolfLabWindSource.forecast(plan);
    if(!current())return;
    const rows=withDirections(plan,data);
    if(!rows.some(Boolean)||typeof data.credit!=='string'||!data.credit.trim())throw Error('NO_DATA');
    windState='';windPreview={key,rows,data,credit:data.credit,provider:data.provider};
    render();
  }catch(error){
    if(!current())return;
    windState=forecastProblem(error?.message);windPreview=null;render();toast('예보 조회 실패 · 직접 입력한 기록은 유지됩니다.');
  }
}
// 설정이 끝난 라운드는 바람 화면을 열 때마다 최신 예보를 자동으로 조회한다.
function autoWind(){
  const api=globalThis.GolfLabWindSource;
  if(api?.ready&&sheetConfigured(db.wind)&&sheetKey(db.wind)===sheetKey(windDefaults()))return lookupWind();
}
// 골프장 이름과 9홀 코스 이름을 눌러 고른다. scope 는 라운드 설정(round) 또는 바람 설정(wind)이다.
const courseButtons=(names,act)=>names.map(n=>'<button type="button" class="course-pick" data-name="'+esc(n)+'" onclick="'+act+'(this.dataset.name)">'+esc(n)+'</button>').join('');
function courseNames(q,extra=[]){
  const C=globalThis.GolfLabCourses,id=C?.key||(x=>x),seen=new Set();
  return [...(C?.search(q)||[]),...extra].filter(n=>!seen.has(id(n))&&seen.add(id(n))).slice(0,8);
}
function suggestRound(){
  const box=$('#round-list'),field=$('#round-course');
  if(!box||!field)return;
  const names=courseNames(field.value);
  box.innerHTML=courseButtons(names,'pickRoundCourse')+(field.value.trim()&&!names.length?'<p class="small">목록에 없으면 적은 이름 그대로 저장돼요.</p>':'');
}
function pickRoundCourse(name){
  const next=GolfLabStorage.clone(db),d=next.draft;
  if(d.course!==name){delete d.front;delete d.back}
  d.course=name;
  refreshCard10(next);
  if(commitDB(next))render();
}
function knownHalves(course){
  const past=db.rounds.filter(r=>course&&r.course===course).flatMap(r=>[r.front,r.back]).map(v=>courseName(v)).filter(Boolean);
  return [...new Set([...(globalThis.GolfLabCourses?.halves(course)||[]),...past])];
}
function halfChips(scope,key,course,value){
  const names=knownHalves(course);
  return names.length?'<div class="halves11" role="group" aria-label="'+(key==='front'?'전반':'후반')+' 코스 고르기">'+names.map(n=>'<button type="button" aria-pressed="'+(n===value)+'" data-name="'+esc(n)+'" onclick="pickHalf(\''+scope+"','"+key+'\',this.dataset.name)">'+esc(n)+'</button>').join('')+'</div>':'';
}
const halfBox=(scope,key,course,value)=>'<div id="'+scope+'-halves-'+key+'">'+halfChips(scope,key,course,value)+'</div>';
function refreshHalves(scope){
  const wind=scope==='wind',course=wind?$('#wind-course')?.value.trim():db.draft.course;
  for(const key of ['front','back']){
    const box=$('#'+scope+'-halves-'+key);
    if(box)box.innerHTML=halfChips(scope,key,course,wind?$('#wind-'+key)?.value.trim():db.draft[key]);
  }
}
// 전반을 고르면 짝이 분명한 후반만 함께 채운다.
function pickHalf(scope,key,name){
  const pair=(course,back)=>key==='front'&&(!back||back===name)?globalThis.GolfLabCourses?.partner(course,name)||'':back;
  if(scope==='wind'){
    $('#wind-'+key).value=name;
    const back=$('#wind-back');back.value=pair($('#wind-course').value.trim(),back.value.trim());
    refreshHalves('wind');return;
  }
  const next=GolfLabStorage.clone(db),d=next.draft;
  d[key]=name;
  const back=pair(d.course,courseName(d.back)||'');
  if(back)d.back=back;else delete d.back;
  refreshCard10(next);
  if(commitDB(next)){render();findPars10()}
}
async function suggestCourses(){
  const api=globalThis.GolfLabWindSource,box=$('#course-list'),field=$('#wind-course');
  if(!box||!field)return;
  let note='';
  const show=()=>{
    const names=courseNames(field.value,api?.search?.(field.value)),asked=field.value.trim().length>1&&!names.length;
    box.innerHTML=courseButtons(names,'pickCourse')+(asked?(note||'<p class="small">목록에 없습니다. 아래 버튼으로 지도에서 찾아보세요.</p>')
      +(api?.lookup?'<button type="button" class="btn full" onclick="findCourse()">지도에서 이 이름으로 찾기</button>':''):'');
  };
  if(!api?.ready){show();return}
  note='<p class="small" role="status">전국 골프장 목록을 불러오는 중입니다.</p>';show();
  try{await api.ready();note=''}catch{note='<p class="small" role="alert">전국 목록을 받지 못했습니다. 아래 버튼으로 이름을 찾아 주세요.</p>'}
  // 기다리는 동안 이미 골랐으면 목록을 다시 펼치지 않는다.
  if(box.isConnected&&!box.dataset.picked)show();
}
async function findCourse(){
  const api=globalThis.GolfLabWindSource,box=$('#course-list'),field=$('#wind-course');
  if(!api?.lookup||!box||!field)return;
  const q=field.value;
  box.innerHTML='<p class="small" role="status">지도에서 찾는 중입니다.</p>';
  let names=[],failed=false;
  try{names=await api.lookup(q)}catch{failed=true}
  if(!box.isConnected||field.value!==q)return;
  box.innerHTML=names.length?'<p class="small">맞는 골프장을 눌러 주세요.</p>'+courseButtons(names,'pickCourse')
    :'<p class="small" role="alert">'+(failed?'지도에 연결하지 못했습니다. 잠시 뒤 다시 찾아 주세요.':'지도에서 찾지 못했습니다. 정식 이름으로 다시 입력해 주세요.')+'</p>';
}
function pickCourse(name){
  const field=$('#wind-course');
  if(field.value!==name)for(const key of ['front','back']){const el=$('#wind-'+key);if(el&&!knownHalves(name).includes(el.value))el.value=''}
  field.value=name;$('#course-list').dataset.picked='1';$('#course-list').innerHTML='';refreshHalves('wind');
}
function windSchedule(w,i){
  const at=Math.floor(windMinutes(w,i));
  const clock=[Math.floor(at/60)%24,at%60].map(n=>String(n).padStart(2,'0')).join(':');
  return (at>=1440?'익일 ':'')+clock;
}
function windCourse(w,i){return (i<9)===((w.startHole||1)<=9)?w.front:w.back}
function courseName(v){return ['1~9홀','10~18홀'].includes(v)?'':v}
function holeName(w,i){
  const name=courseName(windCourse(w,i));
  return name?name+' '+(i%9+1)+'번':(i+1)+'번';
}
function windHeader(w){return [w.course,w.front+' → '+w.back,w.date,(w.startHole||1)+'번 출발', '티오프 '+w.time].join(' · ')}
function sheetKey(w){return JSON.stringify([w.course,w.date,w.time,w.front,w.back,w.startHole||1])}
function sheetConfigured(w){return !!(w.course&&w.front&&w.back&&w.time&&w.duration)}
function windDefaults(){
  const r=db.draft,w=db.wind;
  const active=r.startHole||r.course||r.time||r.front||r.back||r.date!==today||r.holes.some(Boolean)||currentHoleChanged();
  if(!active)return w;
  const same=r.course===w.course&&r.date===w.date;
  return {course:r.course,date:r.date,time:r.time||'',startHole:r.startHole,
    front:r.front??(same?w.front:''),back:r.back??(same?w.back:''),duration:r.duration||w.duration};
}
function windSetup(){
  const d=windDefaults(),live=!!globalThis.GolfLabWindSource?.ready;
  const entry=(label,key,type,value,attrs='',chips='')=>'<div class="field"><label for="wind-'+key+'">'+label+'</label>'+chips+pickInput(type,'<input id="wind-'+key+'" name="'+key+'" type="'+type+'" value="'+esc(value??'')+'" '+(['front','back'].includes(key)?'':'required ')+attrs+'>')+'</div>';
  return '<form class="wind-setup" onsubmit="event.preventDefault();applyWindPlan(Object.fromEntries(new FormData(this)))">'
    +entry('골프장','course','text',live&&d.course==='예시 골프장'?'':d.course,'autocomplete="off" placeholder="골프장 이름을 입력하세요"'+(live||globalThis.GolfLabCourses?' oninput="delete $(\'#course-list\').dataset.picked;suggestCourses();refreshHalves(\'wind\')"':''))+'<div id="course-list" class="course-list11"></div>'
    +entry('라운드 날짜','date','date',d.date)
    +entry('출발 시간 (티오프)','time','time',d.time)
    +'<fieldset class="field start11"><legend>시작 홀</legend><div class="seg">'+startOptions(d).map(({n,on})=>'<label class="choice"><input type="radio" name="startHole" value="'+n+'"'+(on?' checked':'')+'>'+n+'번 홀</label>').join('')+'</div></fieldset>'
    +entry('전반 코스','front','text',courseName(d.front),'placeholder="직접 적어도 돼요"',halfBox('wind','front',d.course,d.front))
    +entry('후반 코스','back','text',courseName(d.back),'placeholder="직접 적어도 돼요"',halfBox('wind','back',d.course,d.back))
    +entry('예상 소요 시간 (분)','duration','number',d.duration??270,'min="1" max="1440" step="1" inputmode="numeric"')
    +'<p class="small">코스별 바람 방향을 보려면 두 코스 이름을 입력하세요. 라운드 설정에 함께 저장합니다. 두 번째 티샷 시각부터는 라운드 소요 시간으로 추정합니다. '+(hasWindSource()?'저장하면 골프장 위치의 예보를 자동으로 불러옵니다.':'자동 예보는 연결 전입니다. '+(prefs.demo?'예시 바람으로 표시합니다.':'풍향과 풍속은 직접 입력합니다.'))+'</p>'
    +'<button type="submit" class="btn full spaced">18홀 바람 보기</button></form>';
}
function applyWindPlan(raw){
  const start=Number(raw.startHole||0);
  const first=raw.front?.trim()||'',last=raw.back?.trim()||'';
  if((raw.startHole&&(!Number.isInteger(start)||start<1||start>18))||(!start&&!first)){
    toast('스타트 홀을 선택하거나 출발 코스 이름을 입력해 주세요.');return;
  }
  const plan={course:globalThis.GolfLabWindSource?.find?.(raw.course)?.name||raw.course.trim(),date:raw.date,time:raw.time,startHole:start||1,
    front:first||(start>9?'10~18홀':'1~9홀'),back:last||(start>9?'1~9홀':'10~18홀'),duration:Number(raw.duration)};
  if(!sheetConfigured(plan)||!GolfLabStorage.validDate(plan.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(plan.time)
    ||!Number.isInteger(plan.duration)||plan.duration<1||plan.duration>1440){
    toast('골프장, 코스, 날짜와 시간을 확인해 주세요.');return;
  }
  const next=GolfLabStorage.clone(db),previous=next.wind;
  if((next.draft.holes.some(Boolean)||currentHoleChanged())&&['course','date','time','front','back','startHole'].some(k=>k==='startHole'?(next.draft[k]||1)!==plan[k]:next.draft[k]&&next.draft[k]!==plan[k])
    &&!window.confirm('기록 중인 라운드의 코스와 시간도 변경할까요? 입력한 홀별 타수는 유지됩니다.'))return;
  const legacy=!sheetConfigured(previous);
  const oldCourse=previous.course&&previous.course!==plan.course;
  const hasOldData=previous.data.some(w=>w.speed>0||w.gust>0)||Object.keys(next.notes).some(k=>k.startsWith((previous.course||'미설정')+'-'));
  const changed=legacy ? hasOldData&&(oldCourse||previous.date!==plan.date) : sheetKey(previous)!==sheetKey(plan);
  if(changed){
    const sheets=(next.windSheets??=[]);
    let idx=sheets.findIndex(w=>sheetKey(w)===sheetKey(plan));
    if(idx<0)idx=sheets.findIndex(w=>!sheetConfigured(w)&&w.course===plan.course&&w.date===plan.date);
    next.wind=idx<0?{hole:0,factor:previous.factor,data:Array.from({length:18},()=>({speed:0,gust:0,dir:0}))}:sheets.splice(idx,1)[0];
    sheets.push(previous);
  }
  if(!sheetConfigured(next.wind)&&(!changed||next.wind.course)){
    // Associate pre-upgrade notes with the first configured sheet, keeping originals.
    for(let i=0;i<18;i++){
      const note=next.notes[(next.wind.course||'미설정')+'-'+(i+1)];
      if(note)next.notes[windNoteKey(plan,i)]=note;
    }
  }
  if(!next.draft.holes.some(Boolean)&&!currentHoleChanged()){
    next.hole=plan.startHole-1;
    next.form=makeHole(next.hole);
  }
  if(legacy||changed)next.wind.hole=plan.startHole-1;
  Object.assign(next.draft,plan);
  refreshCard10(next);
  Object.assign(next.wind,plan);
  if(commitDB(next)){
    modal='';navigate('wind');toast('코스와 티오프 시간을 저장했습니다.');
    return windAuto;
  }
}
function windNoteKey(w,i){return sheetKey(w)+'-'+(i+1)}
function windReading(w){
  if(!w)return {ready:false,c:null,label:'예보 자료 부족',arrow:'—',speed:'—',gust:'—'};
  if(w.area)return {ready:true,c:null,label:w.speed===0?'무풍':Number.isFinite(w.from)?'홀 방향 미확인':'풍향 미제공',
    arrow:'—',
    speed:fmt(w.speed),gust:fmt(w.gust)};
  const measured=w.measured??(w.speed>0);
  const directed=w.directed??(w.speed>0);
  const ready=measured&&(w.speed===0||directed);
  const c=ready?windComponents(w):null;
  return {ready,measured,directed,c,label:c?c.label:measured?'방향 미입력':'풍속 미입력',
    arrow:ready&&w.speed>0?windArrows[Math.round(w.dir/45)%8]:'—',
    speed:measured?fmt(w.speed):'—',gust:(w.gustSet??(w.gust>0))?fmt(w.gust):'—'};
}
function setWindHole(i){
  const next=GolfLabStorage.clone(db);next.wind.hole=i;
  if(commitDB(next)){render();window.scrollTo({top:0,behavior:'instant'})}
}
function saveWindNote(v){
  const d=db.wind, next=GolfLabStorage.clone(db);
  next.notes[windNoteKey(d,d.hole)]=v;
  if(commitDB(next)){
    const copy=$('#copy-notes');
    if(copy)copy.hidden=!hasWindNotes(d);
  }
}
function hasWindNotes(d){return playingOrder(d).some(j=>String(db.notes[windNoteKey(d,j)]||'').trim())}
function setWindFactor(v){if(v!==''&&(!Number.isFinite(Number(v))||Number(v)<0)){toast('거리 보정 계수를 확인해 주세요.');return}db.wind.factor=v===''?null:Number(v);save()}
function setWindField(k,v){
  const w=db.wind.data[db.wind.hole],n=Number(v);
  if(!Number.isFinite(n)||n<0){toast('0 이상의 숫자를 입력해 주세요.');return}
  if(k==='gust'&&v!==''&&n<w.speed){toast('최대 풍속은 평균 이상으로 입력해 주세요.');return false}
  const prev=windReading(w);
  w.measured=prev.measured;w.directed=prev.directed;w.gustSet=prev.gust!=='—';
  if(k==='dir')w.directed=true;
  if(k==='speed')w.measured=v!=='';
  if(k==='gust')w.gustSet=v!=='';
  w[k]=n;
  if(w.gust<w.speed){w.gust=0;w.gustSet=false}
  save();
  if(k==='dir')render();
  else {
    const box=document.querySelector('.tee-card .wind-visual');
    if(box){
      const temp=document.createElement('div');
      temp.innerHTML=windVisual(db.wind,db.wind.hole,w,windReading(w),false);
      box.replaceWith(temp.querySelector('.wind-visual'));
      temp.innerHTML=windBoard(db.wind,db.wind.hole,db.wind.data);
      document.querySelector('.tee-card .yard-grid')?.replaceWith(temp.querySelector('.yard-grid'));
    }
  }
}
function saveWindInputs(){
  const speed=$('#wind-speed'),gust=$('#wind-gust'),factor=$('#wind-factor');
  if([speed,gust,factor].some(el=>el&&!el.reportValidity()))return;
  if(gust&&gust.value!==''&&Number(gust.value)<Number(speed.value)){toast('최대 풍속은 평균 이상으로 입력해 주세요.');return}
  const w=db.wind.data[db.wind.hole];
  if(gust)setWindField('gust',gust.value);
  const r=windReading(w);
  if(save()){render();if(r.ready)window.scrollTo({top:0,behavior:'instant'});toast(r.ready?'바람을 분석했습니다.':r.measured?'바람 방향을 선택해 주세요.':'평균 풍속을 입력해 주세요.')}
}
const windHeight='지상 10m에서 부는 바람 정보입니다.';
function sheetBasis(){
  return {legend:'티박스 → 그린 기준'};
}
function arrowCell(w,r){
  const title=esc(r.label);
  if(r.arrow==='—')return '<span role="img" aria-label="'+title+'">—</span>';
  return '<span class="sheet-arrow" role="img" aria-label="'+title+', 위가 그린" style="--rot:'+w.dir+'deg">'+icon('arrow')+'</span>';
}
// Wind motion and arrow share the same tee-relative direction.
let flowPaused=false, sampleHole=0;
function pauseFlow(button){
  flowPaused=!flowPaused;
  button.closest('.wind-visual').classList.toggle('flow-paused',flowPaused);
  button.textContent=flowPaused?'흐름 재생':'흐름 멈춤';
}
// Estimate mean wind over the first ten minutes after teeing off, using hourly forecasts.
// Split at the hour, including midnight. Do not substitute zero or extrapolate missing samples.
function tenMinuteMean(plan,i,hourly){
  const start=windMinutes(plan,i),end=start+10;
  const sample=h=>{
    const key=new Date(Date.parse(plan.date+'T00:00:00Z')+h*3600000).toISOString().slice(0,16);
    const v=hourly.wind_speed_10m?.[hourly.time.indexOf(key)];
    return Number.isFinite(v)&&v>=0?v:null;
  };
  let sum=0;
  for(let t=start;t<end;){
    const h=Math.floor(t/60),stop=Math.min(end,(h+1)*60),a=sample(h),b=sample(h+1);
    if(a==null||b==null)return null;
    sum+=(stop-t)*(a+(b-a)*((stop+t)/120-h));
    t=stop;
  }
  return sum/10;
}
// 홀 이미지가 없는 곳. 가짜 코스 그림 대신 티박스와 그린을 이은 직선만 보여 준다.
const basisNote='※ 바람은 티박스와 그린을 이은 직선 기준이에요. 도그렉 홀은 참고해 주세요. 홀 이미지는 점차 업데이트하겠습니다.';
const pendingNote='※ 이 홀은 티박스와 그린 위치를 준비 중이라 동서남북 기준 바람만 안내해요. 홀 이미지는 점차 업데이트하겠습니다.';
const compassWind=from=>['북','북동','동','남동','남','남서','서','북서'][Math.round(from/45)%8]+'풍';
function courseArt(layout,mini=false,dir=null,from=null){
  const drawn=layout?.shape||(mini?null:routeShape(layout));
  if(drawn)return shapeArt(drawn,mini,dir);
  const label=(x,y,t,anchor='start')=>mini?'':'<text class="hs-name" style="font-size:13px;stroke-width:3px" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>';
  const open='<svg class="yard-art basis-art" viewBox="0 0 160 224" aria-hidden="true">';
  if(!layout&&dir==null)return open+'<circle cx="80" cy="112" r="58" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.5"/>'
    +label(80,46,'북','middle')+label(80,188,'남','middle')+label(150,117,'동','middle')+label(10,117,'서','middle')
    +(Number.isFinite(from)?'<path transform="translate(80 112) rotate('+(from+180)+')" d="M0 -40L24 32L0 19L-24 32Z" fill="#76ffbe"/>':'')+'</svg>';
  return open+'<path d="M80 190V36" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/>'
    +'<circle cx="80" cy="34" r="13" fill="#abd378" stroke="#f1ffd9" stroke-width="2"/><path d="M80 34V10" stroke="#fff" stroke-width="2"/><path d="M81 10L96 15L81 20Z" fill="#ff8052"/>'
    +'<rect x="70" y="186" width="20" height="13" rx="2" fill="#83b86b" stroke="#ecffe0" stroke-width="1.5"/>'
    +label(100,39,'그린')+label(98,198,'티박스')+'</svg>';
}
// 지도에서 옮긴 홀 모양(hole-shapes.js)을 야디지북처럼 그린다. 티가 아래, 그린이 위이고 단위는 미터다.
const roundPath=pts=>{
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],f=p=>p[0].toFixed(1)+' '+p[1].toFixed(1);
  return 'M'+f(mid(pts.at(-1),pts[0]))+pts.map((p,i)=>'Q'+f(p)+' '+f(mid(p,pts[(i+1)%pts.length]))).join('')+'Z';
};
const flipY=pts=>pts.map(([x,y])=>[x,-y]);
function alongLine(line,want){
  let left=want;
  for(let i=1;i<line.length;i++){
    const [a,b]=[line[i-1],line[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(left<=d||i===line.length-1){const t=d?Math.min(1,left/d):0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
    left-=d;
  }
  return line.at(-1);
}
// 티샷 220m, 두 번째 샷 190m를 기준으로 다음 샷 자리를 잡는다. 그린까지 60m 안으로는 들어가지 않는다.
const SHOT1=220,SHOT2=190,shotNames=['티샷','세컨샷','서드샷'];
// 홀 이미지가 없어도 지도에 홀 선이 있으면 그 선을 따라 티샷 자리를 잡는다. 남자 200m, 여자 140m.
const driveOf={남자:200,여자:140};
const golferGender=()=>db.golfer?.gender==='여자'||!db.golfer&&db.draft.teeSet==='레드'?'여자':'남자';
function routeShape(layout){
  if(!layout?.path||!(layout.meters>40))return null;
  const line=layout.path.map(p=>p.map(v=>v*layout.meters));
  const length=line.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-line[i][0],p[1]-line[i][1]),0);
  return {length,shots:length>225?2:1,line,green:[],fairway:[],water:[],bunker:[],route:true,drive:driveOf[golferGender()]};
}
function shotPlan(shape){
  const L=shape.length,at=[0];
  if(shape.shots>1)at.push(Math.min(shape.drive||SHOT1,L-60));
  if(shape.shots>2)at.push(Math.min(at[1]+SHOT2,L-60));
  const pts=at.map(d=>alongLine(shape.line,d)),end=shape.line.at(-1);
  return pts.map((p,i)=>{
    const q=pts[i+1]||end;
    return {name:shotNames[i],at:p,turn:Math.atan2(q[0]-p[0],q[1]-p[1])*180/Math.PI};
  });
}
// 홀 방향으로 잰 바람(dir)을 그 샷을 치는 방향에서 본 바람으로 바꾼다.
function shotWind(shot,dir,speed){
  const rel=((dir-shot.turn)%360+360)%360,c=windComponents({dir:rel,speed});
  const side=Math.abs(c.cross)<.5?'':c.cross>0?'슬라이스':'훅',main=Math.abs(c.along)<.5?'':c.along>0?'뒷바람':'맞바람';
  const label=!speed?'무풍':c.label==='옆바람'?side+'바람':c.label;
  const parts=[main&&main+' '+fmt(Math.abs(c.along)),side&&side+' '+fmt(Math.abs(c.cross))].filter(Boolean);
  return {rel,label,parts};
}
function shapeArt(shape,mini=false,dir=null){
  const L=shape.line.at(-1)[1],xs=shape.line.map(p=>p[0]),lo=Math.min(...xs),hi=Math.max(...xs);
  let h=L+(mini?46:62),w=Math.max(h*(mini?.6:.48),hi-lo+76);
  h=Math.max(h,w/(mini?.6:.48));
  const cx=(lo+hi)/2,top=-(L+h)/2+(mini?0:4),u=h/400;
  const shots=mini?[]:shotPlan(shape),draw=(list,cls)=>list.map(p=>'<path class="'+cls+'" d="'+roundPath(flipY(p))+'"/>').join('');
  const line=flipY(shape.line),turn=Math.atan2(shape.line[1][0],shape.line[1][1])*180/Math.PI,[gx,gy]=line.at(-1);
  // 지도에 페어웨이가 없는 곳은 실제 홀 선을 따라 폭이 일정한 띠로 그린다.
  const ribbon=()=>{
    if(shape.shots<2||shape.route)return '';
    const from=shape.length*.32,to=shape.length-24,n=14;
    const mid=Array.from({length:n+1},(_,i)=>alongLine(shape.line,from+(to-from)*i/n));
    return '<path class="hs-fair hs-guess" stroke-width="32" d="M'+flipY(mid).map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'"/>';
  };
  const green=shape.green.length?draw(shape.green,'hs-green'):'<circle class="hs-green" cx="'+gx+'" cy="'+gy+'" r="12"/>';
  const marks=shots.map((s,i)=>{
    const [x,y]=[s.at[0],-s.at[1]],left=x-cx>w*.12;
    return '<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale('+u.toFixed(3)+')"><circle class="hs-mark" r="19"/>'
      +(dir==null?'<text class="hs-no" y="6" text-anchor="middle">'+(i+1)+'</text>':'<path class="hs-arrow" transform="rotate('+dir+')" d="M0 -13L10 11L0 5L-10 11Z"/>')
      +'<text class="hs-name" x="'+(left?-26:26)+'" y="6" text-anchor="'+(left?'end':'start')+'">'+s.name+'</text></g>';
  }).join('');
  return '<svg class="yard-art hole-shape" viewBox="'+[(cx-w/2).toFixed(1),top.toFixed(1),w.toFixed(1),h.toFixed(1)].join(' ')+'" aria-hidden="true">'
    +'<defs><pattern id="hsMow" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="16" height="16" fill="#7db565"/><rect width="8" height="16" fill="#74ac5d"/></pattern></defs>'
    +(shape.fairway.length?draw(shape.fairway,'hs-fair'):ribbon())+draw(shape.water,'hs-water')+draw(shape.bunker,'hs-sand')+green
    +'<rect class="hs-tee" x="-6" y="-4" width="12" height="9" rx="1.5" transform="rotate('+turn.toFixed(1)+')"/>'
    +(mini?'':'<polyline class="hs-line" stroke-width="'+(1.6*u).toFixed(2)+'" stroke-dasharray="'+(5*u).toFixed(1)+' '+(5*u).toFixed(1)+'" points="'+line.map(p=>p.join(',')).join(' ')+'"/>')
    +'<g transform="translate('+gx+' '+gy+') scale('+(mini?u*1.8:u).toFixed(3)+')"><path d="M0 0V-26" stroke="#fff" stroke-width="2.4"/><path d="M1 -27L18 -21L1 -15Z" fill="#ff7d5c"/><circle r="2.6" fill="#15231b"/></g>'
    +marks+'</svg>';
}
function windStream(dir,speed,gust){
  // The main flow tracks the mean. A few shorter streaks move at the forecast gust pace.
  const peak=Number.isFinite(gust)?Math.max(speed,gust):speed;
  let paths='';
  for(let i=0;i<36;i++){
    const v=i%4===0?peak:speed,seconds=1.05+6.9/(1+v*.54);
    paths+='<path d="M'+(4+i*11)+' 380v'+(i%4===0?16:31)+'" style="animation-delay:-'+((i*13%37)*seconds/37).toFixed(3)+'s;animation-duration:'+seconds.toFixed(3)+'s"/>';
  }
  return '<svg class="breeze" viewBox="0 0 400 400" aria-hidden="true"><defs><linearGradient id="streak" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="380" y2="411"><stop stop-color="#fff"/><stop offset="1" stop-color="#f5fff0" stop-opacity="0"/></linearGradient></defs><g transform="rotate('+dir+' 200 200)">'+paths+'</g></svg>';
}
function shotRows(shape,dir,speed){
  return '<ol class="shot-rows">'+shotPlan(shape).map(s=>{
    const x=shotWind(s,dir,speed);
    return '<li><svg viewBox="0 0 40 40" aria-hidden="true"><path transform="rotate('+x.rel.toFixed(0)+' 20 20)" d="M20 4L32 34L20 27L8 34Z"/></svg><div><small>'+s.name+'</small><b>'+x.label+'</b><em>'+x.parts.map(t=>'<span>'+t+'</span>').join('')+'</em></div></li>';
  }).join('')+'</ol>';
}
function windVisual(d,i,w,r,forecast,sample=false){
  const source=forecast?windPreview.data:null;
  const layout=source?.layouts?.[i]||globalThis.GolfLabWindSource?.courseLayout?.(null,d)?.[i];
  const dir=r.c&&w.speed>0&&Number.isFinite(w.dir)?w.dir:null;
  const mean=forecast?tenMinuteMean(d,i,source.hourly):r.measured?w.speed:null;
  const shape=layout?.shape||routeShape(layout),from=r.c==null&&w?.speed>0&&Number.isFinite(w?.from)?w.from:null;
  const par=layout?.par?' · 파 '+layout.par:'';
  const hazard=layout?.water==='left'?' · 왼쪽 물':layout?.water==='island'?' · 그린 주변 물':'';
  const turn=layout?.bend==='좌'?' · 왼쪽 굽음':layout?.bend==='우'?' · 오른쪽 굽음':'';
  const order=playingOrder(d),idx=order.indexOf(i);
  const move=(by,text)=>'<button onclick="'+(sample?'showSampleHole':'setWindHole')+'('+order[(idx+by+18)%18]+')">'+text+'</button>';
  const speed=(label,num)=>'<div><small>'+label+'</small><strong>'+num+'<span>m/s</span></strong></div>';
  const glyph=dir==null?'<span class="no-wind">'+(from==null?esc(r.label):compassWind(from))+'</span>':'<svg class="tee-vector" viewBox="0 0 120 120" aria-hidden="true"><g transform="rotate('+dir+' 60 60)"><path d="M60 10L96 96L60 79L24 96Z" fill="#76ffbe" stroke="#76ffbe" stroke-width="3" stroke-linejoin="round"/><path d="M60 10V79L24 96Z" fill="#defff4"/></g></svg>';
  return '<div class="hole-switch">'+move(-1,'이전')+'<div><h2>'+esc(holeName(d,i))+par+'</h2><small>티샷 · '+windSchedule(d,i)+'</small></div>'+move(1,'다음')+'</div>'
    +'<div class="wind-visual'+(shape?' has-shape':'')+(flowPaused?' flow-paused':'')+'"><div class="yard-main" role="img" aria-label="'+(from==null?'티박스에서 그린을 보는 방향, '+esc(r.label):'홀 방향 준비 중, '+compassWind(from))+turn+hazard+'">'
    +'<div class="yard-map">'+courseArt(layout,false,dir,from)+(dir!=null?windStream(dir,mean??w.speed,r.gust==='—'?null:w.gust):'')+'</div>'
    +'<div class="tee-readout">'+(shape&&dir!=null?shotRows(shape,dir,mean??w.speed):glyph)+speed('평균 풍속',forecast?fmt(mean):r.speed)+speed('최대 풍속',r.gust)+'</div></div>'
    +'<div class="flow-caption"><span>'+(sample?'예시 · ':'')+windHeight+'</span>'+(dir!=null?'<button onclick="pauseFlow(this)">'+(flowPaused?'흐름 재생':'흐름 멈춤')+'</button>':'')+'</div></div>'
    +(shape?.route?'<p class="small shape-note basis-note">※ 지도의 홀 선을 따라 '+(shape.shots>1?'티샷 '+golferGender()+' '+shape.drive+'m 기준으로 ':'')+'바람을 안내해요. 홀 이미지는 점차 업데이트하겠습니다. 지도 © OpenStreetMap</p>':shape?'<p class="small shape-note">'+(shape.shots>1?'티샷 '+SHOT1+'m'+(shape.shots>2?', 세컨샷 '+SHOT2+'m':'')+'로 잡은 자리예요. ':'')+'화살표는 칠 때 느끼는 바람이에요.'+(shape.fairway.length?'':' 이 골프장은 지도에 페어웨이가 없어 폭은 어림이에요.')+' 지도 © OpenStreetMap</p>':'<p class="small shape-note basis-note">'+(layout||dir!=null?basisNote:pendingNote)+'</p>');
}
let showWindAtlas=false;
function toggleWindAtlas(sample){
  showWindAtlas=!showWindAtlas;
  if(sample)showSampleHole(sampleHole);else render();
}
function windBoard(d,i,rows,sample=false){
  const order=playingOrder(d),layouts=(!sample&&previewActive()?windPreview.data.layouts:null)||globalThis.GolfLabWindSource?.courseLayout?.(null,d)||[];
  const pictured=layouts.some(h=>h?.shape),show=pictured&&showWindAtlas;
  const toggle=pictured?'<button aria-pressed="'+show+'" onclick="toggleWindAtlas('+sample+')">'+(show?'화살표만':'전체 코스 보기')+'</button>':'';
  return '<div class="yard-caption"><b>18홀 바람표</b>'+toggle+'</div><div class="yard-grid'+(show?' yard-atlas':'')+'">'+order.map(j=>{
    const x=rows[j],r=windReading(x),name=holeName(d,j);
    const label=name+' 선택, '+r.label+', '+r.speed+' m/s, 최대 '+r.gust+' m/s';
    return '<button onclick="'+(sample?'showSampleHole':'setWindHole')+'('+j+')" aria-pressed="'+(j===i)+'" aria-label="'+esc(label)+'">'+
      (show?(layouts[j]?courseArt(layouts[j],true):'<span class="unknown-route">—</span>'):'')+
      '<b>'+(j+1)+'</b>'+arrowCell(x,r)+'</button>';
  }).join('')+'</div>';
}
function sampleWind(){
  const d={course:'군산CC',front:'전주',back:'익산',startHole:1,time:'07:21',duration:270};
  const row=demoRoundsWind(sampleHole);
  return '<div class="sample-label">군산CC · 전주 → 익산 · 예시 바람</div>'+windVisual(d,sampleHole,row,windReading(row),false,true)+windBoard(d,sampleHole,Array.from({length:18},(_,j)=>demoRoundsWind(j)),true)+'<small>홀 방향 추정 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small>';
}
function demoRoundsWind(i){return {speed:2+(i*7%6)*.5,gust:Math.max(2+(i*7%6)*.5,4+(i*7%5)*.5),dir:i%8*45}}
function showSampleHole(i){
  sampleHole=i;
  const el=document.querySelector('#sample-wind');
  if(el){el.innerHTML=sampleWind();alignStrips11()}
}

function focusWindForm(){
  const input=$('#wind-course');
  const box=input?.closest?.('details');if(box)box.open=true;
  if(input){input.focus({preventScroll:true});input.scrollIntoView({block:'center'})}
}
function windLesson(){
  return globalThis.GolfLabContent?.materialsFor&&TrainingUI.coachPlayer
    ?TrainingUI.coachPlayer('7-1','바람 읽는 순서 · 영상 보기'):'';
}
function wind(){
  const d=db.wind,i=d.hole,rowsData=windRows(),w=rowsData[i],r=windReading(w),c=r.c;
  if(!sheetConfigured(d)||sheetKey(d)!==sheetKey(windDefaults())){
    const show=prefs.demo&&!sheetConfigured(d)&&!db.draft.course;
    return '<div class="topline"><h1>홀별 바람</h1>'+(show?btn('라운드 설정',"focusWindForm()",'secondary smallbtn'):'')+'</div>'
      +(show?card('<div id="sample-wind">'+sampleWind()+'</div>'+windLesson(),'tee-card'):'')
      +(show?'<details class="card spaced setup11"><summary>내 라운드 바람 보기</summary>'+windSetup()+'</details>':card('<h2>라운드 설정</h2>'+windSetup()+windLesson(),'spaced'));
  }
  const numberInput=(key,val,fn)=>'<input id="wind-'+key+'" aria-label="'+({gust:'최대 풍속',speed:'평균 풍속',factor:'거리 보정 계수'})[key]+'" type="number" min="0" step="any" inputmode="decimal" placeholder="미입력" value="'+esc(val)+'" onchange="'+fn+'">';
  const part=x=>c?fmt(Math.abs(x))+' m/s':'—';
  const angle=windArrows[Math.round((w?.dir??0)/45)%8];
  const top='<div class="topline"><div><div class="eyebrow">'+esc(d.course)+' · '+esc(d.time)+'</div><h1>홀별 바람</h1></div>'+btn('라운드 설정',"openModal('wind')",'secondary smallbtn')+'</div>';
  const api=globalThis.GolfLabWindSource;
  const supported=hasWindSource()&&(!api.supports||api.supports(d.course));
  const source=previewActive()?'':prefs.demo?' · 예시':' · 직접 입력';
  const credit=!previewActive()?'':'<p class="small spaced">'+esc(windPreview.credit)
    +(windPreview.credit.includes('Open-Meteo')?' · <a href="https://open-meteo.com/" rel="noreferrer" target="_blank">예보 출처</a>':'')
    +(windPreview.credit.includes('OpenStreetMap')?' · <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">지도 출처</a>':'')
    +' · <a href="https://creativecommons.org/licenses/by/4.0/" rel="noreferrer" target="_blank">예보 이용 조건</a></p>';
  const switchView=windState==='loading'?'<p role="status">시간별 바람을 불러오는 중입니다.</p>'
    :!hasWindSource()?'':!supported?'<p class="small">'+forecastProblem('LOCATION')+'</p>'
    :previewActive()?btn(prefs.demo?'예시 입력 보기':'직접 입력 보기','useManualWind()','secondary full')
    :(windState?'<p role="alert">'+esc(windState)+'</p>':'')+btn(windState?'예보 다시 조회':'홀별 예보 조회','lookupWind()','full');
  const forecast=previewActive();
  const header='<p class="yard-info">'+esc(d.date)+' · '+esc(d.front)+' → '+esc(d.back)+source+'</p>'+(windState?switchView:'');
  const custom=read(directionKey(d,i),null);
  const missingHoles=forecast?playingOrder(d).filter(j=>{
    const x=rowsData[j];
    return x?.area&&x.speed>0&&Number.isFinite(x.from);
  }):[];
  const nextMissing=missingHoles.find(j=>orderIndex(d,j)>orderIndex(d,i))??missingHoles.find(j=>j!==i);
  const calibration=!forecast||w&&w.speed>0&&(Number.isFinite(w.from)||c)
    ?fold('그린 방향 설정',
      '<p class="small">야디지북의 티박스 → 그린 방위각을 입력하면 이 기기에 저장됩니다.</p>'
      +'<div class="flex spaced"><input type="number" id="bearing" required step="any" inputmode="decimal" aria-label="그린 방위각" placeholder="0~359°" min="0" max="359.99" value="'+esc(custom??'')+'">'
      +btn('적용',"applyBearingInput()",'secondary')+'</div>'
      +(custom!=null?btn('설정 지우기',"setGreenBearing('')",'secondary full spaced'):'') ):'';
  const note='<textarea rows="2" aria-label="홀 공략 메모" onchange="saveWindNote(this.value)">'+esc(db.notes[windNoteKey(d,i)]||'')+'</textarea>';
  const result=card(windVisual(d,i,w,r,forecast)
    +windBoard(d,i,rowsData)
    +(forecast&&w&&r.gust==='—'?'<p class="small">이 시간대의 최대 돌풍 예보가 없습니다.</p>':'')
    +(!forecast&&globalThis.GolfLabWindSource?.courseLayout?.(null,d)?.[i]?'<small>홀 방향 추정 © OpenStreetMap contributors</small>':'')
    +(c?fold('바람 성분과 150m 샷 거리',line('앞뒤 성분', (Math.abs(c.along)>1e-6?(c.along<0?'↓ ':'↑ '):'')+part(c.along))
      +line('좌우 성분',(Math.abs(c.cross)>1e-6?(c.cross<0?'← ':'→ '):'')+part(c.cross))+line('150m 샷 거리 변화',d.factor!=null?fmt(c.along*d.factor)+' m':'—','직접 설정한 거리 계수 기준 추정')):'')
    +(!c||!forecast?calibration:'')
    +(forecast?fold('공략 메모'+(c?' · 그린 방향 설정':''),note+(c?calibration:'')):'')+windLesson(),'tee-card');
  const controls=previewActive()||windState==='loading'?'':card('<h2>선택 홀 바람 입력</h2><p class="small spaced">티박스에서 그린을 바라본 방향 기준</p>'
    +field('방향','<div class="hole-grid wind-picker" style="grid-template-columns:repeat(4,1fr)">'+windArrows.map((x,j)=>'<button class="choice'+(r.directed&&angle===x?' active':'')+'" aria-pressed="'+!!(r.directed&&angle===x)+'" aria-label="'+x+' '+windDirection(j*45)+'" onclick="setWindField(\'dir\','+j*45+')" style="--rot:'+j*45+'deg">'+icon('arrow')+'</button>').join('')+'</div>')
    +field('평균 풍속 (m/s)',numberInput('speed',r.measured?w.speed:'',"setWindField('speed',this.value)"))
    +field('최대 풍속 (m/s)',numberInput('gust',r.gust!=='—'?w.gust:'',"setWindField('gust',this.value)"))
    +field('거리 보정 계수 (m / m/s)',numberInput('factor',d.factor??'','setWindFactor(this.value)')+'<small>선택 입력 · 단순 추정이므로 공식 대회에서는 사용하지 마세요.</small>')
    +field('홀 공략 메모',note)
    +btn('바람 분석 및 메모 저장','saveWindInputs()','full'));
  if(windState)return top+header+(windState==='loading'?'':btn(prefs.demo?'예시 입력 보기':'직접 입력 보기','useManualWind()','secondary full spaced')+windLesson());
  const sheet=(nextMissing!=null?btn('방향 미확인 · '+esc(holeName(d,nextMissing))+' 보기','setWindHole('+nextMissing+')','secondary full missing-hole'):'')
    +'<div class="flex spaced">'+btn('시트 문구 복사','copyWind()','secondary')+btn('시트 이미지 저장','saveWindImage()')+'</div>'
    +'<div id="copy-notes"'+(hasWindNotes(d)?'':' hidden')+'>'+btn('공략 메모 포함 복사','copyWind(true)','secondary full spaced')+'</div>';
  return top+header+result+controls+card(fold('바람표 복사·저장',sheet)+credit,'wind-card')
    +'<div class="yard-tools">'+switchView+'</div>'+windCheckView();
}
function windText(includeNotes=false){
  const w=db.wind,data=windRows(),forecast=previewActive();
  const source=forecast?windHeight+' · '+windPreview.credit+(windPreview.provider==='open-meteo'?' · https://open-meteo.com/ · https://creativecommons.org/licenses/by/4.0/':''):prefs.demo?'예시 바람표':'직접 입력 바람표';
  const key='티박스에서 그린을 바라본 방향'+(forecast?' · 최대 풍속은 시간대별 최대 돌풍':'');
  return [windHeader(w),source+' · '+key,'번호 | 코스 | 티샷 | 방향 | '+(forecast?'예상':'평균')+' 풍속(m/s) | 최대 풍속(m/s)'+(includeNotes?' | 공략 메모':''),
    ...playingOrder(w).map(i=>{
      const r=windReading(data[i]),arrow=r.arrow;
      const row=[i+1,holeName(w,i),windSchedule(w,i),arrow,r.speed,r.gust];
      if(includeNotes)row.push(String(db.notes[windNoteKey(w,i)]||'').replace(/[\r\n|]+/g,' ').trim());
      return row.join(' | ');
    })].join('\n');
}
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('복사했습니다.')}catch{const e=document.createElement('textarea');e.value=t;document.body.append(e);e.select();document.execCommand('copy');e.remove();toast('복사했습니다.')}}
function copyWind(includeNotes=false){copyText(windText(includeNotes))}function copyReport(){let s=stats(chosenRounds());
if(!s.n){
  const scores=registeredScores();
  if(!scores.length){toast('분석할 스코어가 없습니다.');return}
  copyText('골프랩 실력 등록 스코어'+(prefs.demo?' (예시)':'')+'\n'+scores.length+'라운드 평균 '+fmt(avg(scores))+'타\n입력 순서 '+scores.join('타, ')+'타');
  return;
}
copyText('골프랩 경기력 리포트'+(prefs.demo?' (예시)':'')+'\n최근 '+s.n+'라운드 평균 '+fmt(s.score)+'타\n'+s.metrics.map(([n,a,b])=>n+' '+pct(a,b)).join('\n')+'\n목표 '+db.goal+'타 · 줄일 타수 제안\n'+allocate10(chosenRounds(),s.score-db.goal).map(x=>x.label+' '+fmt(x.t/10)+'타').join('\n')+'\n추천 훈련 '+taskInfo().name)}
function saveWindImage(){
  const canvas=document.createElement('canvas'),w=db.wind,data=windRows(),basis=sheetBasis(data),forecast=previewActive();
  canvas.width=900;canvas.height=1250;
  const ctx=canvas.getContext('2d'),xs=[40,300,470,625,805];
  ctx.fillStyle='#fff';ctx.fillRect(0,0,900,1250);
  ctx.fillStyle='#194b38';ctx.fillRect(0,0,900,150);
  ctx.fillStyle='#fff';ctx.font='bold 32px sans-serif';ctx.fillText('골프랩 | 18홀 바람표',36,48);
  ctx.font='23px sans-serif';ctx.fillText(windHeader(w),36,88,828);
  ctx.font='20px sans-serif';ctx.fillText((forecast?windHeight:prefs.demo?'예시 데이터':'직접 입력')+' · '+basis.legend,36,126,828);
  ctx.font='bold 23px sans-serif';ctx.fillStyle='#15231e';
  ['코스','티샷','방향',forecast?'예상 풍속':'평균 풍속','최대 풍속'].forEach((v,i)=>{
    ctx.textAlign=i?'center':'left';ctx.fillText(v,xs[i],192);
  });
  playingOrder(w).forEach((i,slot)=>{
    const a=data[i],r=windReading(a),y=240+slot*52;
    if(slot%2===0){ctx.fillStyle='#eef3ef';ctx.fillRect(15,y-34,870,52)}
    ctx.fillStyle='#15231e';ctx.font='bold 24px sans-serif';ctx.textAlign='left';
    ctx.fillText(holeName(w,i),xs[0],y,188);ctx.textAlign='center';
    ctx.fillText(windSchedule(w,i),xs[1],y,155);ctx.fillText(r.speed,xs[3],y);ctx.fillText(r.gust,xs[4],y);
    if(r.arrow==='—'){ctx.fillText('—',xs[2],y);return}
    ctx.save();ctx.translate(xs[2],y-9);ctx.rotate(a.dir*Math.PI/180);
    ctx.strokeStyle='#004BC4';ctx.lineCap='round';ctx.lineJoin='round';
    ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(0,-13);
    ctx.moveTo(-11,-2);ctx.lineTo(0,-13);ctx.lineTo(11,-2);ctx.stroke();ctx.restore();
  });
  ctx.textAlign='left';ctx.font='20px sans-serif';
  ctx.fillText('풍속 단위 m/s'+(forecast?' · 최대 풍속은 해당 시간대의 최대 돌풍입니다.':''),36,1178,828);
  if(forecast){
    ctx.font='17px sans-serif';ctx.fillText(windPreview.credit,36,1207,828);
    ctx.fillText((windPreview.provider==='open-meteo'?'open-meteo.com · ':'')+'https://creativecommons.org/licenses/by/4.0/',36,1233,828);
  }
  const link=document.createElement('a');link.download='골프랩_바람표.png';link.href=canvas.toDataURL();link.click();toast('바람표 이미지 저장');
}

function setRoundTee(v){setDraft('teeSet',v);render()}function setRoundDifficulty(v){setDraft('difficulty',v);render()}
function openModal(type){modal=type;render()}
function closeModal(){const after=modal==='review10'&&reviewState10?.after;reviewState10=null;modal='';if(after)navigate('analysis','요약');else render()}
function setRoundDate(v){setDraft('date',v)}function setRoundCourse(v){setDraft('course',v.trim());refreshHalves('round')}function setRoundTime(v){setDraft('time',v)}function setRoundEvent(v){setDraft('event',v)}
function setRoundFront(v){setDraft('front',v.trim())}function setRoundBack(v){setDraft('back',v.trim())}
const plans=[['무료','0원','기본 라운드 기록'],['대회권','5,900원','대회 준비와 상세 분석'],['선수 월 구독','9,900원','월간 이용'],['선수 시즌권','79,000원','시즌 이용'],['코치 월 구독','49,000원','코치용 서비스']];
function selectPlan(x){db.plan=x;if(save()){render();toast('관심 요금제로 저장했습니다. 실제 결제는 진행되지 않습니다.')}else{render()}}
function modalContent(){if(!modal)return '';let t='',h='';if(modal==='review10'){t='라운드 돌아보기';h=reviewBody10()}else if(modal==='recall'){t='긍정 회상 카드';h=RecallUI.writeView()}else if(modal==='recallView'){t='내 최고의 샷';h=RecallUI.viewView()}else if(modal==='round'){t='라운드 설정';h=field('골프장',input('text',db.draft.course,'setRoundCourse','id="round-course" autocomplete="off" oninput="suggestRound()" placeholder="골프장 이름을 적어 보세요"')+'<div id="round-list" class="course-list11"></div>')+field('대회명 또는 메모',input('text',db.draft.event,'setRoundEvent','placeholder="선택 입력"'))+field('날짜',input('date',db.draft.date,'setRoundDate'))+field('티오프 시간',input('time',db.draft.time,'setRoundTime'))+startPicker(db.draft)+field('전반 코스',halfBox('round','front',db.draft.course,db.draft.front)+input('text',courseName(db.draft.front)||'','setRoundFront','placeholder="직접 적어도 돼요"'))+field('후반 코스',halfBox('round','back',db.draft.course,db.draft.back)+input('text',courseName(db.draft.back)||'','setRoundBack','placeholder="직접 적어도 돼요"'))+parConfig10()+field('사용한 티',seg(TrainingUI.tees(),db.draft.teeSet||TrainingUI.defaultTee(),'setRoundTee'))+field('골프장 난이도',seg(['쉬움','보통','어려움'],db.draft.difficulty||'보통','setRoundDifficulty'))+btn('완료','closeModal()','full')}else if(modal==='golfer'){t='내 실력 등록';h=TrainingUI.registerForm()}else if(modal==='wind'){t='바람 설정';h=windSetup()}else if(modal==='backup'){t='기록 백업 및 복원';h=backupPanel()}else if(modal==='subscription'){t='구독';h='<p class="small">검토 중인 요금제입니다. 선택해도 결제되거나 자료 이용 범위가 달라지지 않습니다.</p>'+plans.map(([n,p,d])=>'<div class="plan"><div class="grow"><h3>'+n+'</h3><small>'+d+'</small></div><span class="price">'+p+'</span>'+btn(db.plan===n?'선택됨':'선택',"selectPlan('"+n+"')",'smallbtn secondary')+'</div>').join('')+'<div class="spaced"><h3>해지 및 환불 안내</h3><p class="small spaced">실서비스 결제 시스템과 약관이 확정된 후 실제 신청, 해지 및 환불 절차를 연결합니다.</p>'+btn('닫기','closeModal()','full secondary')+'</div>'}else{t='내 골프랩';h=(internalWindReview()?'<p class="small">시범판 7 · 2026.12.29</p>':'')+field('사용 모드',seg(['일반 골퍼','선수'],prefs.mode,'setMode'))+field('데이터 모드',seg(['예시 데이터','내 기록'],prefs.demo?'예시 데이터':'내 기록','chooseDemo'))+field('화면 모드',seg(['밝게','어둡게'],prefs.theme==='light'?'밝게':'어둡게','chooseTheme'))+card('<h3>구독 요금제</h3><div class="between spaced"><span>'+esc(db.plan)+'</span>'+btn('구독 보기','openModal(\'subscription\')','secondary smallbtn')+'</div>')+'<div class="spaced">'+btn('리포트 복사 및 공유','copyReport()','full secondary')+'</div><div class="spaced">'+btn('기록 백업 및 복원',"openModal('backup')",'full secondary')+'</div>'+GolfLabCloud.panel()}return '<div class="modal-back" onclick="if(event.target===this)closeModal()"><section class="modal" role="dialog" aria-modal="true" aria-label="'+t+'"><div class="between"><h2>'+t+'</h2><button class="icon-btn" aria-label="닫기" onclick="closeModal()">'+icon('x')+'</button></div>'+h+'</section></div>'}
function setMode(v){prefs.mode=v;save();render()}function chooseDemo(v){if(prefs.demo!==(v==='예시 데이터'))toggleDemo()}function chooseTheme(v){prefs.theme=v==='밝게'?'light':'dark';save();render()}function toggleTheme(){chooseTheme(prefs.theme==='light'?'어둡게':'밝게')}
function render(){const was=document.querySelector('.modal'),modalAt=was?.scrollTop,modalName=was?.getAttribute?.('aria-label');document.documentElement.dataset.theme=prefs.theme;document.querySelector('meta[name=theme-color]')?.setAttribute?.('content',prefs.theme==='dark'?'#090f14':'#f2f5f6');let tabs=[['today','home','내 골프'],['analysis','chart','분석'],['record','flag','기록'],['training','target','훈련'],['wind','wind','바람']];let contents={today:home,analysis,record,training,wind};$('#app').innerHTML='<header class="header"><div class="wrap headin"><button class="brand" onclick="navigate(\'today\')"><span class="brand-mark" aria-hidden="true"><span class="mark-line"></span><span class="mark-ball"></span></span><span class="brand-word">골프랩</span></button><div class="head-actions"><button class="mode-pill" onclick="changeMode()">'+esc(prefs.mode)+'</button><button class="icon-btn" aria-label="화면 모드 전환" onclick="toggleTheme()">'+icon(prefs.theme==='dark'?'sun':'moon')+'</button><button class="icon-btn" aria-label="내 골프랩 및 구독" onclick="openModal(\'profile\')">'+icon('user')+'</button></div></div></header><main class="wrap page page-'+page+'">'+(prefs.demo?'<div class="notice"><span class="demo-label">예시 데이터'+(season10?' · 60라운드':'')+'</span><button onclick="toggleDemo()">내 기록 시작</button></div>':'')+'<div id="cloud-notice">'+GolfLabCloud.notice()+'</div><div id="storage-notice">'+storageBanner()+'</div>'+contents[page]()+'</main><nav class="nav" aria-label="하단 메뉴"><div class="nav-inner">'+tabs.map(([k,i,t])=>'<button class="'+(page===k?'active':'')+'" aria-current="'+(page===k?'page':'false')+'" onclick="navigate(\''+k+'\')">'+icon(i)+'<span>'+t+'</span></button>').join('')+'</div></nav>'+modalContent();const same=modalAt&&document.querySelector('.modal');if(same&&same.getAttribute('aria-label')===modalName)same.scrollTop=modalAt;alignPlot();alignStrips11();RecallUI.afterRender();TrainingUI.keepEntry()}
TrainingUI.restoreEntry();
render();

// 다른 기기에서 바뀐 기록을 화면에 반영한다. 입력 중이면 화면은 그대로 두고 기록만 바꾼다.
GolfLabCloud.attach({
 blocked:()=>storageState.blocked,
 current:()=>prefs.demo?null:db,
 accept(data){
  if(prefs.demo)return;
  db=data;storageState={data:db,raw:null,blocked:false,error:''};
  const a=document.activeElement;
  if(!modal&&!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))render();
 },
 normalize:x=>GolfLabStorage.normalize(x,defaultDB(false)),
 rerender:render,toast
});
findPars10();
