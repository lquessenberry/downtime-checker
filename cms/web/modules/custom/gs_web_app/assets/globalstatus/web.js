/* globalstatus.app Website View. Leaflet 2D tiles; the 3D globe is a separate page.
   Categories, layers, pictures and settings are Drupal content and config served at /app/catalog.json. */
(function () {
  "use strict";
  if(!window.GSData||!window.L||!document.getElementById("leaflet-map"))return;
  const D=window.GSData, $=id=>document.getElementById(id);
  const clamp=D.clamp, D2R=Math.PI/180;
  const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let CATS={};
  let PAGE=12;
  const APP=window.GS_WEB_APP||{};
  const sameOrigin=u=>typeof u==="string"&&/^\/(?![\/\\])/.test(u);
  const picUrl=u=>sameOrigin(u)?u:"";
  let rawCatalog=null;
  // Settings served with the CMS-built catalog are fresher than the export copy; JS values are fallbacks.
  function cms(){
    const st=window.GS_APP_DATA_STATE,c=(st&&st.siteCatalog)||APP.catalog||{};
    if(!rawCatalog||!rawCatalog.settings)return c;
    if(rawCatalog.source==="cms")return Object.assign({},c,rawCatalog.settings);
    return Object.assign({},rawCatalog.settings,c);
  }
  function liveStatus(id){const st=window.GS_APP_DATA_STATE,m=st&&st.layerStatus&&st.layerStatus.layers,x=m&&typeof m==="object"?m[id]:null;return x&&x.status?String(x.status):"";}
  const TEXT={"measure_hint":"Select points on the map to measure distance","fullscreen":"Full screen","exit_fullscreen":"Exit full screen","map_hint":"Drag to pan · Double-click to zoom","layers_title":"All map layers","all_layers":"All layers","all_categories":"All categories","all_subcategories":"All subcategories","no_results":"No layers match your search.","browse":"Browse","play":"Play in 2D","hide":"Hide from 2D map","open_3d":"Open in 3D","live":"Live","refresh":"Refresh","fit":"Fit to data","nearby_title":"Find nearby events","nearby_text":"Find events and places from the layers currently on the map. If no layers are on, earthquakes and volcano alerts will be turned on.","feeds":"Live feeds","map_title":"Interactive 2D map"};
  const txt=k=>{const m=cms().labels;return m&&typeof m[k]==="string"&&m[k].trim()?m[k].trim():TEXT[k];};
  const catPic=g=>picUrl(CATS[g]&&CATS[g][5])||picUrl(cms().picture);
  const layerPic=l=>picUrl(l.picture)||catPic(l.group);
  let layers=[],byId=new Map(),selected=null,category="",limit=PAGE;
  const active=new Map();
  let toastTimer=0;
  function toast(msg){const t=$("toast");t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3500);}
  function title(s){
    s=D.plain(s);
    if(s!==s.toUpperCase()||!/[A-Z]/.test(s))return s;
    const keep=new Set(["US","USA","UK","ISS","FAA","TFR","GPS"]);
    return s.split(/(\s+)/).map((w,i)=>{
      if(!w.trim())return w;
      const bare=w.replace(/[^A-Z]/g,"");
      if(keep.has(bare))return w;
      const low=w.toLowerCase();
      if(i>0&&["and","in","of","the"].includes(low))return low;
      return low.replace(/[a-z]/,c=>c.toUpperCase());
    }).join("");
  }
  function isOn(id){return active.has(id);}

  // ---------------- Leaflet map ----------------
  const wrap=$("map-wrap"),canvas=$("map"),ctx=canvas.getContext("2d");
  const map=L.map("leaflet-map",{zoomControl:false,attributionControl:false,worldCopyJump:true,minZoom:0,maxZoom:19,zoomSnap:.5,zoomDelta:1,preferCanvas:true});
  map.createPane("qeRaster");map.getPane("qeRaster").style.zIndex=350;map.getPane("qeRaster").style.pointerEvents="none";
  const esri=name=>"https://server.arcgisonline.com/ArcGIS/rest/services/"+name+"/MapServer/tile/{z}/{y}/{x}";
  const BASES={
    satellite:{label:"Aerial / Satellite",url:esri("World_Imagery"),max:19,attr:"Esri, Maxar, Earthstar Geographics"},
    street:{label:"Street Map",url:"https://tile.openstreetmap.org/{z}/{x}/{y}.png",max:19,attr:"© OpenStreetMap contributors"},
    topo:{label:"Topographic / Terrain",url:esri("World_Topo_Map"),max:19,attr:"Esri, USGS, NOAA"},
    dark:{label:"Dark Map",url:esri("Canvas/World_Dark_Gray_Base"),max:16,attr:"Esri, HERE, Garmin",labels:esri("Canvas/World_Dark_Gray_Reference")}
  };
  let baseLayers=[],baseName="satellite",baseDefault="satellite";
  function setBase(name){
    if(!BASES[name])name=baseDefault;
    baseLayers.forEach(l=>map.removeLayer(l));baseLayers=[];
    baseName=name;const b=BASES[name];
    const main=L.tileLayer(b.url,{maxZoom:19,maxNativeZoom:b.max,keepBuffer:2,updateWhenIdle:false});
    main.addTo(map);baseLayers.push(main);
    if(b.labels){const lab=L.tileLayer(b.labels,{maxZoom:19,maxNativeZoom:b.max,opacity:.9});lab.addTo(map);baseLayers.push(lab);}
    $("base-map").value=name;if($("full-base-map"))$("full-base-map").value=name;$("base-attribution").textContent=b.attr||"";
  }
  let W=800,H=600,dpr=1,grid=false,drawPending=false;
  function resize(){
    const r=wrap.getBoundingClientRect();
    W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));
    dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    map.invalidateSize({pan:false});requestDraw();
  }
  function fitZoom(){
    const r=wrap.getBoundingClientRect();
    return Math.max(0,Math.ceil(Math.log2(Math.max(256,r.width)/256)*2)/2);
  }
  function worldView(){
    const z=fitZoom();
    map.setMinZoom(Math.max(0,Math.min(z,2)-1));
    const c=cms().center;map.setView(Array.isArray(c)&&isFinite(c[0])&&isFinite(c[1])?[+c[0],+c[1]]:[15,-20],z,{animate:false});
  }
  setBase("satellite");
  resize();worldView();

  function view(){
    const c=map.getCenter(),b=map.getBounds();
    let w=b.getWest(),e=b.getEast();
    if(e-w>360){w=-180;e=180;}
    return {lat:c.lat,lon:D.wrap(c.lng),zoom:map.getZoom(),bounds:{w,e,s:clamp(b.getSouth(),-85,85),n:clamp(b.getNorth(),-85,85)}};
  }
  function mx(lon){return (lon+180)/360;}
  function my(lat){const s=Math.sin(clamp(lat,-85.05112878,85.05112878)*D2R);return .5-Math.log((1+s)/(1-s))/(4*Math.PI);}
  let originX=0,originY=0,world=256;
  function transform(){
    const z=map.getZoom();world=256*Math.pow(2,z);
    const c=map.getCenter();
    const p=map.project(c,z);
    const size=map.getSize();
    originX=p.x-size.x/2;originY=p.y-size.y/2;
  }
  function screen(lat,lon){
    transform();
    let x=mx(lon)*world-originX;
    x=((x+world/2-W/2)%world+world)%world-world/2+W/2;
    return [x,my(lat)*world-originY];
  }
  function requestDraw(){if(!drawPending){drawPending=true;requestAnimationFrame(()=>{drawPending=false;draw();});}}

  function visibleItems(s){
    if(!s.data)return [];
    let items=s.detailItems||s.data.items||[];
    const q=(s.query||"").trim().toLowerCase(),f=s.filter||"";
    if(!q&&!f)return items;
    const key=q+"|"+f;
    if(s.filterCache&&s.filterCache.items===items&&s.filterCache.key===key)return s.filterCache.result;
    const result=items.filter(it=>{
      if(f==="moving"&&!(it.sog>0.5))return false;
      if(f==="stopped"&&it.sog>0.5)return false;
      if(f==="military"&&!it.mil)return false;
      if(f==="helicopters"&&it.category!=="A7")return false;
      if(f==="airliners"&&!["A3","A4","A5"].includes(it.category))return false;
      if(!q)return true;
      if(String(it.name||"").toLowerCase().includes(q))return true;
      // Large datasets: search names first, then details only for smaller collections.
      if(items.length<=20000)return (it.facts||[]).some(x=>String(x[1]).toLowerCase().includes(q));
      return false;
    });
    s.filterCache={items,key,result};
    return result;
  }

  const nightCanvas=document.createElement("canvas");
  nightCanvas.width=180;nightCanvas.height=180;
  let nightKey="";
  function drawNight(date,opacity){
    const key=String(Math.floor(date.getTime()/60000));
    if(key!==nightKey){
      nightKey=key;
      const g=nightCanvas.getContext("2d"),im=g.createImageData(180,180),s=D.sun(date);
      const sl=Math.sin(s.lat*D2R),cl=Math.cos(s.lat*D2R);
      for(let y=0;y<180;y++){
        const lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/180)));
        const a=Math.sin(lat)*sl,b=Math.cos(lat)*cl;
        for(let x=0;x<180;x++){
          const lon=(x+.5)/180*360-180;
          const h=a+b*Math.cos((lon-s.lon)*D2R);
          const alpha=h>=.05?0:h<=-.2?.62:.62*(.05-h)/.25;
          const i=(y*180+x)*4;im.data[i]=3;im.data[i+1]=8;im.data[i+2]=28;im.data[i+3]=Math.round(alpha*255);
        }
      }
      g.putImageData(im,0,0);
    }
    ctx.globalAlpha=opacity;
    for(let k=-2;k<=2;k++){
      const x=k*world-originX;
      if(x>W||x+world<0)continue;
      ctx.drawImage(nightCanvas,-originX+k*world,-originY,world,world);
    }
    ctx.globalAlpha=1;
  }

  function pathCoords(coords,close,shift){
    if(!coords||coords.length<2)return;
    let prev=null;
    for(let i=0;i<coords.length;i++){
      const c=coords[i];if(!c||!Number.isFinite(c[0])||!Number.isFinite(c[1]))continue;
      const x=mx(c[0])*world-originX+shift,y=my(c[1])*world-originY;
      if(prev===null||Math.abs(c[0]-prev)>180)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      prev=c[0];
    }
    if(close)ctx.closePath();
  }
  function itemBounds(it){
    if(it._b)return it._b;
    let w=Infinity,e=-Infinity,s=Infinity,n=-Infinity;
    const add=c=>{if(!c)return;if(c[0]<w)w=c[0];if(c[0]>e)e=c[0];if(c[1]<s)s=c[1];if(c[1]>n)n=c[1];};
    if(it.lines)for(const l of it.lines)for(const c of l)add(c);
    if(it.rings)for(const l of it.rings)for(const c of l)add(c);
    const b=[w,s,e,n];
    Object.defineProperty(it,"_b",{value:b,writable:true,configurable:true});
    return b;
  }
  function shifts(){
    const out=[];
    const first=Math.floor((originX-world)/world),last=Math.ceil((originX+W)/world);
    for(let k=first;k<=last;k++){
      const sh=k*world;
      if(sh-originX<W+world&&sh-originX+world>-world)out.push(sh);
    }
    return out.length?out:[0];
  }

  let rendered=0;
  function draw(){
    transform();
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const sh=shifts();
    if(grid){
      ctx.strokeStyle="rgba(255,255,255,.18)";ctx.lineWidth=1;ctx.beginPath();
      const step=map.getZoom()<3?30:map.getZoom()<5?10:map.getZoom()<7?2:map.getZoom()<10?.5:.05;
      const v=view(),b=v.bounds;
      if((b.e-b.w)/step<100){
        for(let lon=Math.floor(b.w/step)*step;lon<=b.e;lon+=step){const x=mx(lon)*world-originX;ctx.moveTo(x,0);ctx.lineTo(x,H);}
        for(let lat=Math.floor(b.s/step)*step;lat<=b.n;lat+=step){if(Math.abs(lat)>85)continue;const y=my(lat)*world-originY;ctx.moveTo(0,y);ctx.lineTo(W,y);}
      }
      ctx.stroke();
    }
    rendered=0;
    const zoom=map.getZoom();
    for(const s of active.values()){
      s.rendered=0;
      if(!s.data)continue;
      const items=visibleItems(s),op=s.opacity==null?1:s.opacity;
      if(s.data.night)drawNight(s.data.night,op);
      ctx.globalAlpha=op;
      const color=s.L.color;
      // Polygons and lines.
      let lineCount=0;
      const flight=s.L.id==="flight-paths";
      const stride=flight&&zoom<3?Math.max(1,Math.ceil(items.length/5000)):1;
      for(let i=0;i<items.length;i+=stride){
        const it=items[i];
        if(!it.lines&&!it.rings)continue;
        const bb=itemBounds(it);
        const y0=my(bb[3])*world-originY,y1=my(bb[1])*world-originY;
        if(y1< -10||y0>H+10)continue;
        for(const shift of sh){
          const x0=mx(bb[0])*world-originX+shift,x1=mx(bb[2])*world-originX+shift;
          if(x1< -10||x0>W+10)continue;
          const c=it.color||color;
          if(it.rings&&it.rings.length){
            ctx.beginPath();for(const r of it.rings)pathCoords(r,true,shift);
            ctx.globalAlpha=op*.38;ctx.fillStyle=c;ctx.fill("evenodd");
            ctx.globalAlpha=op*.9;ctx.strokeStyle=c;ctx.lineWidth=1;ctx.stroke();
          }
          if(it.lines&&it.lines.length){
            ctx.beginPath();for(const l of it.lines)pathCoords(l,false,shift);
            ctx.globalAlpha=op*(flight?.45:.85);ctx.strokeStyle=c;ctx.lineWidth=it.lines.length&&s.L.id==="iss"?2:1.2;ctx.stroke();
          }
          lineCount++;
        }
        if(lineCount>30000)break;
      }
      // Batch point drawing by color.
      const groups=new Map();
      const dense=items.length>15000;
      const radius=dense?1.8:items.length>3000?2.8:4.5;
      let count=0;
      const occupied=dense?new Set():null;
      for(let i=0;i<items.length;i++){
        const it=items[i];
        if(it.unmapped||it.lineOnly||it.rings||(it.lines&&s.L.id!=="iss"))continue;
        if(it._x===undefined){
          Object.defineProperty(it,"_x",{value:mx(it.lon),writable:true,configurable:true});
          Object.defineProperty(it,"_y",{value:my(it.lat),writable:true,configurable:true});
        }
        const y=it._y*world-originY;
        if(y< -15||y>H+15)continue;
        let x=it._x*world-originX;
        x=((x%world)+world)%world;
        // Bring into the visible horizontal range.
        if(x< -15)x+=world;
        const copies=[];
        if(world<W+30){
          for(let xx=x-world;xx<=W+15;xx+=world)if(xx>=-15)copies.push(xx);
        }else{
          if(x>W+15)x-=world;
          if(x>=-15&&x<=W+15)copies.push(x);
        }
        for(const xx of copies){
          if(occupied){const cell=(Math.floor(xx/2)+10000)*10000+Math.floor(y/2)+10000;if(occupied.has(cell))continue;occupied.add(cell);}
          const c=it.color||color;
          let g=groups.get(c);if(!g){g=[];groups.set(c,g);}
          g.push(xx,y,it.size||radius,it.cell||0);
          count++;
        }
      }
      ctx.globalAlpha=op;
      for(const [c,g] of groups){
        ctx.beginPath();
        for(let j=0;j<g.length;j+=4){
          const x=g[j],y=g[j+1],r=g[j+2];
          if(g[j+3]){const size=Math.max(2,world/360*g[j+3]+.5);ctx.rect(x-size/2,y-size/2,size,size);}
          else if(dense){ctx.rect(x-r,y-r,r*2,r*2);}
          else{ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);}
        }
        ctx.fillStyle=c;ctx.fill();
        if(!dense&&s.L.id!=="sky"&&s.L.id!=="aurora"){ctx.strokeStyle="rgba(5,15,12,.8)";ctx.lineWidth=1;ctx.stroke();}
      }
      if(s.L.id==="sky"||s.L.id==="iss"||s.L.id==="daynight"){
        ctx.font="600 12px system-ui,sans-serif";ctx.textBaseline="middle";
        for(const it of items){
          if(!it.label)continue;
          const p=screen(it.lat,it.lon);
          if(p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;
          ctx.lineWidth=3;ctx.strokeStyle="rgba(0,0,0,.8)";ctx.strokeText(it.label,p[0]+10,p[1]);
          ctx.fillStyle="#fff";ctx.fillText(it.label,p[0]+10,p[1]);
        }
      }
      s.pointCount=count;s.rendered=count+lineCount;rendered+=s.rendered;
    }
    // A raster, line-only or currently unavailable layer still needs a map location.
    for(const s of active.values()){
      const all=[...(s.detailItems||[]),...((s.data&&s.data.items)||[])];
      const validPoint=it=>it&&it.lat!=null&&it.lon!=null&&Number.isFinite(Number(it.lat))&&Number.isFinite(Number(it.lon))&&!it.unmapped;
      const hasPoint=all.some(it=>validPoint(it)&&!it.lineOnly&&!it.rings&&!(it.lines&&s.L.id!=="iss"));
      if(hasPoint){
        if(s.pointCount||s.loading)continue;
        // The layer has points, but none are in the current view.
        const candidate=all.find(it=>validPoint(it)&&!it.lineOnly&&!it.rings&&!(it.lines&&s.L.id!=="iss"));
        if(candidate&&!s.dataFocused&&selected===s.L.id&&W>0&&H>0){
          s.dataFocused=true;
          setTimeout(()=>{if(active.get(s.L.id)===s)map.setView([Number(candidate.lat),Number(candidate.lon)],Math.min(map.getZoom(),4),{animate:false});},0);
        }
        continue;
      }
      let lat=null,lon=null,name="";
      const first=all.find(validPoint);
      if(first){lat=Number(first.lat);lon=Number(first.lon);name=String(first.name||first.title||"");}
      if(lat===null){
        const geo={
          "natural-disasters":[35.36,138.73,"Mount Fuji"],weather:[35.0,-97.5,"Oklahoma City"],
          "floods-water":[30.0,-90.07,"New Orleans"],space:[28.57,-80.65,"Cape Canaveral"],
          "earth-oceans":[21.3,-157.8,"Honolulu"],"environment-energy":[-3.1,-60.0,"Manaus"],
          health:[46.23,6.14,"Geneva"],transportation:[51.47,-0.45,"London"],
          "power-comms":[36.02,-114.74,"Hoover Dam"],emergency:[41.88,-87.63,"Chicago"],
          livecams:[37.75,-122.45,"San Francisco"],surveillance:[51.51,-0.13,"London"],
          crime:[40.71,-74.0,"New York"],firearms:[39.74,-104.99,"Denver"],
          "government-infrastructure":[38.89,-77.04,"Washington, D.C."],
          "global-population":[35.68,139.69,"Tokyo"],news:[48.86,2.35,"Paris"]
        }[s.L.group]||[38.89,-77.04,"Washington, D.C."];
        [lat,lon,name]=geo;
      }
      let p=screen(lat,lon);
      if(p[0]<0||p[1]<0||p[0]>W||p[1]>H){
        if(!first){
          // Show a reference in the current view without moving the map while loading.
          const choices=[[39.0,-98.0,"Kansas"],[51.51,-0.13,"London"],[35.68,139.69,"Tokyo"],
            [-1.29,36.82,"Nairobi"],[-33.87,151.21,"Sydney"],[-23.55,-46.63,"São Paulo"],
            [19.43,-99.13,"Mexico City"],[28.61,77.21,"New Delhi"],[0,0,"Gulf of Guinea"]];
          const c=map.getCenter();
          choices.sort((a,b)=>map.distance(c,[a[0],a[1]])-map.distance(c,[b[0],b[1]]));
          const choice=choices.find(a=>{const q=screen(a[0],a[1]);return q[0]>=10&&q[1]>=10&&q[0]<=W-10&&q[1]<=H-10;});
          if(!choice){
            if(!s.referenceFocused&&W>0&&H>0){
              s.referenceFocused=true;
              const target=[lat,lon];
              setTimeout(()=>{if(active.get(s.L.id)===s)map.setView(target,Math.min(map.getZoom(),3),{animate:false});},0);
            }
            continue;
          }
          [lat,lon,name]=choice;
          p=screen(lat,lon);
        }else{
          if(!s.referenceFocused&&active.size===1&&W>0&&H>0){
            s.referenceFocused=true;
            setTimeout(()=>{
              if(active.get(s.L.id)!==s)return;
              if(!first&&s.data&&s.data.items&&s.data.items.some(it=>validPoint(it)))return;
              map.setView([lat,lon],Math.min(map.getZoom(),4),{animate:false});
            },0);
          }
          continue;
        }
      }
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(p[0],p[1],7,0,Math.PI*2);
      ctx.fillStyle="#fbbf24";ctx.fill();ctx.lineWidth=2;ctx.strokeStyle="#101827";ctx.stroke();
      const text=(first?"":"Reference location: ")+(name||s.L.name);
      ctx.font="600 12px system-ui,sans-serif";ctx.textAlign="left";ctx.textBaseline="middle";
      ctx.lineWidth=3;ctx.strokeText(text,p[0]+11,p[1]);ctx.fillStyle="#fff";ctx.fillText(text,p[0]+11,p[1]);
    }
    ctx.globalAlpha=1;
    if(highlight){
      const p=screen(highlight.lat,highlight.lon);
      ctx.beginPath();ctx.arc(p[0],p[1],11,0,Math.PI*2);ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke();
      ctx.beginPath();ctx.arc(p[0],p[1],14,0,Math.PI*2);ctx.strokeStyle="#22c55e";ctx.lineWidth=2;ctx.stroke();
    }
    if(measure.length){
      ctx.beginPath();
      measure.forEach((p,i)=>{const q=screen(p.lat,p.lng);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});
      ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.stroke();ctx.setLineDash([]);
      for(const p of measure){const q=screen(p.lat,p.lng);ctx.beginPath();ctx.arc(q[0],q[1],5,0,Math.PI*2);ctx.fillStyle="#22c55e";ctx.fill();}
    }
    if(locationMarker){
      const p=screen(locationMarker.lat,locationMarker.lon);
      ctx.beginPath();ctx.arc(p[0],p[1],8,0,Math.PI*2);ctx.fillStyle="#3b82f6";ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.stroke();
    }
    if(radiusScope){
      ctx.beginPath();
      for(let i=0;i<=72;i++){
        const a=i/72*Math.PI*2;
        const lat=radiusScope.lat+(radiusScope.miles/69)*Math.cos(a);
        const lon=radiusScope.lon+(radiusScope.miles/(69*Math.max(.1,Math.cos(radiusScope.lat*D2R))))*Math.sin(a);
        const p=screen(lat,lon);if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);
      }
      ctx.strokeStyle="#60a5fa";ctx.lineWidth=2;ctx.stroke();
    }
  }

  function distance(a,b){
    const dlat=(b.lat-a.lat)*D2R,dlon=(b.lon-a.lon)*D2R;
    const h=Math.sin(dlat/2)**2+Math.cos(a.lat*D2R)*Math.cos(b.lat*D2R)*Math.sin(dlon/2)**2;
    return 3958.8*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));
  }
  function inRing(lon,lat,r){
    let inside=false;
    for(let i=0,j=r.length-1;i<r.length;j=i++){
      const a=r[i],b=r[j];
      if(((a[1]>lat)!==(b[1]>lat))&&(lon<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0]))inside=!inside;
    }
    return inside;
  }
  function pick(x,y,latlng){
    transform();
    let best=null,bestD=14;
    const order=Array.from(active.values()).reverse();
    if(selected&&active.has(selected)){const s=active.get(selected);order.splice(order.indexOf(s),1);order.unshift(s);}
    for(const s of order){
      const items=visibleItems(s);
      for(let i=0;i<items.length;i++){
        const it=items[i];
        if(it.unmapped||it.lineOnly||it.rings||(it.lines&&s.L.id!=="iss"))continue;
        const yy=(it._y!==undefined?it._y:my(it.lat))*world-originY;
        if(Math.abs(yy-y)>bestD)continue;
        let xx=(it._x!==undefined?it._x:mx(it.lon))*world-originX;
        let dx=((xx-x)%world+world)%world;if(dx>world/2)dx-=world;
        const d=Math.hypot(dx,yy-y);
        if(d<bestD){bestD=d;best={s,it};}
      }
      if(best&&bestD<5)break;
    }
    if(best)return best;
    const lon=D.wrap(latlng.lng),lat=latlng.lat;
    let lineBest=null,lineD=8;
    for(const s of order){
      const items=visibleItems(s);
      for(let i=items.length-1;i>=0;i--){
        const it=items[i];
        if(!it.rings&&!it.lines)continue;
        const b=itemBounds(it);
        if(lat<b[1]-.5||lat>b[3]+.5)continue;
        if(it.rings){
          if(lon<b[0]||lon>b[2]||lat<b[1]||lat>b[3])continue;
          let inside=false;for(const r of it.rings)if(inRing(lon,lat,r))inside=!inside;
          if(inside)return {s,it};
        }
        if(it.lines){
          const tol=360/world*10;
          if(lon<b[0]-tol||lon>b[2]+tol)continue;
          for(const line of it.lines){
            for(let j=1;j<line.length;j++){
              const a=line[j-1],c=line[j];
              if(Math.abs(a[0]-c[0])>180)continue;
              let ax=mx(a[0])*world-originX,ay=my(a[1])*world-originY;
              let cx=mx(c[0])*world-originX,cy=my(c[1])*world-originY;
              const shift=Math.round((x-ax)/world)*world;ax+=shift;cx+=shift;
              if(Math.max(ax,cx)<x-10||Math.min(ax,cx)>x+10||Math.max(ay,cy)<y-10||Math.min(ay,cy)>y+10)continue;
              const dx=cx-ax,dy=cy-ay,len=dx*dx+dy*dy;
              const t=len?clamp(((x-ax)*dx+(y-ay)*dy)/len,0,1):0;
              const d=Math.hypot(x-(ax+t*dx),y-(ay+t*dy));
              if(d<lineD){lineD=d;lineBest={s,it};}
            }
          }
        }
      }
      if(lineBest)return lineBest;
    }
    return null;
  }

  let highlight=null,measure=[],measuring=false,locationMarker=null,radiusScope=null;
  map.on("click",e=>{
    if(measuring){
      measure.push(e.latlng);
      let total=0;for(let i=1;i<measure.length;i++)total+=distance({lat:measure[i-1].lat,lon:measure[i-1].lng},{lat:measure[i].lat,lon:measure[i].lng});
      $("map-hint").textContent=measure.length<2?"Select another point to measure":total.toLocaleString("en-US",{maximumFractionDigits:1})+" mi · "+(total*1.609344).toLocaleString("en-US",{maximumFractionDigits:1})+" km";
      requestDraw();return;
    }
    const hit=pick(e.containerPoint.x,e.containerPoint.y,e.latlng);
    if(hit)showItem(hit.s,hit.it);
  });
  map.on("mousemove",e=>{
    const lat=e.latlng.lat,lon=D.wrap(e.latlng.lng);
    $("map-coords").textContent=Math.abs(lat).toFixed(2)+"°"+(lat>=0?"N":"S")+", "+Math.abs(lon).toFixed(2)+"°"+(lon>=0?"E":"W");
  });
  map.on("move zoom zoomend resize viewreset",requestDraw);
  map.on("zoomanim",()=>requestDraw());
  let moveTimer=0;
  map.on("moveend",()=>{
    updateLinks();clearTimeout(moveTimer);
    moveTimer=setTimeout(()=>{for(const s of active.values())updateForView(s);},450);
  });
  new ResizeObserver(resize).observe(wrap);

  // ---------------- Layer loading ----------------
  function clearRaster(s){
    (s.raster||[]).forEach(l=>map.removeLayer(l));s.raster=[];
  }
  function mountRaster(s,tiles){
    clearRaster(s);
    if(!tiles||!tiles.length)return;
    let errors=0,success=0;
    s.tileSuccess=0;s.tileErrors=0;
    for(const t of tiles){
      const layer=L.tileLayer("",{pane:"qeRaster",maxZoom:19,maxNativeZoom:t.max==null?12:t.max,opacity:s.opacity==null?.75:s.opacity,updateWhenIdle:true,keepBuffer:1});
      layer.getTileUrl=coords=>{
        const n=2**coords.z;
        const x=((coords.x%n)+n)%n;
        return t.url(coords.z,x,clamp(coords.y,0,n-1));
      };
      layer.on("tileload",()=>{success++;s.tileSuccess++;});
      layer.on("tileerror",()=>{
        errors++;s.tileErrors++;
        if(errors>=4&&success===0&&s.data&&s.data.alternatives&&s.data.alternatives.length&&active.get(s.L.id)===s&&!s.switching){
          s.switching=true;
          const next=s.data.alternatives.shift();
          setTimeout(()=>{s.switching=false;if(active.get(s.L.id)!==s)return;s.data.tiles=next.tiles;s.data.note=next.note;mountRaster(s,next.tiles);if(selected===s.L.id)renderPanel();},0);
        }else if(errors===8&&success===0){
          s.tileNote="The imagery service is not returning some tiles right now. Use Refresh to try again.";
          if(selected===s.L.id)renderPanel();
        }
      });
      layer.addTo(map);s.raster.push(layer);
    }
  }
  function stopTimers(s){
    clearInterval(s.timer);clearInterval(s.anim);s.timer=s.anim=null;
  }
  async function enable(id,opts){
    opts=opts||{};
    const Lyr=byId.get(id);if(!Lyr)return;
    if(active.has(id)){select(id);return active.get(id).promise;}
    const s={L:Lyr,on:true,token:1,data:null,loading:true,error:"",opacity:null,query:"",page:0,raster:[]};
    if(Lyr.reg&&["wmts","wms","arcgis","arcgis-image","goes-loop"].includes(Lyr.reg.kind)||id==="radar"||id==="worldpop")s.opacity=.75;
    else s.opacity=1;
    active.set(id,s);selected=id;sync();requestDraw();
    if(id.startsWith("mly-")&&map.getZoom()<13&&opts.focus!==false){
      map.setView([40.758,-73.9855],15,{animate:false});
    }
    s.promise=reload(s,false);
    if(opts.scroll)scrollToMap();
    return s.promise;
  }
  async function reload(s,refresh){
    const token=++s.token;
    s.loading=!s.data;s.error="";s.gated=null;
    if(selected===s.L.id)renderPanel();
    try{
      const data=await D.load(s.L,view(),s);
      if(active.get(s.L.id)!==s||token!==s.token)return;
      const oldFrame=s.frame;
      s.data=data;s.detailItems=null;s.filterCache=null;s.loading=false;s.tileNote="";
      if(data.frames&&data.frames.length){
        s.frame=refresh&&oldFrame!=null?Math.min(oldFrame,data.frames.length-1):data.frames.length-1;
        mountRaster(s,data.frames[s.frame].tiles);
      }else mountRaster(s,data.tiles||[]);
      if(data.focus&&!refresh){
        const first=data.items.find(x=>!x.unmapped);
        if(first)map.setView([first.lat,first.lon],11,{animate:false});
      }
      if(!s.timer&&data.refresh){
        s.timer=setInterval(()=>{
          if(document.hidden||active.get(s.L.id)!==s)return;
          if(s.data&&s.data.recompute){s.data.items=s.data.recompute(new Date());s.filterCache=null;requestDraw();}
          else if(s.L.id==="daynight"&&s.time)return;
          else if(s.L.id==="sky"&&s.time)return;
          else reload(s,true);
        },data.refresh);
      }
      if(data.frames&&data.frames.length&&s.L.id==="goes-cloud-loop"&&!s.anim)play(s,true);
      if(data.detail)updateForView(s);
    }catch(e){
      if(active.get(s.L.id)!==s||token!==s.token)return;
      s.loading=false;
      s.gated=(e&&e.gated)||null;
      s.error=s.gated?(s.gated.message||"Sign in to turn on this layer."):"This layer's data is unavailable right now. Use Refresh to try again, or open it in 3D.";
      s.errorDetail=String(e&&e.message||e);
    }
    sync();requestDraw();
    if(!refresh&&selected===s.L.id&&active.size===1){
      setTimeout(()=>{
        if(active.get(s.L.id)!==s||selected!==s.L.id)return;
        const pts=visibleItems(s).filter(it=>it&&!it.unmapped&&it.lat!=null&&it.lon!=null&&Number.isFinite(Number(it.lat))&&Number.isFinite(Number(it.lon)));
        if(!pts.length||W<=0||H<=0)return;
        const any=pts.some(it=>{const p=screen(Number(it.lat),Number(it.lon));return p[0]>=0&&p[1]>=0&&p[0]<=W&&p[1]<=H;});
        if(!any)map.setView([Number(pts[0].lat),Number(pts[0].lon)],Math.min(map.getZoom(),4),{animate:false});
      },0);
    }
  }
  function disable(id){
    const s=active.get(id);if(!s)return;
    s.token++;stopTimers(s);clearRaster(s);active.delete(id);
    if(selected===id){const keys=Array.from(active.keys());selected=keys.length?keys[keys.length-1]:null;}
    highlight=null;sync();requestDraw();
  }
  function toggle(id,opts){if(active.has(id))disable(id);else enable(id,opts);}
  function select(id){selected=id;renderPanel();}
  async function updateForView(s){
    if(!s.data||active.get(s.L.id)!==s)return;
    if(s.data.detail){
      const token=s.token;
      try{
        const items=await s.data.detail(view());
        if(active.get(s.L.id)!==s||token!==s.token)return;
        s.detailItems=items;s.filterCache=null;requestDraw();
        if(selected===s.L.id)renderRecords();
      }catch(e){}
    }else if(s.data.viewDependent&&!s.loading){
      const v=view(),key=[v.lat.toFixed(2),v.lon.toFixed(2),Math.floor(v.zoom)].join(",");
      if(s.viewKey===key)return;
      s.viewKey=key;
      if(!s.initialView){s.initialView=true;}
      reload(s,true);
    }
  }
  function play(s,on){
    clearInterval(s.anim);s.anim=null;s.playing=!!on;
    if(on&&s.data&&s.data.frames){
      s.anim=setInterval(()=>{
        if(active.get(s.L.id)!==s){clearInterval(s.anim);return;}
        if(document.hidden)return;
        setFrame(s,(s.frame+1)%s.data.frames.length);
      },s.L.id==="goes-cloud-loop"?1000:1200);
    }
  }
  function setFrame(s,i){
    s.frame=i;mountRaster(s,s.data.frames[i].tiles);
    if(selected===s.L.id){
      const r=$("frame-range"),l=$("frame-label");
      if(r)r.value=String(i);
      if(l)l.textContent=s.data.frames[i].label;
    }
  }

  // ---------------- Windows ----------------
  let zIndex=1100;
  const windows=new Map();
  function openWindow(key,heading,content,opts){
    opts=opts||{};
    closeWindow(key);
    const el=document.createElement("section");
    el.className="qe-window"+(opts.map?" map-window":"");
    el.setAttribute("role","dialog");el.setAttribute("aria-label",heading);
    el.innerHTML='<div class="qe-window-head"><h2>'+esc(heading)+'</h2><button type="button" class="win-btn" data-win="min" aria-label="Minimize" title="Minimize">−</button><button type="button" class="win-btn" data-win="full" aria-label="Full screen" title="Full screen">⛶</button><button type="button" class="win-btn" data-win="close" aria-label="Close" title="Close">×</button></div><div class="qe-window-body"></div><div class="qe-resize" role="separator" aria-label="Resize window" title="Drag to resize"></div>';
    const body=el.querySelector(".qe-window-body");
    if(typeof content==="string")body.innerHTML=content;else if(content)body.appendChild(content);
    const vw=document.documentElement.clientWidth||window.innerWidth,vh=document.documentElement.clientHeight||window.innerHeight;
    const w=Math.min(opts.map?1000:520,vw-20),h=Math.min(opts.map?700:560,vh-30);
    const offset=(windows.size%5)*18;
    el.style.width=w+"px";el.style.height=h+"px";
    el.style.left=clamp((vw-w)/2+(vw<600?0:offset-30),0,Math.max(0,vw-w))+"px";
    el.style.top=Math.max(10,(vh-h)/2+offset-20)+"px";
    el.style.zIndex=String(++zIndex);
    document.body.appendChild(el);
    const win={el,body,onClose:opts.onClose,previous:document.activeElement};
    windows.set(key,win);
    win.mode=()=>layoutWindow(win);
    el.addEventListener("pointerdown",()=>{el.style.zIndex=String(++zIndex);});
    const head=el.querySelector(".qe-window-head");
    el.querySelector('[data-win="close"]').addEventListener("click",()=>closeWindow(key));
    el.querySelector('[data-win="min"]').addEventListener("click",e=>{
      const min=el.classList.toggle("minimized");
      e.currentTarget.textContent=min?"+":"−";
      e.currentTarget.setAttribute("aria-label",min?"Restore":"Minimize");
      e.currentTarget.title=min?"Restore":"Minimize";layoutWindow(win);
      if(!min&&opts.map)setTimeout(resize,0);
    });
    el.querySelector('[data-win="full"]').addEventListener("click",e=>{
      el.classList.remove("minimized");
      const min=el.querySelector('[data-win="min"]');min.textContent="−";min.setAttribute("aria-label","Minimize");
      const full=el.classList.toggle("fullscreen");
      e.currentTarget.setAttribute("aria-label",full?"Exit full screen":"Full screen");
      e.currentTarget.title=full?"Exit full screen":"Full screen";layoutWindow(win);
      if(opts.map)setTimeout(resize,0);
    });
    function drag(handle,mode){
      handle.addEventListener("pointerdown",e=>{
        if(e.button!==0&&e.pointerType==="mouse")return;
        if(mode==="move"&&e.target.closest("button"))return;
        if(el.classList.contains("fullscreen"))return;
        e.preventDefault();
        const r=el.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;
        handle.setPointerCapture(e.pointerId);
        const move=ev=>{
          const dx=ev.clientX-sx,dy=ev.clientY-sy;
          if(mode==="move"){
            el.style.left=clamp(r.left+dx,0,Math.max(0,window.innerWidth-r.width))+"px";
            el.style.top=clamp(r.top+dy,0,Math.max(0,window.innerHeight-Math.min(r.height,window.innerHeight)))+"px";
          }else{
            el.style.width=clamp(r.width+dx,Math.min(260,window.innerWidth),window.innerWidth-r.left)+"px";
            el.style.height=clamp(r.height+dy,160,window.innerHeight-r.top)+"px";
            if(opts.map)resize();
          }
        };
        const end=()=>{handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",end);handle.removeEventListener("pointercancel",end);};
        handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
      });
    }
    drag(head,"move");drag(el.querySelector(".qe-resize"),"resize");
    return win;
  }
  function layoutWindow(win){
    const el=win.el,st=el.style,min=el.classList.contains("minimized"),full=el.classList.contains("fullscreen");
    if((min||full)&&!win.saved)win.saved={left:st.left,top:st.top,width:st.width,height:st.height};
    if(!win.saved)return;
    Object.assign(st,win.saved);
    if(full&&!min)Object.assign(st,{left:"0px",top:"0px",width:"100%",height:"100%"});
    else if(min)st.height="48px";
    else win.saved=null;
  }
  function closeWindow(key){
    const w=windows.get(key);if(!w)return;
    windows.delete(key);
    if(w.onClose)w.onClose();
    w.el.remove();
  }
  window.addEventListener("resize",()=>{
    for(const w of windows.values()){
      const el=w.el;if(el.classList.contains("fullscreen")||el.classList.contains("minimized"))continue;
      const width=Math.min(el.offsetWidth,window.innerWidth-10),height=Math.min(el.offsetHeight,window.innerHeight-10);
      el.style.width=width+"px";el.style.height=height+"px";
      el.style.left=clamp(el.offsetLeft,0,Math.max(0,window.innerWidth-width))+"px";
      el.style.top=clamp(el.offsetTop,0,Math.max(0,window.innerHeight-height))+"px";
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
      $("search-results").hidden=true;
      let top=null,z=-1;for(const [k,w] of windows){const n=Number(w.el.style.zIndex);if(n>z){z=n;top=k;}}
      if(wrap.classList.contains("map-fullscreen")&&(!top||top==="map"))setMapFullscreen(false);
      else if(top)closeWindow(top);
    }
  });

  async function showItem(s,it){
    if(!it)return;
    if(!it.unmapped){highlight={lat:it.lat,lon:it.lon};requestDraw();}
    let fs=(it.facts||[]).slice();
    const name=D.plain(it.name)||s.L.name;
    const seen=new Set([name.toLowerCase()]);
    fs=fs.filter(([k,v])=>{
      const t=D.plain(v);if(!t)return false;
      const key=k.toLowerCase()+"|"+t.toLowerCase();
      if(seen.has(key))return false;seen.add(key);
      if(["name","title"].includes(k.toLowerCase())&&t.toLowerCase()===name.toLowerCase())return false;
      return true;
    });
    if(!it.unmapped)fs.push(["Coordinates",Number(it.lat).toFixed(4)+", "+Number(it.lon).toFixed(4)]);
    let media="";
    if(it.camera)media='<div id="camera-media"></div>';
    const html=media+'<dl>'+fs.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(D.plain(v))+'</dd>').join("")+'</dl><div class="detail-actions">'+
      (!it.unmapped?'<button type="button" class="btn primary" id="item-zoom">Zoom to location</button><a class="btn" href="'+esc(globeUrl([s.L.id],it))+'">View in 3D</a>':'')+
      (LP&&cms().presentation_mode!==false?LP.html({id:s.L.id,title:name,itemFirst:true,fallback:{title:name,desc:fs.filter(f=>f[0]!=="Coordinates").slice(0,3).map(f=>f[0]+": "+D.plain(f[1])).join(" · ")||s.L.desc||"",image:layerPic(s.L),categoryLabel:s.L.name,lat:it.unmapped?NaN:Number(it.lat),lon:it.unmapped?NaN:Number(it.lon),meta:fs.slice(0,8).map(f=>[f[0],D.plain(f[1])]),globeUrl:globeUrl([s.L.id],it)}}):"")+'</div>';
    let cleanup=()=>{};
    const win=openWindow("item",name,html,{onClose:()=>{cleanup();highlight=null;requestDraw();}});
    const zoom=win.body.querySelector("#item-zoom");
    if(zoom)zoom.addEventListener("click",()=>{
      map.setView([it.lat,it.lon],Math.max(map.getZoom(),it.rings?5:8));
      if(window.innerWidth<700&&!win.el.classList.contains("minimized"))win.el.querySelector('[data-win="min"]').click();
    });
    if(it.camera)cleanup=cameraMedia(win.body.querySelector("#camera-media"),it,s);
    if(it.power){
      try{
        const info=await D.get("/infra/power-lines/"+it.power.file+".info.json");
        const row=(info.rows||[])[it.power.i]||[];
        const extra=[["Voltage",row[0]?row[0]+" kV":""],["Owner",(info.owners||[])[row[1]]||""],["From",row[2]||""],["To",row[3]||""]];
        if(win.el.isConnected)win.body.querySelector("dl").insertAdjacentHTML("beforeend",extra.filter(x=>x[1]).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(D.plain(v))+'</dd>').join(""));
      }catch(e){}
    }
  }
  function cameraMedia(host,it,s){
    let stopped=false,hls=null,timer=null;
    const c=it.camera;
    const frame=document.createElement("div");frame.className="media-frame";
    const fallback=()=>{
      if(stopped)return;
      frame.innerHTML=layerPic(s.L)?'<img src="'+esc(layerPic(s.L))+'" alt="">':"";
      const p=document.createElement("p");p.className="status";p.textContent="The camera picture is unavailable right now.";
      if(!host.querySelector(".camera-note")){p.classList.add("camera-note");host.appendChild(p);}
    };
    host.appendChild(frame);
    const vid=String(c.vid||"");
    if(vid){
      const video=document.createElement("video");video.controls=true;video.muted=true;video.playsInline=true;
      frame.appendChild(video);
      const src=vid.replace(/^(hls|mp4):/,"");
      if(vid.startsWith("hls:")||/\.m3u8(?:$|\?)/.test(src)){
        if(video.canPlayType("application/vnd.apple.mpegurl"))video.src=src;
        else D.script("/vendor/hls.js/hls.light.min.js").then(()=>{
          if(stopped)return;
          if(window.Hls&&window.Hls.isSupported()){hls=new window.Hls();hls.loadSource(src);hls.attachMedia(video);hls.on(window.Hls.Events.ERROR,(e,d)=>{if(d&&d.fatal)fallback();});}
          else fallback();
        }).catch(fallback);
      }else video.src=src;
      video.addEventListener("error",fallback,{once:true});
    }else if(c.img){
      const img=document.createElement("img");img.alt=D.plain(it.name);img.referrerPolicy="no-referrer";
      let tried=false;
      img.onerror=()=>{if(!tried&&c.original&&c.original!==img.src){tried=true;img.src=c.original;}else fallback();};
      img.src=c.img;frame.appendChild(img);
      timer=setInterval(()=>{if(!stopped&&img.isConnected){const u=new URL(c.img,location.href);u.searchParams.set("t",String(Date.now()));img.src=u.href;}},45000);
    }else fallback();
    return ()=>{stopped=true;clearInterval(timer);if(hls)hls.destroy();const v=host.querySelector("video");if(v){v.pause();v.removeAttribute("src");v.load();}};
  }

  // ---------------- Links ----------------
  function linkKey(l){
    if(l.attr==="data-xl-toggle")return "x:"+l.id;
    if(l.attr==="data-lc-toggle")return "c:"+l.id;
    if(l.attr==="data-cf-toggle")return "f:"+l.id.slice(3);
    return l.id;
  }
  function globeUrl(ids,it){
    const q=new URLSearchParams();
    const ls=(ids||Array.from(active.keys())).map(id=>byId.get(id)).filter(Boolean);
    if(ls.length)q.set("on",ls.map(linkKey).join(","));
    q.set("splash","0");q.set("welcome","0");
    if(ls.length&&cms().globe_sidebar_collapsed_on_card_launch!==false)q.set("sidebar","collapsed");
    if(it&&!it.unmapped){q.set("lat",Number(it.lat).toFixed(4));q.set("lon",Number(it.lon).toFixed(4));q.set("z","1500000");}
    return "/app/globe/?"+q.toString();
  }
  function currentUrl(){
    const q=new URLSearchParams();
    if(active.size)q.set("on",Array.from(active.values()).map(s=>linkKey(s.L)).join(","));
    const v=view();q.set("lat",v.lat.toFixed(3));q.set("lon",v.lon.toFixed(3));q.set("zoom",String(v.zoom));
    if(baseName!==baseDefault)q.set("base",baseName);
    return "/app/?"+q.toString();
  }
  function updateLinks(){$("open-globe").href=active.size?globeUrl():"/app/globe/";}
  function scrollToMap(){$("workspace").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});}

  // ---------------- Rendering UI ----------------
  const imgTag=src=>!src?'':'<img src="'+esc(src)+'" alt="" width="640" height="400" loading="lazy" decoding="async">';
  function layerButton(l){
    const c=CATS[l.group]||["","●"],on=isOn(l.id),badge=liveStatus(l.id)||l.status||(l.live?txt("live"):"");
    const pic2=layerPic(l);
    return '<article class="card layer-card gs-sa-card'+(on?' is-on':'')+'" data-layer="'+esc(l.id)+'"><button type="button" class="card-image" data-quick="'+esc(l.id)+'" data-scroll="1" aria-label="Show '+esc(l.name)+' on the map">'+imgTag(pic2)+'</button><div class="card-body"><div class="card-meta"><span class="card-kicker">'+esc(l.sub||c[0])+'</span>'+(badge?'<span class="gs-sa-badge">'+esc(badge)+'</span>':'')+'<button type="button" class="layer-toggle" data-toggle="'+esc(l.id)+'" aria-pressed="'+on+'" aria-label="'+esc(l.name)+'"><span class="layer-icon" aria-hidden="true">'+esc(c[1])+'</span><span class="switch" aria-hidden="true"></span></button></div><h3>'+esc(l.name)+'</h3><p title="'+esc(l.desc)+'">'+esc(l.desc)+'</p></div><div class="card-actions"><button type="button" class="btn'+(on?'':' primary')+'" data-card-toggle="'+esc(l.id)+'" aria-pressed="'+on+'">'+esc(txt(on?'hide':'play'))+'</button><a class="btn" href="'+esc(globeUrl([l.id]))+'">'+esc(txt("open_3d"))+'</a>'+presentLayer(l)+'</div></article>';
  }
  const LP=window.GSLaunchPresentation;
  function presentLayer(l){
    if(!LP||!l||cms().presentation_mode===false)return "";
    return LP.html({id:l.id,title:l.name,fallback:function(){
      const c=CATS[l.group]||["","","",""];
      return {title:l.name,desc:l.desc||"",image:layerPic(l),categoryLabel:c[0],color:c[2],icon:c[1],globeUrl:globeUrl([l.id])};
    }});
  }
  function renderCards(){
    $("cards").innerHTML=Object.entries(CATS).map(([g,c])=>{
      const ls=layers.filter(l=>l.group===g);if(!ls.length)return "";
      const first=c[4]&&byId.has(c[4])&&byId.get(c[4]).group===g?c[4]:ls[0].id;
      return '<article class="card" data-card="'+esc(g)+'"><button type="button" class="card-image" data-category="'+esc(g)+'" aria-label="Browse '+esc(c[0])+'">'+imgTag(catPic(g))+'</button><div class="card-body"><div class="card-meta"><span class="card-kicker">'+ls.length+(ls.length===1?' layer':' layers')+'</span><button type="button" class="btn small" data-category="'+esc(g)+'">'+esc(txt("browse"))+'</button></div><h3><button type="button" class="card-title" data-category="'+esc(g)+'">'+esc(c[0])+'</button></h3><p>'+esc(c[3])+'</p></div><div class="card-actions"><button type="button" class="btn primary" data-card-toggle="'+esc(first)+'" aria-pressed="false">'+esc(txt("play"))+'</button><a class="btn" href="'+esc(globeUrl([first]))+'">'+esc(txt("open_3d"))+'</a>'+presentLayer(byId.get(first))+'</div></article>';
    }).join("");
  }

  function filteredLayers(){
    const q=$("search").value.trim().toLowerCase();
    const sub=$("sub-filter").value;
    // Community Feed is optional: it stays out of the all-layers list until its category is chosen.
    return layers.filter(l=>(category?l.group===category:!CATS[l.group][7])&&(!sub||(l.sub||CATS[l.group][0])===sub)&&(!q||(l.name+" "+l.desc+" "+l.sub+" "+CATS[l.group][0]).toLowerCase().includes(q)));
  }
  function renderDirectory(){
    const list=filteredLayers();
    $("layer-list").innerHTML=list.map((l,i)=>i<limit?layerButton(l):"").join("");
    $("directory-status").textContent=list.length?("Showing "+Math.min(limit,list.length)+" of "+list.length+" layers"):txt("no_results");
    $("show-more").hidden=list.length<=limit;
    $("layers-title").textContent=category?CATS[category][0]+" layers":txt("layers_title");
  }
  function setCategory(g,scroll){
    category=CATS[g]?g:"";limit=PAGE;
    $("category-filter").value=category;
    fillSubs();renderDirectory();
    document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.nav===category));
    if(scroll)$("layers").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function fillSubs(){
    const subs=Array.from(new Set(layers.filter(l=>category?l.group===category:!CATS[l.group][7]).map(l=>l.sub||CATS[l.group][0]))).sort();
    $("sub-filter").innerHTML='<option value="">'+esc(txt("all_subcategories"))+'</option>'+subs.map(s=>'<option value="'+esc(s)+'">'+esc(s)+'</option>').join("");
  }
  function sync(){
    document.querySelectorAll("[data-layer]").forEach(b=>b.classList.toggle("is-on",isOn(b.dataset.layer)));
    document.querySelectorAll("[data-toggle]").forEach(b=>b.setAttribute("aria-pressed",String(isOn(b.dataset.toggle))));
    document.querySelectorAll("[data-card]").forEach(c=>{
      const g=c.dataset.card;
      c.classList.toggle("is-on",Array.from(active.values()).some(s=>s.L.group===g));
    });
    document.querySelectorAll("[data-card-toggle]").forEach(b=>{
      const on=isOn(b.dataset.cardToggle);b.setAttribute("aria-pressed",on?"true":"false");
      b.textContent=txt(on?"hide":"play");
      b.classList.toggle("primary",!on);
    });
    document.querySelectorAll("[data-quick]").forEach(b=>b.setAttribute("aria-pressed",isOn(b.dataset.quick)?"true":"false"));
    renderPanel();updateLinks();
    chips();
  }
  function chips(){
    if(!window.GSActiveChips)return;
    window.GSActiveChips.update({anchor:"#workspace .workspace-body",
      items:Array.from(active.values()).map(s=>({id:s.L.id,name:s.L.name})),
      off:id=>disable(id),
      clear:()=>{for(const id of Array.from(active.keys()))disable(id);}});
  }
  function renderPanel(){
    const has=active.size>0;
    $("panel-active").hidden=!has;
    if(!has)return;
    $("active-list").innerHTML=Array.from(active.values()).map(s=>'<div class="active-chip '+(s.L.id===selected?"selected":"")+'"><button type="button" class="select-layer" data-select="'+esc(s.L.id)+'"><span style="color:#12b76a" aria-hidden="true">●</span> '+esc(s.L.name)+'</button><button type="button" class="remove-layer" data-remove="'+esc(s.L.id)+'" aria-label="Turn off '+esc(s.L.name)+'">×</button></div>').join("");
    const s=active.get(selected);if(!s)return;
    const l=s.L,d=s.data;
    let h='<div class="layer-detail"><h3>'+esc(l.name)+'</h3>';
    if(l.desc&&l.desc.toLowerCase()!==l.name.toLowerCase())h+='<p>'+esc(l.desc)+'</p>';
    h+='<div class="detail-actions"><button type="button" class="btn small" id="refresh-layer">'+esc(txt("refresh"))+'</button><button type="button" class="btn small" id="fit-layer">'+esc(txt("fit"))+'</button><a class="btn small" href="'+esc(globeUrl([l.id]))+'">'+esc(txt("open_3d"))+'</a>'+presentLayer(l)+'</div>';
    if(s.loading)h+='<p class="status" role="status">Loading layer…</p>';
    if(s.error)h+='<p class="status" role="status">'+esc(s.error)+'</p>';
    if(s.gated){const safe=(u,d)=>typeof u==="string"&&/^\/(?!\/)/.test(u)?u:d;h+='<div class="gs-gated"><a class="btn small primary" href="'+esc(safe(s.gated.signIn,"/user/login"))+'">Sign in</a><a class="btn small" href="'+esc(safe(s.gated.pricing,"/pricing"))+'">See packages</a></div>';}
    if(d){
      if(d.note)h+='<p class="status">'+esc(D.plain(d.note))+'</p>';
      if(s.tileNote)h+='<p class="status">'+esc(s.tileNote)+'</p>';
      h+='<label class="control">Opacity <input type="range" id="opacity" min="0" max="100" value="'+Math.round(s.opacity*100)+'"></label>';
      if(d.frames&&d.frames.length){
        h+='<div class="control"><button type="button" class="btn small" id="play-frames" aria-pressed="'+(s.playing?"true":"false")+'">'+(s.playing?"Pause":"Play")+'</button><input type="range" id="frame-range" aria-label="Animation frame" min="0" max="'+(d.frames.length-1)+'" value="'+(s.frame||0)+'"></div><p class="status" id="frame-label">'+esc(d.frames[s.frame||0].label)+'</p>';
      }
      if(d.dateControl)h+='<label class="control">Image date <input type="date" id="image-date" max="'+new Date().toISOString().slice(0,10)+'" value="'+esc(s.date||"")+'"></label>';
      if(d.options){
        const o=d.options;
        if(o.type==="ccw")h+='<label class="control">Permit state <select id="permit">'+o.states.map(([k,n])=>'<option value="'+esc(k)+'"'+(k===o.value?" selected":"")+'>'+esc(n)+'</option>').join("")+'</select></label>';
        if(o.type==="city"){
          const cities=[["nyc","New York City"],["la","Los Angeles"],["chicago","Chicago"],["philadelphia","Philadelphia"],["sandiego","San Diego"],["dallas","Dallas"],["fortworth","Fort Worth"],["columbus","Columbus"],["charlotte","Charlotte"],["sanfrancisco","San Francisco"],["seattle","Seattle"],["dc","Washington D.C."],["detroit","Detroit"],["toronto","Toronto"],["montreal","Montreal"]];
          h+='<label class="control">City <select id="crime-city">'+cities.map(([k,n])=>'<option value="'+k+'"'+(k===o.value?" selected":"")+'>'+n+'</option>').join("")+'</select></label>';
        }
        if(o.type==="time")h+='<label class="control">Time offset <input type="range" id="time-offset" min="-24" max="24" step="1" value="'+(s.offset||0)+'"><span id="time-label">'+(s.offset||0)+' h</span></label>';
        if(o.type==="ships")h+='<label class="control">Vessels <select id="traffic-filter"><option value="">All vessels</option><option value="moving"'+(s.filter==="moving"?" selected":"")+'>Underway</option><option value="stopped"'+(s.filter==="stopped"?" selected":"")+'>Stopped</option></select></label>';
        if(o.type==="aircraft")h+='<label class="control">Aircraft <select id="traffic-filter"><option value="">All aircraft</option><option value="military"'+(s.filter==="military"?" selected":"")+'>Military only</option><option value="airliners"'+(s.filter==="airliners"?" selected":"")+'>Airliners</option><option value="helicopters"'+(s.filter==="helicopters"?" selected":"")+'>Helicopters</option></select></label>';
      }
      if(d.items&&d.items.length){
        h+='<input type="search" class="record-search" id="record-search" placeholder="Filter this layer…" aria-label="Filter this layer" value="'+esc(s.query)+'">';
        h+='<div id="records"></div>';
      }else if(!d.tiles&&!d.night&&!d.empty)h+='<p class="status">No mapped events are reported for this layer right now.</p>';
    }
    h+='</div>';
    const old=document.activeElement&&document.activeElement.id;
    $("layer-detail").innerHTML=h;
    renderRecords();
    const on=(id,ev,fn)=>{const e=$(id);if(e)e.addEventListener(ev,fn);};
    on("refresh-layer","click",()=>reload(s,true));
    on("fit-layer","click",()=>fitLayer(s));
    on("opacity","input",e=>{s.opacity=Number(e.target.value)/100;s.raster.forEach(r=>r.setOpacity(s.opacity));requestDraw();});
    on("play-frames","click",e=>{play(s,!s.playing);e.currentTarget.textContent=s.playing?"Pause":"Play";e.currentTarget.setAttribute("aria-pressed",String(s.playing));});
    on("frame-range","input",e=>{play(s,false);setFrame(s,Number(e.target.value));const b=$("play-frames");if(b){b.textContent="Play";b.setAttribute("aria-pressed","false");}});
    on("image-date","change",e=>{
      s.date=e.target.value;
      const tiles=[{url:D.gibs(l.reg,s.date||"default"),max:l.reg.maxLevel||6}];
      s.data.tiles=tiles;s.data.alternatives=[];mountRaster(s,tiles);
    });
    on("permit","change",e=>{s.permit=e.target.value;reload(s,true);});
    on("crime-city","change",e=>{s.city=e.target.value;s.page=0;reload(s,false);});
    on("traffic-filter","change",e=>{s.filter=e.target.value;s.page=0;renderRecords();requestDraw();});
    on("time-offset","input",e=>{
      s.offset=Number(e.target.value);$("time-label").textContent=s.offset+" h";
      s.time=s.offset?Date.now()+s.offset*3600000:0;
      clearTimeout(s.timeTimer);s.timeTimer=setTimeout(()=>reload(s,true),250);
    });
    on("record-search","input",e=>{
      s.query=e.target.value;s.page=0;clearTimeout(s.searchTimer);
      s.searchTimer=setTimeout(()=>{renderRecords();requestDraw();},120);
    });
    if(old==="record-search"&&$("record-search")){const e=$("record-search");e.focus();e.setSelectionRange(e.value.length,e.value.length);}
  }
  let recordItems=[];
  function renderRecords(){
    const host=$("records"),s=active.get(selected);
    if(!host||!s||!s.data)return;
    const items=visibleItems(s),size=12;
    const pages=Math.max(1,Math.ceil(items.length/size));
    s.page=clamp(s.page||0,0,pages-1);
    recordItems=items.slice(s.page*size,(s.page+1)*size);
    host.innerHTML='<p class="status">'+items.length.toLocaleString("en-US")+' '+(items.length===1?"record":"records")+'</p><div class="records">'+recordItems.map((it,i)=>{
      const name=D.plain(it.name)||s.L.name;
      const f=(it.facts||[]).find(x=>x[1]&&D.plain(x[1]).toLowerCase()!==name.toLowerCase());
      return '<button type="button" class="record" data-record="'+i+'">'+esc(name)+(f?'<small>'+esc(D.plain(f[1]).slice(0,120))+'</small>':'')+'</button>';
    }).join("")+'</div>'+(pages>1?'<div class="pager"><button type="button" class="btn small" data-page="-1"'+(s.page===0?" disabled":"")+'>Previous</button><span>'+(s.page+1)+' / '+pages.toLocaleString("en-US")+'</span><button type="button" class="btn small" data-page="1"'+(s.page>=pages-1?" disabled":"")+'>Next</button></div>':'');
  }
  function fitLayer(s){
    const items=visibleItems(s).filter(x=>!x.unmapped&&Number.isFinite(x.lat)&&Number.isFinite(x.lon));
    if(!items.length){worldView();return;}
    let w=180,e=-180,n=-90,so=90;
    const step=Math.max(1,Math.floor(items.length/10000));
    for(let i=0;i<items.length;i+=step){const it=items[i];w=Math.min(w,it.lon);e=Math.max(e,it.lon);n=Math.max(n,it.lat);so=Math.min(so,it.lat);}
    if(e-w>300&&n-so>100){worldView();return;}
    if(Math.abs(e-w)<.001&&Math.abs(n-so)<.001)map.setView([n,w],8);
    else map.fitBounds([[clamp(so,-85,85),w],[clamp(n,-85,85),e]],{padding:[25,25],maxZoom:12,animate:false});
  }

  // ---------------- Tools ----------------
  let citiesPromise=null;
  function cities(){if(!citiesPromise)citiesPromise=D.get("/geo/world-cities.json").then(d=>d.rows||[]).catch(()=>[]);return citiesPromise;}
  async function searchResults(){
    const q=$("search").value.trim(),box=$("search-results");
    if(!q){box.hidden=true;return;}
    const low=q.toLowerCase();
    const ls=layers.filter(l=>l.name.toLowerCase().includes(low)).slice(0,7);
    let html=ls.map(l=>'<button type="button" data-search-layer="'+esc(l.id)+'"><span>'+esc(l.name)+'</span><small>Layer</small></button>').join("");
    box.innerHTML=html||'<button type="button" disabled>Searching…</button>';box.hidden=false;
    const cs=await cities();
    if($("search").value.trim()!==q)return;
    const matches=[];
    for(const c of cs){if(String(c[2]).toLowerCase().startsWith(low)){matches.push(c);if(matches.length>=6)break;}}
    html+=matches.map(c=>'<button type="button" data-city-lat="'+c[0]+'" data-city-lon="'+c[1]+'"><span>'+esc(c[2])+'</span><small>'+esc(c[4]||c[3])+'</small></button>').join("");
    box.innerHTML=html||'<button type="button" disabled>No matching layers or cities</button>';
  }
  const FEEDS=[["gdeltnews","News"],["quakes","Earthquakes"],["conflicts","Conflicts"],["outages","Outages"],["aircraft","Aircraft"],["airemerg","Emergencies"],["ships","Ships"]];
  function feedList(){const f=cms().feeds;return Array.isArray(f)?f.filter(x=>x&&x.layer).map(x=>[String(x.layer),String(x.label||x.layer)]):FEEDS;}
  function openFeeds(initial){
    const feeds=feedList().filter(([k])=>byId.has(k));
    if(!feeds.length)return;
    let current=initial||feeds[0][0],seq=0;
    const win=openWindow("feeds",txt("feeds"),'<div class="feed-tabs">'+feeds.map(([k,n])=>'<button type="button" class="btn small" data-feed="'+esc(k)+'">'+esc(n)+'</button>').join("")+'</div><div id="feed-content"></div>');
    async function show(k){
      current=k;const mySeq=++seq;
      win.body.querySelectorAll("[data-feed]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.feed===k)));
      const host=win.body.querySelector("#feed-content");host.innerHTML='<p>Loading…</p>';
      try{
        let s;
        s=active.get(k);
          if(!s||!s.data){const l=byId.get(k);s={L:l,data:await D.load(l,view(),{})};}
        if(mySeq!==seq||!win.el.isConnected)return;
        const items=s.data.items||[];
        host.innerHTML=(s.data.note?'<p class="status">'+esc(D.plain(s.data.note))+'</p>':'')+(k!=="scanners"?'<div class="detail-actions"><button type="button" class="btn small primary" id="feed-map">Show on 2D map</button></div>':'')+'<div class="records">'+items.slice(0,60).map((it,i)=>'<button type="button" class="record" data-feed-item="'+i+'">'+esc(D.plain(it.name))+'<small>'+esc(D.plain(((it.facts||[])[0]||[])[1]||"").slice(0,140))+'</small></button>').join("")+'</div>'+(items.length?'':'<p>No reports are available right now.</p>');
        const b=host.querySelector("#feed-map");if(b)b.addEventListener("click",()=>{enable(k);closeWindow("feeds");scrollToMap();});
        host.querySelectorAll("[data-feed-item]").forEach(b=>b.addEventListener("click",()=>showItem(s,items[Number(b.dataset.feedItem)])));
      }catch(e){if(mySeq===seq)host.innerHTML='<p>'+esc(e&&e.gated?e.gated.message:'This feed is unavailable right now. Choose another feed or try again later.')+'</p>';}
    }
    win.body.querySelectorAll("[data-feed]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.feed)));
    show(current);
  }
  function getLocation(){
    return new Promise((resolve,reject)=>{
      if(!navigator.geolocation){reject(new Error("Location unavailable"));return;}
      navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lon:p.coords.longitude}),reject,{timeout:10000,maximumAge:60000});
    });
  }
  function openNearby(){
    const win=openWindow("nearby",txt("nearby_title"),'<p>'+esc(txt("nearby_text"))+'</p><label class="control">Center <select id="near-center"><option value="map">Center of the map</option><option value="me">My location</option></select></label><label class="control">Radius <select id="near-radius">'+[10,25,50,100,250,500,1000].map(n=>'<option value="'+n+'"'+(n===100?" selected":"")+'>'+n+' miles</option>').join("")+'</select></label><div class="detail-actions"><button type="button" class="btn primary" id="near-go">Find events</button><button type="button" class="btn" id="near-clear">Clear radius</button></div><div id="near-results"></div>');
    win.body.querySelector("#near-clear").addEventListener("click",()=>{radiusScope=null;requestDraw();win.body.querySelector("#near-results").innerHTML="";});
    win.body.querySelector("#near-go").addEventListener("click",async()=>{
      const out=win.body.querySelector("#near-results");out.innerHTML='<p>Searching…</p>';
      try{
        let c;
        if(win.body.querySelector("#near-center").value==="me"){c=await getLocation();locationMarker=c;}
        else{const v=view();c={lat:v.lat,lon:v.lon};}
        const miles=Number(win.body.querySelector("#near-radius").value);
        if(!active.size)await Promise.all((Array.isArray(cms().nearby_layers)?cms().nearby_layers:["quakes","volcanoes"]).map(k=>enable(k)));
        await Promise.all(Array.from(active.values()).map(s=>s.promise));
        radiusScope={lat:c.lat,lon:c.lon,miles};
        const found=[];
        for(const s of active.values())for(const it of visibleItems(s)){
          if(it.unmapped||!Number.isFinite(it.lat))continue;
          if(Math.abs(it.lat-c.lat)>miles/69+1)continue;
          const d=distance(c,it);if(d<=miles)found.push({s,it,d});
        }
        found.sort((a,b)=>a.d-b.d);
        out.innerHTML='<p>'+found.length.toLocaleString("en-US")+' results within '+miles+' miles.</p><div class="records">'+found.slice(0,80).map((f,i)=>'<button type="button" class="record" data-near="'+i+'">'+esc(D.plain(f.it.name))+'<small>'+esc(f.s.L.name)+' · '+f.d.toFixed(1)+' mi</small></button>').join("")+'</div>';
        out.querySelectorAll("[data-near]").forEach(b=>b.addEventListener("click",()=>{const f=found[Number(b.dataset.near)];showItem(f.s,f.it);}));
        map.setView([c.lat,c.lon],miles<=25?10:miles<=100?8:miles<=250?6:5);
        requestDraw();
      }catch(e){out.innerHTML='<p>Your location could not be determined. Use the center of the map instead.</p>';}
    });
  }
  function popMap(){
    if(windows.has("map")){closeWindow("map");return;}
    const placeholder=document.createElement("div");placeholder.style.minHeight=wrap.offsetHeight+"px";
    wrap.parentNode.insertBefore(placeholder,wrap);
    openWindow("map",txt("map_title"),wrap,{map:true,onClose:()=>{placeholder.parentNode.insertBefore(wrap,placeholder);placeholder.remove();setTimeout(resize,0);}});
    setTimeout(resize,0);
  }

  // ---------------- Events ----------------
  document.addEventListener("click",e=>{
    const t=e.target.closest("button,a");if(!t)return;
    if(t.dataset.toggle){toggle(t.dataset.toggle);return;}
    if(t.dataset.category){ $("search").value="";setCategory(t.dataset.category,true);return;}
    if(t.dataset.cardToggle){if(!isOn(t.dataset.cardToggle)){if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();}toggle(t.dataset.cardToggle,{scroll:!isOn(t.dataset.cardToggle)});return;}
    if(t.dataset.quick){if(t.dataset.scroll){if(window.GSMapControls&&window.GSMapControls.reopenForPlay)window.GSMapControls.reopenForPlay();}enable(t.dataset.quick);if(t.dataset.scroll)scrollToMap();return;}
    if(t.dataset.select){select(t.dataset.select);return;}
    if(t.dataset.remove){disable(t.dataset.remove);return;}
    if(t.dataset.record!=null){const s=active.get(selected),it=recordItems[Number(t.dataset.record)];if(s&&it){if(!it.unmapped)map.panTo([it.lat,it.lon]);showItem(s,it);}return;}
    if(t.dataset.page){const s=active.get(selected);if(s){s.page+=Number(t.dataset.page);renderRecords();}return;}
    if(t.dataset.tool==="feeds"){openFeeds();return;}
    if(t.dataset.tool==="nearby"){openNearby();return;}
    if(t.dataset.searchLayer){
      const id=t.dataset.searchLayer;$("search-results").hidden=true;$("search").value="";
      renderDirectory();enable(id,{scroll:true});return;
    }
    if(t.dataset.cityLat){
      map.setView([Number(t.dataset.cityLat),Number(t.dataset.cityLon)],11);
      $("search-results").hidden=true;$("search").value="";renderDirectory();scrollToMap();return;
    }
    if(!e.target.closest(".search"))$("search-results").hidden=true;
  });
  // Prevent any data-driven outbound navigation inside the Website View.
  document.addEventListener("click",e=>{
    const a=e.target.closest&&e.target.closest("a[href]");if(!a||!a.closest(".gs-web-app-shell,.qe-window"))return;
    const u=new URL(a.getAttribute("href"),location.href);
    if(u.origin!==location.origin)e.preventDefault();
  },true);

  $("base-map").addEventListener("change",e=>setBase(e.target.value));
  function toggleGrid(){
    grid=!grid;
    for(const id of ["grid-toggle","full-grid-toggle"])$(id).setAttribute("aria-pressed",String(grid));
    requestDraw();
  }
  $("grid-toggle").addEventListener("click",toggleGrid);
  $("full-grid-toggle").addEventListener("click",toggleGrid);
  function setMapFullscreen(on){
    wrap.classList.toggle("map-fullscreen",on);
    document.documentElement.classList.toggle("map-full-lock",on);
    $("map-full-bar").hidden=!on;
    for(const id of ["map-fullscreen","map-fullscreen-tool"]){
      $(id).setAttribute("aria-pressed",String(on));
      $(id).title=on?"Exit full screen map":"Full screen map";
      $(id).setAttribute("aria-label",$(id).title);
    }
    $("map-fullscreen-tool").textContent=txt(on?"exit_fullscreen":"fullscreen");
    resize();requestAnimationFrame(resize);
  }
  for(const id of ["map-fullscreen","map-fullscreen-tool"])$(id).addEventListener("click",()=>setMapFullscreen(!wrap.classList.contains("map-fullscreen")));
  $("map-full-close").addEventListener("click",()=>setMapFullscreen(false));
  $("full-base-map").addEventListener("change",e=>setBase(e.target.value));
  L.DomEvent.disableClickPropagation($("map-full-bar"));
  L.DomEvent.disableScrollPropagation($("map-full-bar"));
  $("measure-toggle").addEventListener("click",e=>{
    measuring=!measuring;measure=[];e.currentTarget.setAttribute("aria-pressed",String(measuring));
    $("map-hint").textContent=txt(measuring?"measure_hint":"map_hint");requestDraw();
  });
  $("zoom-in").addEventListener("click",()=>map.zoomIn());
  $("zoom-out").addEventListener("click",()=>map.zoomOut());
  $("zoom-reset").addEventListener("click",()=>{$("region").value="world";worldView();});
  $("locate").addEventListener("click",async()=>{
    try{locationMarker=await getLocation();map.setView([locationMarker.lat,locationMarker.lon],10);requestDraw();}
    catch(e){toast("Your location is unavailable. Search for a city or choose a region.");}
  });
  let REGIONS={na:[45,-100,3],us:[39,-98,4],sa:[-15,-60,3],eu:[52,15,4],af:[2,20,3],as:[35,90,3],oc:[-25,135,3.5],nyc:[40.758,-73.9855,15]};
  $("region").addEventListener("change",e=>{
    const r=REGIONS[e.target.value];
    if(r)map.setView([r[0],r[1]],r[2]);else worldView();
  });
  $("copy-link").addEventListener("click",async()=>{
    const url=location.origin+currentUrl();
    try{await navigator.clipboard.writeText(url);toast("Map link copied.");}
    catch(e){history.replaceState(null,"",currentUrl());toast("The address bar now contains this map link.");}
  });
  $("pop-map").addEventListener("click",popMap);
  $("clear-all").addEventListener("click",()=>{for(const id of Array.from(active.keys()))disable(id);});
  $("open-feeds").addEventListener("click",()=>openFeeds());
  $("open-nearby").addEventListener("click",openNearby);
  $("category-filter").addEventListener("change",e=>setCategory(e.target.value,false));
  $("sub-filter").addEventListener("change",()=>{limit=PAGE;renderDirectory();});
  $("reset-filters").addEventListener("click",()=>{$("search").value="";setCategory("",false);});
  $("show-more").addEventListener("click",()=>{limit+=PAGE;renderDirectory();});
  let searchTimer=0;
  $("search").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{limit=PAGE;renderDirectory();searchResults();},120);});
  $("search-form").addEventListener("submit",e=>{e.preventDefault();$("search-results").hidden=true;$("layers").scrollIntoView({behavior:"smooth"});});

  function resolve(token){
    token=String(token||"").trim();
    if(byId.has(token))return token;
    const raw=token.replace(/^[xcf]:/,"");
    if(byId.has(raw))return raw;
    if(token.startsWith("f:")&&byId.has("cf-"+raw))return "cf-"+raw;
    if(raw==="1"&&token.startsWith("gn"))return "gdeltnews";
    return null;
  }
  let applied="",mapDefaults="",appliedState=null;
  const str=v=>typeof v==="string"?v.trim():"";
  const REGION_NAMES={na:"North America",us:"United States",sa:"South America",eu:"Europe",af:"Africa",as:"Asia",oc:"Australia & Pacific",nyc:"New York City streets"};
  const REGION_DEFAULTS=REGIONS,BASE_DEFAULTS=Object.assign({},BASES);
  const option=(k,n)=>'<option value="'+esc(k)+'">'+esc(n)+'</option>';
  function applyMapSettings(c){
    const sig=JSON.stringify([c.basemap_defs,c.basemaps,c.default_basemap,c.center,c.regions,c.grid_default_on,c.labels]);
    if(sig===mapDefaults)return;
    mapDefaults=sig;
    const tile=u=>typeof u==="string"&&(/^https:\/\//.test(u)||sameOrigin(u));
    let defs=BASE_DEFAULTS;
    if(Array.isArray(c.basemap_defs)&&c.basemap_defs.some(b=>b&&b.key&&tile(b.url))){
      defs={};
      for(const b of c.basemap_defs)if(b&&b.key&&tile(b.url))defs[b.key]={label:str(b.label)||b.key,url:b.url,max:Number(b.max_zoom)||19,attr:str(b.credit),labels:tile(b.labels_url)?b.labels_url:""};
    }
    let keys=Object.keys(defs);
    if(Array.isArray(c.basemaps)&&keys.some(k=>c.basemaps.includes(k)))keys=keys.filter(k=>c.basemaps.includes(k));
    for(const k of Object.keys(BASES))delete BASES[k];
    for(const k of keys)BASES[k]=defs[k];
    baseDefault=BASES[c.default_basemap]?c.default_basemap:BASES.satellite?"satellite":keys[0];
    for(const id of ["base-map","full-base-map"])if($(id))$(id).innerHTML=keys.map(k=>option(k,BASES[k].label)).join("");
    const q=new URLSearchParams(location.search);
    setBase(BASES[q.get("base")]?q.get("base"):baseDefault);
    if(Array.isArray(c.regions)){
      REGIONS={};let h='<option value="world">'+esc($("region").options[0].textContent)+'</option>';
      for(const r of c.regions)if(r&&r.key&&isFinite(r.lat)&&isFinite(r.lon)){REGIONS[r.key]=[+r.lat,+r.lon,+r.zoom||4];h+=option(r.key,r.label);}
      $("region").innerHTML=h;
    }else{
      REGIONS=REGION_DEFAULTS;
      $("region").innerHTML='<option value="world">'+esc($("region").options[0].textContent)+'</option>'+Object.keys(REGION_NAMES).map(k=>option(k,REGION_NAMES[k])).join("");
    }
    if(!(q.has("lat")&&q.has("lon")))worldView();
    if((c.grid_default_on===true)!==grid)toggleGrid();
  }
  function applyCatalog(){
    if(!rawCatalog)return;
    const c=cms(),managed=rawCatalog.source==="cms";
    const st=window.GS_APP_DATA_STATE;
    // Keep the shared bridge (announcement, ticker, per-layer overrides) on the same fresh settings.
    if(managed){window.GS_WEB_APP_LIVE_SETTINGS=rawCatalog.settings;if(st&&window.GS_APPLY_CMS_OVERRIDES&&(st!==appliedState)){st.siteCatalog=Object.assign({},st.siteCatalog,rawCatalog.settings);appliedState=st;window.GS_APPLY_CMS_OVERRIDES(st);}}
    const sig=JSON.stringify(c);
    if(sig===applied)return;
    applied=sig;
    PAGE=Number(c.page_size)>=1?Math.floor(Number(c.page_size)):12;
    const hidden=new Set(Array.isArray(c.hidden_layers)?c.hidden_layers:[]);
    const ov=c.layer_overrides&&typeof c.layer_overrides==="object"?c.layer_overrides:{};
    const defs=rawCatalog.categories||[];
    let order=defs;
    if(!managed){
      const wanted=Array.isArray(c.categories)?c.categories.map(x=>str(x).toLowerCase()):[];
      order=wanted.map(x=>defs.find(d=>d.id===x||d.title.toLowerCase()===x)).filter(Boolean);
      // Ignore legacy placeholder category lists that name categories this catalog does not have.
      if(!order.length||(order.length<wanted.length&&new Set(wanted).has("power grid")))order=defs;
    }
    CATS={};
    for(const d of order)CATS[d.id]=[d.title,d.icon,d.color,d.desc,d.first,d.picture,"",!!d.optional];
    // Once the catalog is Drupal content, order and featured flags come from that content.
    const featured=new Map(),known=new Set(rawCatalog.layers.map(l=>l.id));
    if(!managed)for(const f of Array.isArray(c.featured_cards)?c.featured_cards:[]){
      const id=f&&(f.layer||f.key);if(!id)continue;
      if(hidden.has(f.key)||(ov[f.key]&&ov[f.key].hidden===true)){hidden.add(id);continue;}
      if(known.has(id))featured.set(id,f);
    }
    const rank=new Map(Array.from(featured.keys()).map((id,i)=>[id,i])),groups=Object.keys(CATS);
    const key=l=>managed?0:rank.has(l.id)?rank.get(l.id):1e4+groups.indexOf(l.group);
    layers=rawCatalog.layers.filter(l=>CATS[l.group]&&!hidden.has(l.id)&&!(ov[l.id]&&ov[l.id].hidden===true)).map(l=>{
      const f=featured.get(l.id)||{},o=ov[l.id]||ov[f.key]||{};
      return Object.assign({},l,{name:str(o.title)||str(f.title)||l.name,desc:str(o.summary)||str(f.summary)||l.desc,status:str(l.badge)||str(f.status),featured:managed?!!l.featured:!!f.key,color:str(l.color)||(l.reg&&(l.reg.color||l.reg.stroke||l.reg.fill))||CATS[l.group][2]});
    }).map((l,i)=>[l,i]).sort((a,b)=>key(a[0])-key(b[0])||a[1]-b[1]).map(x=>x[0]);
    byId=new Map(layers.map(l=>[l.id,l]));
    for(const id of Array.from(active.keys())){if(byId.has(id))active.get(id).L=byId.get(id);else disable(id);}
    const used=Object.entries(CATS).filter(([g])=>layers.some(l=>l.group===g));
    $("catalog-count").textContent=layers.length+" layers in "+used.length+" categories";
    $("category-filter").innerHTML=option("",txt("all_categories"))+used.map(([g,k])=>option(g,k[0])).join("");
    $("nav").innerHTML='<button type="button" class="nav-link" data-nav="">'+esc(txt("all_layers"))+'</button>'+used.map(([g,k])=>'<button type="button" class="nav-link" data-nav="'+esc(g)+'">'+esc(k[0])+'</button>').join("");
    if(str(c.label))$("gs-title").textContent=str(c.label);
    if(str(c.focus))$("gs-sa-sub").textContent=str(c.focus);
    const shot=$("overview-image");
    if(shot){const u=picUrl(c.picture);if(u)shot.src=u;shot.hidden=!u;}
    $("open-feeds").hidden=!feedList().some(([k])=>byId.has(k));
    if($("open-presentation"))$("open-presentation").hidden=c.presentation_mode===false;
    renderCards();setCategory(category,false);
    applyMapSettings(c);
    sync();
  }
  async function init(){
    try{
      const c=cms();
      const ds=(Array.isArray(c.datasets)?c.datasets:[]).find(d=>d&&d.key==="globalstatus-catalog");
      const url=(APP.endpoints&&APP.endpoints.catalog)||(ds&&str(ds.endpoint))||"/app/catalog.json";
      const r=await fetch(sameOrigin(url)?url:"/app/catalog.json",{credentials:"same-origin",headers:{Accept:"application/json"}});
      if(!r.ok)throw new Error("Catalog request failed: "+r.status);
      const data=await r.json();
      if(!data||!Array.isArray(data.layers)||!Array.isArray(data.categories))throw new Error("Catalog response is invalid");
      rawCatalog=data;
      $("nav").addEventListener("click",e=>{const b=e.target.closest("[data-nav]");if(b){$("search").value="";setCategory(b.dataset.nav,true);}});
      applyCatalog();
      if(window.GS_APP_DATA_SYNC)window.GS_APP_DATA_SYNC.then(applyCatalog,applyCatalog);
      window.addEventListener("gs:app-data-synced",applyCatalog);
      const q=new URLSearchParams(location.search);
      if(q.get("base"))setBase(q.get("base"));
      if(q.has("lat")&&q.has("lon")){
        const lat=Number(q.get("lat")),lon=Number(q.get("lon"));
        let z=q.has("zoom")?Number(q.get("zoom")):NaN;
        if(!Number.isFinite(z)&&q.has("z")){const h=Number(q.get("z"));if(h>0)z=clamp(Math.log2(40000000/h),1,18);}
        if(Number.isFinite(lat)&&Number.isFinite(lon))map.setView([lat,lon],Number.isFinite(z)?z:5,{animate:false});
      }
      const ids=(q.get("on")||q.get("layer")||"").split(",").map(resolve).filter(Boolean);
      const hash=/^#layer=(.+)$/.exec(location.hash);
      if(hash){let id=null;try{id=resolve(decodeURIComponent(hash[1]));}catch(e){}if(id)ids.push(id);}
      for(const id of ids)enable(id,{focus:false});
      document.body.dataset.ready="true";
    }catch(e){
      $("directory-status").textContent="The layer catalog could not be loaded. Reload the page to try again.";
      console.error(e);
    }
  }
  window.GlobalStatusWeb={get label(){return str(cms().label);},map,view,globeUrl,layerPic,get cats(){return CATS;},enable,disable,toggle,active,get layers(){return layers;},showItem,fitLayer,setBase,openWindow,closeWindow,draw:requestDraw};
  init();
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.globalstatus = function () {
   if (!layers.length || !window.GSCategoryNav) return null;
   return window.GSCategoryNav.group(
    Object.entries(CATS).map(function ([id,c]) {
     return {id:id,label:c[0],open:function () { $("search").value=""; setCategory(id,true); }};
    }),
    layers.map(function (l) {
     return {id:l.id,label:l.name,group:l.group,open:function () {
      enable(l.id,{scroll:false});
      select(l.id);
      scrollToMap();
     }};
    })
   );
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.globalstatus = function () {
    if (!layers.length) return null;
    return {
      getMap: function () { return map; },
      getGroups: function () {
        var byCat = new Map();
        Object.entries(CATS).forEach(function (pair) {
          byCat.set(pair[0], { id: pair[0], name: pair[1][0], layers: [] });
        });
        layers.forEach(function (l) {
          var gid = l.group || "other";
          if (!byCat.has(gid)) byCat.set(gid, { id: gid, name: gid, layers: [] });
          var st = active.get(l.id);
          var cnt = st && st.data && Array.isArray(st.data.items) ? st.data.items.length : (typeof l.count === "number" ? l.count : 0);
          byCat.get(gid).layers.push({
            id: l.id,
            name: l.name,
            color: l.color || (CATS[gid] && CATS[gid][1]) || "#38bdf8",
            count: cnt,
            active: active.has(l.id)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) {
        if (on) enable(id, { focus: false });
        else disable(id);
      },
      clearAll: function () {
        Array.from(active.keys()).forEach(function (id) { disable(id); });
      },
      getPins: function () {
        var out = [];
        active.forEach(function (st, id) {
          var l = layers.find(function (x) { return x.id === id; });
          var col = (l && l.color) || "#38bdf8";
          var items = (st && st.data && Array.isArray(st.data.items)) ? st.data.items : [];
          for (var i = 0; i < items.length && out.length < 3000; i++) {
            var it = items[i];
            if (it && Number.isFinite(Number(it.lat)) && Number.isFinite(Number(it.lon))) {
              out.push({
                lat: Number(it.lat),
                lon: Number(it.lon),
                color: it.color || col,
                label: String(it.name || it.title || (l && l.name) || id)
              });
            }
          }
        });
        return out;
      }
    };
  };
})();
