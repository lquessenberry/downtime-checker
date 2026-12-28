/* sdr-mesh.app: retrieve live public RF data in the browser if the local server only has saved data. */
(function(){
"use strict";
if(window.__smFeedFallback||!window.fetch)return;
window.__smFeedFallback=true;
const original=window.fetch.bind(window);
window.fetch=async function(input,init){
 let u=null;
 try{
   const raw=typeof input==="string"?input:input instanceof URL?input.href:null;
   if(raw)u=new URL(raw,location.href);
 }catch(e){}
 const method=(init&&init.method)||"GET";
 if(!u||u.origin!==location.origin||method.toUpperCase()!=="GET"||
    !(u.pathname==="/api/rf-feeds.php"||u.pathname==="/api/rf-feeds")){
   return original(input,init);
 }
 const response=await original(input,init);
 try{
   const d=await response.clone().json();
   if(d&&d.browserFallback){
     const live=await original("https://globalstatus.app/api/rf-feeds.php"+u.search,{credentials:"omit",signal:init&&init.signal});
     if(live.ok){
       const body=await live.json();
       if(body&&body.ok)return new Response(JSON.stringify(body),{status:200,headers:{"Content-Type":"application/json"}});
     }
   }
 }catch(e){
   if(e&&e.name==="AbortError")throw e;
 }
 return response;
};
})();
