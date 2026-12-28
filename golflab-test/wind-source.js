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

  async function openMeteo(c,date,end){
    const params=new URLSearchParams({latitude:c.lat,longitude:c.lon,hourly:'wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      wind_speed_unit:'ms',timezone:'Asia/Seoul',start_date:date,end_date:end});
    const {hourly,hourly_units:units,utc_offset_seconds:offset}=JSON.parse(await get('https://api.open-meteo.com/v1/forecast?'+params));
    if(offset!==32400||units?.wind_speed_10m!=='m/s'||units.wind_direction_10m!=='°'||units.wind_gusts_10m!=='m/s'||!Array.isArray(hourly?.time)||
      !hourly.time.some(t=>typeof t==='string'&&t.startsWith(date+'T'))||!Array.isArray(hourly.wind_speed_10m)||!hourly.wind_speed_10m.some(Number.isFinite))throw Error('FORMAT');
    return {hourly,credit:'Open-Meteo · 시간별 예보 보간 · CC BY 4.0',provider:'open-meteo'};
  }
  async function metNorway(c,date){
    const {properties:p}=JSON.parse(await get('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+c.lat.toFixed(4)+'&lon='+c.lon.toFixed(4)));
    if(p?.meta?.units?.wind_speed!=='m/s'||p.meta.units.wind_from_direction!=='degrees'||!Array.isArray(p.timeseries))throw Error('FORMAT');
    const hourly={time:[],wind_speed_10m:[],wind_direction_10m:[],wind_gusts_10m:[]};
    for(const {time,data} of p.timeseries){
      const d=data?.instant?.details;
      hourly.time.push(new Date(Date.parse(time)+32400000).toISOString().slice(0,16));
      hourly.wind_speed_10m.push(d?.wind_speed);hourly.wind_direction_10m.push(d?.wind_from_direction);
    }
    if(!hourly.time.some(t=>t.startsWith(date+'T')))throw Error('DATE');
    return {hourly,credit:'노르웨이 기상청(MET Norway) · 시간별 예보 보간 · CC BY 4.0',provider:'met-norway'};
  }
  // OSM golf=hole 선은 티에서 그린으로 그린다. 번호가 겹치면(27홀 이상 등) 어느 코스인지 알 수 없어 비워 둔다.
  function parseHoles(json){
    const found=new Map();
    for(const w of json?.elements||[]){
      const ref=Number(w.tags?.ref),g=w.geometry;
      if(!Number.isInteger(ref)||ref<1||ref>18||!Array.isArray(g)||g.length<2)continue;
      const r=Math.PI/180,a=g[0],b=g.at(-1),y=Math.sin((b.lon-a.lon)*r)*Math.cos(b.lat*r),
        x=Math.cos(a.lat*r)*Math.sin(b.lat*r)-Math.sin(a.lat*r)*Math.cos(b.lat*r)*Math.cos((b.lon-a.lon)*r);
      found.set(ref,found.has(ref)?null:(Math.atan2(y,x)/r+360)%360);
    }
    return Array.from({length:18},(_,i)=>found.get(i+1)??null);
  }
  async function bearingsFor(c){
    if(!c.id||c.type==='node')return Array(18).fill(null);
    const key='holes'+c.type+c.id;
    if(!cache.has(key))cache.set(key,parseHoles(JSON.parse(await get(OVERPASS+encodeURIComponent('[out:json][timeout:12];'+(c.type==='relation'?'rel':'way')+'('+c.id+');map_to_area->.a;way[golf=hole](area.a);out tags geom;'),12000))));
    return cache.get(key);
  }
  async function forecast({course,date,time,duration}){
    let c=find(course);
    if(!c){
      let failed=false;
      try{await ready()}catch{failed=true}
      c=find(course);
      if(!c){try{await lookup(course);c=find(course)}catch{if(failed)throw Error('LIST')}}
    }
    if(!c)throw Error('LOCATION');
    const [h,m]=time.split(':').map(Number);
    // 마지막 홀 보간에 다음 날 00시 값만 필요한 경우도 포함한다.
    const endHour=Math.ceil((60*h+m+duration*17.5/18)/60);
    const end=new Date(Date.parse(date+'T00:00:00Z')+endHour*3600000).toISOString().slice(0,10);
    const key=[c.lat,c.lon,date,end].join(),known=cache.get(key);
    if(known&&known.expiry>Date.now())return known.data;
    const holes=bearingsFor(c).catch(()=>Array(18).fill(null));
    let base;
    try{base=await openMeteo(c,date,end)}
    catch(first){try{base=await metNorway(c,date)}catch(second){throw first?.message==='DATE'||second?.message==='DATE'?Error('DATE'):first}}
    const bearings=await holes;
    const data={...base,bearings,hourlyMax:true};
    if(bearings.some(Number.isFinite))data.credit+=' · 홀 방향 © OpenStreetMap';
    cache.set(key,{expiry:Date.now()+600000,data});
    return data;
  }
  root.GolfLabWindSource={forecast,supports,ready,search,lookup,find,parseCourses,parseHoles};
})(globalThis);
