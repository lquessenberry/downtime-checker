/* Build-time extraction of the existing Bible data for globalbiblehistory only. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(process.argv[2])+path.sep;
const html=fs.readFileSync(root+'index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
function stub(){
 const f=function(){return p};
 const p=new Proxy(f,{
 get(t,k){
  if(k===Symbol.toPrimitive)return ()=>'';
  if(k===Symbol.iterator)return function*(){};
  if(k==='then')return undefined;
  if(k==='length')return 0;
  if(k in t)return t[k];
  return p;
 },
 set(t,k,v){t[k]=v;return true},
 apply(){return p},
 construct(){return p}
 });
 return p;
}
const ctx={console:{log(){},warn(){},error(){}},URL,URLSearchParams,TextEncoder,TextDecoder,Intl};
ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;
ctx.document={readyState:'loading',addEventListener(){},removeEventListener(){},getElementById(){return null},querySelector(){return null},querySelectorAll(){return []},createElement(){return stub()},documentElement:stub(),head:stub(),body:stub(),currentScript:null};
ctx.location={search:'',hash:'',pathname:'/app/',href:'http://localhost/app/',origin:'http://localhost'};
ctx.navigator={userAgent:'',language:'en'};
ctx.localStorage={getItem(){return null},setItem(){},removeItem(){}};
ctx.sessionStorage=ctx.localStorage;
ctx.addEventListener=()=>{};ctx.removeEventListener=()=>{};
ctx.setTimeout=()=>0;ctx.clearTimeout=()=>{};ctx.setInterval=()=>0;ctx.clearInterval=()=>{};
ctx.requestAnimationFrame=()=>0;
ctx.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});
ctx.fetch=()=>new Promise(()=>{});
ctx.MutationObserver=class{observe(){}disconnect(){}};
ctx.__readerPrivate={};
vm.createContext(ctx);

const privateVars={
 'bible-tools':['ELEV_ANCHORS','ELEV_PRESETS','JESUS_GENEALOGY','GAL_CATS'],
 'bible-release3':['UNITS','HEBREW_MONTHS','FEASTS','BOOK_ALIASES'],
 'bible-eras':['SCENE_PICS'],
 'bible-fall-jerusalem':['FJ_HISTORICAL_VISUALS','SKY_IMAGES'],
 'bible-pictures':['AUTO_PANELS']
};
for(const s of scripts){
 if(!/^\/(extra-layers-registry|biblical-footsteps|bible-|church-ages|rev12-birth-sky)/.test(s))continue;
 let code=fs.readFileSync(root+s.slice(1),'utf8');
 const name=s.slice(1,-3);
 if(privateVars[name]){
   const end=code.lastIndexOf('})(');
   if(end<0)throw new Error('Cannot expose reader data from '+s);
   const vars=privateVars[name].map(v=>JSON.stringify(v)+':(typeof '+v+'!=="undefined"?'+v+':null)').join(',');
   code=code.slice(0,end)+'\nwindow.__readerPrivate['+JSON.stringify(name)+']={'+vars+'};\n'+code.slice(end);
 }
 vm.runInContext(code,ctx,{filename:s,timeout:5000});
}

const outRoot=path.join(root,'bible-reader');
fs.mkdirSync(path.join(outRoot,'data'),{recursive:true});
function clean(v,depth=0,seen=new WeakSet()){
 if(v===null||v===undefined)return v;
 if(typeof v==='function'||typeof v==='symbol')return undefined;
 if(typeof v!=='object')return v;
 if(seen.has(v)||depth>15)return undefined;
 seen.add(v);
 let o;
 if(Array.isArray(v))o=v.map(x=>{const y=clean(x,depth+1,seen);return y===undefined?null:y;});
 else{
   o={};
   for(const k of Object.keys(v)){
     try{const y=clean(v[k],depth+1,seen);if(y!==undefined)o[k]=y;}catch(e){}
   }
 }
 seen.delete(v);return o;
}
const modules={};
const layers={};
const rows=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).globalbiblehistory;
const wanted=new Map();
for(const r of rows){
 const m=/(?:^|\s)data-xl-toggle=([^\s]+)/.exec(r.attrs||'');
 if(!m)throw new Error('Layer without id: '+JSON.stringify(r));
 if(!wanted.has(m[1]))wanted.set(m[1],r);
}
for(const k of Object.keys(ctx)){
 if(!/^Gsa(Bible|Biblical)/.test(k))continue;
 const v=ctx[k];
 if(!v||typeof v!=='object')continue;
 const m={};
 for(const a of Object.keys(v)){
   if(['byLayer','byId','pinById','docById','danPinById','state','byCat','dataCache','layers'].includes(a))continue;
   if(typeof v[a]!=='function')m[a]=clean(v[a]);
 }
 modules[k]=m;
}
const priv=ctx.__readerPrivate||{};
for(const [id,r] of wanted){
 const reg=ctx.GSX_REGISTRY.layers.find(l=>l.key===id)||{};
 const item={entries:[],shapes:[],routes:[]};
 layers[id]=item;
}
function set(id,data){if(layers[id])Object.assign(layers[id],data);}
for(const [k,m] of Object.entries(modules)){
 if(m.pins&&!Array.isArray(m.pins)&&typeof m.pins==='object'){
   for(const id of Object.keys(m.pins)){
     set(id,{entries:m.pins[id]||[],shapes:(m.shapes&&m.shapes[id])||[],routes:(m.routes&&m.routes[id])||[],credit:m.credit||''});
   }
 }
}
for(const l of (ctx.GsaBibleEras.allLayers||ctx.GsaBibleEras.layers)){
 set(l.key,{entries:clean(l.pins||[]),routes:(l.routes||[]).map(r=>({
   name:r.name,color:r.color,
   path:(r.stops||[]).map(n=>{const p=(l.pins||[]).find(p=>p.name===n);return p?[p.lat,p.lon]:null;}).filter(Boolean)
 }))});
}
const bf=ctx.GsaBiblicalFootsteps;
set('bf-jesus',{entries:bf.places.map(p=>({name:p[0],...clean(p[1]),events:clean(bf.eventsOf?bf.eventsOf(p):p[2]),dateLabel:bf.spanLabel?bf.spanLabel(bf.eventsOf(p)):''}))});
for(const l of ctx.GsaBibleTerritories.layers)set(l.key,{entries:clean(l.territories),geometry:'latlon-center-lonlat-ring'});
const fj=modules.GsaBibleFallJerusalem;
for(const id of ['fj-play-fall-jerusalem','fj-era6-fall-jerusalem','fj-prophecy-fall-jerusalem']){
 const entries=clean(fj.pins);
 for(const p of entries){
   const im=(priv['bible-fall-jerusalem']||{}).FJ_HISTORICAL_VISUALS||{};
   if(im[p.id])p.historicalVisuals=im[p.id];
 }
 set(id,{entries,routes:fj.routes,extra:{olivetRows:fj.olivetRows,sky:(priv['bible-fall-jerusalem']||{}).SKY_IMAGES||[]},credit:fj.credit});
}
const cf=modules.GsaBibleCreationFlood;
set('bcf-creation-flood',{entries:cf.pins,extra:{bridges:cf.bridges},credit:cf.credit});
set('bcf-adam-to-jesus',{entries:cf.patriarchs.map(p=>({...p,dateLabel:'AM '+p.birthAM+'–'+p.deathAM})),extra:{bridges:cf.bridges,jesusBirth:cf.jesusBirth},credit:cf.credit});
const mg=modules.GsaBibleMigrations;
const migration=[...mg.tribes,...mg.docs,...mg.danTrailPins,...mg.evidencePins,...mg.globalPins];
const migRoutes=[];
for(const t of mg.tribes)if(t.path)migRoutes.push({name:t.name,color:t.color,path:t.path});
for(const id of ['bm-tribes-heraldry','bm-era4-tribe-migrations'])set(id,{entries:migration,routes:migRoutes});
const mt=modules.GsaBibleMigrationTimeline;
for(const id of ['bt-play-tribe-migrations','bm-play-tribe-migrations'])set(id,{entries:mt.battles,routes:migRoutes});

function timeline(id,global){
 try{
   const api=ctx[global];
   if(api&&api.steps){
     const st=clean(api.steps());
     if(Array.isArray(st)&&st.length)set(id,{entries:st.map(x=>{
       if(x&&x.pin)return {...x.pin,...x,pin:undefined};
       return x;
     })});
   }
 }catch(e){console.log('timeline extraction',id,e.message);}
}
timeline('bch-play-church-history','GsaBibleChurchHistoryTimeline');
timeline('bg-play-life-of-jesus','GsaBibleGospelsTimeline');

// Attach existing scene illustrations.
const pics=ctx.BIBLE_PICTURES;
const catalog={};
for(const p of pics.getCatalog())catalog[p.file]={src:p.src,title:p.title,ref:p.ref,caption:p.caption};
const sceneKeys=pics.getSceneKeys();
const auto=pics.getAutoSelected();
const eraPics=(priv['bible-eras']||{}).SCENE_PICS||{};
function normPic(p){
 if(!p)return null;
 if(typeof p==='string')return catalog[p]||{src:p,caption:''};
 return {...p,src:p.src&&p.src.startsWith('/')?p.src:'/bible-pictures/img/'+(p.src||p.file||'')};
}
for(const [id,item] of Object.entries(layers)){
 const r=wanted.get(id);
 const prefix=id.split('-')[0];
 for(const e of item.entries||[]){
   if(!e||typeof e!=='object')continue;
   const srcLayer=e.layerKey||id;
   const keys=[];
   if(e.id!=null){
     for(const pre of new Set([prefix,srcLayer.split('-')[0],'bm']))keys.push(pre+':'+e.id);
     if(id==='bla-biblical-roots-liberty')keys.unshift('blr:'+e.id);
   }
   keys.push('era:'+srcLayer+'|'+e.name,srcLayer+'|'+e.name);
   const found=[];
   if(eraPics[srcLayer+'|'+e.name])found.push(normPic(eraPics[srcLayer+'|'+e.name]));
   for(const k of keys)for(const f of sceneKeys[k]||[])if(catalog[f])found.push(catalog[f]);
   for(const f of auto[r.name+'||'+e.name]||[])if(catalog[f])found.push(catalog[f]);
   if(found.length)e.sceneImages=[...new Map(found.map(x=>[x.src,x])).values()];
 }
}
const panelImages={};
for(const [sel,files] of (priv['bible-pictures']||{}).AUTO_PANELS||[]){
 for(const id of wanted.keys()){
   if(sel.includes(id))panelImages[id]=files.map(f=>catalog[f]).filter(Boolean);
 }
}

// Add study illustrations only to the requested globalbiblehistory categories.
const study=pics.getStudyPictures();
function studyPicture(f){return catalog[f]||null;}
const studyMap={};
for(const [k,fs] of Object.entries(study.keys))if(studyPicture(fs[0]))studyMap[k]=fs[0];
for(const [id,item] of Object.entries(layers)){
 if(!['bm-play-tribe-migrations','bt-play-tribe-migrations','bcf-adam-to-jesus','bg-play-life-of-jesus','be-tribes'].includes(id))continue;
 for(const e of item.entries||[]){
   if(e.sceneImages&&e.sceneImages.length)continue;
   const f=studyMap[id+'|'+(e.name||e.title)];
   if(f)e.sceneImages=[studyPicture(f)];
 }
 if(id==='bcf-adam-to-jesus'&&item.extra&&item.extra.jesusBirth){
   item.extra.jesusBirth={...item.extra.jesusBirth,sceneImages:[studyPicture(studyMap['bcf-adam-to-jesus|jesus-birth'])]};
 }
}

// Write per-layer files so the reader only downloads the selected study.
const write=(name,data)=>fs.writeFileSync(path.join(outRoot,'data',name),JSON.stringify(data));
for(const [id,item] of Object.entries(layers))write(id+'.json',item);

const categories=[];
for(const r of rows){
 let c=categories.find(c=>c.id===r.group);
 if(!c){
   const g=ctx.GSX_REGISTRY.newGroups.find(g=>g.id===r.group);
   c={id:r.group,label:g?g.label:r.group,layers:[]};categories.push(c);
 }
 const id=/(?:^|\s)data-xl-toggle=([^\s]+)/.exec(r.attrs)[1];
 const reg=ctx.GSX_REGISTRY.layers.find(l=>l.key===id)||{};
 c.layers.push(id);
}
const meta={};
for(const [id,r] of wanted){
 const reg=ctx.GSX_REGISTRY.layers.find(l=>l.key===id)||{};
 meta[id]={id,name:r.name,category:r.group,sub:reg.sub||'',desc:reg.desc||'',color:reg.color||'#e8c477',credit:reg.credit||'',kind:reg.kind||''};
}
write('catalog.json',{version:process.argv[4],categories,layers:meta,panelImages});
const studyFiles=new Set([...Object.values(studyMap),...study.geo.files]);
write('study-pictures.json',{
 map:studyMap,
 geo:study.geo,
 catalog:Object.fromEntries([...studyFiles].filter(f=>catalog[f]).map(f=>[f,catalog[f]]))
});
write('tools.json',{
 catalog:Object.values(catalog),
 auto,
 sceneKeys,
 tools:priv['bible-tools']||{},
 release3:priv['bible-release3']||{},
 timelines:ctx.GsaBibleTimeline.catTimelines
});
console.log('bible reader: extracted',Object.keys(layers).length,'layers');
