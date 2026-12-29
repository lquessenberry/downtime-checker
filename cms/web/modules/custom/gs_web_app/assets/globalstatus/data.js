/* globalstatus.app Website View: data adapters for every 2D layer. No 3D engine.
   Shared adapter core follows the same 2D loader design used by the other views. */
(function (root) {
  "use strict";
  const CFG = root.GS_WEB_APP || {};
  const V = CFG.version || (document.body && document.body.dataset.version) || "";
  const ASSETS = CFG.assetBase || "/globalstatus-web/";
  const SAVED = ASSETS.replace(/globalstatus\/$/, "quietearth/fallback/");
  const cache = new Map();
  const D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function plain(v) {
    if (v == null) return "";
    if (Array.isArray(v)) return v.map(plain).filter(Boolean).join(", ");
    if (typeof v === "object") return Object.entries(v).filter(([k]) => !hiddenKey(k)).map(([k, x]) => {
      const t = plain(x); return t ? label(k) + ": " + t : "";
    }).filter(Boolean).join(" · ");
    return String(v).replace(/<[^>]*>/g, " ").replace(/(?:https?:\/\/|www\.)\S*/gi, "").replace(/\btel:\S*/gi, "").replace(/\s+/g, " ").trim();
  }
  function hiddenKey(k) {
    return /^(url|urls|link|links|href|page|website|web|sourceurl|originalsourceurl|credit|credits|attribution|source|sources|originalsource|author|authors|by|license|licence|terms|placesrc|img|image|vid|src)$/i.test(k) || /url$/i.test(k);
  }
  function label(k) {
    const names = { n:"Name", lat:"Latitude", lon:"Longitude", mag:"Magnitude", frp:"Fire radiative power (MW)", t:"Time", st:"State", kt:"Wind (kt)", mb:"Pressure (mb)", sog:"Speed (knots)", cog:"Course", alt:"Altitude (ft)", gs:"Ground speed", sq:"Squawk", pou:"Undernourishment (%)", pouValue:"Undernourishment (%)", householdPct:"Households with guns (%)", rate:"Rate", mw:"Capacity (MW)", elev_ft:"Elevation (ft)", iata:"IATA", icao:"ICAO", cc:"Country", osmId:"Map record", osmType:"Map object type", lvl:"Water level", obs:"Observed level", e:"Event", h:"Headline", p:"Place" };
    return names[k] || String(k).replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, c => c.toUpperCase());
  }
  function time(v) {
    if (v == null || v === "") return "";
    let d;
    if (typeof v === "number" || /^\d{10,13}$/.test(String(v))) {
      const n = Number(v); d = new Date(n < 1e11 ? n * 1000 : n);
    } else d = new Date(v);
    if (!d || !Number.isFinite(d.getTime())) return plain(v);
    return d.toLocaleString("en-US", { timeZone:"America/Chicago", month:"short", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit", timeZoneName:"short" });
  }
  function value(k, v) {
    if (v == null || v === "") return "";
    if (/^(time|timestamp|updated|updatedAt|sentUtc|alertDate|fetchedAt|net|start|end|expires)$/i.test(k) && (typeof v === "number" || /^\d{4}-\d\d-\d\dT/.test(String(v)))) return time(v);
    if (typeof v === "number") return Number.isInteger(v) ? v.toLocaleString("en-US") : String(Math.round(v * 1000) / 1000);
    if (typeof v === "boolean") return v ? "Yes" : "No";
    return plain(v);
  }
  function facts(o, skip) {
    if (!o || typeof o !== "object") return [];
    const out = [];
    for (const [k, v] of Object.entries(o)) {
      if (hiddenKey(k) || (skip && skip.includes(k))) continue;
      const t = value(k, v);
      if (t) out.push([label(k), t.slice(0, 1800)]);
    }
    return out;
  }
  function valid(lat, lon) {
    return lat != null && lon != null && lat !== "" && lon !== "" && Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 360;
  }
  function pt(lat, lon, name, f, extra) {
    if (!valid(lat, lon)) return null;
    return Object.assign({ lat:Number(lat), lon:Number(lon), name:plain(name) || "Unnamed location", facts:f || [] }, extra || {});
  }
  const cleanList = a => a.filter(Boolean);
  function objPoint(o, fallback) {
    if (!o || typeof o !== "object") return null;
    let lat = o.lat ?? o.latitude ?? o.la;
    let lon = o.lon ?? o.lng ?? o.longitude ?? o.long ?? o.lo;
    if ((lat == null || lon == null) && o.geometry && o.geometry.type === "Point") [lon, lat] = o.geometry.coordinates;
    const name = o.name || o.n || o.title || o.h || o.place || o.id || fallback || "Location";
    return pt(lat, lon, typeof name === "string" ? name : String(name), facts(o, ["name","lat","lon","latitude","longitude","color","geometry"]), o.color && /^#[0-9a-f]{3,8}$/i.test(o.color) ? { color:o.color } : {});
  }
  async function bytes(url, timeout) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeout || 25000);
    try {
      const r = await fetch(url, { signal:ctl.signal });
      if (!r.ok) {
        const err = new Error("HTTP " + r.status);
        if ((r.status === 401 || r.status === 403) && /^\/(api|layers-data)\//.test(url)) {
          try { const body = await r.json(); if (body && /^(sign_in_required|package_required)$/.test(body.error)) { err.gated = { message: plain(body.message), signIn: body.sign_in, pricing: body.pricing }; } } catch (e) {}
        }
        throw err;
      }
      let b = new Uint8Array(await r.arrayBuffer());
      if (b.length > 2 && b[0] === 0x1f && b[1] === 0x8b) {
        b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      }
      return b;
    } finally { clearTimeout(timer); }
  }
  function local(url) {
    if (!url.startsWith("/") || url.startsWith("/api/")) return url;
    const v = url.split("?")[0] + "?v=" + encodeURIComponent(V);
    // Camera indexes are large and stay on the upstream app; an absolute URL skips the shared /geo/ rewrite.
    if (url.startsWith("/geo/cams/")) return location.origin + v;
    return v;
  }
  async function get(url, opts) {
    opts = opts || {};
    const u = local(url);
    const cacheable = !opts.fresh && u.startsWith("/") && !u.startsWith("/api/");
    if (cacheable && cache.has(u)) return cache.get(u);
    const p = bytes(u, opts.timeout).then(b => JSON.parse(new TextDecoder().decode(b)));
    if (cacheable) {
      cache.set(u, p);
      p.catch(() => cache.delete(u));
    }
    return p;
  }
  const scripts = new Map();
  function script(url) {
    if (!scripts.has(url)) scripts.set(url, new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = local(url);
      s.onload = resolve;
      s.onerror = () => { scripts.delete(url); s.remove(); reject(new Error("Could not load " + url)); };
      document.head.appendChild(s);
    }));
    return scripts.get(url);
  }
  async function fallback(name) {
    try { return await get(SAVED + name + ".json"); }
    catch (e) { return null; }
  }
  function savedNote(f) { return "Live feed unavailable. Showing a saved copy from " + time(f.savedAt) + "."; }
  async function feed(url, fb, pick, opts) {
    let d = null, err = null;
    try { d = await get(url, { fresh:true, timeout:15000 }); } catch (e) { if (e && e.gated) throw e; err = e; }
    let arr = d ? (pick ? pick(d) : d.points) : null;
    const unavailable = !d || (d && d.error) || (d && d.ok === false);
    const nestedError = d && Array.isArray(d.sources) && d.sources.some(x => x && x.error);
    if ((!arr || !arr.length) && (unavailable || nestedError || (opts && opts.emptyFallback)) && fb) {
      const f = await fallback(fb);
      if (f) return { d:f.data, arr:(pick ? pick(f.data) : f.data.points) || [], note:savedNote(f), saved:true };
    }
    if (!d) {
      if (opts && opts.allowEmpty) return { d:{}, arr:[], note:"The live feed is unavailable right now. Use Refresh to try again." };
      throw err || new Error("Feed unavailable");
    }
    let note = "";
    if (d.note) note = plain(d.note);
    if (d.error) note = [note, d.error === "Awaiting poller" ? "Waiting for the live feed to update." : plain(d.error)].filter(Boolean).join(" ");
    else if (d.stale) note = [note, "The latest available data is older than usual."].filter(Boolean).join(" ");
    if (d.updated) note = [note, "Updated " + time(d.updated) + "."].filter(Boolean).join(" ");
    return { d, arr:arr || [], note };
  }

  function centre(g) {
    if (!g) return null;
    if (g.type === "GeometryCollection") {
      for (const x of g.geometries || []) { const c = centre(x); if (c) return c; }
      return null;
    }
    let minx=Infinity, miny=Infinity, maxx=-Infinity, maxy=-Infinity;
    function walk(c) {
      if (!Array.isArray(c)) return;
      if (typeof c[0] === "number") { minx=Math.min(minx,c[0]); maxx=Math.max(maxx,c[0]); miny=Math.min(miny,c[1]); maxy=Math.max(maxy,c[1]); }
      else for (const x of c) walk(x);
    }
    walk(g.coordinates);
    return Number.isFinite(minx) ? [(minx+maxx)/2,(miny+maxy)/2] : null;
  }
  function geometryItem(g, name, f, extra) {
    const c = centre(g);
    if (!c) return null;
    const it = pt(c[1], c[0], name, f, extra);
    if (!it) return null;
    if (g.type === "LineString") it.lines = [g.coordinates];
    else if (g.type === "MultiLineString") it.lines = g.coordinates;
    else if (g.type === "Polygon") it.rings = g.coordinates;
    else if (g.type === "MultiPolygon") it.rings = g.coordinates.flat();
    else if (g.type === "GeometryCollection") {
      it.lines=[]; it.rings=[];
      for (const x of g.geometries || []) {
        const y=geometryItem(x,name,f);
        if(y){it.lines.push(...(y.lines||[]));it.rings.push(...(y.rings||[]));}
      }
    }
    return it;
  }
  function geoItems(features, L) {
    L = L || {};
    const out=[];
    for (const f of features || []) {
      const p=Object.assign({},f.properties||{});
      if (p.depth == null && f.geometry && f.geometry.type==="Point" && f.geometry.coordinates.length>2) p.depth=f.geometry.coordinates[2];
      let name=L.title && p[L.title]!=null ? p[L.title] : (p.name||p.NAME||p.title||p.place||p.IDENT||p.Name||L.name||"Location");
      let fs;
      if (L.kind==="lines") {
        const lf=L.lineFields||["IDENT","TYPE_CODE"], ll=L.lineLabels||["Route","Type"];
        name=p[lf[0]]||ll[0];
        fs=lf.map((k,i)=>[ll[i],plain(p[k])]).filter(x=>x[1]);
      } else if(L.fields) {
        fs=L.fields.map(fd=>{
          let v=p[fd[0]];
          if(v==null||v==="")return null;
          if(fd[2]==="ms"||fd[2]==="iso")v=time(v);
          else if(typeof v==="number")v=Math.round(v*100)/100;
          return [fd[1],plain(v)];
        }).filter(Boolean);
      } else fs=facts(p);
      const extra={};
      if(L.styleBy && L.palette) extra.color=L.palette[String(p[L.styleBy])];
      if(L.key==="usdm") {
        name=["D0 Abnormally Dry","D1 Moderate Drought","D2 Severe Drought","D3 Extreme Drought","D4 Exceptional Drought"][Number(p.DM)]||"Drought area";
        fs=[["Drought category",name]];
      }
      if(p.mag!=null && Number.isFinite(Number(p.mag))) {
        extra.size=clamp(2.5+Number(p.mag)*1.1,3,11);
        if(/quake|usgs-|emsc/.test(L.key||"") || L.key==="quakes") extra.color=quakeColor(Number(p.mag));
      }
      const it=geometryItem(f.geometry,name,fs,extra);
      if(it) out.push(it);
    }
    return out;
  }
  function quakeColor(m) {
    if(m<2.5)return "#f6e27a"; if(m<4)return "#f0c14a"; if(m<5)return "#f08a24"; if(m<6)return "#e25b12"; return "#ff4d4d";
  }
  function packRows(rows) {
    return cleanList((rows||[]).map(r=>pt(r[0],r[1],r[2],[["Region",r[3]],["Period",r[4]],["Summary",r[5]],["Details",r[6]]].map(x=>[x[0],plain(x[1])]).filter(x=>x[1]))));
  }
  async function arcAll(base,L,extra,maxPages) {
    const all=[];
    for(let page=0,off=0;page<(maxPages||15);page++) {
      const q=new URLSearchParams({where:L.where||"1=1",outFields:L.outFields||"*",returnGeometry:"true",outSR:"4326",f:"geojson",resultRecordCount:"2000",resultOffset:String(off)});
      let d;
      for(let attempt=0;;attempt++){
        try{
          d=await get(base+"/query?"+q.toString()+(extra||""),{fresh:true});
          if(d.error)throw new Error(d.error.message||"Map service error");
          break;
        }catch(e){
          if(attempt>=2)throw e;
          await new Promise(resolve=>setTimeout(resolve,800*(attempt+1)));
        }
      }
      const f=d.features||[];
      for(const x of f)all.push(x);
      if(!f.length || (f.length<2000 && !(d.properties&&d.properties.exceededTransferLimit)))break;
      off+=f.length;
    }
    return all;
  }

  const GIBS="https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/";
  const R=20037508.342789244;
  function bounds(z,x,y) {
    const n=2**z, s=2*R/n;
    return [-R+x*s,R-(y+1)*s,-R+(x+1)*s,R-y*s];
  }
  function day(ago){return new Date(Date.now()-ago*86400000).toISOString().slice(0,10);}
  function gibs(L,t) {
    const ext=L.fmt==="image/jpeg"||L.fmt==="jpg"?"jpg":"png";
    return (z,x,y)=>GIBS+L.layer+"/default/"+(L.time?(t||"default"):"default")+"/"+L.tms+"/"+z+"/"+y+"/"+x+"."+ext;
  }
  function wms(url,layers,extra) {
    return (z,x,y)=>{
      const b=bounds(z,x,y);
      const q=new URLSearchParams({service:"WMS",request:"GetMap",version:"1.1.1",layers,styles:"",format:"image/png",transparent:"true",srs:"EPSG:3857",bbox:b.join(","),width:"256",height:"256"});
      for(const k in extra||{})q.set(k,extra[k]);
      return url+(url.includes("?")?"&":"?")+q.toString();
    };
  }
  function arcExport(url,path,extra) {
    return (z,x,y)=>url+path+"?bbox="+bounds(z,x,y).join(",")+"&bboxSR=3857&imageSR=3857&size=256,256&transparent=true&f=image"+(extra||"");
  }
  function stamp(ms) {
    const d=new Date(ms);d.setUTCSeconds(0,0);d.setUTCMinutes(d.getUTCMinutes()-d.getUTCMinutes()%10);
    return d.toISOString().replace(".000Z","Z");
  }
  async function raster(L) {
    const r=L.reg;
    if(r.kind==="wmts") {
      return {items:[],tiles:[{url:gibs(r,"default"),max:r.maxLevel||6}],note:r.time?"Latest available satellite image.":"Satellite imagery.",
        alternatives:r.time?[1,2,3].map(n=>({tiles:[{url:gibs(r,day(n)),max:r.maxLevel||6}],note:"Showing satellite image from "+day(n)+" (UTC)."})):[],
        dateControl:r.time?true:false};
    }
    if(r.kind==="wms") {
      const extra={};
      let note="Latest available imagery.";
      if(r.eumetsat) {
        const d=new Date(Date.now()-75*60000);d.setUTCMinutes(0,0,0);
        extra.time=d.toISOString().replace(".000Z","Z");note="Image time: "+time(d.getTime())+".";
      }
      return {items:[],tiles:[{url:wms(r.url,r.layers,extra),max:12}],note};
    }
    if(r.kind==="arcgis")return {items:[],tiles:[{url:arcExport(r.url,"/export","&format=png32&dpi=96"+(r.show?"&layers=show:"+encodeURIComponent(r.show):"")),max:14}],note:"Map service imagery."};
    if(r.kind==="arcgis-image") {
      let extra="&format=png",note="Map service imagery.";
      try {
        const m=await get(r.url+"?f=json",{fresh:true,timeout:12000});
        if(r.timeAware&&m.timeInfo&&m.timeInfo.timeExtent) {
          const e=m.timeInfo.timeExtent,t=Math.min(Math.max(Date.now(),e[0]),e[1]);
          extra+="&time="+t;note="Valid "+time(t)+".";
        }
      } catch(e){}
      return {items:[],tiles:[{url:arcExport(r.url,"/exportImage",extra),max:14}],note};
    }
    if(r.kind==="goes-loop") {
      let latest=null;
      try {
        const res=await fetch(GIBS+"GOES-East_ABI_GeoColor/default/default/GoogleMapsCompatible_Level7/0/0/0.png",{cache:"no-store"});
        const h=res.headers.get("layer-time-actual");
        if(h&&Number.isFinite(Date.parse(h)))latest=Date.parse(h);
      }catch(e){}
      const make=t=>["GOES-West_ABI_GeoColor","GOES-East_ABI_GeoColor"].map(layer=>({url:gibs({layer,tms:"GoogleMapsCompatible_Level7",time:true},"")&&gibs({layer,tms:"GoogleMapsCompatible_Level7",time:true},t),max:6}));
      if(latest==null)return {items:[],tiles:make("default"),note:"Latest available GOES cloud image."};
      const frames=[];
      for(let i=5;i>=0;i--){const t=latest-i*600000;frames.push({label:time(t),tiles:make(stamp(t))});}
      return {items:[],tiles:frames[frames.length-1].tiles,frames,note:"Six recent GOES East and West cloud images."};
    }
    throw new Error("Unsupported imagery");
  }

  // Compact storage for very large point sets: decode names and details only on demand.
  function lazy(rows,latIndex,lonIndex,nameFn,factsFn,extraFn) {
    const out=new Array(rows.length);
    let n=0;
    for(let i=0;i<rows.length;i++) {
      const r=rows[i];
      if(!r||!valid(r[latIndex],r[lonIndex]))continue;
      const o={lat:Number(r[latIndex]),lon:Number(r[lonIndex])};
      Object.defineProperties(o,{
        name:{get(){return plain(nameFn(r,i))||"Unnamed location";},enumerable:true},
        facts:{get(){return factsFn(r,i).filter(x=>x&&x[1]!=null&&x[1]!=="").map(x=>[x[0],plain(x[1])]);},enumerable:true}
      });
      if(extraFn)Object.assign(o,extraFn(r,i));
      out[n++]=o;
    }
    out.length=n;
    return out;
  }
  const at=(a,i)=>Array.isArray(a)&&i!=null&&i>=0?a[i]:"";
  function coded(d,L) {
    const fields=d.fields||[];
    const decode=(r,j)=>{
      const k=fields[j],v=r[j];
      if(v==null||v===-1)return "";
      if(typeof v==="number") {
        const dict={brand:"brands",operator:"operators",state:"states",type:"types",purpose:"purposes",name:"names",kind:"kinds",maxspeed:"maxspeeds",direction:"directions",surveillance:"surveillance"}[k];
        if(dict&&Array.isArray(d[dict])) {
          const x=at(d[dict],v);
          if(k==="state"&&d.stateNames)return d.stateNames[x]||x;
          return x;
        }
      }
      return v;
    };
    const ni=fields.indexOf("name");
    return lazy(d.r||[],fields.indexOf("lat"),fields.indexOf("lon"),
      r=>{
        if(ni>=0&&decode(r,ni))return decode(r,ni);
        const city=fields.indexOf("city"),state=fields.indexOf("state");
        const where=[city>=0?decode(r,city):"",state>=0?decode(r,state):""].filter(Boolean).join(", ");
        return L.name+(where?" · "+where:"");
      },
      r=>fields.map((k,j)=>j<2||k==="name"?null:[label(k),decode(r,j)]));
  }

  function infraRows(key,d,small) {
    if(key==="airports") {
      const fields=d.fields||[];
      const li=fields.indexOf("lat"),lo=fields.indexOf("lon");
      return lazy(d.rows||[],li,lo,r=>r[1]||r[0],r=>{
        const o={};fields.forEach((k,i)=>o[k]=r[i]);
        return [["Identifier",o.ident],["Type",{L:"Large airport",M:"Medium airport",S:"Small airport",H:"Heliport",W:"Seaplane base"}[o.type]||o.type],["City",o.city],["Country",(d.countries||{})[o.cc]||o.cc],["IATA",o.iata],["ICAO",o.icao],["Elevation (ft)",o.elev_ft]];
      });
    }
    if(key==="powerplants") {
      const fuels=["coal","gas","oil","nuclear","hydro","solar","wind","other"];
      return lazy(d.rows||[],0,1,r=>r[4]||"Unnamed power plant",r=>[["Fuel",fuels[r[2]]||"other"],["Capacity (MW)",r[3]],["Details",at(d.details,r[9])],["Owner",at(d.owners,r[5])],["Place",at(d.places,r[6])],["Year",r[7]||""]]);
    }
    return lazy(d.rows||[],0,1,r=>r[3]||({fire:"Fire station",police:"Police station",sheriff:"Sheriff's office",hospitals:"Hospital"}[key]),r=>{
      const f=[["Address",r[4]],["Place",at(d.places,r[5])],["ZIP",r[6]],["County",at(d.counties,r[7])]];
      if(key==="hospitals")f.push(["Type",at(d.types,r[9])],["Trauma level",String(at(d.trauma,r[10])||"").split("\t")[0]],["Beds",r[12]>=0?r[12]:""],["Phone",r[16]]);
      else f.push(["Type",at(d.types,r[2])]);
      return f;
    });
  }
  function powerLines(d,file) {
    const colors=["#4fa3ff","#35d08a","#ffd24a","#ff9a3c","#ff4f4f","#ff4fd8","#b48cff","#a7b0ba"];
    const labels=["Under 100 kV","100–161 kV","220–287 kV","345 kV","500 kV","735 kV and above","DC","Voltage not listed"];
    const q=d.q||1000;
    return cleanList((d.lines||[]).map((row,i)=>{
      const lines=(row[1]||[]).map(flat=>{
        let x=0,y=0;const a=[];
        for(let j=0;j+1<flat.length;j+=2){x+=flat[j];y+=flat[j+1];a.push([x/q,y/q]);}
        return a;
      });
      const first=lines.find(l=>l.length);
      if(!first)return null;
      const mid=first[Math.floor(first.length/2)];
      return pt(mid[1],mid[0],"Transmission line",[["Voltage class",labels[row[0]]||labels[7]]],{lines,color:colors[row[0]]||colors[7],power:{file,i}});
    }));
  }
  function viewTiles(index,deg,view) {
    const b=view.bounds;
    const rows=[],cols=[];
    for(let r=Math.floor((clamp(b.s,-90,89.999)+90)/deg);r<=Math.min(Math.floor((clamp(b.n,-90,89.999)+90)/deg),180/deg-1);r++)rows.push(r);
    const nc=360/deg;
    if(b.e-b.w>=360){for(let c=0;c<nc;c++)cols.push(c);}
    else for(let c=Math.floor((b.w+180)/deg);c<=Math.floor((b.e+180)/deg);c++)cols.push(((c%nc)+nc)%nc);
    const out=[];
    for(const r of rows)for(const c of new Set(cols)){const k=r+"_"+c;if(index.tiles&&index.tiles[k])out.push(k);}
    return out;
  }

  async function states(){return (await get(ASSETS + "data/us-states.json")).states;}
  async function countries() {
    const [d,s]=await Promise.all([get("/geo/countries.geojson"),get("/layers-data/crime/small-countries.json").catch(()=>({countries:{}}))]);
    const out={};
    for(const f of d.features||[]) {
      const g=f.geometry;if(!g)continue;
      out[f.properties.iso]={c:centre(g),rings:g.type==="Polygon"?g.coordinates:g.type==="MultiPolygon"?g.coordinates.flat():[]};
    }
    for(const [k,v] of Object.entries(s.countries||{}))if(!out[k])out[k]=v;
    return out;
  }
  const SCALE=["#fef08a","#facc15","#fb923c","#ef4444","#dc2626","#a855f7"];
  function heat(v,max) {
    if(v==null||!Number.isFinite(Number(v)))return "#64748b";
    const t=Math.sqrt(clamp(Number(v)/(max||1),0,1));
    return SCALE[Math.min(SCALE.length-1,Math.floor(t*SCALE.length))];
  }
  async function choropleth(scope,records) {
    const shapes=scope==="us"?await states():await countries();
    const vals=Object.values(records).map(r=>Number(r.value)).filter(Number.isFinite).sort((a,b)=>a-b);
    const max=vals.length?vals[Math.floor((vals.length-1)*.95)]||vals[vals.length-1]:1;
    return cleanList(Object.entries(records).map(([k,r])=>{
      const s=shapes[k];if(!s||!s.c)return null;
      return pt(s.c[1],s.c[0],r.name||s.name||k,r.facts||[],{rings:s.rings,color:r.color||heat(r.value,max),value:r.value});
    }));
  }
  function ccwRelation(S,p,d) {
    const P=S[p],D=S[d];if(!P||!D)return null;
    if(p===d)return ["selected","Your permit state"];
    if(D.permitless&&!D.permitlessResidentsOnly)return ["permitless","Permitless carry"];
    const h=D.honors||{};
    if(P.noPermits&&h.type!=="vehicle")return ["not","Not honored"];
    if(h.type==="vehicle")return ["restricted","Vehicle only"];
    if(h.type==="all")return h.resident?["restricted","Honored with restrictions"]:["honored","Honored"];
    if(h.type==="list"&&Array.isArray(h.list)&&h.list.includes(p))return (h.resident||(h.cls&&h.cls[p]))?["restricted","Honored with restrictions"]:["honored","Honored"];
    return ["not","Not honored"];
  }
  async function ccw(permit) {
    const d=await get("/api/ccw-reciprocity");
    const S=d.states||{};
    const colors={selected:"#60a5fa",permitless:"#22c55e",honored:"#84cc16",restricted:"#f59e0b",not:"#ef4444"};
    const rec={};
    for(const [k,s] of Object.entries(S)) {
      const rel=ccwRelation(S,permit||"AR",k);
      rec[k]={name:s.name,color:colors[rel[0]],facts:[["Permit from",(S[permit||"AR"]||{}).name||""],["Recognition",rel[1]],["Permitless carry",plain(s.permitlessRule)],["Minimum age",plain(s.minAge)],["Duty to inform",plain(s.inform)],["Restricted places",plain(s.places)],["Note",plain(d.disclaimer)]]};
    }
    return {items:await choropleth("us",rec),note:"Choose a permit state to see where that permit is recognized.",options:{type:"ccw",states:Object.entries(S).map(([k,s])=>[k,s.name]).sort((a,b)=>a[1].localeCompare(b[1])),value:permit||"AR"}};
  }
  async function crime(L,city) {
    const base="/layers-data/crime/";
    const k=L.id;
    if(k==="crime-city-incidents") {
      city=city||"chicago";
      let d=null;
      try{d=await get("/api/city-crime?city="+encodeURIComponent(city),{fresh:true,timeout:15000});}catch(e){}
      let note="";
      if(!d||!d.ok) {
        const f=await fallback("city-crime");
        d=f&&f.data.find(x=>x.city===city);
        if(d)note=savedNote(f);
      }
      const items=lazy((d&&d.items)||[],0,1,r=>r[3]||"Reported incident",r=>[["Reported",r[2]],["Location",r[4]],["City",(d&&d.name)||city]]);
      return {items,note:note||(items.length?"Reported incidents in "+((d&&d.name)||city)+".":"No incidents are available for this city right now."),options:{type:"city",value:city},focus:true};
    }
    if(k==="crime-piracy") {
      const d=await get(base+"piracy.json.gz");
      return {items:lazy(d.items||[],0,1,r=>at(d.types,r[3])||"Maritime incident",r=>[["Date",r[2]],["Vessel type",at(d.vesselTypes,r[4])],["Vessel",r[5]],["Reference",r[6]]],r=>({color:String(r[2])>="2020"?"#22d3ee":"#0891b2"}))};
    }
    if(k==="crime-prisons") {
      const d=await get(base+"prisons.json.gz");
      return {items:lazy(d.rows||[],0,1,r=>r[2]||"Prison",r=>[["Operator",r[3]],["Capacity",r[4]||""],["Country",r[5]]])};
    }
    if(k==="crime-active-shooter") {
      const d=await get(base+"active-shooter.json");
      return {items:lazy(d.items||[],0,1,r=>r[3]||r[4],r=>[["Date",r[2]],["City",r[4]],["State",r[5]],["Setting",r[6]],["Report",r[7]]])};
    }
    if(k==="crime-mass-shootings") {
      const d=await get(base+"mass-shootings.json");
      return {items:lazy(d.items||[],0,1,r=>[r[4],r[3]].filter(Boolean).join(", "),r=>[["Date",r[2]],["Location",r[5]],["Setting",r[6]],["Killed",r[7]],["Wounded",r[8]],["Weapons",r[9]]])};
    }
    const rec={};
    if(["crime-homicide","crime-organized"].includes(k)) {
      const d=await get(base+(k==="crime-homicide"?"homicide.json":"organized-crime.json"));
      for(const [c,v] of Object.entries(d.countries||{}))rec[c]={name:v.name,value:k==="crime-homicide"?v.rate:v.criminality,facts:facts(v,["name"])};
      return {items:await choropleth("world",rec)};
    }
    if(k==="crime-firearm-deaths"||k==="crime-sex-offenders") {
      const d=await get(base+(k==="crime-firearm-deaths"?"firearm-deaths.json":"sex-offender-registry.json"));
      for(const [c,v] of Object.entries(d.states||{}))rec[c]={name:v.name,value:k==="crime-firearm-deaths"?(v.all||{}).rate:v.rate,facts:facts(v,["name"]).concat([["Year",String(d.year||"")]])};
      return {items:await choropleth("us",rec)};
    }
    const d=await get(base+"us-crime.json");
    const metrics={ "crime-us-violent":"violent_crime","crime-us-property":"property_crime","crime-us-mvt":"motor_vehicle_theft"};
    const nat=d.national||{};
    for(const [c,v] of Object.entries(d.states||{})) {
      const pop=Number(v.population)||0;
      let val=null,unit="";
      if(k==="crime-us-index") {
        const nr=((Number(nat.violent_crime)||0)+(Number(nat.property_crime)||0))/(Number(nat.population)||1);
        val=pop&&nr?(((Number(v.violent_crime)||0)+(Number(v.property_crime)||0))/pop)/nr*100:null;
        unit="Index (U.S. = 100)";
      }else{
        val=pop?(Number(v[metrics[k]])||0)/pop*100000:null;unit="Rate per 100,000";
      }
      rec[c]={name:v.name,value:val,facts:[[unit,val==null?"":String(Math.round(val*10)/10)],["Year",String(d.year||"")]].concat(facts(v,["name"]))};
    }
    return {items:await choropleth("us",rec)};
  }

  // Astronomical calculations: low-precision positions are sufficient for a world map.
  function sidereal(date) {
    const d=date.getTime()/86400000+2440587.5-2451545.0;
    return ((280.46061837+360.98564736629*d)%360+360)%360;
  }
  const wrap=lon=>((lon+540)%360)-180;
  function sun(date) {
    const d=date.getTime()/86400000+2440587.5-2451545;
    const g=(357.529+0.98560028*d)*D2R;
    const q=280.459+0.98564736*d;
    const l=(q+1.915*Math.sin(g)+0.020*Math.sin(2*g))*D2R;
    const e=(23.439-0.00000036*d)*D2R;
    const ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l))/D2R;
    const dec=Math.asin(Math.sin(e)*Math.sin(l))/D2R;
    return {lat:dec,lon:wrap(ra-sidereal(date)),ra,dec};
  }
  function moon(date) {
    const d=date.getTime()/86400000+2440587.5-2451545;
    const L=(218.316+13.176396*d)*D2R;
    const M=(134.963+13.064993*d)*D2R;
    const F=(93.272+13.229350*d)*D2R;
    const l=L+(6.289*Math.sin(M))*D2R;
    const b=5.128*Math.sin(F)*D2R;
    const e=23.439*D2R;
    const ra=Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l))/D2R;
    const dec=Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))/D2R;
    return {lat:dec,lon:wrap(ra-sidereal(date)),ra,dec};
  }
  async function sky(date) {
    date=date||new Date();
    const [stars,cons]=await Promise.all([get("/sky/stars.json"),get("/sky/constellations.json")]);
    let ae=null;
    try{await script(ASSETS + "lib/astronomy.browser.min.js");ae=root.Astronomy;}catch(e){}
    const gs=ae?ae.SiderealTime(date)*15:sidereal(date);
    const pos=(ra,dec)=>[wrap(ra-gs),dec];
    const items=[];
    const bodies=[["Sun","#ffd166"],["Moon","#e5e7eb"],["Mercury","#c4b5a5"],["Venus","#f1dfae"],["Mars","#ff7b54"],["Jupiter","#e9c99b"],["Saturn","#e6cf8a"],["Uranus","#8fe0e6"],["Neptune","#7c8cff"]];
    for(const [body,color] of bodies) {
      let p=null,extra=[];
      if(ae) {
        try {
          const eq=ae.Equator(body,date,new ae.Observer(0,0,0),true,true);
          p={lon:wrap(eq.ra*15-gs),lat:eq.dec};
          extra=[["Distance (AU)",String(Math.round(eq.dist*10000)/10000)],["Right ascension (h)",String(Math.round(eq.ra*100)/100)],["Declination",String(Math.round(eq.dec*100)/100)+"°"]];
          if(body==="Moon"){const il=ae.Illumination("Moon",date);extra.push(["Illuminated",Math.round(il.phase_fraction*100)+"%"]);}
        }catch(e){}
      }
      if(!p&&body==="Sun")p=sun(date);
      if(!p&&body==="Moon")p=moon(date);
      if(p)items.push(pt(p.lat,p.lon,body,[["Meaning","Location where this object is directly overhead"],["Time",time(date.getTime())]].concat(extra),{color,size:body==="Sun"||body==="Moon"?9:5,label:body}));
    }
    const byHip=new Map();
    const names=stars.names||{};
    for(const s of stars.stars||[]) {
      const p=pos(s[0],s[1]);byHip.set(s[4],p);
      if(s[2]<=4.5) {
        const nm=Array.isArray(names)?names[s[4]]:names[s[4]];
        items.push({lat:p[1],lon:p[0],name:typeof nm==="string"?nm:(s[2]<1.5?"Bright star":"Star"),facts:[["Magnitude",String(s[2])],["Right ascension",String(s[0])+"°"],["Declination",String(s[1])+"°"]],color:"#fff7d6",size:clamp(3.2-s[2]*.45,1,4),star:true});
      }
    }
    for(const c of cons.constellations||[]) {
      const lines=[];
      for(const seg of c[3]||[]) {
        const line=seg.map(h=>byHip.get(h)).filter(Boolean);
        if(line.length>1)lines.push(line);
      }
      if(lines.length)items.push({lat:lines[0][0][1],lon:lines[0][0][0],name:c[1],facts:[["Constellation",c[2]||c[1]]],lines,color:"#93c5fd",lineOnly:true});
    }
    return {items,note:"Positions of the Sun, Moon, planets and stars projected onto the Earth. Move the time control to see the sky change.",options:{type:"time",value:date.getTime()}};
  }

  async function satellites() {
    await script(ASSETS + "lib/satellite.min.js");
    const groups=[["stations","Space station","#ffffff"],["gps-ops","GPS","#8fe04a"],["visual","Bright satellite","#7fe0ff"],["starlink","Starlink","#c4b5fd"]];
    let data={},note="";
    try {
      const c=JSON.parse(localStorage.getItem("gsa.sats.v1")||"null");
      if(c&&c.groups&&Date.now()-Number(c.at)<4*3600000)data=c.groups;
    }catch(e){}
    if(!Object.keys(data).length) {
      const res=await Promise.allSettled(groups.map(([g])=>get("https://celestrak.org/NORAD/elements/gp.php?GROUP="+g+"&FORMAT=json",{fresh:true,timeout:15000})));
      res.forEach((r,i)=>{if(r.status==="fulfilled"&&Array.isArray(r.value)){let a=r.value;if(groups[i][0]==="starlink"&&a.length>400){const step=a.length/400;a=Array.from({length:400},(_,j)=>a[Math.floor(j*step)]);}data[groups[i][0]]=a;}});
    }
    if(!Object.keys(data).length) {
      const f=await fallback("sats");
      if(!f)throw new Error("Satellite orbital data unavailable");
      data=f.data;note=savedNote(f);
    }
    const sat=root.satellite,seen=new Set(),records=[];
    for(const [g,label,color] of groups)for(const o of data[g]||[]) {
      if(seen.has(o.NORAD_CAT_ID))continue;seen.add(o.NORAD_CAT_ID);
      try{records.push({o,label,color,rec:sat.json2satrec(o)});}catch(e){}
    }
    const compute=date=>{
      date=date||new Date();const gm=sat.gstime(date),out=[];
      for(const r of records) {
        try {
          const pv=sat.propagate(r.rec,date);
          if(!pv||!pv.position)continue;
          const p=sat.eciToGeodetic(pv.position,gm);
          const it=pt(sat.degreesLat(p.latitude),sat.degreesLong(p.longitude),r.o.OBJECT_NAME,[["Group",r.label],["Catalog number",String(r.o.NORAD_CAT_ID)],["Altitude (km)",String(Math.round(p.height))],["Inclination",String(r.o.INCLINATION)+"°"]],{color:r.color,size:3.5});
          if(it)out.push(it);
        }catch(e){}
      }
      return out;
    };
    return {items:compute(),note:note||"Current positions calculated from orbital elements.",recompute:compute,refresh:15000};
  }

  async function flightPaths() {
    const b=await bytes(local("/layers-data/flight-paths/routes.bin.gz"));
    const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
    if(String.fromCharCode(b[0],b[1],b[2],b[3])!=="FPR1")throw new Error("Airline route data could not be read");
    let off=4;off+=1;off+=2;
    const na=v.getUint16(off,true);off+=2;
    const nl=v.getUint16(off,true);off+=2;
    const nr=v.getUint32(off,true);off+=4;
    const td=new TextDecoder();
    const str=n=>{const s=td.decode(b.subarray(off,off+n));off+=n;return s;};
    const airports=[];
    for(let i=0;i<na;i++) {
      const iata=str(3);let n=v.getUint16(off,true);off+=2;const name=str(n);
      n=v.getUint16(off,true);off+=2;const city=str(n);
      const cc=str(2).trim(),cont=str(2);
      const lat=v.getInt32(off,true)/1000,lon=v.getInt32(off+4,true)/1000;off+=8;
      airports.push({iata,name,city,cc,cont,lat,lon});
    }
    const airlines=[];
    for(let i=0;i<nl;i++){const n=v.getUint16(off,true);off+=2;airlines.push(str(n));}
    const palette={NA:"#4cc9f0",SA:"#5fd068",EU:"#ffd166",AF:"#ff9f43",AS:"#f472b6",OC:"#a78bfa"};
    const items=[];
    for(let r=0;r<nr;r++) {
      const ia=v.getUint16(off,true),ib=v.getUint16(off+2,true),km=v.getUint16(off+4,true),tier=v.getUint8(off+6),flags=v.getUint8(off+7),nAir=v.getUint8(off+9);
      off+=10;
      const al=[];for(let j=0;j<nAir;j++){al.push(v.getUint16(off,true));off+=2;}
      const ns=v.getUint8(off++);const lines=[];
      for(let s=0;s<ns;s++) {
        const np=v.getUint16(off,true);let lon=v.getInt32(off+2,true),lat=v.getInt32(off+6,true);off+=10;
        const line=[[lon/1000,lat/1000]];
        for(let p=1;p<np;p++) {
          let dx=v.getInt16(off,true),dy=v.getInt16(off+2,true);
          off+=4;if(dx===-32768){dx=v.getInt32(off,true);dy=v.getInt32(off+4,true);off+=8;}
          lon+=dx;lat+=dy;line.push([lon/1000,lat/1000]);
        }
        lines.push(line);
      }
      const a=airports[ia],c=airports[ib];if(!a||!c)continue;
      const line=lines[0]||[];const mid=line[Math.floor(line.length/2)]||[a.lon,a.lat];
      const it={lat:mid[1],lon:mid[0],lines,color:palette[a.cont]||"#e7c27a",tier,lineOnly:true};
      Object.defineProperties(it,{
        name:{get(){return (a.city||a.iata)+" → "+(c.city||c.iata);},enumerable:true},
        facts:{get(){return [["From",a.name+" ("+a.iata+")"],["To",c.name+" ("+c.iata+")"],["Distance",km.toLocaleString("en-US")+" km"],["Airlines",al.map(i=>airlines[i]).filter(Boolean).join(", ")]];},enumerable:true}
      });
      items.push(it);
    }
    return {items,note:"Scheduled nonstop airline routes. Zoom in to see more regional routes."};
  }

  function readVarint(b,state) {
    let result=0,mul=1,x;
    do{x=b[state.i++];result+=(x&127)*mul;mul*=128;}while(x&128&&state.i<b.length);
    return result;
  }
  function parseFields(b) {
    const out=[],s={i:0};
    while(s.i<b.length) {
      const key=readVarint(b,s),field=Math.floor(key/8),wire=key&7;
      if(wire===0)out.push([field,readVarint(b,s)]);
      else if(wire===2){const n=readVarint(b,s);out.push([field,b.subarray(s.i,s.i+n)]);s.i+=n;}
      else if(wire===5){out.push([field,new DataView(b.buffer,b.byteOffset+s.i,4).getFloat32(0,true)]);s.i+=4;}
      else if(wire===1){out.push([field,new DataView(b.buffer,b.byteOffset+s.i,8).getFloat64(0,true)]);s.i+=8;}
      else break;
    }
    return out;
  }
  function decodeShips(b,t) {
    const out=[],td=new TextDecoder(),zz=n=>n%2?-(n+1)/2:n/2;
    const unpack=v=>{if(typeof v==="number")return [v];const s={i:0},a=[];while(s.i<v.length)a.push(readVarint(v,s));return a;};
    for(const [f,val] of parseFields(b)) {
      if(f!==3)continue;
      let name="",extent=4096;const keys=[],values=[],features=[];
      for(const [k,v] of parseFields(val)) {
        if(k===1)name=td.decode(v);
        else if(k===2)features.push(v);
        else if(k===3)keys.push(td.decode(v));
        else if(k===4){const p=parseFields(v)[0];values.push(p?(p[0]===1?td.decode(p[1]):p[0]===6?zz(p[1]):p[1]):null);}
        else if(k===5)extent=v;
      }
      if(name!=="vessels")continue;
      for(const raw of features) {
        let tags=[],geom=[];
        for(const [k,v] of parseFields(raw)){if(k===2)tags=unpack(v);else if(k===4)geom=unpack(v);}
        const p={};for(let i=0;i+1<tags.length;i+=2)p[keys[tags[i]]]=values[tags[i+1]];
        if(p.kind&&p.kind!=="vessel")continue;
        if(geom.length<3)continue;
        const x=zz(geom[1]),y=zz(geom[2]),n=2**t.z;
        const lon=(t.x+x/extent)/n*360-180;
        const lat=Math.atan(Math.sinh(Math.PI*(1-2*(t.y+y/extent)/n)))/D2R;
        const it=pt(lat,lon,p.name||p.mmsi||"Vessel",[["MMSI",plain(p.mmsi)],["Speed (knots)",plain(p.sog)],["Course",plain(p.cog??p.heading)]].filter(x=>x[1]),{sog:Number(p.sog)||0,mmsi:p.mmsi});
        if(it)out.push(it);
      }
    }
    return out;
  }
  function mercTiles(view,z,limit) {
    const n=2**z,b=view.bounds;
    const tx=lon=>Math.floor((lon+180)/360*n);
    const ty=lat=>{const l=clamp(lat,-85.05,85.05)*D2R;return clamp(Math.floor((1-Math.asinh(Math.tan(l)))/Math.PI/2*n),0,n-1);};
    const cx=tx(view.lon),cy=ty(view.lat);
    let x0=tx(b.w),x1=tx(b.e),y0=ty(b.n),y1=ty(b.s);
    const out=[],seen=new Set();
    if((x1-x0+1)*(y1-y0+1)>limit*8) {
      const rad=Math.ceil(Math.sqrt(limit)/2);
      x0=cx-rad;x1=cx+rad;y0=Math.max(0,cy-rad);y1=Math.min(n-1,cy+rad);
    }
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++) {
      const xx=((x%n)+n)%n,k=xx+"/"+y;
      if(!seen.has(k)){seen.add(k);out.push({z,x:xx,y,d:Math.abs(x-cx)+Math.abs(y-cy)});}
    }
    return out.sort((a,b)=>a.d-b.d).slice(0,limit);
  }
  async function ships(view) {
    const z=clamp(Math.floor(view.zoom),2,6);
    const tiles=mercTiles(view,z,16);
    const res=await Promise.allSettled(tiles.map(async t=>decodeShips(await bytes("https://ais.openwaters.io/v1/vessels/tiles/"+t.z+"/"+t.x+"/"+t.y,12000),t)));
    let items=[],seen=new Set();
    for(const r of res)if(r.status==="fulfilled")for(const p of r.value){const k=p.mmsi||p.lat+","+p.lon;if(!seen.has(k)){seen.add(k);items.push(p);}}
    let note="Live vessel positions in the current map area.";
    if(!items.length) {
      const f=await feed("/api/feeds",null,d=>(d.ships||{}).points||[]);
      items=cleanList(f.arr.map(o=>{const p=objPoint(o);if(p)p.sog=Number(o.sog)||0;return p;}));
      note="Live vessel tiles are unavailable. Showing the last saved vessel positions.";
    }
    return {items,note,viewDependent:true,refresh:60000,options:{type:"ships"}};
  }

  const STREET={camera:["Surveillance camera","#ff5fa2"],pole:["Utility pole","#c8a26a"],light:["Streetlight","#ffd166"],hydrant:["Fire hydrant","#ff4d4d"],signal:["Traffic light","#5be37d"],rail:["Rail crossing sign","#ffffff"],sign:["Traffic sign","#4da3ff"]};
  async function street(L,view) {
    const cfg={
      "mly-street-cameras":[["objects"],["camera"]],
      "mly-traffic-signals":[["objects","signs"],["signal","rail"]],
      "mly-traffic-signs":[["signs"],["sign"]],
      "mly-street-infrastructure":[["objects"],["pole","light","hydrant"]]
    }[L.id];
    let points=[],note="";
    if(view.zoom>=13) {
      const tiles=mercTiles(view,14,9),jobs=[];
      for(const t of tiles)for(const s of cfg[0])jobs.push(get("/api/street/tile/"+s+"/14/"+t.x+"/"+t.y,{timeout:12000}).then(d=>d&&d.ok?d.points||[]:[]).catch(()=>[]));
      for(const a of await Promise.all(jobs))points.push(...a);
      note="Street objects in the current map area.";
    }
    let filtered=points.filter(p=>cfg[1].includes(p[2]));
    if(!filtered.length) {
      const f=await fallback("street");
      if(f){
        let saved=[];for(const s of cfg[0])saved.push(...(f.data[s]||[]));
        saved=saved.filter(p=>cfg[1].includes(p[2]));
        if(view.zoom>=13){
          const b=view.bounds;
          saved=saved.filter(p=>p[1]>=b.s&&p[1]<=b.n&&((b.e-b.w>=360)||(p[0]>=b.w&&p[0]<=b.e)||(p[0]+360>=b.w&&p[0]+360<=b.e)||(p[0]-360>=b.w&&p[0]-360<=b.e)));
        }
        filtered=saved;
        note=saved.length?"Showing saved street objects. Live street data is unavailable for this area.":"No street objects were returned for this area. Move the map or try another location.";
      }
    }
    const seen=new Set();
    const items=cleanList(filtered.map(p=>{
      const k=p[0]+","+p[1]+","+p[2];if(seen.has(k))return null;seen.add(k);
      const t=STREET[p[2]]||["Street object",L.color];
      const sign=p[2]==="sign"||p[2]==="rail"?plain(String(p[3]||"").replace(/--/g,": ").replace(/-/g," ")):"";
      return pt(p[1],p[0],sign||t[0],[["Type",t[0]]],{color:t[1]});
    }));
    return {items,note:note||"No street objects were returned for this area. Move the map or try another location.",viewDependent:true};
  }

  async function cameras(L) {
    const files={canada511:"/geo/cams/canada-511-index.json",europelists:"/geo/cams/europe-lists-index.json",asiapaclists:"/geo/cams/asia-pac-lists-index.json",statedot:"/geo/cams/index.json"};
    if(files[L.id]) {
      const m=await get(files[L.id]);
      const [parts,pics]=await Promise.all([Promise.all((m.files||[]).map(f=>get(f))),m.img?get(m.img).catch(()=>({})):{}]);
      const items=[];
      for(const p of parts) {
        const fields=p.fields||[];
        for(const row of p.cams||[]) {
          const rec={};fields.forEach((k,i)=>rec[k]=row[i]);
          const pic=(pics.img||{})[rec.id];
          const it=pt(rec.lat,rec.lon,rec.name,facts(rec,["id","name","lat","lon","owner","list"]),{camera:{id:rec.id,img:pic&&pic[0]||"",vid:"",key:L.id}});
          if(it)items.push(it);
        }
      }
      return {items,note:"Select a camera to view its latest picture."};
    }
    const f=await feed("/api/live-cams/"+L.id,"cam-"+L.id,d=>d.cams||[],{emptyFallback:true});
    const sources=f.d.sources||[];
    const items=cleanList(f.arr.map(c=>{
      const src=sources[c[8]]||{};
      let img=c[5]||"";
      if(img&&src.img!=="direct"&&src.key&&!f.saved)img="/api/live-cams/img?s="+encodeURIComponent(src.key)+"&id="+encodeURIComponent(c[0]);
      return pt(c[3],c[4],c[1],[["Location",plain(c[2])],["Details",plain(c[7])]].filter(x=>x[1]),{camera:{id:c[0],img,original:c[5]||"",vid:c[6]||"",key:L.id}});
    }));
    return {items,note:f.note||"Select a camera to watch its live video or latest picture."};
  }

  async function airportWeather(view) {
    const b=view.bounds;
    const lat=clamp(view.lat,-80,80),lon=wrap(view.lon);
    const hs=Math.min(8,Math.max(1,(b.n-b.s)/2)),hw=Math.min(12,Math.max(1,(b.e-b.w)/2));
    const q=new URLSearchParams({s:clamp(lat-hs,-90,90).toFixed(3),w:clamp(lon-hw,-180,180).toFixed(3),n:clamp(lat+hs,-90,90).toFixed(3),e:clamp(lon+hw,-180,180).toFixed(3)});
    let d=null;
    try{d=await get("/api/airport-weather?"+q,{fresh:true,timeout:6000});}catch(e){}
    if(d&&d.ok!==false&&Array.isArray(d.stations)&&d.stations.length)return {items:cleanList(d.stations.map(s=>objPoint(s,s.id))),note:"Current airport observations and forecasts for the map area.",viewDependent:true,refresh:300000};
    try {
      const a=await get("https://aviationweather.gov/api/data/metar?format=json&bbox="+[q.get("s"),q.get("w"),q.get("n"),q.get("e")].join(","),{fresh:true,timeout:6000});
      if(Array.isArray(a))return {items:cleanList(a.map(s=>objPoint(Object.assign({},s,{name:s.name||s.icaoId})))),note:"Current airport observations for the map area.",viewDependent:true,refresh:300000};
    }catch(e){}
    if(view.zoom<4){
      try{
        const a=await get("https://aviationweather.gov/api/data/metar?format=json&bbox=25,-125,49,-67",{fresh:true,timeout:12000});
        if(Array.isArray(a)&&a.length)return {items:cleanList(a.map(s=>objPoint(Object.assign({},s,{name:s.name||s.icaoId})))),note:"Current airport observations across the United States. Zoom in to see observations for another area.",viewDependent:true,refresh:300000};
      }catch(e){}
    }
    const f=await fallback("airportwx");
    if(f)return {items:cleanList((f.data.stations||[]).map(s=>objPoint(s,s.id))),note:savedNote(f),viewDependent:true};
    return {items:[],note:"Airport weather is unavailable for this area right now.",viewDependent:true};
  }

  // ---- Adapters for layers specific to Global Status ----
  const CELL_TYPE=["Tower","Lattice tower","Monopole","Guyed tower","Pole","Utility pole or tower","Mast","Tower on a building","Mast on a building","Pole on a building","Tree-style tower","Two towers","Cell site","Water tank","Building","Antenna on a building","Silo","Other structure"];
  function cellRows(d) {
    return lazy(d.rows||[],0,1,r=>at(d.owners,r[4])||String(at(d.carriers,r[7])||"").split(" (")[0]||"Cell tower",r=>[["Structure",CELL_TYPE[r[2]]||""],["Height (m)",r[3]||""],["Carriers",at(d.carriers,r[7])],["Place",at(d.places,r[6])],["Registration",r[5]||""]]);
  }
  const BASE_TYPE={B:"Military base",K:"Barracks",A:"Military airfield",N:"Naval base"};
  const keepFacts=a=>a.map(x=>[x[0],plain(x[1])]).filter(x=>x[1]);
  async function extraLoad(L,k) {
    if(L.attr==="data-cf-toggle") {
      const key=k.slice(3);
      const f=await feed("/api/community/feed?k="+encodeURIComponent(key),null,d=>(d.points||[]).filter(p=>p&&p.source==="contributor"&&p.k===key),{allowEmpty:true});
      const items=cleanList(f.arr.map(p=>pt(p.lat,p.lon,p.name||p.id||L.name,facts(p,["name","lat","lon","k","rx","kind","layer","community","communityView"]),["adsb","uat","acars"].includes(key)?{track:Number(p.track)||0,aircraft:true}:{})));
      return {items,note:items.length?(f.note||"Positions shared by other users."):"No shared positions are being reported right now.",refresh:30000,empty:true};
    }
    if(k.startsWith("militia")) {
      const d=await get("/api/militias");
      const g=(d.layers||{})[k]||{};
      return {items:cleanList((g.points||[]).map(p=>pt(p.lat,p.lon,p.name,keepFacts([["Group type",g.title?label(String(g.title).toLowerCase()):""],["Location",p.locationText],["State",p.state],["Placement",p.placementNote]]),p.color?{color:p.color}:{}))),note:"Saved reference list. Pins without a listed city or county are placed approximately."};
    }
    if(k==="conflicts") {
      const f=await feed("/api/conflicts",null,d=>d.conflicts||[]);
      return {items:cleanList(f.arr.map(c=>pt(c.lat,c.lon,c.name,keepFacts([["Region",c.region],["Countries",c.countries],["Trend",c.status],["Impact",c.impact],["Type",c.types],["Summary",c.description]]),{size:c.impact==="High"?9:c.impact==="Medium"?7:5,color:c.status==="Worsening"?"#ef4444":c.status==="Improving"?"#22c55e":"#f97316"}))),note:f.d.fetchedAt?"Updated "+time(f.d.fetchedAt)+".":"",refresh:3600000};
    }
    if(k==="jamming") {
      // Respect the CMS access check on this layer's gated path before reading the shared feed.
      await get("/api/jamming",{fresh:true,timeout:10000}).catch(e=>{if(e&&e.gated)throw e;});
      const f=await feed("/api/feeds",null,d=>(d.jamming||{}).points||[],{allowEmpty:true});
      return {items:cleanList(f.arr.map(z=>pt(z.lat,z.lon,z.name||"GPS interference",keepFacts([["Aircraft affected",z.pct!=null?z.pct+"%":""],["Low accuracy reports",z.bad!=null?String(z.bad):""],["Normal reports",z.good!=null?String(z.good):""]]),{color:z.pct>=50?"#ef4444":"#ff9a3a",size:6}))),note:f.note,refresh:600000};
    }
    if(k==="bases") {
      const d=await get("/infra/military-bases.json");
      return {items:lazy(d.rows||[],1,2,r=>r[4]||r[3]||BASE_TYPE[r[0]]||"Military site",r=>[["Type",BASE_TYPE[r[0]]||""],["Country",(d.countries||{})[r[7]]||r[7]]]),note:"Saved reference data."};
    }
    if(k==="celltowers") {
      const d=await get("/infra/cell-towers/overview.json");
      return {items:cellRows(d),note:"Zoom in to load more detailed locations.",detail:async view=>{
        if(view.zoom<7)return null;
        const index=await get("/infra/cell-towers/index.json");
        const keys=viewTiles(index,Number(index.tile_deg)||2,view).slice(0,12);
        const out=[];
        for(const p of await Promise.all(keys.map(t=>get("/infra/cell-towers/"+t+".json").catch(()=>null))))if(p)for(const x of cellRows(p))out.push(x);
        return out.length?out:null;
      }};
    }
    return null;
  }

  async function load(L,view,state) {
    state=state||{};
    view=view||{lat:22,lon:0,zoom:2,bounds:{n:70,s:-60,w:-180,e:180}};
    const r=L.reg,k=L.id;
    if(r&&["wmts","wms","arcgis","arcgis-image","goes-loop"].includes(r.kind))return raster(L);
    if(L.attr==="data-lc-toggle")return cameras(L);
    if(L.attr==="data-gn-toggle") {
      const f=await feed("/api/gdelt-news","news",d=>d.items||[]);
      return {items:cleanList(f.arr.map(o=>pt(o.lat,o.lon,o.h,[["Place",plain(o.p)],["Event",plain(o.e)],["Time",time(o.t)],["Severity",({1:"Lower",2:"Medium",3:"High"})[o.s]||""]].filter(x=>x[1]),{color:({1:"#fbbf24",2:"#f97316",3:"#ef4444"})[o.s]||"#f97316"}))),note:f.note,refresh:900000};
    }
    if(k.startsWith("crime-"))return crime(L,state.city);
    if(k.startsWith("mly-"))return street(L,view);
    if(k==="flight-paths")return flightPaths();
    if(r) {
      if(r.kind==="pack") {
        const d=await get("/layers-data/"+r.pack);
        return {items:packRows((d.layers||{})[k])};
      }
      if(["points","lines","shapes"].includes(r.kind)) {
        if(r.fmt==="snap")return {items:packRows(await get(r.url)),note:"Saved reference data."};
        try {
          let fs=[];
          if(r.fmt==="arcgis") {
            const LL=r.kind==="lines"?Object.assign({},r,{outFields:(r.lineFields||["IDENT","TYPE_CODE"]).join(",")}):r;
            for(const src of r.sources||[r.url])fs.push(...await arcAll(src,LL,r.kind==="points"?"":"&maxAllowableOffset=0.02&geometryPrecision=3",r.kind==="lines"?12:r.kind==="shapes"?5:15));
          }else fs=(await get(r.url,{fresh:true})).features||[];
          return {items:geoItems(fs,r),refresh:r.refresh?r.refresh*1000:0};
        }catch(e) {
          const f=await fallback(k);
          if(f)return {items:geoItems(f.data.features,r),note:savedNote(f)};
          throw e;
        }
      }
      if(r.kind==="spc-storms") {
        const d=await get(r.url);
        return {items:lazy(d.r||[],0,1,x=>(at(d.types,x[2])||"Storm report")+" · "+(at(d.places,x[5])||""),x=>[["Type",at(d.types,x[2])],["Date",at(d.dates,x[3])],["Time (UTC)",at(d.times,x[4])],["Place",at(d.places,x[5])],["County",at(d.counties,x[6])],["State",at(d.states,x[7])],["Detail",at(d.details,x[8])],["Comment",at(d.comments,x[9])]],x=>({color:["#ef4444","#38bdf8","#facc15"][x[2]]||"#facc15"})),note:"Saved storm reports from 1 to 8 December 2026."};
      }
      if(r.url&&r.url.startsWith("/layers-data/")) {
        const d=await get(r.url);
        return {items:coded(d,L),note:"Saved reference data."};
      }
    }

    const more=await extraLoad(L,k);
    if(more)return more;
    const simple={
      outages:["/api/outages",null],ukout:["/api/outages-uk",null],caout:["/api/outages-ca",null],auout:["/api/outages-au","auout"],
      hunger:["/api/hunger",null],disease:["/api/disease","disease"],animal:["/api/animal","animal"],
      gunsusa:["/api/guns-usa",null],gunsworld:["/api/guns-world",null],
      rivers:["/api/space/rivers","rivers"],coastal:["/api/space/coastal","coastal"],
      launches:["/api/launches","launches",d=>d.launches||[]],
      delays:["/api/flight-delays","delays",d=>d.airports||[]],
      inetusa:["/api/internet-outages","internet",d=>d.us||[]],inetglobal:["/api/internet-outages","internet",d=>d.global||[]]
    };
    if(simple[k]) {
      const [u,fb,pick]=simple[k];
      const f=await feed(u,fb,pick,{allowEmpty:true});
      return {items:cleanList(f.arr.map(o=>objPoint(o,L.name))),note:f.note,refresh:300000};
    }
    switch(k) {
      case "quakes": {
        const d=await get("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson",{fresh:true}).catch(async e=>{const f=await fallback("usgs-2-5-week");if(f)return f.data;throw e;});
        return {items:geoItems(d.features,{key:"quakes",title:"title",fields:[["mag","Magnitude"],["place","Place"],["time","Time","ms"],["depth","Depth (km)"]]}),refresh:60000};
      }
      case "volcanoes": {
        const d=await get("https://volcanoes.usgs.gov/vsc/api/volcanoApi/elevated",{fresh:true});
        return {items:cleanList((d||[]).map(o=>pt(o.lat,o.long,o.vName,[["Alert level",plain(o.alertLevel)],["Aviation color",plain(o.colorCode)],["Summary",plain(o.noticeSynopsis)],["Sent",time(o.sentUtc&&o.sentUtc.replace(" ","T")+"Z")]].filter(x=>x[1]),{color:({RED:"#ef4444",ORANGE:"#f97316",YELLOW:"#facc15",GREEN:"#22c55e"})[o.colorCode]||"#f97316",size:7}))),refresh:600000};
      }
      case "disasters": {
        const [a,b]=await Promise.allSettled([get("https://www.gdacs.org/gdacsapi/api/events/geteventlist/EVENTS4APP",{fresh:true}),get("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30",{fresh:true})]);
        const items=[];
        if(a.status==="fulfilled")for(const f of a.value.features||[]) {
          const p=f.properties||{};
          const it=geometryItem(f.geometry,p.name||p.description||"Disaster",[["Type",plain(p.eventtype)],["Country",plain(p.country)],["Alert",plain(p.alertlevel)],["From",time(p.fromdate)],["Description",plain(p.description)]].filter(x=>x[1]),{color:({Red:"#ef4444",Orange:"#f97316",Green:"#22c55e"})[p.alertlevel]||"#f97316"});
          if(it)items.push(it);
        }
        if(b.status==="fulfilled")for(const e of b.value.events||[]) {
          const g=(e.geometry||[])[ (e.geometry||[]).length-1 ];
          const it=geometryItem(g,e.title,[["Category",plain((e.categories||[]).map(c=>c.title))],["Observed",time(g&&g.date)],["Description",plain(e.description)]].filter(x=>x[1]));
          if(it)items.push(it);
        }
        if(a.status==="rejected"&&b.status==="rejected")throw new Error("Disaster feeds unavailable");
        return {items,note:a.status==="rejected"||b.status==="rejected"?"One of the two disaster feeds is unavailable; showing the available reports.":"",refresh:3600000};
      }
      case "nwsalerts": {
        let f;
        try {
          f=await feed("/api/space/nws",null,d=>d.points||[]);
          if(!f.arr.length&&f.d.error)throw new Error(f.d.error);
        }catch(e) {
          try {
            const d=await get("https://api.weather.gov/alerts/active?status=actual&message_type=alert",{fresh:true,timeout:15000});
            const items=[];
            const sev={Extreme:"#d946ef",Severe:"#ef4444",Moderate:"#f97316",Minor:"#facc15"};
            for(const a of d.features||[]) {
              const p=a.properties||{};
              const fs=[["Severity",plain(p.severity)],["Area",plain(p.areaDesc)],["Headline",plain(p.headline)],["Expires",time(p.expires)],["Instructions",plain(p.instruction)]].filter(x=>x[1]);
              if(a.geometry){const it=geometryItem(a.geometry,p.event,fs,{color:sev[p.severity]||"#facc15"});if(it)items.push(it);}
              else items.push({name:plain(p.event),facts:fs,unmapped:true});
            }
            // Add saved mapped locations only when the direct feed has no geometry for most alerts.
            if(items.filter(x=>!x.unmapped).length<10) {
              const sf=await fallback("nwsalerts");
              if(sf)f={d:sf.data,arr:sf.data.points||[],note:savedNote(sf)};
              else return {items,note:"Active weather alerts."};
            }else return {items,note:"Active weather alerts.",refresh:120000};
          }catch(e2) {
            const sf=await fallback("nwsalerts");
            if(!sf)throw e2;
            f={d:sf.data,arr:sf.data.points||[],note:savedNote(sf)};
          }
        }
        const alerts=f.d.alerts||[],sev={Extreme:"#d946ef",Severe:"#ef4444",Moderate:"#f97316",Minor:"#facc15"};
        const items=cleanList((f.d.points||[]).map(p=>{
          const list=(p.a||[]).map(i=>alerts[i]).filter(Boolean),top=list[0]||{};
          return pt(p.lat,p.lon,(top.e||"Alert")+" · "+(p.n||""),[["Area",plain(p.n)],["Severity",plain(top.s)],["Alerts",plain(list.map(a=>a.e))],["Headline",plain(top.h)],["Expires",time(top.x)]].filter(x=>x[1]),{color:sev[top.s]||"#facc15"});
        }));
        for(const p of f.d.polygons||[]) {
          const a=alerts[p.i];if(!a||!p.r||!p.r.length)continue;
          const ring=p.r.map(x=>[x[1],x[0]]);
          const it=geometryItem({type:"Polygon",coordinates:[ring]},a.e,[["Severity",plain(a.s)],["Headline",plain(a.h)],["Expires",time(a.x)]],{color:sev[a.s]||"#facc15"});
          if(it)items.push(it);
        }
        return {items,note:f.note,refresh:120000};
      }
      case "hurricanes":
      case "tsunami": {
        const u=k==="hurricanes"?"/api/space/hurricanes":"/api/space/tsunami";
        const f=await feed(u,null,d=>d.points||[],{allowEmpty:true});
        let items=cleanList(f.arr.map(o=>objPoint(o,L.name))),note=f.note;
        if(!items.length&&(f.d.error||!f.d.updated)) {
          if(k==="hurricanes") {
            try {
              const d=await get("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&category=severeStorms&days=30",{fresh:true});
              items=cleanList((d.events||[]).map(e=>{
                const gs=e.geometry||[],g=gs[gs.length-1];
                const track=gs.filter(x=>x.type==="Point").map(x=>x.coordinates.slice(0,2));
                const it=geometryItem(g,e.title,[["Observed",time(g&&g.date)],["Wind speed",g&&g.magnitudeValue!=null?g.magnitudeValue+" "+(g.magnitudeUnit||""):""]].filter(x=>x[1]),{size:8});
                if(it&&track.length>1)it.lines=[track];
                return it;
              }));
              note=items.length?"Showing currently reported tropical storms and severe storms worldwide.":"No active tropical storms are currently reported.";
            }catch(e){}
          }else {
            try {
              const d=await get("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson",{fresh:true});
              const fs=(d.features||[]).filter(x=>x.properties&&Number(x.properties.tsunami)===1);
              items=geoItems(fs,{key:"tsunami",title:"title",fields:[["mag","Magnitude"],["place","Place"],["time","Time","ms"]]});
              note=items.length?"The tsunami bulletin feed is unavailable. Showing earthquakes from the past week flagged for tsunami evaluation; these are not necessarily active warnings.":"The tsunami bulletin feed is unavailable. No earthquakes from the past week are flagged for tsunami evaluation.";
            }catch(e){}
          }
        }
        return {items,note,refresh:300000};
      }
      case "wildfires": {
        const f=await feed("/api/space/wildfires","wildfires",d=>d.points||[],{allowEmpty:true});
        return {items:cleanList(f.arr.map(o=>pt(o.lat,o.lon,"Active fire area",[["Detections",value("n",o.n)],["Fire radiative power (MW)",value("frp",o.frp)],["Maximum",value("max",o.max)],["Observed",plain(o.t)]].filter(x=>x[1]),{color:Number(o.frp)>1000?"#ef4444":"#fb923c",size:3.5}))),note:f.note,refresh:900000};
      }
      case "radar": {
        const d=await get("https://api.rainviewer.com/public/weather-maps.json",{fresh:true});
        const all=[...((d.radar||{}).past||[]),...((d.radar||{}).nowcast||[])];
        const frames=all.map(f=>({label:time(f.time*1000),tiles:[{url:(z,x,y)=>d.host+f.path+"/256/"+z+"/"+x+"/"+y+"/2/1_1.png",max:7}]}));
        return {items:[],frames,tiles:frames.length?frames[frames.length-1].tiles:[],note:frames.length?"Precipitation radar. Play the recent frames to animate rainfall.":"No radar frames are available right now.",refresh:600000};
      }
      case "aurora": {
        const [a,b]=await Promise.allSettled([get("https://services.swpc.noaa.gov/json/ovation_aurora_latest.json",{fresh:true}),get("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json",{fresh:true})]);
        if(a.status!=="fulfilled")throw new Error("Aurora forecast unavailable");
        const items=[];
        for(const c of a.value.coordinates||[]) {
          if(c[2]<4)continue;
          const v=c[2];
          items.push({lat:c[1],lon:wrap(c[0]),name:"Aurora probability "+v+"%",facts:[["Probability",v+"%"],["Forecast",time(a.value["Forecast Time"])]],color:v<20?"rgba(40,255,120,.45)":v<50?"rgba(255,230,60,.7)":"rgba(255,70,70,.9)",cell:1});
        }
        items.sort((x,y)=>parseInt(y.name.slice(19)) - parseInt(x.name.slice(19)));
        let kp="";
        if(b.status==="fulfilled"&&Array.isArray(b.value)&&b.value.length){const last=b.value[b.value.length-1];kp=" Planetary Kp: "+(Array.isArray(last)?last[1]:last.Kp)+".";}
        return {items,note:"Forecast for "+time(a.value["Forecast Time"])+"."+kp,refresh:300000};
      }
      case "iss": {
        const d=await get("https://api.wheretheiss.at/v1/satellites/25544",{fresh:true});
        const it=pt(d.latitude,d.longitude,"International Space Station",[["Altitude (km)",value("x",d.altitude)],["Velocity (km/h)",value("x",d.velocity)],["Visibility",plain(d.visibility)],["Time",time(d.timestamp)]],{size:8,label:"ISS"});
        try {
          const now=Date.now(),ts=Array.from({length:19},(_,i)=>now+(i-6)*180000);
          const p=await get("https://api.wheretheiss.at/v1/satellites/25544/positions?timestamps="+ts.join(",")+"&units=kilometers",{fresh:true,timeout:8000});
          if(Array.isArray(p))it.lines=[p.map(x=>[x.longitude,x.latitude])];
        }catch(e){}
        return {items:cleanList([it]),note:"Position updates every 10 seconds.",refresh:10000};
      }
      case "sats":return satellites();
      case "sky":return sky(state.time?new Date(state.time):new Date());
      case "daynight": {
        const date=state.time?new Date(state.time):new Date(),s=sun(date);
        return {items:[pt(s.lat,s.lon,"Sun overhead",[["Time",time(date.getTime())]],{color:"#ffd166",size:8,label:"Sun"})],night:date,note:"Shaded areas show night and twilight.",options:{type:"time",value:date.getTime()},refresh:60000};
      }
      case "dams": {
        const d=await get("/infra/dams.json");
        return {items:lazy(d.rows||[],0,1,r=>r[2],r=>[["Height (m)",r[3]],["River",r[4]]]),note:"Saved list of major dams."};
      }
      case "airports":case "powerplants":case "fire":case "hospitals":case "police":case "sheriff": {
        const dir=k==="airports"?"airports-small":k==="powerplants"?"power-plants":k;
        const d=await get(k==="airports"?"/infra/airports-major.json":"/infra/"+dir+"/overview.json");
        const base=infraRows(k,d);
        const result={items:base,note:"Zoom in to load more detailed locations.",detail:async view=>{
          if(view.zoom<(k==="powerplants"?4:5))return null;
          const index=await get("/infra/"+dir+"/index.json");
          const keys=viewTiles(index,Number(index.tile_deg)||(k==="airports"?15:k==="powerplants"?10:2),view).slice(0,16);
          const parts=await Promise.all(keys.map(t=>get("/infra/"+dir+"/"+t+".json").catch(()=>null)));
          const extra=[];parts.forEach(p=>{if(p)for(const x of infraRows(k,p,true))extra.push(x);});
          if(k==="airports")return base.concat(extra);
          return extra.length?extra:null;
        }};
        return result;
      }
      case "powerlines": {
        const d=await get("/infra/power-lines/overview.json");
        const base=powerLines(d,"overview");
        return {items:base,note:"High-voltage transmission lines. Zoom in for smaller lines.",detail:async view=>{
          if(view.zoom<6)return null;
          const index=await get("/infra/power-lines/index.json");
          const keys=viewTiles(index,Number(index.tile_deg)||5,view).slice(0,12);
          const parts=await Promise.all(keys.map(t=>get("/infra/power-lines/"+t+".json").then(p=>powerLines(p,t)).catch(()=>[])));
          return base.concat(...parts);
        }};
      }
      case "aircraft":case "airemerg": {
        let f=await feed("/api/aircraft","aircraft",d=>d.points||[],{allowEmpty:true});
        let arr=f.arr,note=f.note;
        if(!arr.length||f.saved) {
          try {
            const d=await get("https://api.adsb.lol/v2/lat/"+view.lat.toFixed(2)+"/lon/"+view.lon.toFixed(2)+"/dist/250",{fresh:true,timeout:10000});
            const ac=d.ac||d.aircraft||[];
            if(ac.length&&k==="aircraft"){arr=ac.map(a=>Object.assign({},a,{name:String(a.flight||a.r||a.hex||"Aircraft").trim(),alt:a.alt_baro}));note="Live aircraft near the center of the map.";}
          }catch(e){}
        }
        if(k==="airemerg")arr=arr.filter(a=>["7500","7600","7700"].includes(String(a.squawk)));
        return {items:cleanList(arr.map(a=>{const p=objPoint(a,a.hex||"Aircraft");if(p){p.track=Number(a.track)||0;p.aircraft=true;p.category=a.category;p.mil=!!a.mil;}return p;})),note,refresh:30000,options:k==="aircraft"?{type:"aircraft"}:null};
      }
      case "ships":return ships(view);
      case "airquality": {
        let d=null,note="";
        try{d=await get("/api/air-quality",{fresh:true,timeout:15000});}catch(e){}
        const has=x=>x&&((x.monitors&&x.monitors.length)||(x.smoke&&x.smoke.plumes&&x.smoke.plumes.length));
        if(!has(d)){
          const f=await fallback("airquality");
          if(f){d=f.data;note=savedNote(f);}
          else return {items:[],note:"Air quality readings are unavailable right now. Use Refresh to try again.",refresh:600000};
        }
        const items=[];
        const smoke={Light:"#a3a3a3",Medium:"#d08a2a",Heavy:"#8b5a2b"};
        for(const p of (d.smoke&&d.smoke.plumes)||[]){
          if(!Array.isArray(p.ring)||p.ring.length<3)continue;
          const it=pt(p.lat,p.lon,(p.density||"")+" smoke plume",[["Density",plain(p.density)],["Started",time(p.start)],["Ended",time(p.end)]].filter(x=>x[1]),{rings:[p.ring],color:smoke[p.density]||smoke.Light});
          if(it)items.push(it);
        }
        for(const m of d.monitors||[]){
          const a=m.aqi;
          let c="#8a8f9c",cat="No current reading";
          if(a!=null){
            if(a<=50){c="#00e400";cat="Good";}
            else if(a<=100){c="#ffff00";cat="Moderate";}
            else if(a<=150){c="#ff7e00";cat="Unhealthy for sensitive groups";}
            else if(a<=200){c="#ff0000";cat="Unhealthy";}
            else if(a<=300){c="#8f3f97";cat="Very unhealthy";}
            else{c="#7e0023";cat="Hazardous";}
          }
          const it=pt(m.lat,m.lon,m.name||"Air monitor",[["Air quality index",a==null?"No reading":String(a)],["Condition",cat],["Primary pollutant",plain(m.primary)],["Area",plain([m.area,m.state].filter(Boolean))],["Observed",time(m.time)]].filter(x=>x[1]),{color:c,size:a>100?6:4});
          if(it)items.push(it);
        }
        return {items,note:note||"Air quality monitor readings and wildfire smoke plumes.",refresh:600000};
      }
      case "airportwx":return airportWeather(view);
      case "tfr": {
        const f=await feed("/api/faa-tfr","tfr",d=>d.tfrs||[],{allowEmpty:true});
        const items=cleanList(f.arr.map(t=>{
          const p=pt(t.lat,t.lon,t.title||t.type,[["Restriction",plain(t.id)],["Type",plain(t.type)],["Status",plain(t.status)],["Facility",plain(t.facility)],["State",plain(t.state)],["Starts",time(t.detail&&t.detail.start)],["Ends",time(t.detail&&t.detail.end)]].filter(x=>x[1]));
          if(p)p.rings=(t.areas||[]).filter(a=>Array.isArray(a)&&a.length&&Array.isArray(a[0]));
          return p;
        }));
        for(const t of f.d.textOnly||[])items.push({name:plain(t.title||t.type||"Flight restriction"),facts:[["Restriction",plain(t.id)],["Type",plain(t.type)]],unmapped:true});
        return {items,note:f.note,refresh:300000};
      }
      case "ccw":return ccw(state.permit);
      case "worldpop": {
        const url="https://tiles.arcgis.com/tiles/nzS0F0zdNLvs7nc8/arcgis/rest/services/GPW_PopulationDensity2015_1km/MapServer";
        let max=8;
        try{const m=await get(url+"?f=json",{timeout:10000});if(m.tileInfo&&m.tileInfo.lods)max=m.tileInfo.lods.length-1;}catch(e){}
        return {items:[],tiles:[{url:(z,x,y)=>url+"/tile/"+z+"/"+y+"/"+x,max}],note:"Global population density."};
      }
      case "uspop": {
        let d;
        try {
          d=await get("https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis/rest/services/USA_States_Generalized_Boundaries/FeatureServer/0/query?where=1%3D1&outFields=STATE_NAME,STATE_ABBR,POPULATION,POP_SQMI&f=geojson",{fresh:true});
          const rec={};
          for(const f of d.features||[]){const p=f.properties||{};rec[p.STATE_ABBR]={name:p.STATE_NAME,value:p.POP_SQMI,facts:[["Population",value("x",p.POPULATION)],["People per square mile",value("x",p.POP_SQMI)]]};}
          return {items:await choropleth("us",rec),note:"Population and density by U.S. state."};
        }catch(e) {
          const c=await get("/layers-data/crime/us-crime.json"),rec={};
          for(const [k2,v] of Object.entries(c.states||{}))rec[k2]={name:v.name,value:v.population,facts:[["Population",value("x",v.population)],["Year",String(c.year||"")]]};
          return {items:await choropleth("us",rec),note:"Live population map unavailable. Showing saved state population figures."};
        }
      }
    }
    throw new Error("No 2D data adapter for "+L.name);
  }
  root.GSData={assets:ASSETS,version:V,load,get,plain,facts,time,label,sun,moon,gibs,pt,script,fallback,ccw,clamp,wrap,centre};
})(window);
