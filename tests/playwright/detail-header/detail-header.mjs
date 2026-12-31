// Browser regression test for category-only titles on the Website View.
// GS_DETAIL_BASE_URL   Local DDEV or a named multidev that supports brand_preview.
// GS_DETAIL_STATE      Optional private Playwright storage state for a signed-in session.
// GS_PLAYWRIGHT        Optional path or URL of playwright / playwright-core.
// DOMAINS, WIDTHS      Optional comma-separated subsets.
// GS_CHROME            Optional Chrome executable.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const moduleName = process.env.GS_PLAYWRIGHT || 'playwright-core';
const pw = await import(moduleName.startsWith('/') ? pathToFileURL(moduleName).href : moduleName);
const { chromium } = pw.default?.chromium ? pw.default : pw;
const BASE = process.env.BASE || process.env.GS_DETAIL_BASE_URL;
if (!BASE) {
  console.error('Set GS_DETAIL_BASE_URL to the DDEV or multidev site to test.');
  process.exit(2);
}
const STATE = process.env.STATE || process.env.GS_DETAIL_STATE;
const OUT = process.env.OUT || path.join(os.tmpdir(), 'gs-detail-header-shots');
const all='globalbiblehistory.app,globalstatus.app,noglobe.app,globalsims.app,quietearth.app,globalhistory.app,globalwarhistory.app,globalbigfootsightings.app,sdr-mesh.app'.split(',');
const domains=process.env.DOMAINS ? process.env.DOMAINS.split(',') : all;
const widths=(process.env.WIDTHS || '1920,1366,412').split(',').map(Number);
const presentation=process.env.PRESENTATION !== '0';
fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.GS_CHROME || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
let checks=0, failures=[];
function check(ok,label,detail){
 checks++;
 if(!ok){failures.push(label);console.log('FAIL',label,detail===undefined?'':JSON.stringify(detail));}
 else if(process.env.VERBOSE)console.log('PASS',label);
}
function info(){
 const vis=e=>!!e&&!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
 const sh=document.querySelector('[data-gs-web-app]');
 if(!sh)return {missing:true,url:location.pathname};
 const header=sh.querySelector(':scope > header.top');
 const main=sh.querySelector(':scope > main');
 const siteTitle=document.querySelector('#main-content h1.gsb-h1');
 return {
  site:sh.getAttribute('data-gs-web-app'),hash:location.hash,title:document.title,
  siteTitle:vis(siteTitle),header:vis(header),
  search:vis(header?.querySelector('input[type=search]')),
  globe:vis(header?.querySelector('#open-globe')),
  nav:vis(document.querySelector('header.gsb-header')),
  h1:[...(document.querySelectorAll('#main-content h1'))].filter(vis).map(e=>e.textContent.trim()),
  crumb:vis(main?.querySelector('.page-head .crumb')),
  intro:vis(main?.querySelector('.page-head .lede')),
  layerGlobe:[...(main?.querySelectorAll('a')||[])].some(a=>vis(a)&&/Open Layer on 3D Globe/.test(a.textContent)),
  layerPresentation:[...(main?.querySelectorAll('.gs-launch-presentation')||[])].some(vis),
  overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
  genericIntro:vis(main?.querySelector(':scope > .intro'))
 };
}
async function load(page,url){
 await page.goto('about:blank');
 await page.goto(url,{waitUntil:'load',timeout:90000});
 await page.waitForSelector('[data-gs-web-app]',{timeout:30000});
 await page.waitForFunction(()=>window.GSCategoryNav?.getGroups?.()?.length,{timeout:20000}).catch(()=>{});
 await page.waitForTimeout(500);
}
async function openFirst(page){
 const choose=async()=>page.evaluate(()=>{
   const gs=window.GSCategoryNav?.getGroups?.()||[];
   for(const g of gs)for(const s of g.sections)for(const i of s.items){
     const itemId=String(i.id);
     if(itemId==='bt-timeline')continue;
     return {id:itemId,label:i.label,href:i.href||null};
   }
   return null;
 });
 const item=await choose();
 if(!item)throw new Error('no category items');
 // Populate and click the actual dropdown item.
 await page.evaluate((id)=>{
   const root=document.querySelector('[data-gs-category-nav]');
   const toggles=[...root.querySelectorAll('.gsn-toggle')];
   for(const t of toggles){
     const d=t.closest('.gsn-dropdown');
     if(d.classList.contains('gsn-more'))continue;
     t.click();
     if([...root.querySelectorAll('[data-gsn-item]')].some(e=>e.getAttribute('data-gsn-item')===id))break;
     t.click();
   }
 },item.id);
 let target=page.locator('[data-gs-category-nav] [data-gsn-item="'+item.id+'"]').first();
 if(!await target.count())throw new Error('dropdown item not rendered: '+item.label);
 await target.evaluate(el=>el.click());
 await page.keyboard.press('Escape');
 await page.waitForTimeout(800);
 return item;
}
try{
 for(const domain of domains){
  const key=domain.split('.')[0];
  for(const width of widths){
   const ctx=await browser.newContext({viewport:{width,height:width===412?915:width===1366?768:1080},colorScheme:'dark',...(STATE ? {storageState:STATE} : {}),ignoreHTTPSErrors:true});
   const page=await ctx.newPage();
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const prefix=key+'-'+width;
   const homeUrl=BASE+'/app/?brand_preview='+domain;
   const shot=async name=>{
     if(process.env.SHOTS==='0')return;
     await page.screenshot({path:OUT+'/'+prefix+'-'+name+'.png'});
   };
   try{
    if(new URL(BASE).hostname.endsWith('.fly.dev'))await page.goto(BASE+'/_dev/site/'+domain,{waitUntil:'load',timeout:90000});
    await load(page,homeUrl);
    let d=await page.evaluate(info);
    check(!d.missing&&d.site===(key==='sdr-mesh'?'sdr_mesh':key),prefix+' correct brand',d);
    check(d.siteTitle&&d.header,prefix+' front page header',d);
    await shot('home');

    if(key==='globalbiblehistory'){
     const pages=[['kjv','#layer=btl-kjv-reader'],['prophecy','#layer=bp-nebuchadnezzar-kingdoms'],['category','#cat=bible-prophecy']];
     for(const [name,hash] of pages){
       await load(page,homeUrl+hash);
       await page.waitForSelector('#main .page-head h1',{timeout:30000});
       await page.waitForTimeout(500);
       d=await page.evaluate(info);
       check(!d.siteTitle&&!d.header&&!d.search&&!d.globe,prefix+' '+name+' site block hidden',d);
       check(d.nav&&d.crumb&&d.intro&&d.h1.length===1,prefix+' '+name+' title, breadcrumb, intro and top bar',d);
       if(name!=='category')check(d.layerPresentation&&(name==='kjv'||d.layerGlobe),prefix+' '+name+' layer controls',d);
       if(name==='kjv'){
         const toolbar=await page.evaluate(()=>{
           const els=[...document.querySelectorAll('#main [role=tab],#main button,#main select,#main input')];
           return els.some(e=>e.getClientRects().length);
         });
         check(toolbar,prefix+' kjv toolbar');
       }
       check(d.overflow<=2,prefix+' '+name+' no horizontal overflow',d);
       check(d.title.includes('Global Bible History'),prefix+' '+name+' accessible document title',d.title);
       await shot(name);
     }
     await page.locator('#main .page-head .crumb a[href="#home"]').click();
     await page.waitForSelector('#main .home-hero',{timeout:15000});
     d=await page.evaluate(info);
     check(d.siteTitle&&d.header&&d.search,prefix+' breadcrumb restores front page',d);
     await page.goBack();
     await page.waitForSelector('#main .page-head h1',{timeout:15000});
     d=await page.evaluate(info);
     check(!d.siteTitle&&!d.header,prefix+' browser back restores category view',d);

     // Open through the actual dropdown.
     await load(page,homeUrl);
     await openFirst(page);
     await page.waitForSelector('#main .page-head h1',{timeout:30000}).catch(()=>{});
     d=await page.evaluate(info);
     check(!d.siteTitle&&!d.header,prefix+' dropdown opens detail view',d);

     await load(page,homeUrl+'#layer=does-not-exist-gs437');
     await page.waitForSelector('#main .home-hero',{timeout:15000});
     d=await page.evaluate(info);
     check(d.siteTitle&&d.header,prefix+' unknown layer falls back to front page',d);
    }
    else{
     const item=await openFirst(page);
     d=await page.evaluate(info);
     check(!d.siteTitle&&!d.header,prefix+' selected layer hides site block',d);
     const selected=await page.locator('.gs-detail-header h1').textContent({timeout:2000}).catch(()=> '');
     check(!!selected&&d.h1.length===1,prefix+' selected layer title',{d,selected,item});
     check(d.nav,prefix+' top bar remains',d);
     check(d.overflow<=2,prefix+' no horizontal overflow',d);
     await page.evaluate(()=>window.scrollTo(0,0));
     // Close history popups only for an unobstructed screenshot is unnecessary;
     // keep the actual opened state.
     await shot('layer');
     await load(page,homeUrl);
     d=await page.evaluate(info);
     check(d.siteTitle&&d.header&&d.genericIntro,prefix+' front page restored',d);
    }

    if(presentation && (width===widths[0] || process.env.PRESENTATION_ALL)){
     if(key==='globalbiblehistory')await load(page,homeUrl+'#layer=bp-nebuchadnezzar-kingdoms');
     else {await load(page,homeUrl);await openFirst(page);}
     const buttons=page.locator('#main .gs-launch-presentation:visible, body > #popup .gs-launch-presentation:visible, .gs-launch-presentation:visible');
     let launched=false;
     const count=await buttons.count();
     for(let i=0;i<count;i++){
       const b=buttons.nth(i);
       try{
         await b.click({timeout:3000});
         launched=true;break;
       }catch(e){}
     }
     await page.waitForTimeout(1200);
     const ps=await page.evaluate(()=>{
       const candidates=[...document.querySelectorAll('[role=dialog],dialog[open],[class*=presentation],[id*=presentation],[class*="sp-"]')];
       const visible=candidates.filter(e=>{
         const r=e.getBoundingClientRect(),c=getComputedStyle(e);
         return r.width>innerWidth*.6&&r.height>innerHeight*.5&&c.display!=='none'&&c.visibility!=='hidden';
       });
       return {fullscreen:!!document.fullscreenElement,body:document.body.className,html:document.documentElement.className,
         overlays:visible.slice(0,8).map(e=>e.tagName+'#'+e.id+'.'+String(e.className).slice(0,100)),
         overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
     });
     check(launched&&(ps.fullscreen||ps.overlays.length>0||/present|sp-|pres/i.test(ps.body+' '+ps.html)),prefix+' presentation mode opens',ps);
     await shot('presentation');
     console.log('presentation',prefix,JSON.stringify(ps));
    }
    check(errors.length===0,prefix+' no page errors',errors);
   }catch(e){
     check(false,prefix+' test completed',String(e.message).replace(/https?:\/\/\S+/g,'[url]'));
     await page.screenshot({path:OUT+'/'+prefix+'-error.png'}).catch(()=>{});
   }
   console.log(prefix,'done; checks',checks,'failures',failures.length);
   await ctx.close();
  }
 }
}finally{await browser.close();}
console.log(JSON.stringify({checks,failures:failures.length}));
process.exitCode=failures.length?1:0;
