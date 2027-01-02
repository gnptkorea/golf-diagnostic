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
function use(d){if(d?.v!==1||!Array.isArray(d.courses))return false;data=d;root.GolfLabWindSource.useMap(d.courses.filter(c=>c.name).map(c=>{const [type,id]=c.id.split("/");return {type,id,name:c.name,lat:c.lat,lon:c.lon}}));return true}
// 바람·파 화면이 쓰는 형식으로 돌려준다
function elements(c){
  const list=data?.holes[c?.type+"/"+c?.id];
  return list?{elements:list.map(([tags,g],i)=>({type:"way",id:i,tags,geometry:Array.from({length:g.length/2},(_,k)=>({lat:g[2*k],lon:g[2*k+1]}))}))}:null;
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
    const c=[],h=[];let bad=0;
    for(const [i,b] of TILES.entries()){
      say("전국 지도를 모으는 중 · "+(i+1)+" / "+TILES.length+" · 홀 "+h.length+"개. 이 화면을 켜 두세요.");
      try{const els=await ask("[out:json][timeout:90][bbox:"+b.join()+"];nwr[leisure=golf_course];out tags bb center;way[golf=hole];out tags geom;");
        for(const e of els)(e.tags?.golf==="hole"?h:c).push(e)}
      catch{bad++}
      if(!root.GOLFLAB_FAST)await wait(1500);
    }
    if(!h.length)throw Error("지도 서버가 응답하지 않습니다. 잠시 뒤 다시 눌러 주세요.");
    made=build(c,h);const withHoles=Object.keys(made.holes).length;
    if(data&&made.n<data.n*.8)throw Error("전보다 적게 모여서 저장하지 않았습니다. 잠시 뒤 다시 눌러 주세요.");
    say("서버에 올리는 중입니다.");
    await root.GolfLabMedia.put(FILE,new Blob([JSON.stringify(made)],{type:"application/json"}),"application/json");
    use(made);say("끝났습니다. 골프장 "+made.courses.length+"곳 가운데 "+withHoles+"곳의 홀 "+made.n+"개를 모았습니다."+(bad?" 응답이 없던 지역이 "+bad+"곳 있으니 나중에 한 번 더 눌러 주세요.":""));
  }catch(e){say(/^(지도|전보다)/.test(e.message||"")?e.message:"서버에 올리지 못했습니다. 세 번째 글을 먼저 실행했는지 확인해 주세요.")}
  finally{busy=false;if(modal==="upload")render()}
}
function save(){const a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify(made||data)],{type:"application/json"}));a.href=u;a.download="골프랩_전국지도.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
const view=()=>'<div class="map-box"><h3>전국 골프장 지도</h3><p class="small">버튼을 누르면 전국 골프장의 홀 방향과 길이를 모아 모든 회원에게 넣어 줍니다. 5분쯤 걸려요.</p>'+btn(busy?"모으는 중":data?"지도 새로 모으기":"전국 지도 모으기",busy?"":"GolfLabMap.collect()","full")+'<p class="body spaced" id="map-log" role="status">'+esc(text||(data?data.at+"에 모은 지도를 쓰고 있어요. 홀 "+data.n+"개":""))+"</p>"+((made||data)&&!busy?btn("지도 파일 내려받기","GolfLabMap.save()","full secondary"):"")+"</div>";
root.GolfLabMap={load,elements,collect,save,view,build,ready:()=>!!data};
})(globalThis);
