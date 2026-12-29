// Extract Quiet Earth's layer catalog from the same registry used by its 3D globe.
const fs=require('fs'),path=require('path'),vm=require('vm');
const [dest,layersFile,outFile]=process.argv.slice(2);
const noop=()=>{};
const ctx={console,document:{addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null},navigator:{userAgent:''},location:{hostname:'quietearth.app',search:'',pathname:'/',href:''}};
ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dest,'extra-layers-registry.js'),'utf8'),ctx);
const reg=new Map(ctx.GSX_REGISTRY.layers.map(l=>[l.key,l]));
const rows=JSON.parse(fs.readFileSync(layersFile,'utf8')).quietearth;
const html=fs.readFileSync(path.join(dest,'index.html'),'utf8');

function clean(v){
 return String(v==null?'':v).replace(/<[^>]*>/g,' ').replace(/(?:https?:\/\/|www\.)\S*/gi,'').replace(/\s+/g,' ').trim();
}
// Descriptions for layers registered by their own modules.
const extraDesc={};
for(const file of ['crime.js','mapillary-objects.js','live-cams.js']){
 const s=fs.readFileSync(path.join(dest,file),'utf8');
 const re=/key:\s*"([^"]+)"[\s\S]*?desc:\s*"((?:[^"\\]|\\.)*)"/g;
 let m;
 while((m=re.exec(s))){
   if(!extraDesc[m[1]]&&m[0].length<1800)extraDesc[m[1]]=m[2].replace(/\\"/g,'"');
 }
}
const core={
 airquality:"Air quality readings from monitoring stations across the United States, together with wildfire smoke plumes.",
 volcanoes:"Current volcanic activity alerts and the locations of active volcanoes.",
 radar:"Animated precipitation radar from recent observations around the world.",
 hurricanes:"Active hurricanes and tropical storms, with wind speed and movement.",
 nwsalerts:"Active watches, warnings and advisories issued by the National Weather Service.",
 disasters:"Current natural disasters reported by global monitoring systems.",
 quakes:"Earthquakes of magnitude 2.5 and above recorded during the past day.",
 wildfires:"Active fires detected by satellite during the past 24 hours.",
 tsunami:"Tsunami warnings, watches and advisories.",
 coastal:"Water levels measured at coastal and Great Lakes stations.",
 dams:"Major named dams, including their height and the rivers they cross.",
 rivers:"River forecast gauges currently at action stage or in flood.",
 aurora:"Forecast probability of seeing the aurora, together with geomagnetic activity.",
 daynight:"See which parts of the Earth are in daylight, twilight and darkness.",
 sky:"The current positions of the Sun, Moon, planets, stars and constellations.",
 airemerg:"Aircraft transmitting an emergency, radio failure or unlawful interference code.",
 tfr:"Temporary flight restrictions and the airspace they cover.",
 delays:"Current delays and ground stops at United States airports.",
 airportwx:"Current airport weather observations for the area shown on the map.",
 airports:"Large and medium airports worldwide, with smaller airports when zoomed in.",
 ships:"Maritime vessel positions, speed and course.",
 aircraft:"Live aircraft positions, altitude, speed and identification.",
 launches:"Upcoming rocket launches and their launch sites.",
 iss:"The current position and orbital track of the International Space Station.",
 sats:"Positions of space stations, navigation satellites and other orbiting satellites.",
 auout:"Reported electricity outages in Australia.",
 caout:"Reported electricity outages in Canada.",
 inetglobal:"Internet outages detected outside the United States.",
 powerplants:"Power plants worldwide, colored by the energy source they use.",
 outages:"Reported electricity outages and the number of customers affected.",
 ukout:"Reported electricity outages in the United Kingdom.",
 inetusa:"Internet outages detected across the United States.",
 powerlines:"United States electrical transmission lines by voltage.",
 fire:"Fire stations and emergency medical stations across the United States.",
 hospitals:"Hospitals and trauma centers across the United States.",
 police:"Police departments across the United States.",
 sheriff:"Sheriff's offices across the United States.",
 animal:"Reported animal disease outbreaks around the world.",
 disease:"Reported human disease outbreaks around the world.",
 hunger:"Prevalence of undernourishment by country.",
 gunsworld:"Estimated civilian firearm ownership by country.",
 ccw:"Choose a state to see where its concealed carry permit is recognized.",
 gunsusa:"Share of households owning firearms in each United States state.",
 worldpop:"Population density across the world.",
 uspop:"Population and population density of United States states.",
 gdeltnews:"Recent news events located on the world map.",
 "flight-paths":"Scheduled nonstop airline routes between airports around the world."
};
const keep=['key','kind','layer','tms','maxLevel','fmt','time','url','layers','eumetsat','show','timeAware','refresh','fields','title','outFields','where','sources','styleBy','palette','fill','stroke','lineFields','lineLabels','pack','color','count'];
const layers=rows.map(row=>{
 const first=row.attrs.split(/\s+/)[0];
 const eq=first.indexOf('=');
 const attr=first.slice(0,eq);
 let id=first.slice(eq+1);
 if(attr==='data-gn-toggle')id='gdeltnews';
 const subMatch=row.attrs.match(/data-xl-sub=(.*)$/);
 const r=reg.get(id);
 let regOut=null;
 if(r){regOut={};for(const k of keep)if(r[k]!==undefined)regOut[k]=r[k];}
 let name=row.name;
 if(row.group==='global-population')name=id==='worldpop'?'Global Population Density':'United States Population';
 let desc=clean((r&&r.desc)||core[id]||extraDesc[id]||'');
 if(!desc)desc='Explore '+name.toLowerCase()+' on the interactive map.';
 return {id,attr,name:clean(name),group:row.group,sub:clean(subMatch?subMatch[1]:''),desc,reg:regOut};
});
fs.mkdirSync(path.dirname(outFile),{recursive:true});
fs.writeFileSync(outFile,JSON.stringify({layers}));
