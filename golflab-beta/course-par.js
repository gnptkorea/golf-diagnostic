/* 골프장 홀별 파. 내가 적은 것 → 코스 자료 → 다른 회원이 적은 것 → 지도에서 추정한 것 순서로 씁니다. */
(function(root){
"use strict";
const KEY="golflab-pars",BASE=["443544354","434543454"];
let store={};try{store=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(Object.fromEntries(Object.entries(store).slice(-120))))}catch{}};
const course=n=>root.GolfLabCourses.key(n||"");
const nineKey=(d,half)=>{const first=(d.startHole||1)<=9,name=(half===0)===first?d.front:d.back;return String(name||"").replace(/\s/g,"").toLowerCase()||["1~9홀","10~18홀"][half]};
const id=(d,half)=>course(d.course)+"|"+nineKey(d,half);
const valid=p=>/^[345]{9}$/.test(p||"");
// 지도에 파가 없으면 홀 길이로 추정한다. 9홀 합이 36이 되도록 긴 홀부터 파5로 본다.
function estimate(list){
  const par=list.map(h=>h?[3,4,5].includes(h.tag)?h.tag:h.length<=235?3:h.length>=460?5:4:null);
  if(list.every(Boolean)&&list.every(h=>!h.tag)){
    const near=list.map((h,i)=>({i,l:h.length})).filter(x=>x.l>=410&&par[x.i]===4).sort((a,b)=>b.l-a.l);
    while(near.length&&par.reduce((a,b)=>a+b)<36)par[near.shift().i]=5;
  }
  return par;
}
function mine(d,half,rounds){
  const want=id(d,half);
  for(let i=rounds.length-1;i>=0;i--){
    const r=rounds[i];if(r===d||!r.course)continue;
    for(const h of [0,1])if(id(r,h)===want){const p=r.holes.slice(h*9,h*9+9).map(x=>x?.par||0).join("");if(valid(p)&&p!==BASE[h])return p}
  }
  return "";
}
// 한 홀의 파와 출처
function at(d,i,rounds,known){
  if(!d.course)return null;
  const half=i<9?0:1,own=mine(d,half,rounds);
  if(own)return {par:+own[i%9],from:"mine"};
  if(known)return {par:known,from:"data"};
  const s=store[id(d,half)];
  if(valid(s?.shared))return {par:+s.shared[i%9],from:"shared"};
  const m=+(s?.map||"")[i%9];
  return [3,4,5].includes(m)?{par:m,from:s.tagged?"data":"map"}:null;
}
const tried=new Map();
// 골프장을 고르면 한 번만 찾아본다. 새로 알아낸 것이 있으면 true
async function load(d){
  if(!d.course||course(d.course).length<2)return false;
  const sign=[id(d,0),id(d,1)].join("/");
  const fresh=root.GolfLabMap?.ready()?'m':'';if(Date.now()-(tried.get(sign+fresh)||0)<60000)return false;
  tried.set(sign+fresh,Date.now());
  const before=JSON.stringify([store[id(d,0)],store[id(d,1)]]),plan={course:d.course,front:d.front||"1~9홀",back:d.back||"10~18홀",startHole:d.startHole||1};
  await Promise.allSettled([
    root.GolfLabCloud?.coursePars?.(course(d.course)).then(rows=>{for(const r of rows||[])if(valid(r.par)){const k=course(d.course)+"|"+r.nine;store[k]={...store[k],shared:r.par}}}),
    root.GolfLabWindSource.holeInfo(plan).then(list=>{for(const half of [0,1]){const part=list.slice(half*9,half*9+9);if(!part.some(Boolean))continue;const k=id(d,half);store[k]={...store[k],map:estimate(part).map(p=>p||0).join(""),tagged:part.every(h=>h?.tag)}}})
  ]);
  keep();return JSON.stringify([store[id(d,0)],store[id(d,1)]])!==before;
}
function share(r){
  if(!r.course)return;
  for(const half of [0,1]){const p=r.holes.slice(half*9,half*9+9).map(x=>x?.par||0).join("");if(valid(p)&&p!==BASE[half])root.GolfLabCloud?.sharePar?.(course(r.course),nineKey(r,half),p)}
}
root.GolfLabPar={at,load,share,estimate};
})(globalThis);
