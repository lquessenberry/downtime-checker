/* globalhistory.app Website View. The 3D globe is a separate page. */
(function () {
  "use strict";
  const $=id=>document.getElementById(id);
  const V=document.body.dataset.version||"";
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const norm=s=>String(s==null?"":s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const url=p=>p+(p.includes("?")?"&":"?")+"v="+encodeURIComponent(V);
  const getJSON=p=>fetch(url(p)).then(r=>{if(!r.ok)throw new Error("Unable to load "+p+" ("+r.status+")");return r.json();});

  let CATS=[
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
  let QUICK=["United States","Roman Empire","Greece","Egypt","Mesopotamia","Persia","China","Britain","Ottoman Empire","Khazar Khaganate","Russia / USSR","Germany"];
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
  const HA=window.GSHistoryAtlas;
  let merged={},total=0;
  function presentEntry(e){
    return LP?LP.html({id:e.id,title:e.title,fallback:function(){return {title:e.title,desc:e.summary,date:e.date,location:e.location,image:e.image?url(e.image):"",lat:e.lat,lon:e.lon,globeUrl:globeURL(e)};}}):"";
  }
  let limits={},observer=null,searchIndex=new Map(),fullSearchLoaded=false,fullSearchPromise=null;
  let presentation=null,playTimer=null,lastFocus=null,currentPopup=null;

  function loadEra(i){
    if(!detailCache.has(i)){
      detailCache.set(i,getJSON("/globalhistory-web/data/"+eras[i].id+".json").catch(err=>{detailCache.delete(i);throw err;}));
    }
    return detailCache.get(i);
  }
  async function detail(e){
    const own=HA.entryDetail(e);if(own)return own;
    const i=e._era0==null?e.era:e._era0;
    let d=(await loadEra(i))[e.id];
    if(!d){const every=await Promise.all(eras.map((_,i)=>loadEra(i)));d=(every.find(x=>x[e.id])||{})[e.id]||{};}
    return d;
  }
  function loadAllDetails(){
    if(!fullSearchPromise){
      const need=entries.some(e=>!(e._atlas&&e._atlas.summary));
      fullSearchPromise=(need?Promise.all(eras.map((_,i)=>loadEra(i))):Promise.resolve([])).then(all=>{
        entries.forEach(e=>{
          const d=e._atlas&&e._atlas.summary?e._atlas:(all.find(x=>x[e.id])||{})[e.id];
          if(d)searchIndex.set(e.id,baseSearch(e)+" "+norm(d.summary+" "+(d.details||[]).map(x=>x.join(" ")).join(" ")));
        });
        fullSearchLoaded=true;
      }).catch(err=>{fullSearchPromise=null;throw err;});
    }
    return fullSearchPromise;
  }
  function baseSearch(e){return norm([e.title,e.alias||"",e.date,e.location,e.nations.join(" "),e.nations.map(HA.aliasFor).join(" "),e.summary,eras[e.era].name].join(" "));}

  // Map
  const shell=$("map-shell");
  const map=GSMobileView.createMap("leaflet-map",{zoomControl:true,attributionControl:false,worldCopyJump:true,minZoom:1,maxZoom:19,preferCanvas:true,scrollWheelZoom:false});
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

  const LAYERS={history:{name:"History",color:"#f3c969",on:true},archaeology:{name:"Archaeology",color:"#5eead4",on:true}};
  const layerOf=e=>LAYERS[e.layer]||LAYERS.history;
  function mapEntries(){return state.era<0?filtered:filtered.filter(e=>e.era===state.era);}
  var mobilePinsPending=false;
  function renderPins(){
    if(!GSMobileView.visible()){mobilePinsPending=true;var n=mapEntries().length;$("map-count").textContent=n.toLocaleString()+" locations · Gold: History · Teal: Archaeology";shell.dataset.pins=String(n);return;}
    mobilePinsPending=false;
    pins.clearLayers();
    const list=mapEntries();
    for(const e of list){
      if(!Number.isFinite(e.lat)||!Number.isFinite(e.lon))continue;
      const m=L.circleMarker([e.lat,e.lon],{
        renderer,radius:5,weight:1.2,color:"#101827",
        fillColor:layerOf(e).color,fillOpacity:.92
      });
      m.bindTooltip(esc(e.title),{direction:"top",offset:[0,-4]});
      m.on("click",()=>openEntry(e.id));
      pins.addLayer(m);
    }
    $("map-count").textContent=list.length.toLocaleString()+" locations · "+(LAYERS.history.color==="#f3c969"&&LAYERS.archaeology.color==="#5eead4"?"Gold: "+LAYERS.history.name+" · Teal: "+LAYERS.archaeology.name:LAYERS.history.name+" · "+LAYERS.archaeology.name);
    shell.dataset.pins=String(list.length);
  }
  GSMobileView.whenVisible(function () { if (mobilePinsPending) renderPins(); });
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
    L.circleMarker([e.lat,e.lon],{radius:10,color:"#fff",weight:3,fillColor:HA.color("pin_active","#22c55e"),fillOpacity:1,interactive:false}).addTo(selectedLayer);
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
    if(state.layers[e.layer]===false)return false;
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
    HA.stopPlayer();
    const af={country:state.country,category:state.category,query:state.query,era:state.era};
    const extra=HA.render(af);
    filtered=HA.merge(entries.filter(e=>matches(e,true)),af);
    limits={};
    const shown=mapEntries();
    $("result-count").textContent=(shown.length+extra).toLocaleString()+" of "+total.toLocaleString()+" entries";
    $("timeline-title").textContent=state.country?state.country+" through the ages":"History through the ages";
    renderChips();renderEraNav();renderEras();renderPins();
    renderViewpoints();
    if(presentation)closePresentation();
    selectedLayer.clearLayers();
    if(options.fit!==false)fitMap();
    updateURL();
  }

  function updateURL(){
    const q=new URLSearchParams();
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
    const found=all.filter(n=>!q||norm(n+" "+(ALIASES[n]||"")+" "+HA.aliasFor(n)).includes(q));
    found.sort((a,b)=>{
      const aq=norm(a).startsWith(q)?0:1,bq=norm(b).startsWith(q)?0:1;
      if(q&&aq!==bq)return aq-bq;
      return (nations.get(b)-nations.get(a))||a.localeCompare(b);
    });
    countryOptions=(q?[]:[""]).concat(found);
    highlight=-1;
    $("country-list").innerHTML=countryOptions.length?countryOptions.map((n,i)=>
      '<div class="country-option" role="option" id="country-opt-'+i+'" data-index="'+i+'" aria-selected="'+(state.country===n)+'"><b>'+esc(n||"Whole world")+'</b><span>'+(n?nations.get(n):total)+'</span></div>'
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
    if(e._inline)return HA.card(e._inline);
    const special=e.cats.some(c=>STUDY.includes(c));
    const first=special?
      '<button type="button" class="btn" data-read="'+esc(e.id)+'">'+esc(HA.label("read_study"))+'</button>':
      '<button type="button" class="btn" data-play="'+esc(e.id)+'">'+esc(HA.label("play"))+'</button>';
    return '<article class="card" data-id="'+esc(e.id)+'">'+
      '<button type="button" class="card-image" data-read="'+esc(e.id)+'" aria-label="Read '+esc(e.title)+'"><img src="'+esc(url(e.image))+'" alt="'+esc(e.title)+'" loading="lazy" decoding="async" width="800" height="500"></button>'+
      '<div class="card-body"><div class="card-meta"><span>'+esc(e.date)+'</span><span class="tag">'+esc(layerOf(e).name)+'</span></div>'+
      '<h4><button type="button" class="card-title" data-read="'+esc(e.id)+'">'+esc(e.title)+'</button></h4>'+
      '<p class="card-summary">'+esc(e.summary)+'</p><p class="card-location" title="'+esc(e.location)+'">'+esc(e.location)+'</p></div>'+
      '<div class="card-actions">'+first+'<a class="btn primary" href="'+esc(globeURL(e))+'">'+esc(HA.label("globe"))+'</a>'+presentEntry(e)+'</div></article>';
  }

  let STUDY=["disarmament","khazar"],ERA_CARDS=6;
  const firstLimit=()=>state.era>=0?ERA_CARDS*2:ERA_CARDS;
  function renderEraContent(i){
    const section=$("era-"+eras[i].id);if(!section)return;
    const list=filtered.filter(e=>e.era===i);
    const limit=limits[i]||firstLimit();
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
      limits[i]=(limits[i]||firstLimit())+12;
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
    GSMobileView.set(false);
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
    // One card: open that event and step through its own era.
    if(id){HA.playEntry(id,filtered);return;}
    HA.stopPlayer();
    const list=mapEntries().slice(),index=0;
    if(!list.length)return;
    GSMobileView.show();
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
    playTimer=setInterval(()=>step(1),(Number(HA.label("step_seconds"))||6)*1000);
  });

  // Popups
  const popup=$("popup");
  function resetPopupPosition(){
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
    id=HA.resolve(merged[id]||id);
    if(HA.has(id)){if(!popup.hidden)closePopup();HA.open(id);return;}
    const e=filtered.find(x=>x.id===id)||byId.get(id);if(!e)return;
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
        '<div class="detail-actions"><button type="button" class="btn" data-popup-play="'+esc(e.id)+'">'+esc(HA.label("play"))+'</button><a class="btn primary" href="'+esc(globeURL(e))+'">'+esc(HA.label("globe"))+'</a>'+presentEntry(e)+'</div>';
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
      const [data,doc,lc]=await Promise.all([getJSON("/globalhistory-web/data/index.json"),HA.load("globalhistory"),getJSON("/globalhistory-web/data/existing-layer-cards.json").catch(()=>[])]);
      layerCards=Array.isArray(lc)?lc:[];
      eras=data.eras;viewpoints=data.viewpoints||[];merged=data.merged||{};
      const lmap=new Map(layerCards.map(l=>[l.id,l]));
      entries=HA.setup({site:"globalhistory",eras,countryKey:"nations",textKey:"summary",defaultLayer:"history",map,inside:false,
        layer:id=>lmap.get(id),layerImage:id=>LAYER_IMG+'layer-'+encodeURIComponent(id)+'.jpg',points:id=>(lmap.get(id)||{}).points||[],
        layerOn:k=>state.layers[k]!==false,globe:globeURL,openEntry,chooseCountry,
        toggle:id=>setExtra(id,!extraOn.has(id)),isOn:id=>extraOn.has(id),
        playerHost:()=>document.querySelector("#map-section .map-body"),
        solo:on=>{if(on){map.removeLayer(pins);map.removeLayer(extraPins);selectedLayer.clearLayers();}else{pins.addTo(map);extraPins.addTo(map);}},
        beforePlay:()=>{if(presentation)closePresentation();if(!popup.hidden)closePopup();},
        scrollToMap:()=>$("map-section").scrollIntoView({behavior:"instant",block:"start"})},doc,data.entries);
      viewpoints=HA.viewpoints(viewpoints);
      if(HA.setting("base_map","satellite")!=="satellite")setBase(HA.setting("base_map"));
      if(HA.setting("study_categories",""))STUDY=HA.list("study_categories");
      ERA_CARDS=Math.max(1,Number(HA.setting("era_cards",6))||6);
      $("start-presentation").textContent=HA.label("play_timeline");
      Object.keys(LAYERS).forEach(k=>{
        LAYERS[k]=HA.layerCfg(k,LAYERS[k]);state.layers[k]=LAYERS[k].on;
        const b=document.querySelector('[data-layer="'+k+'"]');
        if(b){b.setAttribute("aria-pressed",String(LAYERS[k].on));const n=b.lastChild;if(n&&n.nodeType===3)n.textContent=LAYERS[k].name;}
      });
      layerCards.forEach(l=>{const c=HA.layerCfg(l.id,{name:l.name,color:"#22c55e",on:false});l.name=c.name;l.color=c.color;if(c.on)extraOn.set(l.id,l);});
      if(HA.categories().length)CATS=[["all","All"]].concat(HA.categories());
      if(HA.quick())QUICK=HA.quick().map(q=>q[0]);
      entries.forEach(e=>{
        byId.set(e.id,e);searchIndex.set(e.id,baseSearch(e));
        e.nations.forEach(n=>nations.set(n,(nations.get(n)||0)+1));
      });
      HA.countries().forEach((n,c)=>nations.set(c,(nations.get(c)||0)+n));
      total=entries.length+HA.all().filter(i=>!i.parent||!HA.has(i.parent)).length;
      $("category").innerHTML=CATS.map(([k,n])=>'<option value="'+k+'">'+esc(n)+(k==="all"?"":" ("+(entries.filter(e=>e.cats.includes(k)).length+HA.catCount(k))+")")+'</option>').join("");
      const q=new URLSearchParams(location.search);
      const qc=q.get("country")&&HA.canon(q.get("country"));
      if(qc&&nations.has(qc))state.country=qc;
      if(CATS.some(c=>c[0]===q.get("category")))state.category=q.get("category");
      if(q.get("q"))state.query=q.get("q");
      const ei=eras.findIndex(e=>e.id===q.get("era"));if(ei>=0)state.era=ei;
      $("country-search").value=state.country;$("category").value=state.category;$("search").value=state.query;
      apply();
      if(state.query)loadAllDetails().then(()=>apply({fit:false})).catch(()=>{});
      document.body.dataset.ready="true";
      if(q.get("entry"))openEntry(q.get("entry"));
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
  function drawExtra(){
    extraPins.clearLayers();
    extraOn.forEach((l,id)=>{
      l.points.forEach(p=>{
        if(!Number.isFinite(p[0])||!Number.isFinite(p[1]))return;
        const m=L.circleMarker([p[0],p[1]],{renderer,radius:6,weight:1.5,color:"#052e16",fillColor:l.color||"#22c55e",fillOpacity:.92});
        m.bindTooltip(esc(p[2]||l.name));
        m.on("click",()=>openExtraPopup(l,p));
        extraPins.addLayer(m);
      });
    });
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
    const q=new URLSearchParams(location.search);
    (q.get("on")||"").split(",").filter(Boolean).forEach(tok=>{const id=tok.replace(/^x:/,"");if(layerCards.some(l=>l.id===id))extraOn.set(id,layerCards.find(l=>l.id===id));});
    if(extraOn.size)drawExtra();
  }

  init();
})();
