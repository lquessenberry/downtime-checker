/* Specialized prophecy and study-tool pages for the Global Bible History reader. */
(function(){
"use strict";
const R=window.BibleReader;
const { $,$$,esc,clean,short,get,img,gallery,newModel,addEntry,addPin,line,polygon,details,valueHtml,table,switcher,globeButton,connect,valid,coords,dateOf,titleOf,imagesOf }=R;
const A='/bible-atlas/data/',T='/bible-tools/data/',R3='/bible-release3/data/',R5='/bible-release5/data/';
const churchViews=[['first','1st-Century Historical'],['historicist','Church Ages (Progressive Decline)'],['both','Side by Side']];
const prophecyViews=[['first','Scripture'],['historicist','History'],['both','Side by Side']];
const interpretationViews=[['first','First-Century View'],['historicist','Historicist View'],['both','Side by Side']];

function current(def='both'){if(!R.state.view)R.state.view=def;return R.state.view;}
function refs(v){return Array.isArray(v)?v.join('; '):(v||'');}
function para(v){return v?'<p>'+esc(v)+'</p>':'';}
function section(title,body,cls=''){return '<section class="panel '+cls+'">'+(title?'<h2>'+esc(title)+'</h2>':'')+body+'</section>';}

async function churches(id){
 const [d,p]=await Promise.all([get(T+'seven-churches-compare.json'),get(R5+'prophecy-kingdoms.json')]);
 const m=newModel(),view=current('both'),ages=d.churchAges;
 m.controls=switcher(churchViews,view);
 m.cardClass=view==='both'?'single':'';
 function historical(c,h,cardDate){
   const norm=x=>String(x||'').replace(/\s+/g,' ').trim().toLowerCase();
   const same=norm(c.ref)===norm(cardDate);
   return '<div class="church-part"><div class="eyebrow orange">1st-Century Historical'+(same||!c.ref?'':' · '+esc(c.ref))+'</div>'+
   (h?.meaning?'<p class="muted">Meaning: '+esc(h.meaning)+'</p>':'')+
   para(h?.detail||c.context)+
   '<div class="letter">'+d.columns.filter(col=>col.key!=='context').map(col=>'<div><b>'+esc(col.label)+'</b><p>'+esc(c[col.key])+'</p></div>').join('')+'</div>'+
   (c.cityHistory||[]).map(x=>'<div class="history-match"><h4>'+esc(x.title)+' <span class="scripture">'+esc(x.ref)+'</span></h4>'+(x.quote?'<blockquote>'+esc(x.quote)+'</blockquote>':'')+para(x.history)+'</div>').join('')+
   gallery([...(c.cityVisuals||[]),...(h?.historicalVisuals||[])])+ '</div>';
 }
 function age(a,cardTitle,cardDate){
   const norm=x=>String(x||'').replace(/\s+/g,' ').trim().toLowerCase();
   const sameDate=norm(a.dates)===norm(cardDate);
   const title=norm(cardTitle);
   const ageTitle=norm(a.title);
   const sameTitle=ageTitle&&(title===ageTitle||title.endsWith(' — '+ageTitle)||title.endsWith(' - '+ageTitle));
   return '<div class="church-part"><div class="eyebrow purple">Church Age'+(sameDate||!a.dates?'':' · '+esc(a.dates))+'</div>'+(sameTitle?'':'<h4 class="age-title">'+esc(a.title)+'</h4>')+
   '<p><span class="badge '+(a.faithful?'green':'')+'">'+esc(a.verdict)+'</span> '+esc(a.focus)+'</p>'+
   '<blockquote>'+esc(a.quote)+' <span class="scripture">'+esc(a.ref)+'</span></blockquote>'+para(a.text)+
   (a.prosperity?'<div class="callout prosperity"><h4>The Prosperity Gospel</h4>'+para(a.prosperity)+'</div>':'')+
   (a.cure?'<div class="callout"><h4>Christ’s three-part cure <span class="scripture">Revelation 3:18</span></h4><ol>'+a.cure.map(c=>'<li><b>'+esc(c.title)+':</b> '+esc(c.text)+'</li>').join('')+'</ol></div>':'')+
   (a.knock?'<blockquote>'+esc(a.knock)+' <span class="scripture">Revelation 3:20</span></blockquote>':'')+
   '<div class="field"><b>Connection to the original church</b><div>'+esc(a.parallel)+'</div></div>'+
   '<div class="field"><b>Faithful remnant</b><div>'+esc(a.remnant)+'</div></div>'+para(a.note)+gallery(a.visuals||[])+'</div>';
 }
 d.churches.forEach((c,i)=>{
   const a=ages.ages.find(x=>x.id===c.id)||ages.ages[i];
   const h=(p.sevenChurchesEras||[]).find(x=>String(x.name).replace(/^\d+\.\s*/,'').replace('Pergamos','Pergamum').toLowerCase()===c.id);
   const cardTitle=c.name+(view!=='first'?' — '+a.title:'');
   const cardDate=view==='first'?c.ref:a.dates;
   let html;
   if(view==='first')html=historical(c,h,cardDate);
   else if(view==='historicist')html=age(a,cardTitle,cardDate);
   else html='<div class="compare">'+historical(c,h,cardDate)+age(a,cardTitle,cardDate)+'</div>';
   const images=view==='historicist'?(a.visuals||[]):[...(c.cityVisuals||[]),...(view==='both'?(a.visuals||[]):[])];
   addEntry(m,c,{title:c.name+(view!=='first'?' — '+a.title:''),date:view==='first'?c.ref:a.dates,desc:view==='historicist'?a.text:(h?.summary||c.context),images,html});
 });
 if(d.patmos){
   const pa=d.patmos;
   const old=(p.sevenChurchesEras||[]).find(x=>/patmos/i.test(x.name));
   const pos=valid(pa.lat,pa.lon)?[Number(pa.lat),Number(pa.lon)]:old?[old.lat,old.lon]:[37.3095,26.547];
   addEntry(m,{...pa,lat:pos[0],lon:pos[1]},{title:pa.name,date:pa.ref,desc:'The island where John received the Revelation.',html:'<p class="scripture">'+esc(pa.ref)+'</p>'+(pa.cityHistory||[]).map(x=>'<h4>'+esc(x.title)+'</h4>'+para(x.history)).join('')+gallery(pa.cityVisuals||[])});
   const pat=m.pins.pop();
   m.lines.push({pts:[[pat.lat,pat.lon],...m.pins.map(x=>[x.lat,x.lon])],color:'#e2b857',name:'Patmos and the seven churches postal route'});
   m.pins.push(pat);
 }
 const g=ages.pattern;
 let before='';
 if(view!=='first'){
   const pts=ages.ages.map((a,i)=>[45+i*100,112-Number(a.level)]);
   before+=section('Progressive Decline & Remnant',
    '<div class="decline-direction"><span>Pentecost fire</span><span>↓ Overall spiritual decline</span><span>Lukewarm self-sufficiency</span></div>'+
    '<svg class="decline-chart" viewBox="0 0 690 125" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+pts.map(x=>x.join(',')).join(' ')+'" fill="none" stroke="#fb923c" stroke-width="3" vector-effect="non-scaling-stroke"/>'+pts.map((x,i)=>'<circle cx="'+x[0]+'" cy="'+x[1]+'" r="5" fill="'+(ages.ages[i].faithful?'#4ade80':'#fdba74')+'"/>').join('')+'</svg>'+
    '<div class="decline-steps">'+ages.ages.map((a,i)=>'<button type="button" class="decline-step '+(a.faithful?'faithful':'')+'" data-read="'+i+'"><b>'+(i+1)+'. '+esc(a.name)+'</b><span>'+esc(a.stage)+'</span><small>'+esc(a.dates)+'</small></button>').join('')+'</div>'+
    '<p class="muted"><span class="green-text">●</span> Green highlights faithful believers and revivals. A faithful remnant endured throughout every era. Dates are approximate.</p>'+para(ages.overlap),'decline');
 }
 before+=section(g.title,para(g.intro)+'<div class="compare">'+g.groups.map(x=>'<div class="callout '+(x.kind==='praise'?'praise':'')+'"><h4>'+esc(x.title)+'</h4>'+para(x.text)+'</div>').join('')+'</div>'+para(g.focusIntro)+'<div class="focus-list">'+ages.ages.map(a=>'<span><b>'+esc(a.name)+':</b> '+esc(a.focus)+'</span>').join('')+'</div>');
 if(id==='btl-seven-churches-compare'){
   before+=section('Seven Churches Side-by-Side Study Table',table(['Church',...(view!=='historicist'?d.columns.map(c=>c.label):[]),...(view!=='first'?['Church Age','Characteristics','Faithful Remnant']:[])],d.churches.map((c,i)=>{
     const a=ages.ages[i];
     return ['<button class="text-button" data-read="'+i+'">'+esc(c.name)+'</button>',...(view!=='historicist'?d.columns.map(col=>esc(c[col.key])):[]),...(view!=='first'?[esc(a.title+' · '+a.dates),esc(a.stage),esc(a.remnant)]:[])];
   })));
 }
 m.before=before;
 m.intro=para(view==='historicist'?ages.intro:d.intro);
 m.credit=d.credit;
 return m;
}

function chapterHtml(ch,e,visuals){
 if(!e)return '';
 return '<div class="chapter"><div class="chapter-head"><h4>'+esc(ch?.name||'')+'</h4><span class="scripture">'+esc(e.label||refs(e.refs))+'</span></div>'+
 gallery((e.visuals||[]).map(k=>typeof k==='string'?visuals[k]:k))+
 (e.quote?'<blockquote>'+esc(e.quote)+'</blockquote>':'')+
 (e.scripture?para(e.scripture):'')+
 (e.history?'<div class="field"><b>History</b><div>'+esc(e.history)+'</div></div>':'')+
 (e.refs?'<p class="scripture">'+esc(refs(e.refs))+'</p>':'')+'</div>';
}
async function kingdoms(){
 const d=await get(R5+'prophecy-kingdoms-unified.json'),m=newModel();
 const view=current('first'),chapter=R.state.chapter||'all';
 const views=view==='both'?['first','historicist']:[view];
 m.controls=switcher(interpretationViews,view);
 const entry=(v,id,ch)=>d.overrides?.[v]?.[id]?.[ch]||d.stops[id].chapters?.[ch]||null;
 const relevant=(v,id)=>chapter==='all'||!!entry(v,id,chapter);
 const ids=[];
 for(const v of views)for(const id of d.views[v].stops)if(relevant(v,id)&&!ids.includes(id))ids.push(id);
 const index={};
 const groups=[];
 if(view==='both'){
   const used=new Set();
   for(const id of ids){
     if(used.has(id))continue;
     let pair=[id];
     if(id==='jerusalem')pair=['jerusalem','divided','papal'];
     if(id==='divided'||id==='papal')pair=['divided','papal','jerusalem'];
     if(id==='stone-first'||id==='stone-historicist')pair=['stone-first','stone-historicist'];
     pair=pair.filter(x=>ids.includes(x));pair.forEach(x=>used.add(x));groups.push(pair);
   }
 }else ids.forEach(id=>groups.push([id]));
 function detail(v,id,cardTitle,cardDate){
   const s=d.stops[id];
   const norm=x=>String(x||'').replace(/\s+/g,' ').trim().toLowerCase();
   const sameTitle=norm(s.name)===norm(cardTitle)||norm(s.short)===norm(cardTitle);
   const sameDate=norm(s.dateLabel)===norm(cardDate);
   let h='<div class="kingdom-part"><div class="eyebrow '+(v==='first'?'orange':'purple')+'">'+esc(d.views[v].name)+'</div>'+(sameTitle?'':'<h3>'+esc(s.name)+'</h3>')+(sameDate||!s.dateLabel?'':'<p class="date">'+esc(s.dateLabel)+'</p>')+gallery((s.visuals||[]).map(k=>d.visuals[k]))+para(s.history);
   const chs=chapter==='all'?d.chapters.filter(c=>c.id!=='all'):d.chapters.filter(c=>c.id===chapter);
   for(const ch of chs)h+=chapterHtml(ch,entry(v,id,ch.id),d.visuals);
   if(chapter==='dan11'){
     for(const x of d.daniel11||[])if(x.stop===id)h+=chapterHtml({name:'Daniel 11 — '+x.name},x.entry,d.visuals);
   }
   if(id==='jerusalem'&&(chapter==='all'||chapter==='rev17'))h+='<h4>The Seven Kings — Revelation 17:10</h4>'+table(['King','Date','Status'],d.caesars.map(c=>[esc(c.name),esc(c.dateLabel),esc(c.status)]));
   if(id==='papal'&&(chapter==='all'||chapter==='rev17'))h+='<h4>The Seven Heads — Revelation 17:9–10</h4>'+table(['Head','Place','Date'],d.sevenHeads.map(c=>[esc(c.name),esc(c.place),esc(c.dateLabel)]));
   return h+'</div>';
 }
 for(const group of groups){
   const first=d.stops[group[0]];
   const cardTitle=view==='both'?group.map(id=>d.stops[id].short||d.stops[id].name).filter((x,j,a)=>a.indexOf(x)===j).join(' / '):first.name;
   const cardDate=first.dateLabel||'';
   let html='';
   if(view==='both'){
     html='<div class="compare">'+views.map(v=>'<div>'+group.filter(id=>d.views[v].stops.includes(id)&&relevant(v,id)).map(id=>detail(v,id,cardTitle,cardDate)).join('')+'</div>').join('')+'</div>';
   }else html=detail(view,group[0],cardTitle,cardDate);
   const pins=group.flatMap(id=>d.stops[id].pins||[]);
   const c=coords(pins[0])||coords(first.camera);
   const i=addEntry(m,first,{title:cardTitle,date:cardDate||undefined,coords:c,pin:false,images:(first.visuals||[]).map(k=>d.visuals[k]).filter(Boolean),desc:first.history,html});
   group.forEach(id=>index[id]=i);
   const seen=new Set();
   for(const id of group){
     const s=d.stops[id];
     for(const p of s.pins||[]){
       const k=p.name+'|'+p.lat+'|'+p.lon;
       if(!seen.has(k)){seen.add(k);addPin(m,p,i);}
     }
     for(const t of s.territories||[])polygon(m,t.coords,'lonlat',t.color||s.color,i);
   }
 }
 const routeSeen=new Set();
 for(const v of views)for(const r of d.routes[v]||[]){
   if(chapter!=='all'&&(!relevant(v,r.from)||!relevant(v,r.to)))continue;
   const k=r.from+'>'+r.to;if(routeSeen.has(k))continue;routeSeen.add(k);
   line(m,r.points,'lonlat',view==='both'?d.views[v].color:'#e2b857',r.name);
 }
 if(chapter==='dan11'){
   for(const x of d.daniel11||[]){
     if(index[x.stop]!=null)for(const p of x.pins||[])addPin(m,p,index[x.stop]);
   }
 }
 const bands=[['head',0,20,'Head of Gold','Babylon'],['chest',20,34,'Silver Chest & Arms','Medo-Persia'],['belly',34,63.5,'Bronze Belly & Thighs','Greece'],['legs',63.5,83.5,'Legs of Iron','Imperial / Pagan Rome'],['feet',83.5,100,'Iron & Clay Feet','Iron & Clay']];
 function target(part){
   const v=view==='historicist'?'historicist':'first';
   const map={head:'babylon',chest:'persia',belly:'greece',legs:'rome',feet:v==='first'?'jerusalem':'divided',stone:v==='first'?'stone-first':'stone-historicist'};
   let id=map[part];
   if(index[id]==null&&part==='feet')id=['jerusalem','divided','papal'].find(x=>index[x]!=null);
   return index[id];
 }
 function targetButton(part,inner,cls,style=''){
   const i=target(part);
   return '<button type="button" class="'+cls+'" '+(i!=null?'data-read="'+i+'"':'disabled')+' aria-label="'+esc(part==='stone'?'The Stone — Everlasting Kingdom':bands.find(b=>b[0]===part)[3])+'" style="'+style+'">'+inner+'</button>';
 }
 const statue='<div class="statue-layout"><div class="statue"><div class="statue-photo">'+img('/bible-release5/img/daniel2-statue.jpg','Daniel 2 statue: gold head, silver chest and arms, bronze belly and thighs, iron legs, and iron and clay feet')+bands.map(b=>targetButton(b[0],'<span>'+esc(b[3])+'</span>','statue-zone','top:'+b[1]+'%;height:'+(b[2]-b[1])+'%')).join('')+'</div>'+targetButton('stone','The Stone — Everlasting Kingdom','btn gold stone')+'</div><div class="statue-info"><div class="eyebrow">DANIEL 2</div><h2>Nebuchadnezzar’s Dream</h2>'+para(d.intro)+'<p class="muted">Select any part of the statue to read about its kingdom.</p><div class="statue-keys">'+bands.map(b=>targetButton(b[0],'<b>'+esc(b[3])+'</b><span>'+esc(b[4])+'</span>','statue-key')).join('')+'</div></div></div>';
 m.before=section('', '<div class="filters" role="group" aria-label="Filter by chapter">'+d.chapters.map(c=>'<button type="button" class="chip '+(chapter===c.id?'active':'')+'" data-action="chapter" data-value="'+esc(c.id)+'" aria-pressed="'+(chapter===c.id)+'">'+esc(c.name)+'</button>').join('')+'</div>'+statue,'statue-panel');
 m.cardClass='single';m.listTitle='Kingdoms';m.credit=d.credit;
 return m;
}

function ruleHtml(d){
 let h=para(d.intro)+para(d.separation);
 const r=d.rule||d.prophecyRule;
 if(r){
   h+='<div class="callout"><h3>'+esc(r.title)+'</h3>'+para(r.formula)+(r.refs?'<p class="scripture">'+esc(refs(r.refs))+'</p>':'');
   if(r.breakdown)h+=table(['Period','Calculation','Span'],r.breakdown.map(b=>[esc(b.label),esc(b.calc),esc(b.span)]));
   h+='</div>';
 }
 return h;
}
function sectionSmall(t,h){return '<div class="substudy"><h4>'+esc(t)+'</h4>'+h+'</div>';}
function milestoneHtml(e,view){
 let h='';
 if(e.place)h+='<p class="muted">📍 '+esc(e.place)+'</p>';
 const scripture=(e.verseLabel||e.refs?'<p class="scripture">'+esc(e.verseLabel||refs(e.refs))+'</p>':'')+(e.verseText?'<blockquote>'+esc(e.verseText)+'</blockquote>':'')+para(e.scripture||e.verseExplain)+para(e.extraNote&& !e.verseText?e.extraNote:'');
 const history=para(e.history||e.summary)+(e.rulers?'<div class="field"><b>Rulers</b><div>'+esc(e.rulers)+'</div></div>':'')+(e.sNote?para(e.sNote):'');
 if(view==='first')h+=sectionSmall('Scripture',scripture||para(e.summary));
 else if(view==='historicist')h+=sectionSmall('History',history);
 else h+='<div class="compare">'+sectionSmall('Scripture',scripture||para(e.summary))+sectionSmall('History',history)+'</div>';
 if(e.mathFormula||e.mathBadge)h+='<div class="callout"><b>'+esc(e.mathBadge||'Chronology')+'</b>'+para(e.mathFormula)+'</div>';
 if(e.extraNote&&e.verseText)h+=para(e.extraNote);
 if(e.secondary?.length)h+='<div class="field"><b>Related locations</b><div>'+e.secondary.map(s=>esc(s.name)+(s.dateLabel?' ('+esc(s.dateLabel)+')':'')).join(' · ')+'</div></div>';
 return h+gallery(imagesOf(e));
}
function addMilestones(m,d,view,sectionName=''){
 for(const e of d.milestones||[]){
   const i=addEntry(m,e,{section:sectionName,html:milestoneHtml(e,view)});
   for(const s of e.secondary||[])addPin(m,{...s,desc:e.summary||e.history||''},i);
 }
 for(const r of d.routes||[])line(m,r.points,'lonlat',r.color,r.name);
}
async function daniel(id){
 const m=newModel();
 if(id==='bp-1260-prophecy'){
   const all=await get(R5+'prophecy-1260.json'),view=current('first');
   m.controls=switcher([['first','Days — First Century'],['historicist','Years — Historicist'],['both','Side by Side']],view);
   const sets=view==='both'?[all['bp-1260-days-first-century'],all['bp-1260-years-historicist']]:[all[view==='first'?'bp-1260-days-first-century':'bp-1260-years-historicist']];
   m.before='<div class="'+(view==='both'?'compare':'')+'">'+sets.map(d=>section(d.title,ruleHtml(d))).join('')+'</div>';
   if(view==='both'){
     const cols=sets.map(d=>{const start=m.entries.length;addMilestones(m,d,'both',d.title);return {d,start,end:m.entries.length};});
     m.custom='<div class="compare">'+cols.map(c=>'<div><h2>'+esc(c.d.title)+'</h2><div class="stack">'+m.entries.slice(c.start,c.end).map((e,j)=>R.card(e,c.start+j)).join('')+'</div></div>').join('')+'</div>';
   }else addMilestones(m,sets[0],'both');
   m.credit=[...new Set(sets.map(d=>d.credit).filter(Boolean))].join(' · ');
   return m;
 }
 if(id==='bp-daniel-70-weeks'){
   const d=await get(R5+'daniel-70-weeks.json'),view=current('both');
   m.controls=switcher(prophecyViews,view);
   m.before=section('The Seventy Weeks',ruleHtml(d));
   for(const e of d.milestones)addEntry(m,e,{html:milestoneHtml(e,view)});
   for(const r of d.routes||[])line(m,r.points,'lonlat',r.color,r.name);
   m.after=section('Scripture and History Compared', '<div class="stack">'+(d.comparisons||[]).map(c=>'<article class="card"><h3>'+esc(c.topic)+'</h3><p class="scripture">'+esc(refs(c.refs))+'</p>'+
     (view==='both'?'<div class="compare">'+sectionSmall('Scripture','<blockquote>'+esc(c.matthewQuote)+'</blockquote>')+sectionSmall('History',para(c.josephusText)+'<p class="muted">'+esc(c.josephusCitation)+'</p>')+'</div>':view==='first'?'<blockquote>'+esc(c.matthewQuote)+'</blockquote>':para(c.josephusText)+'<p class="muted">'+esc(c.josephusCitation)+'</p>')+
     gallery(c.historicalVisuals||[])+'</article>').join('')+'</div>');
   m.credit=d.credit;return m;
 }
 const all=await get(R5+'prophecy-daniel11.json'),d=all[id]||Object.values(all)[0],view=current('both');
 m.controls=switcher(prophecyViews,view);
 m.before=section(d.title,ruleHtml(d));
 addMilestones(m,d,view);
 m.after=(d.notes||[]).map(n=>{
   const paras=(n.paragraphs||[]).map(p=>'<p>'+(p.label?'<b>'+esc(p.label)+'</b> ':'')+esc(p.text)+'</p>').join('');
   const views=(n.viewpoints||[]).length?'<div class="viewpoint-grid">'+n.viewpoints.map(v=>'<article class="viewpoint"><div class="eyebrow">'+esc(v.label)+'</div>'+(v.span?'<p class="date">'+esc(v.span)+'</p>':'')+(v.paragraphs||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+'</article>').join('')+'</div>':'';
   return section(n.title, paras+views+'<p class="scripture">'+esc(refs(n.refs))+'</p>');
 }).join('');
 m.cardClass=view==='both'?'single':'';m.credit=d.credit;
 return m;
}
async function jerusalem(){
 const m=await R.generic('fj-prophecy-fall-jerusalem'),d=await get('/bible-reader/data/fj-prophecy-fall-jerusalem.json');
 const view=current('both');m.controls=switcher(prophecyViews,view);
 for(const e of m.entries){
   const p=e.raw;
   const sc='<p class="scripture">'+esc(p.sRef)+'</p>'+(p.sQuote?'<blockquote>'+esc(p.sQuote)+'</blockquote>':'')+para(p.sNote);
   const hi=para(p.hText)+(p.witnesses?'<div class="field"><b>Witnesses</b><div>'+valueHtml(p.witnesses)+'</div></div>':'');
   e.html=(p.place?'<p class="muted">📍 '+esc(p.place)+'</p>':'')+(view==='both'?'<div class="compare">'+sectionSmall('Scripture',sc)+sectionSmall('History',hi)+'</div>':view==='first'?sc:hi)+gallery(e.images);
 }
 m.cardClass=view==='both'?'single':'';
 m.after=section('Signs in the Sky — AD 66',gallery((d.extra?.sky||[]).map(x=>({...x,caption:x.quote||x.alt}))))+
 section('The Olivet Discourse — Scripture and History',table(['Topic',...(view!=='historicist'?['Scripture']:[]),...(view!=='first'?['History']:[])],(d.extra?.olivetRows||[]).map(r=>[esc(r.topic),...(view!=='historicist'?['<b>'+esc(r.refs)+'</b><p>'+esc(r.quote)+'</p>']:[]),...(view!=='first'?[esc(r.hist)+(r.josephus?'<p>'+esc(r.josephus)+'</p>':'')]:[])])));
 return m;
}
async function jesus(){
 const d=await get(R5+'prophecy-jesus-fulfilled.json'),m=newModel();
 const cat=R.state.propCategory||'all';
 m.intro='<div class="jesus-intro">'+gallery([{src:d.header.image,caption:d.header.caption,title:d.header.alt}])+ '<div>'+para(d.source)+para(d.chronology)+'</div></div>';
 m.before=section(d.probability.title,'<div class="probability">'+d.probability.cards.map(c=>'<div class="callout"><span class="muted">'+esc(c.label)+'</span><strong>'+esc(c.value)+'</strong><p>'+esc(c.detail)+'</p><small>'+esc(c.explanation)+'</small></div>').join('')+'</div>'+para(d.probability.summary)+'<details><summary>How these probabilities are calculated</summary>'+para(d.probability.calculation)+para(d.probability.caveat)+'</details>');
 for(const l of d.locations){
   addEntry(m,l,{noImages:true,html:'<p>'+esc(l.desc)+'</p><p class="scripture">'+esc(l.scripture)+'</p><p class="muted">'+esc(l.count)+' prophecies associated with this location</p><button type="button" class="btn small" data-action="prop-location" data-value="'+esc(l.id)+'">Show prophecies for this location</button>'});
 }
 m.custom='<section class="panel"><h2>Dated Locations</h2><div class="location-grid">'+m.entries.map((e,i)=>'<article class="location-card" id="entry-'+i+'" tabindex="-1"><span class="date">'+esc(e.date)+'</span><h3>'+esc((i+1)+'. '+e.title)+'</h3>'+e.html+globeButton(e)+'</article>').join('')+'</div></section>'+
 '<section class="panel" id="prophecy-list"><div class="list-tools"><h2>All '+d.prophecies.length+' Messianic Prophecies</h2><input type="search" id="prop-search" aria-label="Search messianic prophecies" placeholder="Search all 365 prophecies…" value="'+esc(R.state.propQuery||'')+'"></div><div class="filters"><button type="button" class="chip '+(cat==='all'?'active':'')+'" data-action="prop-cat" data-value="all">All ('+d.prophecies.length+')</button>'+d.categories.map(c=>'<button type="button" class="chip '+(cat===c.id?'active':'')+'" data-action="prop-cat" data-value="'+esc(c.id)+'">'+esc(c.name)+' ('+esc(c.count)+')</button>').join('')+'</div><div id="prop-location"></div><div id="prop-results"></div></section>';
 function render(){
   const box=$('#prop-results');if(!box)return;
   const q=(R.state.propQuery||'').toLowerCase().trim(),terms=q.split(/\s+/).filter(Boolean);
   const loc=R.state.propLocation;
   const list=d.prophecies.filter(p=>(!R.state.propCategory||R.state.propCategory==='all'||p.category===R.state.propCategory)&&(!loc||p.location===loc)&&terms.every(t=>JSON.stringify(p).toLowerCase().includes(t)));
   const limit=R.state.propLimit||50;
   $('#prop-location').innerHTML=loc?'<p class="callout">Location: <b>'+esc(d.locations.find(l=>l.id===loc)?.name)+'</b> <button type="button" class="text-button" data-action="prop-location" data-value="">Clear location</button></p>':'';
   box.innerHTML='<p class="muted">'+list.length+' matching prophecies</p><div class="stack">'+list.slice(0,limit).map(p=>{
     const l=d.locations.find(x=>x.id===p.location);
     return '<article class="prophecy-card" id="prophecy-'+p.number+'"><div class="card-meta"><span class="number">'+p.number+'</span><span class="date">'+esc(p.dateLabel)+'</span><span class="section-tag">'+esc(d.categories.find(c=>c.id===p.category)?.name||p.category)+'</span></div><h3>'+esc(p.prophecy)+'</h3><div class="compare"><div><b class="scripture">Old Testament · '+esc(p.ot)+'</b><blockquote>'+esc(p.otText)+'</blockquote></div><div><b class="scripture">New Testament · '+esc(p.nt)+'</b><blockquote>'+esc(p.ntText)+'</blockquote></div></div><div class="prop-foot"><span>'+esc(p.fulfillment)+'</span>'+(l?globeButton(l):'')+'</div></article>';
   }).join('')+'</div>'+(list.length>limit?'<div class="more"><button type="button" class="btn" id="prop-more">Show more ('+(list.length-limit)+' remaining)</button></div>':'');
   const more=$('#prop-more');if(more)more.onclick=()=>{R.state.propLimit=limit+50;render();};
 }
 R.renderProphecies=render;
 m.mount=()=>{
   render();
   $('#prop-search').addEventListener('input',e=>{R.state.propQuery=e.target.value;R.state.propLimit=50;render();});
 };
 m.customJump=v=>{
   if(String(v).startsWith('p')){
     const n=Number(String(v).slice(1));
     R.state.propCategory='all';R.state.propLocation='';R.state.propQuery='';
     R.state.propLimit=Math.max(50,d.prophecies.findIndex(p=>p.number===n)+1);
     $$('[data-action="prop-cat"]').forEach(b=>b.classList.toggle('active',b.dataset.value==='all'));
     $('#prop-search').value='';render();
     const el=$('#prophecy-'+n);if(el){el.classList.add('highlight');el.scrollIntoView({block:'start'});}
   }else if(/^\d+$/.test(v))R.jump(Number(v));
 };
 return m;
}

/* ---------- Study tools ---------- */
function distance(a,b){
 const rad=Math.PI/180,dl=(b.lat-a.lat)*rad,dn=(b.lon-a.lon)*rad;
 const h=Math.sin(dl/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dn/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}
function placeOptions(g,selected){
 return g.places.map((p,i)=>({p,i})).sort((a,b)=>a.p.n.localeCompare(b.p.n)).map(({p,i})=>'<option value="'+i+'" '+(p.n===selected?'selected':'')+'>'+esc(p.n+(p.mn&&p.mn!==p.n?' — '+p.mn:''))+'</option>').join('');
}
function findPlace(g,name){return g.places.findIndex(p=>p.n.toLowerCase()===name.toLowerCase());}
function gazPoint(p){return {name:p.n,lat:p.la,lon:p.lo,dateLabel:p.dl||'',desc:[p.t,p.mn,p.c].filter(Boolean).join(' · ')};}

async function tools(id){
 const m=newModel();
 let d;
 if(id.startsWith('btl-')||id==='bp-battles-animated'){
   await R.loadStudyPictures();
   R.studyPictureLayer=id;
 }else R.studyPictureLayer=null;
 const SP=(key,layer=id)=>R.studyHtml(layer,key);
 const routePic=p=>{
   const e=R.studyPic('btl-elevation',p.name);
   if(e)return e;
   const exact=R.studyPlace(p.name,p.lat,p.lon);
   if(exact)return exact;
   const d=R.studyPictures;
   let best=null,bd=Infinity;
   for(const q of d.geo.places){
     const dd=(q[1]-p.lat)**2+((q[2]-p.lon)*Math.cos(p.lat*Math.PI/180))**2;
     if(dd<bd){bd=dd;best=q;}
   }
   return best?R.studyPlace(best[0],best[1],best[2]):null;
 };
 if(id==='btl-kings-prophets'){
   d=await get(T+'kings-prophets.json');
   for(const [k,name] of [['united','United Kingdom'],['israel','Kingdom of Israel'],['judah','Kingdom of Judah'],['prophets','Prophets']]){
     for(const e of d[k]||[]){const c=d.capitals[e.capital];addEntry(m,e,{section:name,coords:c||null});}
   }
   m.custom=['United Kingdom','Kingdom of Israel','Kingdom of Judah','Prophets'].map(name=>section(name,table(['Name','Date','Kingdom / Target','Capital','Rating','Scripture','Notes'],m.entries.map((e,i)=>({e,i})).filter(x=>x.e.section===name).map(({e,i})=>[
     '<span id="entry-'+i+'" tabindex="-1"><b>'+esc(e.title)+'</b>'+SP(e.title)+'</span>',esc(e.date),esc(e.raw.kingdom||e.raw.target||''),esc(e.raw.capital||''),esc(e.raw.rating||''),esc(e.raw.ref||''),esc(e.raw.note||'')+(valid(e.lat,e.lon)?'<div>'+globeButton(e)+'</div>':'')
   ])))).join('');
 }
 else if(id==='btl-parallel-timeline'){
   d=await get(T+'parallel-timeline.json');
   const names={eras:'Biblical Eras',reigns:'Reigns',books:'Bible Books Written',world:'World History'};
   for(const [k,arr] of Object.entries(d.tracks))for(const e of arr)addEntry(m,e,{section:names[k]||k});
   m.custom='<div class="parallel">'+Object.entries(d.tracks).map(([k])=>'<section class="panel"><h2>'+esc(names[k]||k)+'</h2><div class="stack">'+m.entries.map((e,i)=>({e,i})).filter(x=>x.e.section===(names[k]||k)).map(({e,i})=>'<article class="mini-card" id="entry-'+i+'" tabindex="-1"><span class="date">'+esc(e.date)+'</span><h3>'+esc(e.title)+'</h3>'+gallery([R.studyPic(id,e.title)].filter(Boolean))+para(e.raw.summary)+'<p class="scripture">'+esc(e.raw.ref||'')+'</p>'+(valid(e.lat,e.lon)?globeButton(e):'')+'</article>').join('')+'</div></section>').join('')+'</div>';
   m.after=section('Church History Periods',table(['Period','Start','End'],(d.churchBands||[]).map(b=>[esc(b.label)+SP(b.label,'btl-parallel-church'),esc(R.year(b.ys)),esc(R.year(b.ye))])));
 }
 else if(id==='btl-genealogy'){
   d=await get(T+'genealogy.json');
   m.custom=section('Biblical Lineages',d.lineages.map(l=>'<details class="lineage" '+(l===d.lineages[0]?'open':'')+'><summary>'+esc(l.title)+' <span class="date">'+esc(l.dateLabel)+'</span></summary>'+para(l.summary)+'<p class="scripture">'+esc(l.ref)+'</p>'+SP(l.title)+(l.branches||[]).map(b=>'<h3>'+esc(b.label)+'</h3><div class="genealogy-chain">'+(b.nodes||[]).map(n=>'<div><b>'+esc(n.name)+'</b><small>'+esc(n.date||'')+'</small>'+(n.note?'<span>'+esc(n.note)+'</span>':'')+'</div>').join('')+'</div>').join('')+'</details>').join(''))+
   section('Find a Biblical Person','<input type="search" id="person-search" class="wide-input" placeholder="Search '+d.people.length.toLocaleString()+' people…" aria-label="Search Biblical people"><div id="person-results"></div>')+
   section('Genesis Lifespans',lifespans(d.lifespans));
   m.mount=()=>{
     const render=()=>{
       const q=$('#person-search').value.toLowerCase().trim();
       const list=d.people.map((p,i)=>({p,i})).filter(({p})=>!q||(p[1]+' '+p[4]+' '+(Array.isArray(p[2])?p[2].join(' '):'')).toLowerCase().includes(q));
       const personPictures=[];
       list.slice(0,40).forEach(({p,i},j)=>{
         const sd=R.studyPictures,geo=sd.geo;
         let f=geo.files[geo.people[i]];
         if(j&&f===personPictures[j-1]){
           const opts=(geo.personAlternatives||{})[f]||[];
           f=opts.find(x=>x!==personPictures[j-1]&&sd.catalog[x])||f;
         }
         personPictures.push(f);
       });
       $('#person-results').innerHTML='<p class="muted">'+list.length+' people'+(list.length>40?' — showing the first 40':'')+'</p><div class="cards">'+list.slice(0,40).map(({p,i},j)=>'<article class="mini-card"><h3>'+esc(p[1])+'</h3>'+R.studyThumb(R.studyPictures.catalog[personPictures[j]])+para(p[4])+'<details><summary>Family connections</summary>'+(d.edges[i]||[]).map(e=>'<div>'+esc(e[1])+': <button type="button" class="text-button" data-person="'+e[0]+'">'+esc(d.people[e[0]]?.[1]||'')+'</button> <span class="scripture">'+esc(e[2])+'</span></div>').join('')+'</details></article>').join('')+'</div>';
       $$('[data-person]',$('#person-results')).forEach(b=>b.onclick=()=>{$('#person-search').value=d.people[Number(b.dataset.person)][1];render();});
     };
     $('#person-search').addEventListener('input',render);render();
   };
 }
 else if(id==='btl-jesus-genealogy'){
   d=await get('/bible-reader/data/tools.json');const g=d.tools.JESUS_GENEALOGY;
   const old=[...(g.shared||[]),...(g.left||[]),...(g.right||[])];
   m.custom='<section class="panel"><div id="family-trees"></div></section>';
   m.mount=()=>window.BibleFamilyTrees.mount($('#family-trees'),{picture:n=>{
     const names=[n.base.toLowerCase()];
     if(n.base==='David the king')names.push('king david');
     const candidates=old.filter(o=>{
       const on=String(o.name).toLowerCase();
       return names.some(x=>on===x||on.startsWith(x+' ')||on.includes('('+x+')'));
     });
     const exact=candidates.find(o=>n.refs.includes(o.ref)||n.refs.includes(o.luke));
     const chosen=exact||(candidates.length===1?candidates[0]:null);
     if(!chosen)return '';
     const p=R.studyPic('btl-jesus-genealogy',chosen.name+'|'+chosen.ref);
     return p?img(p.src,p.title||n.name):'';
   }});
   d=null;
 }
 else if(id==='btl-guided-stories'){
   d=await get(T+'guided-stories.json');
   const ti=Math.min(Number(R.state.tour)||0,d.tours.length-1),tour=d.tours[ti];
   m.controls=switcher(d.tours.map((t,i)=>[String(i),t.title]),String(ti),'tour');
   m.top=window.GsSalvation?window.GsSalvation.guidedHtml():'';
   m.intro='<h2>'+esc(tour.title)+'</h2>'+para(tour.subtitle);
   for(const s of tour.stops){const p=R.studyPic(id,s.name);addEntry(m,s,p?{images:[p]}:{});}
   connect(m);
 }
 else if(id==='btl-tabernacle-priesthood'){
   d=await get(T+'tabernacle-priesthood.json');m.intro=para(d.intro);
   for(const z of d.zones)addEntry(m,z,{images:[R.studyPic(id,z.id)].filter(Boolean),html:gallery([R.studyPic(id,z.id)].filter(Boolean))+'<p class="scripture">'+esc(z.ref)+'</p>'+para(z.summary)+
     (z.items||[]).map(it=>'<div class="study-subcard"><h4>'+esc(it.name)+'</h4>'+SP(it.id)+details(it,['name'])+'</div>').join('')});
   m.after=section(d.priest.name,(d.priest.points||[]).map((p,i)=>'<div class="study-subcard"><h4>'+esc(p.title)+'</h4>'+SP('priest-'+i)+details(p,['title'])+'</div>').join('')+para(d.priest.lesson));
 }
 else if(id==='btl-messianic-prophecies'){
   d=await get(T+'messianic-prophecies.json');
   m.custom=section('Messianic Prophecies',table(['Category','Prophecy','Old Testament','Date','New Testament','Takeaway'],d.items.map(e=>[esc(e.category),esc(e.topic)+SP(e.topic),esc(e.ot),esc(e.otDate),esc(e.nt),esc(e.takeaway)])))+
   '<p><a class="btn gold" href="#layer=bp-jesus-fulfilled-prophecies">Explore all 365 Prophecies Fulfilled by Jesus →</a></p>';
 }
 else if(id==='btl-revelation-ot-roots'){
   d=await get(T+'revelation-ot-roots.json');m.intro=para(d.intro);
   m.custom=d.categories.map(c=>section(c,table(['Symbol','Revelation','Old Testament','Explanation'],d.items.filter(e=>e.category===c).map(e=>[esc(e.symbol)+SP(e.symbol),esc(typeof e.rev==='object'?JSON.stringify(e.rev):e.rev),esc(typeof e.ot==='object'?JSON.stringify(e.ot):e.ot),esc(e.note)])))).join('');
 }
 else if(id==='btl-image-gallery'||id==='btl-presentation-mode'){
   d=await get('/bible-reader/data/tools.json');
   const bobPics=window.GsBattleOfBiblesCategory?await window.GsBattleOfBiblesCategory.pictures():[];
   const pics=d.catalog.concat(bobPics);
   const galleryContent='<div class="list-tools"><input type="search" id="gallery-search" placeholder="Search pictures…" aria-label="Search pictures"><button type="button" class="btn gold" id="start-presentation">▶ Start Presentation</button></div><div id="gallery-results"></div>';
   m.custom=id==='btl-presentation-mode'?'<div id="study-presentation-setup"></div><div hidden>'+galleryContent+'</div>':section('Bible Image Gallery',galleryContent);
   m.mount=()=>{
     let filtered=pics;
     const render=()=>{
       const q=$('#gallery-search').value.toLowerCase().trim();
       filtered=pics.filter(p=>!q||(p.title+' '+p.ref+' '+p.caption).toLowerCase().includes(q));
       $('#gallery-results').innerHTML='<p class="muted">'+filtered.length+' pictures</p>'+gallery(filtered,'large-gallery');
       if(window.GsBattleOfBiblesCategory)window.GsBattleOfBiblesCategory.addGalleryLinks($('#gallery-results'),bobPics);
     };
     $('#gallery-search').addEventListener('input',render);
     if(id!=='btl-presentation-mode')render();
     $('#start-presentation').onclick=()=>presentation(filtered);
     if(id==='btl-presentation-mode'&&R.studyPresentation)R.studyPresentation.mountSetup($('#study-presentation-setup'));
   };
   d=null;
 }
 else if(id==='btl-weights-feasts'){
   d=await get('/bible-reader/data/tools.json');const t=d.release3;
   m.custom=section('Weights, Measures & Coins','<div class="form-row"><label>Category<select id="unit-category">'+Object.keys(t.UNITS).map(k=>'<option value="'+esc(k)+'">'+esc(R.label(k))+'</option>').join('')+'</select></label><label>Unit<select id="unit-select"></select></label><label>Quantity<input id="unit-quantity" type="number" min="0" step="any" value="1"></label></div><div id="unit-result" class="callout"></div>')+
   Object.entries(t.UNITS).map(([k,arr])=>section(R.label(k),table(['Unit','Metric','US','Wages','Scripture','Notes'],arr.map(u=>[esc(u.name)+SP('unit|'+u.name),esc(u.metric+' '+(u.mUnit||'')),esc(u.us+' '+(u.usUnit||'')),esc(u.wages||''),esc(u.ref||''),esc(u.note||'')])))).join('')+
   section('Hebrew Months',table(['Month','Modern Months','Season','Feasts'],t.HEBREW_MONTHS.map(x=>[esc(x.num)+SP('month|'+String(x.num)),esc(x.greg),esc(x.season),esc(Array.isArray(x.feasts)?x.feasts.join(', '):x.feasts)])))+
   section('Biblical Feasts',table(['Feast','Month','Date','Old Testament','New Testament'],t.FEASTS.map(x=>[esc(x.name)+SP('feast|'+x.name),esc(x.month),esc(x.date),esc(x.ot),esc(x.nt)])));
   m.mount=()=>{
     const c=$('#unit-category'),u=$('#unit-select'),q=$('#unit-quantity');
     const calc=()=>{const x=t.UNITS[c.value][Number(u.value)||0],n=Number(q.value)||0;if(x)$('#unit-result').innerHTML='<strong>'+esc(n+' × '+x.name)+'</strong>'+SP('unit|'+x.name)+'<p>'+esc(Number((n*Number(x.metric)).toFixed(4))+' '+x.mUnit)+' · '+esc(Number((n*Number(x.us)).toFixed(4))+' '+x.usUnit)+'</p>';};
     const fill=()=>{u.innerHTML=t.UNITS[c.value].map((x,i)=>'<option value="'+i+'">'+esc(x.name)+'</option>').join('');calc();};
     c.onchange=fill;u.onchange=calc;q.oninput=calc;fill();
   };
   d=null;
 }
 else if(id==='btl-kjv-reader'){
   d=await get(R3+'kjv.json');
   const books=d.books,W=window.GsWordsOfChrist;
   if(W)await W.load();
   const said=(v,i,j,k)=>W?W.verse(v,books[i][0],j+1,k+1,esc):esc(v);
   m.custom=section('King James Version','<div class="form-row"><label>Book<select id="kjv-book">'+books.map((b,i)=>'<option value="'+i+'">'+esc(b[0])+'</option>').join('')+'</select></label><label>Chapter<select id="kjv-chapter"></select></label><div class="actions align-end"><button class="btn" id="kjv-prev">← Previous</button><button class="btn" id="kjv-next">Next →</button></div></div><div id="kjv-text" class="kjv-text"></div>')+
   section('Search the Bible','<div class="form-row"><input id="kjv-search" class="wide-input" type="search" placeholder="Enter words or a phrase…" aria-label="Search the Bible"><button class="btn gold" id="kjv-search-btn">Search</button></div><div id="kjv-results"></div>');
   m.mount=()=>{
     const b=$('#kjv-book'),c=$('#kjv-chapter');
     let bi=0,ci=0;
     if(R.kjvStart){const at=books.findIndex(x=>x[0]===R.kjvStart.book);if(at>=0){bi=at;ci=Math.min(Math.max(0,(R.kjvStart.chapter||1)-1),books[at][2].length-1);}R.kjvStart=null;}
     const render=()=>{
       b.value=String(bi);
       c.innerHTML=books[bi][2].map((_,i)=>'<option value="'+i+'" '+(i===ci?'selected':'')+'>'+(i+1)+'</option>').join('');
       $('#kjv-text').innerHTML='<h3>'+esc(books[bi][0])+' '+(ci+1)+'</h3>'+SP(String(bi),'kjv-book')+books[bi][2][ci].map((v,i)=>'<p><sup>'+(i+1)+'</sup> '+said(v,bi,ci,i)+'</p>').join('');
     };
     b.onchange=()=>{bi=Number(b.value);ci=0;render();};
     c.onchange=()=>{ci=Number(c.value);render();};
     $('#kjv-prev').onclick=()=>{if(ci>0)ci--;else if(bi>0){bi--;ci=books[bi][2].length-1;}render();};
     $('#kjv-next').onclick=()=>{if(ci<books[bi][2].length-1)ci++;else if(bi<books.length-1){bi++;ci=0;}render();};
     const search=()=>{
       const q=$('#kjv-search').value.trim().toLowerCase();if(!q)return;
       const out=[];let count=0;
       books.forEach((book,i)=>book[2].forEach((ch,j)=>ch.forEach((v,k)=>{if(v.toLowerCase().includes(q)){count++;if(out.length<100)out.push('<button type="button" class="verse-result" data-b="'+i+'" data-c="'+j+'"><b>'+esc(book[0])+' '+(j+1)+':'+(k+1)+'</b> '+said(v,i,j,k)+'</button>');}})));
       $('#kjv-results').innerHTML='<p class="muted">'+count+' matching verses'+(count>100?' — showing the first 100':'')+'</p>'+out.join('');
       $$('.verse-result').forEach(x=>x.onclick=()=>{bi=Number(x.dataset.b);ci=Number(x.dataset.c);render();$('#kjv-text').scrollIntoView({behavior:'smooth'});});
     };
     $('#kjv-search-btn').onclick=search;
     $('#kjv-search').onkeydown=e=>{if(e.key==='Enter')search();};
     render();
   };
   d=null;
 }
 else if(id==='btl-distance'||id==='btl-elevation'){
   const g=await R.gazetteer();
   const extra=id==='btl-elevation'?await get('/bible-reader/data/tools.json'):null;
   const a=Math.max(0,findPlace(g,'Jerusalem')),b=Math.max(0,findPlace(g,'Jericho'));
   for(const i of [a,b]){const p=gazPoint(g.places[i]),pic=routePic(p);addEntry(m,p,{images:pic?[pic]:[]});}
   connect(m);
   m.custom=section(id==='btl-distance'?'Distance & Travel-Time Calculator':'Elevation Cross-Section',
    (extra?'<div class="filters">'+extra.tools.ELEV_PRESETS.map((p,i)=>'<button type="button" class="chip" data-elev="'+i+'">'+esc(p.name)+'</button>').join('')+'</div>':'')+
    '<div class="form-row"><label>From<select id="place-from">'+placeOptions(g,g.places[a].n)+'</select></label><label>To<select id="place-to">'+placeOptions(g,g.places[b].n)+'</select></label></div><div id="distance-result"></div>')+
    (extra?section('Recorded Elevations',table(['Place','Elevation (m)','Elevation (ft)'],extra.tools.ELEV_ANCHORS.map(p=>[esc(p.name)+SP(p.name,'btl-elevation'),esc(p.m),esc(Math.round(p.m*3.28084))]))):'');
   m.mount=()=>{
     const from=$('#place-from'),to=$('#place-to');
     const anchors=extra?extra.tools.ELEV_ANCHORS:[];
     function elevation(p){
       const near=anchors.map(a=>({a,d:distance(p,a)})).sort((x,y)=>x.d-y.d);
       if(near[0].d<1)return near[0].a.m;
       let sum=0,w=0;
       for(const n of near.slice(0,4)){const weight=1/(n.d*n.d);sum+=n.a.m*weight;w+=weight;}
       return Math.round(sum/w);
     }
     function update(custom){
       const pts=custom||[gazPoint(g.places[Number(from.value)]),gazPoint(g.places[Number(to.value)])];
       m.entries=[];m.pins=[];m.lines=[];
       pts.forEach(p=>{const pic=routePic(p);addEntry(m,p,{images:pic?[pic]:[]});});connect(m);
       let km=0;for(let i=1;i<pts.length;i++)km+=distance(pts[i-1],pts[i]);
       R.distinctPlacePictures(m);
       let h='<div class="study-route-pictures">'+pts.map((p,i)=>'<div><b>'+esc(p.name)+'</b>'+R.studyThumb(m.entries[i]?.images[0]||routePic(p))+'</div>').join('')+'</div>';
       h+='<div class="stat-row"><div><b>'+km.toFixed(1)+' km</b><span>Straight-line distance</span></div><div><b>'+(km*.621371).toFixed(1)+' mi</b><span>Miles</span></div><div><b>'+(km*1.25).toFixed(1)+' km</b><span>Estimated ancient road distance</span></div></div>';
       if(id==='btl-distance'){
         h+=table(['Travel method','Assumed daily distance','Estimated travel time'],[['On foot',30],['Donkey / caravan',25],['Mounted',50],['Ship',100]].map(([n,v])=>[esc(n),esc(v+' km / day'),esc(((n==='Ship'?km:km*1.25)/v).toFixed(1)+' days')]))+'<p class="muted">Travel times are approximate and depend on terrain, weather, and route.</p>';
       }else{
         const samples=[];
         for(let j=0;j<=40;j++){
           const f=j/40*(pts.length-1),k=Math.min(pts.length-2,Math.floor(f)),r=f-k;
           const p={lat:pts[k].lat+(pts[k+1].lat-pts[k].lat)*r,lon:pts[k].lon+(pts[k+1].lon-pts[k].lon)*r};
           samples.push(elevation(p));
         }
         const lo=Math.min(...samples),hi=Math.max(...samples),range=Math.max(1,hi-lo);
         const xy=samples.map((v,i)=>[40+i/40*720,210-(v-lo)/range*170]);
         h+='<svg class="elevation-chart" viewBox="0 0 800 250" role="img" aria-label="Estimated elevation profile"><path d="M40,220 L'+xy.map(p=>p.join(',')).join(' L')+' L760,220Z" fill="#e2b85733" stroke="#e2b857" stroke-width="2"/><text x="40" y="25" fill="#e8edf6">'+hi+' m</text><text x="40" y="240" fill="#9aa8c0">'+esc(pts[0].name)+'</text><text x="760" y="240" text-anchor="end" fill="#9aa8c0">'+esc(pts[pts.length-1].name)+'</text></svg><p class="muted">Approximate profile interpolated from the recorded elevation landmarks. Most accurate within the Holy Land.</p>';
       }
       h+='<div class="actions">'+pts.map(p=>globeButton(p,'📍 '+p.name)).join('')+'</div>';
       $('#distance-result').innerHTML=h;
       ensureMap();
     }
     from.onchange=()=>update();to.onchange=()=>update();
     $$('[data-elev]').forEach(b=>b.onclick=()=>update(extra.tools.ELEV_PRESETS[Number(b.dataset.elev)].pts.map(p=>({...p,dateLabel:extra.tools.ELEV_PRESETS[Number(b.dataset.elev)].dateLabel}))));
     update();
   };
 }
 else if(id==='ba-book-explorer'||id==='btl-smart-search'||id==='btl-map-builder'){
   const g=await R.gazetteer();
   if(id==='ba-book-explorer'){
     await R.loadAtlasPictures();
     await R.loadStudyPictures();
     R.atlasPictureLayer=id;
     m.custom=section('Book & Chapter Map Explorer','<div class="form-row"><label>Book<select id="explore-book">'+g.books.map((b,i)=>'<option value="'+i+'">'+esc(b[1])+'</option>').join('')+'</select></label><label>Chapter<select id="explore-chapter"></select></label></div><div id="explore-results"></div>');
     m.mount=()=>{
       const b=$('#explore-book'),c=$('#explore-chapter');
       const fill=()=>{
         const chapters=[...new Set(g.places.flatMap(p=>(p.v||[]).filter(v=>Number(String(v).split(':')[0])===Number(b.value)).map(v=>Number(String(v).split(':')[1]))))].sort((x,y)=>x-y);
         c.innerHTML='<option value="all">All chapters</option>'+chapters.map(n=>'<option value="'+n+'">'+n+'</option>').join('');
       };
       const render=()=>{
         m.entries=[];m.pins=[];
         const list=g.places.filter(p=>(p.v||[]).some(v=>{const a=String(v).split(':');return Number(a[0])===Number(b.value)&&(c.value==='all'||Number(a[1])===Number(c.value));}));
         list.forEach(p=>R.addGaz(m,p,g));
         $('#explore-results').innerHTML=placeResults(m);
         ensureMap();
       };
       b.onchange=()=>{fill();render();};c.onchange=render;fill();render();
     };
   }else if(id==='btl-smart-search'){
     m.custom=section('Smart Search','<div class="form-row"><label class="grow">Place, modern name, or topic<input id="smart-query" type="search" value="Jerusalem" placeholder="Search places…"></label><label>Nearby radius<select id="smart-radius"><option value="0">Matching places only</option><option value="30" selected>Include places within 30 km</option><option value="100">Include places within 100 km</option></select></label></div><div id="explore-results"></div>');
     m.mount=()=>{
       const render=()=>{
         const q=$('#smart-query').value.toLowerCase().trim(),radius=Number($('#smart-radius').value);
         m.entries=[];m.pins=[];
         if(q){
           const matches=g.places.filter(p=>[p.n,p.mn,...(p.an||[]),p.t].join(' ').toLowerCase().includes(q));
           matches.sort((a,b)=>(a.n.toLowerCase()===q?-1:0)-(b.n.toLowerCase()===q?-1:0));
           matches.slice(0,60).forEach(p=>R.addGaz(m,p,g));
           if(radius&&matches.length){
             const center=gazPoint(matches[0]);
             g.places.filter(p=>!matches.slice(0,60).includes(p)&&distance(center,gazPoint(p))<=radius).sort((a,b)=>distance(center,gazPoint(a))-distance(center,gazPoint(b))).slice(0,60).forEach(p=>R.addGaz(m,p,g));
           }
         }
         $('#explore-results').innerHTML=placeResults(m);ensureMap();
       };
       $('#smart-query').addEventListener('input',render);$('#smart-radius').addEventListener('change',render);render();
     };
   }else{
     m.custom=section('Custom Study / Sermon Map Builder','<p>Paste a Bible passage or sermon notes to find the Biblical places it mentions, or add places individually.</p><textarea id="custom-text" rows="5" placeholder="Paste a passage or sermon notes…" aria-label="Bible passage or sermon notes"></textarea><div class="form-row"><button class="btn gold" id="custom-parse">Find Places in Text</button><label class="grow">Add a place<select id="custom-place">'+placeOptions(g,'Jerusalem')+'</select></label><button class="btn" id="custom-add">Add Place</button><button class="btn" id="custom-save">Save Map</button><button class="btn" id="custom-clear">Clear</button></div><div id="custom-status" class="muted" role="status"></div><div id="explore-results"></div>');
     m.mount=()=>{
       let selected=[];
       try{const saved=JSON.parse(localStorage.getItem('gbh-reader-custom-map')||'[]');if(Array.isArray(saved))selected=saved.filter(i=>Number.isInteger(i)&&g.places[i]);}catch(e){}
       const render=()=>{
         m.entries=[];m.pins=[];m.lines=[];
         selected.forEach(i=>R.addGaz(m,g.places[i],g));connect(m);ensureMap();
         $('#explore-results').innerHTML=placeResults(m);
       };
       $('#custom-parse').onclick=()=>{
         const text=' '+$('#custom-text').value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ')+' ';
         const found=[];
         g.places.forEach((p,i)=>{
           const names=[p.n,...(p.an||[])].filter(n=>n&&n.length>2);
           let best=-1;
           for(const n of names){
             const normalized=n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
             const at=text.indexOf(' '+normalized+' ');
             if(at>=0&&(best<0||at<best))best=at;
           }
           if(best>=0)found.push({i,best});
         });
         found.sort((a,b)=>a.best-b.best);
         for(const f of found.slice(0,60))if(!selected.includes(f.i))selected.push(f.i);
         $('#custom-status').textContent=found.length+' places found.';render();
       };
       $('#custom-add').onclick=()=>{const i=Number($('#custom-place').value);if(!selected.includes(i))selected.push(i);render();};
       $('#custom-clear').onclick=()=>{selected=[];render();};
       $('#custom-save').onclick=()=>{try{localStorage.setItem('gbh-reader-custom-map',JSON.stringify(selected));$('#custom-status').textContent='Map saved in this browser.';}catch(e){$('#custom-status').textContent='This browser could not save the map.';}};
       render();
     };
   }
 }
 else if(id==='bp-battles-animated'){
   d=await get(R5+'battles-campaigns.json');
   for(const b of d.battles){const p=R.studyPic(id,b.name);addEntry(m,b,{section:b.era||'',...(p?{images:[p]}:{})});}
   for(const c of d.campaigns||[]){
     const pts=[];
     for(const s of c.steps||[]){
       if(Array.isArray(s.from)&&Array.isArray(s.to)){
         line(m,[s.from,s.to],'lonlat',s.color||c.color,s.label);
         pts.push(s.to);
       }
     }
     const p=pts[0];
     const cp=R.studyPic(id,'campaign|'+c.name)||R.studyPic(id,c.name);
     addEntry(m,{name:c.name,dateLabel:c.dateLabel,ref:c.ref,steps:(c.steps||[]).map(s=>({name:s.label,ref:s.ref,note:s.note}))},{section:'Military Campaign',coords:p?[p[1],p[0]]:null,...(cp?{images:[cp]}:{})});
   }
 }
 else return null;
 if(d&&d.credit)m.credit=d.credit;
 return m;
}
function lifespans(arr){
 const max=Math.max(...arr.map(x=>Number(x.deathAM)||0),1);
 return '<div class="lifespans">'+arr.map(x=>'<div class="lifespan"><div><b>'+esc(x.name)+'</b>'+R.studyHtml('btl-genealogy-lifespans',x.name)+'<small>'+esc(x.dateLabel||'')+'</small></div><div class="life-track"><span style="left:'+(100*x.birthAM/max)+'%;width:'+(100*(x.deathAM-x.birthAM)/max)+'%"></span></div><small>'+esc(x.lifespan)+' years · '+esc(x.ref)+'</small></div>').join('')+'</div>';
}
function placeResults(m){
 if(!m.entries.length)return '<p class="muted">No places selected or found.</p>';
 R.distinctPlacePictures(m);
 return '<p class="muted">'+m.entries.length+' places</p>'+table(['#','Place','Date','Details','3D Globe'],m.entries.map((e,i)=>[
 String(i+1),'<span id="entry-'+i+'" tabindex="-1"><b>'+esc(e.title)+'</b>'+(['ba-book-explorer','btl-smart-search','btl-map-builder'].includes(R.state.id)||['btl-smart-search','btl-map-builder'].includes(R.studyPictureLayer)?R.studyThumb(e.images[0]):'')+'</span>',esc(e.date),esc(e.desc)+(e.raw.scripture?'<div class="scripture">'+esc(e.raw.scripture)+'</div>':''),globeButton(e)
 ]));
}
function ensureMap(){
 if(!$('#map-panel'))$('.page-head').insertAdjacentHTML('afterend',R.mapHtml(R.state.model));
 R.state.selected=null;
 const pop=$('#pin-popover');if(pop)pop.hidden=true;
 R.drawMap(true);
}
function presentation(pics){
 if(!pics.length)return;
 const dlg=$('#image-dialog');
 let i=0,timer=null;
 const show=()=>{
   const p=pics[i];
   $('#dialog-image').src=R.versioned(p.src);$('#dialog-image').alt=clean(p.title);
   $('#image-title').textContent=(i+1)+' / '+pics.length+' · '+clean(p.title);
   $('#dialog-caption').textContent=clean(p.ref+' — '+p.caption);
 };
 const controls=document.createElement('div');controls.id='presentation-controls';controls.className='presentation-controls';
 dlg.appendChild(controls);
 controls.innerHTML='<button class="btn small" data-pres="prev">← Previous</button><button class="btn small" data-pres="play">Auto-play</button><button class="btn small" data-pres="next">Next →</button><button class="btn small" data-pres="laser">Laser pointer</button>';
 const laser=document.createElement('div');laser.className='laser';laser.hidden=true;dlg.appendChild(laser);
 let laserOn=false;
 const move=e=>{laser.style.left=e.clientX+'px';laser.style.top=e.clientY+'px';};
 dlg.addEventListener('pointermove',move);
 controls.onclick=e=>{
   const a=e.target.closest('[data-pres]')?.dataset.pres;
   if(a==='prev'){i=(i-1+pics.length)%pics.length;show();}
   if(a==='next'){i=(i+1)%pics.length;show();}
   if(a==='play'){if(timer){clearInterval(timer);timer=null;e.target.textContent='Auto-play';}else{timer=setInterval(()=>{i=(i+1)%pics.length;show();},5000);e.target.textContent='Pause';}}
   if(a==='laser'){laserOn=!laserOn;laser.hidden=!laserOn;}
 };
 dlg.addEventListener('close',()=>{clearInterval(timer);controls.remove();laser.remove();dlg.removeEventListener('pointermove',move);},{once:true});
 show();dlg.classList.remove('minimized');dlg.showModal();
}

R.loadSpecial=async function(id){
 R.atlasPictureLayer=null;
 if(window.GsBibleStudyVisuals&&id===window.GsBibleStudyVisuals.categoryId)return window.GsBibleStudyVisuals.categoryModel();
 if(window.GsScriptureConnections&&window.GsScriptureConnections.owns(id))return window.GsScriptureConnections.model();
 if(window.GsBibleStudies&&window.GsBibleStudies.owns(id))return window.GsBibleStudies.model(id);
 if(window.GsBattleOfBibles&&window.GsBattleOfBibles.owns(id))return window.GsBattleOfBibles.model();
 if(window.GsSecretRapture&&window.GsSecretRapture.owns(id))return window.GsSecretRapture.model(id);
 if(window.GsStateOfDead&&window.GsStateOfDead.owns(id))return window.GsStateOfDead.model(id);
 if(id==='bp-rev-seven-eras'||id==='btl-seven-churches-compare')return churches(id);
 if(id==='bp-nebuchadnezzar-kingdoms')return kingdoms();
 if(['bp-daniel-70-weeks','bp-daniel-11-north-south','bp-1260-prophecy'].includes(id))return daniel(id);
 if(id==='bp-jesus-fulfilled-prophecies')return window.GsStudySteps?jesus().then(m=>window.GsStudySteps.attachGuide(id,m)):jesus();
 if(id==='fj-prophecy-fall-jerusalem')return jerusalem();
 if(id.startsWith('btl-')||id==='ba-book-explorer'||id==='bp-battles-animated')return tools(id);
 return null;
};
R.action=function(a,v){
 if(a==='view'){R.state.view=v;R.refreshSpecial();}
 else if(a==='chapter'){R.state.chapter=v;R.refreshSpecial();}
 else if(a==='tour'){R.state.tour=Number(v);R.refreshSpecial();}
 else if(a==='prop-cat'){
   R.state.propCategory=v;R.state.propLimit=50;
   $$('[data-action="prop-cat"]').forEach(b=>{b.classList.toggle('active',b.dataset.value===v);b.setAttribute('aria-pressed',String(b.dataset.value===v));});
   R.renderProphecies();
 }else if(a==='prop-location'){
   R.state.propLocation=v;R.state.propLimit=50;R.renderProphecies();
   $('#prophecy-list').scrollIntoView({behavior:'smooth',block:'start'});
 }
};
})();
