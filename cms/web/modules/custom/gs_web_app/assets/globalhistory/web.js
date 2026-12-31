/* globalhistory.app Website View. The 3D globe is a separate page. */
(function () {
  "use strict";
  const $=id=>document.getElementById(id);
  const V=document.body.dataset.version||"";
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const norm=s=>String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const url=p=>p+(p.includes("?")?"&":"?")+"v="+encodeURIComponent(V);
  const getJSON=p=>fetch(url(p)).then(r=>{if(!r.ok)throw new Error("Unable to load "+p+" ("+r.status+")");return r.json();});

  const CATS=[
    ["all","All"],
    ["milestones","Milestones & Civilizations"],
    ["archaeology","Archaeology & Ancient Ruins"],
    ["us","United States History"],
    ["inventions","Inventions, Wonders & Trade Routes"],
    ["disarmament","Civilian Disarmament & Authoritarian Regimes"],
    ["atrocities","Mass Atrocities & Repression"],
    ["empires-regimes","Ottoman Empire & Communist Regimes"],
    ["khazar","Disputed Viewpoints / Khazar Studies"]
  ];
  const QUICK=["United States","Roman Empire","Greece","Egypt","Mesopotamia","Persia","China","Britain","Ottoman Empire","Khazar Khaganate","Russia / USSR","Germany"];
  const ALIASES={
    "United States":"USA US America",
    "Roman Empire":"Rome Roman Republic",
    "Greece":"Greek Hellenic",
    "Persia":"Iran Achaemenid",
    "Britain":"United Kingdom UK England Great Britain",
    "Russia / USSR":"Soviet Union Russia USSR",
    "Khazar Khaganate":"Khazars Khazaria"
  };

  let eras=[],entries=[],byId=new Map(),viewpoints=[],filtered=[],nations=new Map();
  const state={country:"",category:"all",query:"",era:-1,layers:{history:true,archaeology:true}};
  const detailCache=new Map();
  const LP=window.GSLaunchPresentation;
  function presentEntry(e){
    return LP?LP.html({id:e.id,title:e.title,fallback:function(){return {title:e.title,desc:e.summary,date:e.date,location:e.location,image:e.image?url(e.image):"",lat:e.lat,lon:e.lon,globeUrl:globeURL(e)};}}):"";
  }
  function presentHistoryLayer(k){
    const title=k==="archaeology"?"Archaeology":"History";
    const list=(filtered.length?filtered:entries).filter(e=>e.layer===k);
    const all=list.length?list:entries.filter(e=>e.layer===k);
    return {id:k,ids:all.slice(0,20).map(e=>e.id),title:title,fallback:function(){
      const e=all[0];
      return {title:title,desc:e?e.summary:"",image:e&&e.image?url(e.image):"",lat:e?e.lat:NaN,lon:e?e.lon:NaN};
    }};
  }
  function renderHistoryLayerLaunchers(){
    if(!LP)return;
    const toggles=document.querySelector(".layer-toggles");if(!toggles)return;
    let box=document.getElementById("gs-history-layer-presentations");
    if(!box){box=document.createElement("div");box.id="gs-history-layer-presentations";box.className="gs-launch-layer-list";toggles.insertAdjacentElement("afterend",box);}
    const keys=["history","archaeology"].filter(k=>state.layers[k]);
    box.hidden=!keys.length||!entries.length;
    box.replaceChildren();
    keys.forEach(k=>{
      const b=LP.create(presentHistoryLayer(k));
      b.querySelector("span").textContent="Launch Presentation · "+(k==="archaeology"?"Archaeology":"History");
      box.appendChild(b);
    });
  }
  let limits={},observer=null,searchIndex=new Map(),fullSearchLoaded=false,fullSearchPromise=null;
  let presentation=null,playTimer=null,lastFocus=null,currentPopup=null;

  function loadEra(i){
    if(!detailCache.has(i)){
      detailCache.set(i,getJSON("/globalhistory-web/data/"+eras[i].id+".json").catch(err=>{detailCache.delete(i);throw err;}));
    }
    return detailCache.get(i);
  }
  async function detail(e){const d=await loadEra(e.era);return d[e.id]||{};}
  function loadAllDetails(){
    if(!fullSearchPromise){
      fullSearchPromise=Promise.all(eras.map((_,i)=>loadEra(i))).then(all=>{
        entries.forEach(e=>{
          const d=all[e.era][e.id];
          if(d)searchIndex.set(e.id,baseSearch(e)+" "+norm(d.summary+" "+(d.details||[]).map(x=>x.join(" ")).join(" ")));
        });
        fullSearchLoaded=true;
      }).catch(err=>{fullSearchPromise=null;throw err;});
    }
    return fullSearchPromise;
  }
  function baseSearch(e){return norm([e.title,e.alias||"",e.date,e.location,e.nations.join(" "),e.summary,eras[e.era].name].join(" "));}

  // Map
  const shell=$("map-shell");
  const map=L.map("leaflet-map",{zoomControl:true,attributionControl:false,worldCopyJump:true,minZoom:1,maxZoom:19,preferCanvas:true,scrollWheelZoom:false});
  map.setView([25,10],2);
  const esri=name=>"https://server.arcgisonline.com/ArcGIS/rest/services/"+name+"/MapServer/tile/{z}/{y}/{x}";
  const BASES={
    satellite:{url:esri("World_Imagery"),max:19,attr:"Esri, Maxar, Earthstar Geographics"},
    street:{url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",max:19,attr:"© OpenStreetMap contributors"},
    topo:{url:esri("World_Topo_Map"),max:19,attr:"Esri, USGS, NOAA"},
    dark:{url:esri("Canvas/World_Dark_Gray_Base"),max:16,attr:"Esri, HERE, Garmin",labels:esri("Canvas/World_Dark_Gray_Reference")}
  };
  let baseLayers=[];
  function setBase(name){
    if(!BASES[name])name="satellite";
    baseLayers.forEach(l=>map.removeLayer(l));
    const b=BASES[name];
    baseLayers=[L.tileLayer(b.url,{maxZoom:19,maxNativeZoom:b.max,keepBuffer:2}).addTo(map)];
    if(b.labels)baseLayers.push(L.tileLayer(b.labels,{maxZoom:19,maxNativeZoom:b.max,opacity:.9}).addTo(map));
    $("base-map").value=name;
    $("map-attribution").textContent=b.attr;
  }
  setBase("satellite");
  $("base-map").addEventListener("change",e=>setBase(e.target.value));
  map.on("click",()=>map.scrollWheelZoom.enable());
  map.on("mouseout",()=>map.scrollWheelZoom.disable());

  const renderer=L.canvas({padding:.3});
  const pins=L.layerGroup().addTo(map);
  const selectedLayer=L.layerGroup().addTo(map);
  const grid=L.layerGroup();
  for(let lat=-80;lat<=80;lat+=20)L.polyline([[lat,-540],[lat,540]],{color:"#ffffff",weight:1,opacity:.55,interactive:false}).addTo(grid);
  for(let lon=-540;lon<=540;lon+=20)L.polyline([[-85,lon],[85,lon]],{color:"#ffffff",weight:1,opacity:.55,interactive:false}).addTo(grid);
  $("grid-toggle").addEventListener("click",()=>{
    const on=!map.hasLayer(grid);
    if(on)grid.addTo(map);else map.removeLayer(grid);
    $("grid-toggle").setAttribute("aria-pressed",String(on));
  });

  function mapEntries(){return state.era<0?filtered:filtered.filter(e=>e.era===state.era);}
  function renderPins(){
    pins.clearLayers();
    const list=mapEntries();
    for(const e of list){
      if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon))continue;
      const m=L.circleMarker([e.lat,e.lon],{
        renderer,radius:5,weight:1.2,color:"#101827",
        fillColor:e.layer==="archaeology"?"#5eead4":"#f3c969",fillOpacity:.92
      });
      m.bindTooltip(esc(e.title),{direction:"top",offset:[0,-4]});
      m.on("click",()=>openEntry(e.id));
      pins.addLayer(m);
    }
    $("map-count").textContent=list.length.toLocaleString()+" locations · Gold: History · Teal: Archaeology";
    shell.dataset.pins=String(list.length);
  }
  function fitMap(){
    const list=mapEntries();
    if(!list.length){map.setView([25,10],2);return;}
    if(!state.country&&state.category==="all"&&!state.query&&state.era<0){
      map.setView([25,10],window.innerWidth<700?1:2);return;
    }
    if(list.length===1){map.setView([list[0].lat,list[0].lon],6);return;}
    map.fitBounds(L.latLngBounds(list.map(e=>[e.lat,e.lon])),{padding:[35,35],maxZoom:7,animate:false});
  }
  function mark(e,zoom){
    selectedLayer.clearLayers();
    L.circleMarker([e.lat,e.lon],{radius:10,color:"#fff",weight:3,fillColor:"#22c55e",fillOpacity:1,interactive:false}).addTo(selectedLayer);
    map.setView([e.lat,e.lon],zoom||6,{animate:false});
  }
  $("map-reset").addEventListener("click",()=>{selectedLayer.clearLayers();fitMap();});
  function resizeMap(){map.invalidateSize({pan:false});}
  new ResizeObserver(resizeMap).observe(shell);

  function nativeFullscreen(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
  function syncFullscreen(on){
    shell.classList.toggle("map-fullscreen",on);
    document.documentElement.classList.toggle("map-lock",on);
    const b=$("map-fullscreen");
    b.setAttribute("aria-pressed",String(on));
    b.textContent=on?"⛶ Exit full screen":"⛶ Full screen";
    if(!on&&$("popup").parentElement!==document.body)document.body.appendChild($("popup"));
    requestAnimationFrame(resizeMap);
  }
  async function setFullscreen(on){
    if(on){
      syncFullscreen(true);
      const req=shell.requestFullscreen||shell.webkitRequestFullscreen;
      if(req){
        try{await req.call(shell);}catch(err){/* CSS modal remains available. */}
      }
    }else{
      if(nativeFullscreen()){
        try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch(err){}
      }
      syncFullscreen(false);
    }
  }
  $("map-fullscreen").addEventListener("click",()=>setFullscreen(!shell.classList.contains("map-fullscreen")));
  function fullscreenChanged(){
    if(!nativeFullscreen()&&shell.classList.contains("map-fullscreen"))syncFullscreen(false);
    else requestAnimationFrame(resizeMap);
  }
  document.addEventListener("fullscreenchange",fullscreenChanged);
  document.addEventListener("webkitfullscreenchange",fullscreenChanged);

  // Filtering
  function matches(e,ignoreEra){
    if(!state.layers[e.layer])return false;
    if(state.country&&!e.nations.includes(state.country))return false;
    if(state.category!=="all"&&!e.cats.includes(state.category))return false;
    if(!ignoreEra&&state.era>=0&&e.era!==state.era)return false;
    if(state.query){
      const hay=searchIndex.get(e.id)||"";
      const terms=norm(state.query).split(/\s+/).filter(Boolean);
      if(!terms.every(t=>hay.includes(t)))return false;
    }
    return true;
  }

  function apply(options={}){
    renderLayerCards();
    filtered=entries.filter(e=>matches(e,true));
    limits={};
    const shown=mapEntries();
    $("result-count").textContent=shown.length.toLocaleString()+" of "+entries.length.toLocaleString()+" entries";
    $("timeline-title").textContent=state.country?state.country+" through the ages":"History through the ages";
    renderChips();renderEraNav();renderEras();renderPins();
    renderHistoryLayerLaunchers();
    renderViewpoints();
    if(presentation)closePresentation();
    selectedLayer.clearLayers();
    if(options.fit!==false)fitMap();
    updateURL();
  }

  function updateURL(){
    const q=new URLSearchParams();
    const preview=new URLSearchParams(location.search).get("brand_preview");
    if(preview)q.set("brand_preview",preview);
    if(state.country)q.set("country",state.country);
    if(state.category!=="all")q.set("category",state.category);
    if(state.query)q.set("q",state.query);
    if(state.era>=0)q.set("era",eras[state.era].id);
    const s=q.toString();
    history.replaceState(null,"",location.pathname+(s?"?"+s:"")+location.hash);
  }

  function renderChips(){
    const list=QUICK.filter(n=>nations.has(n));
    $("country-chips").innerHTML='<button type="button" class="chip" data-country="" aria-pressed="'+(!state.country)+'">Whole world</button>'+
      list.map(n=>'<button type="button" class="chip" data-country="'+esc(n)+'" aria-pressed="'+(state.country===n)+'">'+esc(n)+'</button>').join("");
  }
  function chooseCountry(n){
    state.country=n;
    $("country-search").value=n;
    closeCountries();
    apply();
  }
  $("country-chips").addEventListener("click",ev=>{
    const b=ev.target.closest("[data-country]");
    if(b)chooseCountry(b.dataset.country);
  });

  let countryOptions=[],highlight=-1;
  function closeCountries(){
    $("country-list").hidden=true;
    $("country-search").setAttribute("aria-expanded","false");
    $("country-search").removeAttribute("aria-activedescendant");
    highlight=-1;
  }
  function showCountries(query){
    const q=norm(query||"").trim();
    const all=Array.from(nations.keys()).sort((a,b)=>a.localeCompare(b));
    const found=all.filter(n=>!q||norm(n+" "+(ALIASES[n]||"")).includes(q));
    found.sort((a,b)=>{
      const aq=norm(a).startsWith(q)?0:1,bq=norm(b).startsWith(q)?0:1;
      if(q&&aq!==bq)return aq-bq;
      return (nations.get(b)-nations.get(a))||a.localeCompare(b);
    });
    countryOptions=(q?[]:[""]).concat(found);
    highlight=-1;
    $("country-list").innerHTML=countryOptions.length?countryOptions.map((n,i)=>
      '<div class="country-option" role="option" id="country-opt-'+i+'" data-index="'+i+'" aria-selected="'+(state.country===n)+'"><b>'+esc(n||"Whole world")+'</b><span>'+(n?nations.get(n):entries.length)+'</span></div>'
    ).join(""):'<div class="country-option">No matching country or empire</div>';
    $("country-list").hidden=false;
    $("country-search").setAttribute("aria-expanded","true");
  }
  $("country-search").addEventListener("focus",()=>{showCountries("");$("country-search").select();});
  $("country-search").addEventListener("input",e=>showCountries(e.target.value));
  $("country-search").addEventListener("keydown",ev=>{
    if(ev.key==="ArrowDown"||ev.key==="ArrowUp"){
      ev.preventDefault();
      if($("country-list").hidden)showCountries("");
      if(!countryOptions.length)return;
      highlight=ev.key==="ArrowDown"?Math.min(countryOptions.length-1,highlight+1):Math.max(0,highlight-1);
      document.querySelectorAll(".country-option").forEach((el,i)=>el.classList.toggle("highlight",i===highlight));
      const el=$("country-opt-"+highlight);
      if(el){el.scrollIntoView({block:"nearest"});$("country-search").setAttribute("aria-activedescendant",el.id);}
    }else if(ev.key==="Enter"){
      ev.preventDefault();
      if(!$("country-list").hidden&&countryOptions.length)chooseCountry(countryOptions[highlight>=0?highlight:0]);
    }else if(ev.key==="Escape"){
      $("country-search").value=state.country;closeCountries();
    }
  });
  $("country-list").addEventListener("mousedown",ev=>ev.preventDefault());
  $("country-list").addEventListener("click",ev=>{
    const b=ev.target.closest("[data-index]");
    if(b)chooseCountry(countryOptions[Number(b.dataset.index)]);
  });
  $("country-toggle").addEventListener("click",()=>{
    if($("country-list").hidden){$("country-search").focus();showCountries("");}
    else closeCountries();
  });
  document.addEventListener("click",ev=>{
    if(!ev.target.closest(".picker")){
      closeCountries();
      $("country-search").value=state.country;
    }
  });

  $("category").addEventListener("change",e=>{state.category=e.target.value;apply();});
  let searchTimer=0;
  $("search").addEventListener("input",e=>{
    clearTimeout(searchTimer);
    searchTimer=setTimeout(()=>{
      state.query=e.target.value.trim();
      apply();
      if(state.query&&!fullSearchLoaded){
        loadAllDetails().then(()=>{if(state.query)apply({fit:false});}).catch(()=>{});
      }
    },140);
  });
  document.querySelectorAll("[data-layer]").forEach(b=>b.addEventListener("click",()=>{
    const k=b.dataset.layer;state.layers[k]=!state.layers[k];
    b.setAttribute("aria-pressed",String(state.layers[k]));apply();
  }));
  $("reset").addEventListener("click",()=>{
    state.country="";state.category="all";state.query="";state.era=-1;
    state.layers.history=true;state.layers.archaeology=true;
    $("country-search").value="";$("category").value="all";$("search").value="";
    document.querySelectorAll("[data-layer]").forEach(b=>b.setAttribute("aria-pressed","true"));
    apply();
  });

  // Chronological cards
  function renderEraNav(){
    const counts=eras.map(()=>0);
    filtered.forEach(e=>counts[e.era]++);
    $("era-nav").innerHTML='<button type="button" class="era-btn" data-era="-1" aria-pressed="'+(state.era<0)+'">All ages<small>'+filtered.length.toLocaleString()+' entries</small></button>'+
      eras.map((er,i)=>'<button type="button" class="era-btn" data-era="'+i+'" aria-pressed="'+(state.era===i)+'">'+esc(er.name)+'<small>'+counts[i].toLocaleString()+' entries</small></button>').join("");
  }
  $("era-nav").addEventListener("click",ev=>{
    const b=ev.target.closest("[data-era]");if(!b)return;
    state.era=Number(b.dataset.era);apply();
  });

  function globeURL(e){
    const q=new URLSearchParams({layer:e.layer,entry:e.id,lat:String(e.lat),lon:String(e.lon)});
    return "/app/globe/?"+q.toString();
  }
  function card(e){
    const first='<button type="button" class="btn" data-read="'+esc(e.id)+'">Read study</button>'+
      '<button type="button" class="btn" data-play="'+esc(e.id)+'">Play in 2D</button>';
    return '<article class="card" data-id="'+esc(e.id)+'">'+
      '<button type="button" class="card-image" data-read="'+esc(e.id)+'" aria-label="Read '+esc(e.title)+'"><img src="'+esc(url(e.image))+'" alt="'+esc(e.title)+'" loading="lazy" decoding="async" width="800" height="500"></button>'+
      '<div class="card-body"><div class="card-meta"><span>'+esc(e.date)+'</span><span class="tag">'+(e.layer==="archaeology"?"Archaeology":"History")+'</span></div>'+
      '<h4><button type="button" class="card-title" data-read="'+esc(e.id)+'">'+esc(e.title)+'</button></h4>'+
      '<p class="card-summary">'+esc(e.summary)+'</p><p class="card-location" title="'+esc(e.location)+'">'+esc(e.location)+'</p></div>'+
      '<div class="card-actions">'+first+'<a class="btn primary" href="'+esc(globeURL(e))+'">Open in 3D</a>'+presentEntry(e)+'</div></article>';
  }

  function renderEraContent(i){
    const section=$("era-"+eras[i].id);if(!section)return;
    const list=filtered.filter(e=>e.era===i);
    const limit=limits[i]||(state.era>=0?12:6);
    section.querySelector(".cards").innerHTML=list.slice(0,limit).map(card).join("");
    const more=section.querySelector(".more");
    more.innerHTML=list.length>limit?'<button type="button" class="btn" data-more="'+i+'">Show more ('+(list.length-limit).toLocaleString()+' remaining)</button>':"";
    section.dataset.rendered="true";
  }
  function renderEras(){
    if(observer)observer.disconnect();
    const visible=eras.map((er,i)=>i).filter(i=>(state.era<0||state.era===i)&&filtered.some(e=>e.era===i));
    if(!visible.length){
      $("eras").innerHTML='<div class="empty">No entries match these filters. Try another country, category, or search.</div>';
      return;
    }
    $("eras").innerHTML=visible.map(i=>{
      const er=eras[i],count=filtered.filter(e=>e.era===i).length;
      return '<section class="era-section" id="era-'+er.id+'" data-era-section="'+i+'"><div class="era-head"><div><h3>'+esc(er.name)+'</h3><span class="era-range">'+esc(er.range)+'</span></div><span class="era-count">'+count.toLocaleString()+(count===1?" entry":" entries")+'</span></div><div class="cards"></div><div class="more"></div></section>';
    }).join("");
    // Render the first eras immediately and the remainder as the reader approaches them.
    visible.slice(0,2).forEach(renderEraContent);
    if("IntersectionObserver" in window){
      observer=new IntersectionObserver(records=>{
        records.forEach(r=>{
          if(r.isIntersecting){
            const i=Number(r.target.dataset.eraSection);
            if(r.target.dataset.rendered!=="true")renderEraContent(i);
            observer.unobserve(r.target);
          }
        });
      },{rootMargin:"900px 0px"});
      visible.slice(2).forEach(i=>{
        const s=$("era-"+eras[i].id);
        s.style.minHeight="120px";
        observer.observe(s);
      });
    }else visible.slice(2).forEach(renderEraContent);
  }

  $("eras").addEventListener("click",ev=>{
    const more=ev.target.closest("[data-more]");
    if(more){
      const i=Number(more.dataset.more);
      limits[i]=(limits[i]||(state.era>=0?12:6))+12;
      renderEraContent(i);return;
    }
    const play=ev.target.closest("[data-play]");
    if(play){startPresentation(play.dataset.play);return;}
    const read=ev.target.closest("[data-read]");
    if(read)openEntry(read.dataset.read);
  });

  // Presentation
  function stopPlay(){
    clearInterval(playTimer);playTimer=null;
    $("pres-play").textContent="Play";$("pres-play").setAttribute("aria-pressed","false");
  }
  function closePresentation(){
    stopPlay();presentation=null;$("presentation").hidden=true;selectedLayer.clearLayers();
  }
  function showPresentation(){
    if(!presentation)return;
    const e=presentation.list[presentation.index];
    $("presentation").hidden=false;
    $("presentation-step").textContent=(presentation.index+1)+" / "+presentation.list.length+" · "+e.date+" · "+eras[e.era].name;
    $("presentation-title").textContent=e.title;
    $("presentation-text").textContent=e.summary;
    $("pres-prev").disabled=presentation.index===0;
    $("pres-next").disabled=presentation.index===presentation.list.length-1;
    mark(e,5);
  }
  function startPresentation(id){
    let list=mapEntries().slice();
    let index=id?list.findIndex(e=>e.id===id):0;
    if(id&&index<0){list=[byId.get(id)];index=0;}
    if(!list.length)return;
    if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();
    stopPlay();presentation={list,index};
    showPresentation();
    $("map-section").scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  }
  function step(delta){
    if(!presentation)return;
    const n=presentation.index+delta;
    if(n<0||n>=presentation.list.length){stopPlay();return;}
    presentation.index=n;showPresentation();
  }
  $("start-presentation").addEventListener("click",()=>startPresentation(null));
  $("pres-prev").addEventListener("click",()=>step(-1));
  $("pres-next").addEventListener("click",()=>step(1));
  $("pres-close").addEventListener("click",closePresentation);
  $("pres-read").addEventListener("click",()=>{if(presentation){stopPlay();openEntry(presentation.list[presentation.index].id);}});
  $("pres-play").addEventListener("click",()=>{
    if(playTimer){stopPlay();return;}
    if(!presentation)return;
    $("pres-play").textContent="Pause";$("pres-play").setAttribute("aria-pressed","true");
    playTimer=setInterval(()=>step(1),6000);
  });

  // Popups
  const popup=$("popup");
  function resetPopupPosition(){
    if(window.GS_DISCARD_WINDOW_STATE)window.GS_DISCARD_WINDOW_STATE(popup);
    popup.classList.remove("full","minimized");
    popup.removeAttribute("style");
    $("popup-min").setAttribute("aria-label","Minimize window");
    $("popup-full").setAttribute("aria-label","Full screen window");
  }
  function showPopup(title,html,id){
    if(popup.hidden)lastFocus=document.activeElement;
    if(nativeFullscreen()===shell)shell.appendChild(popup);
    else if(popup.parentElement!==document.body)document.body.appendChild(popup);
    resetPopupPosition();
    $("popup-title").textContent=title;
    $("popup-body").innerHTML=html;
    $("popup-body").scrollTop=0;
    const entry=id&&byId.get(id);
    if(entry&&LP)$("popup-body").insertAdjacentHTML("beforeend",'<div class="detail-actions gs-launch-detail">'+presentEntry(entry)+'</div>');
    popup.hidden=false;currentPopup=id||null;
    $("popup-close").focus({preventScroll:true});
  }
  function closePopup(){
    popup.hidden=true;currentPopup=null;
    if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});
  }
  async function openEntry(id){
    const e=byId.get(id);if(!e)return;
    if(e.id==="khazar-disputed-viewpoints"){
      showPopup(e.title,'<p class="detail-meta">'+esc(e.date)+'</p><p class="detail-text">'+esc(e.summary)+'</p>'+viewpoints.map(v=>debateHTML(v,"popup")).join(""),id);
      return;
    }
    const base='<img class="detail-image" src="'+esc(url(e.image))+'" alt="'+esc(e.title)+'">';
    showPopup(e.title,base+'<p class="detail-meta">'+esc(e.date)+' · '+esc(e.location)+'</p><p class="detail-text">'+esc(e.summary)+'</p>',id);
    try{
      const d=await detail(e);
      if(currentPopup!==id||popup.hidden)return;
      const caption=d.caption&&norm(d.caption)!==norm(e.title)?'<p class="detail-caption">'+esc(d.caption)+'</p>':'<div style="height:16px"></div>';
      $("popup-body").innerHTML=base+caption+
        '<p class="detail-meta">'+esc(e.date)+' · '+esc(eras[e.era].name)+'<br>'+esc(e.location)+'</p>'+
        '<div class="nation-tags">'+e.nations.map(n=>'<button type="button" class="chip" data-popup-country="'+esc(n)+'">'+esc(n)+'</button>').join("")+'</div>'+
        '<p class="detail-text">'+esc(d.summary||e.summary)+'</p>'+
        (d.details||[]).map(([k,v])=>'<div class="detail-section"><h3>'+esc(k)+'</h3><p class="detail-text">'+esc(v)+'</p></div>').join("")+
        '<div class="detail-actions"><button type="button" class="btn" data-popup-play="'+esc(e.id)+'">Play in 2D</button><a class="btn primary" href="'+esc(globeURL(e))+'">Open in 3D</a>'+presentEntry(e)+'</div>';
    }catch(err){
      if(currentPopup===id)$("popup-body").insertAdjacentHTML("beforeend",'<p class="detail-text">The full study could not be loaded. Please close this window and try again.</p>');
    }
  }
  popup.addEventListener("click",ev=>{
    const c=ev.target.closest("[data-popup-country]");
    if(c){closePopup();if(nativeFullscreen()||shell.classList.contains("map-fullscreen"))setFullscreen(false);chooseCountry(c.dataset.popupCountry);return;}
    const p=ev.target.closest("[data-popup-play]");
    if(p){closePopup();startPresentation(p.dataset.popupPlay);}
  });
  $("popup-close").addEventListener("click",closePopup);
  $("popup-min").addEventListener("click",()=>{
    const min=!popup.classList.contains("minimized");
    if(min&&popup.classList.contains("full"))popup.classList.remove("full");
    popup.classList.toggle("minimized",min);
    if(window.GS_SYNC_WINDOW_STATE)window.GS_SYNC_WINDOW_STATE(popup);
    if(min){
      const r=popup.getBoundingClientRect();
      place(Math.max(8,Math.min(r.left,window.innerWidth-r.width-8)),Math.max(8,window.innerHeight-popup.offsetHeight-8));
    }
    $("popup-min").setAttribute("aria-label",min?"Restore window":"Minimize window");
    $("popup-min").title=min?"Restore window":"Minimize window";
  });
  $("popup-full").addEventListener("click",()=>{
    const full=!popup.classList.contains("full");
    popup.classList.remove("minimized");
    popup.classList.toggle("full",full);
    $("popup-full").setAttribute("aria-label",full?"Exit full screen window":"Full screen window");
    $("popup-full").title=full?"Exit full screen window":"Full screen window";
  });
  function place(left,top,width,height){
    const r=popup.getBoundingClientRect();
    popup.style.transform="none";
    popup.style.left=left+"px";popup.style.top=top+"px";
    popup.style.width=(width==null?r.width:width)+"px";
    if(!popup.classList.contains("minimized"))popup.style.height=(height==null?r.height:height)+"px";
  }
  function drag(handle,mode){
    handle.addEventListener("pointerdown",ev=>{
      if(ev.button!==0||popup.classList.contains("full"))return;
      if(mode==="move"&&ev.target.closest("button"))return;
      ev.preventDefault();
      const r=popup.getBoundingClientRect(),x=ev.clientX,y=ev.clientY;
      handle.setPointerCapture(ev.pointerId);
      function move(e){
        const dx=e.clientX-x,dy=e.clientY-y;
        if(mode==="move"){
          place(Math.max(0,Math.min(window.innerWidth-80,r.left+dx)),Math.max(0,Math.min(window.innerHeight-48,r.top+dy)));
        }else{
          place(r.left,r.top,Math.max(Math.min(280,window.innerWidth),Math.min(window.innerWidth-r.left,r.width+dx)),Math.max(180,Math.min(window.innerHeight-r.top,r.height+dy)));
        }
      }
      function end(){
        handle.removeEventListener("pointermove",move);
        handle.removeEventListener("pointerup",end);
        handle.removeEventListener("pointercancel",end);
      }
      handle.addEventListener("pointermove",move);
      handle.addEventListener("pointerup",end);
      handle.addEventListener("pointercancel",end);
    });
  }
  drag($("popup-head"),"move");drag($("popup-resize"),"resize");
  window.addEventListener("resize",()=>{
    if(popup.hidden||popup.classList.contains("full")||!popup.style.left)return;
    const r=popup.getBoundingClientRect();
    const w=Math.min(r.width,window.innerWidth),h=Math.min(r.height,window.innerHeight);
    place(Math.max(0,Math.min(r.left,window.innerWidth-w)),Math.max(0,Math.min(r.top,window.innerHeight-h)),w,h);
  });
  document.addEventListener("keydown",ev=>{
    if(ev.key!=="Escape")return;
    if(!popup.hidden){closePopup();return;}
    if(shell.classList.contains("map-fullscreen"))setFullscreen(false);
  });


  // Disputed-viewpoint blocks follow the Country/Region and era filters.
  // Each block carries its own tags in the data: regions (Country/Region names it concerns)
  // and eras (era ids whose span overlaps its period). Untagged blocks stay visible.
  function viewpointVisible(regions,eraIds){
    if(state.country&&Array.isArray(regions)&&regions.length&&!regions.includes(state.country))return false;
    if(state.era>=0&&Array.isArray(eraIds)&&eraIds.length){
      const era=eras[state.era];
      if(!era||!eraIds.includes(era.id))return false;
    }
    return true;
  }
  function renderViewpoints(){
    const shown=viewpoints.filter(v=>viewpointVisible(v.regions,v.eras));
    const box=$("khazar-views");
    if(box){
      const key=shown.map(v=>v.id).join("|");
      if(box.dataset.shown!==key){box.innerHTML=shown.map(v=>debateHTML(v,"page")).join("");box.dataset.shown=key;}
    }
    const section=$("khazar-section");
    if(section)section.hidden=shown.length===0;
    const nav=$("khazar-nav");
    if(nav)nav.hidden=shown.length===0;
  }
  // Disputed viewpoints
  function debateHTML(v,prefix){
    return '<article class="debate" data-debate="'+esc(v.id)+'"><div class="debate-head"><h3>'+esc(v.title)+'</h3><div class="view-switch" role="group" aria-label="Choose viewpoint">'+
      '<button type="button" data-view="all" aria-pressed="true">Side by side</button>'+
      v.views.map((x,i)=>'<button type="button" data-view="'+i+'" aria-pressed="false">'+esc(v.id==="khazar-legends"?"Tradition "+(i+1):x.label)+'</button>').join("")+
      '</div></div><p>'+esc(v.intro)+'</p><div class="views">'+
      v.views.map((x,i)=>'<div class="view" data-view-panel="'+i+'"><span class="view-label">'+esc(x.label)+'</span><h4>'+esc(x.title)+'</h4>'+x.text.map(t=>'<p>'+esc(t)+'</p>').join("")+'</div>').join("")+
      '</div></article>';
  }
  document.addEventListener("click",ev=>{
    const b=ev.target.closest("[data-view]");if(!b)return;
    const box=b.closest(".debate"),choice=b.dataset.view;
    box.querySelectorAll("[data-view]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    box.querySelectorAll("[data-view-panel]").forEach(x=>x.hidden=choice!=="all"&&x.dataset.viewPanel!==choice);
    box.querySelector(".views").classList.toggle("single",choice!=="all");
  });
  $("khazar-filter").addEventListener("click",()=>{
    state.category="all";$("category").value="all";state.era=-1;
    chooseCountry("Khazar Khaganate");
    $("timeline").scrollIntoView();
  });

  document.addEventListener("click",ev=>{
    const a=ev.target.closest&&ev.target.closest("a[href]");
    if(!a)return;
    const u=new URL(a.getAttribute("href"),location.href);
    if(u.origin!==location.origin)ev.preventDefault();
  },true);

  async function init(){
    try{
      const data=await getJSON("/globalhistory-web/data/index.json");
      eras=data.eras;entries=data.entries;viewpoints=data.viewpoints||[];
      entries.forEach(e=>{
        byId.set(e.id,e);searchIndex.set(e.id,baseSearch(e));
        e.nations.forEach(n=>nations.set(n,(nations.get(n)||0)+1));
      });
      $("category").innerHTML=CATS.map(([k,n])=>'<option value="'+k+'">'+esc(n)+(k==="all"?"":" ("+entries.filter(e=>e.cats.includes(k)).length+")")+'</option>').join("");
      const q=new URLSearchParams(location.search);
      if(q.get("country")&&nations.has(q.get("country")))state.country=q.get("country");
      if(CATS.some(c=>c[0]===q.get("category")))state.category=q.get("category");
      if(q.get("q"))state.query=q.get("q");
      const ei=eras.findIndex(e=>e.id===q.get("era"));if(ei>=0)state.era=ei;
      $("country-search").value=state.country;$("category").value=state.category;$("search").value=state.query;
      apply();
      if(state.query)loadAllDetails().then(()=>apply({fit:false})).catch(()=>{});
      document.body.dataset.ready="true";
      if(q.get("entry")&&byId.has(q.get("entry")))openEntry(q.get("entry"));
      loadLayerCards();
    }catch(err){
      $("result-count").textContent="History could not be loaded.";
      $("eras").innerHTML='<div class="empty">History could not be loaded. Please refresh the page to try again.</div>';
      console.error(err);
    }
  }
  // History & Archaeology map layers (formerly the plain "additional globe layers" list).
  const extraPins=L.layerGroup().addTo(map);
  const extraOn=new Map();
  let layerCards=[];
  const LAYER_IMG="/modules/custom/gs_web_app/assets/globalhistory/img/layers/";
  function layerCardHTML(l){
    const on=extraOn.has(l.id);
    return '<article class="card layer-card'+(on?' is-on':'')+'" data-layer-card="'+esc(l.id)+'">'+
      '<button type="button" class="card-image" data-layer-read="'+esc(l.id)+'" aria-label="Read about '+esc(l.name)+'"><img src="'+LAYER_IMG+'layer-'+encodeURIComponent(l.id)+'.jpg?v='+encodeURIComponent(V)+'" alt="'+esc(l.name)+'" width="800" height="500" loading="lazy" decoding="async"></button>'+
      '<div class="card-body"><div class="card-meta"><span>'+l.points.length+' places</span><span class="tag">Map layer</span></div>'+
      '<h4 data-layer-read="'+esc(l.id)+'"><button type="button" class="card-title" data-layer-read="'+esc(l.id)+'">'+esc(l.name)+'</button></h4><p class="card-summary">'+esc(l.desc||'')+'</p></div>'+
      '<div class="card-actions"><button type="button" class="btn'+(on?'':' primary')+'" data-layer-toggle-card="'+esc(l.id)+'" aria-pressed="'+on+'">'+(on?'Hide from 2D map':'Play in 2D')+'</button>'+
      '<a class="btn primary" href="/app/globe/?'+new URLSearchParams({layer:l.id}).toString()+'">Open in 3D</a>'+
      (LP?LP.html({id:l.id,title:l.name,fallback:function(){const p=l.points[0]||[];return {title:l.name,desc:l.desc||l.name,image:LAYER_IMG+'layer-'+encodeURIComponent(l.id)+'.jpg',lat:p[0],lon:p[1],location:p[3]||'',globeUrl:'/app/globe/?'+new URLSearchParams({layer:l.id}).toString()};}}):'')+
      '</div></article>';
  }
  function renderLayerCards(){
    const box=$("layer-cards"); if(!box)return;
    const q=norm(state.query||"").trim();
    const list=layerCards.filter(l=>!q||norm(l.name+" "+(l.desc||"")).includes(q));
    box.innerHTML=list.map(layerCardHTML).join("");
    const sec=$("layer-cards-section"); if(sec)sec.hidden=!list.length;
  }
  function drawExtra(){
    extraPins.clearLayers();
    extraOn.forEach((l,id)=>{
      l.points.forEach(p=>{
        if(!Number.isFinite(p[0])||!Number.isFinite(p[1]))return;
        const m=L.circleMarker([p[0],p[1]],{renderer,radius:6,weight:1.5,color:"#052e16",fillColor:"#22c55e",fillOpacity:.92});
        m.bindTooltip(esc(p[2]||l.name));
        m.on("click",()=>openExtraPopup(l,p));
        extraPins.addLayer(m);
      });
    });
    renderLayerCards();
    chips();
  }
  function openExtraPopup(l,p){
    const body=$("popup-body");
    if(!body)return;
    body.innerHTML='<p class="card-meta"><span>'+esc(p[4]||'')+'</span><span class="tag">'+esc(l.name)+'</span></p><h3>'+esc(p[2]||'')+'</h3>'+(p[3]?'<p>'+esc(p[3])+'</p>':'')+(p[5]?'<p>'+esc(p[5])+'</p>':'');
    $("popup-title").textContent=p[2]||l.name;
    $("popup").hidden=false;
  }
  function setExtra(id,on){
    const l=layerCards.find(x=>x.id===id); if(!l)return;
    if(on)extraOn.set(id,l); else extraOn.delete(id);
    drawExtra();
    if(on){
      const pts=l.points.filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>[p[0],p[1]]);
      if(pts.length)map.fitBounds(L.latLngBounds(pts).pad(.15),{maxZoom:6});
    }
  }
  function chips(){
    if(!window.GSActiveChips)return;
    window.GSActiveChips.update({anchor:"#map-section .map-body",
      items:Array.from(extraOn.values()).map(l=>({id:l.id,name:l.name})),
      off:id=>setExtra(id,false),
      clear:()=>{extraOn.clear();drawExtra();}});
  }
  function loadLayerCards(){
    getJSON("/globalhistory-web/data/existing-layer-cards.json").then(list=>{
      layerCards=Array.isArray(list)?list:[];
      renderLayerCards();
      const q=new URLSearchParams(location.search);
      (q.get("on")||"").split(",").filter(Boolean).forEach(tok=>{const id=tok.replace(/^x:/,"");if(layerCards.some(l=>l.id===id))extraOn.set(id,layerCards.find(l=>l.id===id));});
      if(extraOn.size)drawExtra();
    }).catch(()=>{const sec=$("layer-cards-section"); if(sec)sec.hidden=true;});
  }
  /* Layer cards: tap the picture or title to read the layer in the same popup
   * the history cards use. "Play in 2D" shows the 2D map. */
  function openLayerRead(id){
    const l=layerCards.find(x=>x.id===id); if(!l)return;
    const img=LAYER_IMG+'layer-'+encodeURIComponent(l.id)+'.jpg?v='+encodeURIComponent(V);
    const rows=(l.points||[]).filter(p=>p&&String(p[2]||'').trim());
    const limit=150;
    const places=rows.length?'<h3 class="layer-places-title">Places in this layer ('+rows.length.toLocaleString()+')</h3><ol class="layer-places">'+rows.slice(0,limit).map(p=>{
      const meta=[p[4]||'',p[3]||''].filter(Boolean).join(' · ');
      return '<li><strong>'+esc(p[2])+'</strong>'+(meta?'<span class="layer-place-meta">'+esc(meta)+'</span>':'')+(p[5]?'<p>'+esc(p[5])+'</p>':'')+'</li>';
    }).join('')+'</ol>'+(rows.length>limit?'<p class="layer-places-more">Showing the first '+limit+' places. Use Play in 2D to see every place on the map.</p>':''):'';
    const present=LP?LP.html({id:l.id,title:l.name,fallback:function(){const p=l.points[0]||[];return {title:l.name,desc:l.desc||l.name,image:LAYER_IMG+'layer-'+encodeURIComponent(l.id)+'.jpg',lat:p[0],lon:p[1],location:p[3]||'',globeUrl:'/app/globe/?'+new URLSearchParams({layer:l.id}).toString()};}}):'';
    showPopup(l.name,'<img class="detail-image" src="'+esc(img)+'" alt="'+esc(l.name)+'">'+
      '<p class="detail-meta">Map layer · '+l.points.length.toLocaleString()+' places</p>'+
      (l.desc?'<p class="detail-text">'+esc(l.desc)+'</p>':'')+places+
      '<div class="detail-actions"><button type="button" class="btn" data-layer-map="'+esc(l.id)+'">Play in 2D</button><a class="btn primary" href="/app/globe/?'+new URLSearchParams({layer:l.id,sidebar:'collapsed'}).toString()+'">Open in 3D</a>'+present+'</div>','layer:'+l.id);
  }
  function backButton(){
    let b=document.getElementById('gs-back-to-cards');
    if(b)return b;
    const ms=$('map-section');
    if(!ms||!ms.parentNode)return null;
    b=document.createElement('button');
    b.type='button';b.id='gs-back-to-cards';b.className='btn gs-back-to-cards';
    b.setAttribute('data-back-to-cards','');
    b.textContent='\u2190 Back to cards';
    b.hidden=true;
    ms.parentNode.insertBefore(b,ms);
    return b;
  }
  function isPhone(){
    if(window.GSMobileView&&GSMobileView.phone)return GSMobileView.phone();
    return window.matchMedia('(max-width: 768px)').matches;
  }
  function syncBackToCards(){
    const b=backButton(); if(!b)return;
    const phone=isPhone();
    if(window.GSMobileView){
      const open=document.querySelector('.gs-web-app-shell[data-gs-layer-map="open"]');
      b.hidden=!(phone&&open);
    } else {
      b.hidden=!(phone&&b.dataset.shown==='1');
    }
  }
  function showLayerOnMap(id){
    if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();
    setExtra(id,true);
    if(window.GSMobileView&&GSMobileView.show)GSMobileView.show();
    const back=backButton();
    if(back)back.dataset.shown='1';
    syncBackToCards();
    const go=()=>{
      try{map.invalidateSize({pan:false});}catch(err){}
      const l=layerCards.find(x=>x.id===id);
      const pts=l?(l.points||[]).filter(p=>Number.isFinite(p[0])&&Number.isFinite(p[1])).map(p=>[p[0],p[1]]):[];
      if(pts.length){try{map.fitBounds(L.latLngBounds(pts).pad(.15),{maxZoom:6,animate:false});}catch(err){}}
      const back=document.getElementById('gs-back-to-cards');
      const ms=(back&&!back.hidden)?back:$('map-section');
      if(ms)ms.scrollIntoView({behavior:'smooth',block:'start'});
    };
    if(window.GSMobileView&&GSMobileView.whenVisible)GSMobileView.whenVisible(go); else go();
    setTimeout(go,300);
  }
  function backToCards(){
    if(window.GSMobileView&&GSMobileView.phone()&&GSMobileView.set)GSMobileView.set(false);
    const back=document.getElementById('gs-back-to-cards');
    if(back)back.dataset.shown='0';
    syncBackToCards();
    const sec=$('layer-cards-section')||$('layer-cards');
    if(sec){
      const jump=()=>sec.scrollIntoView({behavior:'instant',block:'start'});
      jump();
      /* Lazy pictures and the map resize can move the cards after the first jump. */
      [350,900,1600].forEach(ms=>setTimeout(jump,ms));
    }
  }
  document.addEventListener("click",ev=>{
    const lr=ev.target.closest("[data-layer-read]");
    if(lr){openLayerRead(lr.dataset.layerRead);return;}
    const lt=ev.target.closest("[data-layer-toggle-card]");
    if(lt){const id=lt.dataset.layerToggleCard;const on=!extraOn.has(id);if(on)showLayerOnMap(id);else{setExtra(id,false);syncBackToCards();}return;}
    const lm=ev.target.closest("[data-layer-map]");
    if(lm){closePopup();showLayerOnMap(lm.dataset.layerMap);return;}
    const bc=ev.target.closest("[data-back-to-cards]");
    if(bc){backToCards();return;}
  });

  init();
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.globalhistory = function () {
   if (document.body.dataset.ready !== "true" || !window.GSCategoryNav) return null;
   var country=state.country || "";
   var atlas=window.GSHistoryAtlas;
   var list=entries.filter(function(e){return !country || (e.nations || []).includes(country);});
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
     state.query="";
     apply();
     var target=$("timeline");
     if(target)target.scrollIntoView({behavior:"auto",block:"start"});
   }
   var result=defs.map(function(d){
     var c=d[0];
     var own=byCat.get(c) || [];
     var parts=[{prefix:country?country+" · ":"",items:own}];
     if(!country && !isUS(d)){
       parts=[
         {prefix:"United States · ",items:own.filter(function(e){return (e.nations || []).includes("United States");})},
         {prefix:"",items:own.filter(function(e){return !(e.nations || []).includes("United States");})}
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
             s.open=function(){show(c,era?k:-1);};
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
     return {id:c,label:d[1],sections:sections,overview:function(){show(c,-1);}};
   }).filter(function(g){return g.sections.length;});
   // Preserve access to the existing map layers listed on this site.
   if(!country){
     Array.from(document.querySelectorAll("#existing-layers a[href]")).forEach(function(a){
       var name=a.textContent.trim();
       var u=new URL(a.href,location.href);
       var target="milestones";
       if(/United States|American|Lewis and Clark|Amistad|Oregon|Santa Fe/i.test(name))target="us";
       else if(/ruin|fossil|pyramid|ancient|megalith|lost cities|submerged|cities of the dead|human evolution|castle/i.test(name))target="archaeology";
       else if(/trade|voyage|travels|expedition|route|trails|ships|shipwreck|ship graveyards|fairs|ascent|olympics/i.test(name))target="inventions";
       var g=result.find(function(x){return x.id===target;});
       if(!g){
         g=result.find(function(x){return x.id==="history-map-"+target;});
         if(!g){
           var def=CATS.find(function(c){return c[0]===target;});
           g={id:"history-map-"+target,label:def?def[1]:target,sections:[]};
           result.push(g);
         }
       }
       var s=g.sections.find(function(x){return x.label==="Map layers (3D)";});
       if(!s){s={label:"Map layers (3D)",items:[]};g.sections.push(s);}
       s.items.push({id:"map:"+(u.searchParams.get("layer")||name),label:name,href:a.getAttribute("href")});
     });
   }
   return result;
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.globalhistory = function () {
    if (document.body.dataset.ready !== "true") return null;
    return {
      getMap: function () { return map; },
      getGroups: function () {
        var byCat = new Map();
        CATS.forEach(function (c) {
          if (c[0] !== "all") byCat.set(c[0], { id: c[0], name: c[1], layers: [] });
        });
        (layerCards || []).forEach(function (l) {
          var name = String(l.name || l.id);
          var target = "milestones";
          if (/United States|American|Lewis and Clark|Amistad|Oregon|Santa Fe/i.test(name)) target = "us";
          else if (/ruin|fossil|pyramid|ancient|megalith|lost cities|submerged|cities of the dead|human evolution|castle/i.test(name)) target = "archaeology";
          else if (/trade|voyage|travels|expedition|route|trails|ships|shipwreck|ship graveyards|fairs|ascent|olympics/i.test(name)) target = "inventions";
          if (!byCat.has(target)) byCat.set(target, { id: target, name: target, layers: [] });
          byCat.get(target).layers.push({
            id: l.id,
            name: name,
            color: l.color || "#22c55e",
            count: Array.isArray(l.points) ? l.points.length : 0,
            active: extraOn.has(l.id)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) { setExtra(id, on); },
      clearAll: function () { extraOn.clear(); drawExtra(); },
      getPins: function () {
        var out = [];
        extraOn.forEach(function (l) {
          (l.points || []).forEach(function (p) {
            if (Number.isFinite(p[0]) && Number.isFinite(p[1])) {
              out.push({
                lat: p[0],
                lon: p[1],
                color: l.color || "#22c55e",
                label: String(p[2] || l.name),
                onClick: function () { openExtraPopup(l, p); }
              });
            }
          });
        });
        return out;
      }
    };
  };
})();
