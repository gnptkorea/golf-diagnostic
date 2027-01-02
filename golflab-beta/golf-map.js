/* 전국 골프장 지도. 관리자가 버튼 하나로 모아 서버에 두면 모든 회원이 홀 방향·길이·파에 씁니다.
   지도 자료 © OpenStreetMap contributors (ODbL) */
(function(root){
"use strict";
const SERVERS=["https://overpass-api.de/api/interpreter?data=","https://overpass.private.coffee/api/interpreter?data="],FILE="map.json",CACHE="golflab-map";
const TILES=[];for(let s=33;s<38.6;s+=.95)for(let w=125.8;w<129.7;w+=1.3)TILES.push([s,w,Math.min(38.65,s+.95),w+1.3].map(x=>+x.toFixed(2)));
let data=null,busy=false,text="",made=null;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function ask(q){
  let last;
  for(let t=0;t<6;t++){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),100000);
    try{const r=await fetch(SERVERS[t%2]+encodeURIComponent(q),{signal:c.signal,credentials:"omit"});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(/timed out|out of memory/i.test(j.remark||""))throw Error("서버가 바쁨");return j.elements||[]}
    catch(e){last=e;await wait(root.GOLFLAB_FAST?10:4000*(t+1))}
    finally{clearTimeout(timer)}
  }
  throw last;
}
const r5=x=>Math.round(x*1e5)/1e5;
function build(courseEls,holeEls){
  const courses=[],seen=new Set();
  for(const e of courseEls){const id=e.type+"/"+e.id,b=e.bounds,c=e.center||(e.lat?{lat:e.lat,lon:e.lon}:b?{lat:(b.minlat+b.maxlat)/2,lon:(b.minlon+b.maxlon)/2}:null);if(seen.has(id)||!c)continue;seen.add(id);courses.push({id,name:String(e.tags?.["name:ko"]||e.tags?.name||"").trim(),lat:r5(c.lat),lon:r5(c.lon),b:b||null})}
  const holes={},done=new Set();let n=0;
  for(const h of holeEls){
    if(done.has(h.id)||!Array.isArray(h.geometry)||h.geometry.length<2)continue;done.add(h.id);
    const g=h.geometry.filter(Boolean),m=g[Math.floor(g.length/2)],far=c=>Math.hypot((c.lon-m.lon)*Math.cos(m.lat*Math.PI/180),c.lat-m.lat)*111195,pad=.0015;
    const inside=courses.filter(c=>c.b&&m.lat>=c.b.minlat-pad&&m.lat<=c.b.maxlat+pad&&m.lon>=c.b.minlon-pad&&m.lon<=c.b.maxlon+pad);
    const near=(inside.length?inside:courses.filter(c=>far(c)<2500)).sort((a,b)=>far(a)-far(b))[0];if(!near)continue;
    const t=h.tags||{},keep={};for(const k of ["ref","par","name","name:ko","name:en","golf:course","golf:course:name","course","course:name"])if(t[k])keep[k]=t[k];
    (holes[near.id]??=[]).push([keep,g.flatMap(p=>[r5(p.lat),r5(p.lon)])]);n++;
  }
  return {v:1,at:new Date().toISOString().slice(0,10),courses:courses.filter(c=>c.name||holes[c.id]).map(({b,...c})=>c),holes,n};
}
// 홀 그림: 티를 (0,0), 그린을 위쪽(+y)으로 놓고 미터 단위로 옮긴다
function clip(poly,[x0,y0,x1,y1]){
  const edge=(p,inside,cut)=>{const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ia=inside(a),ib=inside(b);if(ia)o.push(a);if(ia!==ib)o.push(cut(a,b))}return o};
  const at=(a,b,k,v)=>{const t=(v-a[k])/(b[k]-a[k]);return k?[a[0]+(b[0]-a[0])*t,v]:[v,a[1]+(b[1]-a[1])*t]};
  let p=poly;
  for(const [k,v,up] of [[0,x0,1],[0,x1,0],[1,y0,1],[1,y1,0]]){p=edge(p,q=>up?q[k]>=v:q[k]<=v,(a,b)=>at(a,b,k,v));if(!p.length)return p}
  return p;
}
const segment=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
const toLine=(p,line)=>{let m=1e9;for(let i=1;i<line.length;i++)m=Math.min(m,segment(p,line[i-1],line[i]));return m};
function thin(p,e=1.2){ // 눈에 안 보이는 점은 뺀다
  if(p.length<4)return p;
  const keep=(a,b)=>{let m=0,k=0;for(let i=a+1;i<b;i++){const d=segment(p[i],p[a],p[b]);if(d>m){m=d;k=i}}return m>e?[...keep(a,k),...keep(k,b)]:[a]};
  return [...keep(0,p.length-1),p.length-1].map(i=>p[i]);
}
const inside=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(a[1]>p[1]!==b[1]>p[1]&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function shapes(list,areas){ // list: 한 골프장의 홀, areas: 그 근처 도형
  return list.map(([tags,g])=>{
    const la=g[0],lo=g[1],cos=Math.cos(la*Math.PI/180),n=g.length,ex=(g[n-1]-lo)*cos*111195,ny=(g[n-2]-la)*111195,L=Math.hypot(ex,ny);
    if(L<40)return null;
    const ux=ex/L,uy=ny/L,to=(a,o)=>{const e=(o-lo)*cos*111195,m=(a-la)*111195;return [e*uy-m*ux,e*ux+m*uy]};
    const line=[];for(let i=0;i<n;i+=2)line.push(to(g[i],g[i+1]));
    const xs=line.map(p=>p[0]),box=[Math.min(...xs)-65,-35,Math.max(...xs)+65,Math.max(...line.map(p=>p[1]))+45],end=line.at(-1),out={green:[],fairway:[],water:[],bunker:[]};
    for(const a of areas){
      if(Math.abs(a.la-la)>.012||Math.abs(a.lo-lo)>.015)continue;
      const p=a.g.map(q=>to(q[0],q[1])),mid=[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
      let ok=false;
      if(a.k==="green")ok=Math.hypot(mid[0]-end[0],mid[1]-end[1])<35;
      else if(a.k==="fairway")ok=line.some((q,i)=>i&&inside(q,p))||Array.from({length:12},(_,i)=>{const y=end[1]*(i+1)/13;let j=line.findIndex((q,k)=>k&&q[1]>=y);if(j<1)j=line.length-1;const u=line[j-1],v=line[j],t=(y-u[1])/((v[1]-u[1])||1);return [u[0]+(v[0]-u[0])*t,y]}).some(q=>inside(q,p));
      else ok=p.some(q=>toLine(q,line)<(a.k==="bunker"?42:50));
      if(!ok)continue;
      const c=thin(clip(p,box)).map(q=>q.map(Math.round));if(c.length>2)out[a.k].push(c);
    }
    if(!out.green.length&&!out.fairway.length)return null;
    let length=0;for(let i=1;i<line.length;i++)length+=Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);
    const par=[3,4,5].includes(+tags.par)?+tags.par:length<=235?3:length>=460?5:4;
    return {length:Math.round(length),shots:par-2,line:line.map(q=>q.map(Math.round)),...out,drawn:true};
  });
}
function kind(t){const g=t?.golf;return g==="green"||g==="fairway"||g==="bunker"?g:/water_hazard$/.test(g||"")||t?.natural==="water"?"water":""}
const pictures=new Map();
async function picture(c){ // 골프장을 열 때 그 골프장 그림만 받는다
  const id=c?.type+"/"+c?.id;if(!data?.pics?.includes(id))return null;
  if(!pictures.has(id)){try{const r=await fetch(await root.GolfLabMedia.url("shape-"+id.replace("/","-")+".json"));if(!r.ok)return null;pictures.set(id,await r.json())}catch{return null}}
  return pictures.get(id);
}
const asked=new Set();
// 화면을 그리다가 그림이 아직 없으면 받아 온 뒤 한 번만 다시 그린다
function later(c){const id=c.type+"/"+c.id;if(page!=="wind"||asked.has(id)||pictures.has(id)||!data?.pics?.includes(id))return;asked.add(id);picture(c).then(ok=>{if(ok&&page==="wind"&&!modal&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||""))render()})}
function use(d){if(d?.v!==1||!Array.isArray(d.courses))return false;data=d;root.GolfLabWindSource.useMap(d.courses.filter(c=>c.name).map(c=>{const [type,id]=c.id.split("/");return {type,id,name:c.name,lat:c.lat,lon:c.lon}}));return true}
// 바람·파 화면이 쓰는 형식으로 돌려준다
const made2=new Map();
function elements(c){
  const id=c?.type+"/"+c?.id,list=data?.holes[id],old=made2.get(id);
  if(old&&old.list===list&&old.pic===pictures.get(id))return old.out;
  const out=list?{elements:list.map(([tags,g],i)=>({type:"way",id:i,tags,geometry:Array.from({length:g.length/2},(_,k)=>({lat:g[2*k],lon:g[2*k+1]})),shape:pictures.get(id)?.[i]||undefined}))}:null;
  made2.set(id,{list,pic:pictures.get(id),out});return out;
}
async function load(file){ // file: 서버 목록의 map.json
  const key="/golflab-map?"+encodeURIComponent(file.updated_at||file.created_at||"1");
  try{const c=await caches.open(CACHE),hit=await c.match(key);if(hit)return use(await hit.json());
    const r=await fetch(await root.GolfLabMedia.url(FILE));if(!r.ok)return false;const body=await r.text();
    for(const k of await c.keys())await c.delete(k);await c.put(key,new Response(body,{headers:{"content-type":"application/json"}}));return use(JSON.parse(body))}
  catch{return false}
}
const say=t=>{text=t;const e=document.getElementById("map-log");if(e)e.textContent=t};
async function collect(){
  if(busy)return;busy=true;made=null;if(modal==="upload")render();
  try{
    const c=[],h=[],areas=[],got=new Set();let bad=0,noPic=0;
    for(const [i,b] of TILES.entries()){
      say("전국 지도를 모으는 중 · "+(i+1)+" / "+TILES.length+" · 홀 "+h.length+"개. 이 화면을 켜 두세요.");
      try{const els=await ask("[out:json][timeout:90][bbox:"+b.join()+"];nwr[leisure=golf_course];out tags bb center;way[golf=hole];out tags geom;");
        for(const e of els)(e.tags?.golf==="hole"?h:c).push(e)}
      catch{bad++}
      if(!h.length)continue;
      say("홀 그림에 쓸 그린과 벙커를 모으는 중 · "+(i+1)+" / "+TILES.length+". 이 화면을 켜 두세요.");
      try{const els=await ask("[out:json][timeout:90][bbox:"+b.join()+"];way[golf=hole]->.h;(way[golf~\"^(green|fairway|bunker|water_hazard|lateral_water_hazard)$\"];way[natural=water](around.h:45););out tags geom;");
        for(const e of els){const k=kind(e.tags);if(!k||got.has(e.id)||!Array.isArray(e.geometry)||e.geometry.length<4)continue;got.add(e.id);const g=e.geometry.filter(Boolean).map(p=>[p.lat,p.lon]);areas.push({k,g,la:g.reduce((s,p)=>s+p[0],0)/g.length,lo:g.reduce((s,p)=>s+p[1],0)/g.length})}}
      catch{noPic++}
      if(!root.GOLFLAB_FAST)await wait(1500);
    }
    if(!h.length)throw Error("지도 서버가 응답하지 않습니다. 잠시 뒤 다시 눌러 주세요.");
    made=build(c,h);const withHoles=Object.keys(made.holes).length;
    if(data&&made.n<data.n*.8)throw Error("전보다 적게 모여서 저장하지 않았습니다. 잠시 뒤 다시 눌러 주세요.");
    made.pics=[];
    const ids=Object.keys(made.holes);
    for(const [i,id] of ids.entries()){
      if(i%10===0){say("홀 그림을 그려 올리는 중 · "+(i+1)+" / "+ids.length);await wait(0)}
      const s=shapes(made.holes[id],areas);if(!s.some(Boolean))continue;
      try{await root.GolfLabMedia.put("shape-"+id.replace("/","-")+".json",new Blob([JSON.stringify(s)],{type:"application/json"}),"application/json");made.pics.push(id);pictures.delete(id)}catch(e){if(!made.pics.length&&i>5)throw e}
    }
    say("서버에 올리는 중입니다.");
    await root.GolfLabMedia.put(FILE,new Blob([JSON.stringify(made)],{type:"application/json"}),"application/json");
    use(made);say("끝났습니다. 골프장 "+made.courses.length+"곳 가운데 "+withHoles+"곳의 홀 "+made.n+"개를 모았고, "+made.pics.length+"곳은 홀 그림도 만들었습니다."+(bad||noPic?" 응답이 없던 지역이 "+Math.max(bad,noPic)+"곳 있으니 나중에 한 번 더 눌러 주세요.":""));
  }catch(e){say(/^(지도|전보다)/.test(e.message||"")?e.message:"서버에 올리지 못했습니다. 세 번째 글을 먼저 실행했는지 확인해 주세요.")}
  finally{busy=false;if(modal==="upload")render()}
}
function save(){const a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify(made||data)],{type:"application/json"}));a.href=u;a.download="골프랩_전국지도.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
const view=()=>'<div class="map-box"><h3>전국 골프장 지도</h3><p class="small">버튼을 누르면 전국 골프장의 홀 방향, 길이, 홀 그림을 모아 모든 회원에게 넣어 줍니다. 10분쯤 걸려요.</p>'+btn(busy?"모으는 중":data?"지도 새로 모으기":"전국 지도 모으기",busy?"":"GolfLabMap.collect()","full")+'<p class="body spaced" id="map-log" role="status">'+esc(text||(data?data.at+"에 모은 지도를 쓰고 있어요. 홀 "+data.n+"개, 그림 "+(data.pics?.length||0)+"곳":""))+"</p>"+((made||data)&&!busy?btn("지도 파일 내려받기","GolfLabMap.save()","full secondary"):"")+"</div>";
root.GolfLabMap={later,shapes,picture,load,elements,collect,save,view,build,ready:()=>!!data};
})(globalThis);
