/* Distance-only putting analysis. Uses existing hole records; no data/schema changes. */
(function(root){
 "use strict";
 const RINGS=[1,2,3,4,5,6], EDGES=[...RINGS,10,Infinity], TARGETS=[50,70,80], MIN=5;
 const eligible=h=>h&&typeof h.first==="number"&&Number.isFinite(h.first)&&h.first>0&&Number.isInteger(h.putts)&&h.putts>=1;
 const rate=(n,d)=>d?n/d:null;
 const known=h=>h.good==="예"||h.good==="아니오";
 function metric(rows){
  const n=rows.length,made=rows.filter(h=>h.putts===1).length,knownRows=rows.filter(known),goodRows=knownRows.filter(h=>h.good==="예"),otherRows=knownRows.filter(h=>h.good==="아니오");
  return {n,made,rate:rate(made,n),goodN:knownRows.length,good:goodRows.length,goodRate:rate(goodRows.length,knownRows.length),goodMade:goodRows.filter(h=>h.putts===1).length,notGoodN:otherRows.length,notGoodMade:otherRows.filter(h=>h.putts===1).length};
 }
 function analyze(rounds,options={}){
  const target=TARGETS.includes(options.target)?options.target:50,
    mode=options.mode==="birdie"?"birdie":"all";
  const all=rounds.flatMap(r=>r.holes||[]).filter(eligible);
  // A birdie putt starts after exactly par minus two strokes; exclude eagle/par attempts.
  const rows=all.filter(h=>mode==="all"||h.strokes-h.putts===h.par-2);
  const bins=EDGES.map((hi,i)=>{
    const lo=i?EDGES[i-1]:0, group=rows.filter(h=>h.first>lo&&h.first<=hi);
    return {lo,hi,...metric(group)};
  });
  let reach=null,stop="insufficient",next=null;
  for(const b of bins.slice(0,RINGS.length)){
    if(b.n<MIN){stop="insufficient";next=b;break}
    if(b.rate*100<target){stop="below";next=b;if(reach===null)reach=0;break}
    reach=b.hi;stop="limit";
  }
  // 연습 추천은 원에 보이는 6m까지만 봅니다. 더 먼 거리는 표로만 확인합니다.
  const weak=bins.slice(0,RINGS.length).find(b=>b.n>=MIN&&b.rate*100<target)||null;
  return {target,mode,allN:all.length,summary:metric(rows),bins,reach,stop,next,weak};
 }
 const pc=(n,d)=>d?Math.round(n/d*100)+"%":"—";
 const ratio=(n,d)=>d?pc(n,d)+" ("+n+"/"+d+")":"미기록";
 const label=b=>b.hi===Infinity?b.lo+"m 초과":b.lo+"~"+b.hi+"m";
 const option=(name,active,action)=>'<button class="pz-option'+(active?' selected':'')+'" type="button" aria-pressed="'+active+'" onclick="'+action+'">'+name+'</button>';
 function chart(r){
  const scale=20,center=160;
  const filled=r.reach>0?'<circle cx="160" cy="150" r="'+r.reach*scale+'" class="pz-fill"/>':'';
  const rings=RINGS.slice().reverse().map(m=>'<circle cx="160" cy="150" r="'+m*scale+'" class="pz-ring"/><text x="160" y="'+(150-m*scale+13)+'" text-anchor="middle" class="pz-distance">'+m+'m</text>').join('');
  const boundary=r.reach>0?'<circle cx="160" cy="150" r="'+r.reach*scale+'" class="pz-boundary"/>':'';
  return '<div class="pz-map"><svg viewBox="0 0 320 300" role="img" aria-label="'+(r.reach>0?'홀컵 중심 '+r.reach+'m까지 목표 성공률을 관측한 원형 범위':r.reach===0?'1m 이내 목표 미달':'표본 부족')+'" xmlns="http://www.w3.org/2000/svg"><circle cx="160" cy="150" r="120" class="pz-green"/>'+filled+rings+boundary+'<circle cx="160" cy="150" r="5.8" class="pz-hole"/><text x="160" y="172" text-anchor="middle" class="pz-distance">홀컵</text></svg></div>';
 }
 function render(rounds,options){
  const r=analyze(rounds,options),s=r.summary,w=r.weak;
  const reach=r.reach===null?'표본 부족':r.reach===0?'1m 이내 미달':r.reach+'m';
  const status=r.reach===null?'가까운 구간의 기록이 더 필요합니다.':r.reach===0?'첫 1m 구간의 원펏률이 목표에 미치지 못했습니다.':r.stop==='limit'?'표시 범위 6m까지 목표를 충족했습니다.':r.stop==='below'?'다음 '+label(r.next)+' 구간에서 목표 미달이 관측되었습니다.':'다음 '+label(r.next)+' 구간은 표본이 부족합니다.';
  const comparison=w&&w.good>=MIN&&w.notGoodN>=MIN;
  return '<section class="section pz-page"><div class="section-title"><h2>버디 트라이 존</h2></div><div class="card pz-card"><p>거리별 원펏률을 기준으로 확인된 나의 퍼팅 범위입니다.</p><div class="pz-controls">'+option('전체 첫 퍼팅',r.mode==='all',"setPuttingZoneMode('all')")+option('버디 기회만',r.mode==='birdie',"setPuttingZoneMode('birdie')")+'</div><div><div class="pz-label">목표 원펏률</div><div class="pz-controls">'+TARGETS.map(n=>option(n+'%',r.target===n,'setPuttingZoneTarget('+n+')')).join('')+'</div></div><div class="pz-summary"><div><small>확인된 거리</small><strong>'+reach+'</strong></div><div><small>원펏률</small><strong>'+pc(s.made,s.n)+'</strong><small>'+s.made+'/'+s.n+'회</small></div></div>'+chart(r)+'<p class="pz-status"><strong>'+status+'</strong></p><p class="small">1m 단위로 최소 '+MIN+'회 이상 기록된 가까운 구간부터 목표 원펏률을 연속 충족한 범위를 표시합니다. 표본 기준은 잠정이며, 방향·경사·그린 속도를 고려한 실제 성공 확률 지도가 아닙니다.</p></div><div class="card pz-card"><h2>거리별 퍼팅 성공률과 굿롤률</h2><div class="pz-table"><div class="pz-row pz-head"><span>거리</span><span>원펏률</span><span>굿롤률</span></div>'+r.bins.map(b=>'<div class="pz-row"><div><strong>'+label(b)+'</strong><small>'+b.n+'회'+(b.n&&b.n<MIN?' · 표본 부족':'')+'</small></div><div><strong>'+pc(b.made,b.n)+'</strong><small>'+b.made+'/'+b.n+'</small></div><div><strong>'+pc(b.good,b.goodN)+'</strong><small>'+b.good+'/'+b.goodN+'</small></div></div>').join('')+'</div><p class="small">굿롤률은 기존 홀별 굿롤 기록이 있는 퍼팅만 분모로 사용합니다. 미기록은 제외합니다.</p></div><div class="card pz-card"><h2>우선 점검할 거리</h2>'+(w?'<div class="pz-focus">'+label(w)+' · 원펏률 '+ratio(w.made,w.n)+'</div><p class="small">목표 미달이 관측된 구간 중 가까운 구간입니다.</p><h3>굿롤 여부별 원펏률</h3><div class="pz-compare"><div><small>굿롤 예</small><strong>'+ratio(w.goodMade,w.good)+'</strong></div><div><small>굿롤 아니오</small><strong>'+ratio(w.notGoodMade,w.notGoodN)+'</strong></div></div><p class="small">'+(comparison?'같은 거리 구간의 관찰 비교이며 굿롤이 차이의 원인이라고 단정할 수 없습니다.':'두 그룹 각각 '+MIN+'회 이상이 되면 차이를 참고할 수 있습니다. 현재 관측값만 표시합니다.')+'</p><h3>권장 연습</h3><ol class="pz-drills"><li>해당 거리에서 동일한 조건으로 10회 퍼팅해 거리감과 출발 방향을 점검합니다.</li><li>성공 여부와 굿롤을 확인하면서 스트로크 리듬과 크기를 일정하게 유지해 봅니다.</li><li>같은 거리에서 다시 10회 실시하고 원펏률과 굿롤률을 비교합니다.</li></ol><p class="small">관찰된 결과를 바탕으로 제안한 점검 과제입니다. 실제 기술적 원인은 코치와 함께 확인하세요.</p>':'<p>표본이 충분하고 목표에 미달한 구간이 확인되면 해당 거리의 연습을 제안합니다. 기록이 적거나 목표를 충족한 경우에는 약점을 단정하지 않습니다.</p>')+'</div></section>';
 }
 root.GolfLabPuttingZone={analyze,metric,chart,render,MIN,RINGS,TARGETS};
})(globalThis);
