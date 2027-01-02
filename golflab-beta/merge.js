/* 두 기기에서 따로 고친 기록을 합칩니다. base=마지막으로 맞춘 기록 */
(function(root){
"use strict";
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const copy=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
const stable=x=>Array.isArray(x)?"["+x.map(stable).join()+"]":obj(x)?"{"+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+stable(x[k])).join()+"}":JSON.stringify(x)??"u";
const same=(a,b)=>stable(a)===stable(b);
const pick=(b,l,r)=>same(l,b)?r:l; // 내가 안 고쳤으면 서버 것, 고쳤으면 내 것
function fields(b,l,r,f){
  const o={};
  for(const k of new Set([...Object.keys(r??{}),...Object.keys(l??{})])){const v=f(k,b?.[k],l?.[k],r?.[k]);if(v!==undefined)o[k]=v}
  return o;
}
function round(b,l,r){
  if(same(l,b))return r;if(same(r,b)||same(l,r))return l;
  const id=x=>x?.date+"|"+x?.course;
  if(!b||id(l)!==id(r))return l;
  const mind=same([l.mental,l.reviewed],[b.mental,b.reviewed])?r:l;
  return fields(b,l,r,(k,x,y,z)=>k==="mental"||k==="reviewed"?mind[k]:k==="holes"?y.map((h,i)=>pick(x[i],h,z[i])):pick(x,y,z));
}
// plain: 지웠는지 볼 때 이 기기에만 있는 마음 점수는 빼고 비교한다
const plain=x=>x?.mental?{...x,mental:0,reviewed:0}:x;
function list(b,l,r,key,mergeOne,view=x=>x){
  const index=a=>{const n={},m=new Map();for(const x of a??[]){const k=key(x);n[k]=(n[k]||0)+1;m.set(k+"#"+n[k],x)}return m};
  const B=index(b),L=index(l),R=index(r),out=[];
  for(const [k,z] of R){
    const x=B.get(k),y=L.get(k);
    if(y===undefined){if(x===undefined||!same(x,z))out.push(z);continue} // 내가 지움
    if(x===undefined){out.push(z);if(!same(y,z))out.push(y);continue}   // 양쪽에서 새로 넣음
    out.push(mergeOne(x,y,z));
  }
  for(const [k,y] of L)if(!R.has(k)&&(!B.has(k)||!same(view(B.get(k)),view(y))))out.push(y);
  return out;
}
function merge(b,l,r){
  if(same(l,b))return copy(r);if(same(r,b)||same(l,r))return copy(l);
  const any=(k,x,y,z)=>{
    if(k==="rounds"){const a=list(x,y,z,q=>q.date+"|"+(q.time||"")+"|"+q.course,round,plain);return a.map((q,i)=>[q,i]).sort((p,q)=>p[0].date<q[0].date?-1:p[0].date>q[0].date?1:p[1]-q[1]).map(q=>q[0])}
    if(k==="draft")return round(x,y,z);
    if(k==="recall"){const a=list(x,y,z,q=>q.id,pick),seen=new Set();return a.reverse().filter(c=>!seen.has(c.id)&&seen.add(c.id)).reverse()}
    if(k==="clubs")return list(x,y,z,q=>q.club,pick).filter((c,i,a)=>a.findLastIndex(d=>d.club===c.club)===i);
    if(k==="windSheets")return list(x,y,z,stable,pick);
    if(k==="notes"||k==="tests")return fields(x,y,z,(_,p,q,s)=>pick(p,q,s));
    if(k==="training"&&obj(y)&&obj(z))return fields(x,y,z,(n,p,q,s)=>n==="history"?list(p,q,s,stable,pick):pick(p,q,s));
    return pick(x,y,z);
  };
  return copy(fields(b,l,r,any));
}
// 마음 기록: 회상 카드, 입스 점검, 집중·긴장·자신감 점수
function strip(d){
  if(!d)return d;const c=copy(d);delete c.recall;delete c.yips;delete c.yips12;
  for(const r of [...(c.rounds??[]),c.draft])if(r?.mental){r.mental={focus:null,tension:null,confidence:null};r.reviewed=false}
  return c;
}
root.GolfLabMerge={merge,strip,same,copy};
})(globalThis);
