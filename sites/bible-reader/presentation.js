/* Global Bible History: catalog-driven study presentations for Website View and 3D globe. */
(function(){
"use strict";
const R=window.BibleReader;
if(!R)return;
const {esc,clean}=R;
const embedded=new URLSearchParams(location.search).get('presentation')==='embed';
const S={catalog:null,playlist:[],selected:'',dialog:null,segments:[],index:0,timer:null,laser:false,generation:0,interval:8000,loading:false,full:false,native:false,minimized:false,uid:0};
const cache=new Map();
let chain=Promise.resolve();

function cat(){return S.catalog||R.catalog;}
const PIC='__picture__:';
let pictures=[];
function isPicture(id){return typeof id==='string'&&id.startsWith(PIC);}
function picture(id){return pictures[Number(id.slice(PIC.length))];}
function layer(id){
 if(isPicture(id)){const p=picture(id);return p?{id,name:p.title,desc:p.caption||''}:null;}
 return cat()?.layers?.[id]||R.catalog?.layers?.[id];
}
function name(id){return clean(layer(id)?.name||id);}
function $(s,el=document){return el.querySelector(s);}
function $$(s,el=document){return Array.from(el.querySelectorAll(s));}

async function refreshCatalog(){
 try{
   const res=await fetch('/bible-reader/data/catalog.json',{cache:'no-store'});
   if(res.ok){
     const c=await res.json();
     if(c&&c.layers){
       S.catalog=c;
       if(R.catalog){
         Object.assign(R.catalog.layers,c.layers);
         if(Array.isArray(c.categories))R.catalog.categories=c.categories;
       }
     }
   }
 }catch(e){}
 if(!S.catalog)S.catalog=R.catalog;
 updatePickers();
}
function optionsHtml(current){
 const c=cat();if(!c)return '';
 const layers=c.layers||{},seen=new Set();
 const groups=[];
 for(const g of c.categories||[]){
   const ids=(g.layers||[]).filter(id=>layers[id]&&!seen.has(id)&&id!=='btl-presentation-mode');
   ids.forEach(id=>seen.add(id));
   if(ids.length)groups.push({label:g.label||g.name||g.id,ids});
 }
 const rest=new Map();
 for(const id of Object.keys(layers)){
   if(seen.has(id)||id==='btl-presentation-mode')continue;
   const l=layers[id],g=(c.categories||[]).find(x=>x.id===l.category);
   const label=g?(g.label||g.name||g.id):'More Studies';
   if(!rest.has(label))rest.set(label,[]);
   rest.get(label).push(id);seen.add(id);
 }
 for(const [label,ids] of rest)groups.push({label,ids});
 return '<option value="">Choose a study…</option>'+groups.map(g=>'<optgroup label="'+esc(g.label)+'">'+g.ids.map(id=>'<option value="'+esc(id)+'"'+(id===current?' selected':'')+'>'+esc(layers[id].name||id)+'</option>').join('')+'</optgroup>').join('');
}
function pickerHtml(){
 return '<label class="sp-picker"><span>Study Picker</span><select data-sp-picker aria-label="Study Picker">'+optionsHtml(S.selected)+'</select></label>';
}
function updatePickers(){
 $$('[data-sp-picker]').forEach(sel=>{sel.innerHTML=optionsHtml(S.selected);});
}
function playlistHtml(){
 if(!S.playlist.length)return '<p class="sp-empty">Add studies to build a playlist. Studies play in the order shown here.</p>';
 return '<ol class="sp-playlist">'+S.playlist.map((id,i)=>'<li><span class="sp-playlist-name">'+esc(name(id))+'</span><span class="sp-playlist-actions"><button type="button" data-sp="up" data-index="'+i+'" aria-label="Move '+esc(name(id))+' up"'+(i===0?' disabled':'')+'>↑</button><button type="button" data-sp="down" data-index="'+i+'" aria-label="Move '+esc(name(id))+' down"'+(i===S.playlist.length-1?' disabled':'')+'>↓</button><button type="button" data-sp="remove" data-index="'+i+'" aria-label="Remove '+esc(name(id))+'">×</button></span></li>').join('')+'</ol>';
}
function queueControls(){
 return '<div class="sp-queue-controls"><button type="button" class="btn small gold" data-sp="present">▶ Present Study</button><button type="button" class="btn small" data-sp="add">+ Add to Playlist</button><button type="button" class="btn small" data-sp="play-list">▶ Play Playlist</button><button type="button" class="btn small" data-sp="clear">Clear Playlist</button></div>';
}
function renderQueues(){
 if(typeof syncSelection==='function')syncSelection();
 $$('[data-sp-queue]').forEach(el=>el.innerHTML=playlistHtml());
 $$('[data-sp-count]').forEach(el=>el.textContent='Playlist ('+S.playlist.length+')');
}

/* Convert existing study content into presentation slides. */
function fragment(html){const t=document.createElement('template');t.innerHTML=html||'';return t.content;}
function container(html){const d=document.createElement('div');d.appendChild(fragment(html));return d;}
function rowHtml(row){
 const table=row.closest('table');
 const heads=table?$$('thead th',table).map(th=>clean(th.textContent)):[];
 return $$(':scope > td,:scope > th',row).map((td,i)=>{
   if(!clean(td.textContent)&&!td.querySelector('img,svg'))return '';
   return '<div class="field">'+(heads[i]?'<b>'+esc(heads[i])+'</b>':'')+'<div>'+td.innerHTML+'</div></div>';
 }).join('');
}
function localSrc(src){
 if(!src)return '';
 try{
   const u=new URL(src,location.href);
   if(u.origin!==location.origin)return '';
   return u.pathname+u.search;
 }catch(e){return '';}
}
function prepare(html,images=[],noImages=false){
 const root=container(html);
 $$('script,style,iframe,object,embed,input,select,textarea,form,.card-actions,.list-tools,.filters,.seg,.sp-setup',root).forEach(el=>el.remove());
 $$('button',root).forEach(b=>{
   if(b.querySelector('img,svg'))b.replaceWith(...b.childNodes);
   else b.remove();
 });
 $$('a',root).forEach(a=>{
   if(a.matches('.globe,.btn')||(a.getAttribute('href')||'').startsWith('/app/globe/'))a.remove();
   else a.replaceWith(...a.childNodes);
 });
 const pictures=[];
 const seen=new Set();
 const add=p=>{
   if(!p)return;
   const src=localSrc(typeof p==='string'?p:R.versioned(R.imagePath(p.src)));
   if(!src)return;
   const key=src.split('?')[0];
   if(seen.has(key))return;
   seen.add(key);
   pictures.push({src,caption:typeof p==='string'?'':clean(p.caption||p.title||'')});
 };
 if(!noImages){
   (images||[]).flat().forEach(p=>{if(p)add(p);});
   $$('img',root).forEach(im=>add(im.getAttribute('src')));
 }
 // The first picture is displayed prominently beside the text.
 const first=pictures[0]?.src.split('?')[0];
 const shown=new Set();
 $$('img',root).forEach(im=>{
   const src=localSrc(im.getAttribute('src')),key=src.split('?')[0];
   if(noImages||!src||key===first||shown.has(key)){
     const fig=im.closest('figure');
     if(fig)fig.remove();else im.remove();
   }else{shown.add(key);im.loading='lazy';}
 });
 $$('.gallery',root).forEach(g=>{if(!g.children.length)g.remove();});
 $$('details',root).forEach(d=>d.open=true);
 $$('*',root).forEach(el=>{
   for(const a of Array.from(el.attributes)){
     if(a.name==='id'||a.name==='tabindex'||a.name.startsWith('on')||a.name.startsWith('data-')||a.name==='href')el.removeAttribute(a.name);
   }
 });
 return {pictures,body:root.innerHTML};
}
function thumb(id){
 try{const t=R.layerThumbnail&&R.layerThumbnail(id);return t?[{src:t.src,caption:''}]:[];}catch(e){return [];}
}
function slide(id,fn){return {id,render:fn};}
function simple(id,title,meta,html,images=[],noImages=false){
 return slide(id,()=>({title:clean(title),meta:clean(meta),...prepare(html,images,noImages)}));
}
function elementTitle(el,fallback){
 const h=el.querySelector('h1,h2,h3,h4,summary');
 return clean(h?.textContent||fallback);
}
function withoutTitle(el,title){
 const c=el.cloneNode(true);
 const h=c.querySelector('h1,h2,h3,h4,summary');
 if(h&&clean(h.textContent)===clean(title))h.remove();
 return c.innerHTML;
}

async function buildSlides(id){
 const l=layer(id);
 if(!l)throw new Error('Study unavailable');
 if(id==='bp-jesus-fulfilled-prophecies'){
   const d=await R.get('/bible-release5/data/prophecy-jesus-fulfilled.json');
   return d.prophecies.map(p=>simple(id,p.prophecy,p.dateLabel||'',
     '<div class="compare"><div><b class="scripture">Old Testament · '+esc(p.ot)+'</b><blockquote>'+esc(p.otText)+'</blockquote></div><div><b class="scripture">New Testament · '+esc(p.nt)+'</b><blockquote>'+esc(p.ntText)+'</blockquote></div></div><p>'+esc(p.fulfillment)+'</p>',[],true));
 }
 if(id==='btl-image-gallery'){
   const d=await R.get('/bible-reader/data/tools.json');
   return d.catalog.map(p=>simple(id,p.title,p.ref||'',p.caption?'<p>'+esc(p.caption)+'</p>':'',[p]));
 }
 if(id==='btl-kjv-reader'){
   const d=await R.get('/bible-release3/data/kjv.json');
   const out=[];
   for(const b of d.books)b[2].forEach((ch,i)=>out.push(simple(id,b[0]+' '+(i+1),'King James Version',ch.map((v,j)=>'<p><sup>'+(j+1)+'</sup> '+esc(v)+'</p>').join(''))));
   return out;
 }
 if(id==='btl-jesus-genealogy'&&window.BibleFamilyTrees){
   const d=window.BibleFamilyTrees.data,out=[];
   for(const [key,label] of [['matthew','Matthew — Joseph’s Lineage'],['luke','Luke — Mary’s Lineage']]){
     const arr=d[key]||[];
     for(let i=0;i<arr.length;i+=8){
       const group=arr.slice(i,i+8);
       out.push(simple(id,label,'Generations '+(i+1)+'–'+(i+group.length),
         '<ol class="sp-genealogy" start="'+(i+1)+'">'+group.map(n=>'<li><b>'+esc(n.name)+'</b> <span class="scripture">'+esc(n.ref)+'</span>'+(n.notes?.length?'<p>'+esc(n.notes.join(' '))+'</p>':'')+'</li>').join('')+'</ol>',
         i===0?thumb(id):[]));
     }
   }
   if(d.traditional?.length)out.push(simple(id,'Understanding the Two Genealogies','',d.traditional.map(t=>'<p>'+esc(t)+'</p>').join('')));
   if(out.length)return out;
 }

 const original=R.state,originalProphecies=R.renderProphecies;
 const temp={route:'layer',id,token:original.token,view:null,chapter:'all',selected:null,limit:60,filter:''};
 let m,out=[];
 R.state=temp;
 try{
   m=(R.loadSpecial?await R.loadSpecial(id):null)||await R.generic(id);
   let custom=container((m.custom||''));
   if(m.entries&&m.entries.length){
     const customEntries=new Map();
     $$('[id^="entry-"]',custom).forEach(el=>customEntries.set(el.id,el));
     m.entries.forEach((e,i)=>{
       out.push(slide(id,()=>{
         const found=customEntries.get('entry-'+i);
         let html='',images=[...(e.images||[])];
         if(found){
           $$('img',found).forEach(im=>{
             const src=localSrc(im.getAttribute('src'));
             if(src&&!images.some(p=>localSrc(R.versioned(R.imagePath(p.src))).split('?')[0]===src.split('?')[0]))images.push({src:src.split('?')[0],caption:im.alt||''});
           });
         }
         if(e.html!=null)html=e.html;
         else if(found){
           const row=found.closest('tr');
           if(row)html=rowHtml(row);
           else{
             const c=found.cloneNode(true);
             $$('.card-meta,.card-actions',c).forEach(x=>x.remove());
             const h=c.querySelector('h1,h2,h3,h4');
             if(h)h.remove();
             $$(':scope > .date',c).forEach(x=>x.remove());
             html=c.innerHTML;
           }
         }else{
           html=R.details(e.raw||{},['name','title']);
           if(!clean(container(html).textContent)&&e.desc)html='<p>'+esc(e.desc)+'</p>';
         }
         // Render with the study's identity in case existing helpers inspect it.
         const saved=R.state;
         let result;
         try{
           R.state=temp;
           result=prepare(html,images);
         }finally{R.state=saved;}
         return {title:clean(e.title||l.name),meta:[e.date,e.section].map(clean).filter((v,j,a)=>v&&a.indexOf(v)===j).join(' · '),...result};
       }));
     });
   }else{
     if(m.mount){
       const holder=document.createElement('div');
       holder.className='sp-extract';holder.inert=true;holder.setAttribute('aria-hidden','true');
       holder.innerHTML=(m.custom||'');
       document.body.appendChild(holder);
       try{m.mount();custom=container(holder.innerHTML);}catch(e){}
       finally{holder.remove();}
     }
     const rows=$$('tbody tr',custom);
     const articles=$$('article',custom).filter(a=>!a.parentElement.closest('article'));
     const details=$$('details',custom).filter(d=>!d.parentElement.closest('details'));
     if(articles.length){
       articles.forEach(a=>{const title=elementTitle(a,l.name);out.push(simple(id,title,'',withoutTitle(a,title)));});
     }else if(rows.length){
       rows.forEach(row=>{
         const cells=$$('td',row);
         const text=cells.map(c=>clean(c.textContent)).find(Boolean)||l.name;
         const bold=row.querySelector('b,strong');
         let title=text;
         if(bold){
           const c=bold.cloneNode(true);
           $$('figure,img,figcaption',c).forEach(x=>x.remove());
           title=clean(c.textContent)||text;
         }else if(cells[0]){
           const c=cells[0].cloneNode(true);
           $$('figure,img,figcaption',c).forEach(x=>x.remove());
           title=clean(c.textContent)||text;
         }
         out.push(simple(id,title.length>110?title.slice(0,107)+'…':title,elementTitle(row.closest('section')||row,''),rowHtml(row)));
       });
     }else if(details.length){
       details.forEach(d=>{const title=elementTitle(d,l.name);out.push(simple(id,title,'',withoutTitle(d,title)));});
     }else{
       const sections=$$('section',custom).filter(s=>!s.parentElement.closest('section'));
       const nodes=sections.length?sections:[custom];
       nodes.forEach(n=>{
         const title=elementTitle(n,l.name);
         const html=withoutTitle(n,title);
         const p=prepare(html);
         if(clean(container(p.body).textContent)||p.pictures.length)out.push(simple(id,title,'',html,out.length?[]:thumb(id)));
       });
     }
   }
   if(!m.entries.length&&['ba-book-explorer','btl-smart-search'].includes(id)){
     out=[simple(id,l.name,'','<p>'+esc(l.desc||'')+'</p>',thumb(id))];
   }
   if(!out.length)out.push(simple(id,l.name,'','<p>'+esc(l.desc||'')+'</p>'+(m.intro||'')+(m.before||'')+(m.after||''),thumb(id)));
 }finally{
   if(R.state===temp)R.state=original;
   if(R.renderProphecies!==originalProphecies&&original.id!=='bp-jesus-fulfilled-prophecies')R.renderProphecies=originalProphecies;
   if(R.resizeMap)R.resizeMap();
 }
 return out;
}
function loadStudy(id){
 if(isPicture(id)){
   const p=picture(id);
   return Promise.resolve([slide(id,()=>({title:clean(p.title),meta:clean(p.ref||''),pictureOnly:true,...prepare(p.caption?'<p>'+esc(p.caption)+'</p>':'',[p])}))]);
 }
 if(cache.has(id))return cache.get(id);
 const task=chain.then(()=>buildSlides(id));
 chain=task.catch(()=>{});
 cache.set(id,task);
 task.catch(()=>cache.delete(id));
 return task;
}

/* Player */
function flat(){
 const out=[];
 for(const seg of S.segments){
   if(!seg.slides)break;
   for(const s of seg.slides)out.push(s);
 }
 return out;
}
function current(){return flat()[S.index]||null;}
function stopAuto(){
 if(S.timer)clearInterval(S.timer);
 S.timer=null;syncControls();
}
function startAuto(){
 stopAuto();
 if(!S.dialog||S.minimized)return;
 const list=flat();
 if(!list.length)return;
 if(S.index>=list.length-1&&!S.loading)S.index=0;
 S.timer=setInterval(()=>{
   const all=flat();
   if(S.index<all.length-1){S.index++;renderSlide();}
   else if(!S.loading)stopAuto();
 },S.interval);
 renderSlide();
 syncControls();
}
function move(delta){
 const all=flat();
 const next=S.index+delta;
 if(next<0||next>=all.length)return;
 S.index=next;renderSlide();
 if(S.timer){
   clearInterval(S.timer);
   S.timer=setInterval(()=>{
     const a=flat();
     if(S.index<a.length-1){S.index++;renderSlide();}
     else if(!S.loading)stopAuto();
   },S.interval);
 }
}
function syncControls(){
 const d=S.dialog;if(!d)return;
 const all=flat();
 const prev=$('[data-sp="prev"]',d),next=$('[data-sp="next"]',d),auto=$('[data-sp="auto"]',d),laser=$('[data-sp="laser"]',d),full=$('[data-sp="full"]',d);
 prev.disabled=S.index<=0||!all.length;
 next.disabled=S.index>=all.length-1;
 auto.textContent=S.timer?'❚❚ Pause':'▶ Auto-play';
 auto.setAttribute('aria-pressed',String(Boolean(S.timer)));
 auto.disabled=!all.length;
 laser.setAttribute('aria-pressed',String(S.laser));
 laser.classList.toggle('sp-laser-on',S.laser);
 full.textContent=S.full?'Exit Full Screen':'⛶ Full Screen';
 full.setAttribute('aria-pressed',String(S.full));
 $('.sp-laser',d).hidden=!S.laser;
 d.classList.toggle('sp-laser-active',S.laser);
 $('.sp-count',d).textContent=all.length?(S.index+1)+' / '+all.length+(S.loading?'+':''):'';
 const progress=$('.sp-progress span',d);
 progress.style.width=all.length?((S.index+1)/all.length*100)+'%':'0%';
}
function renderSlide(){
 const d=S.dialog;if(!d)return;
 const area=$('.sp-stage',d),s=current();
 if(!s){
   $('.sp-study',d).textContent='Presentation Mode';
   if(embedded&&!S.segments.length){
     area.innerHTML='<div class="sp-embedded-browser"></div>';
     mountSetup($('.sp-embedded-browser',area));
   }else area.innerHTML='<div class="sp-welcome"><h2>Presentation Mode + Laser Pointer</h2><p>Choose a study from the Study Picker, or add several studies to a playlist.</p></div>';
   syncControls();return;
 }
 let data;
 try{data=s.render();}
 catch(e){data={title:name(s.id),meta:'',body:'<p>This slide could not be displayed.</p>',pictures:[]};}
 const p=data.pictures[0];
 const segmentIndex=S.segments.findIndex(seg=>seg.slides&&seg.slides.includes(s));
 $('.sp-study',d).textContent=(S.segments.length>1?'Study '+(segmentIndex+1)+' of '+S.segments.length+' · ':'')+name(s.id);
 area.innerHTML='<article class="sp-slide '+(data.pictureOnly?'sp-picture-only':p?'sp-with-picture':'sp-text-only')+'">'+
   (p?'<figure class="sp-picture"><img src="'+esc(p.src)+'" alt="'+esc(p.caption||data.title)+'"><figcaption>'+esc(p.caption&&p.caption!==data.title?p.caption:'')+'</figcaption></figure>':'')+
   '<div class="sp-text">'+(data.meta?'<div class="sp-meta">'+esc(data.meta)+'</div>':'')+'<h2>'+esc(data.title)+'</h2><div class="sp-content">'+data.body+'</div></div></article>';
 area.scrollTop=0;
 $$('.sp-text',area).forEach(el=>el.scrollTop=0);
 const im=$('.sp-picture img',area);
 if(im)im.addEventListener('error',()=>{im.closest('.sp-picture')?.remove();$('.sp-slide',area)?.classList.replace('sp-with-picture','sp-text-only');},{once:true});
 syncControls();
}
function status(text){
 if(S.dialog)$('.sp-status',S.dialog).textContent=text||'';
}
async function loadSegments(segments,generation){
 S.loading=true;
 for(const seg of segments){
   if(generation!==S.generation)return;
   if(seg.slides)continue;
   status('Loading '+name(seg.id)+'…');
   try{
     const slides=await loadStudy(seg.id);
     if(generation!==S.generation)return;
     seg.slides=slides;
   }catch(e){
     if(generation!==S.generation)return;
     seg.slides=[simple(seg.id,name(seg.id),'','<p>'+esc(layer(seg.id)?.desc||'This study could not be loaded.')+'</p>',thumb(seg.id))];
   }
   if(!S.dialog)return;
   if(!$('.sp-slide',S.dialog))renderSlide();else syncControls();
 }
 if(generation===S.generation){S.loading=false;status('');syncControls();}
}
let loadingChain=Promise.resolve();
function play(ids){
 ids=(ids||[]).filter(id=>layer(id));
 if(!ids.length){status('Choose a study first.');return;}
 openPlayer();
 stopAuto();
 const generation=++S.generation;
 S.segments=ids.map(id=>({id,slides:null}));
 S.index=0;
 renderSlide();
 const panel=$('.sp-drawer',S.dialog);panel.hidden=true;
 focusPlayer();
 $('.sp-browse-panel',S.dialog).hidden=true;
 $('[data-sp="browse"]',S.dialog).setAttribute('aria-expanded','false');
 loadingChain=loadSegments(S.segments,generation);
}
function appendStudy(id){
 if(!layer(id))return;
 S.playlist.push(id);
 renderQueues();
 if(S.dialog){
   if(!S.segments.length){play([id]);return;}
   const seg={id,slides:null};
   S.segments.push(seg);
   const generation=S.generation;
   S.loading=true;
   loadingChain=loadingChain.catch(()=>{}).then(()=>loadSegments(S.segments,generation));
 }
}

function native(){return document.fullscreenElement||document.webkitFullscreenElement||null;}
function exitNative(){
 try{
   if(native()){
     const f=document.exitFullscreen||document.webkitExitFullscreen;
     const p=f&&f.call(document);if(p&&p.catch)p.catch(()=>{});
   }
 }catch(e){}
}
function setFull(on){
 const d=S.dialog;if(!d)return;
 if(on&&S.minimized)setMinimized(false);
 S.full=on;S.native=false;
 d.classList.toggle('sp-fullscreen',on);
 if(on){
   // Chromium does not allow a <dialog> itself to enter native full screen.
   const target=document.documentElement;
   const req=target.requestFullscreen||target.webkitRequestFullscreen;
   if(req){
     try{
       const p=req.call(target);
       if(p&&p.then)p.then(()=>{
         if(S.dialog!==d||!S.full){exitNative();return;}
         // Keep the modal presentation above the full-screen document.
         if(d.open&&d.matches(':modal')){
           S.reopening=true;d.close();d.showModal();
           focusPlayer();
           setTimeout(()=>{S.reopening=false;},0);
         }
       }).catch(()=>{});
     }catch(e){}
   }
 }else if(native()===document.documentElement)exitNative();
 syncControls();
}
function fullscreenChanged(){
 const d=S.dialog;if(!d)return;
 if(native()===document.documentElement&&S.full)S.native=true;
 else if(S.native){S.native=false;S.full=false;d.classList.remove('sp-fullscreen');syncControls();}
}
document.addEventListener('fullscreenchange',fullscreenChanged);
document.addEventListener('webkitfullscreenchange',fullscreenChanged);

function setMinimized(on){
 const d=S.dialog;if(!d||S.minimized===on)return;
 if(on){stopAuto();if(S.full)setFull(false);}
 S.minimized=on;
 d.classList.toggle('sp-minimized',on);
 if(!embedded){
   S.reopening=true;
   d.close();
   if(on)d.show();else d.showModal();
   setTimeout(()=>{S.reopening=false;},0);
 }else{
   window.parent.postMessage({type:'gbh-presentation-minimize',minimized:on},location.origin);
 }
 const b=$('[data-sp="min"]',d);
 b.textContent=on?'□':'—';
 b.setAttribute('aria-label',on?'Restore presentation':'Minimize presentation');
 b.title=b.getAttribute('aria-label');
}
function focusPlayer(){
 if(S.dialog){const stage=$('.sp-stage',S.dialog);if(stage)stage.focus({preventScroll:true});}
}
function openPlayer(){
 if(S.dialog)return S.dialog;
 const d=document.createElement('dialog');
 d.id='study-presentation';d.className='sp-dialog';
 d.setAttribute('aria-label','Study Presentation');
 d.innerHTML=
 '<header class="sp-head"><div class="sp-heading"><strong>Presentation Mode</strong><span class="sp-study">Presentation Mode</span></div>'+
 '<div class="sp-head-picker">'+pickerHtml()+'<button type="button" class="btn small" data-sp="add" title="Add the selected study to the presentation playlist">+ Add to Playlist</button><button type="button" class="btn small" data-sp="browse" aria-expanded="false">Browse</button><button type="button" class="btn small" data-sp="drawer" aria-expanded="false"><span data-sp-count>Playlist (0)</span></button></div>'+
 '<div class="sp-window"><button type="button" data-sp="min" aria-label="Minimize presentation" title="Minimize presentation">—</button><button type="button" data-sp="full" aria-label="Toggle presentation full screen">⛶ Full Screen</button><button type="button" data-sp="close" aria-label="Close presentation" title="Close presentation">×</button></div></header>'+
 '<div class="sp-drawer" hidden><h3>Presentation Playlist</h3><div data-sp-queue></div><div class="sp-queue-controls"><button type="button" class="btn small gold" data-sp="play-list">▶ Play Playlist</button><button type="button" class="btn small" data-sp="clear">Clear Playlist</button></div></div>'+
 '<div class="sp-browse-panel" hidden></div>'+
 '<div class="sp-progress" aria-hidden="true"><span></span></div>'+
 '<div class="sp-status" role="status" aria-live="polite"></div>'+
 '<div class="sp-stage" tabindex="-1"></div>'+
 '<footer class="sp-footer"><button type="button" class="btn" data-sp="prev">← Previous</button><span class="sp-count" aria-live="polite"></span><button type="button" class="btn gold" data-sp="next">Next →</button><button type="button" class="btn" data-sp="auto" aria-pressed="false">▶ Auto-play</button><label class="sp-speed"><span>Interval</span><select data-sp-speed aria-label="Auto-play interval"><option value="5000">5 sec</option><option value="8000" selected>8 sec</option><option value="12000">12 sec</option><option value="20000">20 sec</option></select></label><button type="button" class="btn" data-sp="laser" aria-pressed="false"><span class="sp-red"></span>Laser Pointer</button></footer>'+
 '<div class="sp-laser" hidden aria-hidden="true"></div>';
 document.body.appendChild(d);
 S.dialog=d;S.minimized=false;
 const laser=$('.sp-laser',d);
 const point=e=>{
   const p=e.touches&&e.touches.length?e.touches[0]:e;
   if(typeof p.clientX!=='number')return;
   laser.style.left=p.clientX+'px';laser.style.top=p.clientY+'px';
   laser.style.opacity='1';
 };
 d.addEventListener('pointermove',point);
 d.addEventListener('pointerdown',point);
 d.addEventListener('touchmove',point,{passive:true});
 d.addEventListener('pointerleave',()=>{laser.style.opacity='0';});
 d.addEventListener('cancel',e=>{
   e.preventDefault();
   if(S.full)setFull(false);else closePlayer();
 });
 d.addEventListener('close',()=>{
   if(S.dialog===d&&!d.open&&!S.reopening)closePlayer();
 });
 d.addEventListener('click',e=>{
   // Keep presentation controls separate from the underlying study page.
   handleClick(e);
   e.stopPropagation();
 });
 d.showModal();
 renderQueues();renderSlide();
 return d;
}
function closePlayer(){
 const d=S.dialog;if(!d)return;
 stopAuto();
 if(native()===document.documentElement)exitNative();
 S.dialog=null;S.generation++;S.full=false;S.native=false;S.laser=false;S.loading=false;S.minimized=false;
 if(d.open)d.close();
 d.remove();
 S.segments=[];S.index=0;
 renderQueues();
 if(embedded)window.parent.postMessage({type:'gbh-presentation-close'},location.origin);
}
function selectedFrom(el){
 const scope=el.closest('#study-presentation,[data-sp-setup]')||document;
 return $('[data-sp-picker]',scope)?.value||S.selected;
}
function handleClick(e){
 const scroll=e.target.closest('[data-sp-scroll]');
 if(scroll){
   const row=scroll.closest('.sp-row'),track=$('.sp-track',row),dir=Number(scroll.dataset.spScroll);
   if(dir>0)appendCards(row,24);
   track.scrollBy({left:dir*Math.max(240,track.clientWidth*.8),behavior:'smooth'});
   return;
 }
 const open=e.target.closest('[data-sp-open]');
 if(open){startFullscreen([open.dataset.spOpen]);return;}
 const all=e.target.closest('[data-sp-all-pictures]');
 if(all){startFullscreen([...all.closest('.sp-row')._sp.ids]);return;}
 const b=e.target.closest('[data-sp]');if(!b)return;
 const a=b.dataset.sp,i=Number(b.dataset.index);
 if(a==='start-selected'){
   startFullscreen([...S.playlist],true);
 }else if(a==='clear-selected'){
   S.playlist=[];renderQueues();
 }else if(a==='toggle-queue'){
   const q=$('.sp-selection-queue',b.closest('[data-sp-setup]'));
   q.hidden=!q.hidden;b.setAttribute('aria-expanded',String(!q.hidden));
 }else if(a==='browse'){
   const panel=$('.sp-browse-panel',S.dialog);
   panel.hidden=!panel.hidden;
   b.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden){
     stopAuto();
     if(!panel.firstChild)mountSetup(panel);
     else{renderQueues();requestAnimationFrame(()=>$$('.sp-row',panel).forEach(updateScrollButtons));}
   }
 }else if(a==='present'){
   const id=selectedFrom(b);
   if(id)startFullscreen([id]);
   else{const p=$('[data-sp-picker]',b.closest('[data-sp-setup]')||document);p?.focus();}
 }else if(a==='add'){
   const id=selectedFrom(b);
   if(id)appendStudy(id);
   else $('[data-sp-picker]',b.closest('#study-presentation,[data-sp-setup]')||document)?.focus();
 }else if(a==='play-list'){
   if(S.playlist.length)startFullscreen([...S.playlist],true);
   else{const id=selectedFrom(b);if(id)startFullscreen([id]);}
 }else if(a==='clear'){
   S.playlist=[];renderQueues();
   if(S.dialog)status('Playlist cleared. The current presentation remains open.');
 }else if(a==='remove'||a==='up'||a==='down'){
   const cur=current();
   if(a==='remove')S.playlist.splice(i,1);
   else{
     const j=a==='up'?i-1:i+1;
     if(j>=0&&j<S.playlist.length)[S.playlist[i],S.playlist[j]]=[S.playlist[j],S.playlist[i]];
   }
   renderQueues();
   // If the active presentation is this playlist, keep it synchronized.
   if(S.dialog&&S.playlistMode){
     const old=[...S.segments];
     S.segments=S.playlist.map(id=>{
       const k=old.findIndex(seg=>seg.id===id);
       return k>=0?old.splice(k,1)[0]:{id,slides:null};
     });
     const all=flat(),at=all.indexOf(cur);
     S.index=at>=0?at:Math.max(0,Math.min(S.index,all.length-1));
     renderSlide();
   }
 }else if(a==='drawer'){
   const drawer=$('.sp-drawer',S.dialog);drawer.hidden=!drawer.hidden;
   b.setAttribute('aria-expanded',String(!drawer.hidden));
 }else if(a==='prev')move(-1);
 else if(a==='next')move(1);
 else if(a==='auto'){if(S.timer)stopAuto();else startAuto();}
 else if(a==='laser'){S.laser=!S.laser;syncControls();}
 else if(a==='full')setFull(!S.full);
 else if(a==='min')setMinimized(!S.minimized);
 else if(a==='close')closePlayer();

 if(a==='play-list'&&S.playlist.length)S.playlistMode=true;
 else if(a==='present')S.playlistMode=false;
}
document.addEventListener('change',e=>{
 const p=e.target.closest?.('[data-sp-picker]');
 if(p){
   S.selected=p.value;
   $$('[data-sp-picker]').forEach(x=>{if(x!==p)x.value=S.selected;});
   if(p.closest('#study-presentation')&&S.selected){startFullscreen([S.selected]);S.playlistMode=false;}
   return;
 }
 if(e.target.matches?.('[data-sp-speed]')){
   S.interval=Number(e.target.value)||8000;
   if(S.timer){clearInterval(S.timer);S.timer=null;startAuto();}
 }
});
window.addEventListener('keydown',e=>{
 if(!S.dialog)return;
 const t=e.target;
 if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();
   if(S.full)setFull(false);
   else if(!$('.sp-drawer',S.dialog).hidden)$('.sp-drawer',S.dialog).hidden=true;
   else closePlayer();
   return;
 }
 if(t&&t.closest&&t.closest('input,textarea,[contenteditable="true"]'))return;
 if(t&&t.closest&&t.closest('select')){
   if(!(t.matches('[data-sp-picker]')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&flat().length))return;
 }
 if(S.minimized)return;
 if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();e.stopImmediatePropagation();move(1);}
 else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();e.stopImmediatePropagation();move(-1);}
 else if(e.key==='Home'&&flat().length){e.preventDefault();e.stopImmediatePropagation();S.index=0;renderSlide();}
 else if(e.key==='End'&&flat().length){e.preventDefault();e.stopImmediatePropagation();S.index=flat().length-1;renderSlide();}
},true);
window.addEventListener('hashchange',()=>{if(S.dialog&&!embedded)closePlayer();});


/* Browsable category rows for studies and pictures. */
let picturePromise=null;
function loadPictures(){
 if(!picturePromise){
   picturePromise=R.get('/bible-reader/data/tools.json').then(d=>{
     pictures=Array.isArray(d.catalog)?d.catalog:[];
     return pictures;
   }).catch(()=>{picturePromise=null;return [];});
 }
 return picturePromise;
}
function browserGroups(){
 const c=cat(),layers=c?.layers||{},groups=[],seen=new Set();
 for(const g of c?.categories||[]){
   const ids=(g.layers||[]).filter(id=>layers[id]&&id!=='btl-presentation-mode');
   ids.forEach(id=>seen.add(id));
   groups.push({id:g.id,label:clean(g.label||g.name||g.id),ids});
 }
 for(const id of Object.keys(layers)){
   if(seen.has(id)||id==='btl-presentation-mode')continue;
   const l=layers[id];
   let g=groups.find(x=>x.id===l.category);
   if(!g){
     g=groups.find(x=>x.id==='__more__');
     if(!g){g={id:'__more__',label:'More Studies',ids:[]};groups.push(g);}
   }
   g.ids.push(id);seen.add(id);
 }
 return groups;
}
function cardHtml(id){
 const selected=S.playlist.includes(id);
 let title,desc,src='',kind;
 if(isPicture(id)){
   const p=picture(id);
   title=clean(p.title);desc=clean(p.caption||p.ref||'');src=localSrc(R.versioned(R.imagePath(p.src)));kind='Picture';
 }else{
   const l=layer(id);
   title=name(id);desc=clean(l?.desc||'');
   const t=thumb(id)[0];if(t)src=localSrc(R.versioned(R.imagePath(t.src)));
   kind='Study';
 }
 return '<article class="sp-card '+(selected?'is-selected':'')+'" data-sp-card="'+esc(id)+'">'+
 '<button type="button" class="sp-card-open" data-sp-open="'+esc(id)+'" aria-label="Present '+esc(title)+'">'+
 '<span class="sp-card-image">'+(src?'<img src="'+esc(src)+'" alt="" loading="lazy" decoding="async">':'<span class="sp-card-placeholder" aria-hidden="true">📖</span>')+'</span>'+
 '<span class="sp-card-text"><span class="sp-card-kind">'+kind+'</span><strong>'+esc(title)+'</strong><span class="sp-card-desc">'+esc(desc)+'</span></span></button>'+
 '<label class="sp-check" title="Select '+esc(title)+'"><input type="checkbox" data-sp-check="'+esc(id)+'" aria-label="Select '+esc(title)+'"'+(selected?' checked':'')+'><span>Select</span></label></article>';
}
function matches(text,terms){const t=clean(text).toLowerCase();return terms.every(w=>t.includes(w));}
function updateScrollButtons(row){
 const track=$('.sp-track',row);if(!track)return;
 const left=$('[data-sp-scroll="-1"]',row),right=$('[data-sp-scroll="1"]',row);
 const state=row._sp;
 const more=state&&state.rendered<state.ids.length;
 left.disabled=track.scrollLeft<=2;
 right.disabled=!more&&track.scrollLeft+track.clientWidth>=track.scrollWidth-2;
}
function appendCards(row,count=24){
 const st=row._sp,track=$('.sp-track',row);
 if(!st||st.rendered>=st.ids.length)return;
 const next=st.ids.slice(st.rendered,st.rendered+count);
 track.insertAdjacentHTML('beforeend',next.map(cardHtml).join(''));
 st.rendered+=next.length;
}
function renderBrowser(host){
 if(!host||!host.isConnected)return;
 const input=$('[data-sp-search]',host);
 const query=input?.value||'';
 const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 const groups=browserGroups();
 const rows=[];
 for(const g of groups){
   const ids=g.ids.filter(id=>{
     if(!terms.length)return true;
     const l=layer(id);
     return matches([l.name,l.desc,l.sub,g.label].filter(Boolean).join(' '),terms);
   });
   if(ids.length)rows.push({id:g.id,label:g.label,ids,total:g.ids.length,type:'studies'});
 }
 const picIds=[];
 pictures.forEach((p,i)=>{
   if(!terms.length||matches([p.title,p.ref,p.caption,'Pictures'].join(' '),terms))picIds.push(PIC+i);
 });
 if(picIds.length||(!pictures.length&&!terms.length))rows.push({id:'__pictures__',label:'Pictures',ids:picIds,total:pictures.length,type:'pictures'});
 // Keep the picture gallery easy to find at the top, followed by every study category.
 rows.sort((a,b)=>(a.type==='pictures'?-1:0)-(b.type==='pictures'?-1:0));
 const box=$('[data-sp-rows]',host);
 box.innerHTML=rows.map((r,i)=>'<section class="sp-row" data-sp-row="'+esc(r.id)+'" aria-label="'+esc(r.label)+'">'+
 '<div class="sp-row-head"><h3>'+esc(r.label)+' <span class="sp-row-count">'+(terms.length?r.ids.length+' of '+r.total:r.total).toString()+'</span></h3>'+
 '<div class="sp-row-actions">'+(r.type==='pictures'?'<button type="button" class="btn small" data-sp-all-pictures>Present '+(terms.length?'matching':'all')+' pictures</button>':'')+
 '<button type="button" class="sp-arrow" data-sp-scroll="-1" aria-label="Scroll '+esc(r.label)+' left">‹</button><button type="button" class="sp-arrow" data-sp-scroll="1" aria-label="Scroll '+esc(r.label)+' right">›</button></div></div>'+
 '<div class="sp-track" tabindex="0" aria-label="'+esc(r.label)+' items"></div></section>').join('');
 $$('.sp-row',box).forEach((row,i)=>{
   row._sp={ids:rows[i].ids,rendered:0};
   appendCards(row,24);
   const track=$('.sp-track',row);
   track.addEventListener('scroll',()=>{
     if(track.scrollLeft+track.clientWidth>track.scrollWidth-900)appendCards(row,24);
     updateScrollButtons(row);
   },{passive:true});
 });
 const studies=new Set(rows.filter(r=>r.type==='studies').flatMap(r=>r.ids)).size;
 const summary=$('[data-sp-summary]',host);
 summary.textContent=(terms.length?'Search results: ':'')+studies+' studies · '+picIds.length.toLocaleString()+' pictures';
 if(!rows.length)box.innerHTML='<p class="sp-empty">No studies or pictures match your search.</p>';
 requestAnimationFrame(()=>$$('.sp-row',box).forEach(updateScrollButtons));
}
function syncSelection(){
 const selected=new Set(S.playlist);
 $$('[data-sp-card]').forEach(c=>{
   const on=selected.has(c.dataset.spCard);
   c.classList.toggle('is-selected',on);
   const input=$('[data-sp-check]',c);if(input)input.checked=on;
 });
 $$('[data-sp-selected]').forEach(el=>el.textContent=S.playlist.length+' selected');
 $$('[data-sp="start-selected"],[data-sp="clear-selected"]').forEach(b=>b.disabled=!S.playlist.length);
}
function startFullscreen(ids,playlistMode=false){
 ids=(ids||[]).filter(id=>layer(id));
 if(!ids.length)return;
 play(ids);
 S.playlistMode=playlistMode;
 S.laser=true;
 if(!S.full)setFull(true);
 syncControls();
}
function mountSetup(host){
 if(!host)return;
 host.innerHTML='<section class="sp-setup" data-sp-setup>'+
 '<div class="panel sp-browser-top"><h2>Choose What to Present</h2><p class="muted">Click any study or picture to present it now, or select multiple items from any categories.</p>'+
 '<input type="search" class="sp-search" data-sp-search placeholder="Search all studies and pictures…" aria-label="Search all studies and pictures">'+
 '<div class="sp-browser-picker">'+pickerHtml()+'<button type="button" class="btn small gold" data-sp="present">▶ Present Study</button><button type="button" class="btn small" data-sp="add">+ Add to Playlist</button></div>'+
 '<div class="sp-summary" data-sp-summary aria-live="polite"></div></div>'+
 '<div class="sp-selection" role="region" aria-label="Presentation selection"><div class="sp-selection-main"><strong data-sp-selected>0 selected</strong><button type="button" class="btn small" data-sp="toggle-queue" aria-expanded="false">View Queue</button><button type="button" class="btn small" data-sp="clear-selected" disabled>Clear</button><button type="button" class="btn small gold" data-sp="start-selected" disabled>▶ Start Presentation</button></div>'+
 '<div class="sp-selection-queue" hidden><div data-sp-queue></div></div></div>'+
 '<div data-sp-rows></div></section>';
 const setup=$('[data-sp-setup]',host);
 if(!host.closest('#study-presentation'))host.addEventListener('click',handleClick);
 let searchTimer=null;
 $('[data-sp-search]',setup).addEventListener('input',()=>{
   clearTimeout(searchTimer);
   searchTimer=setTimeout(()=>renderBrowser(setup),80);
 });
 setup.addEventListener('change',e=>{
   const cb=e.target.closest('[data-sp-check]');if(!cb)return;
   const id=cb.dataset.spCheck;
   if(cb.checked){if(!S.playlist.includes(id))S.playlist.push(id);}
   else S.playlist=S.playlist.filter(x=>x!==id);
   renderQueues();
 });
 renderQueues();renderBrowser(setup);
 Promise.all([refreshCatalog(),loadPictures()]).then(()=>{if(setup.isConnected)renderBrowser(setup);});
}
function openEmbedded(){
 document.documentElement.classList.add('sp-embedded');
 openPlayer();
 const q=new URLSearchParams(location.search);
 const id=q.get('study');
 S.laser=q.get('laser')==='1';
 refreshCatalog().then(()=>{
   if(id&&layer(id)){S.selected=id;updatePickers();play([id]);}
   else if(S.dialog){
     if(!$('[data-sp-setup]',S.dialog))renderSlide();
   }
   syncControls();
 });
}
R.studyPresentation={mountSetup,openEmbedded,play,embedded};
})();
