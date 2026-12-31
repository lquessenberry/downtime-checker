(function () {
"use strict";
const $ = id => document.getElementById(id);
const V = document.body.dataset.version;
const catalog = window.BF_CATALOG || [];
const byKey = new Map(catalog.map(l => [l.k,l]));
const REGIONS = ["North America","South America","Europe","Africa","Asia","Australia & Oceania"];
const regionViews = {
 "North America":[[8,-168],[72,-52]],
 "South America":[[-56,-92],[14,-34]],
 "Europe":[[34,-25],[71,45]],
 "Africa":[[-36,-20],[38,52]],
 "Asia":[[-11,25],[72,150]],
 "Australia & Oceania":[[-48,110],[0,180]]
};
const active = new Set(["bigfoot"]);
const data = new Map();
const loaded = {};
const loading = {};
let boardPins = [];
let grid = false;
let page = 1;
let zIndex = 2000;
const popups = new Map();

function clean(s) {
 return String(s == null ? "" : s).replace(/https?:\/\/\S+|www\.\S+/gi,"").trim();
}
function el(tag,cls,text) {
 const e=document.createElement(tag);
 if(cls)e.className=cls;
 if(text!=null)e.textContent=String(text);
 return e;
}
function button(text,cls,fn) {
 const b=el("button",cls,text);b.type="button";
 if(fn)b.addEventListener("click",fn);
 return b;
}
function svg(path) {
 const s=document.createElementNS("http://www.w3.org/2000/svg","svg");
 s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");
 const p=document.createElementNS("http://www.w3.org/2000/svg","path");
 p.setAttribute("d",path);s.appendChild(p);return s;
}
const FOOT="M8.2 3.2c1.2 0 1.8 1.3 1.8 2.6S9.3 8 8.2 8 6.5 7 6.5 5.7s.5-2.5 1.7-2.5zm4.3-.2c1.1 0 1.7 1.1 1.7 2.3s-.7 2.1-1.7 2.1-1.6-.9-1.6-2.1.5-2.3 1.6-2.3zm3.7 1.2c1 0 1.5 1 1.4 2s-.7 1.7-1.6 1.7-1.4-.8-1.3-1.8.6-1.9 1.5-1.9zM7.4 9.4c3.2-.8 8.8-.5 10.1 1.8 1.1 2-1.1 3.8-1.8 5.7-.7 2.2-1.5 4.6-4.4 4.6-3.2 0-4.1-2.5-4.4-4.8-.4-2.6-2.4-4.3-1.8-5.8.4-1 1.2-1.3 2.3-1.5z";
function imgPath(k){return "/bigfoot-web/img/"+k+".webp?v="+encodeURIComponent(V);}
function fmt(n){return Number(n||0).toLocaleString("en-US");}
async function getJSON(url,opts) {
 const r=await fetch(url,opts);
 if(!r.ok)throw new Error("Request failed ("+r.status+")");
 return r.json();
}
function local(name){return getJSON("/bigfoot-web/data/"+name+".json?v="+encodeURIComponent(V));}
function yearOf(s){const m=String(s||"").match(/\b(1[5-9]\d{2}|20\d{2})\b/);return m?Number(m[1]):0;}
function duration(sec){
 if(!sec)return "";
 if(sec<60)return sec+(sec===1?" second":" seconds");
 if(sec<3600)return Math.round(sec/60)+(Math.round(sec/60)===1?" minute":" minutes");
 return (sec/3600).toFixed(1).replace(/\.0$/,"")+" hours";
}
function countryName(c){
 if(!c)return "Location not specified";
 const map3={USA:"US",CAN:"CA",GBR:"GB",AUS:"AU",MEX:"MX",BRA:"BR",DEU:"DE",FRA:"FR",IND:"IN",ITA:"IT",ESP:"ES",NZL:"NZ",JPN:"JP",RUS:"RU",NLD:"NL",SWE:"SE",NOR:"NO",FIN:"FI",DNK:"DK",IRL:"IE",PRT:"PT",POL:"PL",CHE:"CH",AUT:"AT",BEL:"BE",ZAF:"ZA",ARG:"AR",CHL:"CL",COL:"CO",PER:"PE",CHN:"CN",PHL:"PH",IDN:"ID",MYS:"MY",SGP:"SG",THA:"TH",TUR:"TR",GRC:"GR",CZE:"CZ",HUN:"HU",ROU:"RO",UKR:"UA",ISR:"IL",KOR:"KR",PRI:"PR",CRI:"CR",ISL:"IS",ARE:"AE",ECU:"EC",PRY:"PY",EGY:"EG",KEN:"KE",JOR:"JO",CYP:"CY",JAM:"JM",VNM:"VN",MAR:"MA",BGR:"BG",NGA:"NG",BGD:"BD",CUB:"CU",DOM:"DO",HRV:"HR",BIH:"BA",DZA:"DZ",MKD:"MK",FJI:"FJ",BOL:"BO",PAK:"PK",URY:"UY",PSE:"PS",LKA:"LK",PAN:"PA",ARM:"AM",BLZ:"BZ",OMN:"OM"};
 try { if(map3[c] && window.Intl && Intl.DisplayNames)return new Intl.DisplayNames(["en"],{type:"region"}).of(map3[c]); }catch(e){}
 return c;
}
function pointRegion(lat,lon){
 if(lon>=-170&&lon<=-50&&lat>=7)return "North America";
 if(lon>=-92&&lon<=-30&&lat<13)return "South America";
 if(lon>=-25&&lon<40&&lat>=35)return "Europe";
 if(lon>=-20&&lon<52&&lat<35&&lat>=-36)return "Africa";
 if(lat< -10&&(lon>=110||lon<=-130))return "Australia & Oceania";
 if(lon>=40&&lon<=150)return "Asia";
 return "Other / Ocean";
}
function addItem(item){
 item.search=[item.title,item.place,item.area,item.date,item.category,item.id,item.note||"",item.region,byKey.get(item.k)?.title||"",item.cls?"Class "+item.cls:""].join(" ").toLowerCase();
 if(!data.has(item.k))data.set(item.k,[]);
 data.get(item.k).push(item);
}
function load(k){
 const group=k==="bigfoot"?"bigfoot":k==="ufo"?"ufo":"cryptids";
 if(loading[group])return loading[group];
 loading[group]=local(group).then(d=>{
  if(group==="bigfoot"){
   for(const r of d.rows){
    const place=d.places[r[3]]||"Location not specified";
    let area=place.includes(",")?place.split(",").pop().trim():place;
    let region="North America";
    if(r[0]==="BF3554"){region="Asia";area="Pakistan";}
    if(r[0]==="BF5362")area="Mexico";
    const type=d.types[r[4]];
    addItem({k:"bigfoot",id:r[0],lat:r[1],lon:r[2],place,area,region,category:type,cls:r[5],date:r[6],hasStory:!!r[7],note:r[8]||"",title:type+" · "+place});
   }
  }else if(group==="cryptids"){
   for(const p of d){
    let region=byKey.get(p.k).region;
    if(region==="Europe & Africa")region=/Tanzania|Mozambique|Kenya/.test(p.c)?"Africa":"Europe";
    if(region==="South & Central America")region=p.k==="crsisimite"?"North America":"South America";
    let area=p.c;
    if(p.c==="United States"){
     const parts=p.p.split(",").map(x=>x.trim());
     const last=parts[parts.length-1];
     if(usStates.has(last))area=last;
    }
    addItem({k:p.k,id:p.id,lat:p.lat,lon:p.lon,place:p.p+(p.c&&!p.p.includes(p.c)?", "+p.c:""),area,region,category:"Cryptid account",date:p.d,title:p.t,story:p.s,q:p.q});
   }
  }else{
   const regs=REGIONS.concat(["Other / Ocean"]);
   const names=d.countries.map(countryName);
   d.rows.forEach((r,i)=>{
    const area=names[r[5]];
    const shape=d.shapes[r[3]];
    addItem({k:"ufo",id:"UFO"+(i+1),lat:r[0],lon:r[1],place:area,area,region:regs[r[6]],category:"UFO report",date:r[2],title:shape+" UFO report",shape,duration:duration(r[4])});
   });
  }
  loaded[group]=true;
  refreshPlaces();
 }).catch(e=>{delete loading[group];throw e;});
 return loading[group];
}
const usStates=new Set("Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming".split("|"));

function refreshPlaces(){
 const sel=$("place-filter"),cur=sel.value;
 const set=new Set();
 for(const list of data.values())for(const p of list)if(p.area)set.add(p.area);
 sel.replaceChildren(new Option("All states & countries",""));
 Array.from(set).sort((a,b)=>a.localeCompare(b)).forEach(p=>sel.add(new Option(p,p)));
 sel.value=cur;
}

// Map
const wrap=$("map-wrap");
const map=L.map("leaflet-map",{zoomControl:false,attributionControl:false,worldCopyJump:true,minZoom:1,maxZoom:19,zoomSnap:.5});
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
 baseLayers.forEach(l=>map.removeLayer(l));
 baseName=name;const b=BASES[name];
 baseLayers=[L.tileLayer(b.url,{maxZoom:19,maxNativeZoom:b.max,keepBuffer:2})];
 if(b.labels)baseLayers.push(L.tileLayer(b.labels,{maxZoom:19,maxNativeZoom:b.max,opacity:.9}));
 baseLayers.forEach(l=>l.addTo(map));
 document.querySelectorAll("[data-base]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.base===name)));
 $("full-base-map").value=name;
 $("attribution").textContent=b.attr;
 wrap.dataset.base=name;
}
document.querySelectorAll("[data-base]").forEach(b=>b.addEventListener("click",()=>setBase(b.dataset.base)));
$("full-base-map").addEventListener("change",e=>setBase(e.target.value));
setBase("satellite");

const boardImage=new Image();
boardImage.src="/board-pin.png?v="+encodeURIComponent(V);
boardImage.onload=()=>requestDraw();

let canvas,ctx,frame=0,hitPoints=[],boardHits=[];
const Overlay=L.Layer.extend({
 onAdd(m){
  this._map=m;
  canvas=L.DomUtil.create("canvas","sighting-canvas",wrap);
  canvas.id="sighting-canvas";
  canvas.setAttribute("aria-hidden","true");
  ctx=canvas.getContext("2d");
  m.on("move zoom viewreset resize moveend zoomend",requestDraw);
  m.on("zoomanim",()=>{if(canvas)canvas.style.visibility="hidden";});
  m.on("zoomend",()=>{if(canvas)canvas.style.visibility="";requestDraw();});
  requestDraw();
 },
 onRemove(m){m.off("move zoom viewreset resize moveend zoomend",requestDraw);if(canvas)canvas.remove();}
});
new Overlay().addTo(map);

function requestDraw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
let visible=[];
function draw(){
 if(!canvas)return;
 const size=map.getSize(),W=size.x,H=size.y,dpr=window.devicePixelRatio||1;
 if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  canvas.style.width=W+"px";canvas.style.height=H+"px";
 }
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 const z=map.getZoom(),world=256*Math.pow(2,z);
 const center=map.project(map.getCenter(),z);
 const ox=center.x-W/2,oy=center.y-H/2;
 function screen(lat,lon){
  const p=map.project([Math.max(-85.0511,Math.min(85.0511,lat)),lon],z);
  let x=p.x-ox;
  x=((x+world/2-W/2)%world+world)%world-world/2+W/2;
  return [x,p.y-oy];
 }
 if(grid){
  const step=z<3?30:z<5?10:z<7?5:z<9?1:z<12?.2:.05;
  const b=map.getBounds();
  ctx.strokeStyle="rgba(255,255,255,.65)";ctx.lineWidth=1;
  ctx.font="600 11px system-ui,sans-serif";ctx.fillStyle="#fff";
  ctx.shadowColor="rgba(0,0,0,.9)";ctx.shadowBlur=3;
  const south=Math.max(-85,b.getSouth()),north=Math.min(85,b.getNorth());
  for(let lat=Math.ceil(south/step)*step;lat<=north+1e-8;lat+=step){
   const y=screen(lat,0)[1];
   ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();
   ctx.fillText(Math.abs(+lat.toFixed(2))+"°"+(lat<0?"S":"N"),8,y-4);
  }
  const left=ox,right=ox+W;
  for(let lon=Math.floor((left/world*360-180)/step)*step;lon<=right/world*360-180;lon+=step){
   const x=(lon+180)/360*world-ox;
   ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();
   const n=((lon+180)%360+360)%360-180;
   ctx.fillText(Math.abs(+n.toFixed(2))+"°"+(n<0?"W":"E"),x+4,H-34);
  }
  ctx.shadowBlur=0;
 }
 hitPoints=[];
 const radius=z<4?3.5:z<7?5:z<11?6.5:8;
 // Group by color to reduce canvas state changes.
 for(const l of catalog){
  if(!active.has(l.k))continue;
  ctx.beginPath();
  const rr=l.k==="bigfoot"||l.k==="ufo"?radius:Math.max(6,radius+1);
  for(const p of filteredByLayer.get(l.k)||[]){
   const s=screen(p.lat,p.lon),x=s[0],y=s[1];
   if(x< -12||y< -12||x>W+12||y>H+12)continue;
   ctx.moveTo(x+rr,y);ctx.arc(x,y,rr,0,Math.PI*2);
   hitPoints.push(x,y,p);
  }
  ctx.fillStyle=l.color;ctx.fill();
  ctx.lineWidth=1;ctx.strokeStyle="rgba(10,18,12,.85)";ctx.stroke();
 }
 boardHits=[];
 if(active.has("board")){
  for(const p of boardPins){
   if(p.lat==null||p.lon==null)continue;
   const s=screen(Number(p.lat),Number(p.lon));
   if(s[0]< -20||s[1]< -40||s[0]>W+20||s[1]>H+20)continue;
   if(boardImage.complete&&boardImage.naturalWidth)ctx.drawImage(boardImage,s[0]-9,s[1]-30,18,30);
   else{ctx.fillStyle="#59c3c3";ctx.fillRect(s[0]-7,s[1]-20,14,14);}
   boardHits.push({x:s[0],y:s[1]-15,p});
  }
 }
 canvas.dataset.count=String(hitPoints.length/3);
 canvas.dataset.grid=grid?"on":"off";
}
let filteredByLayer=new Map();

map.on("click",e=>{
 const x=e.containerPoint.x,y=e.containerPoint.y;
 let best=null,dist=Infinity;
 for(const h of boardHits){const d=Math.hypot(h.x-x,h.y-y);if(d<17&&d<dist){best={board:h.p};dist=d;}}
 if(!best){
  for(let i=0;i<hitPoints.length;i+=3){
   const d=Math.hypot(hitPoints[i]-x,hitPoints[i+1]-y);
   if(d<13&&d<dist){best={item:hitPoints[i+2]};dist=d;}
  }
 }
 if(pickSpot){
  const ll=e.latlng.wrap();const cb=pickSpot;pickSpot=null;wrap.classList.remove("picking");
  cb({lat:ll.lat,lon:ll.lng});return;
 }
 if(!best)return;
 if(best.board){leaveFullscreenForPopup();openTopic(best.board.id);return;}
 const nearby=[];
 for(let i=0;i<hitPoints.length;i+=3){
  if(Math.hypot(hitPoints[i]-x,hitPoints[i+1]-y)<9)nearby.push(hitPoints[i+2]);
 }
 if(nearby.length>1){
  const idx=nearby.indexOf(best.item);if(idx>0){nearby.splice(idx,1);nearby.unshift(best.item);}
 }
 openDetail(best.item,nearby.length>1?nearby.slice(0,30):null);
});

function homeView(){
 if(window.innerWidth<600)map.setView([39,-98],2,{animate:false});
 else map.fitBounds([[23,-128],[55,-65]],{animate:false,padding:[12,12]});
}
homeView();
$("zoom-in").onclick=()=>map.zoomIn();
$("zoom-out").onclick=()=>map.zoomOut();
$("zoom-reset").onclick=homeView;
$("zoom-world").onclick=()=>showWorld();
function showWorld(){
 const w=map.getSize().x;
 const z=Math.max(1,Math.floor(Math.log2(Math.max(256,w)/256)*2)/2);
 map.setView([15,0],z,{animate:false});
}
function setGrid(on){
 grid=!!on;
 [$("grid-toggle"),$("full-grid-toggle")].forEach(b=>b.setAttribute("aria-pressed",String(grid)));
 requestDraw();
}
$("grid-toggle").onclick=()=>setGrid(!grid);
$("full-grid-toggle").onclick=()=>setGrid(!grid);
setGrid(false);

// Full screen with a fixed-position fallback.
let full=false;
function nativeFull(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function syncFull(){
 wrap.classList.toggle("is-fullscreen",full);
 document.body.classList.toggle("map-fullscreen-open",full);
 $("map-full-bar").hidden=!full;
 [$("map-fullscreen"),$("map-fullscreen-tool")].forEach(b=>b.setAttribute("aria-pressed",String(full)));
 $("map-fullscreen-tool").textContent=full?"Exit full screen":"Full screen";
 if(full)wrap.appendChild($("popups"));else document.body.appendChild($("popups"));
 setTimeout(()=>{map.invalidateSize({pan:false});requestDraw();},30);
 setTimeout(()=>{map.invalidateSize({pan:false});requestDraw();},250);
}
function enterFull(){
 if(full)return;
 full=true;syncFull();
 const req=wrap.requestFullscreen||wrap.webkitRequestFullscreen;
 if(req){
  try{
   const result=req.call(wrap);
   if(result&&result.catch)result.catch(()=>{});
  }catch(e){/* The fixed full-viewport map remains available. */}
 }
}
function exitFull(){
 if(!full)return;
 full=false;syncFull();
 if(nativeFull()){
  try{const r=(document.exitFullscreen||document.webkitExitFullscreen).call(document);if(r&&r.catch)r.catch(()=>{});}catch(e){}
 }
}
function leaveFullscreenForPopup(){/* Popups are hosted inside the full-screen map. */}
function toggleFull(){full?exitFull():enterFull();}
$("map-fullscreen").onclick=toggleFull;
$("map-fullscreen-tool").onclick=toggleFull;
$("map-full-close").onclick=exitFull;
let wasNative=false;
function fullscreenChanged(){
 if(nativeFull()===wrap)wasNative=true;
 else if(wasNative){wasNative=false;if(full){full=false;syncFull();}}
}
document.addEventListener("fullscreenchange",fullscreenChanged);
document.addEventListener("webkitfullscreenchange",fullscreenChanged);
if(window.ResizeObserver)new ResizeObserver(()=>{map.invalidateSize({pan:false});requestDraw();}).observe(wrap);
window.addEventListener("resize",()=>{map.invalidateSize({pan:false});requestDraw();constrainPopups();});

// Floating windows
function closePopup(id){
 const p=popups.get(id);if(!p)return;
 p.node.remove();popups.delete(id);
 if(p.returnFocus&&document.contains(p.returnFocus)){try{p.returnFocus.focus({preventScroll:true});}catch(e){}}
}
function setRect(p,r){
 const host=$("popups").getBoundingClientRect();
 const W=host.width||window.innerWidth,H=host.height||window.innerHeight;
 r.w=Math.max(Math.min(280,W-8),Math.min(r.w,W-8));
 r.h=Math.max(Math.min(180,H-8),Math.min(r.h,H-8));
 r.x=Math.max(4,Math.min(r.x,W-r.w-4));
 r.y=Math.max(4,Math.min(r.y,H-r.h-4));
 p.rect=r;
 Object.assign(p.node.style,{left:r.x+"px",top:r.y+"px",width:r.w+"px",height:p.minimized?"auto":r.h+"px"});
}
function constrainPopups(){for(const p of popups.values())if(!p.full)setRect(p,{...p.rect});}
function makePopup(id,title,wide){
 const old=popups.get(id);
 let previous=old?{...old.rect}:null;
 if(old){old.node.remove();popups.delete(id);}
 const node=el("section","popup");node.id="popup-"+id;node.setAttribute("role","dialog");node.setAttribute("aria-label",title);
 const head=el("div","popup-head");
 const h=el("h2","popup-title",title);
 const controls=el("div","popup-controls");
 const body=el("div","popup-body");
 const p={node,head,h,body,minimized:false,full:false,rect:null,returnFocus:old?old.returnFocus:document.activeElement};
 function control(kind,label,text,fn){
  const b=button(text,"popup-ctl",e=>{e.stopPropagation();fn();});
  b.dataset.control=kind;b.setAttribute("aria-label",label);b.title=label;controls.appendChild(b);return b;
 }
 const min=control("minimize","Minimize window","—",()=>{
  p.minimized=!p.minimized;
  node.classList.toggle("is-minimized",p.minimized);
  min.textContent=p.minimized?"+":"—";
  min.setAttribute("aria-label",p.minimized?"Restore window":"Minimize window");
  min.title=min.getAttribute("aria-label");
  setRect(p,{...p.rect});
 });
 const fs=control("fullscreen","Full screen window","⛶",()=>{
  if(p.minimized)min.click();
  p.full=!p.full;node.classList.toggle("is-full",p.full);
  fs.setAttribute("aria-label",p.full?"Exit full screen window":"Full screen window");
  fs.title=fs.getAttribute("aria-label");
  fs.setAttribute("aria-pressed",String(p.full));
 });
 control("close","Close window","×",()=>closePopup(id));
 head.append(h,controls);node.append(head,body);
 ["n","s","e","w","ne","nw","se","sw"].forEach(dir=>{
  const handle=el("div","resize resize-"+dir);handle.dataset.resize=dir;
  handle.addEventListener("pointerdown",e=>startDrag(e,dir));
  node.appendChild(handle);
 });
 function startDrag(e,dir){
  if(e.button!==0||p.full)return;
  if(!dir&&e.target.closest("button"))return;
  e.preventDefault();
  const target=e.currentTarget,start={...p.rect},sx=e.clientX,sy=e.clientY;
  try{target.setPointerCapture(e.pointerId);}catch(err){}
  node.classList.add("dragging");
  function move(ev){
   const dx=ev.clientX-sx,dy=ev.clientY-sy;
   const r={...start};
   if(!dir){r.x=start.x+dx;r.y=start.y+dy;}
   else{
    const host=$("popups").getBoundingClientRect();
    const minW=Math.min(280,host.width-8),minH=Math.min(180,host.height-8);
    if(dir.includes("e"))r.w=Math.max(minW,Math.min(host.width-4-start.x,start.w+dx));
    if(dir.includes("s"))r.h=Math.max(minH,Math.min(host.height-4-start.y,start.h+dy));
    if(dir.includes("w")){const right=start.x+start.w;r.x=Math.max(4,Math.min(right-minW,start.x+dx));r.w=right-r.x;}
    if(dir.includes("n")){const bottom=start.y+start.h;r.y=Math.max(4,Math.min(bottom-minH,start.y+dy));r.h=bottom-r.y;}
   }
   setRect(p,r);
  }
  function end(){
   target.removeEventListener("pointermove",move);target.removeEventListener("pointerup",end);target.removeEventListener("pointercancel",end);
   node.classList.remove("dragging");
  }
  target.addEventListener("pointermove",move);target.addEventListener("pointerup",end);target.addEventListener("pointercancel",end);
 }
 head.addEventListener("pointerdown",e=>startDrag(e,null));
 node.addEventListener("pointerdown",()=>{node.style.zIndex=String(++zIndex);});
 node.style.zIndex=String(++zIndex);
 $("popups").appendChild(node);popups.set(id,p);
 const host=$("popups").getBoundingClientRect();
 const W=host.width||innerWidth,H=host.height||innerHeight;
 const w=Math.min(wide?760:500,W-24),height=Math.min(wide?720:650,H-32);
 setRect(p,previous||{x:wide?(W-w)/2:W-w-24,y:Math.max(12,(H-height)/2),w,h:height});
 return p;
}
document.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return;
 if(pickSpot){pickSpot=null;wrap.classList.remove("picking");return;}
 if(popups.size){
  const top=Array.from(popups.entries()).sort((a,b)=>Number(b[1].node.style.zIndex)-Number(a[1].node.style.zIndex))[0];
  closePopup(top[0]);return;
 }
 if(full)exitFull();
});

// Story details
const storyCache=new Map();
function story(id){
 const n=parseInt(String(id).replace(/\D+/g,""),10);
 const chunk=Math.floor(n/100);
 if(!storyCache.has(chunk)){
  storyCache.set(chunk,getJSON("/layers-data/bigfoot-stories/s"+chunk+".json?v="+encodeURIComponent(V)).catch(e=>{storyCache.delete(chunk);throw e;}));
 }
 return storyCache.get(chunk).then(d=>d[id]&&d[id][0]?clean(d[id][0]):"");
}
function bigfootPresentation(k){
 const l=byKey.get(k);if(!l)return null;
 return {id:"cat-"+k,title:l.title,fallback:function(){return {title:l.title,desc:l.desc||"",image:imgPath(k),location:l.region||"",globeUrl:globeUrl(k)};}};
}
function globeUrl(k){
 return "/app/globe/?splash=0&welcome=0&layer="+encodeURIComponent(k)+"&on="+encodeURIComponent(k);
}
function openDetail(item,nearby){
 const l=byKey.get(item.k);
 const p=makePopup("detail",item.title);
 const im=el("img","detail-image");im.src=imgPath(item.k);im.alt="Illustration: "+l.title;im.width=960;im.height=600;
 p.body.appendChild(im);
 const dl=el("dl","details");
 function detail(k,v){if(v){dl.append(el("dt",null,k),el("dd",null,v));}}
 detail("Collection",l.title);
 detail("Location",item.place);
 detail("Date",item.date||"Unknown");
 detail("Category",item.category);
 if(item.cls)detail("Classification",{A:"Class A: a clear sighting",B:"Class B: heard, or seen unclearly",C:"Class C: a second-hand report"}[item.cls]);
 detail("Duration",item.duration);
 detail("Coordinates",item.lat.toFixed(4)+", "+item.lon.toFixed(4));
 p.body.appendChild(dl);
 const text=el("p","story",item.story||item.note||"No written account is available for this report.");
 p.body.appendChild(text);
 if(item.k==="bigfoot"&&item.hasStory){
  text.textContent="Loading the account…";
  story(item.id).then(s=>{text.textContent=s||item.note||"No written account is available for this report.";}).catch(()=>{text.textContent=item.note||"The account could not be loaded. Close this window and try again.";});
 }
 p.body.appendChild(el("p","muted small-text",(item.k==="ufo"?"City-level location":item.q||"Location approximate")+" · Report "+item.id+". This is a reported account, not a confirmed sighting."));
 const actions=el("div","popup-actions");
 actions.appendChild(button("Center map here","btn",()=>{map.setView([item.lat,item.lon],Math.max(map.getZoom(),9),{animate:false});if(!full)$("workspace").scrollIntoView({behavior:"smooth",block:"start"});}));
 const a=el("a","btn primary","Open in 3D");
 a.href=globeUrl(item.k)+"&lat="+item.lat+"&lon="+item.lon+"&z=150000";
 actions.appendChild(a);
 if(window.GSLaunchPresentation)actions.appendChild(window.GSLaunchPresentation.create({
   id:"cat-"+item.k,title:item.title,itemFirst:true,
   fallback:function(){return {title:item.title,desc:text.textContent||item.story||item.note||"",date:item.date||"",location:item.place||"",categoryLabel:l.title,image:imgPath(item.k),lat:Number(item.lat),lon:Number(item.lon),zoom:8,globeUrl:a.getAttribute("href")};}
 }));
 actions.appendChild(button("Discuss this location","btn",()=>newTopic({lat:item.lat,lon:item.lon})));
 p.body.appendChild(actions);
 if(nearby&&nearby.length>1){
  const box=el("div","nearby");box.appendChild(el("h3",null,"Other reports at this spot"));
  nearby.filter(n=>n!==item).forEach(n=>box.appendChild(button(n.title+(n.date?" — "+n.date:""),"nearby-row",()=>openDetail(n,nearby))));
  p.body.appendChild(box);
 }
}

// Filtering and rendering
const regionSel=$("region");
regionSel.add(new Option("Whole world",""));
REGIONS.forEach(r=>regionSel.add(new Option(r,r)));

function filters(){
 return {q:$("search").value.trim().toLowerCase(),region:regionSel.value,area:$("place-filter").value,cat:$("category").value};
}
function matches(p,f,l){
 if(f.region&&p.region!==f.region)return false;
 if(f.area&&p.area!==f.area)return false;
 if(f.cat){
  if(f.cat.startsWith("class:")){if(p.cls!==f.cat.slice(6))return false;}
  else if(p.category!==f.cat)return false;
 }
 if(f.q){
  const terms=f.q.split(/\s+/);
  for(const t of terms){
   if(!p.search.includes(t)&&!(p.story&&p.story.toLowerCase().includes(t)))return false;
  }
 }
 return true;
}
const cards=new Map();
function buildCards(){
 for(const l of catalog){
  const card=el("article","card");card.dataset.layer=l.k;
  const pic=button("","card-image",()=>play(l.k));
  pic.setAttribute("aria-label","Play "+l.title+" in 2D");
  const im=el("img");im.src=imgPath(l.k);im.alt="Illustration: "+l.title;im.width=960;im.height=600;im.loading="lazy";im.decoding="async";
  pic.appendChild(im);
  const body=el("div","card-body");
  const heading=el("div","card-heading");
  const toggle=button("","layer-toggle",()=>setLayer(l.k,!active.has(l.k)));
  toggle.setAttribute("aria-label","Toggle "+l.title+" on map");toggle.title="Show or hide on map";
  toggle.setAttribute("aria-pressed","false");
  toggle.appendChild(svg(l.k==="ufo"?"M3 12c0-2 4-3 6-3 1-4 5-4 6 0 2 0 6 1 6 3s-4 3-9 3-9-1-9-3zm3 5-2 3m13-3 2 3m-9-3v3":FOOT));
  const h=el("h3",null,l.title);
  heading.append(toggle,h);
  const meta=el("p","card-meta",l.region+" · "+fmt(l.count)+(l.count===1?" report":" reports"));
  const desc=el("p","card-desc",l.desc);
  const foot=el("div","card-footer");
  const playBtn=button("Play in 2D","btn primary",()=>play(l.k));
  const three=el("a","btn","Open in 3D");three.href=globeUrl(l.k);
  foot.append(playBtn,three);
 if(window.GSLaunchPresentation)foot.appendChild(window.GSLaunchPresentation.create(bigfootPresentation(l.k)));
  body.append(heading,meta,desc,foot);card.append(pic,body);
  $("cards").appendChild(card);cards.set(l.k,{card,toggle,meta});
 }
}
function update(){
 const f=filters();
 filteredByLayer=new Map();
 visible=[];
 let shownCards=0;
 for(const l of catalog){
  const list=data.get(l.k)||[];
  const filtered=list.filter(p=>matches(p,f,l));
  filteredByLayer.set(l.k,filtered);
  if(active.has(l.k))for(const p of filtered)visible.push(p);
  const c=cards.get(l.k);
  const hasFilter=!!(f.q||f.region||f.area||f.cat);
  let show=true;
  if(hasFilter){
   if(data.has(l.k))show=filtered.length>0;
   else show=false;
   if(f.q&&!f.region&&!f.area&&!f.cat&&(l.title+" "+l.desc+" "+l.region).toLowerCase().includes(f.q))show=true;
  }
  c.card.hidden=!show;if(show)shownCards++;
  c.card.classList.toggle("active",active.has(l.k));
  c.toggle.setAttribute("aria-pressed",String(active.has(l.k)));
  c.meta.textContent=l.region+" · "+fmt(hasFilter?filtered.length:l.count)+((hasFilter?filtered.length:l.count)===1?" report":" reports")+(hasFilter?" matching":"");
 }
 $("cards-empty").hidden=shownCards>0;
 $("catalog-count").textContent=shownCards+" of "+catalog.length+" collections";
 const legend=$("legend");legend.replaceChildren();
 for(const l of catalog)if(active.has(l.k)){
  const b=button("","legend-item",()=>setLayer(l.k,false));
  b.title="Hide "+l.title;b.setAttribute("aria-label","Hide "+l.title);
  const dot=el("i");dot.style.background=l.color;
  b.append(dot,el("span",null,l.title),el("span","legend-x","×"));
  legend.appendChild(b);
 }
 if(active.has("board")){
  const b=button("","legend-item",()=>setLayer("board",false));
  const dot=el("i");dot.style.background="#59c3c3";b.append(dot,el("span",null,"Discussion Board"),el("span","legend-x","×"));legend.appendChild(b);
 }
 if(!legend.children.length)legend.appendChild(el("span","muted","Choose a collection below to show reports on the map."));
 $("feed-pins").setAttribute("aria-pressed",String(active.has("board")));
 $("map-status").textContent=fmt(visible.length)+(visible.length===1?" report":" reports")+" · Select a pin for details";
 const keys=Array.from(active);
 if(window.GSLaunchPresentation){
   let box=document.getElementById("gs-bigfoot-layer-presentations");
   if(!box){box=document.createElement("div");box.id="gs-bigfoot-layer-presentations";box.className="gs-launch-layer-list";const bottom=legend.parentElement;bottom.insertAdjacentElement("afterend",box);}
   const shown=keys.filter(k=>byKey.has(k));
   const signature=shown.join("|");
   if(box.dataset.signature!==signature){
     box.dataset.signature=signature;box.replaceChildren();
     shown.forEach(k=>{const btn=window.GSLaunchPresentation.create(bigfootPresentation(k));if(shown.length>1)btn.querySelector("span").textContent="Launch Presentation · "+byKey.get(k).title;box.appendChild(btn);});
   }
   box.hidden=!shown.length;
 }
 if(window.GSActiveChips){
   const onKeys=keys.filter(k=>byKey.has(k));
   window.GSActiveChips.update({anchor:"#workspace .workspace-body",
    items:onKeys.map(k=>({id:k,name:byKey.get(k).title})),
    off:k=>setLayer(k,false),
    clear:()=>{active.clear();page=1;update();}});
 }
 $("open-globe").href=keys.length?"/app/globe/?splash=0&welcome=0&layer="+encodeURIComponent(keys[0])+"&on="+encodeURIComponent(keys.join(",")):"/app/globe/";
 renderReports();requestDraw();
}
function renderReports(){
 const scope=$("report-scope").value;
 let list=visible;
 if(scope==="all"){list=[];for(const arr of filteredByLayer.values())for(const p of arr)list.push(p);}
 const sort=$("report-sort").value;
 if(sort!=="default"){
  list=list.slice();
  if(sort==="place")list.sort((a,b)=>a.place.localeCompare(b.place));
  else if(sort==="newest")list.sort((a,b)=>(yearOf(b.date)||-1)-(yearOf(a.date)||-1));
  else if(sort==="oldest")list.sort((a,b)=>(yearOf(a.date)||9999)-(yearOf(b.date)||9999));
 }
 const per=12,pages=Math.max(1,Math.ceil(list.length/per));
 page=Math.max(1,Math.min(page,pages));
 const gridEl=$("report-grid");gridEl.replaceChildren();
 for(const p of list.slice((page-1)*per,page*per)){
  const b=button("","report",()=>openDetail(p));
  const l=byKey.get(p.k);
  b.appendChild(el("span","report-kind",l.title));
  b.appendChild(el("strong",null,p.k==="bigfoot"?p.place:p.title));
  b.appendChild(el("span","report-meta",[p.k==="bigfoot"?p.category:p.place,p.date].filter(Boolean).join(" · ")));
  gridEl.appendChild(b);
 }
 if(!list.length)gridEl.appendChild(el("p","empty","No reports match. Try another search or reset the filters."));
 $("reports-status").textContent=fmt(list.length)+(list.length===1?" report":" reports")+" found. Select a report to read the details.";
 $("page-label").textContent="Page "+fmt(page)+" of "+fmt(pages);
 $("prev-page").disabled=page<=1;$("next-page").disabled=page>=pages;
}
async function ensure(keys){
 try{await Promise.all(keys.filter(k=>byKey.has(k)).map(load));}
 catch(e){$("map-status").textContent="Some reports could not be loaded. Turn the collection off and on to retry.";throw e;}
}
async function setLayer(k,on){
 if(k!=="board"&&!byKey.has(k))return;
 if(on)active.add(k);else active.delete(k);
 page=1;update();
 if(on&&k==="board")await loadBoardPins();
 else if(on){try{await ensure([k]);}catch(e){}update();}
}
async function play(k){
 if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();
 active.add(k);
 // A collection chosen directly should remain visible even if another collection's filters excluded it.
 const f=filters();
 if(f.q||f.region||f.area||f.cat){
  try{await ensure([k]);}catch(e){}
  if(!(data.get(k)||[]).some(p=>matches(p,f)))resetFilterValues();
 }
 page=1;update();
 $("workspace").scrollIntoView({behavior:"smooth",block:"start"});
 try{await ensure([k]);}catch(e){}
 update();
 // Bring the chosen collection into view when all of its points are off screen.
 const pts=(filteredByLayer.get(k)||[]).filter(p=>p&&p.lat!=null&&p.lon!=null&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lon)));
 if(pts.length&&active.has(k)){
  map.invalidateSize({pan:false});
  const size=map.getSize();
  const shown=pts.some(p=>{const q=map.latLngToContainerPoint([Number(p.lat),Number(p.lon)]);return q.x>=0&&q.y>=0&&q.x<=size.x&&q.y<=size.y;});
  if(!shown){
   const bounds=L.latLngBounds(pts.map(p=>[Number(p.lat),Number(p.lon)]));
   map.fitBounds(bounds.pad(.2),{maxZoom:6,animate:false});
  }
 }
}
function resetFilterValues(){
 $("search").value="";regionSel.value="";$("place-filter").value="";$("category").value="";
}
let searchTimer=0;
async function filterChanged(move){
 page=1;
 const f=filters();
 update();
 if(f.q||f.region||f.area||f.cat||$("report-scope").value==="all"){
  try{await ensure(["bigfoot","crbigfoot","ufo"]);}catch(e){}
  update();
 }
 if(move){
  if(f.region&&regionViews[f.region])map.fitBounds(regionViews[f.region],{animate:false,padding:[15,15]});
  else if(!f.region)homeView();
 }
}
$("search").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>filterChanged(false),160);});
regionSel.addEventListener("change",()=>filterChanged(true));
$("place-filter").addEventListener("change",()=>filterChanged(false));
$("category").addEventListener("change",()=>filterChanged(false));
$("reset-filters").onclick=()=>{resetFilterValues();page=1;update();};
$("report-scope").onchange=()=>filterChanged(false);
$("report-sort").onchange=()=>{page=1;renderReports();};
$("prev-page").onclick=()=>{page--;renderReports();$("reports").scrollIntoView({block:"start"});};
$("next-page").onclick=()=>{page++;renderReports();$("reports").scrollIntoView({block:"start"});};
$("clear-layers").onclick=()=>{active.clear();page=1;update();};
$("show-cryptids").onclick=async()=>{
 active.clear();catalog.filter(l=>l.k.startsWith("cr")).forEach(l=>active.add(l.k));
 page=1;update();try{await ensure(["crbigfoot"]);}catch(e){}update();
};

// Discussion board: same API and device identity as the 3D globe.
let pickSpot=null,feedSignature="",boardBusy=false;
function store(k,v){try{if(v===undefined)return localStorage.getItem(k)||"";localStorage.setItem(k,v);}catch(e){return "";}}
function device(){
 let d=store("ngb-device");
 if(!/^[a-f0-9]{16,40}$/.test(d)){
  const a=new Uint8Array(12);crypto.getRandomValues(a);
  d=Array.from(a,b=>b.toString(16).padStart(2,"0")).join("");store("ngb-device",d);
 }
 return d;
}
async function boardAPI(path,body){
 const opts={cache:"no-store",headers:{Accept:"application/json"}};
 if(body){opts.method="POST";opts.headers["Content-Type"]="application/json";opts.body=JSON.stringify(body);}
 const r=await fetch("/api/board"+path,opts);
 let j;try{j=await r.json();}catch(e){throw new Error("The discussion board is not reachable right now.");}
 if(!r.ok||!j.ok)throw new Error(clean(j.error)||"The discussion board is not reachable right now.");
 return j;
}
function ago(ts){
 const s=Math.max(0,Date.now()/1000-Number(ts||0));
 if(s<60)return "just now";
 if(s<3600)return Math.floor(s/60)+" min ago";
 if(s<86400)return Math.floor(s/3600)+" h ago";
 if(s<604800)return Math.floor(s/86400)+" d ago";
 return new Date(Number(ts)*1000).toLocaleDateString();
}
function topicRow(t,compact){
 const b=button("",compact?"feed-item":"topic-item",()=>openTopic(t.id));
 b.appendChild(el("strong",null,clean(t.title)));
 if(t.excerpt)b.appendChild(el("span","feed-excerpt",clean(t.excerpt)));
 b.appendChild(el("span","feed-meta",clean(t.author)+" · "+ago(t.active||t.created)+" · "+fmt(t.comments)+(Number(t.comments)===1?" comment":" comments")));
 return b;
}
async function refreshFeed(){
 if(boardBusy)return;
 boardBusy=true;
 try{
  const j=await boardAPI("/topics?page=1");
  const topics=(j.topics||[]).slice().sort((a,b)=>(b.active||b.created)-(a.active||a.created));
  const sig=JSON.stringify(topics.slice(0,12).map(t=>[t.id,t.active,t.comments,t.title]));
  if(sig!==feedSignature){
   feedSignature=sig;
   const list=$("feed-list");list.replaceChildren();
   topics.slice(0,12).forEach(t=>list.appendChild(topicRow(t,true)));
   if(!topics.length)list.appendChild(el("p","muted","No discussions yet. Start the first conversation."));
  }
  $("feed-live").classList.add("online");$("feed-live").lastElementChild.textContent="Live";
 }catch(e){
  $("feed-live").classList.remove("online");$("feed-live").lastElementChild.textContent="Reconnecting";
  if(!feedSignature)$("feed-list").replaceChildren(el("p","muted","Discussions could not be loaded. Retrying automatically…"));
 }finally{boardBusy=false;}
}
async function loadBoardPins(){
 try{const j=await boardAPI("/pins");boardPins=j.pins||[];requestDraw();}
 catch(e){$("map-status").textContent="Discussion pins could not be loaded. Try again.";}
}
function boardPopup(){
 const old=popups.get("board");
 if(old){
  old.body.replaceChildren();
  if(old.minimized)old.node.querySelector('[data-control="minimize"]').click();
  old.node.style.zIndex=String(++zIndex);
  return old;
 }
 return makePopup("board","Discussion Board",true);
}
function boardNav(p){
 const nav=el("div","board-nav");
 nav.append(button("All discussions","btn small",()=>openBoard(1)),button("Start a new topic","btn small primary",()=>newTopic(null)));
 p.body.appendChild(nav);
}
async function openBoard(pg){
 pg=pg||1;
 const p=boardPopup();boardNav(p);
 const content=el("div");content.appendChild(el("p","muted","Loading discussions…"));p.body.appendChild(content);
 try{
  const j=await boardAPI("/topics?page="+pg);
  if(!content.isConnected)return;
  content.replaceChildren();
  (j.topics||[]).forEach(t=>content.appendChild(topicRow(t,false)));
  if(!(j.topics||[]).length)content.appendChild(el("p","muted","No discussions yet."));
  const pages=Math.max(1,Math.ceil((j.total||0)/(j.per||30)));
  const nav=el("div","pagination");
  const prev=button("Previous","btn small",()=>openBoard(pg-1));prev.disabled=pg<=1;
  const next=button("Next","btn small",()=>openBoard(pg+1));next.disabled=pg>=pages;
  nav.append(prev,el("span",null,"Page "+pg+" of "+pages),next);content.appendChild(nav);
 }catch(e){content.replaceChildren(el("p","error",e.message),button("Try again","btn",()=>openBoard(pg)));}
}
function field(form,label,input){
 const w=el("label","form-field");w.append(el("span",null,label),input);form.appendChild(w);return input;
}
function input(type,max,value){
 const i=el("input");i.type=type;i.maxLength=max;i.value=value||"";return i;
}
function postForm(content,j,topic,spot){
 const form=el("form","post-form");
 form.appendChild(el("h3",null,topic?"Join the discussion":"Start a new topic"));
 const name=field(form,"Display name",input("text",24,store("ngb-name")));name.required=true;name.minLength=2;name.autocomplete="nickname";
 let title=null;
 if(!topic){title=field(form,"Title",input("text",100));title.required=true;title.minLength=3;}
 const ta=el("textarea");ta.rows=topic?3:6;ta.maxLength=topic?1500:3000;ta.required=true;
 field(form,topic?"Comment":"Message",ta);
 let cur=spot||null;
 if(!topic){
  const loc=el("div","post-location");
  const label=el("span","muted");
  const pick=button("Pin a location on the map","btn small",()=>{
   pickSpot=s=>{cur=s;paint();const p=popups.get("board");if(p&&p.minimized)p.node.querySelector('[data-control="minimize"]').click();};
   const p=popups.get("board");if(p&&!p.minimized)p.node.querySelector('[data-control="minimize"]').click();
   $("map-status").textContent="Select a spot on the map to pin your discussion.";
   if(!full)$("workspace").scrollIntoView({behavior:"smooth",block:"start"});
  });
  const remove=button("Remove pin","btn small",()=>{cur=null;paint();});
  function paint(){label.textContent=cur?"Pinned at "+cur.lat.toFixed(4)+", "+cur.lon.toFixed(4):"No map pin (optional).";remove.hidden=!cur;}
  loc.append(label,pick,remove);form.appendChild(loc);paint();
 }
 const hp=el("label","hp");hp.setAttribute("aria-hidden","true");
 const hi=input("text",100);hi.name="website";hi.tabIndex=-1;hi.autocomplete="off";hp.append("Website",hi);form.appendChild(hp);
 const err=el("p","error");err.setAttribute("role","alert");form.appendChild(err);
 const submit=el("button","btn primary",topic?"Post comment":"Post topic");submit.type="submit";form.appendChild(submit);
 let token=j.form,opened=Date.now();
 form.addEventListener("submit",async e=>{
  e.preventDefault();err.textContent="";
  const n=name.value.trim(),body=ta.value.trim();
  if(n.length<2||n.length>24||!/^[\p{L}\p{N} ._'-]+$/u.test(n)){err.textContent="Use a display name of 2–24 letters, numbers, spaces, dots, dashes or apostrophes.";return;}
  if(!body){err.textContent="Write a message first.";return;}
  if(title&&title.value.trim().length<3){err.textContent="Give the topic a title of at least 3 characters.";return;}
  submit.disabled=true;
  try{
   if(!token){const fresh=await boardAPI("/topics?page=1");token=fresh.form;opened=Date.now();throw new Error("The form is ready. Please submit again in a moment.");}
   const payload={name:n,device:device(),body,form:token,opened:Date.now()-opened,website:hi.value};
   if(topic){await boardAPI("/topics/"+topic.id+"/comments",payload);store("ngb-name",n);openTopic(topic.id);}
   else{
    payload.title=title.value.trim();
    if(cur){payload.lat=+cur.lat.toFixed(5);payload.lon=+cur.lon.toFixed(5);}
    const result=await boardAPI("/topics",payload);store("ngb-name",n);openTopic(result.topic.id);
    if(active.has("board"))loadBoardPins();
   }
   refreshFeed();
  }catch(ex){err.textContent=ex.message;submit.disabled=false;}
 });
 content.appendChild(form);
}
async function openTopic(id){
 const p=boardPopup();boardNav(p);
 const content=el("div");content.appendChild(el("p","muted","Loading discussion…"));p.body.appendChild(content);
 try{
  const j=await boardAPI("/topics/"+encodeURIComponent(id));
  if(!content.isConnected)return;
  const t=j.topic;content.replaceChildren();
  content.append(el("h3","topic-title",clean(t.title)),el("p","feed-meta",clean(t.author)+" · "+ago(t.created)),el("p","post-text",clean(t.body)));
  const actions=el("div","popup-actions");
  if(t.lat!=null&&t.lon!=null)actions.appendChild(button("Show location on map","btn small",()=>{
   closePopup("board");map.setView([Number(t.lat),Number(t.lon)],8,{animate:false});
   if(!active.has("board"))setLayer("board",true);
   if(!full)$("workspace").scrollIntoView({behavior:"smooth",block:"start"});
  }));
  actions.appendChild(reportButton("topic",t.id));content.appendChild(actions);
  const comments=j.comments||[];
  content.appendChild(el("h3",null,comments.length+(comments.length===1?" comment":" comments")));
  comments.forEach(c=>{
   const box=el("div","comment");
   box.append(el("p","feed-meta",clean(c.author)+" · "+ago(c.created)),el("p","post-text",clean(c.body)),reportButton("comment",c.id));
   content.appendChild(box);
  });
  postForm(content,j,t,null);
 }catch(e){content.replaceChildren(el("p","error",e.message),button("Try again","btn",()=>openTopic(id)));}
}
function reportButton(kind,id){
 const b=button("Report","report-link",async()=>{
  if(!window.confirm("Report this "+kind+" to the moderator?"))return;
  b.disabled=true;
  try{await boardAPI("/report",{kind,id});b.textContent="Reported";}
  catch(e){b.disabled=false;b.textContent="Report failed — try again";}
 });
 return b;
}
async function newTopic(spot){
 const p=boardPopup();boardNav(p);
 const content=el("div");content.appendChild(el("p","muted","Loading…"));p.body.appendChild(content);
 try{
  const j=await boardAPI("/topics?page=1");
  if(!content.isConnected)return;
  content.replaceChildren();postForm(content,j,null,spot);
 }catch(e){content.replaceChildren(el("p","error",e.message));}
}
$("header-board").onclick=()=>openBoard(1);
$("feed-open").onclick=()=>openBoard(1);
$("feed-join").onclick=()=>newTopic(null);
$("feed-pins").onclick=()=>setLayer("board",!active.has("board"));

// Keep every link on this site.
function sanitizeLinks(root){
 (root.querySelectorAll?root.querySelectorAll("a[href]"):[]).forEach(a=>{
  const href=a.getAttribute("href")||"";
  try{
   const u=new URL(href,location.href);
   if(u.origin!==location.origin){a.removeAttribute("href");}
  }catch(e){a.removeAttribute("href");}
 });
}
new MutationObserver(ms=>{
 for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){
  if(n.matches("a[href]"))sanitizeLinks(n.parentNode||document);
  else sanitizeLinks(n);
 }
}).observe(document.body,{childList:true,subtree:true});
sanitizeLinks(document);

// Initial state, including links from the landing page.
buildCards();
const total=catalog.reduce((s,l)=>s+l.count,0);
[[fmt(byKey.get("bigfoot").count),"Bigfoot reports"],[String(catalog.filter(l=>l.k.startsWith("cr")).length),"Cryptid collections"],[fmt(total),"Total reports"]].forEach(([n,t])=>{
 const s=el("div","stat");s.append(el("strong",null,n),el("span",null,t));$("stats").appendChild(s);
});
const q=new URLSearchParams(location.search);
const requested=(q.get("on")||q.get("layer")||q.get("layers")||"").split(",").map(s=>s.trim()).filter(k=>byKey.has(k)||k==="board");
if(requested.length){active.clear();requested.forEach(k=>active.add(k));}
if(q.has("lat")&&q.has("lon")&&Number.isFinite(Number(q.get("lat")))&&Number.isFinite(Number(q.get("lon")))){
 const z=Number(q.get("z"));
 const zoom=z>100?Math.max(1,Math.min(19,Math.log2(40000000/z))):z;
 map.setView([Number(q.get("lat")),Number(q.get("lon"))],Number.isFinite(zoom)&&zoom>0?zoom:5,{animate:false});
}
update();
const initial=Array.from(new Set(["bigfoot","crbigfoot",...Array.from(active)]));
ensure(initial).catch(()=>{}).then(()=>{
 update();document.body.dataset.ready="true";
 if(active.has("board")){loadBoardPins();if(requested.includes("board"))openBoard(1);}
});
refreshFeed();
setInterval(()=>{if(!document.hidden){refreshFeed();if(active.has("board"))loadBoardPins();}},15000);

window.BigfootWeb={
 map,active,data,load:ensure,setLayer,play,openDetail,
 state:()=>({active:Array.from(active),visible:visible.length,drawn:canvas?Number(canvas.dataset.count||0):0,grid,base:baseName,fullscreen:full})
};
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.globalbigfootsightings = function () {
   if (!window.GSCategoryNav || !catalog.length) return null;
   var defs=[];
   catalog.forEach(function(l){
     var c=l.category || "uncategorized";
     if(!defs.some(function(d){return d.id===c;}))defs.push({id:c,label:l.category || "Uncategorized"});
   });
   var items=catalog.map(function(l){
     return {id:l.k,label:l.title,group:l.category || "uncategorized",open:function(){play(l.k);}};
   });
   defs.push({id:"community-discussion",label:"Discussion Board"});
   items.push({id:"board",label:"Discussion Board",group:"community-discussion",open:function(){openBoard(1);}});
   return window.GSCategoryNav.group(defs,items);
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.globalbigfootsightings = function () {
    if (!catalog.length) return null;
    return {
      getMap: function () { return map; },
      getGroups: function () {
        var byCat = new Map();
        catalog.forEach(function (l) {
          var cid = l.category || "uncategorized";
          if (!byCat.has(cid)) byCat.set(cid, { id: cid, name: l.category || "Uncategorized", layers: [] });
          var pts = filteredByLayer.get(l.k);
          byCat.get(cid).layers.push({
            id: l.k,
            name: l.title,
            color: l.color || "#f97316",
            count: Array.isArray(pts) ? pts.length : (typeof l.count === "number" ? l.count : 0),
            active: active.has(l.k)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) { setLayer(id, on); },
      clearAll: function () { active.clear(); page = 1; update(); },
      getPins: function () {
        var out = [];
        active.forEach(function (k) {
          var l = byKey.get(k);
          var col = (l && l.color) || "#f97316";
          var pts = filteredByLayer.get(k) || [];
          for (var i = 0; i < pts.length && out.length < 3000; i++) {
            var p = pts[i];
            if (p && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon))) {
              out.push({
                lat: Number(p.lat),
                lon: Number(p.lon),
                color: col,
                label: String(p.place || p.title || (l && l.title) || k),
                onClick: function () { openDetail(p); }
              });
            }
          }
        });
        return out;
      }
    };
  };
})();
