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
async function browserData(urls,signal){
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
async function rf(target,init){
 const signal=init&&init.signal;
 const hit=cache.get(target);
 if(hit&&hit.until>Date.now())return jsonResponse(hit.data);
 const response=await original(target,Object.assign({},init||{},{cache:"no-store"}));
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
 if(p==="/api/rf-feeds.php"||p==="/api/rf-feeds"){
  return rf(target,input instanceof Request?{signal:input.signal}:init);
 }
 if(input instanceof Request)return original(new Request(new URL(target,location.href),input),init);
 return original(target,init);
};
})();
