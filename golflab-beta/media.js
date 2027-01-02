/* 회원 전용 영상·명상 음성. 로그인한 회원에게만 잠깐 쓸 수 있는 주소를 받아 재생합니다. */
(function(root){
"use strict";
const BUCKET="lessons",LIST="golflab-media",OK=/^(?:(?:deep|base)-\d-\d\.mp4|med-\d\d\.mp3)$/;
let sb=null,names=new Set(),admin=false,urls=new Map(),jobs=[],busy=false;
try{names=new Set((JSON.parse(localStorage.getItem(LIST))||[]).filter(x=>OK.test(x)))}catch{}
function apply(){
  const out={};
  for(const n of names){const m=/^(deep|base)-(\d-\d)\.mp4$/.exec(n);if(m)out[(m[1]==="deep"?"심화 ":"")+m[2]]=n}
  root.GOLFLAB_LESSONS=out;
}
apply();
async function load(client){
  sb=client;
  const [list,who]=await Promise.all([sb.storage.from(BUCKET).list("",{limit:1000}).catch(error=>({error})),sb.rpc("golflab_is_admin")]);
  admin=who.data===true;
  if(list.error)return false;
  const map=list.data.find(x=>x.name==="map.json");if(map)root.GolfLabMap.load(map).then(ok=>{if(ok)findPars10()});
  const before=[...names].sort().join();names=new Set(list.data.map(x=>x.name).filter(x=>OK.test(x)));apply();
  try{localStorage.setItem(LIST,JSON.stringify([...names]))}catch{}
  return [...names].sort().join()!==before||admin;
}
async function url(name){
  const old=urls.get(name);if(old&&old.until>Date.now())return old.url;
  const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(name,7200);
  if(error)throw error;
  urls.set(name,{url:data.signedUrl,until:Date.now()+6000000});return data.signedUrl;
}
const has=n=>names.has(n);
async function put(name,body,type){urls.delete(name);const {error}=await sb.storage.from(BUCKET).upload(name,body,{contentType:type,upsert:true,cacheControl:"60"});if(error)throw error}

/* 명상 */
let audio=null,now="";
const clock=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
const groups=()=>(root.GOLFLAB_MEDITATION||[]).map(g=>({...g,items:g.items.filter(x=>has(x.id+".mp3"))})).filter(g=>g.items.length);
function stop(){if(audio){audio.pause();audio=null}now=""}
function view(){
  const g=groups();
  if(!g.length)return card('<h2>명상</h2><p class="body spaced">명상 음성을 준비하고 있어요.</p>');
  return card('<h2>유충경 프로의 명상</h2><p class="body spaced">조용한 곳에서 이어폰을 끼고 들어 보세요. 운전 중에는 듣지 마세요.</p>')+g.map(x=>section(esc(x.group),card(x.items.map(i=>'<div class="med-row"><button type="button" class="med-play" data-med="'+i.id+'" aria-pressed="'+(now===i.id)+'" onclick="GolfLabMedia.play(\''+i.id+'\')"><span class="med-icon" aria-hidden="true">'+(now===i.id?"❚❚":"▶")+'</span><span>'+esc(i.title)+'<small>'+Math.max(1,Math.round(i.sec/60))+'분</small></span></button><div class="med-stage" id="stage-'+i.id+'"></div></div>').join("")))).join("");
}
function paint(){document.querySelectorAll(".med-play").forEach(b=>{const on=b.dataset.med===now;b.setAttribute("aria-pressed",on);b.firstElementChild.textContent=on&&audio&&!audio.paused?"❚❚":"▶";if(!on)document.getElementById("stage-"+b.dataset.med)?.replaceChildren()})}
async function play(id){
  if(now===id&&audio){if(audio.paused)audio.play().catch(()=>{});else audio.pause();return}
  stop();now=id;paint();
  const a=document.createElement("audio");a.controls=true;a.preload="metadata";a.setAttribute("controlsList","nodownload noplaybackrate");audio=a;
  a.onplay=a.onpause=paint;a.onended=()=>{stop();paint()};a.onerror=()=>{if(audio===a){stop();paint();toast("재생할 수 없어요. 연결을 확인해 주세요.")}};
  document.getElementById("stage-"+id)?.replaceChildren(a);
  try{const src=await url(id+".mp3");if(audio!==a)return;a.src=src;await a.play()}catch(e){if(audio===a&&e?.name!=="NotAllowedError"){stop();paint();toast("재생할 수 없어요. 연결을 확인해 주세요.")}}
}
// 화면을 다시 그려도 듣던 소리가 끊기지 않게 재생기를 새 자리로 옮긴다
function afterRender(){if(!audio)return;const s=document.getElementById("stage-"+now);if(s&&!s.contains(audio)){const on=!audio.paused;s.replaceChildren(audio);if(on)audio.play().catch(()=>{})}else if(!s&&!(page==="training"&&trainingTab==="명상"))stop()}

/* 관리자 올리기: ZIP을 그대로 고르면 안의 파일을 하나씩 올린다 */
async function unzip(file){
  const tail=new DataView(await file.slice(Math.max(0,file.size-66000)).arrayBuffer());let p=tail.byteLength-22;
  while(p>=0&&tail.getUint32(p,true)!==0x06054b50)p--;
  if(p<0)throw Error("ZIP 파일을 읽지 못했습니다.");
  const count=tail.getUint16(p+10,true),size=tail.getUint32(p+12,true),at=tail.getUint32(p+16,true),dir=new DataView(await file.slice(at,at+size).arrayBuffer()),out=[];
  for(let i=0,o=0;i<count;i++){
    const method=dir.getUint16(o+10,true),packed=dir.getUint32(o+20,true),n=dir.getUint16(o+28,true),x=dir.getUint16(o+30,true),c=dir.getUint16(o+32,true),head=dir.getUint32(o+42,true);
    const name=new TextDecoder().decode(new Uint8Array(dir.buffer,dir.byteOffset+o+46,n)).split("/").pop();o+=46+n+x+c;
    if(!name||name.startsWith("."))continue;
    out.push({name,open:async()=>{const h=new DataView(await file.slice(head,head+30).arrayBuffer()),s=head+30+h.getUint16(26,true)+h.getUint16(28,true),b=file.slice(s,s+packed);return method===0?b:new Response(b.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob()}});
  }
  return out;
}
function uploadView(){
  const n=k=>[...names].filter(x=>x.startsWith(k)).length;
  return root.GolfLabMap.view()+'<h3 class="spaced">영상과 명상 음성</h3><p class="body">채팅에서 받은 압축 파일을 그대로 고르세요. 압축은 풀지 않아도 됩니다.</p><p class="small spaced">지금 들어 있는 것: 심화편 영상 '+n("deep")+'편, 기본편 영상 '+n("base")+'편, 명상 '+n("med")+'편</p><div class="field"><label for="media-file">파일 고르기 (여러 개 가능)</label><input id="media-file" type="file" multiple accept=".zip,.mp4,.mp3" '+(busy?"disabled":"")+' onchange="GolfLabMedia.upload(this.files)"></div><div id="media-log" role="status">'+log()+'</div>'+btn("닫기","closeModal()","full secondary");
}
const log=()=>{if(!jobs.length)return"";const done=jobs.filter(j=>j.s==="ok").length,bad=jobs.filter(j=>j.s==="bad");return '<p class="body"><strong>'+(busy?"올리는 중 · 화면을 닫지 마세요 ":"올리기 끝 ")+done+" / "+jobs.length+"</strong></p>"+bad.map(j=>'<p class="small">'+esc(j.name)+": "+esc(j.why)+"</p>").join("")};
const show=()=>{const e=document.getElementById("media-log");if(e)e.innerHTML=log()};
async function upload(files){
  if(busy||!files.length)return;busy=true;jobs=[];
  try{
    for(const f of files){
      if(/\.zip$/i.test(f.name)){try{for(const x of await unzip(f))jobs.push({...x,s:"wait"})}catch(e){jobs.push({name:f.name,s:"bad",why:e.message||"ZIP 파일을 읽지 못했습니다."})}}
      else jobs.push({name:f.name,open:async()=>f,s:"wait"});
    }
    for(const j of jobs){
      if(j.s==="bad")continue;
      if(!OK.test(j.name)){j.s="bad";j.why="이 앱에서 쓰는 파일 이름이 아닙니다.";show();continue}
      for(let t=0;t<3&&j.s!=="ok";t++){
        try{const type=j.name.endsWith(".mp4")?"video/mp4":"audio/mpeg",body=new Blob([await j.open()],{type});
          const {error}=await sb.storage.from(BUCKET).upload(j.name,body,{contentType:type,upsert:true,cacheControl:"31536000"});
          if(error)throw error;j.s="ok";names.add(j.name)}
        catch(e){j.why=/row-level|unauthor|403/i.test((e.message||"")+e.statusCode)?"올릴 권한이 없습니다.":/not found/i.test(e.message||"")?"보관함이 아직 없습니다. 세 번째 글을 먼저 실행해 주세요.":"올리지 못했습니다. 연결을 확인하고 다시 골라 주세요.";if(t===2||/권한|보관함/.test(j.why)){j.s="bad";break}await new Promise(r=>setTimeout(r,1500))}
      }
      show();
    }
  }finally{busy=false;await load(sb).catch(()=>{});if(modal==="upload")render()}
}
root.GolfLabMedia={put,load,url,has,view,play,afterRender,uploadView,upload,isAdmin:()=>admin,hasMeditation:()=>groups().length>0};
})(globalThis);
