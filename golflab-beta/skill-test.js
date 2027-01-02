/* 실력 테스트. 무엇을 어떻게 치고 무엇을 세는지 한 번에 알 수 있게 안내하고, 결과를 날짜별로 남겨 연습으로 잇는다.
   목표 크기와 합격선은 초안입니다(대표 검토 전). 바꿀 때는 이 표만 고칩니다. */
(function(root){
"use strict";
const TRIES=10;
// size: [90대 이상, 80대, 79타 이하]
const TESTS=[
 {id:"driver",group:"티샷",name:"드라이버",drill:"long-aim",key:"tee",place:"연습장",size:[15,12,10],do:s=>["멀리 보이는 깃발이나 기둥 하나를 목표로 정하세요.","그 목표를 보고 드라이버 10개를 치세요.","목표에서 좌우 "+s+"m 안으로 간 공을 세어 보세요."],count:s=>"좌우 "+s+"m 안으로 간 공"},
 {id:"iron-long",group:"아이언",name:"롱 아이언",note:"4번이나 5번. 없으면 유틸리티",drill:"iron-target",key:"green",place:"연습장",size:[15,12,10],do:s=>["4번이나 5번 아이언을 꺼내세요. 없으면 유틸리티도 괜찮아요.","평소 그 클럽으로 가는 거리의 깃발을 목표로 정하고 10개를 치세요.","목표에서 좌우 "+s+"m 안으로 간 공을 세어 보세요."],count:s=>"좌우 "+s+"m 안으로 간 공"},
 {id:"iron-mid",group:"아이언",name:"미들 아이언",note:"6번, 7번, 8번 중 하나",drill:"iron-target",key:"green",place:"연습장",size:[12,10,8],do:s=>["7번 아이언을 꺼내세요. 6번이나 8번도 괜찮아요.","평소 그 클럽으로 가는 거리의 깃발을 그린이라고 생각하고 10개를 치세요.","깃발에서 좌우 "+s+"m 안으로 간 공을 세어 보세요."],count:s=>"좌우 "+s+"m 안으로 간 공"},
 {id:"iron-short",group:"아이언",name:"숏 아이언",note:"9번이나 피칭웨지",drill:"iron-target",key:"green",place:"연습장",size:[10,8,6],do:s=>["9번 아이언이나 피칭웨지를 꺼내세요.","평소 그 클럽으로 가는 거리의 깃발을 목표로 정하고 10개를 치세요.","깃발에서 좌우 "+s+"m 안으로 간 공을 세어 보세요."],count:s=>"좌우 "+s+"m 안으로 간 공"},
 {id:"approach",group:"어프로치",name:"30m 어프로치",drill:"short-distance",key:"short",place:"어프로치 연습장이나 연습장 30m 깃발",size:[5,4,3],do:s=>["30m 떨어진 목표를 정하세요.","웨지로 10개를 치세요.","목표에서 "+s+"m 안에 멈춘 공을 세어 보세요. 어른 걸음으로 "+Math.round(s/.75)+"걸음쯤이에요."],count:s=>s+"m 안에 멈춘 공"},
 {id:"putt-1",group:"퍼팅",name:"1m 퍼팅",drill:"putt-aim",key:"putting",place:"연습 그린",size:[1,1,1],pass:[8,9,9],do:()=>["홀에서 1m 떨어진 곳에 공을 놓으세요. 퍼터 길이쯤이에요.","자리를 조금씩 바꿔 가며 10개를 치세요.","홀에 들어간 공을 세어 보세요."],count:()=>"들어간 공"},
 {id:"putt-2",group:"퍼팅",name:"2m 퍼팅",drill:"putt-aim",key:"putting",place:"연습 그린",size:[2,2,2],pass:[4,5,6],do:()=>["홀에서 2m 떨어진 곳에 공을 놓으세요. 퍼터 두 개 길이쯤이에요.","자리를 조금씩 바꿔 가며 10개를 치세요.","홀에 들어간 공을 세어 보세요."],count:()=>"들어간 공"},
 {id:"putt-3",group:"퍼팅",name:"3m 퍼팅",drill:"putt-aim",key:"putting",place:"연습 그린",size:[3,3,3],pass:[2,3,4],do:()=>["홀에서 3m 떨어진 곳에 공을 놓으세요. 어른 걸음으로 네 걸음이에요.","자리를 조금씩 바꿔 가며 10개를 치세요.","홀에 들어간 공을 세어 보세요."],count:()=>"들어간 공"},
 {id:"putt-long",group:"퍼팅",name:"10m 거리 맞추기",drill:"putt-distance",key:"putting",place:"연습 그린",size:[1.5,1.2,1],do:s=>["홀에서 10m 떨어진 곳에 공을 놓으세요. 어른 걸음으로 열세 걸음쯤이에요.","넣으려 하지 말고 홀 옆에 세운다는 마음으로 10개를 치세요.","홀에서 "+s+"m 안에 멈춘 공을 세어 보세요."],count:s=>s+"m 안에 멈춘 공"}
];
const PASS=[4,5,6];
let openId="",count=null,savedKey="";
const tier=()=>{const l=TrainingUI.playerLevel();return !l||l==="100대"||l==="90대"?0:l==="80대"?1:2};
const sizeOf=t=>t.size[tier()],passOf=(t,n=tier())=>(t.pass||PASS)[n];
const log=id=>Object.entries(db.tests||{}).filter(([k,v])=>k.startsWith(id+"@")&&v.date).sort((a,b)=>a[0]<b[0]?-1:1).map(([,v])=>v);
function results(){return TESTS.map(t=>{const l=log(t.id);return l.length?{t,last:l.at(-1),before:l.at(-2),list:l,need:passOf(t,l.at(-1).tier??tier())}:null}).filter(Boolean)}
// 합격선에서 가장 모자란 것부터. 30일이 지난 결과는 훈련 추천에 쓰지 않는다.
function weak(){
  const from=new Date(Date.parse(today+"T00:00:00Z")-30*864e5).toISOString().slice(0,10);
  return results().filter(r=>r.last.date>=from&&r.last.success<r.need).sort((a,b)=>a.last.success/a.need-b.last.success/b.need);
}
function toggle(id){openId=openId===id?"":id;count=null;savedKey="";render()}
function bump(n){count=Math.max(0,Math.min(TRIES,(count??0)+n));const e=document.getElementById("test-count");if(e)e.value=count}
function type(v){const n=Number(v);count=String(v).trim()!==""&&Number.isInteger(n)&&n>=0&&n<=TRIES?n:null}
function save(){
  const t=TESTS.find(x=>x.id===openId);if(!t)return;
  if(count===null){toast("10개 중 몇 개였는지 0부터 10까지 적어 주세요.");return}
  const next=GolfLabStorage.clone(db);next.tests={...next.tests,[t.id+"@"+today]:{tries:TRIES,success:count,date:today,tier:tier()}};
  if(!commitDB(next))return;
  savedKey=t.id;count=null;render();toast("테스트 결과를 저장했습니다.");
}
const practice=t=>btn("이 결과에 맞는 연습 하기","GolfLabTest.practice('"+t.id+"')","full");
function outcome(r){
  const d=r.before?r.last.success-r.before.success:null,ok=r.last.success>=r.need;
  return '<div class="test-result"><div class="scorebig">'+r.last.success+'<span class="goal-unit"> / '+r.last.tries+'개</span></div><p class="body"><strong>'+(ok?"목표 "+r.need+"개를 해냈어요.":"목표는 "+r.need+"개예요. "+(r.need-r.last.success)+"개만 더 늘려 봐요.")+"</strong>"+(d===null?" 첫 결과예요. 일주일 연습하고 같은 방법으로 다시 재 보세요.":d>0?" 지난번보다 "+d+"개 늘었어요.":d<0?" 지난번보다 "+-d+"개 적어요. 그날 컨디션일 수 있으니 한 번 더 재 보세요.":" 지난번과 같아요.")+"</p>"
    +(r.list.length>1?'<p class="small">지난 기록 · '+r.list.slice(-6).map(x=>Number(x.date.slice(5,7))+"/"+Number(x.date.slice(8))+" "+x.success+"개").join(" → ")+"</p>":"")+practice(r.t)+btn("분석에서 보기","navigate('analysis','연습·테스트')","full secondary")+"</div>";
}
function row(t){
  const s=sizeOf(t),r=results().find(x=>x.t.id===t.id),on=openId===t.id;
  return '<div class="test-row"><button type="button" class="test-head" aria-expanded="'+on+'" onclick="GolfLabTest.toggle(\''+t.id+'\')"><span><strong>'+esc(t.name)+"</strong><small>"+esc(t.note||t.place)+'</small></span><b class="'+(r?r.last.success>=r.need?"good":"low":"")+'">'+(r?r.last.success+"/"+r.last.tries:"재 보기")+"</b></button>"
    +(on?'<div class="test-body">'+(savedKey===t.id&&r?outcome(r)+btn("한 번 더 재기","GolfLabTest.again()","full secondary"):'<p class="small">'+esc(t.place)+" · 공 10개 · 목표 "+passOf(t)+'개</p><ol class="steps11">'+t.do(s).map(x=>"<li><span>"+esc(x)+"</span></li>").join("")+'</ol><div class="field"><label for="test-count">'+esc(t.count(s))+' (10개 중)</label><div class="counter"><button aria-label="줄이기" onclick="GolfLabTest.bump(-1)">−</button><input id="test-count" type="number" inputmode="numeric" min="0" max="10" value="'+(count??"")+'" placeholder="—" oninput="GolfLabTest.type(this.value)"><button aria-label="늘리기" onclick="GolfLabTest.bump(1)">+</button></div></div>'+btn(Number(today.slice(5,7))+"월 "+Number(today.slice(8))+"일 결과로 저장","GolfLabTest.save()","full")+(r?'<p class="small spaced">지난 결과 · '+esc(r.last.date)+" · "+r.last.success+"/"+r.last.tries+"개</p>":""))+"</div>":"")+"</div>";
}
function again(){savedKey="";render()}
function start(id){const t=TESTS.find(x=>x.id===id);if(t)TrainingUI.openDrill(t.id.startsWith("iron")&&tier()===0?"iron-strike":t.drill)}
function view(){
  const low=weak()[0],groups=[...new Set(TESTS.map(t=>t.group))];
  return card("<h2>실력 테스트</h2><p class=\"body spaced\">공 10개로 내 실력을 재 보는 시간이에요. 하나를 골라 안내대로 치고, 성공한 개수만 적으면 돼요. 하루에 다 하지 않아도 괜찮아요.</p>"+(low?'<div class="test-first"><p class="body"><strong>먼저 연습할 것 · '+esc(low.t.name)+"</strong> "+low.last.success+"/"+low.last.tries+"개</p>"+practice(low.t)+"</div>":""))
    +groups.map(g=>section(g,card(TESTS.filter(t=>t.group===g).map(row).join("")))).join("")+'<p class="small spaced">테스트마다 어려운 정도가 달라요. 다른 테스트와 비교하지 말고 같은 테스트의 지난 결과와 비교해 보세요.</p>';
}
// 분석: 라운드에서 잃은 타수, 테스트 결과, 훈련 결과를 나란히 본다
const keyName={tee:"티샷",green:"아이언샷",short:"그린 주변",putting:"퍼팅"};
function analysis(){
  const T=GolfLabTraining,D=GolfLabTrainingData,rounds=T.recentRounds(db.rounds.filter(r=>r.holes.every(Boolean)),5),loss=rounds.length?loss10(rounds)[0]:startLosses10(db.golfer)[0];
  const all=results(),low=weak()[0],h=(Array.isArray(db.training.history)?db.training.history:[]).filter(x=>x?.drillId&&x.tries);
  const from=new Date(Date.parse(today+"T00:00:00Z")-30*864e5).toISOString().slice(0,10),month=h.filter(x=>x.date>=from);
  if(!all.length&&!h.length)return card('<h2>연습과 테스트 분석</h2><p class="body spaced">실력 테스트를 하거나 훈련 결과를 저장하면 여기에서 라운드 기록과 함께 분석해 드려요.</p><div class="spaced">'+btn("실력 테스트 하기","navigate('training','실력 테스트')","full")+"</div>");
  const lines=[];
  if(loss)lines.push((rounds.length?"라운드에서는 <strong>"+esc(loss.label)+"</strong>에서 타수를 가장 많이 잃었어요.":"적어 주신 최근 라운드에서는 <strong>"+esc(loss.label)+"</strong>가 가장 컸어요."));
  if(low)lines.push("테스트에서는 <strong>"+esc(low.t.name)+"</strong>이 목표보다 "+(low.need-low.last.success)+"개 모자라요.");
  else if(all.length)lines.push("최근 한 달 테스트는 모두 목표를 해냈어요.");
  if(loss&&low)lines.push(loss.key===low.t.key?"라운드와 테스트가 같은 곳을 가리켜요. <strong>"+keyName[low.t.key]+"</strong>부터 연습하세요.":"서로 다른 곳이 나왔어요. 라운드에서 잃은 타수를 먼저 줄이고, "+esc(low.t.name)+"은 두 번째로 연습하세요.");
  lines.push("최근 한 달 동안 훈련 결과를 "+month.length+"번 저장했어요.");
  const bar=(name,a,n,need,info,good)=>'<div class="ana-row"><div class="between"><strong>'+esc(name)+'</strong><b class="'+(good?"good":"low")+'">'+a+"/"+n+'</b></div><div class="ana-bar" role="img" aria-label="'+esc(name)+" "+a+"/"+n+(need?", 목표 "+need:"")+'"><i style="width:'+a/n*100+'%"></i>'+(need?'<u style="left:'+need/n*100+'%"></u>':"")+'</div><small>'+info+"</small></div>";
  const change=d=>d>0?"지난번보다 "+d+"개 늘었어요":d<0?"지난번보다 "+-d+"개 적어요":"지난번과 같아요";
  const tests=all.map(r=>bar(r.t.name,r.last.success,r.last.tries,r.need,esc(r.last.date)+" · 목표 "+r.need+"개 · "+(r.before?change(r.last.success-r.before.success):"첫 결과"),r.last.success>=r.need)).join("");
  const last=new Map();for(const x of h){const k=x.drillId;(last.get(k)||last.set(k,[]).get(k)).push(x)}
  const drills=[...last.entries()].map(([id,l])=>({d:D.drills.find(x=>x.id===id),l})).filter(x=>x.d).sort((a,b)=>a.l.at(-1).date<b.l.at(-1).date?1:-1).slice(0,8).map(({d,l})=>{const a=l.at(-1),b=l.at(-2);return bar(d.name,a.success,a.tries,0,esc(a.date)+" · "+l.length+"번째"+(b&&b.tries===a.tries?" · "+change(a.success-b.success):""),!b||a.success/a.tries>=b.success/b.tries)}).join("");
  return card('<h2>한눈에 보기</h2><div class="ana-lines">'+lines.map(x=>"<p>"+x+"</p>").join("")+"</div>"+(low?practice(low.t):btn("맞춤 훈련 보기","TrainingUI.startFocus('')","full")))
    +(tests?section("실력 테스트",card(tests+'<p class="small">세로선이 목표예요.</p>')):"")+(drills?section("훈련 결과",card(drills)):"")+btn("실력 테스트 하기","navigate('training','실력 테스트')","full secondary");
}
root.GolfLabTest={analysis,view,toggle,bump,type,save,again,practice:start,weak,tests:TESTS};
})(globalThis);
