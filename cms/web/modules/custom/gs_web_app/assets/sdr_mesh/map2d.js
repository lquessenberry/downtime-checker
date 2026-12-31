/* sdr-mesh.app: Leaflet map and a lightweight drawing interface for the existing SDR and mesh modules. */
(function (root) {
  "use strict";
  const D2R=Math.PI/180,R2D=180/Math.PI,R=6378137;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const wrapLon=lon=>((lon+180)%360+360)%360-180;
  const map=L.map("leaflet-map",{zoomControl:false,attributionControl:false,worldCopyJump:true,minZoom:0,maxZoom:19,zoomSnap:.5,preferCanvas:true});
  const container=map.getContainer(),canvas=document.getElementById("map"),g=canvas.getContext("2d");
  let W=800,H=600,dpr=1,pending=false,grid=false,measure=[],hits=[],onClick=null;
  const primitives=[],sources=[],handlers=[];

  function Event(){this.listeners=[];}
  Event.prototype.addEventListener=function(f){this.listeners.push(f);return ()=>{this.listeners=this.listeners.filter(x=>x!==f);};};
  Event.prototype.removeEventListener=function(f){this.listeners=this.listeners.filter(x=>x!==f);};
  Event.prototype.raise=function(a){this.listeners.slice().forEach(f=>f(a));};

  function Cartesian2(x,y){this.x=x||0;this.y=y||0;}
  function Cartesian3(x,y,z,lat,lon){this.x=x||0;this.y=y||0;this.z=z||0;if(lat!==undefined){this._lat=lat;this._lon=lon;}}
  Cartesian3.fromRadians=function(lon,lat,h){
    const r=R+(h||0),c=Math.cos(lat);
    const p=new Cartesian3(r*c*Math.cos(lon),r*c*Math.sin(lon),r*Math.sin(lat),lat*R2D,lon*R2D);
    p._h=h||0;return p;
  };
  Cartesian3.fromDegrees=function(lon,lat,h){return Cartesian3.fromRadians(lon*D2R,lat*D2R,h);};
  Cartesian3.fromDegreesArray=function(a){const o=[];for(let i=0;i+1<a.length;i+=2)o.push(Cartesian3.fromDegrees(a[i],a[i+1]));return o;};
  Cartesian3.fromDegreesArrayHeights=function(a){const o=[];for(let i=0;i+2<a.length;i+=3)o.push(Cartesian3.fromDegrees(a[i],a[i+1],a[i+2]));return o;};
  Cartesian3.distance=function(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);};
  Cartesian3.ZERO=Object.freeze(new Cartesian3(0,0,0));
  Cartesian3.UNIT_Z=Object.freeze(new Cartesian3(0,0,1));
  function value(v){let n=0;while(v&&typeof v==="object"&&typeof v.getValue==="function"&&n++<5)v=v.getValue();return v;}
  function ll(p){
    p=value(p);if(!p)return null;
    if(p._lat!==undefined)return {lat:p._lat,lon:p._lon,h:p._h||0};
    if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z))return null;
    const r=Math.hypot(p.x,p.y,p.z);
    return {lat:Math.asin(clamp(p.z/(r||1),-1,1))*R2D,lon:Math.atan2(p.y,p.x)*R2D,h:r-R};
  }
  function Cartographic(lon,lat,h){this.longitude=lon||0;this.latitude=lat||0;this.height=h||0;}
  Cartographic.fromDegrees=function(lon,lat,h){return new Cartographic(lon*D2R,lat*D2R,h);};
  Cartographic.fromCartesian=function(p){const q=ll(p);return q?new Cartographic(q.lon*D2R,q.lat*D2R,q.h):undefined;};

  const colorCache=new Map();
  function Color(r,gr,b,a){this.red=r||0;this.green=gr||0;this.blue=b||0;this.alpha=a==null?1:a;}
  Color.prototype.withAlpha=function(a){return new Color(this.red,this.green,this.blue,a);};
  Color.prototype.toCssColorString=function(){return "rgba("+Math.round(this.red*255)+","+Math.round(this.green*255)+","+Math.round(this.blue*255)+","+this.alpha+")";};
  Color.fromCssColorString=function(s){
    if(colorCache.has(s)){const c=colorCache.get(s);return new Color(c.red,c.green,c.blue,c.alpha);}
    let c;
    const m=/^#([0-9a-f]{3,8})$/i.exec(String(s||""));
    if(m){
      let h=m[1];if(h.length===3||h.length===4)h=h.split("").map(x=>x+x).join("");
      c=new Color(parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255,h.length>=8?parseInt(h.slice(6,8),16)/255:1);
    }else{
      const t=document.createElement("canvas").getContext("2d");t.fillStyle="#fff";t.fillStyle=s||"#fff";
      const v=t.fillStyle;
      if(v.startsWith("#")&&v!==s)c=Color.fromCssColorString(v);
      else{const q=/rgba?\(([^)]+)\)/.exec(v);if(q){const a=q[1].split(",").map(Number);c=new Color(a[0]/255,a[1]/255,a[2]/255,a.length>3?a[3]:1);}else c=new Color(1,1,1,1);}
    }
    colorCache.set(s,c);return new Color(c.red,c.green,c.blue,c.alpha);
  };
  function css(c,fallback){c=value(c);if(!c)return fallback||"#fff";if(typeof c==="string")return c;if(c.toCssColorString)return c.toCssColorString();return fallback||"#fff";}

  function Collection(kind){this.kind=kind;this.items=[];this.show=true;}
  Collection.prototype.add=function(o){const item=Object.assign({show:true},o||{});this.items.push(item);request();return item;};
  Collection.prototype.remove=function(o){const i=this.items.indexOf(o);if(i>=0)this.items.splice(i,1);request();return i>=0;};
  Collection.prototype.removeAll=function(){this.items.length=0;request();};
  Collection.prototype.get=function(i){return this.items[i];};
  Collection.prototype.contains=function(o){return this.items.includes(o);};
  Collection.prototype.destroy=function(){this.items.length=0;};
  Collection.prototype.isDestroyed=function(){return false;};
  Object.defineProperty(Collection.prototype,"length",{get(){return this.items.length;}});
  function BillboardCollection(){Collection.call(this,"billboard");}
  function LabelCollection(){Collection.call(this,"label");}
  function PolylineCollection(){Collection.call(this,"line");}
  function PointPrimitiveCollection(){Collection.call(this,"point");}
  [BillboardCollection,LabelCollection,PolylineCollection,PointPrimitiveCollection].forEach(F=>F.prototype=Object.create(Collection.prototype));

  function Obj(o){Object.assign(this,o||{});}
  function Entities(){this.values=[];}
  Entities.prototype.add=function(o){const e=Object.assign({show:true},o);this.values.push(e);request();return e;};
  Entities.prototype.remove=function(e){const i=this.values.indexOf(e);if(i>=0)this.values.splice(i,1);request();return i>=0;};
  Entities.prototype.removeAll=function(){this.values.length=0;request();};
  Entities.prototype.getById=function(id){return this.values.find(e=>e.id===id);};
  function CustomDataSource(name){this.name=name;this.show=true;this.entities=new Entities();this.clustering={enabled:false};}

  function EllipsoidGeodesic(a,b){this.a=a;this.b=b;}
  EllipsoidGeodesic.prototype.interpolateUsingFraction=function(f){
    const a=this.a,b=this.b;
    const v=p=>[Math.cos(p.latitude)*Math.cos(p.longitude),Math.cos(p.latitude)*Math.sin(p.longitude),Math.sin(p.latitude)];
    const x=v(a),y=v(b),dot=clamp(x[0]*y[0]+x[1]*y[1]+x[2]*y[2],-1,1),om=Math.acos(dot);
    if(om<1e-9||Math.PI-om<1e-6)return new Cartographic(a.longitude+(b.longitude-a.longitude)*f,a.latitude+(b.latitude-a.latitude)*f,0);
    const s=Math.sin(om),u=Math.sin((1-f)*om)/s,w=Math.sin(f*om)/s;
    const p=[0,1,2].map(i=>u*x[i]+w*y[i]);
    return new Cartographic(Math.atan2(p[1],p[0]),Math.atan2(p[2],Math.hypot(p[0],p[1])),0);
  };

  function Handler(){this.actions={};handlers.push(this);}
  Handler.prototype.setInputAction=function(f,t){this.actions[t]=f;};
  Handler.prototype.removeInputAction=function(t){delete this.actions[t];};
  Handler.prototype.destroy=function(){const i=handlers.indexOf(this);if(i>=0)handlers.splice(i,1);};
  Handler.prototype.isDestroyed=function(){return !handlers.includes(this);};

  function request(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;draw();});}}
  function resize(){
    const r=document.getElementById("map-wrap").getBoundingClientRect();
    W=Math.max(1,r.width-2);H=Math.max(1,r.height-2);
    const c=container.getBoundingClientRect();if(c.width&&c.height){W=c.width;H=c.height;}
    dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    map.invalidateSize({pan:false});request();
  }
  let originX=0,originY=0,world=256;
  function transform(){
    const z=map.getZoom(),c=map.getCenter(),p=map.project(c,z);
    world=256*Math.pow(2,z);originX=p.x-W/2;originY=p.y-H/2;
  }
  function screen(lat,lon){
    const s=Math.sin(clamp(lat,-85.05112878,85.05112878)*D2R);
    let x=(lon+180)/360*world-originX;
    const y=(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*world-originY;
    while(x<W/2-world/2)x+=world;
    while(x>W/2+world/2)x-=world;
    return {x,y};
  }
  function toWindow(scene,p){const q=ll(p);if(!q)return undefined;transform();const s=screen(q.lat,q.lon);return new Cartesian2(s.x,s.y);}
  function ground(pos){
    if(!pos)return undefined;
    const q=map.containerPointToLatLng([pos.x,pos.y]);
    return Cartesian3.fromDegrees(wrapLon(q.lng),clamp(q.lat,-85,85),0);
  }
  function height(){
    const c=map.getCenter();
    return H*40075016.686*Math.cos(c.lat*D2R)/(256*Math.pow(2,map.getZoom()));
  }
  function flyTo(o){
    if(!o||!o.destination)return;
    const q=ll(o.destination);if(!q)return;
    const mpp=Math.max(1,q.h)/Math.max(H,1);
    const z=Math.log2(40075016.686*Math.max(.1,Math.cos(q.lat*D2R))/(256*mpp));
    map.setView([q.lat,q.lon],clamp(Math.round(z*2)/2,1,17));
  }
  const camera={
    get position(){const c=map.getCenter();return Cartesian3.fromDegrees(c.lng,c.lat,height());},
    get positionWC(){return camera.position;},
    get positionCartographic(){const c=map.getCenter();return new Cartographic(c.lng*D2R,c.lat*D2R,height());},
    pickEllipsoid:ground,
    getPickRay:pos=>({screen:pos}),
    computeViewRectangle(){const b=map.getBounds();return {west:b.getWest()*D2R,south:b.getSouth()*D2R,east:b.getEast()*D2R,north:b.getNorth()*D2R};},
    flyTo,setView:flyTo,
    flyToBoundingSphere(s){
      if(!s||!s.points||!s.points.length)return;
      const pts=s.points.map(ll).filter(Boolean).map(p=>[p.lat,p.lon]);
      if(pts.length===1)map.setView(pts[0],8);else if(pts.length)map.fitBounds(pts,{padding:[35,35],maxZoom:12});
    },
    moveEnd:new Event(),changed:new Event(),moveStart:new Event()
  };

  const images=new Map();
  function image(src){
    if(!src)return null;
    if(typeof src!=="string")return src;
    let im=images.get(src);
    if(!im){im=new Image();im.onload=request;im.src=src;images.set(src,im);}
    return im;
  }
  function billboard(b,id){
    const q=ll(b.position);if(!q)return;
    const p=screen(q.lat,q.lon);
    if(p.x<-60||p.y<-60||p.x>W+60||p.y>H+60)return;
    const im=image(value(b.image));if(!im)return;
    const scale=value(b.scale)||1;
    const iw=im.naturalWidth||im.width||24,ih=im.naturalHeight||im.height||24;
    const w=(value(b.width)||iw)*scale,h=(value(b.height)||ih)*scale;
    if(im instanceof HTMLImageElement&&(!im.complete||!im.naturalWidth))return;
    g.save();g.translate(p.x,p.y);
    const rot=value(b.rotation);if(rot)g.rotate(-rot);
    try{g.drawImage(im,-w/2,-h/2,w,h);}catch(e){}
    g.restore();
    if(id!==undefined)hits.push({x:p.x,y:p.y,r:Math.max(9,w/2),id,primitive:b,priority:3});
  }
  function point(b,position,id,primitive){
    const q=ll(position);if(!q)return;
    const p=screen(q.lat,q.lon);
    if(p.x<-30||p.y<-30||p.x>W+30||p.y>H+30)return;
    const r=(value(b.pixelSize)||8)/2;
    g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.fillStyle=css(b.color,"#38bdf8");g.fill();
    if(value(b.outlineWidth)){g.lineWidth=value(b.outlineWidth);g.strokeStyle=css(b.outlineColor,"#07120f");g.stroke();}
    if(id!==undefined)hits.push({x:p.x,y:p.y,r:Math.max(8,r+3),id,primitive:primitive||b,priority:3});
  }
  let labelCount=0;
  function label(b){
    if(labelCount>350)return;
    const q=ll(b.position),text=value(b.text);if(!q||!text)return;
    const dc=b.distanceDisplayCondition;
    if(dc&&height()>dc.far&&map.getZoom()<5)return;
    const p=screen(q.lat,q.lon);
    if(p.x<-100||p.y<-30||p.x>W+100||p.y>H+30)return;
    labelCount++;
    const off=value(b.pixelOffset)||{x:0,y:0};
    g.font=value(b.font)||"600 11px system-ui,sans-serif";
    g.textAlign=b.horizontalOrigin===1?"left":b.horizontalOrigin===-1?"right":"center";
    g.textBaseline="middle";g.lineWidth=3;g.strokeStyle=css(b.outlineColor,"#07120f");
    g.strokeText(String(text),p.x+off.x,p.y+off.y);
    g.fillStyle=css(b.fillColor,"#fff");g.fillText(String(text),p.x+off.x,p.y+off.y);
  }
  function line(b){
    const ps=value(b.positions);if(!ps||ps.length<2)return;
    const mat=b.material||{},u=mat.uniforms||{};
    g.beginPath();
    let prev=null;
    for(let i=0;i<ps.length;i++){
      const q=ll(ps[i]);if(!q)continue;
      const p=screen(q.lat,q.lon);
      if(!prev||Math.abs(p.x-prev.x)>world/2)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
      prev=p;
    }
    if(b.loop)g.closePath();
    g.strokeStyle=css(u.color||mat.color,"#38bdf8");g.lineWidth=Math.max(1,Math.min(value(b.width)||1.5,4));
    g.setLineDash(mat.type==="PolylineDash"?[6,5]:[]);
    g.stroke();g.setLineDash([]);
  }
  function polygon(b){
    const inst=b.geometryInstances;if(!inst)return;
    for(const it of Array.isArray(inst)?inst:[inst]){
      const h=it.geometry&&it.geometry.polygonHierarchy;if(!h)continue;
      const ps=h.positions||[];if(ps.length<3)continue;
      g.beginPath();
      ps.forEach((p,i)=>{const q=ll(p),s=screen(q.lat,q.lon);if(i)g.lineTo(s.x,s.y);else g.moveTo(s.x,s.y);});
      g.closePath();
      const a=it.attributes&&it.attributes.color;
      g.fillStyle=a&&a.css?a.css:"rgba(18,183,106,.28)";g.fill();
    }
  }

  const dataLayers=new Map();
  function drawData(layer){
    const z=map.getZoom(),size=z>=10?5:z>=6?3.8:2.8;
    const items=layer.items||[];
    g.fillStyle=layer.color;g.strokeStyle="rgba(5,15,12,.75)";g.lineWidth=.7;
    g.beginPath();
    const seen=new Set();
    for(let i=0;i<items.length;i++){
      const it=items[i];
      const p=screen(it.lat,it.lon);
      if(p.x<-8||p.y<-8||p.x>W+8||p.y>H+8)continue;
      const key=(Math.round(p.x/2))+","+(Math.round(p.y/2));
      if(!seen.has(key)){
        seen.add(key);
        if(it.color&&it.color!==layer.color){
          g.fill();g.beginPath();
          g.fillStyle=it.color;g.beginPath();g.arc(p.x,p.y,size,0,Math.PI*2);g.fill();
          g.fillStyle=layer.color;g.beginPath();
        }else{g.moveTo(p.x+size,p.y);g.arc(p.x,p.y,size,0,Math.PI*2);}
      }
      hits.push({x:p.x,y:p.y,r:Math.max(7,size+3),id:{data:true,layer:layer.id,item:it},priority:2});
    }
    g.fill();
  }

  const preRender=new Event();
  function draw(){
    if(!map._loaded)return;
    preRender.raise();
    transform();
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    hits=[];labelCount=0;
    if(grid){
      const z=map.getZoom(),step=z<=2?30:z<=4?10:z<=6?5:z<=8?2:z<=10?1:z<=12?.25:z<=14?.05:.01;
      const b=map.getBounds();
      g.strokeStyle="rgba(255,255,255,.55)";g.lineWidth=1;g.font="600 10px system-ui,sans-serif";
      const south=Math.max(-85,b.getSouth()),north=Math.min(85,b.getNorth());
      const west=b.getWest(),east=b.getEast();
      g.beginPath();
      const labels=[];
      for(let lat=Math.ceil(south/step)*step;lat<=north+1e-9;lat+=step){
        const y=map.latLngToContainerPoint([lat,0]).y;g.moveTo(0,y);g.lineTo(W,y);
        labels.push([5,y-3,fmt(lat,"N","S")]);
      }
      for(let lon=Math.ceil(west/step)*step;lon<=east+1e-9;lon+=step){
        const x=map.latLngToContainerPoint([0,lon]).x;g.moveTo(x,0);g.lineTo(x,H);
        labels.push([x+3,H-38,fmt(wrapLon(lon),"E","W")]);
      }
      g.stroke();
      for(const [x,y,t] of labels){g.textAlign="left";g.textBaseline="alphabetic";g.lineWidth=3;g.strokeStyle="#07120f";g.strokeText(t,x,y);g.fillStyle="#fff";g.fillText(t,x,y);}
    }
    for(const layer of dataLayers.values())drawData(layer);
    const later=[];
    for(const p of primitives){
      if(p.show===false)continue;
      if(p.kind==="line"){for(const b of p.items)if(b.show!==false)line(b);}
      else if(p.kind==="billboard"||p.kind==="label"||p.kind==="point")later.push(p);
      else if(p.geometryInstances)polygon(p);
    }
    for(const p of later)if(p.kind!=="label")for(const b of p.items){
      if(b.show===false)continue;
      if(p.kind==="billboard")billboard(b,b.id);else point(b,b.position,b.id,b);
    }
    for(const s of sources){
      if(s.show===false)continue;
      for(const e of s.entities.values){
        if(e.show===false)continue;
        const id=e._live||{name:e.name,chat:true};
        if(e.billboard)billboard(Object.assign({},e.billboard,{position:e.position}),id);
        if(e.point)point(e.point,e.position,id,e);
        if(e.label)label(Object.assign({},e.label,{position:e.position}));
      }
    }
    for(const p of later)if(p.kind==="label")for(const b of p.items)if(b.show!==false)label(b);
    if(!hits.length&&typeof referenceProvider==='function'){
      const ref=referenceProvider();
      if(ref){
        let p=screen(ref.lat,ref.lon),refName=ref.name;
        if(p.x<0||p.y<0||p.x>W||p.y>H){
          const center=map.getCenter();
          const choices=[[39,-98,"Kansas"],[51.51,-0.13,"London"],[35.68,139.69,"Tokyo"],
            [-1.29,36.82,"Nairobi"],[-33.87,151.21,"Sydney"],[-23.55,-46.63,"São Paulo"],
            [19.43,-99.13,"Mexico City"],[28.61,77.21,"New Delhi"],[0,0,"Gulf of Guinea"]];
          choices.sort((a,b)=>map.distance(center,[a[0],a[1]])-map.distance(center,[b[0],b[1]]));
          const choice=choices.find(a=>{const q=screen(a[0],a[1]);return q.x>=10&&q.y>=10&&q.x<=W-10&&q.y<=H-10;});
          if(choice){p=screen(choice[0],choice[1]);refName="Reference location: "+choice[2];}
          else if(W>20&&H>20){
            // Keep a labeled reference point in the current view.
            const ll=map.containerPointToLatLng([W/2,H/2]).wrap();
            p=screen(ll.lat,ll.lng);
            refName="Reference location: "+ll.lat.toFixed(2)+", "+ll.lng.toFixed(2);
          }
        }
        if(p.x>=0&&p.y>=0&&p.x<=W&&p.y<=H){
          g.save();g.beginPath();g.arc(p.x,p.y,7,0,Math.PI*2);
          g.fillStyle='#fbbf24';g.fill();g.strokeStyle='#07120f';g.lineWidth=2;g.stroke();
          g.font='600 12px system-ui,sans-serif';g.textAlign='left';g.textBaseline='middle';
          g.lineWidth=3;g.strokeText(refName,p.x+11,p.y);g.fillStyle='#fff';g.fillText(refName,p.x+11,p.y);
          g.restore();
        }
      }
    }
    if(measure.length){
      g.strokeStyle="#fde047";g.fillStyle="#fde047";g.lineWidth=3;g.beginPath();
      measure.forEach((m,i)=>{const p=screen(m.lat,m.lng);if(i)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y);});
      g.stroke();
      for(const m of measure){const p=screen(m.lat,m.lng);g.beginPath();g.arc(p.x,p.y,4,0,Math.PI*2);g.fill();}
    }
  }
  function fmt(v,a,b){const n=Math.abs(v);return (Number.isInteger(+n.toFixed(2))?String(+n.toFixed(2)):n.toFixed(2))+"° "+(v<0?b:a);}

  function drillPick(pos){
    if(!pos)return [];
    const out=[];
    for(let i=hits.length-1;i>=0;i--){
      const h=hits[i],d=Math.hypot(h.x-pos.x,h.y-pos.y);
      if(d<=h.r)out.push({id:h.id,primitive:h.primitive,d,priority:h.priority});
    }
    out.sort((a,b)=>b.priority-a.priority||a.d-b.d);
    return out;
  }
  const scene={
    mode:2,canvas:container,preRender,postRender:new Event(),
    globe:{ellipsoid:{},pick:ray=>ray?ground(ray.screen):undefined,getHeight:()=>0},
    primitives:{
      add(p){primitives.push(p);request();return p;},
      remove(p){const i=primitives.indexOf(p);if(i>=0)primitives.splice(i,1);request();return i>=0;},
      contains(p){return primitives.includes(p);},
      removeAll(){primitives.length=0;request();}
    },
    requestRender:request,drillPick,pick:pos=>drillPick(pos)[0],pickPosition:ground
  };
  const dataSources={
    add(s){if(!sources.includes(s))sources.push(s);request();return Promise.resolve(s);},
    remove(s){const i=sources.indexOf(s);if(i>=0)sources.splice(i,1);request();return i>=0;},
    contains(s){return sources.includes(s);},
    getByName(n){return sources.filter(s=>s.name===n);},
    get length(){return sources.length;},
    get(i){return sources[i];}
  };
  const viewer={scene,camera,dataSources,entities:new Entities(),clock:{currentTime:{}},isDestroyed:()=>false};

  const C={
    Cartesian2,Cartesian3,Cartographic,Color,BillboardCollection,LabelCollection,PolylineCollection,PointPrimitiveCollection,
    CustomDataSource,EllipsoidGeodesic,ScreenSpaceEventHandler:Handler,
    ScreenSpaceEventType:{LEFT_CLICK:0,LEFT_DOWN:1,LEFT_UP:2,MOUSE_MOVE:3,RIGHT_CLICK:5},
    SceneMode:{SCENE2D:2,SCENE3D:3,COLUMBUS_VIEW:1},
    HorizontalOrigin:{CENTER:0,LEFT:1,RIGHT:-1},VerticalOrigin:{CENTER:0,BOTTOM:1,TOP:-1},
    LabelStyle:{FILL:0,OUTLINE:1,FILL_AND_OUTLINE:2},HeightReference:{NONE:0,CLAMP_TO_GROUND:1,RELATIVE_TO_GROUND:2},
    Ellipsoid:{WGS84:{}},EllipsoidalOccluder:function(){this.isPointVisible=()=>true;},
    DistanceDisplayCondition:function(near,far){this.near=near;this.far=far;},
    HeadingPitchRange:function(h,p,r){this.heading=h;this.pitch=p;this.range=r;},
    BoundingSphere:{fromPoints(points){return {points,center:points[0],radius:0};}},
    Material:{fromType(type,uniforms){return {type,uniforms:uniforms||{}};}},
    PolygonGeometry:Obj,GeometryInstance:Obj,Primitive:Obj,PerInstanceColorAppearance:Obj,
    PolygonHierarchy:function(positions,holes){this.positions=positions||[];this.holes=holes||[];},
    ColorGeometryInstanceAttribute:{fromColor(c){return {css:css(c)};}},
    SceneTransforms:{worldToWindowCoordinates:toWindow,wgs84ToWindowCoordinates:toWindow},
    Math:{toDegrees:r=>r*R2D,toRadians:d=>d*D2R,clamp},
    defined:v=>v!==undefined&&v!==null
  };
  root.Cesium=C;

  map.on("move zoom moveend zoomend resize viewreset",()=>{request();});
  map.on("moveend",()=>{camera.moveEnd.raise();camera.changed.raise();});
  map.on("click",e=>{
    const pos=new Cartesian2(e.containerPoint.x,e.containerPoint.y);
    handlers.slice().forEach(h=>{if(h.actions[0])h.actions[0]({position:pos});});
    if(onClick)onClick(e,pos);
  });
  map.setView([25,-30],1);
  if(window.ResizeObserver)new ResizeObserver(resize).observe(document.getElementById("map-wrap"));
  setInterval(()=>{if(primitives.length||sources.some(s=>s.show&&s.entities.values.length))request();},1000);

  let referenceProvider=null;
  root.SdrMap2D={
    setReferenceProvider(f){referenceProvider=f;request();},
    map,viewer,request,resize,screen,dataLayers,
    onClick(f){onClick=f;},
    setGrid(on){grid=!!on;request();},
    isGrid(){return grid;},
    setMeasure(points){measure=points;request();},
    stats(){return {primitives:primitives.length,hits:hits.length,visible:primitives.reduce((n,p)=>n+(p.show!==false&&p.items?p.items.filter(i=>i.show!==false).length:0),0)};}
  };
})(window);
