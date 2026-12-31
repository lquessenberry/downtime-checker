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
       if(window.GsScriptureConnections)window.GsScriptureConnections.addTo(c);
       S.catalog=c;
       if(R.catalog){
         Object.assign(R.catalog.layers,c.layers);
         if(Array.isArray(c.categories))R.catalog.categories=c.categories;
       }
     }
   }
 }catch(e){}
 if(!S.catalog)S.catalog=R.catalog;
 if(R.registerEmmausGuide){
   await R.registerEmmausGuide(R.catalog);
   if(S.catalog!==R.catalog)await R.registerEmmausGuide(S.catalog);
 }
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
 $$('script,style,iframe,object,embed,input,select,textarea,form,.card-actions,.list-tools,.filters,.seg,.sp-setup,[data-gs-present],.gs-launch-bible-head',root).forEach(el=>el.remove());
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
function slide(id,fn,timeline){return timeline?{id,render:fn,timeline}:{id,render:fn};}
function simple(id,title,meta,html,images=[],noImages=false){
 return slide(id,()=>({title:clean(title),meta:clean(meta),...prepare(html,images,noImages)}),{title:clean(title),date:clean(meta),section:''});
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

 if(id==='guide-road-to-emmaus'&&l.emmausGuide&&window.GsStudySteps){
   const guided=await window.GsStudySteps.guideModel(l.group);
   if(!guided)throw new Error('Study unavailable');
   const out=guided.entries.map(e=>slide(id,()=>({title:clean(e.title),meta:clean(e.date),...prepare(e.html,[],true)}),{title:clean(e.title),date:clean(e.date),section:''}));
   attachVisualData(id,l,guided,out);out.guided=true;return out;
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
       },{title:clean(e.title||l.name),date:clean(e.date),section:clean(e.section)}));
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
   attachVisualData(id,l,m,out);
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
function handleEmmausClick(e){
 const emmaus=e.target.closest('[data-sp-emmaus]');
 if(emmaus&&S.dialog&&S.dialog.contains(emmaus)){
   e.preventDefault();
   if(emmaus.dataset.spEmmaus==='open'&&R.emmausGuide&&R.emmausGuide()){
     const previous={segments:S.segments,index:S.index,playlistMode:S.playlistMode};
     play(['guide-road-to-emmaus']);
     S.playlistMode=false;
     S.emmausReturn={...previous,destination:S.segments};
   }else if(emmaus.dataset.spEmmaus==='back'&&S.emmausReturn){
     const saved=S.emmausReturn;S.emmausReturn=null;
     stopAuto();++S.generation;S.loading=false;
     disposeVisual($('.sp-timeline',S.dialog));
     $('.sp-stage',S.dialog).innerHTML='';
     S.segments=saved.segments;S.index=saved.index;S.playlistMode=saved.playlistMode;
     if(S.segments.some(seg=>!seg.slides))loadingChain=loadSegments(S.segments,S.generation);
     renderSlide();focusPlayer();
   }
   return true;
 }
 return false;
}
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
/* Interactive presentation timelines, generated from each study's stops. */
function timelineContext(){
 let offset=0;
 for(let k=0;k<S.segments.length;k++){
   const seg=S.segments[k];
   if(!seg.slides)break;
   if(S.index>=offset&&S.index<offset+seg.slides.length)return {seg,k,offset,local:S.index-offset};
   offset+=seg.slides.length;
 }
 return null;
}
function usesTimeline(ctx,data){
 if(!ctx||ctx.seg.slides.length<2)return false;
 const id=ctx.seg.id;
 return !isPicture(id)&&id!=='btl-image-gallery'&&!data.pictureOnly;
}
function timelineInfo(s){
 if(!s.timeline){
   try{const d=s.render();s.timeline={title:d.title,date:d.meta,section:''};}
   catch(e){s.timeline={title:name(s.id),date:'',section:''};}
 }
 return s.timeline;
}
function timelineDate(info,i){return info.date||info.section||('Stop '+(i+1));}

const DANIEL70=[
 {pattern:/\b457\s*BC\b/i,date:'457 BC',lines:['Decree','Artaxerxes'],color:'#f59e0b'},
 {pattern:/\b408\s*BC\b/i,date:'408 BC',lines:['Jerusalem','Rebuilt'],color:'#38bdf8'},
 {pattern:/\bAD\s*27\b/i,date:'AD 27',lines:['Messiah','Baptized'],color:'#3b82f6'},
 {pattern:/\bAD\s*31\b/i,date:'AD 31',lines:['✝ Cross','Midst of Week'],color:'#ef4444'},
 {pattern:/\bAD\s*34\b/i,date:'AD 34',lines:['Stephen','Gospel Out'],color:'#a855f7'}
];
function danielMapping(seg){
 if(seg.id!=='bp-daniel-70-weeks')return null;
 const used=new Set(),map=[];
 for(const def of DANIEL70){
   const i=seg.slides.findIndex((s,j)=>!used.has(j)&&def.pattern.test(timelineInfo(s).date||''));
   if(i<0)return null;
   used.add(i);map.push(i);
 }
 return {map,extra:seg.slides.map((s,i)=>i).filter(i=>!used.has(i))};
}
function timelineAttrs(seg,i){
 const info=timelineInfo(seg.slides[i]);
 return ' data-sp="timeline-jump" data-index="'+i+'" aria-label="'+esc('Go to stop '+(i+1)+': '+timelineDate(info,i)+' — '+info.title)+'"';
}
function danielSvg(seg,dm){
 const X=[76,198,424,552,684],y=326;
 const extra=dm.extra;
 const rows=Math.ceil(extra.length/2);
 const height=extra.length?498+rows*82:460;
 const arc=(x1,x2,h)=>{
   const c=(x1+x2)/2,rx=(x2-x1)/2,k=.5523;
   return 'M '+x1+' '+y+' C '+x1+' '+(y-h*k)+' '+(c-rx*k)+' '+(y-h)+' '+c+' '+(y-h)+
     ' C '+(c+rx*k)+' '+(y-h)+' '+x2+' '+(y-h*k)+' '+x2+' '+y;
 };
 const span=(a,b,h,col,labels,lx,ly,dash=false)=>{
   const from=dm.map[a],to=dm.map[b];
   return '<g class="sp-d-span" data-from="'+from+'" data-to="'+to+'">'+
    '<path d="'+arc(X[a],X[b],h)+'" fill="none" stroke="'+col+'" stroke-width="'+(dash?3:4)+'"'+(dash?' stroke-dasharray="8 6"':'')+'/>'+
    labels.map((t,j)=>'<text x="'+lx+'" y="'+(ly+j*23)+'" text-anchor="middle" fill="'+col+'" class="sp-d-arc-label">'+esc(t)+'</text>').join('')+
    '</g>';
 };
 let svg='<svg class="sp-daniel-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 '+height+'" role="group" aria-label="Daniel’s 70 Weeks interactive timeline">'+
 '<rect x="2" y="2" width="756" height="'+(height-4)+'" rx="14" fill="#0c162b" stroke="#8a7040" stroke-width="2"/>'+
 '<text x="380" y="43" text-anchor="middle" fill="#f3d58a" font-family="Georgia,serif" font-size="36" font-weight="700">Daniel’s 70 Weeks</text>';
 svg+=span(0,4,250,'#ef5350',['490 yrs (70 weeks)'],380,120);
 svg+=span(0,2,164,'#38bdf8',['483 yrs (69 weeks)'],250,215);
 svg+=span(0,1,100,'#38bdf8',['7 wks','(49 yrs)'],137,270,true);
 svg+=span(1,2,86,'#60a5fa',['62 wks','(434 yrs)'],311,273,true);
 svg+=span(2,4,151,'#60a5fa',['7 yrs (1 week)'],554,224);
 svg+=span(2,3,48,'#a855f7',[],0,0);
 svg+=span(3,4,48,'#a855f7',[],0,0);
 svg+='<text x="488" y="352" text-anchor="middle" fill="#e9d5ff" font-size="19" font-weight="700">3½ yrs</text>'+
 '<text x="618" y="352" text-anchor="middle" fill="#e9d5ff" font-size="19" font-weight="700">3½ yrs</text>'+
 '<g class="sp-d-cross" stroke="#fde047" stroke-width="6" stroke-linecap="round"><line x1="552" y1="235" x2="552" y2="326"/><line x1="531" y1="249" x2="573" y2="249"/></g>'+
 '<line x1="30" y1="'+y+'" x2="730" y2="'+y+'" stroke="#334155" stroke-width="7" stroke-linecap="round"/>'+
 '<line x1="76" y1="'+y+'" x2="684" y2="'+y+'" stroke="#a18b50" stroke-width="7" stroke-linecap="round"/>'+
 '<line class="sp-d-progress" x1="76" y1="'+y+'" x2="76" y2="'+y+'" stroke="#fde68a" stroke-width="7" stroke-linecap="round"/>';

 const node=(i,x,cy,date,lines,col,w,after=false)=>{
   const cross=!after&&i===dm.map[3];
   const base=after?cy+43:(cross?cy+65:cy+54);
   const top=cy+34;
   const bottom=base+50;
   return '<g class="sp-tl-node sp-d-node" role="button" tabindex="0"'+timelineAttrs(seg,i)+' style="--node:'+col+'">'+
    '<title>'+esc(date+' — '+timelineInfo(seg.slides[i]).title)+'</title>'+
    '<rect class="sp-d-hit" x="'+(x-w/2)+'" y="'+top+'" width="'+w+'" height="'+(bottom-top)+'" rx="12"/>'+
    '<circle cx="'+x+'" cy="'+cy+'" r="23" fill="transparent"/>'+
    (!after?'<line x1="'+x+'" y1="'+(cy+12)+'" x2="'+x+'" y2="'+(base-25)+'" stroke="'+col+'" stroke-width="3"/>':'')+
    '<circle class="sp-d-halo" cx="'+x+'" cy="'+cy+'" r="20"/>'+
    '<circle class="sp-d-dot" cx="'+x+'" cy="'+cy+'" r="'+(cross?13:10)+'" fill="'+col+'" stroke="#fff" stroke-width="3"/>'+
    '<text class="sp-d-date" x="'+x+'" y="'+base+'" text-anchor="middle" fill="'+(cross?'#fde047':'#f8fafc')+'" font-size="25" font-weight="800">'+esc(date)+'</text>'+
    lines.map((t,j)=>'<text class="sp-d-label" x="'+x+'" y="'+(base+23+j*21)+'" text-anchor="middle" fill="'+(after?'#5eead4':cross?'#fde047':'#fca5a5')+'" font-size="19" font-weight="700">'+esc(t)+'</text>').join('')+
    '</g>';
 };
 DANIEL70.forEach((def,j)=>{svg+=node(dm.map[j],X[j],y,def.date,def.lines,def.color,118);});
 if(extra.length){
   svg+='<rect x="18" y="456" width="724" height="'+(height-468)+'" rx="12" fill="#102b32" fill-opacity=".65" stroke="#2dd4bf" stroke-opacity=".65" stroke-dasharray="7 5"/>'+
   '<text x="380" y="480" text-anchor="middle" fill="#5eead4" font-size="18" font-weight="700">After the 70 Weeks</text>';
   extra.forEach((i,j)=>{
     const info=timelineInfo(seg.slides[i]);
     const row=Math.floor(j/2),col=j%2;
     const count=Math.min(2,extra.length-row*2);
     const x=count===1?30:30+col*358;
     const top=492+row*82;
     let label;
     if(/\bAD\s*66\b/i.test(info.date))label='Abomination Warning Sign';
     else if(/\bAD\s*70\b/i.test(info.date))label='City & Sanctuary Destroyed';
     else label=info.title.length>32?info.title.slice(0,30)+'…':info.title;
     svg+='<g class="sp-tl-node sp-d-node" role="button" tabindex="0"'+timelineAttrs(seg,i)+' style="--node:#2dd4bf">'+
      '<title>'+esc(timelineDate(info,i)+' — '+info.title)+'</title>'+
      '<rect class="sp-d-hit sp-d-after" x="'+x+'" y="'+top+'" width="'+(count===1?700:342)+'" height="72" rx="10"/>'+
      '<circle class="sp-d-halo" cx="'+(x+30)+'" cy="'+(top+36)+'" r="19"/>'+
      '<circle class="sp-d-dot" cx="'+(x+30)+'" cy="'+(top+36)+'" r="10" fill="#2dd4bf" stroke="#fff" stroke-width="3"/>'+
      '<text class="sp-d-date" x="'+(x+60)+'" y="'+(top+29)+'" fill="#f8fafc" font-size="23" font-weight="800">'+esc(timelineDate(info,i))+'</text>'+
      '<text class="sp-d-label" x="'+(x+60)+'" y="'+(top+55)+'" fill="#5eead4" font-size="19" font-weight="700">'+esc(label)+'</text></g>';
   });
 }
 return svg+'</svg>';
}

function genericTimeline(seg){
 return '<ol class="sp-tl-list">'+seg.slides.map((s,i)=>{
   const info=timelineInfo(s);
   return '<li><button type="button" class="sp-tl-node sp-tl-stop"'+timelineAttrs(seg,i)+'>'+
    '<span class="sp-tl-dot" aria-hidden="true">'+(i+1)+'</span>'+
    '<span class="sp-tl-copy"><span class="sp-tl-date">'+esc(timelineDate(info,i))+'</span>'+
    '<span class="sp-tl-title">'+esc(info.title)+'</span>'+
    (info.date&&info.section&&info.section!==info.date?'<span class="sp-tl-section">'+esc(info.section)+'</span>':'')+
    '</span></button></li>';
 }).join('')+'</ol>';
}
/* Study-specific maps and Nebuchadnezzar's statue. */
const STATUE_PARTS=[
 {key:'head',label:'Head of Gold',kingdom:'Babylon',color:'#f5c542',y:10,points:'43,2 57,2 59,18 56,21 44,21 41,18'},
 {key:'chest',label:'Chest & Arms of Silver',kingdom:'Medo-Persia',color:'#dbe4ef',y:26,points:'44,18 56,18 66,21 69,27 66,34 50,33 35,34 32,27 34,21'},
 {key:'belly',label:'Belly & Thighs of Bronze',kingdom:'Greece',color:'#d99a55',y:48,points:'39,34 61,34 64,56 62,64 52,64 50,59 48,64 38,64 35,56'},
 {key:'legs',label:'Legs of Iron',kingdom:'Imperial / Pagan Rome',color:'#94a3b8',y:73,points:'38,63 48,63 45,84 39,84 36,71 M'},
 {key:'feet',label:'Feet of Iron & Clay',kingdom:'Divided Kingdoms',color:'#c58b72',y:90,points:'39,83 45,83 46,91 41,96 30,95 30,91 M'},
 {key:'stone',label:'Stone Cut Without Hands',kingdom:'Everlasting Kingdom',color:'#7dd3fc',y:0,points:''}
];
function statuePartOf(e,id){
 const raw=e.raw||{},key=String(raw.id||'').toLowerCase();
 if(id==='bp-nebuchadnezzar-kingdoms'){
   const fixed={babylon:'head',persia:'chest',greece:'belly',rome:'legs',jerusalem:'feet',divided:'feet',papal:'feet','stone-first':'stone','stone-historicist':'stone'};
   if(fixed[key])return fixed[key];
 }
 const text=clean(raw.statue||'');
 if(text){
   if(/stone|everlasting/i.test(text))return 'stone';
   if(/head|gold/i.test(text))return 'head';
   if(/chest|breast|silver/i.test(text))return 'chest';
   if(/belly|thigh|brass|bronze/i.test(text))return 'belly';
   if(/feet|toes|clay|medieval/i.test(text))return 'feet';
   if(/leg|iron/i.test(text))return 'legs';
 }
 return null;
}
function statueFromTitle(title){
 const t=clean(title);
 if(/\bstone\b|everlasting kingdom|second coming/i.test(t))return 'stone';
 if(/babylon|head of gold/i.test(t))return 'head';
 if(/persia|silver/i.test(t))return 'chest';
 if(/greece|greek|macedon|bronze|brass/i.test(t))return 'belly';
 if(/divided|iron.*clay|medieval|papal/i.test(t))return 'feet';
 if(/rome|roman|iron/i.test(t))return 'legs';
 return null;
}
function attachVisualData(id,l,m,out){
 if(!m||!m.entries||out.length!==m.entries.length)return;
 const pins=[];
 const seen=new Set();
 const add=(i,lat,lon,title)=>{
   if(!Number.isInteger(i)||i<0||i>=out.length||!R.valid(lat,lon))return;
   const key=i+'|'+Number(lat)+'|'+Number(lon);
   if(seen.has(key))return;
   seen.add(key);
   pins.push({i,lat:Number(lat),lon:Number(lon),title:clean(title||m.entries[i].title)});
 };
 m.entries.forEach((e,i)=>add(i,e.lat,e.lon,e.title));
 (m.pins||[]).forEach(p=>add(p.entry,p.lat,p.lon,p.title));
 const lines=(m.lines||[]).filter(x=>x.pts&&x.pts.length>1);
 const shapes=(m.shapes||[]).filter(x=>x.pts&&x.pts.length>2);
 const statue=id==='bp-nebuchadnezzar-kingdoms'||
   ['bp-age-babylon-persia','bp-age-greece-diadochi','bp-age-rome-divided'].includes(id)||
   /nebuchadnezzar|daniel\s*2\b|four kingdoms|\bstatue\b/i.test(clean(l.name||'')+' '+id);
 let parts=[];
 if(statue){
   let previous=null;
   parts=m.entries.map(e=>{
     let p=statuePartOf(e,id);
     if(!p){
       const parent=m.entries.find(x=>x!==e&&x.raw&&x.raw.statue&&clean(x.title)===clean(e.section));
       if(parent)p=statuePartOf(parent,id);
     }
     if(!p)p=statueFromTitle(e.title);
     if(!p)p=previous;
     previous=p;
     return p;
   });
 }
 out.visual={pins,lines,shapes,statue:statue&&parts.some(Boolean),parts,custom:m.visual||null};
}
function isGeographicStudy(id){
 const l=layer(id)||{};
 const category=l.category||'';
 if(category==='bible-geography'||category==='bible-migrations'||category==='biblical-footsteps')return true;
 if(id.startsWith('ba-jrn-')||id.startsWith('bt-terr-')||id.startsWith('bt-wk-')||
    ['ba-archaeology','ba-table-of-nations','ba-languages','be-patriarchs','be-sodom','be-shur-havilah',
     'be-joshua','be-tribes','be-highways-geo','be-exile','be-return-exile','be-churches','be-paul',
     'be-apostles','be-pentecost','bp-rev-seven-eras','bp-battles-animated','bp-solomon-districts',
     'bp-levitical-cities','bp-deportations','bp-roman-legions','btl-distance','btl-elevation',
     'be-bible-books','be-burial-sites'].includes(id))return true;
 if(category==='bible-timeline'&&!/migration|journey|route/i.test(id+' '+clean(l.name)))return false;
 if(category==='bible-prophecy'||category==='bible-study-tools')return false;
 return /journey|migration|migrat|route|exodus|conquest|campaign|atlas|geograph|territor|footsteps|deportation|seven churches|7 churches/i.test(id.replace(/[-_]/g,' ')+' '+clean(l.name));
}
function visualModes(seg){
 const v=seg.slides.visual||{};
 const modes=[];
 if(v.custom)modes.push('custom');
 if(danielMapping(seg))modes.push('daniel');
 if(v.statue)modes.push('statue');
 const hasMap=Boolean((v.pins&&v.pins.length)||(v.lines&&v.lines.length)||(v.shapes&&v.shapes.length));
 const geo=hasMap&&isGeographicStudy(seg.id);
 if(geo)modes.push('map');
 if(!modes.includes('daniel'))modes.push('timeline');
 if(hasMap&&!modes.includes('map'))modes.push('map');
 return modes;
}
function visualMode(seg){
 const modes=visualModes(seg);
 return modes.includes(seg.visualMode)?seg.visualMode:modes[0];
}
function visualLabel(mode,seg){
 if(mode==='custom')return (seg&&seg.slides.visual.custom.label)||'Visual';
 return {daniel:'Timeline',timeline:'Timeline',map:'Map',statue:'Statue'}[mode]||'Timeline';
}
function stopStrip(seg){
 return '<div class="sp-visual-stops" aria-label="All study stops">'+seg.slides.map((s,i)=>{
   const info=timelineInfo(s);
   return '<button type="button" class="sp-strip-stop"'+timelineAttrs(seg,i)+' title="'+esc(timelineDate(info,i)+' — '+info.title)+'">'+
    '<span class="sp-strip-number">'+(i+1)+'</span><span class="sp-strip-copy"><b>'+esc(timelineDate(info,i))+'</b><span>'+esc(info.title)+'</span></span></button>';
 }).join('')+'</div>';
}
function statueHtml(seg){
 const parts=seg.slides.visual.parts;
 const targets={};
 STATUE_PARTS.forEach(p=>targets[p.key]=parts.indexOf(p.key));
 const src=R.versioned('/bible-release5/img/daniel2-statue.jpg');
 const shapes={
   head:'M46 2 Q50 1 54 2 L56 6 L58 17 L55 20 L50 22 L45 20 L42 17 L44 6 Z',
   chest:'M45 18 L50 21 L55 18 L65 21 Q69 25 68 29 L65 34 L50 33 L35 34 Q31 29 33 23 L35 21 Z',
   belly:'M39 34 L50 33 L61 33 L64 56 L62 62 L60 65 L54 64 L50 59 L47 64 L40 65 L37 61 L35 56 Z',
   legs:'M39 63 L47 63 L46 72 L44 83 L39 83 L37 71 Z M53 63 L61 63 L63 71 L61 83 L56 83 L54 72 Z',
   feet:'M39 83 L44 83 L46 90 L43 92 L40 95 L32 95 L30 92 L33 88 Z M56 83 L61 83 L67 89 L70 92 L69 95 L60 95 L55 91 L54 89 Z'
 };
 const attrs=p=>{
   const i=targets[p.key];
   return ' data-statue-part="'+p.key+'"'+(i>=0?timelineAttrs(seg,i):' aria-disabled="true"')+' style="--part:'+p.color+'"';
 };
 return '<div class="sp-statue-layout"><div class="sp-statue-frame"><div class="sp-statue-figure"><img src="'+esc(src)+'" alt="Nebuchadnezzar’s statue of Daniel 2">'+
  '<svg class="sp-statue-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" role="group" aria-label="Clickable parts of Nebuchadnezzar’s statue">'+
  STATUE_PARTS.filter(p=>p.key!=='stone').map(p=>'<path class="sp-statue-part"'+attrs(p)+' role="button" tabindex="'+(targets[p.key]>=0?'0':'-1')+'" d="'+shapes[p.key]+'" vector-effect="non-scaling-stroke"><title>'+esc(p.label+' — '+p.kingdom)+'</title></path>').join('')+
  '</svg></div></div><div class="sp-statue-keys">'+
  STATUE_PARTS.map(p=>{
    const i=targets[p.key];
    const kingdom=i>=0?timelineInfo(seg.slides[i]).title:p.kingdom;
    return '<button type="button" class="sp-statue-part sp-statue-key"'+attrs(p)+(i<0?' disabled':'')+'>'+
      (p.key==='stone'?'<svg class="sp-stone-icon" viewBox="0 0 64 48" aria-hidden="true"><path d="M8 34 L15 15 L32 5 L51 13 L59 32 L46 44 L19 43 Z" fill="#7dd3fc" stroke="#e0f2fe" stroke-width="2"/><path d="M15 15 L32 23 L51 13 M32 23 L30 43 M32 23 L59 32" fill="none" stroke="#e0f2fe" stroke-width="1.5"/></svg>':'<span class="sp-statue-swatch" aria-hidden="true"></span>')+
      '<span class="sp-statue-copy"><b>'+esc(p.label)+'</b><span>'+esc(i<0?p.kingdom+' · Not in this study':kingdom)+'</span></span></button>';
  }).join('')+'</div></div>'+stopStrip(seg);
}
function mapHtmlPresentation(seg){
 const base=R.basemap||'dark';
 return '<div class="sp-map-toolbar"><div class="sp-map-bases" role="group" aria-label="Presentation base map">'+
   Object.entries(R.presentationMaps.basemaps).map(([id,b])=>'<button type="button" data-sp="map-base" data-base="'+id+'" aria-pressed="'+(base===id)+'">'+esc(b.label)+'</button>').join('')+
   '</div></div><div class="sp-map-stage"><div class="sp-map-canvas" aria-label="Interactive map of '+esc(name(seg.id))+'"></div>'+
   '<div class="sp-map-controls"><button type="button" data-sp="map-in" aria-label="Zoom in presentation map">+</button><button type="button" data-sp="map-out" aria-label="Zoom out presentation map">−</button><button type="button" data-sp="map-all" aria-label="Show all locations on presentation map" title="Show all locations">⤢</button><button type="button" data-sp="map-current" aria-label="Center presentation map on current stop" title="Center on current stop">◎</button></div>'+
   '<div class="sp-map-note" hidden></div></div><div class="sp-map-credit"></div>'+stopStrip(seg);
}
function disposeVisual(panel){
 if(!panel||panel._disposed)return;
 panel._disposed=true;
 if(panel._custom){panel._custom.destroy();panel._custom=null;}
 const m=panel._map;
 if(m){
   if(m.observer)m.observer.disconnect();
   if(m.frame)cancelAnimationFrame(m.frame);
   try{m.map.remove();}catch(e){}
   panel._map=null;
 }
}
function mapColor(c,fallback='#e2b857'){return typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c)?c:fallback;}
function validMapPoint(p){return Array.isArray(p)&&R.valid(p[0],p[1]);}
function mapPoint(p){return [Math.max(-85,Math.min(85,Number(p[0]))),Number(p[1])];}

function applyPresentationBase(panel){
 const m=panel._map;if(!m||panel._disposed)return;
 const id=R.basemap||'dark';
 const b=R.presentationMaps.basemaps[id]||R.presentationMaps.basemaps.dark;
 const key=id==='dark'&&m.map.getZoom()>=16.5?'dark-detail':id;
 if(m.baseKey===key)return;
 m.baseKey=key;
 const credit=$('.sp-map-credit',panel);
 const attach=(defs,attribution,fallback)=>{
   (m.tiles||[]).forEach(t=>m.map.removeLayer(t));
   m.tiles=[];
   credit.textContent='Map: '+attribution;
   let errors=0,switched=false;
   defs.forEach((d,j)=>{
     const t=L.tileLayer(d.url,{maxZoom:19,maxNativeZoom:d.max,noWrap:true,keepBuffer:2,opacity:d.opacity==null?1:d.opacity,className:d.cls||'',referrerPolicy:'strict-origin-when-cross-origin'});
     if(fallback&&j===0)t.on('tileerror',()=>{
       errors++;
       if(switched||errors<3||panel._disposed||m.baseKey!==key||!m.tiles.includes(t))return;
       switched=true;attach(b.fallback,b.fallbackCredit,false);
     });
     m.tiles.push(t);t.addTo(m.map);
   });
 };
 if(key==='dark-detail')attach([{url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',max:19,cls:'map-dark-detail'}],'© OpenStreetMap contributors',false);
 else attach(b.layers,b.credit,true);
 $('.sp-map-stage',panel).dataset.basemap=id;
 $$('[data-sp="map-base"]',panel).forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.base===id)));
}
function geometryOwners(panel){
 const seg=panel._segment,v=seg.slides.visual;
 const byName=new Map();
 seg.slides.forEach((s,i)=>{
   const info=timelineInfo(s);
   [info.title,info.section].filter(Boolean).forEach(t=>{
     const k=clean(t).toLowerCase();
     if(!byName.has(k))byName.set(k,[]);
     byName.get(k).push(i);
   });
 });
 const nearest=p=>{
   let best=-1,dist=Infinity;
   for(const pin of v.pins){
     const d=(pin.lat-p[0])**2+((pin.lon-p[1])*Math.cos(p[0]*Math.PI/180))**2;
     if(d<dist){dist=d;best=pin.i;}
   }
   return best;
 };
 const associate=(g,kind)=>{
   if(Number.isInteger(g.entry))return [g.entry];
   const n=clean(g.name||'').toLowerCase();
   if(n&&byName.has(n))return byName.get(n);
   if(kind==='line'){
     // A connected journey passes through many stops; highlight the portion up to the current stop.
     if(v.lines.length===1&&v.pins.length>1)return [];
     const a=nearest(g.pts[0]),b=nearest(g.pts[g.pts.length-1]);
     return [...new Set([a,b].filter(i=>i>=0))];
   }
   const mid=g.pts[Math.floor(g.pts.length/2)];
   const i=nearest(mid);
   return i>=0?[i]:[];
 };
 return {lines:v.lines.map(g=>({...g,owners:associate(g,'line')})),shapes:v.shapes.map(g=>({...g,owners:associate(g,'shape')}))};
}
function fitPresentationMap(panel,points,maxZoom=12){
 const m=panel._map;if(!m||!points.length)return;
 const pts=points.filter(validMapPoint).map(mapPoint);
 if(!pts.length)return;
 let south=90,north=-90,west=180,east=-180;
 for(const p of pts){south=Math.min(south,p[0]);north=Math.max(north,p[0]);west=Math.min(west,p[1]);east=Math.max(east,p[1]);}
 const midLat=(south+north)/2,midLon=(west+east)/2;
 const cos=Math.max(.25,Math.cos(midLat*Math.PI/180));
 const minX=1.2/cos,minY=.9;
 if(east-west<minX){west=midLon-minX/2;east=midLon+minX/2;}
 if(north-south<minY){south=Math.max(-85,midLat-minY/2);north=Math.min(85,midLat+minY/2);}
 const crs=L.CRS.EPSG3857;
 const nw=crs.latLngToPoint(L.latLng(north,west),0),se=crs.latLngToPoint(L.latLng(south,east),0);
 const size=m.map.getSize();
 const W=Math.max(80,(size.x||300)-72),H=Math.max(80,(size.y||300)-72);
 const scale=Math.min(W/Math.max(se.x-nw.x,.000001),H/Math.max(se.y-nw.y,.000001));
 let z=Math.log2(scale);
 if(!Number.isFinite(z))z=3;
 z=Math.max(0,Math.min(maxZoom,z));
 const center=crs.pointToLatLng(L.point((nw.x+se.x)/2,(nw.y+se.y)/2),0);
 m.map.setView(center,z,{animate:false});
}
function showAllPresentationMap(panel){
 const v=panel._segment.slides.visual;
 const pts=v.pins.map(p=>[p.lat,p.lon]);
 for(const g of [...v.lines,...v.shapes]){
   // Sample very large geometry only for fitting; the full geometry is still drawn.
   const step=Math.max(1,Math.floor(g.pts.length/100));
   for(let j=0;j<g.pts.length;j+=step)pts.push(g.pts[j]);
   pts.push(g.pts[g.pts.length-1]);
 }
 fitPresentationMap(panel,pts,12);
}
function renderPresentationPins(panel){
 const m=panel._map;if(!m||panel._disposed||!panel.isConnected)return;
 const v=panel._segment.slides.visual,i=panel._active;
 const bounds=m.map.getBounds().pad(.15);
 const large=v.pins.length>250;
 const visible=large?v.pins.filter(p=>p.i===i||bounds.contains([p.lat,p.lon])):v.pins;
 m.pins.clearLayers();
 m.markers=new Map();
 for(const p of visible){
   const active=p.i===i;
   const size=active?38:(v.pins.length>80?22:28);
   const label=String(p.i+1);
   const icon=L.divIcon({
     className:'sp-map-pin'+(active?' is-active':p.i<i?' is-past':''),
     html:'<span>'+esc(label)+'</span>',
     iconSize:[size,size],iconAnchor:[size/2,size/2]
   });
   const marker=L.marker([p.lat,p.lon],{icon,keyboard:true,title:(p.i+1)+'. '+p.title,alt:(p.i+1)+'. '+p.title,zIndexOffset:active?10000:0,riseOnHover:true});
   marker.on('add',()=>{
     const el=marker.getElement();if(!el)return;
     el.setAttribute('data-sp','timeline-jump');
     el.setAttribute('data-index',String(p.i));
     el.setAttribute('aria-label','Go to stop '+(p.i+1)+': '+p.title);
     if(active)el.setAttribute('aria-current','step');
   });
   if(active){
     const t=document.createElement('span');t.textContent=p.title;
     marker.bindTooltip(t,{permanent:true,direction:'top',offset:[0,-size/2-3],className:'sp-map-active-label',opacity:1});
   }else{
     const t=document.createElement('span');t.textContent=(p.i+1)+'. '+p.title;
     marker.bindTooltip(t,{direction:'top',offset:[0,-size/2],className:'sp-map-label'});
   }
   marker.addTo(m.pins);
   if(!m.markers.has(p.i)||active&&!m.markers.get(p.i))m.markers.set(p.i,marker);
 }
}
function updatePresentationMap(panel,force=false){
 const m=panel._map;if(!m||panel._disposed)return;
 const i=panel._active,v=panel._segment.slides.visual;
 const changed=m.last!==i;
 const pins=v.pins.filter(p=>p.i===i);
 const note=$('.sp-map-note',panel);
 note.hidden=Boolean(pins.length);
 note.textContent=pins.length?'':'This stop has no specific map location. Use the stops below or the Timeline view.';
 if(changed||force){
   m.active.clearLayers();
   m.geometry.forEach(g=>{
     const on=g.owners.includes(i);
     g.layer.setStyle(g.kind==='shape'?
       {fillOpacity:on?.30:.10,opacity:on?.95:.45,weight:on?3:1.2}:
       {opacity:on?1:.55,weight:on?5:2.5,color:on?'#fde047':g.color,dashArray:on?null:'7 6'});
     if(on&&g.layer.bringToFront)g.layer.bringToFront();
   });
   // For journeys, emphasize the path traveled to the current stop.
   const primary=[];
   const seen=new Set();
   for(const p of v.pins){if(!seen.has(p.i)){seen.add(p.i);primary.push(p);}}
   const current=pins[0];
   let previous=null;
   for(const p of primary){if(p.i<i)previous=p;else break;}
   const associated=m.geometry.some(g=>g.kind==='line'&&g.owners.includes(i));
   if(current&&previous&&!associated&&isGeographicStudy(panel._segment.id)){
     const single=v.lines.length===1?v.lines[0]:null;
     if(single){
       const path=single.pts.filter(validMapPoint).map(mapPoint);
       const closest=p=>{
         let best=0,dist=Infinity;
         path.forEach((q,j)=>{const d=(q[0]-p.lat)**2+(q[1]-p.lon)**2;if(d<dist){dist=d;best=j;}});
         return best;
       };
       const a=closest(primary[0]),b=closest(current);
       const portion=a<=b?path.slice(a,b+1):path.slice(b,a+1).reverse();
       if(portion.length>1)L.polyline(portion,{color:'#fde047',weight:5,opacity:.95,interactive:false}).addTo(m.active);
     }else if(!v.lines.length&&/journey|jrn|migration|route|exodus|paul|churches/i.test(panel._segment.id+' '+name(panel._segment.id))){
       L.polyline([[previous.lat,previous.lon],[current.lat,current.lon]],{color:'#fde047',weight:4,dashArray:'8 6',interactive:false}).addTo(m.active);
     }
   }
   if(!m.initialized){
     showAllPresentationMap(panel);m.baseZoom=m.map.getZoom();m.initialized=true;
   }
   if(pins.length){
     const activeRoutes=m.geometry.filter(g=>g.owners.includes(i));
     if(pins.length>1||activeRoutes.length){
       fitPresentationMap(panel,[...pins.map(p=>[p.lat,p.lon]),...activeRoutes.flatMap(g=>g.pts)],Math.min(12,Math.max(m.baseZoom+2,6)));
     }else{
       const z=m.userZoom!=null?m.userZoom:Math.min(12,Math.max(m.baseZoom,Math.min(m.baseZoom+1,8)));
       const target=[current.lat,current.lon];
       const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
       m.map.setView(target,z,{animate:!reduce&&m.last!=null,duration:.35});
     }
   }else if(!m.initialized){
     showAllPresentationMap(panel);m.baseZoom=m.map.getZoom();m.initialized=true;
   }
   m.last=i;
   renderPresentationPins(panel);
 }
}
async function mountPresentationMap(panel){
 if(panel._map||panel._mounting||panel._disposed)return;
 panel._mounting=true;
 const ok=await R.presentationMaps.load();
 panel._mounting=false;
 if(panel._disposed)return;
 if(!panel.isConnected)return;
 if(!ok){
   const note=$('.sp-map-note',panel);note.hidden=false;
   note.textContent='The map could not be loaded. Select Timeline to continue the study.';
   return;
 }
 const host=$('.sp-map-canvas',panel);
 const map=L.map(host,{zoomControl:false,attributionControl:false,minZoom:0,maxZoom:19,zoomSnap:.25,zoomDelta:1,
   zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,scrollWheelZoom:false,
   doubleClickZoom:true,touchZoom:true,dragging:true,keyboard:false,worldCopyJump:false,
   maxBounds:[[-85.0511,-180],[85.0511,180]],maxBoundsViscosity:.7});
 map.setView([30,35],3,{animate:false});
 const m=panel._map={map,pins:L.layerGroup().addTo(map),active:L.layerGroup().addTo(map),geometry:[],last:null,initialized:false,tiles:[],baseKey:''};
 const geo=geometryOwners(panel);
 for(const g of geo.shapes){
   const pts=g.pts.filter(validMapPoint).map(mapPoint);if(pts.length<3)continue;
   const c=mapColor(g.color);
   const layer=L.polygon(pts,{color:c,fillColor:c,fillOpacity:.1,weight:1.2,interactive:g.owners.length>0}).addTo(map);
   if(g.owners.length)layer.on('click',()=>jumpTimeline(g.owners.includes(panel._active)?panel._active:g.owners[0]));
   m.geometry.push({...g,kind:'shape',layer,color:c});
 }
 for(const g of geo.lines){
   const pts=g.pts.filter(validMapPoint).map(mapPoint);if(pts.length<2)continue;
   const c=mapColor(g.color);
   const layer=L.polyline(pts,{color:c,weight:2.5,opacity:.65,dashArray:'7 6',interactive:false}).addTo(map);
   m.geometry.push({...g,kind:'line',layer,color:c});
 }
 map.on('zoomend',()=>applyPresentationBase(panel));
 map.on('moveend',()=>{if(panel._segment.slides.visual.pins.length>250)renderPresentationPins(panel);});
 host.addEventListener('wheel',e=>{
   if(!S.timelineFull&&!e.ctrlKey&&!e.metaKey)return;
   e.preventDefault();
   const z=Math.max(0,Math.min(19,map.getZoom()+(e.deltaY<0?1:-1)));
   m.userZoom=z;map.setZoom(z,{animate:false});
 },{passive:false});
 if(window.ResizeObserver){
   m.observer=new ResizeObserver(()=>{
     if(panel._disposed||!panel.isConnected)return;
     map.invalidateSize({animate:false,pan:false});
   });
   m.observer.observe(host);
 }
 applyPresentationBase(panel);
 map.invalidateSize({animate:false});
 updatePresentationMap(panel,true);
}
function centerStrip(panel){
 const strip=$('.sp-visual-stops',panel),active=strip&&$('.sp-strip-stop.is-active',strip);
 if(!strip||!active)return;
 const a=active.getBoundingClientRect(),b=strip.getBoundingClientRect();
 strip.scrollLeft+=a.left-b.left-(strip.clientWidth-a.width)/2;
}
function updateSpecialVisual(panel,ctx){
 const i=ctx.local;
 const strip=$('.sp-visual-stops',panel);
 if(strip){
   if(!panel._strip)panel._strip=Array.from(strip.children);
   const prev=panel._stripActive;
   if(prev==null)panel._strip.forEach((el,j)=>el.classList.toggle('is-active',j===i));
   else if(prev!==i){
     panel._strip[prev]?.classList.remove('is-active');
     panel._strip[prev]?.removeAttribute('aria-current');
   }
   panel._strip[i]?.classList.add('is-active');
   panel._strip[i]?.setAttribute('aria-current','step');
   panel._stripActive=i;
   centerStrip(panel);
 }
 if(panel._mode==='statue'){
   const parts=ctx.seg.slides.visual.parts,active=parts[i];
   $$('.sp-statue-part',panel).forEach(el=>{
    const key=el.dataset.statuePart;
    const indices=[];
    parts.forEach((p,j)=>{if(p===key)indices.push(j);});
    // If several stops share a part, clicking that part cycles through those stops.
    let target=indices[0];
    if(active===key&&indices.length>1)target=indices[(indices.indexOf(i)+1)%indices.length];
    if(target!=null){
      el.dataset.index=String(target);
      const p=STATUE_PARTS.find(x=>x.key===key);
      el.setAttribute('aria-label',p.label+' — '+p.kingdom+'. Go to stop '+(target+1)+': '+timelineInfo(ctx.seg.slides[target]).title);
    }
    el.classList.toggle('is-active',key===active);
    if(key===active)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
   });
 }
 if(panel._mode==='custom'){
   if(panel._custom)panel._custom.update(i);
   else panel._custom=ctx.seg.slides.visual.custom.mount($('.sp-custom-stage',panel),i,jumpTimeline);
 }
 if(panel._mode==='map'){
   if(panel._map){
     panel._map.map.invalidateSize({animate:false,pan:false});
     updatePresentationMap(panel);
   }else mountPresentationMap(panel);
 }
}
function switchVisual(mode){
 const ctx=timelineContext();if(!ctx||!visualModes(ctx.seg).includes(mode))return;
 ctx.seg.visualMode=mode;
 const stage=$('.sp-stage',S.dialog),top=stage.scrollTop;
 renderSlide();
 stage.scrollTop=top;
 const b=$$('[data-sp="visual-switch"]',S.dialog).find(el=>el.dataset.mode===mode);
 if(b)b.focus({preventScroll:true});
}
function presentationMapAction(a,b){
 const panel=$('.sp-timeline',S.dialog);if(!panel)return;
 if(a==='map-base'){
   const id=b.dataset.base;
   if(Object.prototype.hasOwnProperty.call(R.presentationMaps.basemaps,id)){
     R.presentationMaps.choose(id);
     applyPresentationBase(panel);
   }
   return;
 }
 const m=panel._map;if(!m)return;
 if(a==='map-in'||a==='map-out'){
   const z=Math.max(0,Math.min(19,m.map.getZoom()+(a==='map-in'?1:-1)));
   m.userZoom=z;m.map.setZoom(z,{animate:false});
 }else if(a==='map-all')showAllPresentationMap(panel);
 else if(a==='map-current'){m.userZoom=null;updatePresentationMap(panel,true);}
}

function timelinePanel(ctx){
 const seg=ctx.seg,mode=visualMode(seg),dm=mode==='daniel'?danielMapping(seg):null;
 const panel=document.createElement('aside');
 panel.className='sp-timeline sp-timeline-'+({daniel:'daniel',timeline:'generic',map:'map',statue:'statue',custom:'custom'}[mode]);
 panel.setAttribute('aria-label','Interactive study '+visualLabel(mode,seg).toLowerCase());
 panel._segment=seg;panel._slides=seg.slides;panel._daniel=dm;panel._mode=mode;
 const modes=visualModes(seg);
 const eyebrow={daniel:'Interactive Timeline',timeline:'Interactive Timeline',map:'Interactive 2D Map',statue:'Interactive Statue · Daniel 2',custom:mode==='custom'?esc(seg.slides.visual.custom.eyebrow):''}[mode];
 const hint={daniel:'Select any point on the timeline to go to that stop.',timeline:'Select any point on the timeline to go to that stop.',map:'Select any map pin or stop to go to that slide.',statue:'Select any part of the statue or any stop to go to that slide.',custom:mode==='custom'?esc(seg.slides.visual.custom.hint):''}[mode];
 panel.innerHTML=
  '<div class="sp-tl-head"><div><span class="sp-tl-eyebrow">'+eyebrow+'</span><h3>'+esc(name(seg.id))+'</h3></div>'+
   '<button type="button" class="btn small gold sp-tl-expand" data-sp="timeline-full" aria-pressed="false">⛶ Full-Screen Timeline</button></div>'+
  (modes.length>1?'<div class="sp-visual-switch" role="group" aria-label="Choose study visual">'+modes.map(m=>'<button type="button" data-sp="visual-switch" data-mode="'+m+'" aria-pressed="'+(m===mode)+'">'+esc(visualLabel(m,seg))+'</button>').join('')+'</div>':'')+
  '<div class="sp-tl-active"><span class="sp-tl-active-date"></span><strong class="sp-tl-active-title"></strong></div>'+
  '<div class="sp-tl-progress-row"><div class="sp-tl-progress" role="progressbar" aria-label="Study progress" aria-valuemin="1" aria-valuemax="'+seg.slides.length+'"><span></span></div><span class="sp-tl-count"></span></div>'+
  '<div class="sp-tl-scroll">'+(mode==='custom'?'<div class="sp-custom-stage"></div>'+stopStrip(seg):mode==='daniel'?danielSvg(seg,dm):mode==='map'?mapHtmlPresentation(seg):mode==='statue'?statueHtml(seg):genericTimeline(seg))+'</div>'+
  '<div class="sp-tl-hint">'+hint+'</div>';
 return panel;
}
function sizeVisual(panel){
 if(!panel||!panel.isConnected)return;
 const stage=panel.closest('.sp-stage');if(!stage)return;
 if(window.innerWidth<=800||S.timelineFull){panel.style.height='';return;}
 const cs=getComputedStyle(stage);
 const h=stage.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
 if(h>0)panel.style.height=Math.max(280,Math.floor(h))+'px';
}
let visualStageObserver=null,observedVisualStage=null;
function observeVisualStage(){
 const stage=S.dialog&&$('.sp-stage',S.dialog);
 if(!stage||!window.ResizeObserver||observedVisualStage===stage)return;
 if(visualStageObserver)visualStageObserver.disconnect();
 observedVisualStage=stage;
 visualStageObserver=new ResizeObserver(()=>{
   const panel=$('.sp-timeline',stage);
   if(panel){sizeVisual(panel);centerTimeline(panel);}
 });
 visualStageObserver.observe(stage);
}
function centerTimeline(panel=S.dialog&&$('.sp-timeline',S.dialog)){
 if(!panel||!panel.isConnected)return;
 const box=$('.sp-tl-scroll',panel);
 const active=$('.sp-tl-node.is-active',panel);
 if(!box||!active)return;
 if(panel._mode!=='timeline'){if(panel._mode==='map'||panel._mode==='statue'||panel._mode==='custom')centerStrip(panel);return;}
 const b=box.getBoundingClientRect(),a=active.getBoundingClientRect();
 if(!b.height||!b.width)return;
 if(box.scrollHeight>box.clientHeight+1){
   box.scrollTop+=a.top-b.top-(box.clientHeight-a.height)/2;
 }
 if(box.scrollWidth>box.clientWidth+1){
   box.scrollLeft+=a.left-b.left-(box.clientWidth-a.width)/2;
 }
}
function updateTimeline(panel,ctx){
 const i=ctx.local,n=ctx.seg.slides.length,info=timelineInfo(ctx.seg.slides[i]);
 panel.classList.toggle('is-expanded',Boolean(S.timelineFull));
 const button=$('.sp-tl-expand',panel);
 const fullName=(panel._mode==='map'||panel._mode==='statue'||panel._mode==='custom')?'Visual':'Timeline';
 button.textContent=S.timelineFull?'✕ Exit Full-Screen '+fullName:'⛶ Full-Screen '+fullName;
 button.setAttribute('aria-pressed',String(Boolean(S.timelineFull)));
 $('.sp-tl-active-date',panel).textContent=timelineDate(info,i);
 $('.sp-tl-active-title',panel).textContent=info.title;
 $('.sp-tl-count',panel).textContent='Stop '+(i+1)+' of '+n;
 const progress=$('.sp-tl-progress',panel);
 progress.setAttribute('aria-valuenow',String(i+1));
 $('span',progress).style.width=((i+1)/n*100)+'%';
 const set=(el,j)=>{
   el.classList.toggle('is-active',j===i);
   el.classList.toggle('is-past',j<i);
   if(j===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
 };
 if(panel._active==null){
   $$('.sp-tl-node',panel).forEach(el=>set(el,Number(el.dataset.index)));
   // Store references for fast updates on very large studies.
   panel._nodes=new Map($$('.sp-tl-node',panel).map(el=>[Number(el.dataset.index),el]));
 }else{
   const lo=Math.min(panel._active,i),hi=Math.max(panel._active,i);
   for(let j=lo;j<=hi;j++){const el=panel._nodes.get(j);if(el)set(el,j);}
 }
 panel._active=i;
 if(panel._mode==='map'||panel._mode==='statue'||panel._mode==='custom')updateSpecialVisual(panel,ctx);
 if(panel._daniel){
   const dm=panel._daniel;
   $$('.sp-d-span',panel).forEach(el=>{
     const a=Number(el.dataset.from),b=Number(el.dataset.to);
     el.classList.toggle('is-current',i===a||i===b);
     el.classList.toggle('is-future',i<a);
   });
   const pos=dm.map.indexOf(i),X=[76,198,424,552,684];
   const end=pos>=0?X[pos]:(i>dm.map[4]?X[4]:X[0]);
   $('.sp-d-progress',panel).setAttribute('x2',String(end));
 }
}
function studyContent(data){
 const root=container(data.body);
 const pics=(data.pictures||[]).map(p=>({...p}));
 $$('img',root).forEach(im=>{
   const src=im.getAttribute('src')||'';
   const fig=im.closest('figure');
   const caption=clean(fig?.querySelector('figcaption')?.textContent||im.alt||'');
   const key=src.split('?')[0];
   const existing=pics.find(p=>p.src.split('?')[0]===key);
   if(existing){if(!existing.caption&&caption)existing.caption=caption;}
   else if(src)pics.push({src,caption});
   const target=fig||im;
   let parent=target.parentElement;
   target.remove();
   while(parent&&parent!==root&&!clean(parent.textContent)&&!parent.querySelector('img,svg,table,hr')){
     const next=parent.parentElement;parent.remove();parent=next;
   }
 });
 const pictures=pics.length?'<section class="sp-study-pictures" aria-label="Study pictures"><h3>'+(pics.length===1?'Study Picture':'Study Pictures')+'</h3><div class="sp-study-picture-grid">'+
   pics.map((p,i)=>'<figure class="sp-study-picture'+(i===0?' sp-study-primary':'')+'"><img src="'+esc(p.src)+'" alt="'+esc(p.caption||data.title)+'" loading="'+(i===0?'eager':'lazy')+'">'+
    (p.caption&&p.caption!==data.title?'<figcaption>'+esc(p.caption)+'</figcaption>':'')+'</figure>').join('')+'</div></section>':'';
 return {body:root.innerHTML,pictures};
}
function jumpTimeline(i){
 const ctx=timelineContext();
 if(!ctx||!Number.isInteger(i)||i<0||i>=ctx.seg.slides.length)return;
 move(ctx.offset+i-S.index);
}
function toggleTimelineFull(on=!S.timelineFull){
 const d=S.dialog;if(!d)return;
 const stage=$('.sp-stage',d);
 if(on)S.timelineReturnScroll=stage.scrollTop;
 S.timelineFull=on;
 renderSlide();
 if(!on)stage.scrollTop=S.timelineReturnScroll||0;
 const b=$('.sp-tl-expand',d);
 if(b)b.focus({preventScroll:true});else focusPlayer();
}
window.addEventListener('resize',()=>{if(S.dialog)centerTimeline();});

function renderSlide(){
 const d=S.dialog;if(!d)return;
 const area=$('.sp-stage',d),s=current();
 if(!s){
   disposeVisual($('.sp-timeline',area));
   S.timelineFull=false;d.classList.remove('sp-timeline-full');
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
 const ctx=timelineContext();
 const segmentIndex=ctx?ctx.k:S.segments.findIndex(seg=>seg.slides&&seg.slides.includes(s));
 $('.sp-study',d).textContent=(S.segments.length>1?'Study '+(segmentIndex+1)+' of '+S.segments.length+' · ':'')+name(s.id);
 const timed=usesTimeline(ctx,data);
 if(!timed)S.timelineFull=false;
 d.classList.toggle('sp-timeline-full',Boolean(timed&&S.timelineFull));
 if(timed){
   const previous=$('.sp-timeline',area);
   const focused=document.activeElement;
   const restore=Boolean(previous&&focused&&previous.contains(focused)&&focused.matches('.sp-tl-node'));
   const reuse=previous&&previous._segment===ctx.seg&&previous._slides===ctx.seg.slides&&previous._mode===visualMode(ctx.seg);
   if(previous&&!reuse)disposeVisual(previous);
   const panel=reuse?previous:timelinePanel(ctx);
   const content=studyContent(data);
   area.innerHTML='<article class="sp-slide sp-with-timeline'+(S.timelineFull?' sp-expanded-timeline':'')+'">'+
    '<div class="sp-text">'+(data.meta?'<div class="sp-meta">'+esc(data.meta)+'</div>':'')+'<h2>'+esc(data.title)+'</h2>'+
    (content.pictures?'<button type="button" class="sp-picture-jump" data-sp="study-pictures">View study '+(data.pictures.length===1?'picture':'pictures')+' ↓</button>':'')+
    '<div class="sp-content">'+content.body+'</div>'+content.pictures+'</div></article>';
   $('.sp-slide',area).prepend(panel);
   sizeVisual(panel);
   observeVisualStage();
   updateTimeline(panel,ctx);
   centerTimeline(panel);
   if(restore){
     const active=panel._nodes&&panel._nodes.get(ctx.local);
     if(active)active.focus({preventScroll:true});
   }
   $$('.sp-study-picture img',area).forEach(im=>im.addEventListener('error',()=>{
     const section=im.closest('.sp-study-pictures');
     im.closest('.sp-study-picture')?.remove();
     if(section&&!section.querySelector('img')){section.remove();$('.sp-picture-jump',area)?.remove();}
   },{once:true}));
 }else{
 disposeVisual($('.sp-timeline',area));
 area.innerHTML='<article class="sp-slide '+(data.pictureOnly?'sp-picture-only':p?'sp-with-picture':'sp-text-only')+'">'+
   (p?'<figure class="sp-picture"><img src="'+esc(p.src)+'" alt="'+esc(p.caption||data.title)+'"><figcaption>'+esc(p.caption&&p.caption!==data.title?p.caption:'')+'</figcaption></figure>':'')+
   '<div class="sp-text">'+(data.meta?'<div class="sp-meta">'+esc(data.meta)+'</div>':'')+'<h2>'+esc(data.title)+'</h2><div class="sp-content">'+data.body+'</div></div></article>';
 }
 area.scrollTop=0;
 $$('.sp-text',area).forEach(el=>el.scrollTop=0);
 const im=$('.sp-picture img',area);
 if(im)im.addEventListener('error',()=>{im.closest('.sp-picture')?.remove();$('.sp-slide',area)?.classList.replace('sp-with-picture','sp-text-only');},{once:true});
 if(R.emmausGuide&&R.emmausGuide()){
   const text=$('.sp-text',area);
   if(text&&s.id==='btl-guided-stories'){
     text.insertAdjacentHTML('afterbegin','<p class="sp-emmaus-nav"><button type="button" class="guided-emmaus-link" data-sp-emmaus="open">The Road to Emmaus →</button></p>');
   }else if(text&&s.id==='guide-road-to-emmaus'&&S.emmausReturn&&S.emmausReturn.destination===S.segments){
     text.insertAdjacentHTML('afterbegin','<p class="sp-emmaus-nav"><button type="button" class="guided-emmaus-link" data-sp-emmaus="back">← Back to Guided Study</button></p>');
   }
 }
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
 S.timelineFull=false;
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
   if(S.timelineFull)toggleTimelineFull(false);else if(S.full)setFull(false);else closePlayer();
 });
 d.addEventListener('close',()=>{
   if(S.dialog===d&&!d.open&&!S.reopening)closePlayer();
 });
 d.addEventListener('click',e=>{
   // Keep presentation controls separate from the underlying study page.
   if(!handleEmmausClick(e))handleClick(e);
   e.stopPropagation();
 });
 d.showModal();
 renderQueues();renderSlide();
 return d;
}
function closePlayer(){
 const d=S.dialog;if(!d)return;
 stopAuto();
 disposeVisual($('.sp-timeline',d));
 if(native()===document.documentElement)exitNative();
 S.dialog=null;S.generation++;S.full=false;S.timelineFull=false;S.native=false;S.laser=false;S.loading=false;S.minimized=false;
 if(d.open)d.close();
 d.remove();
 S.segments=[];S.index=0;
 renderQueues();
 if(S.layerReturn){
   const ret=S.layerReturn;S.layerReturn=null;
   if(ret.trigger&&ret.trigger.isConnected){try{ret.trigger.focus({preventScroll:true});}catch(e){}}
   if(Math.abs(window.scrollY-ret.y)>1)window.scrollTo(window.scrollX,ret.y);
 }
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
 }else if(a==='timeline-jump')jumpTimeline(i);
 else if(a==='visual-switch')switchVisual(b.dataset.mode);
 else if(['map-base','map-in','map-out','map-all','map-current'].includes(a))presentationMapAction(a,b);
 else if(a==='timeline-full')toggleTimelineFull();
 else if(a==='study-pictures'){
   const stage=$('.sp-stage',S.dialog),pics=$('.sp-study-pictures',stage);
   if(pics)stage.scrollTo({top:stage.scrollTop+pics.getBoundingClientRect().top-stage.getBoundingClientRect().top-12,behavior:'smooth'});
 }
 else if(a==='prev')move(-1);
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
   if(S.timelineFull)toggleTimelineFull(false);
   else if(S.full)setFull(false);
   else if(!$('.sp-drawer',S.dialog).hidden)$('.sp-drawer',S.dialog).hidden=true;
   else closePlayer();
   return;
 }
 if(t&&t.closest&&t.closest('input,textarea,[contenteditable="true"]'))return;
 if(t&&t.closest&&t.closest('select')){
   if(!(t.matches('[data-sp-picker]')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&flat().length))return;
 }
 if(S.minimized)return;
 if((e.key==='Enter'||e.key===' ')&&t&&t.closest&&t.closest('svg [data-sp="timeline-jump"]')){
   e.preventDefault();e.stopImmediatePropagation();
   jumpTimeline(Number(t.closest('[data-sp="timeline-jump"]').dataset.index));
   return;
 }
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
function launchLayer(req,trigger){
 if(!req||!req.id)return;
 const id=req.id;
 if(!layer(id))return;
 if(S.dialog)closePlayer();
 const y=window.scrollY;
 play([id]);
 const d=S.dialog;if(!d)return;
 d.classList.add('sp-from-layer');
 d.setAttribute('data-sp-layer',id);
 S.layerReturn={trigger:trigger||null,y:y};
 const generation=S.generation;
 loadingChain.then(()=>{
   if(S.dialog!==d||S.generation!==generation)return;
   const seg=S.segments[0];
   if(seg&&(!seg.slides||!seg.slides.length)){
     const l=layer(id)||{};
     seg.slides=[simple(id,l.name||id,'','<p>'+esc(l.desc||'')+'</p>',thumb(id))];
     renderSlide();
   }
   if(req.title||Number.isInteger(req.index)){
     const all=flat();
     const want=clean(req.title||'').replace(/^\d+\.\s*/,'').toLowerCase();
     let idx=-1;
     if(want)idx=all.findIndex(s=>clean(timelineInfo(s).title||'').replace(/^\d+\.\s*/,'').toLowerCase()===want);
     if(idx<0&&Number.isInteger(req.index)&&req.index>=0&&req.index<all.length)idx=req.index;
     if(idx>0){S.index=idx;renderSlide();}
   }
 });
}
R.studyPresentation={mountSetup,openEmbedded,play,launchLayer,embedded};
})();
