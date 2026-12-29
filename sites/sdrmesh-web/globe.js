/* sdr-mesh.app: connect the 3D globe to the Website View. */
(function(){
"use strict";
const C=window.SdrCatalog,q=new URLSearchParams(location.search);
function isOn(l){
 try{
  if(l.type==="core")return !!(window.GsaMap&&window.GsaMap.isOn(l.key));
  if(l.type==="xl")return !!(window.GsaExtraLayers&&window.GsaExtraLayers.isOn(l.key));
  if(l.type==="cf")return !!(window.GsaCommunity&&window.GsaCommunity.isOn(l.key));
  if(l.type==="mqtt")return !!(window.GsaSdr&&window.GsaSdr.mqttState().on);
  if(l.key==="hfspots")return !!(window.GsaRfLayers&&window.GsaRfLayers.state.hf.on);
  if(l.key==="repeaters")return !!(window.GsaRfLayers&&window.GsaRfLayers.state.rep.on);
  if(l.key==="rfcov")return !!(window.GsaRfLayers&&window.GsaRfLayers.state.cov.on);
  return !!(window.GsaSdr&&window.GsaSdr.isOn(l.key));
 }catch(e){return false;}
}
function enable(l){
 if(isOn(l))return true;
 if(l.type==="core"){
   if(!window.GsaMap||!window.GsaMap.setLayer)return false;
   window.GsaMap.setLayer(l.key,true,{fly:false});
 }else if(l.type==="xl"){
   if(!window.GsaExtraLayers||!window.GsaExtraLayers.setActive)return false;
   window.GsaExtraLayers.setActive(l.key,true);
 }else if(l.type==="cf"){
   if(!window.GsaCommunity||!document.querySelector('[data-cf-toggle="'+l.key+'"]'))return false;
   window.GsaCommunity.setLayer(l.key,true);
 }else if(l.type==="mqtt"){
   if(!window.GsaSdr||!document.querySelector("#group-sdr [data-sdr-toggle]"))return false;
   window.GsaSdr.setMqttFeed(true);
 }else{
   if(l.key==="hfspots"||l.key==="repeaters"||l.key==="rfcov"){
     const rf=window.GsaRfLayers;if(!rf)return false;
     if(l.key==="hfspots")rf.setHfLayer(true);
     if(l.key==="repeaters")rf.setRepLayer(true);
     if(l.key==="rfcov")rf.setCovLayer(true);
   }else{
     const b=document.querySelector('[data-sdr-toggle="'+l.key+'"]');
     if(!b)return false;
     b.click();
   }
 }
 return isOn(l);
}
function addReturn(){
 const header=document.querySelector("header.hud-top");
 if(!header||document.getElementById("sm-website-view"))return;
 const a=document.createElement("a");
 a.id="sm-website-view";a.href="/app/";a.textContent="Website View";
 a.setAttribute("aria-label","Switch to Website View");
 const brand=header.querySelector(".brand");
 if(brand&&brand.nextSibling)header.insertBefore(a,brand.nextSibling);else header.appendChild(a);
 const update=()=>{
   const on=C.layers.filter(isOn).map(l=>l.id);
   a.href="/app/"+(on.length?"?layer="+encodeURIComponent(on.join(",")):"");
 };
 a.addEventListener("pointerdown",update);a.addEventListener("click",update);a.addEventListener("focus",update);
}
function green(){
 const selectors="[data-sdr-toggle],[data-cf-toggle],[data-rf-layer],[data-layer-toggle],[data-xl-toggle],[data-welcome-toggle],[data-welcome-sdr],[data-welcome-cf],[data-welcome-xl]";
 document.querySelectorAll(selectors).forEach(b=>{
   const on=b.getAttribute("aria-pressed")==="true";
   if(b.classList.contains("sm-active")!==on)b.classList.toggle("sm-active",on);
 });
}
function start(){
 addReturn();green();
 const pending=[];
 for(const token of ((q.get("layer")||"")+","+(q.get("layers")||"")).split(",")){
   const l=C.resolve(token.trim());if(l&&!pending.includes(l))pending.push(l);
 }
 let tool=q.get("tool"),tries=0;
 const timer=setInterval(()=>{
   tries++;
   for(let i=pending.length-1;i>=0;i--){
     try{if(enable(pending[i]))pending.splice(i,1);}catch(e){if(tries>60)console.warn("Layer could not be opened",pending[i].id);}
   }
   if(tool&&window.GsaSdr&&document.querySelector("#group-sdr [data-sdr-toggle]")){
     const t=C.tools.find(x=>x.id===tool);
     if(t){
       window.GsaSdr.openWorkbench(t.tab);
       if(t.id==="scanbank"&&window.GsaScanBank)window.GsaScanBank.open();
     }
     tool=null;
   }
   green();
   if(tries>=120)clearInterval(timer);
 },500);
 setInterval(green,1500);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
