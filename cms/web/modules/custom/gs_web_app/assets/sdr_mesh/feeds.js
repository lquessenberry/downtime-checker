/* sdr-mesh.app: independent radio and mesh feeds for both the 2D and 3D views. */
(function(){
"use strict";
if(window.__smFeedFallback||!window.fetch)return;
window.__smFeedFallback=true;
const original=window.fetch.bind(window);
const endpoint="/sdrmesh-live-386.php";
const cache=new Map();

function jsonResponse(data,status){
 return new Response(JSON.stringify(data),{status:status||200,headers:{"Content-Type":"application/json"}});
}
function withQuery(u,kind){
 const q=new URLSearchParams(u.search);
 q.set("sm",kind);
 return endpoint+"?"+q.toString();
}
const terrainTiles=new Map();
function terrainTile(z,x,y){
 const key=z+"/"+x+"/"+y;
 if(!terrainTiles.has(key)){
  const p=(async()=>{
   const r=await original("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/"+key+".png",{credentials:"omit"});
   if(!r.ok)throw new Error("Terrain tile unavailable");
   const blob=await r.blob();
   const bmp=await createImageBitmap(blob,{colorSpaceConversion:"none",premultiplyAlpha:"none"});
   let canvas;
   if(typeof OffscreenCanvas!=="undefined")canvas=new OffscreenCanvas(bmp.width,bmp.height);
   else{canvas=document.createElement("canvas");canvas.width=bmp.width;canvas.height=bmp.height;}
   const ctx=canvas.getContext("2d",{willReadFrequently:true});
   ctx.drawImage(bmp,0,0);
   const pixels=ctx.getImageData(0,0,bmp.width,bmp.height).data;
   const w=bmp.width,h=bmp.height;
   bmp.close();
   return {pixels:pixels,w:w,h:h};
  })();
  terrainTiles.set(key,p);
  p.catch(()=>terrainTiles.delete(key));
  if(terrainTiles.size>80)terrainTiles.delete(terrainTiles.keys().next().value);
 }
 return terrainTiles.get(key);
}
async function terrainData(urls,signal){
 const parsed=urls.map(function(url){
  const q=new URL(url).searchParams;
  return {url:url,lats:q.get("latitude").split(",").map(Number),lons:q.get("longitude").split(",").map(Number)};
 });
 const lats=parsed.flatMap(p=>p.lats);
 const span=Math.max(...lats)-Math.min(...lats);
 const z=span>1.5?7:span>0.7?8:span>0.25?9:10;
 const n=Math.pow(2,z);
 return Promise.all(parsed.map(async function(p){
  const elevation=await Promise.all(p.lats.map(async function(lat,i){
   if(signal&&signal.aborted)throw new DOMException("Aborted","AbortError");
   const lon=((p.lons[i]+180)%360+360)%360-180;
   const s=Math.sin(Math.max(-85.0511,Math.min(85.0511,lat))*Math.PI/180);
   const fx=(lon+180)/360*n;
   const fy=(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n;
   const x=Math.min(n-1,Math.max(0,Math.floor(fx)));
   const y=Math.min(n-1,Math.max(0,Math.floor(fy)));
   const t=await terrainTile(z,x,y);
   const px=Math.min(t.w-1,Math.max(0,Math.floor((fx-x)*t.w)));
   const py=Math.min(t.h-1,Math.max(0,Math.floor((fy-y)*t.h)));
   const o=(py*t.w+px)*4;
   return Math.round((t.pixels[o]*256+t.pixels[o+1]+t.pixels[o+2]/256-32768)*10)/10;
  }));
  return {url:p.url,body:JSON.stringify({elevation:elevation})};
 }));
}

async function browserData(urls,signal){
 if(urls.length&&urls.every(u=>u.startsWith("https://api.open-meteo.com/v1/elevation?"))){
  try{return await terrainData(urls,signal);}
  catch(e){if(e&&e.name==="AbortError")throw e;}
 }
 return Promise.all(urls.map(async function(url){
  try{
   const r=await original(url,{credentials:"omit",signal:signal});
   if(!r.ok)return {url:url,body:""};
   return {url:url,body:await r.text()};
  }catch(e){
   if(e&&e.name==="AbortError")throw e;
   return {url:url,body:""};
  }
 }));
}
async function rf(target,init,rfOriginal){
 const signal=init&&init.signal;
 const hit=cache.get(target);
 if(hit&&hit.until>Date.now())return jsonResponse(hit.data);
 let response=await fetchLive(target,null,Object.assign({},init||{},{cache:"no-store"}));
 if(!usableJson(response))response=await original(rfOriginal,Object.assign({},init||{},{cache:"no-store"}));
 let d;
 try{d=await response.clone().json();}catch(e){return response;}
 if(d&&Array.isArray(d.smNeedBrowser)){
  const fallback=d.smFallback;
  const data=await browserData(d.smNeedBrowser,signal);
  d=fallback;
  if(data.some(function(x){return x.body;})){
   try{
    const r=await original(target,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:data}),credentials:"omit",signal:signal});
    if(r.ok){
     const computed=await r.json();
     if(computed&&computed.ok)d=computed;
    }
   }catch(e){
    if(e&&e.name==="AbortError")throw e;
   }
  }
 }
 if(d&&d.ok){
  cache.set(target,{until:Date.now()+60000,data:d});
  if(cache.size>30)cache.delete(cache.keys().next().value);
 }
 return jsonResponse(d,response.status);
}

// The dev front door does not serve /sdrmesh-live-386.php (root .php files are
// not passed on to the live app), so a rewritten request can come back 404 or
// as the login page. Detect that and use the original /api/ request instead,
// which dev serves. Where the live endpoint answers with JSON, nothing changes.
function usableJson(r){
 if(!r||!r.ok)return false;
 if(r.redirected&&/\/user\/login/.test(r.url||""))return false;
 const ct=(r.headers&&r.headers.get("content-type"))||"";
 return /json/i.test(ct);
}
async function fetchLive(target,input,init){
 try{
  if(input instanceof Request)return await original(new Request(new URL(target,location.href),input),init);
  return await original(target,init);
 }catch(e){
  if(e&&e.name==="AbortError")throw e;
  return null;
 }
}

let meshCache=null;
function meshKeys(id){
 const s=String(id==null?"":id).toLowerCase();
 const keys=[s];
 let m=/^!?([0-9a-f]{8})$/.exec(s);
 if(m){keys.push("!"+m[1],String(parseInt(m[1],16)));}
 else if(/^[0-9]+$/.test(s)){keys.push("!"+Number(s).toString(16).padStart(8,"0"));}
 return keys;
}
async function meshData(init){
 if(!meshCache||meshCache.until<Date.now()){
  const fallbackEl=document.getElementById("sm-feed-fallback");
  const version=fallbackEl&&fallbackEl.src?new URL(fallbackEl.src).search:"";
  const p=(async()=>{
   const [r,c]=await Promise.all([
    original("/sdrmesh-web/fallback/mesh.json"+version),
    fetchLive(endpoint+"?sm=community-feed&k=mesh",null,{credentials:"omit",cache:"no-store"}).then(r=>usableJson(r)?r:original("/api/community/feed?k=mesh",{cache:"no-store"})).then(r=>r.ok?r.json():null).catch(()=>null)
   ]);
   if(!r.ok)throw new Error("Mesh data unavailable");
   const d=await r.json();
   const points=Array.isArray(d.points)?d.points:[];
   const have=new Set();
   for(const p of points)for(const k of meshKeys(p.id))have.add(k);
   let added=0;
   for(const c0 of (c&&Array.isArray(c.points)?c.points:[])){
    if(meshKeys(c0.id).some(k=>have.has(k)))continue;
    points.push({id:c0.id,name:c0.name||c0.id,short:c0.short||"",hw:c0.proto||"",role:"",lat:c0.lat,lon:c0.lon,community:true,source:"contributor",k:"mesh",ageSec:c0.ageSec,reports:c0.reports,rx:c0.rx==null?null:c0.rx});
    added++;
   }
   d.points=points;d.count=points.length;d.community=added;
   return JSON.stringify(d);
  })();
  meshCache={until:Date.now()+30000,p:p};
  p.catch(()=>{meshCache=null;});
 }
 const body=await meshCache.p;
 if(init&&init.signal&&init.signal.aborted)throw new DOMException("Aborted","AbortError");
 return new Response(body,{status:200,headers:{"Content-Type":"application/json"}});
}

window.fetch=async function(input,init){
 let u=null;
 try{
  const raw=typeof input==="string"?input:input instanceof URL?input.href:input instanceof Request?input.url:null;
  if(raw)u=new URL(raw,location.href);
 }catch(e){}
 if(!u||u.origin!==location.origin)return original(input,init);
 const method=String((init&&init.method)||(input instanceof Request?input.method:"GET")).toUpperCase();
 let target=null;
 const p=u.pathname;
 if(method==="GET"&&p==="/api/mesh")target=withQuery(u,"mesh");
 else if(method==="GET"&&(p==="/api/mesh-mqtt.php"||p==="/api/mesh-mqtt"))target=withQuery(u,"mqtt");
 else if(method==="GET"&&(p==="/api/rf-feeds.php"||p==="/api/rf-feeds"))target=withQuery(u,"rf");
 else if(method==="GET"&&p==="/api/community/feed")target=withQuery(u,"community-feed");
 else if(method==="POST"&&p==="/api/community/ingest")target=withQuery(u,"community-ingest");
 else if(p==="/mesh/relay.php")target="/mesh/sdrmesh-relay-386.php"+u.search;
 if(!target)return original(input,init);
 if(p==="/api/mesh")return meshData(input instanceof Request?{signal:input.signal}:init);
 if(p==="/api/rf-feeds.php"||p==="/api/rf-feeds"){
  return rf(target,input instanceof Request?{signal:input.signal}:init,u.pathname+u.search);
 }
 const live=await fetchLive(target,input,init);
 if(usableJson(live))return live;
 return original(input,init);
};
})();
