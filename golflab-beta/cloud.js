/* 로그인과 서버 저장. 기기에 먼저 저장하고, 연결되면 서버와 맞춥니다. */
(function(root){
"use strict";
const M=root.GolfLabMerge,TABLE="golflab_records",LAST="golflab-last-user";
const sb=root.supabase.createClient(root.GOLFLAB_SERVER.url,root.GOLFLAB_SERVER.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const $=s=>document.querySelector(s),esc=v=>String(v??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let user=null,app=null,timer=0,running=null,again=false,state="idle",seen=null,savedAt=null,ended=false;
const key=()=>"golflab-real-"+user.id,metaKey=()=>"golflab-sync-"+user.id;
const meta=()=>get(metaKey())||{rev:0,base:undefined,mind:false};
const view=(d,mind)=>mind?M.copy(d):M.strip(d);
const local=()=>app?.current()??get(key());
const dirty=()=>{const m=meta(),d=local();return !!d&&!M.same(view(d,m.mind),m.base===undefined?undefined:view(m.base,m.mind))};
function setState(s){state=s;const a=$("#cloud-notice"),b=$("#cloud-status");if(a)a.innerHTML=notice();if(b)b.textContent=status()}
function status(){
  if(ended)return "로그인이 끝났습니다. 다시 로그인하면 기록이 서버에 올라갑니다.";
  if(state==="saving")return "서버에 저장하는 중입니다.";
  if(state==="offline")return "인터넷이 연결되면 서버에 저장합니다. 기록은 이 기기에 있습니다.";
  if(state==="error")return "서버에 저장하지 못했습니다. 기록은 이 기기에 있고, 잠시 뒤 다시 시도합니다.";
  return savedAt?"서버에 저장됨 · "+savedAt.toLocaleTimeString("ko-KR",{hour:"numeric",minute:"2-digit"}):"서버와 맞추는 중입니다.";
}
function notice(){
  if(ended)return '<p class="cloud-line" role="status">'+status()+' <button class="btn smallbtn" onclick="GolfLabCloud.relogin()">다시 로그인</button></p>';
  return state==="offline"||state==="error"?'<p class="cloud-line" role="status">'+status()+"</p>":"";
}
// 입력 중에 기록이 바뀌었을 수 있어, 저장 직전의 기록과 다시 합친 뒤 화면에 넘긴다.
function accept(from,to){
  const now=local(),next=now?M.merge(from,now,to):M.copy(to);
  if(now&&M.same(now,next))return;
  const clean=app?app.normalize(next):next;
  put(key(),clean);seen=M.copy(clean);app?.accept(clean);
}
async function once(){
  const m=meta();
  const {data:rows,error}=await sb.from(TABLE).select("data,rev,mind_consent_at").eq("user_id",user.id);
  if(error)throw error;
  const remote=rows[0],mind=!!remote?.mind_consent_at,full=local();
  if(!full){ // 이 기기에서 처음
    if(remote){put(key(),remote.data);seen=M.copy(remote.data)}
    put(metaKey(),{rev:remote?.rev||0,base:remote?.data,mind});return true;
  }
  if(app?.blocked())throw Error("blocked");
  const mine=view(full,mind);
  if(!remote){
    const r=await sb.from(TABLE).insert({data:mine}).select("data,rev");
    if(r.error){if(r.error.code==="23505")return false;throw r.error}
    put(metaKey(),{rev:r.data[0].rev,base:r.data[0].data,mind:false});return true;
  }
  const theirs=view(remote.data,mind);let next=M.merge(view(m.base,mind),mine,theirs),rev=remote.rev,base=remote.data;
  if(app)try{app.normalize(next)}catch{next=mine} // 합친 결과가 잘못되면 이 기기 기록을 지킨다. 서버 것은 지난 기록에 남는다.
  if(!M.same(next,remote.data)){
    const r=await sb.from(TABLE).update({data:next}).eq("user_id",user.id).eq("rev",remote.rev).select("data,rev");
    if(r.error)throw r.error;
    if(!r.data.length)return false; // 그사이 다른 기기가 저장함
    rev=r.data[0].rev;base=r.data[0].data;
  }
  accept(mine,next);put(metaKey(),{rev,base,mind});return true;
}
function sync(){
  clearTimeout(timer);
  if(!user||ended)return Promise.resolve(false);
  if(running){again=true;return running}
  running=(async()=>{
    setState("saving");
    try{
      let ok=false;
      for(let i=0;i<5&&!ok;i++)ok=await once();
      if(!ok)throw Error("busy");
      savedAt=new Date();setState("saved");return true;
    }catch(e){
      if(e?.status===401||e?.code==="PGRST301"||e?.code==="PGRST303"||e?.code==="42501")await check();
      setState(navigator.onLine&&!/fetch/i.test(e?.message||"")?"error":"offline");timer=setTimeout(sync,30000);return false;
    }finally{running=null;if(again){again=false;timer=setTimeout(sync,300)}}
  })();
  return running;
}
async function check(){const {data,error}=await sb.auth.getSession();if(!data.session&&!/retry/i.test(error?.name||""))ended=true}
function changed(){seen=M.copy(app?.current()??get(key()));clearTimeout(timer);timer=setTimeout(sync,1500)}

const failText=e=>/invalid login/i.test(e.message)?"이메일이나 비밀번호가 맞지 않습니다.":/not confirmed/i.test(e.message)?"아직 사용 준비가 끝나지 않은 계정입니다. 담당자에게 알려 주세요.":e.status===429?"잠시 뒤 다시 시도해 주세요.":/fetch|network/i.test(e.message)?"인터넷 연결을 확인해 주세요.":"로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
function loginView(message=""){
  document.documentElement.dataset.theme=get("golflab-prefs")?.theme==="light"?"light":"dark";
  $("#app").innerHTML='<main class="login"><h1>골프랩</h1><p>기록을 이어 보려면 로그인하세요.</p><form id="login"><label>이메일<input name="email" type="email" autocomplete="username" required></label><label>비밀번호<input name="password" type="password" autocomplete="current-password" required></label><p class="login-error" role="alert">'+esc(message)+'</p><button class="btn full">로그인</button></form><div class="spaced"><button class="btn full secondary" id="to-join">처음이에요, 가입하기</button></div><p class="small spaced">비밀번호를 잊었으면 담당자에게 말씀해 주세요.</p></main>';
  $("#to-join").onclick=()=>joinView();
  $("#login").onsubmit=async ev=>{
    ev.preventDefault();const f=ev.target,b=f.querySelector("button"),err=$(".login-error");
    b.disabled=true;b.textContent="로그인하는 중";err.textContent="";
    const {data,error}=await sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.password.value}).catch(error=>({error}));
    if(error){err.textContent=failText(error);b.disabled=false;b.textContent="로그인";return}
    await open(data.session.user);
  };
}
const PRIVACY='<details><summary>개인정보 수집·이용 안내 보기</summary><div class="small"><p><b>받는 곳</b> GNPT Korea</p><p><b>쓰는 목적</b> 로그인, 라운드와 훈련 기록 보관, 기록 분석과 연습 추천, 이름을 뺀 통계로 골퍼 경기력 연구와 앱 개선, 베타 시험 문의 답변</p><p><b>받는 항목</b> 이메일, 비밀번호(알아볼 수 없게 바꿔 보관), 만 14세 미만 여부, 앱에 적은 라운드·훈련·클럽·바람 기록</p><p><b>보관 기간</b> 탈퇴를 요청하거나 베타 시험이 끝날 때까지. 그 뒤 지웁니다.</p><p><b>보관을 맡긴 곳</b> Supabase (서울에 있는 서버)</p><p>동의하지 않아도 되지만, 그러면 가입할 수 없습니다. 마음 기록은 가입한 뒤 따로 선택합니다.</p></div></details>';
// account가 있으면 이미 로그인한 사람이라 참가 확인만 받는다
function joinView(account){
  $("#app").innerHTML='<main class="login"><h1>'+(account?"참가 확인":"가입하기")+'</h1><p>'+(account?esc(account.email)+" 계정에 참가 코드를 한 번만 적어 주세요.":"받으신 참가 코드로 가입할 수 있습니다.")+'</p><form id="join">'
  +(account?"":'<label>이메일<input name="email" type="email" autocomplete="username" required></label><label>비밀번호 (8자 이상)<input name="password" type="password" autocomplete="new-password" minlength="8" required></label><label>비밀번호 한 번 더<input name="again" type="password" autocomplete="new-password" minlength="8" required></label>')
  +'<fieldset class="ages"><legend>나이</legend><label><input type="radio" name="age" value="14" required><span>만 14세 이상</span></label><label><input type="radio" name="age" value="13"><span>만 14세 미만</span></label></fieldset><p class="small" id="minor" hidden>보호자 동의서를 먼저 내 주세요. 확인되면 받으시는 <b>보호자 확인 코드</b>를 아래에 적으시면 됩니다.</p>'
  +'<label>참가 코드<input name="code" autocomplete="off" autocapitalize="characters" maxlength="12" required></label><label class="cloud-check"><input type="checkbox" name="privacy" required><span>개인정보 수집·이용에 동의합니다 (필수)</span></label>'+PRIVACY
  +'<p class="login-error" role="alert"></p><button class="btn full">'+(account?"시작하기":"가입하기")+'</button></form><div class="spaced"><button class="btn full secondary" id="to-login">'+(account?"다른 계정으로 로그인":"로그인으로 돌아가기")+"</button></div></main>";
  const f=$("#join"),err=$(".login-error"),b=f.querySelector("button.btn");
  f.onchange=()=>{$("#minor").hidden=f.age.value!=="13"};
  $("#to-login").onclick=async()=>{if(account)await sb.auth.signOut({scope:"local"}).catch(()=>{});loginView()};
  f.onsubmit=async ev=>{
    ev.preventDefault();err.textContent="";
    if(!account&&f.password.value!==f.again.value){err.textContent="비밀번호 두 개가 서로 다릅니다.";return}
    const args={code:f.code.value.trim(),is_under14:f.age.value==="13"},text=b.textContent;b.disabled=true;b.textContent="확인하는 중";
    const stop=m=>{err.textContent=m;b.disabled=false;b.textContent=text};
    const ok=await sb.rpc("golflab_check_code",args);
    if(ok.error)return stop("확인하지 못했습니다. 연결을 확인하고 다시 눌러 주세요.");
    if(!ok.data)return stop(args.is_under14?"보호자 확인 코드가 맞지 않습니다. 담당자에게 확인해 주세요.":"참가 코드가 맞지 않습니다. 다시 확인해 주세요.");
    let u=account;
    if(!u){
      const {data,error}=await sb.auth.signUp({email:f.email.value.trim(),password:f.password.value}).catch(error=>({error}));
      if(error)return stop(/already/i.test(error.code+error.message)?"이미 가입한 이메일입니다. 로그인해 주세요.":error.code==="signup_disabled"?"지금은 가입을 받지 않고 있습니다. 담당자에게 알려 주세요.":/weak|password/i.test(error.code||"")?"비밀번호를 더 어렵게 만들어 주세요.":error.status===429?"잠시 뒤 다시 시도해 주세요.":/fetch|network/i.test(error.message)?"인터넷 연결을 확인해 주세요.":"가입하지 못했습니다. 이메일을 확인하고 다시 시도해 주세요.");
      if(!data.session)return stop("이미 가입했거나 이메일 확인이 필요한 계정입니다. 로그인해 보시고, 안 되면 담당자에게 알려 주세요.");
      u=data.session.user;
    }
    const joined=await sb.rpc("golflab_join",{...args,privacy:true});
    if(joined.error||!joined.data){joinView(u);$(".login-error").textContent="계정은 만들었지만 참가 확인을 마치지 못했습니다. 한 번 더 눌러 주세요.";return}
    await open(u);
  };
}
async function open(u){
  user={id:u.id,email:u.email};put(LAST,user);ended=false;
  const had=!!get(key());
  if(!had){
    const {data,error}=await sb.from("golflab_members").select("user_id").eq("user_id",u.id);
    if(error){user=null;loginView("서버에 연결하지 못했습니다. 잠시 뒤 다시 로그인해 주세요.");return}
    if(!data.length){user=null;localStorage.removeItem(LAST);joinView(u);return}
  }
  if(had)await Promise.race([sync(),new Promise(r=>setTimeout(r,4000))]);
  else if(!await sync()){ // 처음 쓰는 기기에서는 서버 기록을 확인하기 전에 빈 기록으로 시작하지 않는다
    user=null;loginView("서버에서 기록을 가져오지 못했습니다. 연결을 확인하고 다시 로그인해 주세요.");return;
  }
  const s=document.createElement("script");s.src="app.js?v=01021540";document.body.appendChild(s);
}
async function start(){
  const last=get(LAST);
  const {data,error}=await sb.auth.getSession().catch(error=>({data:{},error}));
  if(data.session)return open(data.session.user);
  if(last&&localStorage.getItem("golflab-real-"+last.id)&&(error||!navigator.onLine))return open(last); // 골프장에서 연결이 끊겨도 기록할 수 있게
  loginView();
}
function panel(){
  const m=meta();
  return '<div class="card spaced"><h3>내 계정</h3><p>'+esc(user.email)+'</p><p class="small" id="cloud-status" role="status">'+status()+'</p><button class="btn full secondary" onclick="GolfLabCloud.sync()">지금 저장</button>'
  +'<label class="cloud-check"><input type="checkbox" '+(m.mind?"checked":"")+' onchange="GolfLabCloud.consent(this)"><span><strong>마음 기록도 서버에 보관 (선택)</strong><br><span class="small">긍정 회상 카드, 입스 점검, 라운드의 집중·긴장·자신감 점수입니다. 켜지 않으면 이 기기에만 남습니다. 끄면 서버에서 지웁니다.</span></span></label>'
  +(root.GolfLabMedia.isAdmin()?'<div class="spaced"><button class="btn full secondary" onclick="openModal(\'upload\')">관리자 · 지도, 영상, 음성</button></div>':'')
  +'<details class="spaced"><summary>비밀번호 바꾸기</summary><div class="cloud-form"><input id="new-password" type="password" autocomplete="new-password" minlength="8" aria-label="새 비밀번호" placeholder="새 비밀번호 8자 이상"><button class="btn full secondary" onclick="GolfLabCloud.password()">바꾸기</button></div></details>'
  +'<div class="spaced" id="logout"><button class="btn full secondary" onclick="GolfLabCloud.logout()">로그아웃</button></div></div>';
}
async function consent(box){
  const on=box.checked;box.disabled=true;
  let done=false;
  for(let i=0;i<4&&!done;i++){
    if(!await sync())break;
    const m=meta(),change=on?{mind_consent_at:new Date().toISOString()}:{mind_consent_at:null,data:M.strip(m.base)}; // 끌 때는 서버 기록에서 한 번에 지운다
    const r=await sb.from(TABLE).update(change).eq("user_id",user.id).eq("rev",m.rev).select("data,rev");
    if(r.error)break;
    if(r.data.length){done=true;put(metaKey(),{rev:r.data[0].rev,base:r.data[0].data,mind:on})}
  }
  if(done)await sync();
  box.disabled=false;box.checked=done?on:!on;
  app.toast(done?(on?"마음 기록도 서버에 보관합니다.":"서버의 마음 기록을 지웠습니다."):"바꾸지 못했습니다. 연결을 확인해 주세요.");
}
async function password(){
  const el=$("#new-password");if(el.value.length<8)return app.toast("8자 이상으로 적어 주세요.");
  const {error}=await sb.auth.updateUser({password:el.value});
  if(error)return app.toast(error.code==="same_password"?"지금 비밀번호와 다르게 적어 주세요.":"바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
  el.value="";app.toast("비밀번호를 바꿨습니다.");
}
async function logout(force){
  if(!force&&(!await sync()||dirty())){
    $("#logout").innerHTML='<p>아직 서버에 올라가지 않은 기록이 있습니다. 로그아웃해도 이 기기에는 남고, 다시 로그인하면 올라갑니다.</p><button class="btn full secondary" onclick="GolfLabCloud.logout(true)">그래도 로그아웃</button>';return;
  }
  clearTimeout(timer);await sb.auth.signOut({scope:"local"}).catch(()=>{});localStorage.removeItem(LAST);location.reload();
}
function attach(a){
  app=a;seen=M.copy(a.current());
  sync();
  root.GolfLabMedia.load(sb).then(ok=>{if(ok&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||""))a.rerender()}).catch(()=>{});
  addEventListener("online",sync);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"||dirty())sync()});
  setInterval(()=>{if(document.visibilityState==="visible")sync()},120000);
  // 같은 기기에서 창을 두 개 열었을 때 서로 덮어쓰지 않게 한다
  addEventListener("storage",e=>{
    if(e.key!==key()||!e.newValue)return;
    const now=a.current();if(!now)return;
    try{const other=JSON.parse(e.newValue),next=a.normalize(M.merge(seen,now,other));seen=M.copy(next);if(!M.same(next,other))put(key(),next);if(!M.same(next,now))a.accept(next)}catch{}
  });
  sb.auth.onAuthStateChange(ev=>{if(ev==="SIGNED_OUT"&&user){ended=true;setState("error")}});
}
// 골프장 홀별 파 함께 쓰기. 서버에 아직 없으면 조용히 넘어간다.
const coursePars=async course=>{const {data,error}=await sb.rpc("golflab_course_pars",{p_course:course});return error?[]:data};
const sharePar=(course,nine,par)=>{sb.rpc("golflab_share_par",{p_course:course,p_nine:nine,p_par:par}).then(()=>{},()=>{})};
root.GolfLabCloud={coursePars,sharePar,key,changed,panel,notice,attach,sync,consent,password,logout,relogin:()=>{localStorage.removeItem(LAST);location.reload()}};
start();
})(globalThis);
