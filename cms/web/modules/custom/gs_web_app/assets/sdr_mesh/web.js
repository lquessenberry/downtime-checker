/* sdr-mesh.app Website View. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const M=window.SdrMap2D,map=M.map,C=window.SdrCatalog;
const version=document.body.dataset.version;
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const valid=(lat,lon)=>lat!==null&&lon!==null&&lat!==""&&lon!==""&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lon))&&Math.abs(Number(lat))<=90&&Math.abs(Number(lon))<=180;
const imgBase=(()=>{const el=document.querySelector("[data-gs-image-base]");const b=(el&&el.getAttribute("data-gs-image-base"))||"";return b?b.replace(/\/?$/,"/"):"/sdrmesh-web/img/";})();
const img=n=>{const u=imgBase+n+".webp?v="+encodeURIComponent(version);return typeof window.GS_REWRITE_ASSET_URL==="function"?window.GS_REWRITE_ASSET_URL(u):u;};
const icon='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 12v9M8.5 21h7M8.8 8.8a4.5 4.5 0 0 0 0 6.4M15.2 8.8a4.5 4.5 0 0 1 0 6.4M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/><circle cx="12" cy="12" r="1"/></svg>';
let toastTimer=0;
function toast(t){const e=$("toast");e.textContent=t;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,3500);}
function host(){return document.fullscreenElement||document.body;}

/* ---------- Base maps ---------- */
const esri=n=>"https://server.arcgisonline.com/ArcGIS/rest/services/"+n+"/MapServer/tile/{z}/{y}/{x}";
const BASES={
 satellite:{url:esri("World_Imagery"),max:19,attr:"Esri, Maxar, Earthstar Geographics"},
 street:{url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",max:19,attr:"© OpenStreetMap contributors"},
 topo:{url:esri("World_Topo_Map"),max:19,attr:"Esri, USGS, NOAA"},
 dark:{url:esri("Canvas/World_Dark_Gray_Base"),max:16,attr:"Esri, HERE, Garmin",labels:esri("Canvas/World_Dark_Gray_Reference")}
};
let baseLayers=[],baseName="satellite";
function setBase(name){
 if(!BASES[name])name="satellite";
 baseLayers.forEach(l=>map.removeLayer(l));baseLayers=[];baseName=name;
 const b=BASES[name];
 const main=L.tileLayer(b.url,{maxZoom:19,maxNativeZoom:b.max,keepBuffer:2});
 main.addTo(map);baseLayers.push(main);
 if(b.labels){const lab=L.tileLayer(b.labels,{maxZoom:19,maxNativeZoom:b.max,opacity:.9});lab.addTo(map);baseLayers.push(lab);}
 $("base-map").value=name;$("full-base-map").value=name;$("base-attribution").textContent=b.attr;
}
setBase("satellite");
$("base-map").addEventListener("change",e=>setBase(e.target.value));
$("full-base-map").addEventListener("change",e=>setBase(e.target.value));

function worldView(){
 const w=$("leaflet-map").clientWidth||800;
 const z=Math.max(0,Math.min(2.5,Math.ceil(Math.log2(w/256)*2)/2));
 map.setView([22,-25],z,{animate:false});
}
worldView();
const regions={na:[37,-100,3],us:[39,-98,4],sa:[-17,-60,3],eu:[51,12,4],af:[3,20,3],as:[35,95,3],oc:[-25,135,3.5]};
$("region").addEventListener("change",e=>{
 const r=regions[e.target.value];
 if(!r)worldView();else map.setView([r[0],r[1]],innerWidth<700?Math.max(1,r[2]-1):r[2]);
});
function setGrid(on){
 M.setGrid(on);
 for(const id of ["grid-toggle","full-grid-toggle"])$(id).setAttribute("aria-pressed",String(!!on));
}
$("grid-toggle").onclick=()=>setGrid(!M.isGrid());
$("full-grid-toggle").onclick=()=>setGrid(!M.isGrid());
$("zoom-in").onclick=()=>map.zoomIn();
$("zoom-out").onclick=()=>map.zoomOut();
$("zoom-reset").onclick=()=>{$("region").value="world";worldView();};

let locationMarker=null;
$("locate").onclick=()=>{
 if(!navigator.geolocation){toast("Location is not available in this browser.");return;}
 navigator.geolocation.getCurrentPosition(p=>{
   const q=[p.coords.latitude,p.coords.longitude];
   map.setView(q,10);
   if(locationMarker)map.removeLayer(locationMarker);
   locationMarker=L.circleMarker(q,{radius:7,color:"#fff",weight:2,fillColor:"#16a34a",fillOpacity:1}).addTo(map);
 },()=>toast("Your location could not be determined."),{timeout:10000});
};

/* ---------- Full screen map ---------- */
let full=false;
function syncFull(){
 const ws=$("workspace");
 ws.classList.toggle("is-full",full);
 document.body.classList.toggle("map-is-full",full);
 $("map-full-bar").hidden=!full;
 for(const id of ["map-fullscreen","map-fullscreen-tool"]){
   $(id).setAttribute("aria-pressed",String(full));
 }
 $("map-fullscreen-tool").textContent=full?"Exit full screen":"Full screen";
 $("map-fullscreen").setAttribute("aria-label",full?"Exit full screen map":"Full screen map");
 const target=document.fullscreenElement||document.body;
 moveFloating(target);
 setTimeout(()=>{M.resize();requestAnimationFrame(M.resize);},30);
}
function moveFloating(target){
 document.querySelectorAll("body > .sm-window, .gsr-wb, #sdr-freq-search-popup, [data-sm-floating], #toast").forEach(el=>{
   if(el!==target&&el.parentElement!==target&&!target.contains(el))target.appendChild(el);
 });
 // Move native floating radio controls into the full-screen map as well.
 if(target!==document.body){
   for(const el of Array.from(document.body.children)){
     if(el.matches("main,header,footer,script,#sm-engine,.search-results"))continue;
     if(getComputedStyle(el).position==="fixed"){el.setAttribute("data-sm-floating","");target.appendChild(el);}
   }
 }
}
async function setFull(on){
 const ws=$("workspace");
 if(on===full)return;
 full=on;
 if(on){
   syncFull();
   try{if(ws.requestFullscreen)await ws.requestFullscreen();}catch(e){/* CSS full-screen fallback remains active. */}
 }else{
   if(document.fullscreenElement){try{await document.exitFullscreen();}catch(e){}}
   syncFull();
 }
}
document.addEventListener("fullscreenchange",()=>{
 if(!document.fullscreenElement&&full){full=false;}
 else if(document.fullscreenElement===$("workspace"))full=true;
 syncFull();
});
$("map-fullscreen").onclick=()=>setFull(!full);
$("map-fullscreen-tool").onclick=()=>setFull(!full);
$("map-full-close").onclick=()=>setFull(false);
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"){
   if(full&&!document.fullscreenElement)setFull(false);
   $("search-results").hidden=true;
 }
});

/* ---------- Engine ---------- */
let enginePromise=null,ready=false;
const scripts=JSON.parse($("sm-scripts").textContent);
function loadScript(src){
 return new Promise((resolve,reject)=>{
   const s=document.createElement("script");s.src=src;s.async=false;
   s.onload=resolve;s.onerror=()=>reject(new Error("Could not load "+src.split("?")[0]));
   document.body.appendChild(s);
 });
}
function engine(){
 if(!enginePromise){
   enginePromise=(async()=>{
     // Download in parallel while preserving execution order.
     await Promise.all(scripts.map(loadScript));
     window.GsaSdr.init({viewer:()=>M.viewer});
     window.GsaCommunity.init({viewer:()=>M.viewer});
     ready=true;sync();
   })().catch(err=>{toast("Radio tools could not be loaded. Reload the page to try again.");throw err;});
 }
 return enginePromise;
}

/* ---------- Data layers ---------- */
const cache=new Map(),data=new Map();
function getJSON(url){
 if(!cache.has(url)){
   const p=fetch(url).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();});
   cache.set(url,p);p.catch(()=>cache.delete(url));
 }
 return cache.get(url);
}
function item(lat,lon,title,facts,extra){
 if(!valid(lat,lon))return null;
 return Object.assign({lat:Number(lat),lon:Number(lon),title:String(title||"Unnamed location"),facts:(facts||[]).filter(f=>f[1]!==undefined&&f[1]!==null&&f[1]!=="")},extra||{});
}
const FAA="https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/NAVAIDSystem/FeatureServer/0/query";
let cellIndex=null;
async function loadData(l){
 const k=l.key;
 if(k==="amfm"){
   const d=await getJSON("/api/amfm");
   return (d.places||[]).map(p=>item(p.lat,p.lon,[p.city,p.country].filter(Boolean).join(", "),[["Stations",(p.stations||[]).length]],{stations:p.stations||[],search:(p.stations||[]).map(s=>s.name).join(" ")})).filter(Boolean);
 }
 if(k==="stream"){
   const d=await getJSON("/api/streams");
   return (d.points||[]).map(p=>item(p.lat,p.lon,p.name,[["Location",[p.city,p.county,p.state].filter((x,i,a)=>x&&a.indexOf(x)===i).join(", ")],["System",p.description],["Status",p.online?"Online":"Offline"],["Listeners",p.listeners]],{stream:p.url})).filter(Boolean);
 }
 if(k==="mesh"){
   const d=await getJSON("/api/mesh");
   if(d.error&&!(d.points||[]).length)throw new Error(d.error);
   return (d.points||[]).map(p=>item(p.lat,p.lon,p.name,[["Short name",p.short],["Hardware",p.hw],["Role",p.role],["Node",p.id]])).filter(Boolean);
 }
 if(k==="jamming"){
   const d=await getJSON("/api/feeds");
   return ((d.jamming&&d.jamming.points)||[]).map(p=>item(p.lat,p.lon,p.name||"GPS interference",[["Affected reports",p.pct!=null?p.pct+"%":""],["Degraded reports",p.bad],["Normal reports",p.good]],{color:Number(p.pct)>=50?"#ef4444":"#f59e0b"})).filter(Boolean);
 }
 if(k==="celltowers"){
   const d=await getJSON("/infra/cell-towers/overview.json");
   return cellItems(d);
 }
 if(k==="faa-navaids"){
   let fs=[];
   try{
     const d=await getJSON("/sdrmesh-web/fallback/faa-navaids.json?v="+encodeURIComponent(version));
     fs=d.features||[];
   }catch(e){
     const q=new URLSearchParams({where:"1=1",outFields:"IDENT,NAME_TXT,CLASS_TXT,CITY,STATE,STATUS",returnGeometry:"true",outSR:"4326",f:"geojson",resultRecordCount:"2000"});
     const d=await getJSON(FAA+"?"+q);fs=d.features||[];
   }
   return fs.map(f=>{
     const p=f.properties||{},g=f.geometry;
     if(!g||g.type!=="Point")return null;
     return item(g.coordinates[1],g.coordinates[0],p.NAME_TXT||p.IDENT,[["Identifier",p.IDENT],["Type",p.CLASS_TXT],["Location",[p.CITY,p.STATE].filter(Boolean).join(", ")],["Status",p.STATUS]]);
   }).filter(Boolean);
 }
 if(l.type==="xl"){
   const d=await getJSON("/layers-data/pack-8.json");
   return ((d.layers&&d.layers[k])||[]).map(r=>item(r[0],r[1],r[2],[["Region",r[3]],["Period",r[4]],["Summary",r[5]],["Details",String(r[6]||"").replace(/\s*Reference:\s*Wikidata[^.]*/gi,"")]])).filter(Boolean);
 }
 return [];
}
const CELL_TYPES=["TOWER","LTOWER","MTOWER","GTOWER","POLE","UPOLE","MAST","BTWR","BMAST","BPOLE","TREE","2TOWER","SITE","TANK","B","BANT","SILO","OTHER"];
function cellItems(d){
 return (d.rows||[]).map(r=>{
   const owner=(d.owners||[])[r[4]]||"",carrier=(d.carriers||[])[r[7]]||"",place=(d.places||[])[r[6]]||"";
   return item(r[0],r[1],owner||carrier||"Cellular antenna site",[["Type",CELL_TYPES[r[2]]||"OTHER"],["Height",r[3]!=null?r[3]+" m":""],["Carrier",carrier],["Location",place],["Registration",r[5]||""]]);
 }).filter(Boolean);
}
let cellBusy=0;
async function refreshCells(){
 const l=C.byId.get("core-celltowers"),st=data.get(l.id);
 if(!st||!st.on)return;
 const ticket=++cellBusy;
 try{
   if(map.getZoom()<7){
     st.items=st.overview||[];
   }else{
     if(!cellIndex)cellIndex=await getJSON("/infra/cell-towers/index.json");
     const b=map.getBounds(),keys=[];
     const south=Math.max(-90,b.getSouth()),north=Math.min(90,b.getNorth());
     for(let row=Math.floor((south+90)/2);row<=Math.floor((north+90)/2);row++){
       for(let col=Math.floor((b.getWest()+180)/2);col<=Math.floor((b.getEast()+180)/2);col++){
         const c=((col%180)+180)%180,key=row+"_"+c;
         if(cellIndex.tiles[key]&&!keys.includes(key))keys.push(key);
       }
     }
     if(keys.length>24){st.items=st.overview||[];}
     else{
       const tiles=await Promise.all(keys.map(k=>getJSON("/infra/cell-towers/"+k+".json").then(cellItems)));
       if(ticket!==cellBusy||!st.on)return;
       st.items=tiles.flat();
     }
   }
   if(ticket!==cellBusy||!st.on)return;
   M.dataLayers.set(l.id,{id:l.id,items:st.items,color:l.color});M.request();sync(true);
 }catch(e){toast("Some cell tower details could not be loaded.");}
}

/* ---------- Layer state ---------- */
let selected=null,lastSync="";
function isOn(l){
 if(!l)return false;
 if(l.type==="core"||l.type==="xl")return !!(data.get(l.id)&&data.get(l.id).on);
 if(!ready)return false;
 if(l.type==="mqtt")return !!window.GsaSdr.mqttState().on;
 if(l.type==="cf")return !!window.GsaCommunity.isOn(l.key);
 if(l.key==="hfspots")return !!window.GsaRfLayers.state.hf.on;
 if(l.key==="repeaters")return !!window.GsaRfLayers.state.rep.on;
 if(l.key==="rfcov")return !!window.GsaRfLayers.state.cov.on;
 return !!window.GsaSdr.isOn(l.key);
}
async function setLayer(l,on){
 if(typeof l==="string")l=C.resolve(l);
 if(!l)return;
 on=on===undefined?!isOn(l):!!on;
 if(l.type==="core"||l.type==="xl"){
   let st=data.get(l.id);
   if(!st){st={on:false,items:[],status:""};data.set(l.id,st);}
   st.on=on;
   if(!on){M.dataLayers.delete(l.id);M.request();sync();return;}
   selected=l.id;
   if(st.loaded){
     M.dataLayers.set(l.id,{id:l.id,items:st.items,color:l.color});M.request();sync();
     if(l.key==="celltowers")refreshCells();
     return;
   }
   st.status="Loading…";st.error=false;sync();
   try{
     const items=await loadData(l);
     st.items=items;st.loaded=true;st.status="";
     if(l.key==="celltowers")st.overview=items;
     if(st.on){
       M.dataLayers.set(l.id,{id:l.id,items,color:l.color});M.request();
       if(l.key==="celltowers")refreshCells();
       if((l.type==="xl"&&l.key!=="faa-navaids")||l.key==="celltowers")focusItems(items);
     }
   }catch(e){
     st.error=true;st.status="This feed is temporarily unavailable.";
   }
   sync();return;
 }
 await engine();
 if(on)selected=l.id;
 if(isOn(l)!==on){
   if(l.type==="mqtt")window.GsaSdr.setMqttFeed(on);
   else if(l.type==="cf")window.GsaCommunity.setLayer(l.key,on);
   else if(l.key==="hfspots")window.GsaRfLayers.setHfLayer(on);
   else if(l.key==="repeaters"){
     if(on&&map.getZoom()<5)map.setView([35.84,-90.70],7);
     window.GsaRfLayers.setRepLayer(on);
   }
   else if(l.key==="rfcov"){
     const c=map.getCenter();
     if(on&&map.getZoom()<6)map.setView([c.lat,c.lng],8);
     const n=map.getCenter();
     window.GsaRfLayers.setCovLayer(on,on?{lat:n.lat,lon:n.lng}:undefined);
   }else{
     const b=document.querySelector('#sm-engine [data-sdr-toggle="'+l.key+'"]');
     if(b)b.click();
   }
 }
 sync();
}
function focusItems(items){
 if(!items.length)return;
 if(items.length===1){map.setView([items[0].lat,items[0].lon],8);return;}
 const lats=items.map(i=>i.lat),lons=items.map(i=>i.lon);
 const s=Math.min(...lats),n=Math.max(...lats),w=Math.min(...lons),e=Math.max(...lons);
 if(e-w<100&&n-s<80)map.fitBounds([[s,w],[n,e]],{padding:[40,40],maxZoom:10,animate:false});
 else worldView();
}
function statusOf(l){
 if(l.type==="core"||l.type==="xl"){
   const st=data.get(l.id);if(!st)return "";
   if(st.status)return st.status;
   return st.items.length.toLocaleString()+(st.items.length===1?" location":" locations");
 }
 if(!ready)return "Loading…";
 if(l.type==="mqtt"){const m=window.GsaSdr.mqttState();return m.loading?"Loading…":m.error?m.error:m.count.toLocaleString()+" nodes";}
 if(l.type==="cf")return "Community feed on";
 const b=document.querySelector('#sm-engine [data-sdr-toggle="'+l.key+'"]');
 if(b){
   const t=b.textContent.replace(/\s+/g," ").trim();
   return t||"On";
 }
 return "On";
}
function globeUrl(ids,tool){
 const q=new URLSearchParams();
 if(ids&&ids.length)q.set("layer",ids.join(","));
 if(tool){q.set("tool",tool);if(!ids||!ids.length)q.set("layer","tool-"+tool);}
 const s=q.toString();
 return "/app/globe/"+(s?"?"+s:"");
}
function activeLayers(){return C.layers.filter(isOn);}

let detailFilter="";
function chips(active){
 if(!window.GSActiveChips)return;
 window.GSActiveChips.update({anchor:"#workspace .workspace-body",
  items:active.map(l=>({id:l.id,name:l.title})),
  off:id=>{const l=C.byId.get(id);if(l)setLayer(l,false);},
  clear:async()=>{for(const l of C.layers)if(isOn(l))await setLayer(l,false);sync(true);}});
}
let sdrReferenceTool=null;
function sdrReference(){
 if(sdrReferenceTool)return {lat:51.51,lon:-0.13,name:"Reference location: London — "+sdrReferenceTool};
 const on=activeLayers();
 if(!on.length)return null;
 const l=on.find(x=>x.id===selected)||on[on.length-1];
 const st=data.get(l.id);
 const item=st&&st.items&&st.items.find(x=>x&&x.lat!=null&&x.lon!=null&&Number.isFinite(Number(x.lat))&&Number.isFinite(Number(x.lon)));
 if(item)return {lat:Number(item.lat),lon:Number(item.lon),name:String(item.name||item.title||l.title)};
 return {lat:35.84,lon:-90.02,name:"Reference location: Memphis — "+l.title};
}
M.setReferenceProvider(sdrReference);
function sync(force){
 M.request();
 const active=activeLayers();
 for(const l of C.layers){
   const card=document.querySelector('[data-card="'+l.id+'"]');
   if(!card)continue;
   const on=isOn(l);
   card.classList.toggle("is-on",on);
   const b=card.querySelector(".layer-switch");
   b.setAttribute("aria-pressed",String(on));
   b.querySelector("span").textContent=on?"On":"Off";
 }
 chips(active);
 const sig=JSON.stringify([active.map(l=>[l.id,statusOf(l)]),selected]);
 const ids=active.map(l=>l.id);
 $("open-globe").href=globeUrl(ids);
 if(!force&&sig===lastSync)return;
 lastSync=sig;
 $("panel-active").hidden=active.length===0;
 if(!active.some(l=>l.id===selected))selected=active.length?active[active.length-1].id:null;
 $("active-list").innerHTML=active.map(l=>'<div class="active-row'+(l.id===selected?" selected":"")+'"><button type="button" class="active-name" data-select="'+l.id+'">'+icon+'<span>'+esc(l.title)+'</span><small>'+esc(l.type==="sdr"?"":statusOf(l))+'</small></button><button type="button" class="active-off" data-off="'+l.id+'" aria-label="Turn off '+esc(l.title)+'">×</button></div>').join("");
 renderDetail();
}
function renderDetail(){
 const el=$("layer-detail"),l=C.byId.get(selected);
 if(!l){el.innerHTML="";return;}
 const old=el.querySelector("#detail-filter");
 const focused=old&&document.activeElement===old;
 const caret=focused?old.selectionStart:0;
 if(el.dataset.layer!==l.id){detailFilter="";el.dataset.layer=l.id;}
 let html='<h3>'+esc(l.title)+'</h3><p>'+esc(l.desc)+'</p><button type="button" class="sh-btn-history sh-detail-btn" data-history="'+esc(l.id)+'"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Signal History &amp; How It Works</button>';
 if(l.type==="core"||l.type==="xl"){
   const st=data.get(l.id)||{items:[]};
   html+='<p class="detail-status">'+esc(st.status||statusOf(l))+'</p>';
   if(st.error)html+='<button type="button" class="btn small" data-retry="'+l.id+'">Try again</button>';
   if(l.key==="celltowers")html+='<p class="muted">Zoom in to load every tower in the visible area.</p>';
   html+='<input id="detail-filter" class="detail-filter" type="search" placeholder="Filter locations…" aria-label="Filter locations" value="'+esc(detailFilter)+'"><div id="detail-list" class="detail-list"></div>';
 }else{
   if(l.type==="sdr"&&!["sat","sitemesh","hfspots","repeaters","rfcov"].includes(l.key))html+='<p class="muted">Connect your radio to receive and draw live signals. Click the map to place your receiver if asked.</p>';
   if(l.type==="cf")html+='<p class="muted">Signals appear here when other receivers share this type of data.</p>';
   if(l.key==="repeaters")html+='<p class="muted">Repeaters are shown around the center of the map. Use the repeater controls to search another area.</p>';
   if(l.tool)html+='<button type="button" class="btn primary" data-tool="'+l.tool+'">'+(l.type==="cf"?"Open feed sharing":l.tool==="devices"?"Connect a radio":"Open related tool")+'</button>';
 }
 html+='<div class="gs-launch-pair"><a class="btn detail-globe" href="'+esc(globeUrl(activeLayers().map(x=>x.id)))+'">Open active layers in 3D</a>'+sdrPresentationHtml(l.id,l)+'</div>';
 el.innerHTML=html;
 if(l.type==="core"||l.type==="xl"){
   renderList();
   const f=$("detail-filter");
   f.addEventListener("input",()=>{detailFilter=f.value;renderList();});
   if(focused){f.focus();try{f.setSelectionRange(caret,caret);}catch(e){}}
 }
}
let listed=[];
function renderList(){
 const l=C.byId.get(selected),box=$("detail-list");if(!l||!box)return;
 const st=data.get(l.id);if(!st)return;
 const q=detailFilter.trim().toLowerCase(),b=map.getBounds();
 const visible=[],other=[];
 for(let i=0;i<st.items.length;i++){
   const it=st.items[i];
   if(q&&!(it.title+" "+it.facts.map(f=>f[1]).join(" ")+" "+(it.search||"")).toLowerCase().includes(q))continue;
   if(b.contains([it.lat,it.lon])){visible.push(i);if(visible.length>=60)break;}
   else if(other.length<60)other.push(i);
 }
 listed=visible.concat(other).slice(0,60);
 box.innerHTML=listed.map(i=>{const it=st.items[i];return '<button type="button" class="detail-item" data-item="'+i+'"><strong>'+esc(it.title)+'</strong><span>'+esc(it.facts.slice(0,2).map(f=>f[0]+": "+f[1]).join(" · "))+'</span></button>';}).join("")||'<p class="muted">'+(st.status?" ":"No matching locations.")+'</p>';
}
map.on("moveend",()=>{if(selected&&$("detail-list"))renderList();refreshCells();});

/* ---------- Popup windows ---------- */
let zIndex=3000;
function cleanContent(rootEl){
 rootEl.querySelectorAll("a[href]").forEach(a=>{
   const h=a.getAttribute("href")||"";
   if(/^(https?:)?\/\//i.test(h)||/^(mailto|tel):/i.test(h)){
     const span=document.createElement("span");span.textContent=a.textContent;a.replaceWith(span);
   }
 });
}
function openWindow(title,html,wide){
 const w=document.createElement("section");
 w.className="sm-window";w.setAttribute("role","dialog");w.setAttribute("aria-label",title);
 w.innerHTML='<div class="sm-window-head"><h3>'+esc(title)+'</h3><div class="sm-window-actions"><button type="button" data-win="min" aria-label="Minimize window" title="Minimize">−</button><button type="button" data-win="full" aria-label="Full screen window" title="Full screen">⛶</button><button type="button" data-win="close" aria-label="Close window" title="Close">×</button></div></div><div class="sm-window-body">'+html+'</div><div class="sm-resize" data-resize="se" aria-label="Resize window"></div><div class="sm-resize-e" data-resize="e"></div><div class="sm-resize-s" data-resize="s"></div>';
 const parent=host();parent.appendChild(w);
 const bounds=parent===document.body?{width:innerWidth,height:innerHeight}:parent.getBoundingClientRect();
 const width=Math.min(wide?720:440,bounds.width-16),height=Math.min(wide?560:420,bounds.height-16);
 const count=document.querySelectorAll(".sm-window").length-1;
 w.style.width=width+"px";w.style.height=height+"px";
 w.style.left=Math.max(8,bounds.width-width-24-(count%4)*18)+"px";
 w.style.top=Math.max(8,Math.min(90+(count%4)*22,bounds.height-height-8))+"px";
 w.style.zIndex=String(++zIndex);
 w.addEventListener("pointerdown",()=>{w.style.zIndex=String(++zIndex);});
 const close=()=>{w.querySelectorAll("iframe").forEach(f=>f.src="about:blank");w.remove();};
 w.querySelector(".sm-window-actions").addEventListener("click",e=>{
   const b=e.target.closest("[data-win]");if(!b)return;
   const a=b.dataset.win;
   if(a==="close")close();
   if(a==="min"){
     if(w.classList.contains("sm-full")){w.classList.remove("sm-full");}
     const min=w.classList.toggle("sm-min");
     b.setAttribute("aria-label",min?"Restore window":"Minimize window");b.title=min?"Restore":"Minimize";
   }
   if(a==="full"){
     w.classList.remove("sm-min");
     const on=w.classList.toggle("sm-full");
     b.setAttribute("aria-label",on?"Exit full screen window":"Full screen window");
     b.title=on?"Exit full screen":"Full screen";
   }
 });
 const head=w.querySelector(".sm-window-head");
 head.addEventListener("pointerdown",e=>{
   if(e.button!==0||e.target.closest("button")||w.classList.contains("sm-full"))return;
   e.preventDefault();
   const x=e.clientX,y=e.clientY,left=parseFloat(w.style.left)||0,top=parseFloat(w.style.top)||0;
   head.setPointerCapture(e.pointerId);
   const move=ev=>{
     const p=w.parentElement,bw=p===document.body?innerWidth:p.clientWidth,bh=p===document.body?innerHeight:p.clientHeight;
     w.style.left=Math.max(0,Math.min(bw-w.offsetWidth,left+ev.clientX-x))+"px";
     w.style.top=Math.max(0,Math.min(bh-40,top+ev.clientY-y))+"px";
   };
   const up=()=>{head.removeEventListener("pointermove",move);head.removeEventListener("pointerup",up);head.removeEventListener("pointercancel",up);};
   head.addEventListener("pointermove",move);head.addEventListener("pointerup",up);head.addEventListener("pointercancel",up);
 });
 w.querySelectorAll("[data-resize]").forEach(handle=>{
   handle.addEventListener("pointerdown",e=>{
     if(e.button!==0||w.classList.contains("sm-full"))return;
     e.preventDefault();e.stopPropagation();
     const x=e.clientX,y=e.clientY,ww=w.offsetWidth,hh=w.offsetHeight,dir=handle.dataset.resize;
     handle.setPointerCapture(e.pointerId);
     const move=ev=>{
       const p=w.parentElement,bw=p===document.body?innerWidth:p.clientWidth,bh=p===document.body?innerHeight:p.clientHeight;
       if(dir.includes("e"))w.style.width=Math.max(Math.min(260,bw),Math.min(bw-(parseFloat(w.style.left)||0),ww+ev.clientX-x))+"px";
       if(dir.includes("s"))w.style.height=Math.max(Math.min(160,bh),Math.min(bh-(parseFloat(w.style.top)||0),hh+ev.clientY-y))+"px";
     };
     const up=()=>{handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",up);handle.removeEventListener("pointercancel",up);};
     handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",up);handle.addEventListener("pointercancel",up);
   });
 });
 cleanContent(w);
 return w;
}
function factsHtml(rows){
 return '<dl class="facts">'+rows.filter(r=>r[1]!==undefined&&r[1]!==null&&r[1]!=="").map(r=>'<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>').join("")+'</dl>';
}
function showItem(l,it){
 let html='<p class="muted">'+esc(l.title)+'</p>'+factsHtml(it.facts.concat([["Coordinates",it.lat.toFixed(4)+", "+it.lon.toFixed(4)]]));
 if(it.stations)html+='<h4>Radio stations</h4><ul class="station-list">'+it.stations.map(s=>'<li><span>'+esc(s.name)+'</span><b>'+esc(String(s.band||"").toUpperCase())+'</b></li>').join("")+'</ul>';
 if(it.stream&&/^https:\/\//i.test(it.stream))html+='<button type="button" class="btn primary" data-listen>Listen here</button>';
 html+='<div class="window-tools"><button type="button" class="btn small" data-center>Center on map</button><button type="button" class="btn small" data-coverage>RF coverage from here</button>'+(window.GSLaunchPresentation?window.GSLaunchPresentation.html({id:l.id,title:it.title,itemFirst:true,fallback:{title:it.title,desc:l.desc||"",image:l.img?img(l.img):"",categoryLabel:l.title,lat:Number(it.lat),lon:Number(it.lon),zoom:8,meta:(it.facts||[]).slice(0,8),globeUrl:globeUrl([l.id])}}):"")+'</div>';
 const w=openWindow(it.title,html);
 w.querySelector("[data-center]").onclick=()=>map.setView([it.lat,it.lon],Math.max(map.getZoom(),9));
 w.querySelector("[data-coverage]").onclick=async()=>{
   await engine();selected="sdr-rfcov";
   map.setView([it.lat,it.lon],Math.max(map.getZoom(),8));
   window.GsaRfLayers.setCovLayer(true,{lat:it.lat,lon:it.lon});sync();
 };
 const listen=w.querySelector("[data-listen]");
 if(listen)listen.onclick=()=>{
   const p=openWindow(it.title,'<iframe class="scanner-frame" title="'+esc(it.title)+'" src="'+esc(it.stream)+'" allow="autoplay; encrypted-media" referrerpolicy="no-referrer"></iframe>',true);
   p.classList.add("sm-listen");
 };
 return w;
}
function showNative(hit){
 if(!hit)return false;
 if(hit.data){const l=C.byId.get(hit.layer);if(l)showItem(l,hit.item);return true;}
 let html="";
 try{html=window.GsaSdr&&window.GsaSdr.popupHtml?window.GsaSdr.popupHtml(hit):"";}catch(e){html="";}
 if(!html){
   const rows=[];
   for(const [k,v] of Object.entries(hit)){
     if(["id","k","source","chat","_live"].includes(k))continue;
     if((typeof v==="string"||typeof v==="number"||typeof v==="boolean")&&v!=="")rows.push([k,v]);
     if(rows.length>=14)break;
   }
   html=factsHtml(rows);
 }
 const title=hit.name||hit.title||hit.callsign||hit.call||hit.satName||hit.label||hit.longName||"Received signal";
 const nativeWin=openWindow(String(title),html||"<p>No additional details.</p>");
 if(window.GSLaunchPresentation){
   const layer=C.byId.get(hit.layer)||C.byId.get(selected);
   const lat=Number(hit.lat),lon=Number(hit.lon!=null?hit.lon:hit.lng);
   const spec={id:layer?layer.id:"signal",title:String(title),itemFirst:!!layer,fallback:{title:String(title),desc:layer?layer.desc||"":"",image:layer&&layer.img?img(layer.img):"",lat:lat,lon:lon}};
   const row=document.createElement("div");row.className="window-tools";
   row.appendChild(window.GSLaunchPresentation.create(spec));
   nativeWin.querySelector(".sm-window-body").appendChild(row);
 }
 return true;
}

/* ---------- Map interaction ---------- */
let measuring=false,measure=[];
function distance(a,b){
 const r=Math.PI/180,dlat=(b.lat-a.lat)*r,dlon=(b.lng-a.lng)*r;
 const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlon/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}
$("measure-toggle").onclick=()=>{
 measuring=!measuring;measure=[];M.setMeasure(measure);
 $("measure-toggle").setAttribute("aria-pressed",String(measuring));
 $("map-hint").textContent=measuring?"Click points on the map to measure distance":"Drag to pan · Double-click to zoom";
};
M.onClick((e,pos)=>{
 if(measuring){
   measure.push(e.latlng);M.setMeasure(measure);
   let km=0;for(let i=1;i<measure.length;i++)km+=distance(measure[i-1],measure[i]);
   $("map-hint").textContent=km.toFixed(km<10?2:1)+" km · "+(km*.621371).toFixed(km<10?2:1)+" mi";
   return;
 }
 const hits=M.viewer.scene.drillPick(pos);
 if(hits.length)showNative(hits[0].id);
});
map.on("mousemove",e=>{
 const lon=((e.latlng.lng+180)%360+360)%360-180;
 $("map-coords").textContent=e.latlng.lat.toFixed(3)+", "+lon.toFixed(3);
});

window.GsaMap={
 setLayer(k,on){const l=C.layers.find(x=>x.type==="core"&&x.key===k);if(l)setLayer(l,on);},
 isOn(k){return isOn(C.layers.find(x=>x.type==="core"&&x.key===k));},
 onKeys(){return C.layers.filter(l=>l.type==="core"&&isOn(l)).map(l=>l.key);},
 setScanVisible(){},scanVisible(){return false;},closeGridIfOpen(){setGrid(false);}
};
window.GsaExtraLayers={
 setActive(k,on){const l=C.byId.get("x-"+k);if(l)setLayer(l,on);},
 isOn(k){return isOn(C.byId.get("x-"+k));}
};
window.gsShowLive=t=>{if(t)showNative(t);};

/* ---------- Tools ---------- */
async function openTool(id){
 const t=C.tools.find(x=>x.id===id);
 sdrReferenceTool=t?(t.title||t.name||id):id;M.request();
 await engine();
 const tab=t?t.tab:id;
 window.GsaSdr.openWorkbench(tab);
 if(id==="scanbank"&&window.GsaScanBank)window.GsaScanBank.open();
 if(id==="fpv"&&window.GsaSdrExtras&&window.GsaSdrExtras.renderFpvPane){
   try{window.GsaSdrExtras.renderFpvPane();}catch(e){}
 }
 if(document.fullscreenElement)moveFloating(document.fullscreenElement);
}
window.SdrWeb={setLayer,isOn:id=>isOn(C.resolve(id)),openTool,openWindow,showItem,get data(){return data;},get ready(){return ready;},engine};

/* ---------- Directory ---------- */
let category="all",query="",multi=false;
const chosen=new Set();
function sdrPresentationSpec(id,l){
 return {id:id,title:l.title,fallback:function(){return {title:l.title,desc:l.desc||"",image:l.img?img(l.img):"",globeUrl:globeUrl([l.id])};}};
}
function sdrPresentationHtml(id,l){return window.GSLaunchPresentation?window.GSLaunchPresentation.html(sdrPresentationSpec(id,l)):"";}
function cardHtml(l,isTool){
 const id=isTool?"tool-"+l.id:l.id;
 const g=isTool?globeUrl([],l.id):globeUrl([l.id]);
 return '<article class="card" data-card="'+esc(id)+'">'+
 '<div class="card-image"><img src="'+img(l.img)+'" alt="'+esc(l.title)+'" width="960" height="600" loading="lazy" decoding="async"></div>'+
 '<div class="card-body"><div class="card-heading"><span class="layer-icon">'+icon+'</span><h3>'+esc(l.title)+'</h3>'+
 (isTool?"":'<button type="button" class="layer-switch" data-toggle="'+esc(l.id)+'" aria-pressed="false" aria-label="Toggle '+esc(l.title)+'"><i></i><span>Off</span></button>')+
 '</div><p>'+esc(l.desc)+'</p>'+
 '<label class="choose"><input type="checkbox" data-choose="'+esc(id)+'"'+(chosen.has(id)?" checked":"")+'> Select</label>'+
 '<div class="card-actions"><button type="button" class="btn primary" '+(isTool?'data-tool="'+l.id+'"':'data-play="'+l.id+'"')+'>Play in 2D</button><a class="btn" href="'+esc(g)+'">Open in 3D</a><button type="button" class="sh-btn-history" data-history="'+esc(id)+'"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>History &amp; How It Works</button>'+sdrPresentationHtml(id,l)+'</div></div></article>';
}
function matches(x){
 if(!query)return true;
 const hay=(x.title+" "+x.desc+" "+x.key+" "+(x.id||"")).toLowerCase();
 return query.toLowerCase().split(/\s+/).filter(Boolean).every(w=>hay.includes(w));
}
function renderDirectory(){
 let count=0,html="";
 for(const [g,name] of C.groups){
   if(g==="tools"||(category!=="all"&&category!==g))continue;
   const ls=C.layers.filter(l=>l.group===g&&matches(l));
   if(!ls.length)continue;
   count+=ls.length;
   html+='<section class="layer-group" id="cat-'+g+'"><div class="group-head"><h3>'+esc(name)+'</h3><span>'+ls.length+'</span></div><div class="cards">'+ls.map(l=>cardHtml(l,false)).join("")+'</div></section>';
 }
 $("layer-groups").innerHTML=html;
 const ts=(category==="all"||category==="tools")?C.tools.filter(matches):[];
 $("tool-cards").innerHTML=ts.map(t=>cardHtml(t,true)).join("");
 $("tools").hidden=!ts.length;
 $("layers").hidden=category==="tools";
 $("tools-count").textContent=ts.length+" tools";
 $("directory-status").textContent=count+" of "+C.layers.length+" map layers"+(query?' matching “'+query+'”':"");
 if(!count&&!ts.length)$("directory-status").textContent="No layers or tools match your search.";
 $("category-filter").value=category;
 document.querySelectorAll("#nav [data-cat]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.cat===category)));
 sync(true);
}
$("nav").innerHTML=[["all","All"],...C.groups].map(([g,n])=>'<button type="button" data-cat="'+g+'" aria-pressed="false">'+esc(g==="public"?"Broadcast & networks":g==="sdr"?"Local SDR & ham":g==="community"?"Community":g==="research"?"RF research":g==="space"?"Radio telescopes":g==="tools"?"Tools":n)+'</button>').join("");
$("category-filter").innerHTML='<option value="all">All categories</option>'+C.groups.map(([g,n])=>'<option value="'+g+'">'+esc(n)+'</option>').join("");
$("category-filter").onchange=e=>{category=e.target.value;renderDirectory();};

function scrollToMap(){$("workspace").scrollIntoView({behavior:"smooth",block:"start"});}
async function play(l){
 if(!l)return;
 sdrReferenceTool=null;
 if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();
 await setLayer(l,true);
 selected=l.id;sync(true);scrollToMap();
}
function updateMulti(){
 $("multi-bar").hidden=!multi;
 document.body.classList.toggle("multi",multi);
 $("multi-toggle").setAttribute("aria-pressed",String(multi));
 $("multi-count").textContent=chosen.size+" selected";
 const ids=[...chosen].filter(id=>C.byId.has(id));
 const tools=[...chosen].filter(id=>id.startsWith("tool-")).map(id=>id.slice(5));
 $("multi-globe").href=globeUrl(ids,tools[0]||"");
 document.querySelectorAll("[data-choose]").forEach(c=>c.checked=chosen.has(c.dataset.choose));
}
$("multi-toggle").onclick=()=>{multi=!multi;updateMulti();};
$("multi-clear").onclick=()=>{chosen.clear();updateMulti();};
$("multi-play").onclick=async()=>{
 if(!chosen.size){toast("Select at least one layer or tool.");return;}
 const ids=[...chosen];
 for(const id of ids)if(C.byId.has(id))await setLayer(C.byId.get(id),true);
 scrollToMap();
 const tool=ids.find(id=>id.startsWith("tool-"));
 if(tool)await openTool(tool.slice(5));
};
document.addEventListener("change",e=>{
 const c=e.target.closest("[data-choose]");if(!c)return;
 if(c.checked)chosen.add(c.dataset.choose);else chosen.delete(c.dataset.choose);
 updateMulti();
});

document.addEventListener("click",async e=>{
 const t=e.target;if(!t.closest)return;
 let b;
 if((b=t.closest("[data-play]"))){await play(C.resolve(b.dataset.play));return;}
 if((b=t.closest("[data-toggle]"))){await setLayer(C.byId.get(b.dataset.toggle));return;}
 if((b=t.closest("[data-tool]"))){if(b.closest(".card-actions")){if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();}await openTool(b.dataset.tool);return;}
 if((b=t.closest("[data-off]"))){await setLayer(C.byId.get(b.dataset.off),false);return;}
 if((b=t.closest("[data-select]"))){selected=b.dataset.select;sync(true);return;}
 if((b=t.closest("[data-retry]"))){const l=C.byId.get(b.dataset.retry);await setLayer(l,false);await setLayer(l,true);return;}
 if((b=t.closest("[data-item]"))){
   const l=C.byId.get(selected),st=l&&data.get(l.id),it=st&&st.items[Number(b.dataset.item)];
   if(it){map.setView([it.lat,it.lon],Math.max(map.getZoom(),l.key==="celltowers"?10:8));showItem(l,it);}return;
 }
 if((b=t.closest("#nav [data-cat]"))){
   category=b.dataset.cat;renderDirectory();
   $(category==="tools"?"tools":"layers").scrollIntoView({behavior:"smooth",block:"start"});return;
 }
 if((b=t.closest("[data-search]"))){
   const id=b.dataset.search;$("search-results").hidden=true;
   if(id.startsWith("tool-"))await openTool(id.slice(5));else await play(C.byId.get(id));
   return;
 }
 if(!t.closest("#search-form"))$("search-results").hidden=true;
});
$("clear-all").onclick=async()=>{
 for(const l of C.layers)if(isOn(l))await setLayer(l,false);
 sync(true);
};
$("reset-filters").onclick=()=>{category="all";query="";$("search").value="";$("search-results").hidden=true;renderDirectory();};

/* ---------- Search ---------- */
function searchUpdate(){
 query=$("search").value.trim();
 renderDirectory();
 const box=$("search-results");
 if(!query){box.hidden=true;return;}
 const found=C.layers.filter(matches).map(l=>({id:l.id,title:l.title,kind:"Layer"}))
   .concat(C.tools.filter(matches).map(t=>({id:"tool-"+t.id,title:t.title,kind:"Tool"})));
 box.innerHTML=found.slice(0,12).map(f=>'<div class="search-row"><button type="button" data-search="'+esc(f.id)+'"><span>'+esc(f.title)+'</span><small>'+f.kind+'</small></button><label title="Select multiple"><input type="checkbox" data-choose="'+esc(f.id)+'" aria-label="Select '+esc(f.title)+'"'+(chosen.has(f.id)?" checked":"")+'></label></div>').join("")||'<p class="muted search-none">No matches.</p>';
 if(found.length)box.innerHTML+='<div class="search-foot"><span>Check several items to run them together.</span><button type="button" class="btn small primary" id="search-run">Run selected</button></div>';
 const run=$("search-run");
 if(run)run.onclick=()=>{box.hidden=true;$("multi-play").click();};
 box.hidden=false;
}
$("search").addEventListener("input",searchUpdate);
$("search").addEventListener("change",()=>{});
document.addEventListener("change",e=>{
 if(e.target.closest("#search-results")&&e.target.checked){multi=true;updateMulti();}
});
$("search-form").addEventListener("submit",e=>{
 e.preventDefault();
 const first=$("search-results").querySelector("[data-search]");
 $("search-results").hidden=true;
 if(chosen.size)$("multi-play").click();
 else if(first)first.click();
});

$("copy-link").onclick=async()=>{
 const ids=activeLayers().map(l=>l.id),c=map.getCenter();
 const q=new URLSearchParams();
 if(ids.length)q.set("layer",ids.join(","));
 q.set("lat",c.lat.toFixed(4));q.set("lon",c.lng.toFixed(4));q.set("zoom",String(map.getZoom()));
 const url=location.origin+"/app/?"+q.toString();
 try{await navigator.clipboard.writeText(url);toast("Link copied.");}
 catch(e){history.replaceState(null,"",url);toast("The address bar now contains this map link.");}
};

/* ---------- Remove outbound links created by native tools ---------- */
const linkObserver=new MutationObserver(records=>{
 for(const r of records){
   if(r.type==="attributes"){
     if(r.target.matches&&r.target.matches("a[href]"))cleanAnchor(r.target);
     continue;
   }
   for(const n of r.addedNodes){
     if(n.nodeType!==1)continue;
     if(n.matches("a[href]"))cleanAnchor(n);
     if(n.querySelectorAll)n.querySelectorAll("a[href]").forEach(cleanAnchor);
     if(document.fullscreenElement&&n.parentElement===document.body&&getComputedStyle(n).position==="fixed"){
       n.setAttribute("data-sm-floating","");document.fullscreenElement.appendChild(n);
     }
   }
 }
});
function cleanAnchor(a){
 const h=a.getAttribute("href")||"";
 let external=/^(https?:)?\/\//i.test(h)||/^(mailto|tel):/i.test(h);
 if(external){
   try{const u=new URL(h,location.href);if(u.origin===location.origin){a.setAttribute("href",u.pathname+u.search+u.hash);return;}}catch(e){}
   a.removeAttribute("href");a.removeAttribute("target");a.setAttribute("aria-disabled","true");
 }
}
linkObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]});

/* ---------- Start ---------- */
renderDirectory();
const params=new URLSearchParams(location.search);
const initial=[];
for(const name of ["layer","layers","on"]){
 for(const token of (params.get(name)||"").split(",")){
   const l=C.resolve(token.trim());if(l&&!initial.includes(l))initial.push(l);
 }
}
if(params.has("lat")&&params.has("lon")&&valid(params.get("lat"),params.get("lon"))){
 map.setView([Number(params.get("lat")),Number(params.get("lon"))],Math.max(0,Math.min(19,Number(params.get("zoom"))||6)));
}
(async()=>{
 for(const l of initial)await setLayer(l,true);
 if(initial.length)scrollToMap();
 const tool=params.get("tool");
 if(tool)await openTool(tool);
})().catch(()=>{});
function startIdle(){engine().catch(()=>{});}
if(document.readyState==="complete")setTimeout(startIdle,300);
else window.addEventListener("load",()=>setTimeout(startIdle,300),{once:true});
setInterval(()=>{if(ready)sync();},1000);
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.sdr_mesh = function () {
   if (!ready || !window.GSCategoryNav) return null;
   var defs=C.groups.map(function(g){return {id:g[0],label:g[1]};});
   var items=C.layers.map(function(l){return {id:l.id,label:l.title,group:l.group,open:function(){play(l);}};});
   if(!defs.some(function(d){return d.id==="tools";}) && C.tools.length)defs.push({id:"tools",label:"SDR, HackRF and mesh tools"});
   C.tools.forEach(function(t){
     items.push({id:"tool:"+t.id,label:t.title,group:"tools",open:function(){openTool(t.id);}});
   });
   return window.GSCategoryNav.group(defs,items);
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.sdr_mesh = function () {
    if (!ready) return null;
    return {
      getMap: function () { return (typeof M !== "undefined" && M && M.map) ? M.map : null; },
      getGroups: function () {
        var byCat = new Map();
        (C.groups || []).forEach(function (g) {
          byCat.set(g[0], { id: g[0], name: g[1], layers: [] });
        });
        (C.layers || []).forEach(function (l) {
          var gid = l.group || "other";
          if (!byCat.has(gid)) byCat.set(gid, { id: gid, name: gid, layers: [] });
          byCat.get(gid).layers.push({
            id: l.id,
            name: l.title || l.id,
            color: l.color || "#38bdf8",
            count: typeof l.count === "number" ? l.count : 0,
            active: isOn(l)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) {
        var l = C.byId.get(id);
        if (l) setLayer(l, on);
      },
      clearAll: function () {
        sdrReferenceTool = null;
        (C.layers || []).forEach(function (l) {
          if (isOn(l)) setLayer(l, false);
        });
        sync(true);
      }
    };
  };
})();
