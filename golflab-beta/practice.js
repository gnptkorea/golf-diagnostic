"use strict";
// Never infer the source of a penalty from tee direction alone.
const feelName10={tee:'티샷',green:'아이언샷',short:'그린 주변 어프로치',putting:'퍼팅',focus:'집중과 마음'};
// 홀별 기록이 없을 때, 처음에 떠올려 적은 최근 라운드로 먼저 할 연습을 고른다.
function startLosses10(g) {
  const d=g?.detail;if(!d)return [];
  const score=g.entries?.[0]?.score, rest=Math.max(0,(Number.isFinite(score)?score-72:0)-(d.penalty||0)-(d.three||0)), out={};
  if(d.penalty)out.penalty=d.penalty;
  if(d.three)out.putting=d.three;
  if(d.feel)out[d.feel]=(out[d.feel]||0)+Math.max(2,rest*.5);
  const say={penalty:'벌타 '+d.penalty+'타',putting:d.three?'쓰리 퍼팅 '+d.three+'홀':'많이 잃었다고 느낀 퍼팅'};
  return Object.entries(out).map(([key,value])=>({key,value,label:say[key]||'많이 잃었다고 느낀 '+feelName10[key]})).sort((a,b)=>b.value-a.value);
}
function practicePlan10(rounds, minutes, level, focus, history, preferred) {
  const D = GolfLabTrainingData, T = GolfLabTraining;
  const recent = T.recentRounds(rounds.filter(r => r.holes.length === 18 && r.holes.every(Boolean)), 5);
  const h = recent.flatMap(r => r.holes), count = recent.length;
  const told = count ? [] : startLosses10(db.golfer), losses = count ? loss10(recent).filter(x => x.value > 0) : told;
  const sum = (a, key) => a.reduce((n,x) => n+(x[key]||0),0);
  const rate = (x,n) => n ? Math.round(100*x/n)+'%' : '기록 없음';
  const gir = h.filter(x => x.strokes - x.putts <= x.par - 2), missed=h.filter(x=>x.strokes-x.putts>x.par-2);
  const penalty=sum(h,'penalty'), tee=h.filter(x=>x.par>3 && ['좌','우','페어웨이'].includes(x.tee));
  const start = recent.flatMap(r => T.playOrder(r).slice(0,3)), early = sum(start,'penalty');
  const byShot = ['티샷','그린 공략','그린 주변'].map(name=>({name,
    n:sum(h.filter(x=>x.penaltyAt?.replace?.(/ /g,'')===name.replace(/ /g,'')),'penalty')
  })).sort((a,b)=>b.n-a.n);
  const origin = byShot[0].n>0 && byShot[0].n*2>=penalty && byShot[0].n>byShot[1].n ? byShot[0].name : told.some(x=>x.key==='tee') ? '티샷' : '';
  const levels = ['focus','tension','confidence'].map(key=>{
    const a=recent.map(r=>rating10(r,key)).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);
    return {key,n:a.length,avg:a.reduce((s,v)=>s+v,0)/a.length};
  }).filter(x=>x.n>=2 && x.avg<=3).sort((a,b)=>a.avg-b.avg);
  const novice=level==='100대'||level==='90대', advanced=D.eliteLevels.includes(level)||level==='78~79타';
  const surge=early>=2 && early*6>penalty*1.5;
  const pool={
    tee:novice?['long-timing','long-aim']:['long-aim','long-timing'],
    green:novice?['iron-strike','iron-target']:['iron-target','iron-strike'],
    short:['short-distance','short-contact'], putting:['putt-distance','putt-aim'],
    other:['routine-order','mental-focus'], routine:['routine-order','routine-breath'],
    focus:['mental-focus','routine-order'],tension:['routine-breath','mental-reset'],confidence:['mental-reset','mental-focus']
  };
  pool.penalty=origin==='티샷'?pool.tee:origin==='그린 공략'?pool.green:origin==='그린 주변'?pool.short:
    surge?['routine-breath','routine-order']:['routine-order','routine-breath'];
  const dist=/^(\d+(?:\.\d+)?)\s*[~–-]\s*(\d+(?:\.\d+)?)\s*m?$/.exec(focus||'');
  const distance=dist?dist[1]+'~'+dist[2]+'m':'';
  const notes=[];
  if(count){
    notes.push('평균 '+(sum(h,'strokes')/count).toFixed(1)+'타 · 파온율 '+rate(gir.length,h.length)+(tee.length?' · 페어웨이 안착률 '+rate(tee.filter(x=>x.tee==='페어웨이').length,tee.length):''));
    notes.push(losses.length ? '가장 큰 손실은 '+losses[0].label+' · 라운드당 '+losses[0].value.toFixed(1)+'타예요.' : '파보다 더 친 홀이 없어 기본기를 다듬어요.');
    if(penalty)notes.push('벌타 '+penalty+'타 · '+(origin?origin+'에서 '+byShot[0].n+'타를 기록했어요.':'안전한 목표를 먼저 정해 보세요.'));
    if(surge) notes[notes.length-1]+=' 시작 세 홀의 벌타는 '+early+'타예요. 첫 티샷 전에 숨을 길게 내쉬세요.';
    notes.push('세이브율 '+rate(missed.filter(x=>x.strokes<=x.par).length,missed.length)+' · 파온 후 원퍼트율 '+rate(gir.filter(x=>x.putts===1).length,gir.length));
    const three=h.filter(x=>x.par===3&&['좌','우','그린 온'].includes(x.tee)), lost=three.filter(x=>x.tee!=='그린 온'), lefts=lost.filter(x=>x.tee==='좌').length;
    if(three.length>=4)notes.push('파3 티샷 '+three.length+'번 중 그린 온 '+(three.length-lost.length)+'번'+(lost.length?' · 놓친 쪽은 왼쪽 '+lefts+'번, 오른쪽 '+(lost.length-lefts)+'번':''));
    notes.push('라운드당 퍼팅 '+(sum(h,'putts')/count).toFixed(1)+'개 · 쓰리 퍼팅 '+(h.filter(x=>x.putts>=3).length/count).toFixed(1)+'홀');
  }else if(told.length){
    notes.push('적어 주신 최근 라운드에서 '+told[0].label+'부터 골랐어요.');
    notes.push('라운드를 홀별로 기록하면 더 정확하게 골라 드려요.');
  }else notes.push('18홀 기록이 쌓이면 타수를 잃은 순서로 추천해요. 지금은 기본 연습으로 시작해요.');
  const tasks=[];
  function push(key, reason, weight, chosen){
    if(tasks.some(x=>x.key===key || (key==='putting' && x.key==='distance')))return;
    const ids=chosen?[chosen]:pool[key]||pool.other;
    const id=ids.find(i=>!tasks.some(t=>t.id===i));
    if(!id || !D.drills.some(x=>x.id===id))return;
    tasks.push({key,id,reason,weight,choices:ids,dist:key==='distance'?distance:''});
  }
  const first=losses[0]?.value||1;
  if(preferred)push('selected','직접 연 연습',first,preferred);
  else if(distance)push('distance',distance+' 첫 퍼팅',first,+dist[2]<=2?'putt-aim':'putt-distance');
  else if(focus && Object.hasOwn(pool,focus))push(focus,'분석에서 선택한 연습',first);
  for(const x of losses){
    if(tasks[0]?.key===x.key || (distance && x.key==='putting'))continue;
    push(x.key,count?x.label+' · '+x.value.toFixed(1)+'타':x.label,x.value);
  }
  const tested=preferred?null:GolfLabTest.weak().find(x=>!tasks.some(t=>t.key===x.t.key));
  if(tested)push(tested.t.key,'실력 테스트 '+tested.t.name+' '+tested.last.success+'/'+tested.last.tries+'개',.6*first);
  if(surge)push('tension','시작 세 홀 긴장 풀기',.4*first);
  if(levels.length)push(levels[0].key,({confidence:'자신감',focus:'집중',tension:'긴장 조절'})[levels[0].key]+' · 평균 '+levels[0].avg.toFixed(1)+'점',.35*first);
  if(missed.length>=5 && missed.filter(x=>x.strokes<=x.par).length*2<missed.length)push('short','그린 주변에서 파 지키기',.3*first);
  if(tee.length>=5 && tee.filter(x=>x.tee!=='페어웨이').length*2>tee.length)push('tee','페어웨이 안착 연습',.3*first);
  for(const key of ['putting','green','routine','short','tee'])push(key,'기본기 유지',.2*first);
  const list=tasks.slice(0,preferred?1:({15:1,30:2,60:3,90:4})[minutes]||2);
  // Reserve time for each task and apportion the remainder in loss order.
  const floor=minutes===30?7:minutes===60?10:12;
  const spare=minutes-floor*list.length;
  list.forEach((t,i)=>{
    t.weight=Math.min(t.weight,list[i-1]?.weight??Infinity);
    if(!t.dist && t.choices.length>1){
      const last=history.filter(x=>x.date<today && t.choices.includes(x.drillId)).at(-1);
      if(last?.drillId===t.id && last.success>=last.tries*.8 && !list.some(x=>x.id===t.choices[1])) t.id=t.choices[1];
    }

  });
  for(const t of list)t.alternate=t.choices.find(id=>!list.some(x=>x.id===id));
  // 같은 묶음 안에서 날마다 다른 훈련으로 넘깁니다. 안 해 본 훈련을 먼저 내고, 하루 안에서는 바뀌지 않습니다.
  const day=Math.floor(Date.parse(today+'T00:00:00Z')/864e5), special=globalThis.GolfLabContent?.special||new Set();
  if(!preferred)for(const t of list){
    if(t.dist)continue;
    const all=D.drills.filter(d=>(d.family||d.id)===t.id && d.kind!=='N' && !special.has(d.id) && !(d.tier==='p'&&!advanced) && !(d.tier==='b'&&!novice));
    const seen=id=>history.filter(x=>x.drillId===id && x.date<today).at(-1)?.date||'';
    const order=all.map((d,i)=>({id:d.id,at:(i-day%all.length+all.length)%all.length,seen:seen(d.id)})).sort((a,b)=>a.seen<b.seen?-1:a.seen>b.seen?1:a.at-b.at);
    t.base=t.id;
    if(order.length>1){t.id=order[0].id;t.alternate=order[1].id;}
  }
  const total=sum(list,'weight');
  list.forEach(t=>t.minutes=floor+Math.floor(spare*t.weight/total));
  let leftover=minutes-sum(list,'minutes');
  for(let i=0;i<leftover;i++)list[i].minutes++;
  return {list,notes,count,novice,advanced,origin};
}

function drillDetail10(r,t,p) {
  const key=r.drill.id;
  const steps=r.steps.slice();
  if(t.dist){
    steps.splice(0,steps.length,'홀에서 '+t.dist+' 구간에 공을 놓으세요.','출발선과 멈출 곳을 정한 뒤 공을 굴리세요.','홀에 들어갔는지와 홀까지 남은 거리를 함께 확인하세요.');
  } else if(p.novice&&key==='long-timing')steps[1]='같은 타석에서 넓은 목표 한 곳으로만 가볍게 쳐 보세요.';
  const shot=/^(iron|long|short)-/.test(key);
  const stage=shot?(p.novice?'같은 자리에서 한 목표를 반복하고 잘 맞은 느낌을 말해 보세요.':
    (p.advanced||r.audience==='선수')?(/^(iron|long)-/.test(key)?'왼쪽·중앙·오른쪽으로 출발선을 바꾼 뒤 가장 편한 구질로 돌아오세요.':'낙하 지점을 유지하며 탄도를 바꿔 가장 편한 느낌을 찾으세요.'):'한 번에 목표 하나씩 바꾸며 리듬을 비교해 보세요.'):'';
  return {steps,stage};
}

function clubStats10(entries){
  const groups=new Map();
  for(const {club,carry} of entries){
    const id=club.normalize('NFC').replace(/\s+/g,'').toLowerCase();
    if(!id||!Number.isFinite(carry)||carry<=0)continue;
    if(!groups.has(id))groups.set(id,{club,values:[]});
    groups.get(id).values.push(carry);
  }
  return [...groups.values()].map(({club,values})=>{
    values.sort((a,b)=>a-b);
    const n=values.length;
    return {club,n,min:values[0],max:values[n-1],typical:(values[Math.floor(n/2)]+values[Math.floor((n-1)/2)])/2};
  }).sort((a,b)=>b.typical-a.typical);
}
function clubWind10(){
  const d=db.wind;
  if(prefs.mode!=='일반 골퍼'|| !Number.isFinite(d.factor)||d.factor<=0 || !sheetConfigured(d))return null;
  const row=windRows()[d.hole],info=windReading(row);
  if(!info.ready||!Number.isFinite(info.c?.along))return null;
  return {shift:info.c.along*d.factor,name:[d.course,holeName(d,d.hole),d.date,windSchedule(d,d.hole)].join(' · ')};
}
function suggestClub10(){
  const panel=$('#club-suggestion'),target=Number($('#club-target').value),data=clubStats10(db.clubs);
  if(!Number.isFinite(target)||target<=0){panel.textContent='목표 거리를 입력해 주세요.';return}
  const wind=$('#club-wind')?.checked?clubWind10():null;
  const required=target-(wind?.shift||0);
  if(!data.length || required<=0){panel.textContent='거리 기록과 바람 보정 값을 확인하세요.';return}
  const best=data.sort((a,b)=>Math.abs(a.typical-required)-Math.abs(b.typical-required))[0];
  panel.textContent=(wind?'바람 보정 후 '+Math.round(required*10)/10+'m 기준 · ':'')+
    best.club+' · 대표 '+Math.round(best.typical*10)/10+'m'+(best.n===1?' (1회 기록)':'')+
    (required<best.min||required>best.max?' · 측정 범위 밖이라 가장 가까운 클럽을 표시했어요.':'');
}
function clubs10(){
  const data=clubStats10(db.clubs),wind=clubWind10(),m=v=>Math.round(v*10)/10;
  const rows=data.map((x,i)=>'<tr><th>'+esc(x.club)+'<small>'+x.n+'회</small></th><td><strong>'+m(x.typical)+'</strong></td><td>'+(x.n>1?m(x.min)+'~'+m(x.max):'—')+'</td><td>'+(i?m(data[i-1].typical-x.typical):'—')+'</td></tr>').join('');
  const table='<table class="carry10"><thead><tr><th>클럽</th><th>대표</th><th>범위</th><th>차이</th></tr></thead><tbody>'+rows+'</tbody></table><p class="small spaced">단위 m · 대표 거리는 측정값의 중앙값이에요. 차이는 바로 위 클럽과의 거리 차이예요.</p>';
  const suggestion=field('목표 캐리 거리 (m)','<input id="club-target" type="number" step="any" min="1" inputmode="decimal" oninput="suggestClub10()">')+
    (wind?'<label class="carry-wind"><input id="club-wind" type="checkbox" onchange="suggestClub10()">선택한 바람 반영</label><p class="small">'+esc(wind.name)+'<br>직접 정한 거리 계수로 추정해요. 연습용으로만 참고하세요.</p>':'')+
    '<p id="club-suggestion" class="body spaced" role="status">가장 가까운 대표 거리를 찾아드려요.</p>';
  const history=db.clubs.map((x,i)=>line(esc(x.club)+' · '+m(x.carry)+'m','<button class="icon-btn" aria-label="거리 기록 삭제" onclick="deleteClub('+i+')">'+icon('x')+'</button>')).reverse().join('');
  return section('클럽별 캐리 거리',card(rows?table:noData('같은 클럽의 거리를 여러 번 기록해 보세요.')))+
    (rows?section('거리별 추천 클럽',card(suggestion)):'')+
    section('거리 기록하기',card(field('클럽','<input id="newclub" maxlength="36" list="club-options" placeholder="예) 7번 아이언"><datalist id="club-options">'+data.map(x=>'<option value="'+esc(x.club)+'"></option>').join('')+'</datalist>')+
    field('캐리 거리 (m)','<input id="carry" type="number" min="1" inputmode="decimal" step="any" placeholder="145">')+
    btn('거리 추가','addClub()','full')))+(history?fold('측정 기록',history):'');
}
