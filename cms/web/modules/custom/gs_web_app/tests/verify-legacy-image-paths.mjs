#!/usr/bin/env node
// Verifies the previously broken Global Bible History pictures against local Drupal.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const here=path.dirname(fileURLToPath(import.meta.url));
const moduleDir=path.resolve(here,'..');
const root=path.resolve(moduleDir,'../../../../..');
const require=createRequire(import.meta.url);
let chromium;
try { ({chromium}=require('playwright-core')); }
catch { ({chromium}=require(path.join(process.env.NODE_PATH||'/workspace/gs433/pw-runner/node_modules','playwright-core'))); }
const BASE=(process.env.GS_DDEV_URL||'http://gs459-cms.ddev.site').replace(/[/]$/,'');
const OUT=process.env.GS_TEST_OUT||'';
const FILES=[
 "alexander-mosaic.webp",
 "alexander.webp",
 "antiochus3-coin.webp",
 "antiochus3.webp",
 "antiochus4-coin.webp",
 "arch-titus.jpg",
 "artaxerxes-ezra.jpg",
 "augustus.webp",
 "babylon-gardens.webp",
 "babylon-lion.webp",
 "baptism-piero.jpg",
 "bear.webp",
 "caesar.webp",
 "church-ephesus-artemis.jpg",
 "church-ephesus-theater.jpg",
 "church-hierapolis-springs.jpg",
 "church-laodicea-aqueduct.jpg",
 "church-patmos-view.jpg",
 "church-pergamon-altar.jpg",
 "church-pergamon-asclepieion.jpg",
 "church-philadelphia-pillars.jpg",
 "church-sardis-acropolis.jpg",
 "church-smyrna-agora.jpg",
 "church-thyatira-basilica.jpg",
 "church-thyatira-madder.jpg",
 "colosseum.webp",
 "constantine-milvian.jpg",
 "crucifixion-dore.jpg",
 "cyrus-cylinder.webp",
 "cyrus-dore.webp",
 "daniel2-statue.jpg",
 "darius.webp",
 "dore-babylon.webp",
 "dore-beasts.webp",
 "dore-belshazzar.webp",
 "dore-heliodorus.webp",
 "dream.webp",
 "durer-lamb.webp",
 "durer13.webp",
 "durer17.webp",
 "durer18.webp",
 "eagle.webp",
 "ephesus-1838.jpg",
 "fourth-beast.webp",
 "galba-coin.jpg",
 "jerusalem.webp",
 "josephus-title.jpg",
 "judea-capta.jpg",
 "laodicea-1838.jpg",
 "leopard.webp",
 "light-of-world.jpg",
 "maccabees.webp",
 "machaerus.jpg",
 "menorah.webp",
 "nebuchadnezzar.webp",
 "nehemiah-wall.jpg",
 "nero.webp",
 "new-jerusalem.webp",
 "pergamon-1882.jpg",
 "philadelphia-1836.jpg",
 "ptolemy1.webp",
 "ptolemy2.webp",
 "ptolemy3.webp",
 "ptolemy4.webp",
 "ram-goat.webp",
 "rome-fire.jpg",
 "sardis-met.jpg",
 "scipio.webp",
 "seleucus.webp",
 "smyrna-bruyn.jpg",
 "stephen-rembrandt.jpg",
 "thyatira-ruins.jpg",
 "titus.webp",
 "vespasian.webp",
 "winged-lion.webp",
 "xerxes.webp"
];
const LAYERS=['bp-nebuchadnezzar-kingdoms','bp-daniel-11-north-south','bp-daniel-70-weeks','bp-1260-prophecy','fj-play-fall-jerusalem','fj-era6-fall-jerusalem','btl-seven-churches-compare','btl-presentation-mode','fj-prophecy-fall-jerusalem','bp-rev-seven-eras'];
const CATS=['bible-era-5','bible-era-6'];
const MODES=[
 {name:'1920',width:1920,height:1080},
 {name:'1440-laptop',width:1440,height:900},
 {name:'412-phone',width:412,height:915},
 {name:'presentation',width:1920,height:1080,presentation:true},
].filter(m=>!process.env.GS_MODE||m.name===process.env.GS_MODE);

// Check the SDR feed fallback from the same change without contacting live feeds.
async function testFeeds(){
 const source=fs.readFileSync(path.join(moduleDir,'assets/sdr_mesh/feeds.js'),'utf8');
 async function run(mode,input){
  const calls=[];
  const window={fetch:async(input)=>{
   const u=input instanceof Request?input.url:String(input);calls.push(u);
   if(u.includes('/sdrmesh-web/fallback/mesh.json'))return new Response(JSON.stringify({points:[]}),{headers:{'content-type':'application/json'}});
   if(mode==='abort'&&u.includes('sdrmesh-live')){const e=new Error('aborted');e.name='AbortError';throw e;}
   if(mode!=='json'&&u.includes('sdrmesh-live')){
    if(mode==='network')throw new Error('network');
    if(mode==='404')return new Response('missing',{status:404});
    return new Response('<html>login</html>',{status:200,headers:{'content-type':'text/html'}});
   }
   return new Response(JSON.stringify({ok:true,points:[]}),{headers:{'content-type':'application/json'}});
  }};
  const context={window,location:new URL('https://sdr-mesh.app/app/'),document:{getElementById:()=>null},URL,URLSearchParams,Request,Response,Map,Set,console};
  vm.runInNewContext(source,context);
  return {calls,response:await window.fetch(input)};
 }
 for(const mode of ['json','404','html','network']){
  for(const input of ['/api/rf-feeds','/api/community/feed','/api/mesh']){
   const r=await run(mode,input);
   assert.equal(r.response.status,200,mode+' '+input);
   const data=await r.response.json();
   assert.ok(data.ok||Array.isArray(data.points));
   const fallback=r.calls.some(c=>c.startsWith('/api/'));
   assert.equal(fallback,mode!=='json',mode+' '+input+' '+JSON.stringify(r.calls));
  }
 }
 await assert.rejects(()=>run('abort','/api/community/feed'),/aborted/);
 console.log('SDR feed fallback: 12 scenarios passed, plus abort handling.');
}

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const types={'.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.gif':'image/gif'};
const browser=await chromium.launch({executablePath:process.env.GS_CHROME||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
const results=[];
let failures=0;

async function installFrontDoor(context){
 // Local Drupal does not include the brand apps' static image front door.
 // Serve those exact URLs from the corresponding repository files.
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin===new URL(BASE).origin){
   const p=decodeURIComponent(u.pathname);
   if(p==='/sky-sign-sword-star-ad66.jpg'||p==='/sky-sign-chariots-ad66.jpg')
    return route.fulfill({path:path.join(root,'sites/bible-fall-jerusalem',p.slice(1)),contentType:'image/jpeg'});
   const legacy=/^[/](bible-release[345]|bible-pictures|bible-migrations|bible-atlas|bible-tools|bible-world-kingdoms|bible-reader)[/]/;
   if(legacy.test(p)&&types[path.extname(p).toLowerCase()]){
    const file=path.join(root,'sites',p);
    if(file.startsWith(path.join(root,'sites')+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())
      return route.fulfill({path:file,contentType:types[path.extname(p).toLowerCase()]});
    return route.fulfill({status:404,contentType:'text/plain',body:'Not found'});
   }
   return route.continue();
  }
  if(req.resourceType()==='image')return route.abort();
  return route.continue();
 });
}

async function collect(page,selector){
 return page.evaluate(async selector=>{
  const root=document.querySelector(selector)||document.body;
  const imgs=[...root.querySelectorAll('img')].filter(i=>i.getAttribute('src')&&!i.classList.contains('leaflet-tile'));
  imgs.forEach(i=>{i.loading='eager';});
  await Promise.all(imgs.map(async i=>{
   if(i.complete&&i.naturalWidth>0)return;
   await Promise.race([new Promise(r=>{i.addEventListener('load',r,{once:true});i.addEventListener('error',r,{once:true});}),new Promise(r=>setTimeout(r,5000))]);
   if(!i.naturalWidth){
    // Retry once in case the first request was interrupted by a rerender.
    const t=new Image();t.src=i.getAttribute('src');
    await Promise.race([t.decode().catch(()=>{}),new Promise(r=>setTimeout(r,5000))]);
    i.dataset.verifyWidth=String(t.naturalWidth);
   }
  }));
  return imgs.map(i=>({src:i.getAttribute('src'),width:i.naturalWidth||Number(i.dataset.verifyWidth||0)}));
 },selector);
}

async function allThroughBridge(page,selector){
 return page.evaluate(async ({files,selector})=>{
  const parent=document.querySelector(selector)||document.body;
  const box=document.createElement('div');
  box.setAttribute('aria-hidden','true');
  box.style.cssText='position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0';
  parent.appendChild(box);
  box.innerHTML=files.map(f=>'<img src="/bible-release5/img/'+f+'">').join('');
  const out=[];
  const list=[...box.querySelectorAll('img')];
  let n=0;
  await Promise.all(Array.from({length:8},async()=>{
   while(n<list.length){
    const i=n++,im=list[i];
    await Promise.race([im.decode().catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);
    const attr=document.createElement('img'),prop=document.createElement('img');
    attr.setAttribute('src','/bible-release5/img/'+files[i]);
    prop.src='/bible-release5/img/'+files[i];
    const expected='/bible-release5/img/'+files[i];
    out.push({file:files[i],src:im.getAttribute('src'),width:im.naturalWidth,
      consistent:im.getAttribute('src')===expected&&attr.getAttribute('src')===expected&&new URL(prop.src).pathname===expected});
   }
  }));
  box.remove();
  return out;
 },{files:FILES,selector});
}

async function runMode(mode){
 const context=await browser.newContext({viewport:{width:mode.width,height:mode.height},colorScheme:'dark',isMobile:mode.width<500,hasTouch:mode.width<500});
 await installFrontDoor(context);
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const broken=[],seen=new Set(),actual=new Set();
 let rendered=0,presentationSlides=0,presentationImages=0;
 try{
  await page.goto(BASE+'/app/?brand_preview=globalbiblehistory.app#home',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.BibleReader?.catalog,null,{timeout:60000});
  assert.equal(await page.evaluate(()=>window.GS_WEB_APP.siteKey),'globalbiblehistory');
  const routes=[...LAYERS.map(l=>'layer='+l),...CATS.map(c=>'cat='+c)];
  for(const route of routes){
   await page.evaluate(route=>{location.hash='#'+route;},route);
   await page.waitForFunction(route=>{
    const [k,v]=route.split('=');
    return window.BibleReader.state?.id===v&&k==='layer'?!!window.BibleReader.state.model||!!document.querySelector('#main [data-action="retry"]'):location.hash==='#'+route&&window.BibleReader.state?.cat===v;
   },route,{timeout:30000});
   await sleep(200);
   await page.evaluate(async()=>{
    for(let n=0;n<40;n++){
     const b=document.querySelector('#main #show-more');
     if(!b||b.hidden||b.disabled)break;
     b.click();await new Promise(r=>setTimeout(r,40));
    }
    document.querySelectorAll('#main details').forEach(d=>d.open=true);
   });
   assert.equal(await page.locator('#main [data-action="retry"]').count(),0,route+' failed to load');
   const images=await collect(page,'#main');
   for(const i of images){
    rendered++;
    const p=new URL(i.src,BASE).pathname;
    const f=p.split('/').pop();
    if(FILES.includes(f)&&(p.startsWith('/bible-release5/img/')||p==='/bible-pictures/'+f)){
      if(i.width>0&&p==='/bible-release5/img/'+f)actual.add(f);
    }
    if(!i.width)broken.push({route,src:i.src});
   }
   if(route==='layer=bp-nebuchadnezzar-kingdoms'&&!mode.presentation&&OUT){
    const target=page.locator('#main img[alt*="Hanging Gardens"]').first();
    await target.scrollIntoViewIfNeeded();
    await sleep(200);
    await page.screenshot({path:path.join(OUT,'kingdoms-'+mode.name+'.png')});
   }
   if(mode.presentation&&route.startsWith('layer=')){
    const id=route.slice(6);
    const button=page.locator('#main [data-gs-present]').first();
    await button.waitFor({state:'attached',timeout:15000});
    await button.evaluate(b=>b.click());
    await page.waitForSelector('#sp-overlay, #study-presentation',{state:'attached',timeout:15000});
    await sleep(500);
    const selector=await page.evaluate(()=>[...document.querySelectorAll('#sp-overlay,#study-presentation')].find(e=>e.getClientRects().length)?.id||'');
    assert.ok(selector,'Presentation did not open for '+id);
    const sel='#'+selector;
    for(let n=0;n<100;n++){
     const slide=await collect(page,sel);
     presentationSlides++;
     for(const i of slide){
      presentationImages++;
      const p=new URL(i.src,BASE).pathname,f=p.split('/').pop();
      if(i.width>0&&p==='/bible-release5/img/'+f&&FILES.includes(f))seen.add(f);
      if(!i.width)broken.push({route:route+' presentation slide '+n,src:i.src});
     }
     if(id==='bp-nebuchadnezzar-kingdoms'&&n===0&&OUT){
       const all=await allThroughBridge(page,sel);
       page.__all=all;
       await page.screenshot({path:path.join(OUT,'kingdoms-presentation.png')});
     }
     const advanced=await page.evaluate(sel=>{
      const d=document.querySelector(sel),b=d&&d.querySelector('[data-sp="next"]');
      if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return false;
      const before=d.querySelector('.sp-count')?.textContent;
      b.click();
      return before??'clicked';
     },sel);
     if(advanced===false)break;
     await sleep(80);
     const after=await page.evaluate(sel=>document.querySelector(sel)?.querySelector('.sp-count')?.textContent??null,sel);
     if(after===advanced)break;
    }
    await page.locator(sel+' [data-sp="close"]').first().evaluate(b=>b.click());
    await sleep(100);
   }
  }
  const all=mode.presentation?page.__all:await allThroughBridge(page,'#main');
  assert.ok(all&&all.length===FILES.length,'Missing all-image verification');
  const other=await page.evaluate(()=>{
   const r=window.GS_REWRITE_ASSET_URL,c=window.GS_WEB_APP;
   return {
    data:r('/bible-release5/data/prophecy-kingdoms-unified.json?v=1'),
    expectedData:c.legacyPrefixMap['/bible-release5/']+'data/prophecy-kingdoms-unified.json?v=1',
    picture:r('/bible-pictures/img/empire-babylon-ishtar-gate.jpg?v=1'),
    external:r('https://example.com/a.webp')
   };
  });
  assert.equal(other.data,other.expectedData);
  assert.equal(other.picture,'/bible-pictures/img/empire-babylon-ishtar-gate.jpg?v=1');
  assert.equal(other.external,'https://example.com/a.webp');
  const result={mode:mode.name,routes:routes.length,rendered,allLoaded:all.filter(i=>i.width>0&&i.consistent).length,
   actuallyRendered:actual.size,missingActual:FILES.filter(f=>!actual.has(f)),presentationSlides,presentationImages,
   presentationActual:seen.size,broken,allBroken:all.filter(i=>!i.width||!i.consistent),errors};
  if(result.allLoaded!==FILES.length||broken.length||result.missingActual.length||errors.length)failures++;
  results.push(result);
  console.log(JSON.stringify(result));
 }catch(e){
  failures++;
  console.error(mode.name,e);
  results.push({mode:mode.name,error:String(e)});
 }finally{await context.close();}
}

try{
 await testFeeds();
 for(let i=0;i<MODES.length;i+=2)await Promise.all(MODES.slice(i,i+2).map(runMode));
}finally{
 await browser.close();
 if(OUT)fs.writeFileSync(path.join(OUT,'browser-results'+(process.env.GS_MODE?'-'+process.env.GS_MODE:'')+'.json'),JSON.stringify(results,null,2));
}
if(failures){console.error('verify-legacy-image-paths: '+failures+' mode(s) failed');process.exit(1);}
console.log('verify-legacy-image-paths: '+MODES.length+' modes passed, '+FILES.length+' previously broken images each.');
