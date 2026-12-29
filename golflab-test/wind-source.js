// 골프장 이름 → 좌표 → 시간별 예보. 점검용이며, 유료 배포 전 예보 공급자 계약을 확인하세요.
// 골프장 목록과 홀 방향: © OpenStreetMap contributors (ODbL)
// 예보: Open-Meteo(무료 API는 비상업용), 실패하면 MET Norway. 둘 다 CC BY 4.0
(function(root){
  'use strict';
  if(root.GolfLabWindSource)return;
  const OVERPASS='https://overpass-api.de/api/interpreter?data=',NOMINATIM='https://nominatim.openstreetmap.org/search?',KEY='golflab-courses',FOUND='golflab-found',MONTH=30*86400000;
  // 군산CC 체육시설 등록 좌표. 목록을 받지 못해도 쓸 수 있게 둔다. https://www.kkgin.com/find/gym/군산CC_85711619cf/
  const builtin=[{name:'군산CC',lat:35.8973,lon:126.6608}];
  const plain=v=>String(v).toLowerCase().replace(/[\s.·&()\-]/g,'');
  const short=v=>plain(v).replace(/(컨트리클럽|골프클럽|골프앤리조트|골프리조트|골프장|리조트|골프|클럽|countryclub|golfclub|golfresort|cc|gc)/g,'');
  const inKorea=c=>c.lat>32&&c.lat<39.5&&c.lon>124&&c.lon<132;
  let courses=null,loading=null,extra=[],lastLookup=0;
  try{
    const saved=JSON.parse(localStorage.getItem(FOUND));
    if(Array.isArray(saved))extra=saved.filter(c=>typeof c?.name==='string'&&inKorea(c)).slice(-50);
  }catch{}
  // 전국 목록을 우선하고, 이름으로 찾은 곳은 목록에 없을 때만 더한다.
  const all=()=>{const base=courses||builtin;return [...base,...extra.filter(e=>!base.some(c=>c.name===e.name))]};
  const cache=new Map();

  async function get(url,ms=15000){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
    try{
      const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});
      if(!response.ok)throw Error(response.status===429?'LIMIT':response.status===400?'DATE':'HTTP');
      return await response.text();
    }finally{clearTimeout(timer)}
  }
  function parseCourses(text){
    const seen=new Map(),out=[];
    for(const row of text.split('\n')){
      const [type,id,name,lat,lon]=row.split('|').map(x=>x?.trim());
      if(!name||!/^(node|way|relation)$/.test(type)||!/^\d+$/.test(id)||/파크\s*골프|스크린|연습장|미니/.test(name))continue;
      const c={type,id:Number(id),name,lat:Number(lat),lon:Number(lon)};
      if(!inKorea(c))continue;
      const same=seen.get(plain(name))||[];
      if(same.some(x=>Math.hypot(x.lat-c.lat,x.lon-c.lon)<.04))continue;
      if(same.length)c.name=name+' ('+(same.length+1)+')';
      seen.set(plain(name),[...same,c]);out.push(c);
    }
    return out;
  }
  function useList(list){
    courses=[...list,...builtin.filter(b=>!list.some(c=>short(c.name)===short(b.name)))].sort((a,b)=>a.name.localeCompare(b.name,'ko'));
    return courses;
  }
  function ready(){
    if(courses)return Promise.resolve(courses);
    try{
      const saved=JSON.parse(localStorage.getItem(KEY));
      if(saved?.at>Date.now()-MONTH&&Array.isArray(saved.list)&&saved.list.length>100&&saved.list.every(c=>typeof c.name==='string'&&Number.isFinite(c.lat)&&Number.isFinite(c.lon)))return Promise.resolve(useList(saved.list));
    }catch{}
    const query='[out:csv(::type,::id,name,::lat,::lon;false;"|")][timeout:60];area["ISO3166-1"="KR"][admin_level=2]->.a;nwr[leisure=golf_course][name](area.a);out center;';
    return loading??=get(OVERPASS+encodeURIComponent(query),60000).then(text=>{
      const list=parseCourses(text);
      if(list.length<100)throw Error('LIST');
      try{localStorage.setItem(KEY,JSON.stringify({at:Date.now(),list}))}catch{}
      return useList(list);
    }).finally(()=>{loading=null});
  }
  function search(q,limit=8){
    const key=short(q)||plain(q);
    if(!key)return [];
    return all().filter(c=>short(c.name).includes(key)||plain(c.name).includes(plain(q))).sort((a,b)=>short(a.name).indexOf(key)-short(b.name).indexOf(key)||a.name.length-b.name.length).slice(0,limit).map(c=>c.name);
  }
  // 이름이 정확히 같거나 'CC·컨트리클럽'만 다른 곳이 하나일 때만 고른다. 비슷한 다른 골프장을 쓰지 않는다.
  function find(name){
    const list=all(),exact=list.filter(c=>plain(c.name)===plain(name));
    if(exact.length===1)return exact[0];
    const near=short(name)?list.filter(c=>short(c.name)===short(name)):[];
    return near.length===1?near[0]:null;
  }
  // 전국 목록에 없거나 목록을 받지 못했을 때 이름 하나만 지도에서 찾는다.
  // Nominatim 이용 정책: 입력 중 자동 검색 금지, 초당 1회 이하. 사용자가 누를 때만 부른다.
  async function lookup(q){
    q=String(q).trim();
    if(short(q).length<2)return [];
    const bare=short(q)===plain(q),tries=bare?[q+'CC',q+'컨트리클럽',q+'골프클럽',q]:[q,...(/cc$/i.test(plain(q))?[short(q)+'컨트리클럽']:/컨트리클럽$/.test(plain(q))?[short(q)+'CC']:[])];
    for(const name of tries){
      const wait=lastLookup+1100-Date.now();
      if(wait>0)await new Promise(done=>setTimeout(done,wait));
      lastLookup=Date.now();
      const rows=JSON.parse(await get(NOMINATIM+new URLSearchParams({q:name,countrycodes:'kr',format:'jsonv2',limit:'20','accept-language':'ko'})));
      if(!Array.isArray(rows))throw Error('FORMAT');
      const list=parseCourses(rows.filter(x=>x.type==='golf_course').map(x=>[x.osm_type,x.osm_id,String(x.name||'').replace(/\|/g,' '),x.lat,x.lon].join('|')).join('\n'));
      if(list.length){
        extra=[...extra.filter(e=>!list.some(c=>c.name===e.name)),...list].slice(-50);
        try{localStorage.setItem(FOUND,JSON.stringify(extra))}catch{}
        return list.map(c=>c.name);
      }
    }
    return [];
  }
  const supports=course=>!courses||!!find(course);

  async function openMeteo(c,date,end,model="forecast",models){
    const params=new URLSearchParams({latitude:c.lat,longitude:c.lon,hourly:'wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      wind_speed_unit:'ms',timezone:'Asia/Seoul',start_date:date,end_date:end,...(models?{models}:{})});
    const {hourly,hourly_units:units,utc_offset_seconds:offset}=JSON.parse(await get('https://api.open-meteo.com/v1/'+model+'?'+params));
    if(offset!==32400||units?.wind_speed_10m!=='m/s'||units.wind_direction_10m!=='°'||!Array.isArray(hourly?.time)||
      !hourly.time.some(t=>typeof t==='string'&&t.startsWith(date+'T'))||!Array.isArray(hourly.wind_speed_10m)||!hourly.wind_speed_10m.some(Number.isFinite))throw Error('FORMAT');
    if(units.wind_gusts_10m!=='m/s')hourly.wind_gusts_10m=[];
    return {hourly,credit:'Open-Meteo'+(model==='gfs'?' GFS':'')+' · 시간별 예보 보간 · CC BY 4.0',provider:'open-meteo'};
  }
  async function metNorway(c,date){
    const {properties:p}=JSON.parse(await get('https://api.met.no/weatherapi/locationforecast/2.0/complete?lat='+c.lat.toFixed(4)+'&lon='+c.lon.toFixed(4)));
    if(p?.meta?.units?.wind_speed!=='m/s'||p.meta.units.wind_from_direction!=='degrees'||!Array.isArray(p.timeseries))throw Error('FORMAT');
    const hourly={time:[],wind_speed_10m:[],wind_direction_10m:[],wind_gusts_10m:[]};
    for(const {time,data} of p.timeseries){
      const d=data?.instant?.details;
      hourly.time.push(new Date(Date.parse(time)+32400000).toISOString().slice(0,16));
      // MET next_1_hours is indexed by interval start. Store it at interval end.
      const gust=data?.next_1_hours?.details?.wind_speed_of_gust;
      if(p.meta.units.wind_speed_of_gust==='m/s'&&Number.isFinite(gust)&&gust>=0){
        const key=new Date(Date.parse(time)+36000000).toISOString().slice(0,16);
        (hourly.gustByEnd??={})[key]=gust;
      }
      hourly.wind_speed_10m.push(d?.wind_speed);hourly.wind_direction_10m.push(d?.wind_from_direction);
    }
    if(!hourly.time.some(t=>t.startsWith(date+'T')))throw Error('DATE');
    return {hourly,credit:'노르웨이 기상청(MET Norway) · 시간별 예보 보간 · CC BY 4.0',provider:'met-norway'};
  }
  // 각 코스의 티→그린 방향을 계산한다. 9홀 번호가 겹치면 코스 이름까지 일치해야 한다.
  const courseKey=v=>plain(v??'').replace(/(?:코스|course)$/,'').replace(/^(전주|jeonju)$/,'전주').replace(/^(익산|iksan)$/,'익산');
  function holeData(w){
    const t=w?.tags,g=w?.geometry;
    const parts=String(t?.ref??'').trim().match(/^(.*?)(\d{1,2})(?:번|홀|H)?$/i);
    if(!parts||!Array.isArray(g)||g.length<2)return null;
    const ref=Number(parts[2]),a=g[0],b=g.at(-1),r=Math.PI/180;
    if(ref<1||ref>18||!g.every(p=>Number.isFinite(p?.lat)&&Number.isFinite(p?.lon)))return null;
    const y=Math.sin((b.lon-a.lon)*r)*Math.cos(b.lat*r),
      x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lon-a.lon)*r);
    if(Math.hypot(x,y)<1e-7)return null;
    const keys=[t['golf:course'],t.course,t['course:name'],t['name:ko'],t.name,t['name:en'],parts[1]]
      .filter(Boolean).map(n=>courseKey(String(n).replace(/\s*(?:제|홀)?\s*#?\d+\s*(번|홀|hole|h)?\s*(홀)?$/i,''))).filter(Boolean);
    return {ref,angle:(Math.atan2(y,x)/r+360)%360,keys};
  }
  // 군산CC 전주·익산: OpenStreetMap에 코스명이 없어 홀 번호를 직접 대조한 추정 방위각. © OpenStreetMap contributors, ODbL.
  // 티→그린 양 끝점 기준이며 근거와 대조표는 docs/gunsan-directions.md 에 있습니다. 두 코스가 재설계되면 다시 확인해야 합니다.
  const gunsanMap=new Map([
    ['전주',{1:145.3,2:178.8,3:9.3,4:292,5:191.7,6:16.4,7:213.1,8:43.4,9:357.5}],
    ['익산',{1:180.6,2:219.9,3:28.4,4:344.3,5:213,6:29.8,7:55.8,8:178,9:6.4}]]);
  function parseHoles(json,plan={}){
    const holes=(json?.elements||[]).map(holeData).filter(Boolean);
    const duplicate=holes.some((h,i)=>holes.findIndex(q=>q.ref===h.ref)!==i);
    const frontFirst=(plan.startHole||1)<=9;
    const names=[plan.front,plan.back].map(n=>/^(1~9|10~18)홀$/.test(n)?'':courseKey(n));
    if(!frontFirst)names.reverse();
    const named=names.some(n=>n&&holes.some(h=>h.keys.includes(n)));
    const angles=Array.from({length:18},(_,i)=>{
      const key=names[Math.floor(i/9)],matches=holes.filter(h=>h.ref===i+1);
      if(key&&named){
        const byName=holes.filter(h=>h.keys.includes(key)&&(h.ref-1)%9===i%9);
        if(byName.length)return byName.length===1?byName[0].angle:null;
        if(short(plan.course)!=="군산")return null;
      }
      if(short(plan.course)==='군산')return gunsanMap.get(key)?.[i%9+1]??null;
      if(key&&(duplicate||holes.some(h=>h.keys.length)))return null;
      if(duplicate&&holes.length>18)return null;
      return matches.length===1?matches[0].angle:null;
    });
    return angles;
  }
  async function bearingsFor(c,plan){
    const key=['holes',c.type,c.id,c.lat,c.lon].join('/');
    let raw=cache.get(key);
    if(!raw){
      const region=(!c.id||c.type==='node')
        ?'way[golf=hole](around:3000,'+c.lat+','+c.lon+');'
        :(c.type==='relation'?'rel':'way')+'('+c.id+');map_to_area->.a;way[golf=hole](area.a);';
      raw=JSON.parse(await get(OVERPASS+encodeURIComponent('[out:json][timeout:12];'+region+'out tags geom;'),13000));
      if(raw?.elements?.length)cache.set(key,raw);
    }
    return parseHoles(raw,plan);
  }
  // A gust belongs to the interval ending at the reported hour, not an interpolated instant.
  function peak(hourly,key){
    const v=hourly.gustByEnd?.[key]??hourly.wind_gusts_10m?.[hourly.time.indexOf(key)];
    return Number.isFinite(v)&&v>=0?v:null;
  }
  async function completeGusts(base,c,date,end,first,last){
    const hourly=base.hourly,missing=[];
    for(let n=first;n<=last;n++){
      const key=new Date(Date.parse(date+'T00:00:00Z')+n*3600000).toISOString().slice(0,16);
      if(peak(hourly,key)===null)missing.push(key);
    }
    if(!missing.length)return;
    try{
      const alt=await openMeteo(c,date,end,'gfs');
      for(const k of missing){
        const gust=peak(alt.hourly,k);
        if(gust!==null)(hourly.gustByEnd??={})[k]=gust;
      }
      if(missing.some(k=>peak(hourly,k)!==null)){
        base.credit+=' · 돌풍 보완 Open-Meteo GFS';base.gfs=true;
      }
    }catch{} // Keep usable speeds, never invent a maximum.
  }
  async function forecast(plan){
    const {course,date,time,duration}=plan;
    let c=find(course);
    if(!c){
      let failed=false;
      try{await ready()}catch{failed=true}
      c=find(course);
      if(!c&&failed){try{await lookup(course)}catch{throw Error('LIST')}c=find(course)}
    }
    if(!c)throw Error('LOCATION');
    const [h,m]=time.split(':').map(Number);
    // 마지막 홀 보간에 다음 날 00시 값만 필요한 경우도 포함한다.
    const endHour=Math.floor((60*h+m+duration*17/18)/60)+1;
    const end=new Date(Date.parse(date+'T00:00:00Z')+endHour*3600000).toISOString().slice(0,10);
    const key=[c.lat,c.lon,date,end,h,endHour].join(),known=cache.get(key);
    const holes=bearingsFor(c,plan).catch(()=>parseHoles(null,plan));
    let base=known?.expiry>Date.now()?known.data:null;
    if(!base){
      try{base=await openMeteo(c,date,end)}
      catch(first){try{base=await metNorway(c,date)}catch(second){throw first?.message==='DATE'||second?.message==='DATE'?Error('DATE'):first}}
      await completeGusts(base,c,date,end,h+1,endHour);
      cache.set(key,{expiry:Date.now()+600000,data:base});
    }
    const bearings=await holes;
    const data={...base,bearings,hourlyMax:true};
    if(bearings.some(Number.isFinite))data.credit+=' · 홀 방향 추정 © OpenStreetMap';
    return data;
  }
  // 풍향 중복 점검: 앱이 쓴 예보와 다른 예보를 같은 시각에 받는다. 값을 섞거나 앱 예보를 바꾸지 않는다.
  // 유럽 예보(ECMWF)는 윈디가 기본으로 보여 주는 모델과 같은 기관의 예보다. 해상도가 달라 값은 다를 수 있다.
  async function compare(plan,used){
    const c=find(plan.course);
    if(!c)throw Error('LOCATION');
    const [h,m]=plan.time.split(':').map(Number),endHour=Math.floor((60*h+m+plan.duration*17/18)/60)+1;
    const at=n=>new Date(Date.parse(plan.date+'T00:00:00Z')+n*3600000).toISOString().slice(0,16);
    const end=at(endHour).slice(0,10),key=['check',c.lat,c.lon,plan.date,end].join();
    let list=cache.get(key);
    if(!list){
      const jobs=[['ecmwf','유럽',openMeteo(c,plan.date,end,'forecast','ecmwf_ifs025')],['met-norway','노르웨이',metNorway(c,plan.date)]];
      const got=await Promise.allSettled(jobs.map(x=>x[2]));
      list=jobs.flatMap(([id,name],i)=>got[i].status==='fulfilled'?[{id,name,hourly:got[i].value.hourly}]:[]);
      if(list.length===jobs.length)cache.set(key,list);
    }
    return {times:Array.from({length:endHour-h+1},(_,i)=>at(h+i)),sources:list.filter(x=>x.id!==used)};
  }
  const place=course=>{const c=find(course);return c?{lat:c.lat,lon:c.lon}:null};
  root.GolfLabWindSource={forecast,compare,place,supports,ready,search,lookup,find,parseCourses,parseHoles};
})(globalThis);
