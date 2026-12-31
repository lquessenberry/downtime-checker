/* Global Bible History — lightweight Website View. No 3D globe code is loaded here. */
(function () {
"use strict";
const V = document.body.dataset.version;
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
const R = window.BibleReader = { V, $, $$, cache:new Map(), state:{}, mapHidden:false };
const main = () => $('#main');

function clean(v) {
 if(v == null) return '';
 let s=String(v);
 if(/<\/?[a-z][^>]*>/i.test(s)) s=s.replace(/<br\s*\/?>/gi,' ').replace(/<\/(p|div|li)>/gi,' ').replace(/<[^>]*>/g,'');
 if(/&(?:#\d+|#x[\da-f]+|[a-z]+);/i.test(s)){
   const t=document.createElement('textarea');t.innerHTML=s;s=t.value;
 }
 return s.replace(/(?:https?:\/\/|www\.)[^\s<>"')]+/gi,'').replace(/[ \t]+/g,' ').trim();
}
function esc(v){return clean(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function label(k){return String(k).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase());}
function num(v){return v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));}
function valid(lat,lon){return num(lat)&&num(lon)&&Math.abs(Number(lat))<=90&&Math.abs(Number(lon))<=180;}
function year(y){if(!num(y))return '';y=Number(y);return y<0?Math.abs(y)+' BC':'AD '+y;}
function short(v,n=190){const s=clean(v);return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s;}
function versioned(p){
 if(!p||typeof p!=='string')return '';
 if(/^(https?:)?\/\//i.test(p)||p.startsWith('data:'))return '';
 if(!p.startsWith('/'))p='/'+p;
 const base=p.split('?')[0].split('#')[0];
 return base+'?v='+encodeURIComponent(V);
}
function imagePath(p,kind){
 if(!p||typeof p!=='string')return '';
 if(p.startsWith('/'))return p;
 if(kind==='migration')return '/bible-migrations/img/'+p;
 return '/bible-pictures/img/'+p;
}
function img(p,alt='',cls=''){
 const u=versioned(imagePath(p));
 if(!u)return '';
 return '<img class="'+esc(cls)+'" src="'+esc(u)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async">';
}
function pic(p){
 if(!p)return null;
 if(typeof p==='string'){
   if(!/\.(?:jpe?g|png|webp|svg|gif)(?:\?|$)/i.test(p))return null;
   return {src:imagePath(p),caption:''};
 }
 if(typeof p!=='object')return null;
 const src=p.src||p.image||p.file;
 if(typeof src!=='string'||!src)return null;
 return {src:imagePath(src),title:p.title||'',ref:p.ref||p.verse||'',caption:p.caption||p.alt||'',credit:p.credit||''};
}
function gallery(items,cls=''){
 const seen=new Set();
 const list=(items||[]).flat().map(pic).filter(p=>{
   if(!p||seen.has(p.src)||!versioned(p.src))return false;
   seen.add(p.src);return true;
 });
 if(!list.length)return '';
 return '<div class="gallery '+cls+'">'+list.map(p=>'<figure><button type="button" class="image-button" data-enlarge aria-label="Enlarge image: '+esc(p.title||p.caption||'Bible history')+'">'+img(p.src,p.title||p.caption||'Bible history illustration')+'</button><figcaption>'+
 (p.title?'<strong>'+esc(p.title)+'</strong>':'')+(p.ref?'<span class="scripture">'+esc(p.ref)+'</span>':'')+
 (p.caption?'<span>'+esc(p.caption)+'</span>':'')+(p.credit?'<small class="credit">'+esc(p.credit)+'</small>':'')+'</figcaption></figure>').join('')+'</div>';
}
async function get(path){
 const u=versioned(path);
 if(!R.cache.has(u)){
   R.cache.set(u,fetch(u).then(r=>{if(!r.ok)throw new Error('Could not load '+path+' ('+r.status+')');return r.json();}).catch(e=>{R.cache.delete(u);throw e;}));
 }
 return R.cache.get(u);
}
function layerHash(id,cat){
 const l=R.catalog.layers[id];
 return '#layer='+encodeURIComponent(id)+(cat&&l&&cat!==l.category?'&cat='+encodeURIComponent(cat):'');
}
function globe(id,p){
 const q=new URLSearchParams();
 if(id)q.set('layer',id);
 if(p&&valid(p.lat,p.lon)){q.set('lat',String(p.lat));q.set('lon',String(p.lon));q.set('name',clean(p.title||p.name||''));}
 const s=q.toString();
 return '/app/globe/'+(s?'?'+s:'');
}
function globeButton(p,text='📍 View on 3D Globe',cls='btn small'){
 return '<a class="'+cls+'" href="'+esc(globe(R.state.id,p))+'">'+esc(text)+'</a>';
}
function titleOf(e){
 if(!e||typeof e!=='object')return '';
 for(const k of ['name','title','topic','symbol','label','tribe','en','event','day','id']){
   if(typeof e[k]==='string'&&e[k])return e[k];
 }
 return 'Study entry';
}
function dateOf(e){
 if(!e||typeof e!=='object')return '';
 for(const k of ['dateLabel','dl','dates','date','eraLabel'])if(typeof e[k]==='string'&&e[k])return e[k];
 if(num(e.yearStart))return year(e.yearStart)+(num(e.yearEnd)&&e.yearEnd!==e.yearStart?' – '+year(e.yearEnd):'');
 if(num(e.ys))return year(e.ys)+(num(e.ye)&&e.ye!==e.ys?' – '+year(e.ye):'');
 if(num(e.year))return year(e.year);
 return typeof e.era==='string'?e.era:'';
}
function coords(e){
 if(!e||typeof e!=='object')return null;
 if(valid(e.lat,e.lon))return [Number(e.lat),Number(e.lon)];
 if(valid(e.la,e.lo))return [Number(e.la),Number(e.lo)];
 if(Array.isArray(e.center)&&valid(e.center[0],e.center[1]))return e.center.slice(0,2).map(Number);
 if(e.center&&typeof e.center==='object'&&valid(e.center.lat,e.center.lon))return [Number(e.center.lat),Number(e.center.lon)];
 return null;
}
const SKIP=new Set(['id','key','name','title','lat','lon','la','lo','color','colour','alpha','tier','height','fly','flyAlt','flyHeight','flyMinRange','labelMaxDist','labelOffset','labelH','labelV','labelDx','labelDy','labelSide','farOffset','farH','farV','center','ring','rings','coords','coordinates','lines','polys','path','points','camera','layerKey','layerOrder','pinOrder','yearSort','n','index','step','short','shortName','shortLabel','mapLabel','kind','type','sceneImages','visuals','historicalVisuals','cityVisuals','scenePic','image','images','img','imgCap','tribalImg','tribalCap','tribalSub','countryImg','countryCap','countrySub','src','width','geometry','geometryType','routes','line1','line2','chartDate','shortScripture','shortHistory','cameraRange','cameraPitch','cameraHeading','signBox','skyBox','antoniaBox','originLat','originLon','yearStart','yearEnd','ys','ye','dateLabel','dl','dates','date','pid','parts','style','weight','fill','h','from','to','major','group','beLayer','xl','xlKey','layer','size','appearYear','p','level']);
const IMAGE_KEYS=['sceneImages','cityVisuals','historicalVisuals','visuals','scenePic','images','image'];
function imagesOf(e){
 if(!e||typeof e!=='object')return [];
 const out=[];
 for(const k of IMAGE_KEYS){
   const v=e[k];
   if(Array.isArray(v))out.push(...v.map(pic).filter(Boolean));
   else if(v){const p=pic(v);if(p)out.push(p);}
 }
 if(e.img)out.push({src:imagePath(e.img,'migration'),caption:e.imgCap||''});
 if(e.tribalImg)out.push({src:imagePath(e.tribalImg,'migration'),caption:[e.tribalCap,e.tribalSub].filter(Boolean).join(' — ')});
 if(e.countryImg)out.push({src:imagePath(e.countryImg,'migration'),caption:[e.countryCap,e.countrySub].filter(Boolean).join(' — ')});
 return out;
}
function valueHtml(v,depth=0){
 if(v==null||v==='')return '';
 if(typeof v!=='object')return '<span>'+esc(v)+'</span>';
 if(depth>4)return '';
 if(Array.isArray(v)){
   if(!v.length)return '';
   if(v.every(x=>x==null||typeof x!=='object'))return '<span>'+v.filter(x=>x!=null).map(esc).join(' · ')+'</span>';
   return '<ul class="detail-list">'+v.map(x=>'<li>'+valueHtml(x,depth+1)+'</li>').join('')+'</ul>';
 }
 const p=v.src?pic(v):null;
 if(p)return gallery([p]);
 return Object.entries(v).filter(([k,x])=>!SKIP.has(k)&&x!=null&&x!=='').map(([k,x])=>{
   const h=valueHtml(x,depth+1);
   return h?'<div class="nested"><b>'+esc(fieldLabel(k))+':</b> '+h+'</div>':'';
 }).join('') + ((v.name||v.title)?'<div class="nested"><b>'+esc(v.name||v.title)+'</b> '+esc(dateOf(v))+'</div>':'');
}
function fieldLabel(k){
 return ({sRef:'Scripture',sQuote:'Scripture quotation',sNote:'Scripture note',hText:'History',ref:'Scripture / reference',refs:'Scripture',ot:'Old Testament',nt:'New Testament',desc:'Description',mn:'Modern name',he:'Hebrew',num:'Number'})[k]||label(k);
}
function descriptionOf(e){
 if(!e)return '';
 for(const k of ['desc','description','summary','hText','story','text','history','context','migration','note','takeaway','outcome','reason','sNote','sQuote','fact']){
   if(typeof e[k]==='string'&&e[k])return e[k];
 }
 if(Array.isArray(e.events)&&e.events.length)return e.events.map(x=>x.event||'').join(' ');
 return '';
}
function details(e,omit=[]){
 const skip=new Set([...SKIP,...omit]);
 let h='';
 for(const [k,v] of Object.entries(e||{})){
   if(skip.has(k)||v==null||v===''||(Array.isArray(v)&&!v.length))continue;
   if(k==='events'&&Array.isArray(v)){
     const cardDate=String(dateOf(e)||'').replace(/\s+/g,' ').trim().toLowerCase();
     h+='<div class="events">'+v.map(ev=>{
       const ed=String(dateOf(ev)||'').replace(/\s+/g,' ').trim();
       const same=cardDate&&ed.toLowerCase()===cardDate;
       return '<div class="event">'+(ed&&!same?'<span class="date">'+esc(ed)+'</span>':'')+'<p>'+esc(ev.event||ev.desc||ev.text||'')+'</p>'+(ev.scripture?'<span class="scripture">'+esc(ev.scripture)+'</span>':'')+'</div>';
     }).join('')+'</div>';
     continue;
   }
   if(k==='sQuote'||k==='verseText'||k==='quote'){h+='<blockquote>'+esc(v)+'</blockquote>';continue;}
   const content=valueHtml(v);
   if(!content)continue;
   const cls=['sRef','ref','refs','scripture'].includes(k)?' scripture':'';
   h+='<div class="field'+cls+'"><b>'+esc(fieldLabel(k))+'</b><div>'+content+'</div></div>';
 }
 return h;
}
function newModel(){return {entries:[],pins:[],shapes:[],lines:[],intro:'',before:'',after:'',credit:'',custom:null};}
function addEntry(m,e,opts={}){
 if(!e||typeof e!=='object')return -1;
 const i=m.entries.length;
 const c=opts.coords||coords(e);
 const entry={raw:e,title:opts.title||titleOf(e),date:opts.date!=null?opts.date:dateOf(e),desc:opts.desc!=null?opts.desc:descriptionOf(e),images:opts.noImages?[]:(opts.images||imagesOf(e)),html:opts.html,section:opts.section||'',lat:c?c[0]:null,lon:c?c[1]:null};
 m.entries.push(entry);
 if(c&&opts.pin!==false)m.pins.push({entry:i,title:entry.title,date:entry.date,desc:entry.desc,lat:c[0],lon:c[1],image:entry.images[0]||null,color:e.color||''});
 return i;
}
function addPin(m,p,entry){
 const c=coords(p);if(!c)return;
 m.pins.push({entry,title:titleOf(p),date:dateOf(p),desc:descriptionOf(p),lat:c[0],lon:c[1],image:m.entries[entry]?.images[0]||null,color:p.color||''});
}
function points(arr,order='lonlat'){
 if(!Array.isArray(arr))return [];
 return arr.map(p=>{
   if(Array.isArray(p)&&p.length>=2)return order==='latlon'?[Number(p[0]),Number(p[1])]:[Number(p[1]),Number(p[0])];
   if(p&&typeof p==='object')return coords(p);
   return null;
 }).filter(p=>p&&valid(p[0],p[1]));
}
function line(m,arr,order='lonlat',color='',name='',entry){
 const pts=points(arr,order);
 if(pts.length>1)m.lines.push({pts,color,name,...(Number.isInteger(entry)?{entry}:{})});
 return pts;
}
function polygon(m,arr,order='lonlat',color='',entry){
 const pts=points(arr,order);
 if(pts.length>2)m.shapes.push({pts,color,...(Number.isInteger(entry)?{entry}:{})});
 return pts;
}
function midpoint(pts){return pts&&pts.length?pts[Math.floor(pts.length/2)]:null;}
function biblePresentationHtml(id,title,entry){
 const LP=window.GSLaunchPresentation;
 if(!LP||!id)return '';
 const bible={id:id};
 if(Number.isInteger(entry)){bible.index=entry;bible.title=title;}
 return LP.html({id:id,title:title||R.catalog?.layers?.[id]?.name||id,bible:bible});
}
function addBiblePresentationButtons(root){
 const LP=window.GSLaunchPresentation;
 if(!LP||!root)return;
 const st=R.state;
 if(!st||st.route!=='layer'||!st.id)return;
 const id=st.id;
 root.querySelectorAll('article[id^="entry-"], article.card, article.prophecy-card, article.mini-card, article.location-card').forEach(cardEl=>{
   if(cardEl.closest('#study-presentation')||cardEl.querySelector(':scope > [data-gs-present], :scope > * > [data-gs-present]'))return;
   if(cardEl.parentElement&&cardEl.parentElement.closest('article'))return;
   const m=/^entry-(\d+)$/.exec(cardEl.id||'');
   const pm=/^prophecy-(\d+)$/.exec(cardEl.id||'');
   const h=cardEl.querySelector('h3,h4,h2');
   const title=clean(h?h.textContent:(R.catalog.layers[id]?.name||''));
   let index;
   if(m)index=Number(m[1]);
   else if(pm){
     const all=Array.from(root.querySelectorAll('article.prophecy-card'));
     index=all.indexOf(cardEl);
   }
   const bible={id:id};
   if(index!=null){bible.index=index;bible.title=title;}
   else if(title){bible.title=title;}
   let actions=Array.from(cardEl.children).find(c=>c.classList.contains('card-actions'));
   if(!actions){
     actions=document.createElement('div');
     actions.className='card-actions gs-launch-stop';
     cardEl.appendChild(actions);
   }
   actions.insertAdjacentHTML('beforeend',LP.html({id:id,title:title,bible:bible}));
 });
}
function card(e,i){
 let images=e.images;
 if(['bm-play-tribe-migrations','bt-play-tribe-migrations'].includes(R.state.id)&&e.raw&&e.raw.id==='vouille'){
   images=[...e.images,{src:'/bible-migrations/img/tribe-reuben.png',caption:'Tribe of Reuben — Flowering mandrake on a red field'}];
 }
 const body=e.html!=null?e.html:details(e.raw)+gallery(images);
 return '<article class="card" id="entry-'+i+'" data-entry="'+i+'" tabindex="-1"><div class="card-head"><div><div class="card-meta"><span class="number">'+(i+1)+'</span>'+(e.date?'<span class="date">'+esc(e.date)+'</span>':'')+(e.section?'<span class="section-tag">'+esc(e.section)+'</span>':'')+'</div><h3>'+esc(e.title)+'</h3></div></div><div class="card-body">'+body+'</div>'+
 (valid(e.lat,e.lon)?'<div class="card-actions">'+globeButton(e)+'<button type="button" class="btn small ghost" data-show-entry="'+i+'">'+(R.state.id==='bp-daniel-70-weeks'?'✝ Show on Cross Timeline':'Show on 2D map')+'</button></div>':'')+'</article>';
}
function entriesHtml(m){
 if(!m.entries.length)return '';
 const limit=R.state.limit||60;
 let h='';
 if(m.entries.length>12)h+='<div class="list-tools"><h2>'+esc(m.listTitle||'Study entries')+' <span class="count">'+m.entries.length+'</span></h2><input type="search" id="entry-filter" placeholder="Filter these entries…" aria-label="Filter these entries" value="'+esc(R.state.filter||'')+'"></div>';
 else h+='<div class="list-tools"><h2>'+esc(m.listTitle||'Study entries')+' <span class="count">'+m.entries.length+'</span></h2></div>';
 h+='<div id="entry-list"></div>';
 R.state.limit=limit;
 return h;
}
function dedupeCardLabels(root){
 if(!root)return;
 const norm=x=>String(x||'').replace(/\s+/g,' ').trim().toLowerCase();
 for(const card of root.querySelectorAll('article.card')){
   const date=norm(card.querySelector('.card-head .date')?.textContent);
   const title=norm(card.querySelector('.card-head h3')?.textContent);
   for(const el of [...card.querySelectorAll('.card-body > p.scripture, .card-body > p.date, .card-body h3')]){
     if(el.closest('figcaption'))continue;
     const t=norm(el.textContent);
     if((date&&t===date)||(title&&t===title))el.remove();
   }
 }
}
function dedupeCardImages(root){
 if(!root)return;
 for(const card of root.querySelectorAll('article.card, article.mini-card, article.location-card, article.feature')){
   const seen=new Set();
   for(const fig of card.querySelectorAll('figure')){
     const im=fig.querySelector('img');
     if(!im)continue;
     const src=(im.getAttribute('src')||'').split('?')[0];
     if(!src)continue;
     if(seen.has(src))fig.remove();
     else seen.add(src);
   }
 }
}
function renderEntries(){
 const box=$('#entry-list'),m=R.state.model;
 if(!box||!m)return;
 const f=(R.state.filter||'').toLowerCase().trim();
 let list=m.entries.map((e,i)=>({e,i}));
 if(f)list=list.filter(({e})=>JSON.stringify(e.raw).toLowerCase().includes(f)||e.title.toLowerCase().includes(f));
 const limit=R.state.limit||60;
 box.innerHTML='<div class="cards '+(m.cardClass||'')+'">'+list.slice(0,limit).map(({e,i})=>card(e,i)).join('')+'</div>'+
 (list.length>limit?'<div class="more"><button class="btn" type="button" id="show-more">Show more ('+(list.length-limit)+' remaining)</button><span>Showing '+limit+' of '+list.length+'</span></div>':'')+
 (!list.length?'<p class="muted">No entries match this filter.</p>':'');
 dedupeCardImages(box);
 dedupeCardLabels(box);
 addBiblePresentationButtons(box);
}
function table(headers,rows){
 return '<div class="table-wrap"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function switcher(options,current,action='view'){
 return '<div class="seg" role="group" aria-label="Study view">'+options.map(([v,t])=>'<button type="button" data-action="'+action+'" data-value="'+esc(v)+'" class="'+(v===current?'active':'')+'" aria-pressed="'+(v===current)+'">'+esc(t)+'</button>').join('')+'</div>';
}

const GROUPS=[
 {id:'time',name:'Time Periods',cats:['bible-timeline','bible-era-0','bible-era-1','bible-era-2','bible-era-3','bible-era-4','bible-era-5','biblical-footsteps','bible-era-6','bible-era-7']},
 {id:'prophecy',name:'Prophecy',cats:['bible-prophecy']},
 {id:'people',name:'People & Events',cats:['bible-events','bible-migrations']},
 {id:'atlas',name:'Atlas & Archaeology',cats:['bible-geography','bible-archaeology']},
 {id:'tools',name:'Study Tools',cats:['bible-study-tools']}
];
function cat(id){return R.catalog.categories.find(c=>c.id===id);}
function closeMenus(){
 $$('.dropdown').forEach(d=>d.hidden=true);
 $$('[data-menu]').forEach(b=>b.setAttribute('aria-expanded','false'));
}
function renderNav(){
 const activeCat=R.state.cat;
 const known=new Set(GROUPS.flatMap(g=>g.cats));
 const extra=R.catalog.categories.filter(c=>!known.has(c.id)).map(c=>c.id);
 const groups=extra.length?GROUPS.map(g=>g.id==='tools'?{...g,cats:[...g.cats,...extra]}:g):GROUPS;
 $('#nav').innerHTML='<a class="nav-link '+(!activeCat&&R.state.route==='home'?'active':'')+'" href="#home">⌂ Home</a>'+groups.map(g=>{
   const cs=g.cats.map(cat).filter(Boolean);
   const count=cs.reduce((n,c)=>n+c.layers.length,0);
   return '<div class="menu"><button type="button" class="nav-link '+(g.cats.includes(activeCat)?'active':'')+'" data-menu="'+g.id+'" aria-expanded="false" aria-controls="menu-'+g.id+'">'+esc(g.name)+' <span class="count">'+count+'</span> <span aria-hidden="true">▾</span></button>'+
   '<div class="dropdown '+(cs.length>1?'wide':'')+'" id="menu-'+g.id+'" hidden>'+cs.map(c=>'<section><a class="drop-heading" href="#cat='+encodeURIComponent(c.id)+'">'+esc(c.label)+'</a>'+c.layers.map(id=>'<a class="drop-link '+(R.state.id===id?'active':'')+'" href="'+layerHash(id,c.id)+'">'+esc(R.catalog.layers[id].name)+'</a>').join('')+'</section>').join('')+'</div></div>';
 }).join('')+'<span class="nav-total">'+R.catalog.categories.length+' categories · '+Object.keys(R.catalog.layers).length+' layers</span>';
 const c=cat(activeCat),strip=$('#substrip');
 strip.hidden=!c;
 if(c){
   strip.innerHTML='<a class="strip-label" href="#cat='+encodeURIComponent(c.id)+'">'+esc(c.label)+'</a><div class="strip-links">'+c.layers.map(id=>'<a class="chip '+(R.state.id===id?'active':'')+'" '+(R.state.id===id?'aria-current="page"':'')+' href="'+layerHash(id,c.id)+'">'+esc(R.catalog.layers[id].name)+'</a>').join('')+'</div>';
 }
 const gl=R.state.id?globe(R.state.id):'/app/globe/';
 $('#open-globe').setAttribute('href',gl);
 document.documentElement.style.setProperty('--header-h',$('#top').offsetHeight+'px');
}
const PROPHECY_THUMBNAILS={
 'bp-nebuchadnezzar-kingdoms':{src:'/bible-pictures/img/nebuchadnezzar-statue-dream.jpg',alt:'Nebuchadnezzar’s dream of the great statue and the stone'},
 'bp-daniel-70-weeks':{src:'/bible-reader/daniel-70-weeks-timeline.svg',alt:"Daniel's 70 Weeks Cross Timeline: 457 BC Decree, 408 BC Jerusalem Rebuilt, AD 27 Messiah Baptized, AD 31 Cross in the midst of the 70th week, AD 34 Gospel to the Gentiles",fit:'contain'},
 'bp-daniel-11-north-south':{src:'/bible-pictures/img/empire-battle-of-issus-alexander-mosaic.jpg',alt:'Alexander the Great in the Battle of Issus mosaic'},
 'bp-1260-prophecy':{src:'/bible-pictures/img/waldensians-alpine-valley-preachers.jpg',alt:'Waldensian believers in an Alpine valley'},
 'bp-jesus-fulfilled-prophecies':{src:'/bible-pictures/img/nativity-bethlehem-shepherds.jpg',alt:'The Nativity in Bethlehem with the shepherds'},
 'fj-prophecy-fall-jerusalem':{src:'/modules/custom/gs_web_app/assets/globalbiblehistory/img/fall-of-jerusalem-ad70-siege-roberts.jpg',alt:'The siege and destruction of Jerusalem by the Romans in AD 70'},
 'bp-rev-seven-eras':{src:'/modules/custom/gs_web_app/assets/globalbiblehistory/img/seven-churches-ephesus-celsus.jpg',alt:'The Library of Celsus at Ephesus, one of the seven churches of Revelation'},
 'btl-seven-churches-compare':{src:'/bible-pictures/img/card-seven-churches-side-by-side.jpg',alt:'John on Patmos and the seven churches of Revelation'}
};
const LAYER_THUMBNAILS={
 "bt-timeline":"/bible-pictures/img/bible-timeline-eras-panorama.jpg",
 "bt-era-0":"/bible-pictures/img/noahs-ark-ararat.jpg",
 "bt-era-1":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/patriarchs-egypt-pyramids.jpg",
 "bt-era-2":"/bible-pictures/img/parting-of-the-red-sea-exodus.jpg",
 "bt-era-3":"/bible-pictures/img/ark-entering-jerusalem-david.jpg",
 "bt-era-4":"/bible-pictures/img/jeremiah-weeping-jerusalem-586bc.jpg",
 "bt-play-tribe-migrations":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/tribe-migrations-march-children-of-israel.jpg",
 "bt-era-5":"/bible-pictures/img/nehemiah-rebuilding-walls.jpg",
 "bt-jesus":"/bible-pictures/img/sermon-on-the-mount-galilee.jpg",
 "bt-era-6":"/bible-pictures/img/day-of-pentecost-upper-room.jpg",
 "fj-play-fall-jerusalem":"/bible-pictures/img/temple-burning-ad70.jpg",
 "bch-play-church-history":"/bible-pictures/img/council-of-nicaea-ad325.jpg",
 "bcf-adam-to-jesus":"/bible-pictures/img/adam-to-jesus-generations-scroll.jpg",
 "bg-play-life-of-jesus":"/bible-pictures/img/jesus-baptism-jordan.jpg",
 "be-creation-eden":"/bible-pictures/img/garden-of-eden-creation.jpg",
 "be-flood-babel":"/bible-pictures/img/noahs-ark-mount-ararat-rainbow.jpg",
 "bt-wk-era-0":"/bible-pictures/img/tower-of-babel-shinar-plain.jpg",
 "bgc-genesis-context":"/bible-pictures/img/abraham-leaving-ur-caravan.jpg",
 "bcf-creation-flood":"/bible-pictures/img/covenant-rainbow-altar-stones.jpg",
 "be-patriarchs":"/bible-pictures/img/abraham-covenant-stars.jpg",
 "be-sodom":"/bible-pictures/img/sodom-gomorrah-judgment.jpg",
 "be-shur-havilah":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/shur-havilah-desert-acacia.jpg",
 "bt-terr-patriarchs":"/bible-pictures/img/melchizedek-blessing-abraham.jpg",
 "bt-wk-era-1":"/bible-pictures/img/joseph-pharaoh-egypt.jpg",
 "bej-joseph-hyksos":"/bible-pictures/img/joseph-coat-of-many-colors.jpg",
 "bjb-job-uz":"/bible-pictures/img/job-restored-land-of-uz.jpg",
 "ba-jrn-jacob":"/bible-pictures/img/jacobs-ladder-bethel.jpg",
 "cp-exodus-route-traditional-sites":"/bible-pictures/img/red-sea-crossing.jpg",
 "be-joshua":"/bible-pictures/img/twelve-spies-eschol-grapes.jpg",
 "be-tribes":"/bible-pictures/img/twelve-tribes-camp-banners-wilderness.jpg",
 "be-judges":"/bible-pictures/img/deborah-palm-tree-ephraim.jpg",
 "be-ruth-samuel":"/bible-pictures/img/ruth-and-naomi-bethlehem-fields.jpg",
 "be-highways-geo":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/kings-highway-ancient-road.jpg",
 "bt-terr-tribes":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/twelve-tribes-territories-map.jpg",
 "bt-wk-era-2":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/world-kingdoms-egypt-pyramids.jpg",
 "bej-slavery-exodus":"/bible-pictures/img/moses-burning-bush-horeb.jpg",
 "bex-ten-plagues":"/bible-pictures/img/passover-egypt-night.jpg",
 "bej-judges-world":"/bible-pictures/img/gideon-300-midian.jpg",
 "ba-jrn-stations42":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/wilderness-stations-sinai-encampment.jpg",
 "ba-jrn-samson":"/bible-pictures/img/samson-temple-dagon.jpg",
 "bp-exodus-routes":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/proposed-exodus-routes-map.jpg",
 "bp-levitical-cities":"/bible-pictures/img/cities-of-refuge-levitical-gates.jpg",
 "be-kings":"/bible-pictures/img/david-and-goliath-elah-valley.jpg",
 "be-battles-philistines":"/bible-pictures/img/david-goliath-elah.jpg",
 "be-burial-sites":"/bible-pictures/img/raising-of-lazarus-bethany.jpg",
 "bt-terr-united":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/united-kingdom-jerusalem-model.jpg",
 "bt-wk-era-3":"/bible-pictures/img/queen-of-sheba-solomon-jerusalem.jpg",
 "ba-jrn-david-saul":"/bible-pictures/img/david-cave-of-adullam-judea.jpg",
 "bp-solomon-districts":"/bible-pictures/img/solomons-temple-jerusalem.jpg",
 "bld-life-of-david":"/bible-pictures/img/samuel-anointing-david-bethlehem.jpg",
 "be-prophets":"/bible-pictures/img/elijah-mount-carmel-fire.jpg",
 "be-exile":"/bible-pictures/img/assyrian-exile-samaria-722bc.jpg",
 "bm-era4-tribe-migrations":"/bible-pictures/img/caucasus-dariel-gorge-migration.jpg",
 "bt-terr-divided":"/bible-pictures/img/empire-nineveh-lamassu-sennacherib.jpg",
 "bt-wk-era-4":"/bible-pictures/img/empire-babylon-ishtar-gate.jpg",
 "bp-age-babylon-persia":"/bible-pictures/img/four-beasts-daniel-7-vision.jpg",
 "bp-deportations":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/assyrian-babylonian-deportations-lachish.jpg",
 "bec-assyria-samaria":"/bible-pictures/img/hezekiah-sennacherib-jerusalem.jpg",
 "bec-babylon-exile":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/babylonian-exile-rivers-of-babylon.jpg",
 "bwp-writing-prophets":"/bible-pictures/img/isaiah-temple-vision.jpg",
 "be-return-exile":"/bible-pictures/img/ezra-reading-law-water-gate.jpg",
 "bec-persia-return":"/bible-pictures/img/cyrus-decree-return-babylon.jpg",
 "be-world-empires":"/bible-pictures/img/empire-assur-ziggurat-ruins.jpg",
 "be-maccabees-herod":"/bible-pictures/img/maccabees-temple-hanukkah.jpg",
 "bt-terr-empires":"/bible-pictures/img/empire-persepolis-gate-of-all-nations.jpg",
 "bt-wk-era-5":"/bible-pictures/img/empire-susa-palace-darius-ruins.jpg",
 "bp-age-greece-diadochi":"/bible-release5/img/ram-goat.webp",
 "bgr-alexander-intertestamental":"/bible-pictures/img/alexander-great-jerusalem-332bc.jpg",
 "bsy-silent-years":"/bible-pictures/img/septuagint-alexandria-library.jpg",
 "bf-jesus":"/bible-pictures/img/jesus-calling-fishermen-galilee.jpg",
 "bg-miracles-parables":"/bible-pictures/img/jesus-calming-storm-galilee.jpg",
 "bg-passion-week":"/bible-pictures/img/triumphal-entry-palm-sunday.jpg",
 "be-miracles-jesus":"/bible-pictures/img/feeding-five-thousand-galilee.jpg",
 "be-jerusalem-3d":"/bible-pictures/img/ancient-jerusalem-second-temple-model.jpg",
 "bt-terr-jesus":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/israel-time-of-jesus-galilee-landscape.jpg",
 "bt-wk-jesus":"/bible-pictures/img/empire-augustus-prima-porta-rome.jpg",
 "ba-jrn-gospel-harmony":"/bible-pictures/img/boy-jesus-in-the-temple.jpg",
 "bgr-herod-roman-judea":"/bible-pictures/img/herod-rebuilding-second-temple.jpg",
 "be-apostles":"/bible-pictures/img/pentecost-upper-room.jpg",
 "be-paul":"/bible-pictures/img/road-to-damascus-paul.jpg",
 "be-churches":"/bible-pictures/img/ephesus-seven-churches-revelation.jpg",
 "be-pentecost":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/pentecost-peoples-giotto.jpg",
 "be-bible-books":"/bible-pictures/img/where-bible-books-were-written-scrolls.jpg",
 "bt-terr-roman":"/bible-pictures/img/empire-caesarea-maritima-ruins.jpg",
 "bt-wk-era-6":"/bible-release5/img/colosseum.webp",
 "fj-era6-fall-jerusalem":"/bible-pictures/img/fall-of-jerusalem-ad70-temple.jpg",
 "ba-jrn-peter":"/bible-pictures/img/peter-cornelius-caesarea-maritima.jpg",
 "bp-age-rome-divided":"/bible-pictures/img/fall-of-constantinople-1453.jpg",
 "bp-roman-legions":"/bible-pictures/img/masada-roman-ramp.jpg",
 "bgr-rome-paul-nero":"/bible-pictures/img/paul-rome-house-arrest-letters.jpg",
 "brc-revelation-context":"/bible-pictures/img/john-writing-revelation-patmos.jpg",
 "ba-gazetteer":"/bible-pictures/img/promised-land-covenant-borders-vista.jpg",
 "ba-book-explorer":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/book-chapter-explorer-hebrew-bible.jpg",
 "ba-roads":"/bible-pictures/img/ancient-roman-road-via-maris.jpg",
 "ba-waters":"/bible-pictures/img/jordan-river-sea-of-galilee-waters.jpg",
 "ba-land-bounds":"/bible-pictures/img/crossing-jordan-ark-gilgal.jpg",
 "ba-ev-parables":"/bible-pictures/img/good-samaritan-jericho-road.jpg",
 "ba-ev-covenants":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/biblical-covenants-abraham.jpg",
 "ba-ev-prophecies":"/bible-pictures/img/micah-bethlehem-prophecy-hills.jpg",
 "ba-ev-visions":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/visions-dreams-jacobs-dream.jpg",
 "ba-ev-judgments":"/bible-pictures/img/fiery-furnace-babylon.jpg",
 "bfg-false-gods":"/bible-pictures/img/belshazzar-handwriting-on-wall.jpg",
 "ba-ev-miracles-battles":"/bible-pictures/img/walls-of-jericho-joshua-trumpets.jpg",
 "btl-kings-prophets":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/kings-prophets-synchronism.jpg",
 "btl-parallel-timeline":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/parallel-bible-world-history-timeline.jpg",
 "btl-genealogy":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/genealogy-lifespans-tree-of-jesse.jpg",
 "btl-distance":"/bible-pictures/img/road-to-emmaus-sunset.jpg",
 "btl-elevation":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/elevation-profile-judean-wilderness.jpg",
 "btl-smart-search":"/bible-pictures/img/ezra-reads-law-water-gate-platform.jpg",
 "btl-guided-stories":"/bible-pictures/img/daniel-in-the-lions-den.jpg",
 "btl-tabernacle-priesthood":"/bible-pictures/img/wilderness-tabernacle-camp-sinai.jpg",
 "btl-messianic-prophecies":"/bible-pictures/img/wise-men-magi-star-bethlehem.jpg",
 "btl-revelation-ot-roots":"/bible-pictures/img/zechariah-golden-lampstand-vision.jpg",
 "btl-image-gallery":"/bible-pictures/img/solomons-temple-dedication-jerusalem.jpg",
 "btl-presentation-mode":"/bible-pictures/img/card-bible-study-presentation-mode.jpg",
 "btl-jesus-genealogy":"/bible-pictures/img/card-jesus-mary-joseph-genealogy.jpg",
 "btl-kjv-reader":"/bible-pictures/img/king-james-bible-translators-1611.jpg",
 "btl-map-builder":"/bible-pictures/img/card-sermon-map-builder.jpg",
 "btl-weights-feasts":"/bible-pictures/img/card-biblical-weights-measures-daily-life.jpg",
 "bp-battles-animated":"/bible-pictures/img/battle-of-emmaus-maccabees-165bc.jpg",
 "ba-archaeology":"/bible-pictures/img/behistun-rock-inscription-media.jpg",
 "ba-table-of-nations":"/bible-pictures/img/babel-tower-scattering.jpg",
 "ba-languages":"/bible-pictures/img/biblical-languages-hebrew-greek-scroll.jpg",
 "ba-natural-events":"/bible-pictures/img/temple-veil-torn.jpg",
 "ba-early-church":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/early-church-council.jpg",
 "ba-manuscripts":"/bible-pictures/img/dead-sea-scrolls-qumran-caves.jpg",
 "bm-tribes-heraldry":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/twelve-tribes-coats-of-arms.jpg",
 "bm-play-tribe-migrations":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/tribe-migrations-assyrian-deportation.jpg",
 "bch-early-church-councils":"/bible-pictures/img/constantine-milvian-bridge-ad312.jpg",
 "bch-medieval-pre-reformers":"/bible-pictures/img/iona-abbey-early-celtic-church.jpg",
 "bch-crusades-conflicts":"/bible-pictures/img/battle-of-tours-ad732.jpg",
 "bch-reformation-missions":"/bible-pictures/img/martin-luther-wittenberg-1517.jpg",
 "bam-american-frontier-missions":"/bible-pictures/img/american-frontier-circuit-rider.jpg",
 "bla-law-legal-theory":"/bible-pictures/img/ten-commandments-mount-sinai.jpg",
 "bla-biblical-roots-liberty":"/bible-pictures/img/constitutional-convention-1787.jpg",
 "bch-modern-church":"/bible-pictures/img/wycliffe-tyndale-bible-translation.jpg",
 "bwg-women-of-god":"/bible-pictures/img/women-of-god-faith-history.jpg",
};
const CATEGORY_THUMBNAILS={
 "bible-timeline":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-bible-timeline-chart-of-history.jpg",
 "bible-era-0":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-creation-flood-babel-paradise.jpg",
 "bible-era-1":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-patriarchs-abraham-stars.jpg",
 "bible-era-2":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-exodus-red-sea.jpg",
 "bible-era-3":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-united-kingdom-solomon-temple-plan.jpg",
 "bible-era-4":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-divided-kingdom-babylon.jpg",
 "bible-era-5":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-return-empires-maccabees.jpg",
 "biblical-footsteps":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-life-of-jesus-sermon-on-mount.jpg",
 "bible-era-6":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-early-church-pentecost.jpg",
 "bible-era-7":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-church-history-luther-papal-bull.jpg",
 "bible-geography":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-bible-atlas-jerusalem-mount-of-olives.jpg",
 "bible-events":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-biblical-events-red-sea.jpg",
 "bible-study-tools":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-study-tools-louvain-bible.jpg",
 "bible-archaeology":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-archaeology-qumran-caves.jpg",
 "bible-migrations":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-tribe-migrations-lachish-deportation.jpg",
 "bible-prophecy":"/modules/custom/gs_web_app/assets/globalbiblehistory/img/category-prophecy-daniel-four-beasts.jpg",
};
function layerThumbnail(id){
 const l=R.catalog.layers[id];
 if(PROPHECY_THUMBNAILS[id])return PROPHECY_THUMBNAILS[id];
 const src=LAYER_THUMBNAILS[id]||(R.catalog.panelImages||{})[id]?.[0]?.src||CATEGORY_THUMBNAILS[l.category];
 // Portraits and narrow artwork are shown whole on a dark background.
 const fit=src&&(src.startsWith('/bible-release5/img/')||src.endsWith('.svg'))?'contain':'cover';
 return src?{src,alt:l.name,fit}:null;
}
function categoryThumbnail(id){
 const src=CATEGORY_THUMBNAILS[id];
 return src?img(src,cat(id).label,'feature-img card-thumb'):'';
}
const homeActiveLayers=new Set(['bf-jesus']);
const homeLayerCache=new Map();
let homeMap=null,homeOverlayGroup=null,homeBaseLayers=[],homeRenderId=0;
function layerHasPlaces(l){
 if(!l||l.webOnly)return false;
 if(l.category==='bible-study-tools'||/^btl-/.test(l.id))return false;
 if(/^bt-timeline$|^bt-era-|^bt-jesus$/.test(l.id))return false;
 if(l.id==='bcf-adam-to-jesus')return false;
 return true;
}

/* Key places for studies without their own geographic data.
   Approximate coordinates compiled for this site. */
const BIBLE_KEY_PLACES={
 'Jerusalem':[31.78,35.23],'Tyre':[33.27,35.20],'Babylon':[32.54,44.42],
 'Nineveh':[36.36,43.15],'Bethlehem':[31.70,35.21],'Pasargadae':[30.20,53.18],
 'Egypt':[30.00,31.25],'Nazareth':[32.70,35.30],'Jericho':[31.87,35.44],
 'Capernaum':[32.88,35.58],'Hebron':[31.53,35.10],'Damascus':[33.51,36.28],
 'Samaria':[32.28,35.19],'Ur':[30.96,46.10],'Sinai':[28.54,33.98],
 'Ararat':[39.70,44.30],'Rome':[41.90,12.50],'Antioch':[36.20,36.16],
 'Patmos':[37.31,26.55],'Ephesus':[37.94,27.34],'Smyrna':[38.42,27.13],
 'Pergamum':[39.13,27.18],'Thyatira':[38.92,27.84],'Sardis':[38.49,28.04],
 'Philadelphia':[38.35,28.52],'Laodicea':[37.84,29.11],'Emmaus':[31.84,35.16],
 'Shiloh':[32.06,35.29],'Lachish':[31.57,34.85],'Megiddo':[32.59,35.18],
 'Edom':[30.33,35.44],'Gaza':[31.50,34.47],'Beersheba':[31.25,34.79],
 'Susa':[32.19,48.26],'Corinth':[37.91,22.88],'Athens':[37.98,23.73]
};
const BIBLE_STUDY_PLACES={
 'bp-fall-of-tyre':['Tyre','Babylon'],
 'bp-cyrus-named':['Jerusalem','Pasargadae','Babylon'],
 'bp-fall-of-nineveh':['Nineveh','Babylon'],
 'bp-isaiah-53':['Jerusalem'],
 'bp-born-in-bethlehem':['Bethlehem','Jerusalem'],
 'bp-immanuel-virgin':['Jerusalem','Bethlehem'],
 'bp-out-of-egypt':['Egypt','Nazareth'],
 'bt-timeline':['Jerusalem','Hebron','Babylon','Bethlehem'],
 'bt-era-0':['Ararat','Babylon','Ur'],
 'bt-era-1':['Ur','Hebron','Beersheba'],
 'bt-era-2':['Egypt','Sinai','Jericho'],
 'bt-era-3':['Hebron','Jerusalem'],
 'bt-era-4':['Samaria','Jerusalem','Babylon','Nineveh'],
 'bt-era-5':['Babylon','Jerusalem','Egypt'],
 'bt-era-6':['Jerusalem','Antioch','Rome','Patmos'],
 'bt-jesus':['Bethlehem','Nazareth','Capernaum','Jerusalem'],
 'btl-kings-prophets':['Jerusalem','Samaria'],
 'btl-parallel-timeline':['Jerusalem','Nineveh','Babylon','Rome'],
 'btl-tabernacle-priesthood':['Sinai','Shiloh','Jerusalem'],
 'btl-messianic-prophecies':['Bethlehem','Nazareth','Jerusalem'],
 'btl-revelation-ot-roots':['Patmos','Jerusalem'],
 'btl-seven-churches-compare':['Ephesus','Smyrna','Pergamum','Thyatira','Sardis','Philadelphia','Laodicea'],
 'bp-battles-animated':['Jericho','Megiddo','Jerusalem','Lachish'],
 'guide-road-to-emmaus':['Emmaus','Jerusalem'],
 'parable-good-samaritan':['Jerusalem','Jericho'],
 'btl-distance':['Jerusalem','Jericho'],
 'btl-elevation':['Jerusalem','Jericho']
};
function bibleMatches(text){
 const s=String(text||'').toLowerCase(),found=[];
 for(const name of Object.keys(BIBLE_KEY_PLACES)){
  const needle=name.toLowerCase();
  let at=s.indexOf(needle);
  while(at>=0){
   const before=at?s[at-1]:'',after=s[at+needle.length]||'';
   if(!/[a-z]/.test(before)&&!/[a-z]/.test(after)){found.push([at,name]);break;}
   at=s.indexOf(needle,at+needle.length);
  }
 }
 return found.sort((a,b)=>a[0]-b[0]).slice(0,4).map(x=>x[1]);
}
function bibleFallbackPlaces(id){
 const l=(R.catalog&&R.catalog.layers&&R.catalog.layers[id])||{};
 let names=BIBLE_STUDY_PLACES[id];
 if(!names)names=bibleMatches([l.name,l.sub].filter(Boolean).join(' '));
 if(!names.length)names=bibleMatches(l.desc||'');
 if(!names.length)names=[id.startsWith('parable-')?'Capernaum':'Jerusalem'];
 return names.map(name=>({title:name,name,lat:BIBLE_KEY_PLACES[name][0],lon:BIBLE_KEY_PLACES[name][1]}));
}
function bibleCmsPlaces(d){
 const out=[];
 if(!d||typeof d!=='object')return out;
 const add=(name,lat,lon)=>{
  if(lat==null||lon==null||String(lat).trim()===''||String(lon).trim()==='')return;
  lat=Number(lat);lon=Number(lon);
  if(valid(lat,lon))out.push({title:name||d.title||'Study location',lat,lon});
 };
 for(const s of Array.isArray(d.steps)?d.steps:[])add(s.place||s.heading||s.title,s.lat,s.lon);
 if(Array.isArray(d.places))for(const s of d.places)add(s.name,s.lat,s.lon);
 else for(const x of String(d.places||'').split(/\r?\n/)){const c=x.split('|').map(v=>v.trim());add(c[0],c[1],c[2]);}
 for(const x of String(d.timeline||'').split(/\r?\n/)){
  if(!/^\s*##\s+/.test(x))continue;
  const c=x.replace(/^\s*##\s+/,'').split('|').map(v=>v.trim());
  add(c[2]||c[1],c[3],c[4]);
 }
 return out;
}
async function bibleCmsData(id){
 try{
  if(window.GsBibleStudies&&window.GsBibleStudies.owns(id))return await window.GsBibleStudies.get(id);
  for(const name of ['GsJosephInEgypt','GsLifeOfMoses']){
   const c=window[name];
   if(c&&c.owns&&c.owns(id)&&c.load)return await c.load();
  }
 }catch(e){}
 return null;
}
function hasBiblePins(m){return !!(m&&Array.isArray(m.pins)&&m.pins.some(p=>p&&p.lat!=null&&p.lon!=null&&valid(Number(p.lat),Number(p.lon))));}
function addBibleMapPins(m,places){
 m.pins=m.pins||[];m.entries=m.entries||[];
 const key=p=>Number(p.lat).toFixed(4)+','+Number(p.lon).toFixed(4);
 const seen=new Set(m.pins.filter(p=>p&&p.lat!=null&&p.lon!=null).map(key));
 for(const p of places){
  if(!p||p.lat==null||p.lon==null||!valid(Number(p.lat),Number(p.lon))||seen.has(key(p)))continue;
  seen.add(key(p));
  const entry=m.entries.findIndex(e=>e&&e.lat!=null&&e.lon!=null&&key(e)===key(p));
  m.pins.push({entry:entry>=0?entry:0,title:p.title||p.name||p.place||'Study location',date:'',desc:p.desc||'',lat:Number(p.lat),lon:Number(p.lon),image:null,color:''});
 }
 return m;
}
async function prepareBibleMap(id,m){
 if(!m)m=newModel();
 m.pins=m.pins||[];m.lines=m.lines||[];m.shapes=m.shapes||[];
 if(hasBiblePins(m))return m;
 const d=await bibleCmsData(id);
 let places=bibleCmsPlaces(d);
 for(const e of m.entries||[])if(e&&e.lat!=null&&e.lon!=null&&valid(Number(e.lat),Number(e.lon)))places.push({title:e.title,lat:Number(e.lat),lon:Number(e.lon),desc:e.desc||''});
 if(!places.length){
  for(const shape of [...m.shapes,...m.lines].slice(0,30)){
   const c=midpoint(shape&&shape.pts);
   if(c&&valid(c[0],c[1]))places.push({title:shape.name||(R.catalog.layers[id]||{}).name||id,lat:c[0],lon:c[1]});
  }
 }
 if(!places.length)places=bibleFallbackPlaces(id);
 addBibleMapPins(m,places);
 if(d&&typeof d.route==='string'&&!m.lines.length){
  const pts=d.route.split(';').map(x=>x.split(',').map(Number)).filter(p=>p.length===2&&valid(p[0],p[1]));
  if(pts.length>1)line(m,pts,'latlon','#e2b857',d.title||'');
 }
 return m;
}
function bibleCardGlobe(id,m){
 const l=R.catalog&&R.catalog.layers[id];
 if(layerHasPlaces(l))return globe(id);
 // Studies unknown to the standalone globe open at a named map point.
 const cfg=window.drupalSettings&&window.drupalSettings.gsBibleStudies;
 const summary=cfg&&Array.isArray(cfg.studies)?cfg.studies.find(s=>s&&s.id===id):null;
 if(!m)m=(R.state&&R.state.route==='layer'&&R.state.id===id)?R.state.model:homeLayerCache.get(id);
 const p=(hasBiblePins(m)?m.pins.find(x=>x&&x.lat!=null&&x.lon!=null):null)||bibleCmsPlaces(summary)[0]||bibleFallbackPlaces(id)[0];
 return globe(null,p);
}

/* All study step-throughs drive the single full map. */
R.studyMap=function(spec={}){
 const st=R.state;
 if(!st||st.route!=='layer'||!st.model)return;
 const m=st.model,before=m.pins.length;
 if(Array.isArray(spec.pins)&&spec.pins.length)addBibleMapPins(m,spec.pins);
 if(m.pins.length!==before&&tiledMap)paintTiledMap(tiledMap);
 st.studyStep={lat:spec.lat,lon:spec.lon,title:spec.title||'',paths:spec.paths||[],move:spec.move!==false,focusOnly:!!spec.focusOnly};
 applyBibleStudyStep();
};
function applyBibleStudyStep(){
 const st=R.state,step=st&&st.studyStep,ctx=tiledMap;
 if(!step||!ctx||ctx.state!==st||!ctx.stage.isConnected||R.mapHidden)return;
 if(!ctx.studyLayer)ctx.studyLayer=L.layerGroup().addTo(ctx.map);
 ctx.studyLayer.clearLayers();
 for(const p of step.paths||[])if(p&&Array.isArray(p.pts)&&p.pts.length>1)
  L.polyline(p.pts,{color:color(p.color,'#e2b857'),weight:4,opacity:.95,interactive:false}).addTo(ctx.studyLayer);
 if(step.lat==null||step.lon==null||!valid(Number(step.lat),Number(step.lon))){
  ctx.stage.removeAttribute('data-study-step');return;
 }
 const ll=[Number(step.lat),Number(step.lon)];
 const marker=L.circleMarker(ll,{radius:12,color:'#ffffff',weight:3,fillColor:'#f59e0b',fillOpacity:.95,className:'gs-study-step-pin',interactive:false}).addTo(ctx.studyLayer);
 if(step.title)marker.bindTooltip(esc(step.title),{permanent:true,direction:'top',offset:[0,-12]});
 ctx.stage.setAttribute('data-study-step',ll.join(','));
 if(step.move){
  st.zoomed=true;
  const pts=[ll];
  for(const p of step.paths||[])if(p&&Array.isArray(p.pts))pts.push(...p.pts);
  if(pts.length>1&&!step.focusOnly)ctx.map.fitBounds(L.latLngBounds(pts),{padding:[45,45],maxZoom:11,animate:false});
  else{
   const z=Math.max(6,Math.min(11,ctx.map.getZoom()));
   if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)ctx.map.setView(ll,z,{animate:false});
   else ctx.map.flyTo(ll,z,{duration:.6});
  }
  step.move=false;
 }
}
R.fallbackBibleMap=function(m){if(m&&!hasBiblePins(m))addBibleMapPins(m,bibleFallbackPlaces(R.state.id));};
function arrangeBibleStudyMap(){
 const st=R.state,root=main();
 if(!root||!st||st.route!=='layer')return;
 const full=root.querySelector('#map-panel');
 if(!full||!full.querySelector('#map-tiles'))return;
 const host=root.querySelector('.gsp-host,.jie-host,.lom-host,#gbv-panel');
 if(!host)return;
 const panel=host.id==='gbv-panel'?host:host.closest('section');
 if(panel&&panel!==full){
  panel.classList.add('gs-study-steps-panel');
  panel.after(full);
  if(tiledMap)resizeTiledMap(tiledMap);
 }
}
R.arrangeStudyMap=arrangeBibleStudyMap;


function feature(id,image){
 const l=R.catalog.layers[id];if(!l)return '';
 const thumb=layerThumbnail(id);
 const picture=image?img(image,'','feature-img'):thumb?img(thumb.src,thumb.alt,'feature-img prophecy-thumb'+(thumb.fit==='contain'?' feature-contain':'')):'';
 const hasPlaces=Boolean(l);
 const on=homeActiveLayers.has(id);
 const actions='<div class="feature-actions">'+
  '<a class="btn small" href="'+layerHash(id)+'">Read study →</a>'+
  (hasPlaces?'<button type="button" class="btn small gbh-play-2d'+(on?' is-on':'')+'" data-gbh-play-2d="'+esc(id)+'" aria-pressed="'+(on?'true':'false')+'">'+(on?'Hide from 2D map':'Play in 2D')+'</button>':'')+
  (hasPlaces?'<a class="btn small globe" href="'+esc(bibleCardGlobe(id))+'">Open in 3D →</a>':'')+
 '</div>';
 return '<article class="feature'+(on?' is-on':'')+'" data-gbh-card="'+esc(id)+'"><a class="feature-link" href="'+layerHash(id)+'">'+picture+'</a><div class="feature-body"><a class="feature-title-link" href="'+layerHash(id)+'"><span class="eyebrow">'+esc(cat(l.category)?.label||'')+'</span><h3>'+esc(l.name)+'</h3><p>'+esc(short(l.desc,150))+'</p></a>'+actions+'</div></article>';
}
function syncHomeCards(){
 document.querySelectorAll('[data-gbh-play-2d]').forEach(btn=>{
  const id=btn.getAttribute('data-gbh-play-2d');
  const on=homeActiveLayers.has(id);
  btn.classList.toggle('is-on',on);
  btn.setAttribute('aria-pressed',on?'true':'false');
  btn.textContent=on?'Hide from 2D map':'Play in 2D';
  const card=btn.closest('[data-gbh-card]');
  if(card)card.classList.toggle('is-on',on);
 });
 if(window.GSActiveChips&&$('#map-body')){
  const items=Array.from(homeActiveLayers).map(id=>R.catalog.layers[id]).filter(Boolean).map(l=>({id:l.id,name:l.name}));
  window.GSActiveChips.update({
   anchor:'#map-body',
   items:items,
   off:id=>setHomeLayer(id,false),
   clear:()=>{homeActiveLayers.clear();renderHomeMapLayers();syncHomeCards();}
  });
 }
 if(window.GSMapControls&&typeof window.GSMapControls.refresh==='function')window.GSMapControls.refresh();
}
function disposeHomeMap(){
 if(homeMap){try{homeMap.remove();}catch(e){} homeMap=null;homeOverlayGroup=null;homeBaseLayers=[];}
}
function applyHomeBasemap(){
 if(!homeMap)return;
 homeBaseLayers.forEach(l=>{try{homeMap.removeLayer(l);}catch(e){}});
 homeBaseLayers=[];
 const b=BASEMAPS[R.basemap]||BASEMAPS.aerial;
 const map=homeMap;
 let errors=0,switched=false;
 const attach=(defs,canFallback)=>{
  (defs||[]).forEach((spec,index)=>{
   const tl=L.tileLayer(spec.url,{
    maxZoom:19,maxNativeZoom:spec.max||19,
    opacity:spec.opacity==null?1:spec.opacity,
    className:spec.cls||'',referrerPolicy:'strict-origin-when-cross-origin'
   });
   if(canFallback&&index===0&&b.fallback)tl.on('tileerror',()=>{
    errors++;
    if(switched||errors<3||homeMap!==map||!homeBaseLayers.includes(tl))return;
    switched=true;
    homeBaseLayers.forEach(l=>{try{map.removeLayer(l);}catch(e){}});
    homeBaseLayers=[];
    attach(b.fallback,false);
   });
   tl.addTo(map);
   homeBaseLayers.push(tl);
  });
 };
 attach(b.layers,true);
}
async function loadHomeLayerModel(id){
 if(homeLayerCache.has(id))return homeLayerCache.get(id);
 let m=null;
 try{
  m=(R.loadSpecial?await R.loadSpecial(id):null)||await generic(id);
 }catch(e){m=null;}
 if(!m)m=newModel();
 m=await prepareBibleMap(id,m);
 if(m)homeLayerCache.set(id,m);
 return m;
}
async function renderHomeMapLayers(){
 if(!homeMap||!homeOverlayGroup)return;
 const renderId=++homeRenderId;
 const map=homeMap,group=homeOverlayGroup;
 const ids=Array.from(homeActiveLayers);
 const models=await Promise.all(ids.map(id=>loadHomeLayerModel(id)));
 if(renderId!==homeRenderId||homeMap!==map||homeOverlayGroup!==group)return;
 map.invalidateSize({pan:false});
 group.clearLayers();
 const bounds=[];
 for(let index=0;index<ids.length;index++){
  const id=ids[index];
  const l=R.catalog.layers[id];
  const m=models[index];
  if(!m)continue;
  const col=color(l&&l.color,'#e2b857');
  (m.shapes||[]).forEach(sh=>{
   if(sh.pts&&sh.pts.length>2){
    const poly=L.polygon(sh.pts,{color:color(sh.color,col),weight:1.5,fillOpacity:0.16});
    homeOverlayGroup.addLayer(poly);
   }
  });
  (m.lines||[]).forEach(ln=>{
   if(ln.pts&&ln.pts.length>1){
    const pl=L.polyline(ln.pts,{color:color(ln.color,col),weight:2.5,dashArray:'6 4'});
    if(ln.name)pl.bindTooltip(esc(ln.name));
    homeOverlayGroup.addLayer(pl);
   }
  });
  (m.pins||[]).forEach(p=>{
   if(!valid(p.lat,p.lon))return;
   const cm=L.circleMarker([Number(p.lat),Number(p.lon)],{radius:6,weight:1.5,color:'#090f1c',fillColor:color(p.color,col),fillOpacity:0.95});
   cm.bindTooltip(esc((p.name||p.title||l.name)+' — '+l.name));
   cm.on('click',()=>{location.hash=layerHash(id);});
   homeOverlayGroup.addLayer(cm);
   bounds.push([Number(p.lat),Number(p.lon)]);
  });
 }
 if(bounds.length){
  try{homeMap.fitBounds(L.latLngBounds(bounds).pad(0.18),{maxZoom:7,animate:false});}catch(e){}
 }
 if(window.GSMapControls&&typeof window.GSMapControls.refresh==='function')window.GSMapControls.refresh();
}
async function setHomeLayer(id,on,opts={}){
 if(!R.catalog.layers[id])return;
 if(on)homeActiveLayers.add(id);
 else homeActiveLayers.delete(id);
 syncHomeCards();
 await renderHomeMapLayers();
 if(on&&opts.scroll){
  const panel=$('#map-panel');
  if(panel){
   if(window.GSMapControls&&typeof window.GSMapControls.setMapHidden==='function'&&window.GSMapControls.isMapHidden()){
    window.GSMapControls.setMapHidden(false,true);
   }
   // Use the shared scroller after loading, so phones still show the map itself.
   if(window.GSMapControls&&typeof window.GSMapControls.scrollToReopenedMap==='function'){
    window.GSMapControls.scrollToReopenedMap();
   }else{
    panel.scrollIntoView({behavior:'smooth',block:'start'});
   }
  }
 }
}
async function initHomeMap(){
 disposeHomeMap();
 const host=$('#map-tiles');
 if(!host)return;
 const ok=await loadLeaflet();
 if(!ok||!$('#map-tiles')||$('#map-tiles')!==host)return;
 homeMap=L.map(host,{zoomControl:true,attributionControl:false,minZoom:2,maxZoom:18,scrollWheelZoom:false,worldCopyJump:true});
 homeMap.setView([31.78,35.23],5);
 applyHomeBasemap();
 homeOverlayGroup=L.layerGroup().addTo(homeMap);
 syncHomeCards();
 await renderHomeMapLayers();
 const fsBtn=$('#home-map-fullscreen');
 if(fsBtn){
  fsBtn.addEventListener('click',()=>{
   const panel=$('#map-panel');
   if(!panel)return;
   const on=panel.classList.toggle('map-fullscreen');
   fsBtn.setAttribute('aria-pressed',on?'true':'false');
   fsBtn.textContent=on?'Exit Full Screen':'Full Screen';
   setTimeout(()=>{if(homeMap)homeMap.invalidateSize({animate:false});},80);
  });
 }
 document.querySelectorAll('#map-panel [data-basemap]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const bid=btn.getAttribute('data-basemap');
   if(!BASEMAPS[bid])return;
   R.basemap=bid;
   document.querySelectorAll('#map-panel [data-basemap]').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-basemap')===bid)));
   applyHomeBasemap();
  });
 });
 if(window.GSMapControls&&typeof window.GSMapControls.mount==='function')window.GSMapControls.mount();
}
function home(){
 const c=R.catalog;
 const prophecy=cat('bible-prophecy').layers;
 const eras=GROUPS[0].cats.filter(id=>id!=='bible-timeline');
 main().innerHTML='<section class="home-hero"><div><div class="eyebrow">SCRIPTURE · HISTORY · GEOGRAPHY</div><h1>Explore the history of the Bible</h1><p>From Creation and the patriarchs to the life of Jesus and the history of the church. Read every study, explore its places on a 2D map, or launch the 3D globe when you want a closer look.</p><div class="actions"><a class="btn globe" href="/app/globe/">🌐 Open 3D Globe</a></div></div><div class="hero-stats"><div><b>'+c.categories.length+'</b><span>Categories</span></div><div><b>'+Object.keys(c.layers).length+'</b><span>Studies & layers</span></div><div><b>365</b><span>Messianic prophecies</span></div></div></section>'+
 '<section class="map-panel home-map-panel" id="map-panel" aria-label="Interactive Bible History Map"><div class="map-toolbar"><h2>Interactive 2D Bible Map <span>— Toggle layers in the dropdown or click Play in 2D on any study card</span></h2><div class="actions">'+basemapHtml()+'<button type="button" class="btn small" id="home-map-fullscreen" aria-pressed="false">Full Screen</button><a class="btn small globe" id="home-open-globe" href="/app/globe/">🌐 Open 3D Globe →</a></div></div><div id="map-body"><div class="map-stage map-tiled" id="map-stage"><div id="map-tiles" class="map-tiles"></div></div></div></section>'+
 '<section class="home-section"><div class="section-head"><h2>Featured Prophecy Studies</h2><a href="#cat=bible-prophecy">All prophecy →</a></div><div class="features">'+prophecy.map(id=>feature(id)).join('')+'</div></section>'+
 '<section class="home-section"><div class="section-head"><h2>Time Periods</h2><a href="#layer=bt-timeline">Full Bible Timeline →</a></div><div class="timeline-grid">'+eras.map((id,i)=>{const x=cat(id);const parts=x.label.split(' · ');return '<a class="era pictured-card" href="#cat='+id+'">'+categoryThumbnail(id)+'<span class="era-num">'+String(i+1).padStart(2,'0')+'</span><span class="date">'+esc(parts[0])+'</span><h3>'+esc(parts.slice(1).join(' · ')||x.label)+'</h3><span class="muted">'+x.layers.length+' layers →</span></a>';}).join('')+'</div></section>'+
 '<section class="home-section"><div class="section-head"><h2>People, Atlas & Archaeology</h2></div><div class="category-grid">'+['bible-events','bible-migrations','bible-geography','bible-archaeology'].map(id=>{const x=cat(id);return '<a class="category-card pictured-card" href="#cat='+id+'">'+categoryThumbnail(id)+'<h3>'+esc(x.label)+'</h3><p>'+esc(x.layers.slice(0,3).map(k=>c.layers[k].name).join(' · '))+'</p><span>'+x.layers.length+' layers →</span></a>';}).join('')+'</div></section>'+
 '<section class="home-section"><div class="section-head"><h2>Bible Study Tools</h2><a href="#cat=bible-study-tools">All study tools →</a></div><div class="tool-grid">'+cat('bible-study-tools').layers.map(id=>'<a class="tool-link pictured-card" href="'+layerHash(id)+'">'+img(layerThumbnail(id).src,c.layers[id].name,'feature-img card-thumb')+'<span>'+esc(c.layers[id].name)+'</span></a>').join('')+'</div></section>';
 initHomeMap();
}
function categoryPage(id){
 const c=cat(id);
 main().innerHTML='<div class="page-head"><div><div class="crumb"><a href="#home">Home</a> › Category</div><h1>'+esc(c.label)+'</h1><p class="lede">'+c.layers.length+' studies in this category.</p></div></div><div class="features'+(id==='bible-study-tools'?' study-tools-features':'')+'">'+c.layers.map(k=>feature(k)).join('')+'</div>';
}

/* ---------- Generic data adapters ---------- */
const A='/bible-atlas/data/', T='/bible-tools/data/', R3='/bible-release3/data/', R5='/bible-release5/data/';
function gazetteerEntry(p,g){
 const refs=(p.v||[]).slice(0,8).map(v=>{const a=String(v).split(':');const b=g.books[Number(a[0])];return (b?b[1]:'')+' '+a.slice(1).join(':');});
 return {name:p.n,lat:p.la,lon:p.lo,dateLabel:p.dl||'',modernName:p.mn||'',alternateNames:p.an||[],placeType:p.t||'',confidence:p.c||'',scripture:refs.join('; ')+(p.vc>8?' … ('+p.vc+' verse mentions)':''),_desc:[p.t,p.mn?'Modern name: '+p.mn:'',p.c?'Location: '+p.c:''].filter(Boolean).join(' · ')};
}
async function gazetteer(){return get(A+'gazetteer.json');}
let atlasPictures=null,atlasPlaceIndex=null;
R.loadAtlasPictures=async function(){
 const d=await get(A+'pictures.json');
 if(atlasPictures!==d){
   atlasPictures=d;
   atlasPlaceIndex=new Map(d.names.split('|').map((n,i)=>[n,i]));
 }
 return d;
};
function atlasDecode(v){
 const d=atlasPictures;
 if(!d||v==null)return null;
 const n=typeof v==='number'?v:parseInt(v,36);
 const im=d.images[Math.floor(n/2)];
 if(!im)return null;
 return {src:'/bible-pictures/img/'+im[0],title:im[1],ref:'',caption:(n%2?'':'Regional view: ')+im[2],credit:''};
}
R.atlasPlace=function(name){
 if(!atlasPlaceIndex||!atlasPlaceIndex.has(name))return null;
 return atlasDecode(atlasPictures.places[atlasPlaceIndex.get(name)]);
};
R.atlasFeature=function(layer,name){
 return atlasPictures&&atlasPictures.layers[layer]?atlasDecode(atlasPictures.layers[layer][name]):null;
};
function addGaz(m,p,g){
 const e=gazetteerEntry(p,g);const d=e._desc;delete e._desc;
 const i=addEntry(m,e,{desc:d});
 if(atlasPictures&&['ba-gazetteer','ba-book-explorer'].includes(R.atlasPictureLayer)){
   const ap=R.atlasPlace(p.n);
   if(ap){m.entries[i].images=[ap];const pin=m.pins[m.pins.length-1];if(pin&&pin.entry===i)pin.image=ap;}
 }
 if(R.studyPictures&&['btl-smart-search','btl-map-builder','btl-distance','btl-elevation'].includes(R.studyPictureLayer)){
   const pic=R.studyPlace(p.n,p.la,p.lo);
   if(pic){m.entries[i].images=[pic];const pin=m.pins.find(x=>x.entry===i);if(pin)pin.image=pic;}
 }
 return i;
}
let studyPlaceIndex=null;
R.loadStudyPictures=async function(){
 R.studyPictures=await get('/bible-reader/data/study-pictures.json');
 return R.studyPictures;
};
R.studyPic=function(layer,key){
 const d=R.studyPictures;if(!d)return null;
 const f=d.map[layer+'|'+key];return f?d.catalog[f]||null:null;
};
R.studyThumb=function(p){
 if(!p)return '';
 return '<span class="study-picture">'+img(p.src,p.title||p.caption||'Bible history illustration')+
 '<span class="study-picture-caption">'+esc(p.title||'')+'</span></span>';
};
R.studyHtml=function(layer,key){return R.studyThumb(R.studyPic(layer,key));};
R.studyPlace=function(name,lat,lon){
 const d=R.studyPictures;if(!d)return null;
 if(!studyPlaceIndex){
   studyPlaceIndex=new Map();
   for(const p of d.geo.places){
     const n=p[0].toLowerCase(),b=n.replace(/ \d+$/,'');
     for(const k of new Set([n,b])){if(!studyPlaceIndex.has(k))studyPlaceIndex.set(k,[]);studyPlaceIndex.get(k).push(p);}
   }
 }
 const list=studyPlaceIndex.get(String(name||'').toLowerCase().trim());
 if(!list||!list.length)return null;
 let best=list[0];
 if(valid(lat,lon)){
   let bd=Infinity;
   for(const p of list){const dd=(p[1]-lat)**2+(p[2]-lon)**2;if(dd<bd){bd=dd;best=p;}}
 }
 const c=d.catalog[d.geo.files[best[3]]];
 if(!c)return null;
 return best[4]?c:{...c,caption:'Nearby region: '+c.caption};
};
R.distinctPlacePictures=function(m){
 const d=R.studyPictures;
 if(!d)return;
 let regional=R.regionalStudyPictures;
 if(!regional){
   regional=new Map();
   for(const p of d.geo.places){
     const f=d.geo.files[p[3]];
     if(!d.catalog[f])continue;
     if(!regional.has(f)||p[4])regional.set(f,p);
   }
   R.regionalStudyPictures=regional;
 }
 for(let i=1;i<m.entries.length;i++){
   const e=m.entries[i],prev=m.entries[i-1];
   const cur=e.images[0],before=prev.images[0];
   if(!cur||!before||cur.src!==before.src)continue;
   const next=m.entries[i+1]?.images[0];
   let best=null,bd=Infinity;
   for(const [f,p] of regional){
     const c=d.catalog[f];
     if(c.src===before.src||(next&&c.src===next.src))continue;
     let dd=Infinity;
     if(valid(e.lat,e.lon))dd=(p[1]-e.lat)**2+((p[2]-e.lon)*Math.cos(e.lat*Math.PI/180))**2;
     else dd=best?bd:0;
     if(dd<bd){bd=dd;best=c;}
   }
   if(best){
     e.images=[{...best,caption:'Nearby region: '+best.caption}];
     for(const pin of m.pins)if(pin.entry===i)pin.image=e.images[0];
   }
 }
};
R.studyPerson=function(i){
 const d=R.studyPictures;if(!d)return '';
 return R.studyThumb(d.catalog[d.geo.files[d.geo.people[i]]]);
};
function addGeometryEntries(m,arr,opts={}){
 for(const e of arr||[]){
   let collected=[];
   const owner=m.entries.length;
   const color=e.color||opts.color||'';
   if(e.ring)collected.push(...polygon(m,e.ring,opts.order||'lonlat',color,owner));
   for(const r of e.rings||[])collected.push(...polygon(m,r,opts.order||'lonlat',color,owner));
   if(e.coords)collected.push(...polygon(m,e.coords,opts.order||'lonlat',color,owner));
   for(const r of e.polys||[])collected.push(...polygon(m,r,opts.order||'lonlat',color||'#38bdf8',owner));
   for(const r of e.lines||[])collected.push(...line(m,r,opts.order||'lonlat',color,e.name,owner));
   if(opts.route&&e[opts.route])collected.push(...line(m,e[opts.route],opts.order||'lonlat',color,e.name||e.label));
   let c=coords(e);
   if(opts.centerOrder==='lonlat'&&Array.isArray(e.center))c=[e.center[1],e.center[0]];
   if(!c)c=midpoint(collected);
   addEntry(m,e,{coords:c});
 }
}
function connect(m,color='#e2b857',name='Route'){
 const pts=m.pins.map(p=>[p.lat,p.lon]);
 if(pts.length>1)m.lines.push({pts,color,name});
}
async function generic(id){
 const l=R.catalog.layers[id],m=newModel();
 let d;
 const addAll=(arr,section='')=>{for(const e of arr||[])addEntry(m,e,{section});};
 if(id.startsWith('ba-ev-')){d=await get(A+'events.json');addAll(d.layers[id].pins);}
 else if(id.startsWith('ba-jrn-')){d=await get(A+'journeys.json');addAll(d.journeys[id].stops);connect(m);}
 else if(id==='ba-gazetteer'){
   [d]=await Promise.all([gazetteer(),R.loadAtlasPictures()]);
   R.atlasPictureLayer=id;d.places.forEach(p=>addGaz(m,p,d));
 }
 else if(id==='ba-roads'||id==='ba-waters'||id==='ba-land-bounds'){
   const f=id==='ba-roads'?'roads':id==='ba-waters'?'waters':'boundaries';
   [d]=await Promise.all([get(A+f+'.json'),R.loadAtlasPictures()]);
   addGeometryEntries(m,d[f],{order:'latlon',color:id==='ba-waters'?'#38bdf8':'#e2b857'});
   for(const e of m.entries){const ap=R.atlasFeature(id,e.title);if(ap)e.images=[ap];}
   for(const p of m.pins)p.image=m.entries[p.entry]?.images[0]||null;
 }
 else if(id==='ba-archaeology'){d=await get(R3+'archaeology.json');addAll(d.items);}
 else if(id==='ba-natural-events'){d=await get(R3+'natural-events.json');addAll(d.events);}
 else if(id==='ba-early-church'||id==='ba-manuscripts'){d=await get(R3+'early-church.json');addAll(id==='ba-early-church'?d.church:d.manuscripts);}
 else if(id==='ba-table-of-nations'||id==='ba-languages'){
   d=await get(R3+'nations-languages.json');
   addGeometryEntries(m,id==='ba-languages'?d.languages:d.tableOfNations,{order:'latlon'});
   if(id==='ba-table-of-nations')addAll(d.nationPins,'Settlements');
 }
 else if(id.startsWith('bt-wk-')){
   d=await get('/bible-world-kingdoms/data/'+id.replace('bt-wk-','')+'.json');
   addGeometryEntries(m,d.kingdoms,{order:'lonlat'});d={credit:d.source};
 }
 else if(['bp-age-babylon-persia','bp-age-greece-diadochi','bp-age-rome-divided'].includes(id)){
   d=await get(R5+'prophecy-kingdoms.json');
   const range=id==='bp-age-babylon-persia'?[0,4]:id==='bp-age-greece-diadochi'?[4,6]:[6,9];
   for(const s of d.stages.slice(...range)){
     const i=addEntry(m,{name:s.title,dateLabel:s.dateLabel,era:s.era,statue:s.statue,beast:s.beast,scripture:s.scripture,summary:s.summary,lat:s.camera?.lat,lon:s.camera?.lon},{section:s.era,pin:!(s.pins||[]).length});
     for(const p of s.pins||[])addEntry(m,p,{section:s.title});
     for(const t of s.territories||[])polygon(m,t.coords,'lonlat',t.color||s.color,i);
     void i;
   }
 }
 else if(id==='bp-exodus-routes'){
   d=await get(R5+'exodus-routes.json');
   addGeometryEntries(m,[...d.routes,...(d.postSinaiRoute?[d.postSinaiRoute]:[])],{route:'points'});
   addAll(d.sinaiCandidates,'Proposed Mount Sinai locations');addAll(d.redSeaCandidates,'Proposed Red Sea crossings');
   for(const e of d.dayByDayStrip||[])addEntry(m,e,{title:'Day '+e.day+' — '+short(e.event,70),section:'Day by day'});
 }
 else if(id==='bp-solomon-districts'){
   d=await get(R5+'bonus-atlas.json');addGeometryEntries(m,d.solomonDistricts);addAll(d.fortifiedCities,'Fortified cities');
 }
 else if(id==='bp-levitical-cities'){d=await get(R5+'bonus-atlas.json');addAll(d.leviticalCities);}
 else if(id==='bp-deportations'){d=await get(R5+'bonus-atlas.json');addGeometryEntries(m,d.deportations,{route:'points'});}
 else if(id==='bp-roman-legions'){d=await get(R5+'bonus-atlas.json');addAll(d.romanLegions);}
 else if(id==='bt-timeline'||id.startsWith('bt-era-')||id==='bt-jesus'){
   const tools=await get('/bible-reader/data/tools.json');
   const target=tools.timelines.find(t=>t.key===id);
   const cats=target?[target.targetGroup]:tools.timelines.map(t=>t.targetGroup);
   const ids=[];
   for(const c of cats)for(const k of cat(c)?.layers||[]){
     if((k.startsWith('be-')||k==='cp-exodus-route-traditional-sites'||k==='bf-jesus')&&R.catalog.layers[k].kind.match(/bible-eras|biblical-footsteps/))ids.push(k);
   }
   const sets=await Promise.all(ids.map(async k=>({k,data:await get('/bible-reader/data/'+k+'.json')})));
   const all=[];
   for(const s of sets)for(const e of s.data.entries)all.push({e,k:s.k});
   all.sort((a,b)=>(Number(a.e.yearStart)||0)-(Number(b.e.yearStart)||0));
   for(const x of all)addEntry(m,x.e,{section:R.catalog.layers[x.k].name});
   m.timeline=true;
 }
 else {
   d=await get('/bible-reader/data/'+id+'.json');
   if(d.geometry==='latlon-center-lonlat-ring')addGeometryEntries(m,d.entries);
   else addAll(d.entries);
   for(const s of d.shapes||[])addGeometryEntries(m,[s],{centerOrder:'lonlat'});
   for(const r of d.routes||[]){
     if(r.path)line(m,r.path,'latlon',r.color||(d.routeColors||{})[r.kind]||'',r.name||r.label||'');
     else if(r.points)line(m,r.points,'latlon',r.color||'',r.name||r.label||'');
   }
   if(d.extra){
     if(d.extra.bridges?.length)m.after+='<section class="panel"><h2>Chronology</h2>'+valueHtml(d.extra.bridges)+'</section>';
     if(d.extra.jesusBirth)m.after+='<section class="panel"><h2>'+esc(d.extra.jesusBirth.title||'Birth of Jesus')+'</h2>'+details(d.extra.jesusBirth)+'</section>';
   }
   if(['be-paul','be-churches','fj-play-fall-jerusalem','fj-era6-fall-jerusalem','bg-play-life-of-jesus'].includes(id)&&!m.lines.length)connect(m);
   if(id.startsWith('bt-')||id.includes('-play-'))m.timeline=true;
 }
 if(['ba-ev-covenants','ba-ev-prophecies','ba-ev-visions','ba-ev-judgments','ba-ev-miracles-battles'].includes(id)){
   await R.loadStudyPictures();
   for(const e of m.entries){
     if(!e.images.length){const p=R.studyPic(id,e.title);if(p)e.images.push(p);}
   }
   for(const p of m.pins)if(!p.image)p.image=m.entries[p.entry]?.images[0]||null;
 }
 if(id==='bcf-adam-to-jesus'&&d&&d.extra&&d.extra.jesusBirth){
   m.after+='<section class="panel">'+gallery(imagesOf(d.extra.jesusBirth))+'</section>';
 }
 if(d&&d.credit)m.credit=d.credit;
 // Add catalog illustrations to JSON-backed entries as well.
 if(m.entries.length&&!['ba-gazetteer','ba-roads','ba-waters','ba-land-bounds'].includes(id)&&(!id.startsWith('bt-')||id==='bt-wk-era-0'||id==='bt-wk-era-1'||id==='bt-terr-patriarchs'||id==='bt-terr-tribes'||id==='bt-wk-era-2'||id==='bt-wk-era-5'||id==='bt-wk-jesus'||id==='bt-terr-jesus'||id==='bt-wk-era-6'||id==='bt-terr-roman'||id==='bt-wk-era-3'||id==='bt-wk-era-4'||id==='bt-terr-united'||id==='bt-terr-divided')){
   const tools=await get('/bible-reader/data/tools.json');
   const byFile=new Map(tools.catalog.map(p=>[p.file||String(p.src||'').split('?')[0].split('/').pop(),p]));
   for(const e of m.entries){
     const fs=tools.auto[l.name+'||'+e.title]||tools.auto[l.name+'||*']||[];
     for(const f of fs){const p=byFile.get(f);if(p&&!e.images.some(x=>x.src===p.src))e.images.push(p);}
   }
   for(const p of m.pins)if(!p.image)p.image=m.entries[p.entry]?.images[0]||null;
 }
 return m;
}

/* ---------- Daniel's 70 Weeks Cross Timeline (Website View, replaces the 2D map on this layer) ---------- */
const CROSS70=[
 {date:'457 BC',l1:'Artaxerxes I Decree',l2:'to Restore Jerusalem',s1:'Artaxerxes',s2:'Decree (Susa)',col:'#f59e0b'},
 {date:'408 BC',l1:'City & Temple',l2:'Restored',col:'#38bdf8'},
 {date:'AD 27',l1:'Messiah the Prince',l2:'Baptized · Ministry Begins',s1:'Messiah the Prince',s2:'Baptized',col:'#3b82f6'},
 {date:'AD 31',l1:'Jesus Cut Off',l2:'Cross · Midst of the Week',s1:'Jesus Cut Off',s2:'(Crucified)',col:'#ef4444',cross:true},
 {date:'AD 34',l1:'Stephen Stoned',l2:'Gospel to the Gentiles',s1:'Stephen Stoned',s2:'70 Weeks End',col:'#a855f7'},
 {date:'Nov AD 66',l1:'Abomination',l2:'Warning Sign',col:'#2dd4bf',after:true},
 {date:'Aug AD 70',l1:'City & Sanctuary',l2:'Destroyed',col:'#2dd4bf',after:true}
];
function cross70Svg(active){
 // Visual arc-and-Cross chart (same design as the Daniel's 70 Weeks card picture), used on desktop AND mobile.
 const X=[64,150,372,466,560], y=222;
 const AX=[190,450], ay=432;
 const prev=typeof R.crossPrev==='number'?R.crossPrev:-1;
 const pos=i=>i<0?X[0]:(i<5?X[i]:AX[i-5]);
 const idle=active<0;
 const arc=(d,st,w,dash)=>'<path class="c70-arc" pathLength="1" d="'+d+'" fill="none" stroke="'+st+'" stroke-width="'+w+'"'+(dash?' data-dash="'+dash+'"':'')+'/>';
 // part lights when active>=at; highlighted while it is the current segment; dim before reached.
 function part(at,until,inner,extra){
  const lit=idle||active>=at;
  const hot=!idle&&active>=at&&active<=until;
  const drawing=lit&&!idle&&prev<at;
  return '<g class="c70-part '+(lit?'is-lit':'is-dim')+(hot?' is-hot':'')+(drawing?' is-drawing':'')+(extra?' '+extra:'')+'">'+inner+'</g>';
 }
 let s='<svg class="c70-svg" viewBox="0 0 640 500" role="group" aria-label="Daniel 9:24–27 Cross Timeline chart: 457 BC to AD 34, with the AD 66–70 aftermath shown separately below">'+
  '<defs><filter id="c70glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'+
  '<text x="320" y="38" text-anchor="middle" fill="#f3d58a" font-family="Georgia,serif" font-size="28" font-weight="700">Daniel’s 70 Weeks</text>'+
  part(4,4,arc('M 64 222 A 248 150 0 0 1 560 222','#ef4444','4')+
   '<text x="312" y="66" text-anchor="middle" fill="#fca5a5" font-size="21" font-weight="800">490 yrs (70 weeks)</text>')+
  part(2,2,arc('M 64 222 A 154 90 0 0 1 372 222','#38bdf8','3.5')+
   '<text x="218" y="122" text-anchor="middle" fill="#7dd3fc" font-size="19" font-weight="800">483 yrs (69 weeks)</text>')+
  part(1,1,arc('M 64 222 A 43 30 0 0 1 150 222','#0ea5e9','2.5','6 4')+
   '<text x="107" y="184" text-anchor="middle" fill="#bae6fd" font-size="15" font-weight="700">7 wks</text>'+
   '<text x="107" y="201" text-anchor="middle" fill="#bae6fd" font-size="14" font-weight="700">(49 yrs)</text>')+
  part(2,2,arc('M 150 222 A 111 48 0 0 1 372 222','#60a5fa','2.5','6 4')+
   '<text x="261" y="164" text-anchor="middle" fill="#bfdbfe" font-size="17" font-weight="700">62 wks (434 yrs)</text>')+
  part(3,4,arc('M 372 222 A 94 66 0 0 1 560 222','#60a5fa','3.5')+
   '<text x="466" y="146" text-anchor="middle" fill="#93c5fd" font-size="18" font-weight="800">7 yrs (1 week)</text>')+
  part(3,3,arc('M 372 222 A 47 26 0 0 1 466 222','#a855f7','2.5')+
   '<text x="419" y="244" text-anchor="middle" fill="#e9d5ff" font-size="14" font-weight="700">3½ yrs</text>')+
  part(4,4,arc('M 466 222 A 47 26 0 0 1 560 222','#a855f7','2.5')+
   '<text x="513" y="244" text-anchor="middle" fill="#e9d5ff" font-size="14" font-weight="700">3½ yrs</text>')+
  part(3,3,'<g stroke="#fde047" stroke-width="6" stroke-linecap="round" filter="url(#c70glow)"><line x1="466" y1="158" x2="466" y2="222"/><line x1="448" y1="176" x2="484" y2="176"/></g>','c70-cross')+
  '<line x1="36" y1="'+y+'" x2="604" y2="'+y+'" stroke="rgba(255,255,255,0.16)" stroke-width="6" stroke-linecap="round"/>';
 // Gold progress beam along the axis, travelling from the previous milestone to the active one.
 const fromX=prev<0||prev>=5?X[0]:X[prev];
 const toX=active<0?X[0]:(active<5?X[active]:X[4]);
 if(active>=0){
  s+='<line class="c70-progress" x1="'+X[0]+'" y1="'+y+'" x2="'+X[4]+'" y2="'+y+'" stroke="#fde68a" stroke-width="6" stroke-linecap="round" pathLength="1" data-from="'+((fromX-X[0])/(X[4]-X[0])).toFixed(4)+'" data-to="'+((toX-X[0])/(X[4]-X[0])).toFixed(4)+'"/>';
  if(active<5)s+='<circle class="c70-beam" r="7" cx="'+toX+'" cy="'+y+'" fill="#fff7cc" stroke="#fde047" stroke-width="2" data-from="'+fromX+'" data-to="'+toX+'" data-y="'+y+'" filter="url(#c70glow)"/>';
 }
 // Aftermath strip (separate, later period)
 const afterOn=active>=5;
 s+='<g class="c70-afterbox'+(afterOn?' is-hot':'')+'">'+
  '<rect x="16" y="344" width="608" height="146" rx="12" fill="rgba(45,212,191,'+(afterOn?'0.14':'0.07')+')" stroke="rgba(45,212,191,'+(afterOn?'0.85':'0.35')+')" stroke-dasharray="6 5"/>'+
  '<text x="320" y="370" text-anchor="middle" fill="#5eead4" font-size="18" font-weight="800">After the 70 Weeks · Dan 9:26–27 Aftermath</text>'+
  '<text x="320" y="390" text-anchor="middle" fill="#cbd5e1" font-size="14">A separate, later period — not part of 457 BC–AD 34</text>'+
  '</g>'+
  '<line x1="120" y1="'+ay+'" x2="520" y2="'+ay+'" stroke="#2dd4bf" stroke-width="3" stroke-dasharray="8 6" stroke-opacity="'+(afterOn?'1':'0.5')+'"/>';
 if(active>=5){
  const f=prev>=5?AX[prev-5]:AX[0];
  s+='<line class="c70-progress-after" x1="'+AX[0]+'" y1="'+ay+'" x2="'+AX[active-5]+'" y2="'+ay+'" stroke="#5eead4" stroke-width="4" stroke-linecap="round" pathLength="1" data-from="'+((f-AX[0])/(AX[1]-AX[0])).toFixed(4)+'" data-to="'+((AX[active-5]-AX[0])/(AX[1]-AX[0])).toFixed(4)+'"/>';
 }
 const labels=[
  ['457 BC','Decree','Artaxerxes'],
  ['408 BC','Jerusalem','Rebuilt'],
  ['AD 27','Messiah','Baptized'],
  ['AD 31','✝ Cross','in Midst'],
  ['AD 34','Stephen','Gospel Out'],
  ['Nov AD 66','Abomination','Warning Sign'],
  ['Aug AD 70','City & Sanctuary','Destroyed']
 ];
 CROSS70.forEach((n,i)=>{
  const on=i===active, reached=active>=0&&i<active;
  const x=i<5?X[i]:AX[i-5], cy=i<5?y:ay;
  const L=labels[i];
  const base=i<5?272:462;
  s+='<g class="c70-node'+(on?' is-active':(reached?' is-reached':''))+(n.cross?' is-cross':'')+'" data-cross-step="'+i+'" role="button" tabindex="0" aria-label="'+esc(n.date+' — '+n.l1+' '+n.l2+'. Go to stop '+(i+1))+'">'+
   '<rect class="c70-hit" x="'+(x-(i<5?43:120))+'" y="'+(cy-26)+'" width="'+(i<5?86:240)+'" height="'+(i<5?118:80)+'" rx="8" fill="transparent"/>'+
   (i<5?'<line x1="'+x+'" y1="'+(cy-14)+'" x2="'+x+'" y2="'+(base-24)+'" stroke="'+(on?'#fde047':n.col)+'" stroke-width="3"/>':'')+
   (on?'<circle class="c70-pulse" cx="'+x+'" cy="'+cy+'" r="14" fill="none" stroke="#fde047" stroke-width="3"/>':'')+
   '<circle class="c70-dot" cx="'+x+'" cy="'+cy+'" r="'+(on?13:9)+'" fill="'+n.col+'" stroke="'+(on||n.cross?'#fde047':'#ffffff')+'" stroke-width="'+(on?3.5:2.5)+'"'+(on?' filter="url(#c70glow)"':'')+'/>'+
   '<text x="'+x+'" y="'+(base)+'" text-anchor="middle" fill="'+(on?'#fde047':(n.cross?'#fde047':'#f8fafc'))+'" font-size="21" font-weight="800">'+esc(L[0])+'</text>'+
   '<text x="'+x+'" y="'+(base+21)+'" text-anchor="middle" fill="'+(on?'#fde047':(n.after?'#5eead4':(n.cross?'#fde047':'#fca5a5')))+'" font-size="15" font-weight="700">'+esc(L[1])+'</text>'+
   '<text x="'+x+'" y="'+(base+39)+'" text-anchor="middle" fill="'+(on?'#fde047':(n.after?'#5eead4':(n.cross?'#fde047':'#fca5a5')))+'" font-size="15" font-weight="700">'+esc(L[2])+'</text>'+
   '</g>';
 });
 return s+'</svg>';
}
function animateCross70(host){
 const svg=host&&host.querySelector('.c70-svg');
 if(!svg)return;
 let reduce=false;
 try{reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
 const dur=reduce?0:1100;
 const jobs=[];
 svg.querySelectorAll('.c70-progress,.c70-progress-after').forEach(l=>{
  const f=parseFloat(l.getAttribute('data-from'))||0,t=parseFloat(l.getAttribute('data-to'))||0;
  l.style.strokeDasharray='1 1';
  l.style.strokeDashoffset=String(1-(dur?f:t));
  l.style.transition='stroke-dashoffset '+dur+'ms ease-in-out';
  jobs.push(()=>{l.style.strokeDashoffset=String(1-t);});
 });
 const beam=svg.querySelector('.c70-beam');
 if(beam){
  const f=parseFloat(beam.getAttribute('data-from')),t=parseFloat(beam.getAttribute('data-to'));
  beam.setAttribute('cx',String(dur?f:t));
  beam.style.transition='cx '+dur+'ms ease-in-out';
  jobs.push(()=>{beam.setAttribute('cx',String(t));});
 }
 svg.querySelectorAll('.c70-part').forEach(g=>{
  const drawing=g.classList.contains('is-drawing')&&dur;
  g.querySelectorAll('.c70-arc').forEach(p=>{
   const dash=p.getAttribute('data-dash');
   if(dash){p.setAttribute('stroke-dasharray',dash);return;}
   p.style.strokeDasharray='1 1';
   p.style.strokeDashoffset=drawing?'1':'0';
   p.style.transition='stroke-dashoffset '+dur+'ms ease-out';
   if(drawing)jobs.push(()=>{p.style.strokeDashoffset='0';});
  });
 });
 if(jobs.length)requestAnimationFrame(()=>requestAnimationFrame(()=>jobs.forEach(fn=>fn())));
}
function cross70Mobile(active){
 const spans={1:'7 Weeks · 49 yrs · 457 BC → 408 BC',2:'62 Weeks · 434 yrs · 408 BC → AD 27 (69 weeks = 483 yrs from 457 BC)',3:'70th Week begins · first 3½ yrs',4:'Midst of the 70th Week · second 3½ yrs → AD 34 (7 yrs, 1 week)',5:'After the 70 Weeks · Dan 9:26–27 aftermath, separate from 457 BC–AD 34'};
 let s='<ol class="c70-list">';
 CROSS70.forEach((n,i)=>{
  if(spans[i])s+='<li class="c70-span'+(i===5?' c70-span-after':'')+'" aria-hidden="true"><span>'+esc(spans[i])+'</span></li>';
  if(n.cross)s+='<li class="c70-crossline" aria-hidden="true"><span class="c70-crossglyph">✝</span><span>Cross in the midst of the 70th week — “he shall cause the sacrifice and the oblation to cease” (Daniel 9:27)</span></li>';
  s+='<li><button type="button" class="c70-stop'+(i===active?' is-active':(active>=0&&i<active?' is-reached':''))+(n.cross?' is-cross':'')+(n.after?' is-after':'')+'" data-cross-step="'+i+'" style="--c:'+n.col+'"><span class="c70-dot">'+(n.cross?'✝':String(i+1))+'</span><span class="c70-txt"><b>'+esc(n.date)+'</b><span>'+esc(n.l1)+' · '+esc(n.l2)+'</span></span><span class="c70-go" aria-hidden="true">↓</span></button></li>';
 });
 return s+'</ol>';
}
function crossControlsHtml(active){
 const n=CROSS70.length;
 return '<div class="c70-controls" role="group" aria-label="Cross Timeline playback">'+
  '<button type="button" class="btn small" data-cross-ctl="prev"'+(active<=0?' disabled':'')+' aria-label="Previous milestone">⏮ Prev</button>'+
  '<button type="button" class="btn small gold c70-play" data-cross-ctl="play" aria-pressed="'+(R.crossPlaying?'true':'false')+'">'+(R.crossPlaying?'⏸ Pause':'▶ Play')+'</button>'+
  '<button type="button" class="btn small" data-cross-ctl="next"'+(active>=n-1?' disabled':'')+' aria-label="Next milestone">Next ⏭</button>'+
  '<button type="button" class="btn small ghost" data-cross-ctl="reset" aria-label="Reset timeline">↺ Reset</button>'+
  '<span class="c70-indicator" id="c70-indicator">'+(active>=0?'Step '+(active+1)+' of '+n+' · '+esc(CROSS70[active].date):'Step 0 of '+n+' · Press ▶ Play')+'</span></div>'+
  '<div class="c70-bar" aria-hidden="true"><i style="width:'+(active>=0?((active+1)/n*100).toFixed(1):0)+'%"></i></div>';
}
function crossNowHtml(active){
 const n=CROSS70.length;
 const e=active>=0?R.state.model?.entries?.[active]:null;
 const raw=e?.raw||{};
 let h='<div class="c70-now'+(active>=0&&CROSS70[active].cross?' is-cross':'')+'" id="c70-now" aria-live="polite">';
 if(active<0)h+='<div class="eyebrow">NOW SHOWING</div><p class="muted">Press ▶ Play to walk through Daniel’s 70 Weeks from the 457 BC decree to the Cross in the midst of the 70th week and the end of the 490 years in AD 34, or tap any milestone.</p>';
 else{
  h+='<div class="eyebrow">NOW SHOWING · STEP '+(active+1)+' OF '+n+(CROSS70[active].after?' · AFTER THE 70 WEEKS':'')+'</div>'+
   '<h3>'+(CROSS70[active].cross?'✝ ':'')+esc(CROSS70[active].date)+' — '+esc(e?.title||CROSS70[active].l1)+'</h3>'+
   (raw.place?'<p class="muted">📍 '+esc(raw.place)+'</p>':'')+
   (raw.verseText?'<blockquote>'+esc(raw.verseText)+'</blockquote>':'')+
   (raw.verseRef?'<p class="scripture">'+esc(raw.verseRef)+'</p>':'')+
   (raw.summary?'<p>'+esc(raw.summary)+'</p>':'')+
   (raw.mathFormula?'<div class="c70-nowmath"><b>'+esc(raw.mathBadge||'Chronology')+'</b> '+esc(raw.mathFormula)+'</div>':'')+
   '<button type="button" class="btn small ghost" data-cross-read="'+active+'">Read Full Stop Card ↓</button>';
 }
 return h+'</div>';
}
function crossTimelineHtml(){
 const active=typeof R.crossStep==='number'?R.crossStep:-1;
 return '<section class="map-panel cross-panel" id="cross-timeline" aria-labelledby="cross-title"><div class="map-toolbar"><h2 id="cross-title">✝ Daniel’s 70 Weeks Cross Timeline <span>— Tap any milestone to jump to its stop</span></h2><div class="actions"><a class="btn small globe" href="'+esc(globe('bp-daniel-70-weeks'))+'">🌐 Open Layer on 3D Globe →</a></div></div>'+
  '<div class="c70-body">'+crossControlsHtml(active)+'<div class="c70-chart">'+cross70Svg(active)+'</div>'+crossNowHtml(active)+
  '<p class="c70-note"><b>AD 31 · Cross in the midst of the 70th week:</b> “he shall confirm the covenant with many for one week: and in the midst of the week he shall cause the sacrifice and the oblation to cease” (Daniel 9:27). The 490 years run continuously from 457 BC to AD 34.</p>'+
  '<div class="c70-math"><span><b>7 Weeks</b> 49 yrs · 457 BC → 408 BC</span><span><b>62 Weeks</b> 434 yrs · 408 BC → AD 27</span><span><b>70th Week</b> 7 yrs · AD 27 → AD 31 Cross → AD 34</span><span><b>70 Weeks</b> 490 yrs · 457 BC → AD 34</span></div></div></section>';
}
function crossPaint(){
 const host=$('#cross-timeline');
 if(!host)return;
 const fresh=document.createElement('div');fresh.innerHTML=crossTimelineHtml();
 host.querySelector('.c70-body').replaceWith(fresh.querySelector('.c70-body'));
 animateCross70(host);
}
function crossMarkCard(i){
 $$('.card.c70-card-active').forEach(x=>x.classList.remove('c70-card-active'));
 const el=i>=0&&document.getElementById('entry-'+i);
 if(el)el.classList.add('c70-card-active');
}
function crossStop(){
 if(R.crossTimer){clearInterval(R.crossTimer);R.crossTimer=null;}
 R.crossPlaying=false;
}
function crossSet(i){
 R.crossPrev=typeof R.crossStep==='number'?R.crossStep:-1;
 if(i<0)R.crossPrev=-1;
 R.crossStep=i;
 crossPaint();
 crossMarkCard(i);
}
function crossGo(i){
 if(!(i>=0&&i<CROSS70.length))return;
 crossStop();
 crossSet(i);
 jump(i);
}
function crossPlay(){
 if(R.crossPlaying){crossStop();crossPaint();return;}
 let cur=typeof R.crossStep==='number'?R.crossStep:-1;
 if(cur>=CROSS70.length-1)cur=-1;
 R.crossPlaying=true;
 crossSet(cur+1);
 R.crossTimer=setInterval(()=>{
  if(R.state.id!=='bp-daniel-70-weeks'||!$('#cross-timeline')){crossStop();return;}
  const next=(typeof R.crossStep==='number'?R.crossStep:-1)+1;
  if(next>=CROSS70.length){crossStop();crossPaint();return;}
  crossSet(next);
 },4200);
}
function crossCtl(a){
 const cur=typeof R.crossStep==='number'?R.crossStep:-1;
 if(a==='play'){crossPlay();return;}
 crossStop();
 if(a==='reset'){crossSet(-1);return;}
 if(a==='next'){crossSet(Math.min(CROSS70.length-1,cur+1));return;}
 if(a==='prev'){crossSet(Math.max(0,cur<0?0:cur-1));return;}
}

/* ---------- 2D map ---------- */
function color(c,fallback='#e2b857'){return typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c)?c:fallback;}
function mapHtml(m){
 if(R.state.id==='bp-daniel-70-weeks')return crossTimelineHtml();
 if(!m.pins.length&&!m.shapes.length&&!m.lines.length)return '';
 return '<section class="map-panel" id="map-panel"><div class="map-toolbar"><h2>🗺️ Interactive 2D Layer Map <span>— Click any pin to inspect or jump to 3D</span></h2><div class="actions">'+basemapHtml()+'<button type="button" class="btn small" id="map-fullscreen" aria-pressed="false" aria-label="Open map full screen"><span aria-hidden="true">⛶</span> Full Screen</button><button type="button" class="btn small" id="toggle-map" aria-expanded="'+(!R.mapHidden)+'">'+(R.mapHidden?'Show 2D Map':'Hide 2D Map')+'</button><a class="btn small globe" href="'+esc(bibleCardGlobe(R.state.id,m))+'">🌐 Open Layer on 3D Globe →</a></div></div><div id="map-body" '+(R.mapHidden?'hidden':'')+'><div class="map-stage map-tiled" id="map-stage"><div id="map-tiles" class="map-tiles"></div><div id="map-svg"></div><div class="map-controls"><button type="button" data-zoom="in" aria-label="Zoom in">+</button><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="reset" aria-label="Reset map">↺</button></div></div><div id="pin-popover" class="pin-popover" hidden role="dialog" aria-label="Selected location"></div><div class="map-legend"><span><i class="legend-pin"></i>'+m.pins.length+' locations</span>'+(m.lines.length?'<span><i class="legend-line"></i>Routes and connections</span>':'')+(m.shapes.length?'<span><i class="legend-area"></i>Territories</span>':'')+'<span class="muted">Use + and − to zoom; drag to pan.</span><span id="map-attribution" class="map-attribution"></span></div></div></section>';
}
function initialBounds(m){
 let pts=m.pins.map(p=>[p.lat,p.lon]);
 if(!pts.length){for(const s of [...m.shapes,...m.lines])for(const p of s.pts)pts.push(p);}
 if(!pts.length)return {south:-60,north:80,west:-180,east:180};
 // Include geometry when it is reasonably local; pins define the main study area.
 let lats=pts.map(p=>p[0]),lons=pts.map(p=>p[1]);
 let south=Math.min(...lats),north=Math.max(...lats),west=Math.min(...lons),east=Math.max(...lons);
 if(m.pins.length<4){
   for(const s of [...m.shapes,...m.lines])for(const p of s.pts){south=Math.min(south,p[0]);north=Math.max(north,p[0]);west=Math.min(west,p[1]);east=Math.max(east,p[1]);}
 }
 return {south,north,west,east};
}
/* ---------- Tiled Website View map ---------- */
const mapEsri=name=>'https://server.arcgisonline.com/ArcGIS/rest/services/'+name+'/MapServer/tile/{z}/{y}/{x}';
const BASEMAPS={
 aerial:{label:'Aerial / Satellite',credit:'Esri, Maxar, Earthstar Geographics',layers:[{url:mapEsri('World_Imagery'),max:19}],fallback:[{url:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2021_3857/default/g/{z}/{y}/{x}.jpg',max:14}],fallbackCredit:'EOX Sentinel-2'},
 street:{label:'Street / Map',credit:'© OpenStreetMap contributors',layers:[{url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',max:19}],fallback:[{url:mapEsri('World_Street_Map'),max:19}],fallbackCredit:'Esri, HERE, Garmin, © OpenStreetMap contributors'},
 topo:{label:'Topographic / Terrain',credit:'Esri, USGS, NOAA',layers:[{url:mapEsri('World_Topo_Map'),max:19}],fallback:[{url:'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',max:17}],fallbackCredit:'© OpenStreetMap contributors, SRTM, OpenTopoMap'},
 dark:{label:'Dark Atlas',credit:'Esri, HERE, Garmin, © OpenStreetMap contributors',layers:[{url:mapEsri('Canvas/World_Dark_Gray_Base'),max:16},{url:mapEsri('Canvas/World_Dark_Gray_Reference'),max:16,opacity:.9}],fallback:[{url:mapEsri('World_Street_Map'),max:19,cls:'map-dark-detail'}],fallbackCredit:'Esri, HERE, Garmin, © OpenStreetMap contributors'}
};
R.basemap='dark';
try{const saved=localStorage.getItem('gbh-basemap');if(saved&&Object.prototype.hasOwnProperty.call(BASEMAPS,saved))R.basemap=saved;}catch(e){}
let tiledMap=null,leafletPromise=null,fullscreenPanel=null,fullscreenNative=false,fullscreenScroll=0;

function basemapHtml(){
 return '<div class="basemap-switcher" role="group" aria-label="Base Map"><span class="basemap-title">Base Map</span><div class="basemap-options">'+
 Object.entries(BASEMAPS).map(([id,b])=>'<button type="button" data-basemap="'+id+'" aria-pressed="'+(R.basemap===id)+'">'+esc(b.label)+'</button>').join('')+
 '</div></div>';
}
function loadMapAsset(tag,attrs){
 return new Promise((resolve,reject)=>{
   const el=document.createElement(tag);
   Object.assign(el,attrs);
   el.onload=()=>resolve();
   el.onerror=()=>{el.remove();reject(new Error('Map library unavailable'));};
   document.head.appendChild(el);
 });
}
function loadLeaflet(){
 if(!leafletPromise){
   const shared=document.querySelector('.gs-web-app-shell')?.getAttribute('data-gs-shared-base')||'';
   const moduleBase=shared.replace(/\/?shared\/?$/,'');
   const vendor=moduleBase&&moduleBase!==shared?moduleBase+'/vendor/leaflet/':'/bible-reader/vendor/';
   leafletPromise=Promise.all([
     loadMapAsset('link',{rel:'stylesheet',href:versioned(vendor+'leaflet.css')}),
     loadMapAsset('script',{src:versioned(vendor+'leaflet.js')})
   ]).then(()=>Boolean(window.L&&window.L.map)).catch(()=>false);
 }
 return leafletPromise;
}
const clampLat=v=>Math.max(-85.05112878,Math.min(85.05112878,Number(v)));

function disposeTiledMap(){
 closeMapFullscreen(false);
 if(!tiledMap)return;
 const ctx=tiledMap;tiledMap=null;
 if(ctx.observer)ctx.observer.disconnect();
 if(ctx.frame)cancelAnimationFrame(ctx.frame);
 try{ctx.map.remove();}catch(e){}
}
function fitTiledMap(ctx){
 const b=initialBounds(ctx.state.model),map=ctx.map;
 const W=Math.max(1,ctx.stage.clientWidth),H=Math.max(1,ctx.stage.clientHeight);
 const mobile=window.innerWidth<=700;
 let south=clampLat(b.south),north=clampLat(b.north),west=Number(b.west),east=Number(b.east);
 const midLat=(south+north)/2,midLon=(west+east)/2;
 const cos=Math.max(.25,Math.cos(midLat*Math.PI/180));
 const minX=(mobile?1.2:1.8)/cos,minY=.9;
 if(east-west<minX){west=midLon-minX/2;east=midLon+minX/2;}
 if(north-south<minY){south=clampLat(midLat-minY/2);north=clampLat(midLat+minY/2);}
 const crs=L.CRS.EPSG3857;
 const nw=crs.latLngToPoint(L.latLng(north,west),0),se=crs.latLngToPoint(L.latLng(south,east),0);
 const dx=Math.max(se.x-nw.x,.000001),dy=Math.max(se.y-nw.y,.000001);
 const scale=Math.min(Math.max(40,W-(mobile?64:110))/dx,Math.max(40,H-90)/dy);
 const z=Math.max(0,Math.min(16,Math.log2(scale)));
 const center=crs.pointToLatLng(L.point((nw.x+se.x)/2,(nw.y+se.y)/2),0);
 ctx.state.bounds=b;
 ctx.state.zoomed=false;
 map.setView(center,z,{animate:false});
 saveTiledView(ctx);
}
function saveTiledView(ctx){
 const c=ctx.map.getCenter();
 ctx.state.tileView={center:[c.lat,c.lng],zoom:ctx.map.getZoom()};
}
function desiredBasemap(ctx){
 return R.basemap==='dark'&&ctx.map.getZoom()>=16.5?'dark-detail':R.basemap;
}
function applyBasemap(ctx,force=false){
 if(!ctx||!ctx.map._loaded)return;
 const key=desiredBasemap(ctx);
 if(!force&&ctx.baseKey===key)return;
 ctx.baseKey=key;
 const b=BASEMAPS[R.basemap];
 const old=ctx.layers||[];
 ctx.layers=[];
 old.forEach(l=>ctx.map.removeLayer(l));
 const credit=$('#map-attribution');
 const attach=(defs,attribution,canFallback)=>{
   let errors=0,switched=false;
   if(credit)credit.textContent='Map: '+attribution;
   defs.forEach((d,index)=>{
     const layer=L.tileLayer(d.url,{
       maxZoom:19,maxNativeZoom:d.max,noWrap:true,keepBuffer:2,
       updateWhenIdle:false,opacity:d.opacity==null?1:d.opacity,
       className:d.cls||'',referrerPolicy:'strict-origin-when-cross-origin'
     });
     if(canFallback&&index===0)layer.on('tileerror',()=>{
       errors++;
       if(switched||errors<3||tiledMap!==ctx||ctx.baseKey!==key||!ctx.layers.includes(layer))return;
       switched=true;
       ctx.layers.forEach(l=>ctx.map.removeLayer(l));
       ctx.layers=[];
       attach(b.fallback,b.fallbackCredit,false);
     });
     ctx.layers.push(layer);
     layer.addTo(ctx.map);
   });
 };
 if(key==='dark-detail'){
   // The dark atlas tiles end at zoom 16; use detailed street tiles with a dark palette beyond it.
   attach([{url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',max:19,cls:'map-dark-detail'}],'© OpenStreetMap contributors',true);
 }else attach(b.layers,b.credit,true);
 ctx.stage.dataset.mapBasemap=R.basemap;
}
R.presentationMaps={basemaps:BASEMAPS,load:()=>loadLeaflet(),choose:id=>{
 if(!R.mapHidden){chooseBasemap(id);return;}
 R.basemap=id;
 try{localStorage.setItem('gbh-basemap',id);}catch(e){}
 $$('[data-basemap]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.basemap===id)));
}};
function chooseBasemap(id){
 if(!Object.prototype.hasOwnProperty.call(BASEMAPS,id))return;
 R.basemap=id;
 try{localStorage.setItem('gbh-basemap',id);}catch(e){}
 $$('[data-basemap]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.basemap===id)));
 if(R.mapHidden){showMapBody();return;}
 if(tiledMap&&tiledMap.stage===$('#map-stage'))applyBasemap(tiledMap);
 else drawMap(false);
}
function showMapBody(){
 R.mapHidden=false;
 const body=$('#map-body'),button=$('#toggle-map');
 if(body)body.hidden=false;
 if(button){button.textContent='Hide 2D Map';button.setAttribute('aria-expanded','true');}
 drawMap(false);
}
function scheduleMapPaint(ctx){
 if(ctx.frame)return;
 ctx.frame=requestAnimationFrame(()=>{ctx.frame=0;paintTiledMap(ctx);});
}
function paintTiledMap(ctx){
 if(!ctx||tiledMap!==ctx||ctx.state!==R.state||!ctx.stage.isConnected||R.mapHidden)return;
 const m=ctx.state.model,map=ctx.map,stage=ctx.stage;
 if(!m||!map._loaded)return;
 const W=stage.clientWidth,H=stage.clientHeight;
 if(!W||!H)return;
 const mobile=window.innerWidth<=700;
 const z=map.getZoom(),center=map.getCenter();
 // Use the same pixel origin and pane offset as the tile layer, without rounding each point.
 const pane=map.containerPointToLayerPoint([0,0]);
 const origin=map.getPixelOrigin();
 const ox=origin.x+pane.x,oy=origin.y+pane.y;
 const crs=L.CRS.EPSG3857;
 const project=(lat,lon)=>crs.latLngToPoint(L.latLng(clampLat(lat),Number(lon)),z);
 const X=lon=>project(0,lon).x-ox;
 const Y=lat=>project(lat,0).y-oy;
 R.state.project={X,Y,W,H,midLat:center.lat,midLon:center.lng,zoom:z};
 saveTiledView(ctx);
 applyBasemap(ctx);
 const path=(pts,close)=>{
   let out='';
   for(let i=0;i<pts.length;i++){
     const p=project(pts[i][0],pts[i][1]);
     out+=(i?'L':'M')+(p.x-ox).toFixed(1)+','+(p.y-oy).toFixed(1);
   }
   return out+(close?'Z':'');
 };
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="group" aria-label="Interactive 2D map of '+esc(R.catalog.layers[R.state.id].name)+'">';
 // Fade territory fills at close zoom so overlapping regions do not hide the ground.
 const startFill=R.basemap==='aerial'?.12:.22;
 const endFill=R.basemap==='aerial'?.015:.025;
 const fade=Math.max(0,Math.min(1,(z-9)/6));
 const territoryFill=(startFill+(endFill-startFill)*fade).toFixed(3);
 for(const sh of m.shapes)s+='<path class="map-territory" d="'+path(sh.pts,true)+'" fill="'+color(sh.color)+'" fill-opacity="'+territoryFill+'" stroke="'+color(sh.color)+'" stroke-opacity=".9" stroke-width="1.6" vector-effect="non-scaling-stroke"/>';
 for(const ln of m.lines)s+='<path class="map-route" d="'+path(ln.pts,false)+'" fill="none" stroke="'+color(ln.color,'#e2b857')+'" stroke-width="2.4" stroke-dasharray="6 4" opacity=".95" vector-effect="non-scaling-stroke"><title>'+esc(ln.name)+'</title></path>';
 if(R.basemap==='dark'&&z<7){
   const regions=[[20,34,'MEDITERRANEAN SEA'],[34,39,'ASIA MINOR'],[44,24,'ARABIA'],[29,27,'EGYPT'],[43,34,'MESOPOTAMIA'],[35.2,32.2,'HOLY LAND'],[3,48,'EUROPE'],[20,5,'AFRICA'],[80,35,'ASIA'],[-100,40,'NORTH AMERICA'],[-60,-15,'SOUTH AMERICA'],[134,-25,'AUSTRALIA'],[25,38.5,'AEGEAN SEA'],[38,21,'RED SEA'],[51,27,'PERSIAN GULF']];
   for(const [lon,lat,name] of regions){const x=X(lon),y=Y(lat);if(x>30&&x<W-30&&y>20&&y<H-20)s+='<text class="region-label" x="'+x+'" y="'+y+'" text-anchor="middle">'+name+'</text>';}
 }
 let visible=[];
 for(let i=0;i<m.pins.length;i++){
   const p=m.pins[i],pt=project(p.lat,p.lon),x=pt.x-ox,y=pt.y-oy;
   if(x>=-15&&x<=W+15&&y>=-15&&y<=H+15)visible.push({p,i,x,y});
 }
 if(visible.length>350){
   const cells=new Set();
   visible=visible.filter(o=>{if(o.i===R.state.selected)return true;const k=Math.floor(o.x/18)+':'+Math.floor(o.y/18);if(cells.has(k))return false;cells.add(k);return true;});
 }
 const occupied=[];
 const radius=mobile?9:(m.pins.length>80?8:12);
 visible.sort((a,b)=>(a.i===R.state.selected?1:0)-(b.i===R.state.selected?1:0));
 for(const o of visible){
   const {p,i,x,y}=o,sel=i===R.state.selected;
   const r=sel?radius+3:radius;
   let lab='';
   const name=clean(p.title).replace(/^\d+\.\s*/,'').split(' — ')[0];
   const shortName=name.length>25?name.slice(0,23)+'…':name;
   if(sel||m.pins.length<=40||R.state.zoomed){
     const width=shortName.length*(mobile?5.5:6.5);
     let lx=x+r+5,anchor='start';
     if(lx+width>W-5){lx=x-r-5;anchor='end';}
     const box=[anchor==='start'?lx:lx-width,y-9,width,16];
     const hit=occupied.some(a=>box[0]<a[0]+a[2]&&box[0]+box[2]>a[0]&&box[1]<a[1]+a[3]&&box[1]+box[3]>a[1]);
     if(!hit||sel){occupied.push(box);lab='<text class="pin-label" x="'+lx.toFixed(1)+'" y="'+(y+4).toFixed(1)+'" text-anchor="'+anchor+'">'+esc(shortName)+'</text>';}
   }
   s+='<g class="map-pin '+(sel?'selected':'')+'" data-pin="'+i+'" role="button" tabindex="0" aria-label="'+esc((i+1)+'. '+p.title+(p.date?', '+p.date:''))+'"><title>'+esc(p.title)+'</title>'+(sel?'<circle class="pin-ring" cx="'+x+'" cy="'+y+'" r="'+(r+8)+'"/>':'')+'<circle class="pin-dot" cx="'+x+'" cy="'+y+'" r="'+r+'"/><text class="pin-number" x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle" style="font-size:'+(i>=99?8:mobile?9:11)+'px">'+(i+1)+'</text>'+lab+'</g>';
 }
 if(R.state.studyStep&&valid(R.state.studyStep.lat,R.state.studyStep.lon)){
   const step=R.state.studyStep,pt=project(Number(step.lat),Number(step.lon)),x=pt.x-ox,y=pt.y-oy;
   s+='<circle class="gs-study-step-ring" cx="'+x+'" cy="'+y+'" r="'+(radius+9)+'" fill="none" stroke="#fde047" stroke-width="4" pointer-events="none"/>';
 }
 s+='</svg>';
 const host=$('#map-svg'),active=document.activeElement;
 const focused=active&&host.contains(active)&&active.matches('[data-pin]')?active.dataset.pin:null;
 host.innerHTML=s;
 if(focused!=null){const el=host.querySelector('[data-pin="'+focused+'"]');if(el)el.focus({preventScroll:true});}
 if(R.state.selected!=null){
   const pop=$('#pin-popover');
   if(pop&&!pop.hidden&&pop.dataset.pinIndex===String(R.state.selected))positionPopover(R.state.selected);
   else showPopover(R.state.selected);
 }
}
function resizeTiledMap(ctx=tiledMap){
 if(!ctx||ctx!==tiledMap||!ctx.stage.isConnected||R.mapHidden)return;
 const W=ctx.stage.clientWidth,H=ctx.stage.clientHeight;
 if(!W||!H)return;
 if(W!==ctx.W||H!==ctx.H){
   const saved=ctx.state.tileView;
   ctx.W=W;ctx.H=H;
   ctx.map.invalidateSize({animate:false,pan:false});
   if(!ctx.state.zoomed)fitTiledMap(ctx);
   else if(saved)ctx.map.setView(saved.center,saved.zoom,{animate:false});
 }
 paintTiledMap(ctx);
}
async function drawMap(reset=true){
 const st=R.state,m=st.model,stage=$('#map-stage');
 if(!m||!stage)return;
 if(reset)st.mapReset=true;
 if(R.mapHidden)return;
 const ok=await loadLeaflet();
 if(st!==R.state||stage!==$('#map-stage')||R.mapHidden)return;
 if(!ok){
   stage.classList.add('map-fallback');
   return drawLegacyMap(reset);
 }
 if(tiledMap&&(tiledMap.stage!==stage||tiledMap.state!==st))disposeTiledMap();
 if(!tiledMap){
   const host=$('#map-tiles');
   stage.classList.add('map-tiled');
   const map=L.map(host,{
     zoomControl:false,attributionControl:false,minZoom:0,maxZoom:19,
     zoomSnap:0,zoomDelta:1,zoomAnimation:false,fadeAnimation:false,
     markerZoomAnimation:false,scrollWheelZoom:false,doubleClickZoom:true,
     touchZoom:true,dragging:true,keyboard:true,worldCopyJump:false,
     maxBounds:[[-85.0511,-180],[85.0511,180]],maxBoundsViscosity:.7
   });
   const ctx={map,stage,state:st,W:stage.clientWidth,H:stage.clientHeight,layers:[],frame:0,baseKey:''};
   tiledMap=ctx;
   if(!st.mapReset&&st.tileView)map.setView(st.tileView.center,st.tileView.zoom,{animate:false});
   else fitTiledMap(ctx);
   st.mapReset=false;
   map.on('move zoom moveend zoomend',()=>scheduleMapPaint(ctx));
   map.on('dragstart',()=>{st.zoomed=true;});
   map.on('dblclick',()=>{st.zoomed=true;});
   host.addEventListener('touchstart',ev=>{if(ev.touches.length>1)st.zoomed=true;},{passive:true});
   host.addEventListener('keydown',ev=>{
     if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','='].includes(ev.key))st.zoomed=true;
   });
   // Normal page scrolling remains available; fullscreen and Ctrl/trackpad pinch zoom the map.
   stage.addEventListener('wheel',ev=>{
     if(tiledMap!==ctx)return;
     if(!fullscreenPanel&&!ev.ctrlKey&&!ev.metaKey)return;
     ev.preventDefault();
     const now=performance.now();
     if(now-(ctx.lastWheel||0)<100)return;
     ctx.lastWheel=now;
     const rect=stage.getBoundingClientRect();
     const point=L.point(ev.clientX-rect.left,ev.clientY-rect.top);
     const delta=ev.deltaY<0?1:ev.deltaY>0?-1:0;
     if(!delta)return;
     const target=Math.max(0,Math.min(19,map.getZoom()+delta));
     const anchor=map.containerPointToLatLng(point);
     const world=map.project(anchor,target);
     const center=map.unproject(world.subtract(point).add(map.getSize().divideBy(2)),target);
     st.zoomed=true;
     map.setView(center,target,{animate:false});
   },{passive:false});
   // Preserve route names on hover while allowing the underlying map to receive drags.
   host.addEventListener('mousemove',ev=>{
     const routes=$$('#map-svg .map-route');
     let name='';
     if(routes.length&&st.model.lines.length){
       const rect=stage.getBoundingClientRect(),pt=new DOMPoint(ev.clientX-rect.left,ev.clientY-rect.top);
       for(let i=routes.length-1;i>=0;i--){
         const route=routes[i];
         try{
           if(route.isPointInStroke(pt)){name=route.querySelector('title')?.textContent||'';break;}
         }catch(e){break;}
       }
     }
     if(host.title!==name)host.title=name;
   });
   if(window.ResizeObserver){
     ctx.observer=new ResizeObserver(()=>resizeTiledMap(ctx));
     ctx.observer.observe(stage);
   }
   applyBasemap(ctx,true);
 }else{
   const ctx=tiledMap;
   if(st.mapReset){
     ctx.map.invalidateSize({animate:false,pan:false});
     ctx.W=stage.clientWidth;ctx.H=stage.clientHeight;
     fitTiledMap(ctx);
     st.mapReset=false;
   }
 }
 resizeTiledMap(tiledMap);
 applyBibleStudyStep();
}

/* ---------- Full-screen map ---------- */
function nativeFullscreen(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function exitNativeFullscreen(){
 try{
   const fn=document.exitFullscreen||document.webkitExitFullscreen;
   if(fn&&nativeFullscreen()){const p=fn.call(document);if(p&&p.catch)p.catch(()=>{});}
 }catch(e){}
}
function updateFullscreenButton(panel){
 if(!panel)return;
 const b=panel.querySelector('#map-fullscreen');
 if(!b)return;
 const on=fullscreenPanel===panel;
 b.innerHTML=on?'<span aria-hidden="true">✕</span> Exit Full Screen':'<span aria-hidden="true">⛶</span> Full Screen';
 b.setAttribute('aria-pressed',String(on));
 b.setAttribute('aria-label',on?'Exit full-screen map':'Open map full screen');
}
function openMapFullscreen(){
 const panel=$('#map-panel');
 if(!panel||fullscreenPanel)return;
 fullscreenScroll=window.scrollY;
 fullscreenPanel=panel;fullscreenNative=false;
 panel.classList.add('map-fullscreen');
 panel.setAttribute('role','dialog');
 panel.setAttribute('aria-modal','true');
 panel.setAttribute('aria-label','Interactive 2D Layer Map');
 document.documentElement.classList.add('map-fullscreen-lock');
 updateFullscreenButton(panel);
 if(R.mapHidden)showMapBody();
 else resizeTiledMap();
 const req=panel.requestFullscreen||panel.webkitRequestFullscreen;
 if(req){
   try{
     const p=req.call(panel,{navigationUI:'hide'});
     if(p&&typeof p.then==='function')p.then(()=>{
       if(fullscreenPanel!==panel&&nativeFullscreen()===panel)exitNativeFullscreen();
       else resizeTiledMap();
     }).catch(()=>resizeTiledMap());
   }catch(e){resizeTiledMap();}
 }
 $('#map-fullscreen')?.focus({preventScroll:true});
 requestAnimationFrame(()=>{resizeTiledMap();if(!tiledMap)drawMap(false);});
}
function closeMapFullscreen(restoreFocus=true){
 if(!fullscreenPanel)return;
 const panel=fullscreenPanel;
 fullscreenPanel=null;fullscreenNative=false;
 panel.classList.remove('map-fullscreen');
 panel.removeAttribute('role');panel.removeAttribute('aria-modal');panel.removeAttribute('aria-label');
 document.documentElement.classList.remove('map-fullscreen-lock');
 updateFullscreenButton(panel);
 if(nativeFullscreen()===panel)exitNativeFullscreen();
 if(panel.isConnected){
   resizeTiledMap();
   if(!tiledMap)drawMap(false);
 }
 if(restoreFocus){
   window.scrollTo({top:fullscreenScroll,behavior:'instant'});
   panel.querySelector('#map-fullscreen')?.focus({preventScroll:true});
 }
 requestAnimationFrame(()=>resizeTiledMap());
}
function onMapFullscreenChange(){
 const el=nativeFullscreen();
 if(fullscreenPanel&&el===fullscreenPanel)fullscreenNative=true;
 else if(fullscreenPanel&&fullscreenNative&&!el)closeMapFullscreen(true);
 resizeTiledMap();
}
document.addEventListener('fullscreenchange',onMapFullscreenChange);
document.addEventListener('webkitfullscreenchange',onMapFullscreenChange);
document.addEventListener('keydown',ev=>{
 if(!fullscreenPanel)return;
 if(ev.key==='Escape'||ev.key==='Esc'){
   ev.preventDefault();ev.stopImmediatePropagation();
   closeMapFullscreen(true);
 }else if(ev.key==='Tab'){
   const items=$$('a[href],button:not([disabled]),input,select,textarea,[tabindex="0"]',fullscreenPanel).filter(el=>el.getClientRects().length);
   if(!items.length)return;
   const first=items[0],last=items[items.length-1];
   if(ev.shiftKey&&(document.activeElement===first||!fullscreenPanel.contains(document.activeElement))){ev.preventDefault();last.focus();}
   else if(!ev.shiftKey&&(document.activeElement===last||!fullscreenPanel.contains(document.activeElement))){ev.preventDefault();first.focus();}
 }
},true);

async function drawLegacyMap(reset=true){
 const m=R.state.model,stage=$('#map-stage');
 if(!m||!stage||R.mapHidden)return;
 const token=R.state.token;
 let world;
 try{
   world=await get('/bible-reader/data/world.json');
   for(const land of world)if(land.d&&!land.r){
     land.r=land.d.map(a=>{const pts=[];let x=0,y=0;for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];pts.push([x/100,y/100]);}return pts;});
   }
 }catch(e){world=[];}
 if(token!==R.state.token||stage!==$('#map-stage'))return;
 const mobile=window.innerWidth<=700;
 const W=Math.max(280,Math.round(stage.clientWidth||1000));
 const H=mobile?390:480;
 if(reset||!R.state.bounds)R.state.bounds=initialBounds(m);
 const b=R.state.bounds;
 const midLat=(b.south+b.north)/2,midLon=(b.west+b.east)/2;
 const cos=Math.max(.25,Math.cos(midLat*Math.PI/180));
 let spanX=Math.max((b.east-b.west)*cos,mobile?1.2:1.8);
 let spanY=Math.max(b.north-b.south,.9);
 const scale=Math.min((W-90)/spanX,(H-90)/spanY);
 const X=lon=>W/2+(lon-midLon)*cos*scale;
 const Y=lat=>H/2-(lat-midLat)*scale;
 R.state.project={X,Y,W,H,scale,cos,midLat,midLon};
 const path=(pts,close)=>pts.map((p,i)=>(i?'L':'M')+X(p[1]).toFixed(1)+','+Y(p[0]).toFixed(1)).join('')+(close?'Z':'');
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="group" aria-label="Interactive 2D map of '+esc(R.catalog.layers[R.state.id].name)+'"><defs><pattern id="sea" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".7" fill="#263b59" opacity=".45"/></pattern></defs><rect width="'+W+'" height="'+H+'" fill="#0a1528"/><rect width="'+W+'" height="'+H+'" fill="url(#sea)"/>';
 const west=midLon-W/2/(cos*scale),east=midLon+W/2/(cos*scale),north=midLat+H/2/scale,south=midLat-H/2/scale;
 for(const land of world){
   const bb=land.b;
   if(bb[2]<west||bb[0]>east||bb[3]<south||bb[1]>north)continue;
   s+='<path d="'+land.r.map(r=>r.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('')+'Z').join('')+'" fill="'+(land.lake?'#0a1528':'#20304a')+'" fill-rule="evenodd" stroke="#536783" stroke-width=".8" vector-effect="non-scaling-stroke"/>';
 }
 function step(span){const raw=span/5;const pow=Math.pow(10,Math.floor(Math.log10(raw)));const n=raw/pow;return (n<1.5?1:n<3.5?2:n<7.5?5:10)*pow;}
 const dx=step(east-west),dy=step(north-south);
 for(let x=Math.ceil(west/dx)*dx;x<=east;x+=dx){const xx=X(x);s+='<line class="gridline" x1="'+xx+'" x2="'+xx+'" y1="0" y2="'+H+'"/><text class="gridtext" x="'+(xx+3)+'" y="'+(H-7)+'">'+Number(x.toFixed(2))+'° '+(x<0?'W':'E')+'</text>';}
 for(let y=Math.ceil(south/dy)*dy;y<=north;y+=dy){const yy=Y(y);s+='<line class="gridline" y1="'+yy+'" y2="'+yy+'" x1="0" x2="'+W+'"/><text class="gridtext" x="5" y="'+(yy-4)+'">'+Number(y.toFixed(2))+'° '+(y<0?'S':'N')+'</text>';}
 const regions=[[20,34,'MEDITERRANEAN SEA'],[34,39,'ASIA MINOR'],[44,24,'ARABIA'],[29,27,'EGYPT'],[43,34,'MESOPOTAMIA'],[35.2,32.2,'HOLY LAND'],[3,48,'EUROPE'],[20,5,'AFRICA'],[80,35,'ASIA'],[-100,40,'NORTH AMERICA'],[-60,-15,'SOUTH AMERICA'],[134,-25,'AUSTRALIA'],[25,38.5,'AEGEAN SEA'],[38,21,'RED SEA'],[51,27,'PERSIAN GULF']];
 for(const [lon,lat,name] of regions){const x=X(lon),y=Y(lat);if(x>30&&x<W-30&&y>20&&y<H-20)s+='<text class="region-label" x="'+x+'" y="'+y+'" text-anchor="middle">'+name+'</text>';}
 for(const sh of m.shapes)s+='<path d="'+path(sh.pts,true)+'" fill="'+color(sh.color)+'" fill-opacity=".22" stroke="'+color(sh.color)+'" stroke-opacity=".75" stroke-width="1.2" vector-effect="non-scaling-stroke"/>';
 for(const ln of m.lines)s+='<path d="'+path(ln.pts,false)+'" fill="none" stroke="'+color(ln.color,'#e2b857')+'" stroke-width="2" stroke-dasharray="6 4" opacity=".9" vector-effect="non-scaling-stroke"><title>'+esc(ln.name)+'</title></path>';
 // Keep very large gazetteers responsive while retaining every selected or visible pin.
 let visible=m.pins.map((p,i)=>({p,i,x:X(p.lon),y:Y(p.lat)})).filter(o=>o.x>=-15&&o.x<=W+15&&o.y>=-15&&o.y<=H+15);
 if(visible.length>350){
   const cells=new Set();
   visible=visible.filter(o=>{if(o.i===R.state.selected)return true;const k=Math.floor(o.x/18)+':'+Math.floor(o.y/18);if(cells.has(k))return false;cells.add(k);return true;});
 }
 const occupied=[];
 const radius=mobile?9:(m.pins.length>80?8:12);
 // Draw selected pin last so it remains on top.
 visible.sort((a,b)=>(a.i===R.state.selected?1:0)-(b.i===R.state.selected?1:0));
 for(const o of visible){
   const {p,i,x,y}=o,sel=i===R.state.selected;
   const r=sel?radius+3:radius;
   let lab='';
   const name=clean(p.title).replace(/^\d+\.\s*/,'').split(' — ')[0];
   const shortName=name.length>25?name.slice(0,23)+'…':name;
   if(sel||m.pins.length<=40||R.state.zoomed){
     const width=shortName.length*(mobile?5.5:6.5);
     let lx=x+r+5,anchor='start';
     if(lx+width>W-5){lx=x-r-5;anchor='end';}
     const box=[anchor==='start'?lx:lx-width,y-9,width,16];
     const hit=occupied.some(a=>box[0]<a[0]+a[2]&&box[0]+box[2]>a[0]&&box[1]<a[1]+a[3]&&box[1]+box[3]>a[1]);
     if(!hit||sel){occupied.push(box);lab='<text class="pin-label" x="'+lx.toFixed(1)+'" y="'+(y+4).toFixed(1)+'" text-anchor="'+anchor+'">'+esc(shortName)+'</text>';}
   }
   s+='<g class="map-pin '+(sel?'selected':'')+'" data-pin="'+i+'" role="button" tabindex="0" aria-label="'+esc((i+1)+'. '+p.title+(p.date?', '+p.date:''))+'"><title>'+esc(p.title)+'</title>'+(sel?'<circle class="pin-ring" cx="'+x+'" cy="'+y+'" r="'+(r+8)+'"/>':'')+'<circle class="pin-dot" cx="'+x+'" cy="'+y+'" r="'+r+'"/><text class="pin-number" x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle" style="font-size:'+(i>=99?8:mobile?9:11)+'px">'+(i+1)+'</text>'+lab+'</g>';
 }
 s+='</svg>';
 $('#map-svg').innerHTML=s;
 if(R.state.selected!=null)showPopover(R.state.selected);
}
function showPopover(i){
 const m=R.state.model,p=m?.pins[i],box=$('#pin-popover');
 if(!p||!box)return;
 R.state.selected=i;
 box.innerHTML='<button type="button" class="pop-close" aria-label="Close location preview">×</button><div class="pop-content">'+(p.image?img(p.image.src,p.title,'pop-image'):'')+'<div><div class="eyebrow">SELECTED LOCATION'+(p.date?' · '+esc(p.date):'')+'</div><h3>'+esc((i+1)+'. '+p.title)+'</h3></div></div>'+(p.desc?'<p>'+esc(short(p.desc,210))+'</p>':'')+'<div class="actions"><button type="button" class="btn small gold" data-read="'+p.entry+'">Read Full Card ↓</button>'+globeButton(p,'🌐 Fly Here on 3D Globe','btn small globe')+biblePresentationHtml(R.state.id,p.title,Number.isInteger(p.entry)?p.entry:undefined)+'</div>';
 box.hidden=false;
 box.dataset.pinIndex=String(i);
 positionPopover(i);
}
function positionPopover(i){
 const p=R.state.model?.pins[i],box=$('#pin-popover');
 if(!p||!box)return;
 const stage=$('#map-stage'),pr=R.state.project;
 if(!stage||!pr)return;
 if(window.innerWidth<=700){box.style.left='';box.style.top='';return;}
 const x=pr.X(p.lon),y=pr.Y(p.lat),bw=box.offsetWidth,bh=box.offsetHeight;
 let left=x+24;if(left+bw>pr.W-12)left=x-bw-24;
 left=Math.max(12,Math.min(left,pr.W-bw-12));
 const top=Math.max(12,Math.min(y-bh/2,pr.H-bh-12));
 const panel=box.offsetParent||$('#map-panel');
 const offset=stage.getBoundingClientRect().top-panel.getBoundingClientRect().top-panel.clientTop;
 const offsetX=stage.getBoundingClientRect().left-panel.getBoundingClientRect().left-panel.clientLeft;
 box.style.left=(left+offsetX)+'px';box.style.top=(top+offset)+'px';
}
function selectPin(i){
 R.state.selected=i;
 drawMap(false);
}
function jump(i){
 const m=R.state.model;if(!m)return;
 if(fullscreenPanel)closeMapFullscreen(false);
 if(m.onJump)m.onJump(i);
 if(!document.getElementById('entry-'+i)){
   R.state.filter='';R.state.limit=Math.max(R.state.limit||60,i+1);
   const f=$('#entry-filter');if(f)f.value='';
   renderEntries();
 }
 const el=document.getElementById('entry-'+i);
 if(el){
   $$('.highlight').forEach(x=>x.classList.remove('highlight'));
   el.classList.add('highlight');el.scrollIntoView({behavior:'smooth',block:'start'});el.focus({preventScroll:true});
 }
}
function zoom(kind){
 if(tiledMap&&tiledMap.stage===$('#map-stage')){
   const ctx=tiledMap,map=ctx.map;
   if(kind==='reset')fitTiledMap(ctx);
   else{
     ctx.state.zoomed=true;
     map.setZoom(Math.max(0,Math.min(19,map.getZoom()+(kind==='in'?1:-1))),{animate:false});
   }
   paintTiledMap(ctx);
   return;
 }
 const pr=R.state.project;if(!pr)return;
 if(kind==='reset'){R.state.zoomed=false;drawMap(true);return;}
 const f=kind==='in'?.6:1/.6;
 const w=(pr.W/(pr.cos*pr.scale))*f,h=(pr.H/pr.scale)*f;
 // Compensate for the padding used by drawMap.
 const sx=(pr.W-90)/pr.W,sy=(pr.H-90)/pr.H;
 R.state.bounds={west:pr.midLon-w*sx/2,east:pr.midLon+w*sx/2,south:pr.midLat-h*sy/2,north:pr.midLat+h*sy/2};
 R.state.zoomed=true;drawMap(false);
}

/* ---------- Search ---------- */
async function searchIndex(){
 if(R.searchPromise)return R.searchPromise;
 R.searchPromise=get('/bible-reader/data/search.json').catch(e=>{R.searchPromise=null;throw e;});
 return R.searchPromise;
}
function searchResults(q,index,limit=60){
 const terms=q.toLowerCase().trim().split(/\s+/).filter(Boolean);
 if(!terms.length)return [];
 const out=[];
 for(const id of Object.keys(R.catalog.layers)){
   const l=R.catalog.layers[id],text=(l.name+' '+l.sub+' '+l.desc+' '+cat(l.category).label).toLowerCase();
   if(terms.every(t=>text.includes(t)))out.push({type:'Layer',title:l.name,text:l.desc,id,score:terms.every(t=>l.name.toLowerCase().includes(t))?0:2});
 }
 for(const x of index||[]){
   const text=(x[1]+' '+x[2]).toLowerCase();
   if(terms.every(t=>text.includes(t)))out.push({type:x[0],title:x[1],text:x[2],id:x[3],entry:x[4],score:terms.every(t=>x[1].toLowerCase().includes(t))?1:3});
 }
 out.sort((a,b)=>a.score-b.score);
 return out.slice(0,limit);
}
function resultHtml(x){
 if(!R.catalog.layers[x.id])return '';
 const hash=layerHash(x.id)+(x.entry!=null?'&entry='+encodeURIComponent(x.entry):'');
 return '<a class="search-result" href="'+esc(hash)+'"><span class="result-type">'+esc(x.type)+'</span><strong>'+esc(x.title)+'</strong><span>'+esc(short(x.text,150))+'</span></a>';
}
let searchTimer;
async function liveSearch(){
 const q=$('#search').value.trim(),box=$('#search-results');
 if(!q){box.hidden=true;return;}
 const initial=searchResults(q,[],8);
 box.innerHTML=initial.map(resultHtml).join('')||'<p class="muted pad">Searching…</p>';box.hidden=false;
 try{
   const idx=await searchIndex();
   if($('#search').value.trim()!==q)return;
   const results=searchResults(q,idx,12);
   box.innerHTML=(results.map(resultHtml).join('')||'<p class="muted pad">No matching studies found.</p>')+'<a class="search-all" href="#search='+encodeURIComponent(q)+'">View all results for “'+esc(q)+'” →</a>';
 }catch(e){box.insertAdjacentHTML('beforeend','<p class="muted pad">Content search is temporarily unavailable.</p>');}
}
async function searchPage(q,token){
 main().innerHTML='<div class="page-head"><div><div class="crumb"><a href="#home">Home</a> › Search</div><h1>Search results</h1><p class="lede">Results for “'+esc(q)+'”</p></div></div><div id="full-search" class="loading">Searching…</div>';
 const idx=await searchIndex();if(token!==R.state.token)return;
 const results=searchResults(q,idx,200);
 $('#full-search').className='full-search';
 $('#full-search').innerHTML=results.length?'<p class="muted">'+results.length+(results.length===200?'+':'')+' results</p>'+results.map(resultHtml).join(''):'<p>No matching studies found. Try another name, place, or Scripture reference.</p>';
}

/* ---------- Routing and rendering ---------- */
function parseHash(){
 const h=location.hash.slice(1);
 if(!h||h==='home')return {route:'home'};
 const q=new URLSearchParams(h);
 if(q.has('layer'))return {route:'layer',id:q.get('layer'),cat:q.get('cat'),entry:q.get('entry')};
 if(q.has('cat'))return {route:'cat',cat:q.get('cat')};
 if(q.has('search'))return {route:'search',q:q.get('search')};
 return {route:'home'};
}
let sequence=0;
async function route(){
 closeMenus();$('#search-results').hidden=true;
 const p=parseHash(),token=++sequence;
 disposeTiledMap();disposeHomeMap();
 if(p.route!=='layer'||p.id!=='bp-daniel-70-weeks'){crossStop();R.crossStep=-1;}
 R.state={...p,token,view:null,chapter:'all',selected:null,limit:60,filter:''};
 if(p.route==='layer'&&R.catalog.layers[p.id]){
   const l=R.catalog.layers[p.id];
   if(!p.cat||!cat(p.cat)?.layers.includes(p.id))R.state.cat=l.category;
   renderNav();
   document.title=l.name+' — Global Bible History';
   main().innerHTML='<div class="loading">Loading '+esc(l.name)+'…</div>';
   try{
     const m=R.loadSpecial?await R.loadSpecial(p.id):null;
     const model=m||await generic(p.id);
     if(token!==R.state.token)return;
     R.state.model=await prepareBibleMap(p.id,model);
     if(token!==R.state.token)return;
     renderLayer();
     if(p.entry!=null){
       if(model.customJump)model.customJump(p.entry);
       else if(/^\d+$/.test(p.entry))jump(Number(p.entry));
     }
   }catch(e){
     if(token!==R.state.token)return;
     console.error(e);
     const fallback=newModel();
     R.fallbackBibleMap(fallback);
     fallback.mapAfter=true;
     fallback.custom='<section class="panel"><p>This study could not be loaded. Please try again.</p><button class="btn" data-action="retry">Try again</button></section>';
     R.state.model=fallback;
     renderLayer();
   }
 }else if(p.route==='cat'&&cat(p.cat)){
   renderNav();categoryPage(p.cat);document.title=cat(p.cat).label+' — Global Bible History';
 }else if(p.route==='search'){
   R.state.cat=null;renderNav();$('#search').value=p.q||'';document.title='Search — Global Bible History';
   try{await searchPage(p.q||'',token);}catch(e){console.error(e);main().insertAdjacentHTML('beforeend','<p>Search could not be loaded.</p>');}
 }else{
   R.state.route='home';R.state.cat=null;renderNav();home();document.title='Global Bible History — Website View';
 }
 if(p.entry==null)window.scrollTo(0,0);
 if(R.state.route==='home'&&window.GSMapControls&&window.GSMapControls.finishPlayScroll)window.GSMapControls.finishPlayScroll();
}
function renderLayer(preserve=false){
 disposeTiledMap();
 const st=R.state,m=st.model,l=R.catalog.layers[st.id];
 const y=window.scrollY;
 const toolIllustration=['btl-presentation-mode','btl-map-builder','btl-weights-feasts','btl-jesus-genealogy','btl-seven-churches-compare'].includes(st.id)?layerThumbnail(st.id):null;
 const toolIllustrationHtml=toolIllustration?'<section class="panel tool-illustration">'+gallery([{src:toolIllustration.src,title:'',caption:''}]).replace('alt="Bible history illustration"','alt="'+esc(l.name)+'"')+'</section>':'';
 const panels=R.catalog.panelImages[st.id]||[];
 main().innerHTML='<div class="page-head"><div><div class="crumb"><a href="#home">Home</a> › <a href="#cat='+encodeURIComponent(st.cat)+'">'+esc(cat(st.cat).label)+'</a></div><h1>'+esc(l.name)+'</h1><p class="lede">'+esc(l.desc)+'</p></div>'+(m.controls||'')+'</div>'+
 mapHtml(m)+(m.intro?'<div class="intro">'+m.intro+'</div>':'')+(m.before||'')+
 (panels.length&&!m.custom?'<section class="panel"><h2>Illustrations</h2>'+gallery(panels)+'</section>':'')+
 (st.id!=='btl-jesus-genealogy'?toolIllustrationHtml:'')+(m.custom!=null?m.custom:entriesHtml(m))+(m.after||'')+(st.id==='btl-jesus-genealogy'?toolIllustrationHtml:'')+
 (m.credit?'<p class="source-credit">'+esc(m.credit)+'</p>':'');
 if(m.custom==null)renderEntries();
 drawMap(!preserve||!st.bounds);
 arrangeBibleStudyMap();
 if(m.mount)m.mount();
 dedupeCardImages(main());
 dedupeCardLabels(main());
 addBibleLayerPresentation(st.id,l);
 addBiblePresentationButtons(main());
 if(preserve)window.scrollTo(0,y);
}
function addBibleLayerPresentation(id,l){
 const LP=window.GSLaunchPresentation;if(!LP)return;
 const spec={id:id,title:l.name,bible:{id:id}};
 const toolbar=main().querySelector('#cross-timeline > .map-toolbar > .actions, #map-panel > .map-toolbar > .actions');
 const globeLink=toolbar&&Array.from(toolbar.querySelectorAll('a[href*="/app/globe/"]')).pop();
 if(toolbar&&globeLink){
   LP.attach(toolbar,spec,{after:globeLink});
   return;
 }
 const head=main().querySelector('.page-head');
 if(head){
   const row=document.createElement('div');
   row.className='gs-launch-bible-head';
   // Tools that exist only on the Website View have no globe layer to open.
   if(l.webOnly){row.classList.add('gsc-launch');row.innerHTML=LP.html(spec);}
   else row.innerHTML=globeButton(null,'🌐 Open Layer on 3D Globe','btn small globe')+LP.html(spec);
   head.insertAdjacentElement('afterend',row);
 }
}
async function refreshSpecial(){
 const st=R.state,y=window.scrollY;
 const m=await R.loadSpecial(st.id);
 if(st.token!==R.state.token)return;
 st.model=await prepareBibleMap(st.id,m);if(st.token!==R.state.token)return;st.selected=null;st.bounds=null;
 renderLayer(true);window.scrollTo(0,y);
}

function bind(){
 let bibleLaunchQueued=false;
 new MutationObserver(records=>{
   if(bibleLaunchQueued)return;
   if(!records.some(rec=>Array.from(rec.addedNodes).some(n=>n.nodeType===1&&(n.matches('article')||n.querySelector('article')))))return;
   bibleLaunchQueued=true;
   requestAnimationFrame(()=>{bibleLaunchQueued=false;if(main())addBiblePresentationButtons(main());});
 }).observe(main(),{childList:true,subtree:true});
 document.addEventListener('click',ev=>{
   const t=ev.target;
   const menu=t.closest('[data-menu]');
   if(menu){
     const d=$('#menu-'+menu.dataset.menu),open=d.hidden;
     closeMenus();d.hidden=!open;menu.setAttribute('aria-expanded',String(open));
     if(open&&window.innerWidth<=700){
       d.style.position='fixed';d.style.left='8px';d.style.right='8px';
       d.style.top=($('#top').getBoundingClientRect().bottom+4)+'px';
     }
     if(open&&window.innerWidth>700){
       d.style.left='0';d.style.right='auto';
       const r=d.getBoundingClientRect();
       if(r.right>window.innerWidth-12){d.style.left='auto';d.style.right='0';}
       const r2=d.getBoundingClientRect();
       if(r2.left<12){d.style.position='fixed';d.style.left='12px';d.style.right='auto';d.style.top=($('#nav').getBoundingClientRect().bottom)+'px';}
     }
     return;
   }
   if(!t.closest('.dropdown'))closeMenus();
   if(t.closest('.dropdown a'))closeMenus();
   if(t.closest('.search-result,.search-all'))$('#search-results').hidden=true;
   if(!t.closest('.search-wrap'))$('#search-results').hidden=true;
   const skip=t.closest('.skip');if(skip){ev.preventDefault();main().focus();main().scrollIntoView();return;}
   const base=t.closest('[data-basemap]');if(base){chooseBasemap(base.dataset.basemap);return;}
   if(t.closest('#map-fullscreen')){if(fullscreenPanel)closeMapFullscreen(true);else openMapFullscreen();return;}
   const pin=t.closest('[data-pin]');if(pin){selectPin(Number(pin.dataset.pin));return;}
   const read=t.closest('[data-read]');if(read){jump(Number(read.dataset.read));return;}
   if(t.closest('.pop-close')){R.state.selected=null;$('#pin-popover').hidden=true;drawMap(false);return;}
   if(t.closest('#toggle-map')){
     if(fullscreenPanel)closeMapFullscreen(true);
     R.mapHidden=!R.mapHidden;$('#map-body').hidden=R.mapHidden;
     $('#toggle-map').textContent=R.mapHidden?'Show 2D Map':'Hide 2D Map';
     $('#toggle-map').setAttribute('aria-expanded',String(!R.mapHidden));
     if(!R.mapHidden)drawMap(false);return;
   }
   const z=t.closest('[data-zoom]');if(z){zoom(z.dataset.zoom);return;}
   const cc=t.closest('[data-cross-ctl]');
   if(cc){crossCtl(cc.dataset.crossCtl);return;}
   const cr=t.closest('[data-cross-read]');
   if(cr){jump(Number(cr.dataset.crossRead));return;}
   const cs=t.closest('[data-cross-step]');
   if(cs){crossGo(Number(cs.dataset.crossStep));return;}
   const show=t.closest('[data-show-entry]');
   if(show&&R.state.id==='bp-daniel-70-weeks'){crossGo(Number(show.dataset.showEntry));$('#cross-timeline')?.scrollIntoView({behavior:'smooth',block:'start'});return;}
   if(show){
     const i=R.state.model.pins.findIndex(p=>p.entry===Number(show.dataset.showEntry));
     if(i>=0){R.mapHidden=false;$('#map-body').hidden=false;$('#toggle-map').textContent='Hide 2D Map';$('#toggle-map').setAttribute('aria-expanded','true');selectPin(i);$('#map-panel').scrollIntoView({behavior:'smooth',block:'start'});}
     return;
   }
   if(t.closest('#show-more')){R.state.limit+=60;renderEntries();return;}
   const action=t.closest('[data-action]');
   if(action){
     const a=action.dataset.action,v=action.dataset.value;
     if(a==='retry'){route();return;}
     if(R.action)R.action(a,v,action);
   }
   const enlarge=t.closest('[data-enlarge]');
   if(enlarge){
     const im=$('img',enlarge),fig=enlarge.closest('figure');
     const dlg=$('#image-dialog');
     $('#dialog-image').src=im.src;$('#dialog-image').alt=im.alt;
     $('#image-title').textContent=im.alt||'Image';
     $('#dialog-caption').textContent=fig?.querySelector('figcaption')?.textContent||'';
     dlg.classList.remove('minimized');dlg.showModal();
   }
   const db=t.closest('[data-dialog]');
   if(db){
     const dlg=$('#image-dialog');
     if(db.dataset.dialog==='close'){if(document.fullscreenElement)document.exitFullscreen();dlg.close();}
     if(db.dataset.dialog==='min')dlg.classList.toggle('minimized');
     if(db.dataset.dialog==='full'){
       dlg.classList.remove('minimized');
       if(document.fullscreenElement)document.exitFullscreen();
       else if(dlg.requestFullscreen)dlg.requestFullscreen().catch(()=>dlg.classList.toggle('expanded'));
       else dlg.classList.toggle('expanded');
     }
   }
 });
 document.addEventListener('keydown',ev=>{
   if(ev.key==='Escape'){closeMenus();$('#search-results').hidden=true;if($('#pin-popover')){$('#pin-popover').hidden=true;R.state.selected=null;}}
   if(ev.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ev.preventDefault();$('#search').focus();}
   if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-pin]')){ev.preventDefault();selectPin(Number(ev.target.dataset.pin));}
 });
 $('#search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(liveSearch,100);});
 $('#search').addEventListener('focus',()=>{if($('#search').value.trim())liveSearch();});
 $('#search-form').addEventListener('submit',ev=>{ev.preventDefault();const q=$('#search').value.trim();if(q){location.hash='search='+encodeURIComponent(q);$('#search-results').hidden=true;$('#search').blur();}});
 document.addEventListener('keydown',ev=>{if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches&&ev.target.matches('.c70-node')){ev.preventDefault();crossGo(Number(ev.target.dataset.crossStep));}});
 document.addEventListener('input',ev=>{if(ev.target.id==='entry-filter'){R.state.filter=ev.target.value;R.state.limit=60;renderEntries();}});
 let drag=null;
 document.addEventListener('pointerdown',ev=>{
   if(!ev.target.closest('#map-svg')||ev.target.closest('[data-pin]')||tiledMap)return;
   drag={x:ev.clientX,y:ev.clientY,pr:R.state.project};
 });
 document.addEventListener('pointerup',ev=>{
   if(!drag)return;
   const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y,pr=drag.pr;drag=null;
   if(!pr||Math.abs(dx)+Math.abs(dy)<5)return;
   const lon=pr.midLon-dx/(pr.cos*pr.scale),lat=pr.midLat+dy/pr.scale;
   const w=(pr.W-90)/(pr.cos*pr.scale),h=(pr.H-90)/pr.scale;
   R.state.bounds={west:lon-w/2,east:lon+w/2,south:lat-h/2,north:lat+h/2};
   R.state.zoomed=true;drawMap(false);
 });
 document.addEventListener('pointercancel',()=>drag=null);
 let resizeTimer,lastWidth=window.innerWidth;
 window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{
   document.documentElement.style.setProperty('--header-h',$('#top').offsetHeight+'px');
   lastWidth=window.innerWidth;if(tiledMap)resizeTiledMap();else if(R.state.model)drawMap(false);
 },150);});
 window.addEventListener('hashchange',route);
}
async function init(){
 if(/^\/app\/globe(?:\.html|\/|\/index\.html)?$/.test(location.pathname))return;
 try{
   R.catalog=await get('/bible-reader/data/catalog.json');
   if(window.GsScriptureConnections)window.GsScriptureConnections.addTo(R.catalog);
   if(R.studyPresentation&&R.studyPresentation.embedded){R.studyPresentation.openEmbedded();return;}
   // Preserve links from the unchanged landing page without opening the globe.
   const q=new URLSearchParams(location.search);
   if(!location.hash&&q.has('on')){
     const ids=q.get('on').split(',').map(x=>x.replace(/^x:/,''));
     const id=ids.find(x=>R.catalog.layers[x]);
     if(id)history.replaceState(null,'',location.pathname+layerHash(id));
   }
   bind();await route();
 }catch(e){console.error(e);main().innerHTML='<div class="panel"><h1>Global Bible History</h1><p>The website could not load. Please refresh to try again.</p></div>';}
}
Object.assign(R,{clean,esc,label,num,valid,year,short,versioned,imagePath,img,pic,gallery,get,layerHash,globe,globeButton,titleOf,dateOf,coords,imagesOf,valueHtml,details,newModel,addEntry,addPin,points,line,polygon,midpoint,card,table,switcher,connect,addGeometryEntries,generic,gazetteer,addGaz,renderLayer,refreshSpecial,drawMap,mapHtml,jump,selectPin,main,feature,layerThumbnail,resizeMap:()=>resizeTiledMap()});
document.addEventListener('DOMContentLoaded',init);
window.GSCategoryNavProviders=window.GSCategoryNavProviders||{};
window.GSCategoryNavProviders.globalbiblehistory=function(){
 if(!R.catalog||!R.state||!R.state.route||!window.GSCategoryNav)return null;
 return window.GSCategoryNav.bible(R.catalog);
};


document.addEventListener('click',function(ev){
 var btn=ev.target&&ev.target.closest?ev.target.closest('[data-gbh-play-2d]'):null;
 if(!btn)return;
 ev.preventDefault();
 var id=btn.getAttribute('data-gbh-play-2d');
 if(!id)return;
 var controls=window.GSMapControls;
 if(R.state&&R.state.route==='home'){
  var on=!homeActiveLayers.has(id);
  if(on&&controls&&controls.reopenForPlay)controls.reopenForPlay();
  setHomeLayer(id,on,{scroll:true});
 }else{
  homeActiveLayers.add(id);
  if(controls&&controls.reopenForPlay)controls.reopenForPlay({deferScroll:true});
  location.hash='#home';
 }
});
window.GSMapLayersProviders=window.GSMapLayersProviders||{};
window.GSMapLayersProviders.globalbiblehistory=function(){
 if(!R.catalog||!R.state)return null;
 var isHome=R.state.route==='home';
 return{
  getMap:function(){return isHome?homeMap:(tiledMap?tiledMap.map:null);},
  getToolbar:function(){return document.querySelector('#map-panel .map-toolbar .actions');},
  getMapWrap:function(){return document.querySelector('#map-stage');},
  getGroups:function(){
   if(!window.GSCategoryNav||typeof window.GSCategoryNav.bible!=='function')return [];
   var topics=window.GSCategoryNav.bible(R.catalog)||[];
   return topics.map(function(t){
    var items=[];
    (t.sections||[]).forEach(function(sec){
     (sec.items||[]).forEach(function(it){
      if(!it||!it.id||!R.catalog.layers[it.id])return;
      var l=R.catalog.layers[it.id];
      var cached=homeLayerCache.get(it.id);
      var cnt=cached&&Array.isArray(cached.pins)?cached.pins.length:Number(l.count||0);
      items.push({
       id:it.id,
       name:it.label||l.name||it.id,
       color:l.color||'#e5b869',
       count:cnt,
       active:isHome?homeActiveLayers.has(it.id):(R.state.id===it.id)
      });
     });
    });
    return{id:t.id,name:t.label,layers:items};
   }).filter(function(g){return g.layers.length>0;});
  },
  setLayer:function(id,on){
   if(isHome){setHomeLayer(id,on,{scroll:false});}
   else if(on&&R.catalog.layers[id]){location.hash=layerHash(id);}
  },
  clearAll:function(){
   if(isHome){homeActiveLayers.clear();renderHomeMapLayers();syncHomeCards();}
   else if(R.state&&R.state.route==='layer'){location.hash='';}
  },
  getPins:function(){
   if(isHome){
    var out=[];
    homeActiveLayers.forEach(function(id){
     var l=R.catalog.layers[id];
     var m=homeLayerCache.get(id);
     var col=color(l&&l.color,'#e5b869');
     if(!m||!Array.isArray(m.pins))return;
     m.pins.forEach(function(p){
      if(valid(p.lat,p.lon)){
       out.push({lat:Number(p.lat),lon:Number(p.lon),color:color(p.color,col),label:String(p.name||p.title||(l&&l.name)||id),onClick:function(){location.hash=layerHash(id);}});
      }
     });
    });
    return out;
   }
   var m=R.state&&R.state.model;
   if(!m||!Array.isArray(m.pins))return [];
   return m.pins.filter(function(p){return Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lon));}).map(function(p,idx){
    return{
     lat:Number(p.lat),
     lon:Number(p.lon),
     color:color(p.color,'#e5b869'),
     label:String(p.name||p.title||'Pin '+(idx+1)),
     onClick:function(){selectPin(idx);}
    };
   });
  }
 };
};
})();
