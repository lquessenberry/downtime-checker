/* globalwarhistory.app Website View — 2D only. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const V = document.body.dataset.version || "";
  const ROOT = "/globalwarhistory-web/";
  const PAGE = 24;
  const CATS = [
    ["all","All"],
    ["us","United States Wars & Battles"],
    ["major","Major Conflicts & Campaigns"],
    ["naval","Naval & Air"],
    ["sieges","Sieges & Turning Points"],
    ["commanders","Commanders & Treaties"],
    ["innovations","Military Innovations"],
    ["disarmament","Civilian Disarmament & Authoritarian Regimes"],
    ["khazar","Disputed Viewpoints / Khazar Studies"],
    ["atrocities","Atrocities & Civilian Suffering"],
    ["communism","Communism & Revolutions"]
  ];
  const QUICK = [
    ["United States","United States"],["Roman Empire","Rome"],["Greece","Greece"],
    ["Persia","Persia"],["Britain","Britain"],["France","France"],["Germany","Germany"],
    ["Russia / USSR","Russia/USSR"],["Ottoman Empire","Ottoman Empire"],["China","China"],
    ["Japan","Japan"],["Khazar Khaganate","Khazar Khaganate"]
  ];
  const ALIASES = {
    "United States":"USA US America American",
    "Roman Empire":"Rome Roman Republic",
    "Greece":"Greek Athens Sparta",
    "Persia":"Persian Achaemenid",
    "Britain":"British England United Kingdom UK Great Britain",
    "Russia / USSR":"Russia Soviet Union USSR Rus",
    "Ottoman Empire":"Ottomans Turkey",
    "Khazar Khaganate":"Khazar Khazars Khazaria"
  };
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const clean = v => String(v == null ? "" : v).replace(/(?:https?:\/\/|www\.)\S*/gi,"").replace(/<[^>]*>/g," ").trim();
  const norm = v => String(v == null ? "" : v).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));
  const cache = new Map();
  function getJSON(path) {
    if (!cache.has(path)) {
      const url = path + (path.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(V);
      const p = fetch(url).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();});
      p.catch(()=>cache.delete(path));
      cache.set(path,p);
    }
    return cache.get(path);
  }
  let toastTimer;
  function toast(msg) {
    const t=$("toast");t.textContent=msg;t.hidden=false;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3500);
  }

  let eras=[], entries=[], filtered=[], byId=new Map(), countries=new Map(), layers=[];
  const LP=window.GSLaunchPresentation;
  function presentEntry(e){
    return LP?LP.html({id:e.id,title:e.title,fallback:function(){return {title:e.title,desc:e.excerpt||e.summary||"",date:e.date,location:e.location,image:e.image||"",lat:e.lat,lon:e.lon,globeUrl:globeUrl(e)};}}):"";
  }
  function presentWarLayer(l){
    let ids=[];
    if(l.id==="war-web-conflicts")ids=entries.filter(e=>e.layer!=="History").slice(0,20).map(e=>e.id);
    else if(l.id==="war-web-history")ids=entries.filter(e=>e.layer==="History").slice(0,20).map(e=>e.id);
    return {id:l.id,ids:ids,title:l.name,fallback:function(){
      const pts=(extraData.get(l.id)||[]).filter(p=>Number.isFinite(Number(p[0]))&&Number.isFinite(Number(p[1])));
      const slides=pts.slice(0,19).map(p=>({title:clean(p[2]||l.name),desc:clean(p[5]||l.desc||""),date:clean(p[4]||""),location:clean(p[3]||""),lat:Number(p[0]),lon:Number(p[1]),image:""}));
      return {title:l.name,desc:l.desc||"",categoryLabel:l.group,lat:pts.length?Number(pts[0][0]):NaN,lon:pts.length?Number(pts[0][1]):NaN,
        points:pts.slice(0,180).map(p=>({lat:Number(p[0]),lon:Number(p[1]),label:clean(p[2]||"")})),
        globeUrl:"/app/globe/?layer="+encodeURIComponent(l.id),slides:slides};
    }};
  }
  let searchIndex=null, searchPromise=null;
  const state={country:"",category:"all",era:"all",q:"",page:0};
  const params=new URLSearchParams(location.search);

  /* ---------------- Map ---------------- */
  const map=L.map("leaflet-map",{zoomControl:true,attributionControl:false,worldCopyJump:true,minZoom:2,maxZoom:19,preferCanvas:true,scrollWheelZoom:false});
  map.setView([25,15],2);
  const esri=name=>"https://server.arcgisonline.com/ArcGIS/rest/services/"+name+"/MapServer/tile/{z}/{y}/{x}";
  const BASES={
    satellite:{url:esri("World_Imagery"),max:19,attr:"Esri, Maxar, Earthstar Geographics"},
    street:{url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",max:19,attr:"© OpenStreetMap contributors"},
    topo:{url:esri("World_Topo_Map"),max:19,attr:"Esri, USGS, NOAA"},
    dark:{url:esri("Canvas/World_Dark_Gray_Base"),max:16,attr:"Esri, HERE, Garmin",labels:esri("Canvas/World_Dark_Gray_Reference")}
  };
  let baseLayers=[];
  function setBase(name) {
    if(!BASES[name])name="satellite";
    baseLayers.forEach(l=>map.removeLayer(l));baseLayers=[];
    const b=BASES[name];
    const main=L.tileLayer(b.url,{maxZoom:19,maxNativeZoom:b.max,keepBuffer:2});
    main.addTo(map);baseLayers.push(main);
    if(b.labels){const lab=L.tileLayer(b.labels,{maxZoom:19,maxNativeZoom:b.max,opacity:.9});lab.addTo(map);baseLayers.push(lab);}
    $("base-map").value=name;$("full-base-map").value=name;
    $("base-attribution").textContent=b.attr;
    $("leaflet-map").dataset.base=name;
  }
  setBase(params.get("base")||"satellite");
  $("base-map").addEventListener("change",e=>setBase(e.target.value));
  $("full-base-map").addEventListener("change",e=>setBase(e.target.value));

  const canvas=L.canvas({padding:.3,tolerance:5});
  const gridLayer=L.layerGroup();
  let gridOn=false;
  function buildGrid() {
    if(gridLayer.getLayers().length)return;
    const opt={color:"#ffffff",weight:1,opacity:.45,interactive:false,dashArray:"4 5"};
    for(let lat=-75;lat<=75;lat+=15)L.polyline([[lat,-540],[lat,540]],opt).addTo(gridLayer);
    for(let lon=-540;lon<=540;lon+=15)L.polyline([[-85,lon],[85,lon]],opt).addTo(gridLayer);
  }
  function toggleGrid() {
    gridOn=!gridOn;
    if(gridOn){buildGrid();gridLayer.addTo(map);}else map.removeLayer(gridLayer);
    for(const id of ["grid-toggle","full-grid-toggle"])$(id).setAttribute("aria-pressed",String(gridOn));
  }
  $("grid-toggle").addEventListener("click",toggleGrid);
  $("full-grid-toggle").addEventListener("click",toggleGrid);

  const pinLayer=L.layerGroup().addTo(map);
  const extraLayer=L.layerGroup().addTo(map);
  const active=new Set(["war-web-conflicts","war-web-history"]);
  const extraData=new Map();
  let selectedMarker=null;

  function resize(){map.invalidateSize({pan:false});}
  function world(){map.setView([25,15],window.innerWidth<700?1:2);}
  map.setMinZoom(window.innerWidth<700?1:2);
  if(window.innerWidth<700)map.setZoom(1);

  function renderPins() {
    pinLayer.clearLayers();
    let count=0;
    for(const e of filtered) {
      const layer=e.layer==="History"?"war-web-history":"war-web-conflicts";
      if(!active.has(layer))continue;
      if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon))continue;
      const m=L.circleMarker([e.lat,e.lon],{
        renderer:canvas,radius:5,weight:1.2,color:"#1b130b",
        fillColor:e.cats.includes("khazar")?"#c084fc":e.cats.includes("disarmament")?"#facc15":e.layer==="History"?"#60a5fa":"#f97316",
        fillOpacity:.92
      });
      m.bindTooltip(esc(e.title)+" · "+esc(e.date),{direction:"top",opacity:.95});
      m.on("click",()=>openEntry(e.id,{focus:false}));
      pinLayer.addLayer(m);count++;
    }
    $("map-status").textContent=count.toLocaleString()+" historical locations";
    $("leaflet-map").dataset.pins=String(count);
  }

  function renderExtra() {
    extraLayer.clearLayers();
    const bounds=map.getBounds().pad(.2);
    for(const id of active) {
      const data=extraData.get(id);
      if(!data)continue;
      let shown=0;
      const large=data.length>3000;
      for(const p of data) {
        if(large && !bounds.contains([p[0],p[1]]))continue;
        if(large && shown>=2500)break;
        shown++;
        const m=L.circleMarker([p[0],p[1]],{renderer:canvas,radius:large?3.5:4.5,weight:1,color:"#101010",fillColor:"#34d399",fillOpacity:.9});
        m.on("click",()=>openLegacy(id,p));
        extraLayer.addLayer(m);
      }
    }
  }
  map.on("moveend",()=>{if([...active].some(id=>(extraData.get(id)||[]).length>3000))renderExtra();});

  const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>';
  const LAYER_IMG="/modules/custom/gs_web_app/assets/globalwarhistory/img/layers/";
  function layerCard(l) {
    const on=active.has(l.id);
    const img=LAYER_IMG+"layer-"+encodeURIComponent(l.id)+".jpg";
    return '<article class="card layer-card'+(on?' is-on':'')+'" data-layer-card="'+esc(l.id)+'">'+
      '<button type="button" class="card-image" data-layer-read="'+esc(l.id)+'" aria-label="Read about '+esc(l.name)+'"><img src="'+esc(img)+'" alt="'+esc(l.name)+'" width="800" height="500" loading="lazy" decoding="async"></button>'+
      '<div class="card-body"><div class="card-meta"><span class="date">'+esc(l.group)+' layer</span><span class="kind">'+(l.count?Number(l.count).toLocaleString()+' places':'')+'</span></div>'+
      '<h4 data-layer-read="'+esc(l.id)+'"><button type="button" class="card-title" data-layer-read="'+esc(l.id)+'" title="'+esc(l.name)+'">'+esc(l.name)+'</button></h4>'+
      '<p class="card-summary">'+esc(l.desc||'')+'</p>'+
      '<div class="card-actions"><button type="button" class="btn'+(on?'':' primary')+'" data-layer-toggle-card="'+esc(l.id)+'" aria-pressed="'+on+'">'+(on?'Hide from 2D map':'Play in 2D')+'</button><a class="btn primary" href="/app/globe/?layer='+encodeURIComponent(l.id)+'">Open in 3D</a>'+(LP?LP.html(presentWarLayer(l)):'')+'</div>'+
      '</div></article>';
  }
  function renderLayers() {
    const box=$("layer-cards");
    if(box){
      const q=norm(state.q||"");
      const list=layers.filter(l=>!q||norm(l.name+" "+(l.desc||"")+" "+l.group).includes(q));
      box.innerHTML=list.map(layerCard).join("");
      const sec=$("layer-cards-section"); if(sec)sec.hidden=!list.length;
    }
    chips();
  }
  function chips(){
    if(!window.GSActiveChips)return;
    window.GSActiveChips.update({anchor:"#workspace .workspace-body",
      items:layers.filter(l=>active.has(l.id)).map(l=>({id:l.id,name:l.name})),
      off:id=>setLayer(id,false),
      clear:()=>{for(const id of Array.from(active))setLayer(id,false);}});
  }
  function conflictFallback(l){
    if(!l||l.id!=="conflicts")return [];
    return entries.filter(e=>e.layer!=="History"&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)).slice(0,20)
      .map(e=>[e.lat,e.lon,"Historical reference: "+clean(e.title),clean(e.location),clean(e.date),
        "The current conflict feed is unavailable or empty. This is a historical location. "+clean(e.excerpt||"")]);
  }
  async function setLayer(id,on) {
    const l=layers.find(x=>x.id===id);
    if(!l)return;
    if(!on){active.delete(id);renderLayers();renderPins();renderExtra();return;}
    active.add(id);renderLayers();
    if(!l.custom&&!extraData.has(id)) {
      try {
        let data;
        if(l.file)data=await getJSON(l.file);
        else if(l.api) {
          const r=await fetch(l.api);
          if(!r.ok)throw new Error("HTTP "+r.status);
          const b=await r.json();
          data=(b.conflicts||[]).filter(c=>c.lat!=null&&c.lon!=null).map(c=>[Number(c.lat),Number(c.lon),clean(c.name),clean(c.region),clean(c.status),clean(c.description)]);
        }
        if(id==="conflicts"&&(!data||!data.length)){
          data=conflictFallback(l);
          if(data.length)toast("Current conflict data is unavailable. Showing historical reference locations.");
        }
        extraData.set(id,data||[]);
      } catch(err) {
        const data=conflictFallback(l);
        if(data.length&&active.has(id)){
          extraData.set(id,data);toast("Current conflict data is unavailable. Showing historical reference locations.");
        }else{active.delete(id);toast("This layer could not be loaded. Please try again.");}
      }
    }
    renderLayers();renderPins();renderExtra();
  }
  if($("layer-list")) $("layer-list").addEventListener("click",e=>{
    const b=e.target.closest("[data-layer]");
    if(b){const id=b.dataset.layer;setLayer(id,!active.has(id));}
  });

  /* Full screen: native API with a CSS modal fallback. */
  const wrap=$("map-wrap");
  let full=false;
  function syncFull(on) {
    full=on;
    wrap.classList.toggle("map-fullscreen",on);
    document.documentElement.classList.toggle("map-full-lock",on);
    $("map-full-bar").hidden=!on;
    $("map-fullscreen").setAttribute("aria-pressed",String(on));
    $("map-fullscreen").textContent=on?"Exit full screen":"Full screen";
    map.scrollWheelZoom[on?"enable":"disable"]();
    resize();requestAnimationFrame(resize);setTimeout(resize,120);
  }
  function setFull(on) {
    syncFull(on);
    if(on) {
      // Make the document fullscreen so detail windows remain visible above the map.
      const root=document.documentElement;
      const req=root.requestFullscreen||root.webkitRequestFullscreen;
      if(req) {
        try {
          const p=req.call(root);
          if(p&&p.catch)p.catch(()=>{});
        } catch(err) { /* CSS modal remains active. */ }
      }
    } else {
      const current=document.fullscreenElement||document.webkitFullscreenElement;
      if(current) {
        try {
          const ex=document.exitFullscreen||document.webkitExitFullscreen;
          const p=ex.call(document);
          if(p&&p.catch)p.catch(()=>{});
        } catch(err) {}
      }
    }
  }
  $("map-fullscreen").addEventListener("click",()=>setFull(!full));
  $("map-full-close").addEventListener("click",()=>setFull(false));
  let wasNative=false;
  function fullChanged() {
    const native=Boolean(document.fullscreenElement||document.webkitFullscreenElement);
    if(wasNative&&!native&&full)syncFull(false);
    wasNative=native;
  }
  document.addEventListener("fullscreenchange",fullChanged);
  document.addEventListener("webkitfullscreenchange",fullChanged);
  L.DomEvent.disableClickPropagation($("map-full-bar"));
  L.DomEvent.disableScrollPropagation($("map-full-bar"));
  $("map-world").addEventListener("click",world);
  window.addEventListener("resize",resize);

  /* ---------------- Windows ---------------- */
  let zIndex=3000;
  const windows=new Map();
  let playTimer=null;
  function stopPlay(){if(playTimer){clearInterval(playTimer);playTimer=null;}}
  function openWindow(key,heading,content,opts) {
    opts=opts||{};
    const old=windows.get(key);
    const previousRect=old&&!old.el.classList.contains("fullscreen")&&!old.el.classList.contains("minimized")?old.el.getBoundingClientRect():null;
    if(old)closeWindow(key,true);
    const el=document.createElement("section");
    el.className="win";el.setAttribute("role","dialog");el.setAttribute("aria-label",heading);
    el.innerHTML='<div class="win-head"><h2>'+esc(heading)+'</h2><button type="button" class="win-btn" data-win="min" aria-label="Minimize" title="Minimize">−</button><button type="button" class="win-btn" data-win="full" aria-label="Full screen" title="Full screen">⛶</button><button type="button" class="win-btn" data-win="close" aria-label="Close" title="Close">×</button></div><div class="win-body"></div><div class="win-resize" role="separator" aria-label="Resize window" title="Drag to resize"></div>';
    const body=el.querySelector(".win-body");
    body.innerHTML=content||"";
    const vw=document.documentElement.clientWidth||innerWidth,vh=document.documentElement.clientHeight||innerHeight;
    const w=Math.min(opts.width||680,vw-20),h=Math.min(opts.height||720,vh-24);
    let left=(vw-w)/2,top=Math.max(10,(vh-h)/2);
    if(opts.side&&vw>1000)left=vw-w-24;
    if(previousRect){el.style.width=previousRect.width+"px";el.style.height=previousRect.height+"px";el.style.left=previousRect.left+"px";el.style.top=previousRect.top+"px";}
    else{el.style.width=w+"px";el.style.height=h+"px";el.style.left=Math.max(0,left)+"px";el.style.top=top+"px";}
    el.style.zIndex=String(++zIndex);
    document.body.appendChild(el);
    const win={el,body,previous:document.activeElement};
    windows.set(key,win);
    el.addEventListener("pointerdown",()=>{el.style.zIndex=String(++zIndex);});
    el.querySelector('[data-win="close"]').addEventListener("click",()=>closeWindow(key));
    el.querySelector('[data-win="min"]').addEventListener("click",e=>{
      const min=el.classList.toggle("minimized");
      e.currentTarget.textContent=min?"+":"−";
      e.currentTarget.setAttribute("aria-label",min?"Restore":"Minimize");
      e.currentTarget.title=min?"Restore":"Minimize";
    });
    el.querySelector('[data-win="full"]').addEventListener("click",e=>{
      el.classList.remove("minimized");
      const min=el.querySelector('[data-win="min"]');min.textContent="−";min.setAttribute("aria-label","Minimize");
      const f=el.classList.toggle("fullscreen");
      e.currentTarget.setAttribute("aria-label",f?"Exit full screen":"Full screen");
      e.currentTarget.title=f?"Exit full screen":"Full screen";
    });
    function drag(handle,mode) {
      handle.addEventListener("pointerdown",e=>{
        if(e.button!==0&&e.pointerType==="mouse")return;
        if(mode==="move"&&e.target.closest("button"))return;
        if(el.classList.contains("fullscreen"))return;
        e.preventDefault();
        const r=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
        handle.setPointerCapture(e.pointerId);
        const move=ev=>{
          const dx=ev.clientX-sx,dy=ev.clientY-sy;
          if(mode==="move") {
            el.style.left=clamp(r.left+dx,0,Math.max(0,innerWidth-r.width))+"px";
            el.style.top=clamp(r.top+dy,0,Math.max(0,innerHeight-Math.min(r.height,innerHeight)))+"px";
          } else {
            el.style.width=clamp(r.width+dx,Math.min(280,innerWidth-r.left),innerWidth-r.left)+"px";
            el.style.height=clamp(r.height+dy,Math.min(180,innerHeight-r.top),innerHeight-r.top)+"px";
          }
        };
        const end=()=>{handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",end);handle.removeEventListener("pointercancel",end);};
        handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
      });
    }
    drag(el.querySelector(".win-head"),"move");
    drag(el.querySelector(".win-resize"),"resize");
    return win;
  }
  function closeWindow(key,replacing) {
    const w=windows.get(key);if(!w)return;
    if(key==="entry"&&!replacing)stopPlay();
    w.el.remove();windows.delete(key);
    if(!replacing&&w.previous&&document.contains(w.previous))try{w.previous.focus({preventScroll:true});}catch(e){}
  }
  window.addEventListener("resize",()=>{
    for(const w of windows.values()) {
      const el=w.el;if(el.classList.contains("fullscreen"))continue;
      const width=Math.min(el.offsetWidth,innerWidth-10);
      el.style.width=width+"px";
      if(!el.classList.contains("minimized"))el.style.height=Math.min(el.offsetHeight,innerHeight-10)+"px";
      el.style.left=clamp(el.offsetLeft,0,Math.max(0,innerWidth-width))+"px";
      el.style.top=clamp(el.offsetTop,0,Math.max(0,innerHeight-60))+"px";
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key!=="Escape")return;
    if(!$("country-options").hidden){closeCountries();return;}
    let top=null,z=-1;
    for(const [k,w] of windows){const n=Number(w.el.style.zIndex);if(n>z){z=n;top=k;}}
    if(top)closeWindow(top);
    else if(full)setFull(false);
  });

  function globeUrl(e) {
    const q=new URLSearchParams();
    q.set("layer",e.layer==="History"?"war-web-history":"war-web-conflicts");
    q.set("entry",e.id);
    q.set("lat",Number(e.lat).toFixed(4));
    q.set("lon",Number(e.lon).toFixed(4));
    q.set("z","180000");
    q.set("splash","0");q.set("welcome","0");
    return "/app/globe/?"+q.toString();
  }
  function detailsFor(e) {
    return getJSON(ROOT+"data/era-"+eras[e.era].id+".json").then(d=>d[e.id]||{});
  }
  function viewsHTML(views,selected) {
    const chosen=selected==null?"all":String(selected);
    const list=views.map((v,i)=>({v,i})).filter(x=>chosen==="all"||String(x.i)===chosen);
    return '<div class="view-grid" style="--views:'+list.length+'">'+list.map(({v})=>
      '<article class="viewpoint'+(/legend/i.test(v.label)?" legend":"")+'"><div class="view-label">'+esc(v.label)+'</div><h4>'+esc(v.title)+'</h4>'+
      v.text.map(t=>"<p>"+esc(t)+"</p>").join("")+"</article>").join("")+"</div>";
  }
  function datesHTML(dates) {
    if(!dates||!dates.length)return "";
    return '<h4 style="margin:16px 0 0">Dates proposed for the conversion</h4><div class="date-views">'+dates.map(d=>"<div><strong>"+esc(d[0])+"</strong><p>"+esc(d[1])+"</p></div>").join("")+"</div>";
  }
  function comparisonHTML(e,d,selected) {
    const chosen=selected==null?"all":String(selected);
    return '<div class="comparison" data-comparison="'+esc(e.id)+'"><div class="comparison-head"><h3>'+esc(e.title)+'</h3></div><p>'+esc(d.summary||e.excerpt)+'</p>'+
      '<div class="view-tabs"><button type="button" class="chip" data-view="all" aria-pressed="'+(chosen==="all")+'">Side by side</button>'+
      d.views.map((v,i)=>'<button type="button" class="chip" data-view="'+i+'" aria-pressed="'+(chosen===String(i))+'">'+esc(v.label)+'</button>').join("")+
      '</div>'+viewsHTML(d.views,chosen)+datesHTML(d.dates)+"</div>";
  }

  let entryRequest=0;
  async function openEntry(id,opts) {
    opts=opts||{};
    const e=byId.get(id);if(!e)return;
    if(!opts.keepPlaying)stopPlay();
    const request=++entryRequest;
    if(opts.focus!==false) {
      const layer=e.layer==="History"?"war-web-history":"war-web-conflicts";
      if(!active.has(layer))setLayer(layer,true);
      map.setView([e.lat,e.lon],opts.play?12:Math.max(map.getZoom(),6),{animate:false});
      if(selectedMarker)map.removeLayer(selectedMarker);
      selectedMarker=L.circleMarker([e.lat,e.lon],{radius:10,color:"#22c55e",weight:3,fillColor:"#22c55e",fillOpacity:.35,interactive:false}).addTo(map);
    }
    let d;
    try{d=await detailsFor(e);}catch(err){toast("The details could not be loaded. Please try again.");return;}
    if(request!==entryRequest)return;
    const list=filtered.some(x=>x.id===id)?filtered:entries;
    const pos=list.findIndex(x=>x.id===id);
    let html='<div class="detail-body"><p class="detail-meta">'+esc(e.date)+" · "+esc(e.location)+'</p>'+
      '<figure class="detail-figure"><img src="'+esc(e.image)+'" alt="'+esc(d.caption||e.title)+'" width="800" height="500">'+
      (d.caption?'<figcaption>'+esc(d.caption)+'</figcaption>':"")+"</figure>"+
      '<div class="detail-actions"><button type="button" class="btn" data-action="aerial">View location in aerial view</button><a class="btn primary" href="'+esc(globeUrl(e))+'">Open in 3D</a>'+presentEntry(e)+'</div>'+
      String(d.summary||"").split(/\n\s*\n/).filter(Boolean).map(p=>"<p>"+esc(p)+"</p>").join("");
    if(d.details&&d.details.length)html+='<dl class="detail-list">'+d.details.map(([k,v])=>"<div><dt>"+esc(k)+"</dt><dd>"+esc(v)+"</dd></div>").join("")+"</dl>";
    if(d.views)html+=viewsHTML(d.views,"all")+datesHTML(d.dates);
    if(e.countries.length)html+='<div class="country-tags">'+e.countries.map(c=>'<button type="button" class="chip" data-country="'+esc(c)+'">'+esc(c)+"</button>").join("")+"</div>";
    html+='<div class="playbar"><button type="button" class="btn small" data-action="prev" '+(pos<=0?"disabled":"")+'>← Previous</button>'+
      '<button type="button" class="btn small" data-action="auto" aria-pressed="'+Boolean(playTimer)+'">'+(playTimer?"Pause":"Auto-play")+'</button>'+
      '<button type="button" class="btn small" data-action="next" '+(pos>=list.length-1?"disabled":"")+'>Next →</button></div></div>';
    const win=openWindow("entry",e.title,html,{side:true,width:d.views?1000:640});
    win.el.addEventListener("click",ev=>{
      const c=ev.target.closest("[data-country]");
      if(c){closeWindow("entry");chooseCountry(c.dataset.country);scrollToTimeline();return;}
      const a=ev.target.closest("[data-action]");if(!a)return;
      const action=a.dataset.action;
      if(action==="aerial") {
        setBase("satellite");map.setView([e.lat,e.lon],16,{animate:false});
        closeWindow("entry");
        if(!full)$("workspace").scrollIntoView({behavior:"smooth",block:"start"});
      } else if(action==="prev"&&pos>0)openEntry(list[pos-1].id,{play:true});
      else if(action==="next"&&pos<list.length-1)openEntry(list[pos+1].id,{play:true});
      else if(action==="auto") {
        if(playTimer){stopPlay();a.textContent="Auto-play";a.setAttribute("aria-pressed","false");}
        else {
          let current=pos;
          playTimer=setInterval(()=>{
            current++;
            if(current>=list.length){stopPlay();const b=document.querySelector('[data-action="auto"]');if(b){b.textContent="Auto-play";b.setAttribute("aria-pressed","false");}return;}
            openEntry(list[current].id,{play:true,keepPlaying:true});
          },8000);
          a.textContent="Pause";a.setAttribute("aria-pressed","true");
        }
      }
    });
  }
  function play2D(id) {
    const e=byId.get(id);if(!e)return;
    const reopened=window.GSMapControls&&window.GSMapControls.reopenForPlay&&window.GSMapControls.reopenForPlay();
    // If filters hide this entry, reset them so the selected location is visible.
    if(!filtered.some(x=>x.id===id))resetFilters(false);
    if(!reopened)$("workspace").scrollIntoView({behavior:"auto",block:"start"});
    openEntry(id,{play:true});
  }
  function openLegacy(layerId,p) {
    const l=layers.find(x=>x.id===layerId);
    const q=new URLSearchParams({layer:layerId,lat:String(p[0]),lon:String(p[1]),z:"180000",splash:"0",welcome:"0"});
    const html='<div class="detail-body"><p class="detail-meta">'+esc([p[4],p[3]].filter(Boolean).join(" · "))+'</p>'+
      (p[5]?"<p>"+esc(p[5])+"</p>":"")+'<p>'+esc(l?l.name:"")+'</p><div class="detail-actions"><button type="button" class="btn" id="legacy-aerial">View location in aerial view</button><a class="btn primary" href="/app/globe/?'+esc(q.toString())+'">Open in 3D</a>'+(LP?LP.html({id:layerId,ids:[],title:p[2],fallback:{title:clean(p[2]||""),desc:clean(p[5]||(l?l.desc:"")),date:clean(p[4]||""),location:clean(p[3]||""),categoryLabel:l?l.name:"",lat:Number(p[0]),lon:Number(p[1]),globeUrl:"/app/globe/?"+q.toString()}}):"")+'</div></div>';
    const w=openWindow("legacy",p[2],html,{side:true,width:520,height:420});
    w.body.querySelector("#legacy-aerial").addEventListener("click",()=>{setBase("satellite");map.setView([p[0],p[1]],16);closeWindow("legacy");});
  }


  /* Layer cards: tap the picture or title to read the layer in the same
   * detail window the event cards use. "Play in 2D" shows the 2D map. */
  async function loadLayerPoints(l) {
    if(l.custom) {
      const wantHistory=l.id==="war-web-history";
      return entries.filter(e=>wantHistory?e.layer==="History":e.layer!=="History").map(e=>[e.lat,e.lon,e.title,e.location,e.date,e.excerpt||"",e.id]);
    }
    if(extraData.has(l.id))return extraData.get(l.id)||[];
    let data;
    if(l.file)data=await getJSON(l.file);
    else if(l.api) {
      const r=await fetch(l.api);
      if(!r.ok)throw new Error("HTTP "+r.status);
      const b=await r.json();
      data=(b.conflicts||[]).filter(c=>c.lat!=null&&c.lon!=null).map(c=>[Number(c.lat),Number(c.lon),clean(c.name),clean(c.region),clean(c.status),clean(c.description)]);
    }
    extraData.set(l.id,data||[]);
    return extraData.get(l.id);
  }
  function layerPlacesHTML(l,pts) {
    const rows=(pts||[]).filter(p=>p&&clean(p[2]||""));
    if(!rows.length)return "";
    const limit=150;
    const items=rows.slice(0,limit).map(p=>{
      const meta=[clean(p[4]||""),clean(p[3]||"")].filter(Boolean).join(" · ");
      const text=clean(p[5]||"");
      const name=p[6]?'<button type="button" class="layer-place-name" data-open="'+esc(p[6])+'">'+esc(clean(p[2]))+'</button>':'<strong>'+esc(clean(p[2]))+'</strong>';
      return '<li>'+name+(meta?'<span class="layer-place-meta">'+esc(meta)+'</span>':"")+(text?'<p>'+esc(text)+'</p>':"")+'</li>';
    }).join("");
    return '<h3 class="layer-places-title">Places in this layer ('+rows.length.toLocaleString()+')</h3><ol class="layer-places">'+items+'</ol>'+
      (rows.length>limit?'<p class="layer-places-more">Showing the first '+limit+' places. Use Play in 2D to see every place on the map.</p>':"");
  }
  async function openLayerRead(id,trigger) {
    const l=layers.find(x=>x.id===id);
    if(!l)return;
    window.GSDetailHeaderSelect && window.GSDetailHeaderSelect(l.name);
    const img=l.image||LAYER_IMG+"layer-"+encodeURIComponent(l.id)+".jpg";
    const meta=[l.group?l.group+" layer":"",l.count?Number(l.count).toLocaleString()+" places":""].filter(Boolean).join(" · ");
    const actions='<div class="detail-actions"><button type="button" class="btn" data-layer-map="'+esc(l.id)+'">Play in 2D</button><a class="btn primary" href="/app/globe/?layer='+encodeURIComponent(l.id)+'&amp;sidebar=collapsed">Open in 3D</a>'+(LP?LP.html(presentWarLayer(l)):"")+'</div>';
    const head='<div class="detail-body"><p class="detail-meta">'+esc(meta)+'</p>'+
      '<figure class="detail-figure"><img src="'+esc(img)+'" alt="'+esc(l.name)+'" width="800" height="500"></figure>'+
      (l.desc?'<p class="detail-text">'+esc(l.desc)+'</p>':"");
    const w=openWindow("layer-read",l.name,head+'<p class="layer-places-loading">Loading places…</p>'+actions+'</div>',{width:680,height:720});
    if(trigger)w.previous=trigger;
    let pts=[];
    try { pts=await loadLayerPoints(l); }
    catch(err) { pts=[]; }
    if(!windows.has("layer-read")||windows.get("layer-read")!==w)return;
    w.body.innerHTML=head+layerPlacesHTML(l,pts)+actions+'</div>';
  }
  function fitLayer(id) {
    const l=layers.find(x=>x.id===id);
    if(!l)return;
    let pts=[];
    if(l.custom) {
      const wantHistory=id==="war-web-history";
      pts=entries.filter(e=>(wantHistory?e.layer==="History":e.layer!=="History")&&Number.isFinite(e.lat)&&Number.isFinite(e.lon)).map(e=>[e.lat,e.lon]);
    } else {
      pts=(extraData.get(id)||[]).filter(p=>Number.isFinite(Number(p[0]))&&Number.isFinite(Number(p[1]))).map(p=>[Number(p[0]),Number(p[1])]);
    }
    if(!pts.length)return;
    if(pts.length===1){map.setView(pts[0],6,{animate:false});return;}
    try { map.fitBounds(L.latLngBounds(pts),{padding:[30,30],maxZoom:8,animate:false}); } catch(err) {}
  }
  function backButton() {
    let b=document.getElementById("gs-back-to-cards");
    if(b)return b;
    const ws=$("workspace");
    if(!ws||!ws.parentNode)return null;
    b=document.createElement("button");
    b.type="button";
    b.id="gs-back-to-cards";
    b.className="btn gs-back-to-cards";
    b.setAttribute("data-back-to-cards","");
    b.textContent="\u2190 Back to cards";
    b.hidden=true;
    ws.parentNode.insertBefore(b,ws);
    return b;
  }
  function isPhone() {
    if(window.GSMobileView&&GSMobileView.phone)return GSMobileView.phone();
    return window.matchMedia("(max-width: 768px)").matches;
  }
  function syncBackToCards() {
    const b=backButton();
    if(!b)return;
    const phone=isPhone();
    if(window.GSMobileView){
      const open=document.querySelector('.gs-web-app-shell[data-gs-layer-map="open"]');
      b.hidden=!(phone&&open);
    } else {
      b.hidden=!(phone&&b.dataset.shown==="1");
    }
  }
  async function showLayerOnMap(id) {
    if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();
    await setLayer(id,true);
    if(window.GSMobileView&&GSMobileView.show)GSMobileView.show();
    const back=backButton();
    if(back)back.dataset.shown="1";
    syncBackToCards();
    const go=()=>{
      try { map.invalidateSize({pan:false}); } catch(err) {}
      fitLayer(id);
      const back=document.getElementById("gs-back-to-cards");
      const ws=(back&&!back.hidden)?back:$("workspace");
      if(ws)ws.scrollIntoView({behavior:"smooth",block:"start"});
    };
    if(window.GSMobileView&&GSMobileView.whenVisible)GSMobileView.whenVisible(go);
    else go();
    setTimeout(go,300);
  }
  function backToCards() {
    if(window.GSMobileView&&GSMobileView.phone()&&GSMobileView.set)GSMobileView.set(false);
    const back=document.getElementById("gs-back-to-cards");
    if(back)back.dataset.shown="0";
    syncBackToCards();
    const sec=$("layer-cards-section")||$("layer-cards");
    if(sec){
      const jump=()=>sec.scrollIntoView({behavior:"instant",block:"start"});
      jump();
      /* Lazy pictures and the map resize can move the cards after the first jump. */
      [350,900,1600].forEach(ms=>setTimeout(jump,ms));
    }
  }

  /* ---------------- Cards and filters ---------------- */
  function card(e) {
    return '<article class="card" data-id="'+esc(e.id)+'">'+
      '<button type="button" class="card-image" data-open="'+esc(e.id)+'" aria-label="Read about '+esc(e.title)+'"><img src="'+esc(e.image)+'" alt="'+esc(e.title)+'" width="800" height="500" loading="lazy" decoding="async"></button>'+
      '<div class="card-body"><div class="card-meta"><span class="date">'+esc(e.date)+'</span><span class="kind">'+esc(e.type)+'</span></div>'+
      '<h4><button type="button" class="card-title" data-open="'+esc(e.id)+'" title="'+esc(e.title)+'">'+esc(e.title)+'</button></h4>'+
      '<p class="card-location" title="'+esc(e.location)+'">'+esc(e.location)+'</p>'+
      '<p class="card-summary">'+esc(e.excerpt)+'</p>'+
      '<div class="card-actions"><button type="button" class="btn" data-play="'+esc(e.id)+'">Play in 2D</button><a class="btn primary" href="'+esc(globeUrl(e))+'">Open in 3D</a>'+presentEntry(e)+'</div>'+
      '</div></article>';
  }
  document.addEventListener("click",e=>{
    const o=e.target.closest("[data-open]");
    if(o){openEntry(o.dataset.open,{focus:false});return;}
    const lr=e.target.closest("[data-layer-read]");
    if(lr){openLayerRead(lr.dataset.layerRead,lr);return;}
    const lt=e.target.closest("[data-layer-toggle-card]");
    if(lt){const id=lt.dataset.layerToggleCard;const on=!active.has(id);if(on)showLayerOnMap(id);else{setLayer(id,false);syncBackToCards();}return;}
    const lm=e.target.closest("[data-layer-map]");
    if(lm){closeWindow("layer-read");showLayerOnMap(lm.dataset.layerMap);return;}
    const bc=e.target.closest("[data-back-to-cards]");
    if(bc){backToCards();return;}
    const p=e.target.closest("[data-play]");
    if(p)openPlay(p.dataset.play);
  });
  function openPlay(id){play2D(id);}

  function loadSearch() {
    if(searchIndex)return Promise.resolve(searchIndex);
    if(!searchPromise)searchPromise=getJSON(ROOT+"data/search.json").then(d=>{
      searchIndex=new Map(entries.map(e=>[e.id,norm([e.title,e.date,e.location,e.type,e.countries.join(" "),d[e.id]||""].join(" "))]));
      return searchIndex;
    }).catch(err=>{searchPromise=null;throw err;});
    return searchPromise;
  }

  function apply(opts) {
    opts=opts||{};
    renderLayers();
    if(opts.resetPage!==false)state.page=0;
    const terms=norm(state.q).split(/\s+/).filter(Boolean);
    const base=entries.filter(e=>{
      if(state.country&&!e.countries.includes(state.country))return false;
      if(state.category!=="all"&&!e.cats.includes(state.category))return false;
      if(terms.length) {
        const hay=searchIndex?searchIndex.get(e.id):norm([e.title,e.date,e.location,e.countries.join(" "),e.excerpt].join(" "));
        if(!terms.every(t=>hay.includes(t)))return false;
      }
      return true;
    });
    const counts=eras.map(()=>0);
    base.forEach(e=>counts[e.era]++);
    filtered=state.era==="all"?base:base.filter(e=>String(e.era)===String(state.era));
    const pages=Math.max(1,Math.ceil(filtered.length/PAGE));
    state.page=clamp(state.page,0,pages-1);
    const slice=filtered.slice(state.page*PAGE,(state.page+1)*PAGE);
    let html="";
    eras.forEach((era,i)=>{
      const group=slice.filter(e=>e.era===i);
      if(!group.length)return;
      html+='<section class="era-section" data-era="'+i+'"><div class="era-heading"><h3>'+esc(era.name)+'</h3><span>'+esc(era.range)+" · "+counts[i].toLocaleString()+(counts[i]===1?" entry":" entries")+'</span></div><div class="cards">'+group.map(card).join("")+"</div></section>";
    });
    $("eras").innerHTML=html||'<div class="empty">No entries match these filters. Try another search or reset the filters.</div>';
    $("timeline-title").textContent=state.country?state.country+" — war history by historical age":"War history by historical age";
    updateSpecialVisibility();
    const start=filtered.length?state.page*PAGE+1:0;
    $("result-status").textContent="Showing "+start.toLocaleString()+"–"+Math.min(filtered.length,(state.page+1)*PAGE).toLocaleString()+" of "+filtered.length.toLocaleString()+" entries, in chronological order";
    $("era-nav").innerHTML='<button type="button" class="era-btn" data-era-filter="all" aria-pressed="'+(state.era==="all")+'"><strong>All historical ages</strong><span>'+base.length.toLocaleString()+' entries</span></button>'+
      eras.map((era,i)=>'<button type="button" class="era-btn" data-era-filter="'+i+'" aria-pressed="'+(String(state.era)===String(i))+'" '+(counts[i]||String(state.era)===String(i)?"":"disabled")+'><strong>'+esc(era.name)+'</strong><span>'+esc(era.range)+" · "+counts[i].toLocaleString()+"</span></button>").join("");
    renderPagination(pages);
    renderPins();
    syncControls();
    if(opts.fit)fitFiltered();
  }

  function renderPagination(pages) {
    if(pages<=1){$("pagination").innerHTML="";return;}
    const p=state.page;
    const nums=new Set([0,pages-1,p-1,p,p+1]);
    const sorted=[...nums].filter(n=>n>=0&&n<pages).sort((a,b)=>a-b);
    let html='<button type="button" class="btn small" data-page="'+(p-1)+'" '+(p===0?"disabled":"")+'>← Previous</button>';
    let last=-1;
    for(const n of sorted) {
      if(last>=0&&n-last>1)html+='<span aria-hidden="true">…</span>';
      html+='<button type="button" class="btn small" data-page="'+n+'" '+(n===p?'aria-current="page"':"")+' aria-label="Page '+(n+1)+'">'+(n+1)+'</button>';
      last=n;
    }
    html+='<button type="button" class="btn small" data-page="'+(p+1)+'" '+(p===pages-1?"disabled":"")+'>Next →</button>';
    $("pagination").innerHTML=html;
  }
  function scrollToTimeline(){$("timeline").scrollIntoView({behavior:"auto",block:"start"});}
  $("pagination").addEventListener("click",e=>{
    const b=e.target.closest("[data-page]");if(!b||b.disabled)return;
    state.page=Number(b.dataset.page);apply({resetPage:false});scrollToTimeline();
  });

  function fitFiltered() {
    if(!state.country&&state.category==="all"&&state.era==="all"&&!state.q){world();return;}
    const pts=filtered.filter(e=>Number.isFinite(e.lat)&&Number.isFinite(e.lon)).map(e=>[e.lat,e.lon]);
    if(!pts.length)return;
    if(pts.length===1){map.setView(pts[0],6);return;}
    map.fitBounds(L.latLngBounds(pts),{padding:[30,30],maxZoom:7,animate:false});
  }

  /* Country combobox */
  let countryMatches=[],highlight=-1;
  function closeCountries(){ $("country-options").hidden=true;$("country-search").setAttribute("aria-expanded","false");highlight=-1; }
  function showCountries(query) {
    const q=norm(query||"").trim();
    const all=[...countries.entries()];
    countryMatches=all.filter(([name])=>!q||norm(name+" "+(ALIASES[name]||"")).includes(q));
    countryMatches.sort((a,b)=>{
      if(q) {
        const as=norm(a[0]).startsWith(q)?0:1,bs=norm(b[0]).startsWith(q)?0:1;
        if(as!==bs)return as-bs;
      }
      return b[1]-a[1]||a[0].localeCompare(b[0]);
    });
    const shown=countryMatches.slice(0,80);
    countryMatches=shown;
    let html="";
    if(!q)html+='<button type="button" role="option" data-pick="" aria-selected="'+(!state.country)+'"><span>Whole world</span><small>'+entries.length.toLocaleString()+'</small></button>';
    html+=shown.map(([name,count])=>'<button type="button" role="option" data-pick="'+esc(name)+'" aria-selected="'+(state.country===name)+'"><span>'+esc(name)+'</span><small>'+count.toLocaleString()+'</small></button>').join("");
    if(!shown.length)html+='<div class="empty-option">No matching country or empire</div>';
    $("country-options").innerHTML=html;
    $("country-options").hidden=false;
    $("country-search").setAttribute("aria-expanded","true");
    highlight=-1;
  }
  function chooseCountry(name) {
    state.country=name&&countries.has(name)?name:"";
    closeCountries();
    apply({fit:true});
  }
  $("country-search").addEventListener("focus",()=>{ $("country-search").select();showCountries(""); });
  $("country-search").addEventListener("click",()=>{if($("country-options").hidden)showCountries("");});
  $("country-search").addEventListener("input",e=>showCountries(e.target.value));
  $("country-search").addEventListener("keydown",e=>{
    const opts=[...$("country-options").querySelectorAll("[data-pick]")];
    if(e.key==="ArrowDown"||e.key==="ArrowUp") {
      e.preventDefault();
      if($("country-options").hidden){showCountries("");return;}
      if(!opts.length)return;
      highlight=e.key==="ArrowDown"?Math.min(opts.length-1,highlight+1):Math.max(0,highlight-1);
      opts.forEach((o,i)=>o.classList.toggle("highlight",i===highlight));
      opts[highlight].scrollIntoView({block:"nearest"});
    } else if(e.key==="Enter") {
      e.preventDefault();
      const o=opts[highlight>=0?highlight:0];
      if(o&&!$("country-options").hidden){chooseCountry(o.dataset.pick);$("country-search").blur();}
    }
  });
  $("country-options").addEventListener("click",e=>{
    const b=e.target.closest("[data-pick]");if(b)chooseCountry(b.dataset.pick);
  });
  document.addEventListener("click",e=>{
    if(!e.target.closest(".combobox")){closeCountries();$("country-search").value=state.country;}
  });
  $("country-clear").addEventListener("click",()=>chooseCountry(""));

  function syncControls() {
    $("country-search").value=state.country;
    $("country-clear").hidden=!state.country;
    $("category").value=state.category;
    $("era-select").value=String(state.era);
    $("country-chips").innerHTML='<button type="button" class="chip" data-chip="" aria-pressed="'+(!state.country)+'">Whole world</button>'+
      QUICK.filter(([c])=>countries.has(c)).map(([c,label])=>'<button type="button" class="chip" data-chip="'+esc(c)+'" aria-pressed="'+(state.country===c)+'">'+esc(label)+'<small>'+countries.get(c)+'</small></button>').join("");
  }
  $("country-chips").addEventListener("click",e=>{
    const b=e.target.closest("[data-chip]");if(b)chooseCountry(b.dataset.chip);
  });
  $("category").addEventListener("change",e=>{state.category=e.target.value;apply({fit:true});});
  $("era-select").addEventListener("change",e=>{state.era=e.target.value;apply({fit:true});});
  $("era-nav").addEventListener("click",e=>{
    const b=e.target.closest("[data-era-filter]");if(!b||b.disabled)return;
    state.era=b.dataset.eraFilter;apply({fit:true});
  });

  let searchTimer=0;
  async function runSearch() {
    state.q=$("search").value.trim();
    if(state.q) {
      try{await loadSearch();}catch(err){toast("Full-text search is unavailable; searching titles and summaries.");}
    }
    apply({fit:false});
  }
  $("search").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(runSearch,140);});
  $("search").addEventListener("focus",()=>{loadSearch().catch(()=>{});},{once:true});
  $("search-form").addEventListener("submit",async e=>{e.preventDefault();clearTimeout(searchTimer);await runSearch();scrollToTimeline();});

  function resetFilters(render) {
    state.country="";state.category="all";state.era="all";state.q="";state.page=0;
    $("search").value="";
    if(render!==false)apply({fit:true});else apply({fit:false});
  }
  $("reset").addEventListener("click",()=>resetFilters(true));
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-category-link]");if(!b)return;
    e.preventDefault();
    state.country="";state.era="all";state.q="";$("search").value="";
    state.category=b.dataset.categoryLink;apply({fit:true});scrollToTimeline();
  });
  $("khazar-all").addEventListener("click",()=>{
    state.category="all";state.era="all";state.q="";$("search").value="";
    chooseCountry("Khazar Khaganate");scrollToTimeline();
  });


  // Disputed-viewpoint blocks follow the Country/Region and era filters.
  // Each comparison entry carries its own tags in the data: viewpoint_regions (Country/Region
  // names it concerns) and viewpoint_eras (era ids whose span overlaps its period).
  // Untagged blocks stay visible.
  let specialShown=null,specialLoaded=false;
  function viewpointVisible(regions,eraIds) {
    if(state.country&&Array.isArray(regions)&&regions.length&&!regions.includes(state.country))return false;
    if(state.era!=="all"&&Array.isArray(eraIds)&&eraIds.length) {
      const era=eras[Number(state.era)];
      if(!era||!eraIds.includes(era.id))return false;
    }
    return true;
  }
  function visibleSpecial() {
    return entries.filter(e=>e.views&&viewpointVisible(e.viewpoint_regions,e.viewpoint_eras));
  }
  function updateSpecialVisibility() {
    const shown=visibleSpecial();
    const section=$("khazar");
    if(section)section.hidden=shown.length===0;
    document.querySelectorAll('a[href="#khazar"]').forEach(a=>{a.hidden=shown.length===0;});
    const key=shown.map(e=>e.id).join("|");
    if(specialLoaded&&specialShown!==key)renderSpecial().catch(()=>toast("The viewpoint comparison could not be loaded."));
  }
  let specialBound=false;
  async function renderSpecial() {
    const views=visibleSpecial();
    specialLoaded=true;specialShown=views.map(e=>e.id).join("|");
    const loaded=await Promise.all(views.map(e=>detailsFor(e)));
    $("khazar-comparisons").innerHTML=views.map((e,i)=>comparisonHTML(e,loaded[i],"all")).join("");
    if(specialBound)return;
    specialBound=true;
    $("khazar-comparisons").addEventListener("click",async e=>{
      const b=e.target.closest("[data-view]");if(!b)return;
      const box=b.closest("[data-comparison]");
      const entry=byId.get(box.dataset.comparison);
      if(!entry)return;
      const d=await detailsFor(entry);
      box.outerHTML=comparisonHTML(entry,d,b.dataset.view);
    });
  }

  async function init() {
    try {
      const [data,layerData]=await Promise.all([getJSON(ROOT+"data/index.json"),getJSON(ROOT+"data/layers.json")]);
      eras=data.eras;entries=data.entries;layers=layerData;
      entries.sort((a,b)=>a.year-b.year);
      byId=new Map(entries.map(e=>[e.id,e]));
      for(const e of entries)for(const c of e.countries)countries.set(c,(countries.get(c)||0)+1);
      $("stats").innerHTML='<div><strong>'+entries.length.toLocaleString()+'</strong><span>Historical entries</span></div><div><strong>'+eras.length+'</strong><span>Historical ages</span></div><div><strong>'+countries.size.toLocaleString()+'</strong><span>Countries &amp; empires</span></div>';
      $("category").innerHTML=CATS.map(([id,label])=>{
        const n=id==="all"?entries.length:entries.filter(e=>e.cats.includes(id)).length;
        return '<option value="'+id+'">'+esc(label)+" ("+n.toLocaleString()+")</option>";
      }).join("");
      $("era-select").innerHTML='<option value="all">All historical ages</option>'+eras.map((e,i)=>'<option value="'+i+'">'+esc(e.name)+" ("+esc(e.range)+")</option>").join("");

      if(params.get("country")&&countries.has(params.get("country")))state.country=params.get("country");
      if(params.get("category")&&CATS.some(c=>c[0]===params.get("category")))state.category=params.get("category");
      if(params.get("q")){state.q=params.get("q");$("search").value=state.q;await loadSearch().catch(()=>{});}

      const legacy=(params.get("on")||"").split(",").filter(Boolean);
      const requested=params.get("layer");
      if(requested)legacy.push(requested);
      renderLayers();
      apply({fit:Boolean(state.country||state.category!=="all")});
      for(const token of legacy) {
        const id=token.replace(/^x:/,"");
        if(layers.some(l=>l.id===id))await setLayer(id,true);
      }
      if(legacy.length&&params.has("lat")&&params.has("lon")) {
        const lat=Number(params.get("lat")),lon=Number(params.get("lon"));
        if(Number.isFinite(lat)&&Number.isFinite(lon))map.setView([lat,lon],5);
      }

      // Featured sections use a small, balanced selection; the full lists remain in the timeline.
      const dis=entries.filter(e=>e.cats.includes("disarmament"));
      const picks=[0,Math.floor(dis.length/5),Math.floor(dis.length*2/5),Math.floor(dis.length*3/5),Math.floor(dis.length*4/5),dis.length-1];
      $("disarmament-cards").innerHTML=[...new Set(picks)].filter(i=>dis[i]).map(i=>card(dis[i])).join("");

      const kh=$("khazar");
      if("IntersectionObserver" in window) {
        const io=new IntersectionObserver(obs=>{
          if(obs.some(o=>o.isIntersecting)){io.disconnect();renderSpecial().catch(()=>toast("The viewpoint comparison could not be loaded."));}
        },{rootMargin:"600px"});
        io.observe(kh);
      } else await renderSpecial();

      const entry=params.get("entry");
      if(entry&&byId.has(entry))openEntry(entry,{focus:true});
      document.body.dataset.ready="true";
    } catch(err) {
      console.error(err);
      $("result-status").textContent="War history could not be loaded. Please refresh the page.";
    }
  }
  init();
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.globalwarhistory = function () {
   if (document.body.dataset.ready !== "true" || !window.GSCategoryNav) return null;
   var country=state.country || "";
   var atlas=window.GSHistoryAtlas;
   var list=entries.filter(function(e){return !country || (e.countries || []).includes(country);});
   if(atlas && typeof atlas.merge==="function"){
     list=atlas.merge(list,{country:country,category:"all",query:"",era:-1});
   }
   list=list.slice().sort(function(a,b){
     var ay=typeof a.year==="number" && Number.isFinite(a.year)?a.year:Infinity;
     var by=typeof b.year==="number" && Number.isFinite(b.year)?b.year:Infinity;
     return ay-by;
   });
   var defs=CATS.filter(function(c){return c[0]!=="all";}).map(function(c){return [String(c[0]),c[1]];});
   var byCat=new Map();
   list.forEach(function(e){
     var cs=Array.isArray(e.cats) && e.cats.length?e.cats:["uncategorized"];
     cs.forEach(function(c0){
       var c=String(c0);
       if(!defs.some(function(d){return d[0]===c;})){
         defs.push([c,c.replace(/[-_]+/g," ").replace(/^./,function(x){return x.toUpperCase();})]);
       }
       if(!byCat.has(c))byCat.set(c,[]);
       byCat.get(c).push(e);
     });
   });
   function isUS(d){return d[0]==="us" || /^United States\b/i.test(d[1]);}
   defs=defs.filter(isUS).concat(defs.filter(function(d){return !isUS(d);}));

   function show(c,era){
     state.category=c;
     state.era=era;
     $("category").value=c;
     $("search").value="";
     state.q=""; if($("era-select"))$("era-select").value=String(era);
     apply({fit:true});
     var target=$("timeline");
     if(target)target.scrollIntoView({behavior:"auto",block:"start"});
   }
   var result=defs.map(function(d){
     var c=d[0];
     var own=byCat.get(c) || [];
     var parts=[{prefix:country?country+" · ":"",items:own}];
     if(!country && !isUS(d)){
       parts=[
         {prefix:"United States · ",items:own.filter(function(e){return (e.countries || []).includes("United States");})},
         {prefix:"",items:own.filter(function(e){return !(e.countries || []).includes("United States");})}
       ];
     }
     var sections=[];
     parts.forEach(function(part){
       var map=new Map();
       part.items.forEach(function(e){
         var k=e.era;
         if(!map.has(k)){
           var era=eras[k];
           var s={label:part.prefix+(era?era.name:"Undated"),items:[]};
           // A section covering the whole era can open that era directly.
           if(!part.prefix || (country && part.prefix)){
             s.open=function(){show(c,era?String(k):"all");};
           }
           map.set(k,s);
           sections.push(s);
         }
         map.get(k).items.push({
           id:e.id,
           label:String(e.title || e.id)+(e.date?" — "+e.date:""),
           open:function(){openEntry(e.id);}
         });
       });
     });
     return {id:c,label:d[1],sections:sections,overview:function(){show(c,"all");}};
   }).filter(function(g){return g.sections.length;});
   if(!country){
     layers.forEach(function(l){
       var name=String(l.name || l.id);
       var target="major";
       if(/American|United States|Korean War|Vietnam/i.test(name))target="us";
       else if(/castle|siege/i.test(name))target="sieges";
       else if(/air defence|air defense|missile|SAM|drone|UAV|radar|lasers|MH17/i.test(name))target="naval";
       else if(/nuclear|atomic|Hibakusha/i.test(name))target="atrocities";
       var g=result.find(function(x){return x.id===target;});
       if(!g){
         var key="map:"+String(l.group || "maps");
         g=result.find(function(x){return x.id===key;});
         if(!g){g={id:key,label:String(l.group || "Maps"),sections:[]};result.push(g);}
       }
       var s=g.sections.find(function(x){return x.label==="Map layers";});
       if(!s){s={label:"Map layers",items:[]};g.sections.push(s);}
       s.items.push({id:"map:"+l.id,label:name,open:function(){
         setLayer(l.id,true);
         var target=$("workspace");
         if(target)target.scrollIntoView({behavior:"auto",block:"start"});
       }});
     });
   }
   return result;
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.globalwarhistory = function () {
    if (document.body.dataset.ready !== "true") return null;
    return {
      getMap: function () { return map; },
      getGroups: function () {
        var byCat = new Map();
        CATS.forEach(function (c) {
          if (c[0] !== "all") byCat.set(c[0], { id: c[0], name: c[1], layers: [] });
        });
        layers.forEach(function (l) {
          var name = String(l.name || l.id);
          var target = "major";
          if (/American|United States|Korean War|Vietnam|King Philip|French and Indian|War of 1812|Civil War|Spanish-American/i.test(name)) target = "us";
          else if (/castle|siege/i.test(name)) target = "sieges";
          else if (/air defence|air defense|missile|SAM|drone|UAV|radar|lasers|MH17|naval/i.test(name)) target = "naval";
          else if (/nuclear|atomic|Hibakusha/i.test(name)) target = "atrocities";
          if (!byCat.has(target)) byCat.set(target, { id: target, name: String(l.group || target), layers: [] });
          var cached = extraData.get(l.id);
          var cnt = Array.isArray(cached) ? cached.length : (typeof l.count === "number" ? l.count : 0);
          byCat.get(target).layers.push({
            id: l.id,
            name: name,
            color: l.color || "#e5b869",
            count: cnt,
            active: active.has(l.id)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) { setLayer(id, on); },
      clearAll: function () {
        Array.from(active).forEach(function (id) { setLayer(id, false); });
      },
      getPins: function () {
        var out = [];
        active.forEach(function (id) {
          var l = layers.find(function (x) { return x.id === id; });
          var pts = extraData.get(id) || [];
          var col = (l && l.color) || "#e5b869";
          pts.forEach(function (p) {
            if (Array.isArray(p) && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1]))) {
              out.push({ lat: Number(p[0]), lon: Number(p[1]), color: col, label: String(p[2] || (l && l.name) || id) });
            }
          });
        });
        return out;
      }
    };
  };
})();
