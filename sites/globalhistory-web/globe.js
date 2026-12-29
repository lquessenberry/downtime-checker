/* globalhistory.app only: History and Archaeology on the 3D globe. */
(function () {
  "use strict";
  var q=new URLSearchParams(location.search);
  var requested=q.get("layer")||q.get("on")||"";
  var entryId=q.get("entry")||"";
  var lat=q.has("lat")&&q.get("lat")!==""?Number(q.get("lat")):NaN;
  var lon=q.has("lon")&&q.get("lon")!==""?Number(q.get("lon")):NaN;
  var hasPoint=Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
  var viewer=null,started=Date.now(),data=null,dataPromise=null,details={},collections={};
  var active={history:false,archaeology:false};
  var script=document.getElementById("gh-globe-bridge");
  var version=script?script.dataset.version:"";
  function url(p){return p+"?v="+encodeURIComponent(version||"");}
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function get(p){return fetch(url(p)).then(function(r){if(!r.ok)throw new Error("Unable to load history data");return r.json();});}
  function load(){
    if(!dataPromise)dataPromise=get("/globalhistory-web/data/index.json").then(function(d){data=d;return d;});
    return dataPromise;
  }
  if(window.GsaMapLink&&window.GsaMapLink.arm){
    var arm=window.GsaMapLink.arm;
    window.GsaMapLink.arm=function(v){viewer=v||viewer;return arm.apply(this,arguments);};
  }

  function redraw(){try{if(viewer&&viewer.scene)viewer.scene.requestRender();}catch(e){}}
  function setLayer(key,on){
    if(!viewer||!window.Cesium)return;
    load().then(function(d){
      var C=window.Cesium;
      if(!collections[key]){
        var ds=new C.CustomDataSource("globalhistory-"+key);
        d.entries.forEach(function(e){
          if(e.layer!==key)return;
          ds.entities.add({
            id:"gh-"+e.id,name:e.title,
            position:C.Cartesian3.fromDegrees(e.lon,e.lat,0),
            point:{pixelSize:8,color:C.Color.fromCssColorString(key==="archaeology"?"#5eead4":"#f3c969"),
              outlineColor:C.Color.fromCssColorString("#07101f"),outlineWidth:1,
              disableDepthTestDistance:Number.POSITIVE_INFINITY}
          });
        });
        collections[key]=ds;
        viewer.dataSources.add(ds);
      }
      collections[key].show=on;
      active[key]=on;
      sync();redraw();
    });
  }
  function sync(){
    document.querySelectorAll("[data-gh-layer]").forEach(function(b){
      var on=active[b.getAttribute("data-gh-layer")];
      b.setAttribute("aria-pressed",String(on));
    });
  }
  function fly(la,lo){
    if(!viewer||!window.Cesium)return;
    var C=window.Cesium,w=window.GsaWelcome;
    try{if(w&&w.releaseCamera)w.releaseCamera();if(w&&w.stopSpin)w.stopSpin();}catch(e){}
    viewer.camera.cancelFlight();
    viewer.camera.flyTo({destination:C.Cartesian3.fromDegrees(lo,la,650000),
      orientation:{heading:0,pitch:C.Math.toRadians(-90),roll:0},duration:1.5});
  }

  var popup=null,popupToken=0;
  function ensurePopup(){
    if(popup)return popup;
    popup=document.createElement("section");
    popup.id="gh-popup";
    popup.setAttribute("role","dialog");
    popup.setAttribute("aria-labelledby","gh-popup-title");
    popup.hidden=true;
    popup.innerHTML='<div class="gh-head"><h2 id="gh-popup-title"></h2><div class="gh-controls">'+
      '<button type="button" data-gh="min" aria-label="Minimize window" title="Minimize">—</button>'+
      '<button type="button" data-gh="full" aria-label="Full screen window" title="Full screen">⛶</button>'+
      '<button type="button" data-gh="close" aria-label="Close window" title="Close">×</button></div></div>'+
      '<div class="gh-body"></div><div class="gh-resize" title="Drag to resize"></div>';
    document.body.appendChild(popup);
    popup.addEventListener("click",function(ev){
      var b=ev.target.closest("[data-gh]");
      if(b){
        var a=b.getAttribute("data-gh");
        if(a==="close"){popup.hidden=true;popupToken++;}
        if(a==="min"){
          popup.classList.remove("gh-full");
          popup.classList.toggle("gh-min");
          if(popup.classList.contains("gh-min")){
            var r=popup.getBoundingClientRect();
            place(Math.max(8,Math.min(r.left,innerWidth-r.width-8)),Math.max(8,innerHeight-popup.offsetHeight-8));
          }
        }
        if(a==="full"){popup.classList.remove("gh-min");popup.classList.toggle("gh-full");}
      }
      var v=ev.target.closest("[data-gh-view]");
      if(v){
        var box=v.closest(".gh-debate"),choice=v.getAttribute("data-gh-view");
        box.querySelectorAll("[data-gh-view]").forEach(function(x){x.setAttribute("aria-pressed",String(x===v));});
        box.querySelectorAll("[data-gh-panel]").forEach(function(x){x.hidden=choice!=="all"&&x.getAttribute("data-gh-panel")!==choice;});
        box.querySelector(".gh-views").classList.toggle("single",choice!=="all");
      }
    });
    function place(l,t,w,h){
      var r=popup.getBoundingClientRect();
      popup.style.right="auto";popup.style.left=l+"px";popup.style.top=t+"px";
      popup.style.width=(w==null?r.width:w)+"px";
      if(!popup.classList.contains("gh-min"))popup.style.height=(h==null?r.height:h)+"px";
    }
    function drag(handle,resize){
      handle.addEventListener("pointerdown",function(ev){
        if(ev.button!==0||popup.classList.contains("gh-full")||(!resize&&ev.target.closest("button")))return;
        ev.preventDefault();ev.stopPropagation();
        var r=popup.getBoundingClientRect(),x=ev.clientX,y=ev.clientY;
        handle.setPointerCapture(ev.pointerId);
        function move(e){
          var dx=e.clientX-x,dy=e.clientY-y;
          if(resize)place(r.left,r.top,Math.max(260,Math.min(innerWidth-r.left,r.width+dx)),Math.max(160,Math.min(innerHeight-r.top,r.height+dy)));
          else place(Math.max(0,Math.min(innerWidth-80,r.left+dx)),Math.max(0,Math.min(innerHeight-48,r.top+dy)));
        }
        function end(){handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",end);handle.removeEventListener("pointercancel",end);}
        handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
      });
    }
    drag(popup.querySelector(".gh-head"),false);
    drag(popup.querySelector(".gh-resize"),true);
    return popup;
  }
  function openEntry(id){
    load().then(function(d){
      var e=d.entries.filter(function(x){return x.id===id;})[0];
      if(!e)return;
      var p=ensurePopup(),token=++popupToken;
      p.className="";p.removeAttribute("style");p.hidden=false;
      p.querySelector("h2").textContent=e.title;
      var body=p.querySelector(".gh-body");
      var link='<p><a href="/app/?entry='+encodeURIComponent(e.id)+'">Read in Website View</a></p>';
      if(e.id==="khazar-disputed-viewpoints"){
        body.innerHTML='<p>'+esc(e.summary)+'</p>'+d.viewpoints.map(function(v){
          return '<div class="gh-debate"><h3>'+esc(v.title)+'</h3><p>'+esc(v.intro)+'</p><div class="gh-switch"><button type="button" data-gh-view="all" aria-pressed="true">Side by side</button>'+
            v.views.map(function(x,i){return '<button type="button" data-gh-view="'+i+'" aria-pressed="false">'+esc(v.id==="khazar-legends"?"Tradition "+(i+1):x.label)+'</button>';}).join("")+
            '</div><div class="gh-views">'+v.views.map(function(x,i){return '<div data-gh-panel="'+i+'"><strong>'+esc(x.label)+'</strong><h4>'+esc(x.title)+'</h4>'+x.text.map(function(t){return '<p>'+esc(t)+'</p>';}).join("")+'</div>';}).join("")+'</div></div>';
        }).join("");
        return;
      }
      var head='<img src="'+esc(url(e.image))+'" alt="'+esc(e.title)+'"><p class="gh-meta">'+esc(e.date+" · "+e.location)+'</p>';
      body.innerHTML=head+'<p>'+esc(e.summary)+'</p>';
      var era=d.eras[e.era].id;
      if(!details[era])details[era]=get("/globalhistory-web/data/"+era+".json");
      details[era].then(function(all){
        if(token!==popupToken)return;
        var x=all[e.id]||{};
        body.innerHTML=head+'<p>'+esc(x.summary||e.summary).replace(/\n\n/g,"</p><p>")+'</p>'+
          (x.details||[]).map(function(pair){return '<h3>'+esc(pair[0])+'</h3><p>'+esc(pair[1]).replace(/\n\n/g,"</p><p>")+'</p>';}).join("")+link;
      }).catch(function(){});
    });
  }

  function addUI(){
    var header=document.querySelector("header.hud-top");
    if(header&&!document.getElementById("gh-website-view")){
      var a=document.createElement("a");
      a.id="gh-website-view";a.href="/app/";a.textContent="Website View";
      a.setAttribute("aria-label","Switch to Website View");
      var brand=header.querySelector(".brand");
      if(brand&&brand.nextSibling)header.insertBefore(a,brand.nextSibling);else header.appendChild(a);
    }
    var home=document.querySelector("#welcome [data-welcome-home]");
    if(home&&!document.getElementById("gh-globe-layers")){
      var box=document.createElement("div");
      box.id="gh-globe-layers";
      box.innerHTML='<p>GLOBAL HISTORY COLLECTION</p>'+
        '<button type="button" data-gh-layer="history" aria-pressed="false"><span>📜 History</span><span class="gh-switch-dot"></span></button>'+
        '<button type="button" data-gh-layer="archaeology" aria-pressed="false"><span>🏛 Archaeology</span><span class="gh-switch-dot"></span></button>';
      var list=home.querySelector("[data-welcome-list]");
      if(list)home.insertBefore(box,list);else home.appendChild(box);
      box.addEventListener("click",function(ev){
        var b=ev.target.closest("[data-gh-layer]");if(!b)return;
        var k=b.getAttribute("data-gh-layer");setLayer(k,!active[k]);
      });
      sync();
    }
  }

  function cleanLinks(root){
    if(!root||!root.querySelectorAll)return;
    var links=[];
    if(root.matches&&root.matches("a[href]"))links.push(root);
    root.querySelectorAll("a[href]").forEach(function(a){links.push(a);});
    links.forEach(function(a){
      var h=a.getAttribute("href")||"";
      if(/^(?:https?:)?\/\//i.test(h)){
        try{
          if(new URL(h,location.href).origin!==location.origin){a.removeAttribute("href");a.removeAttribute("target");}
        }catch(e){a.removeAttribute("href");}
      }
    });
  }
  document.addEventListener("click",function(ev){
    var a=ev.target.closest&&ev.target.closest("a[href]");
    if(a){try{if(new URL(a.getAttribute("href"),location.href).origin!==location.origin)ev.preventDefault();}catch(e){}}
  },true);

  var initialized=false;
  function initViewer(){
    if(!viewer||!window.Cesium){
      if(Date.now()-started<60000)setTimeout(initViewer,200);
      return;
    }
    if(initialized)return;initialized=true;
    var C=window.Cesium;
    var handler=new C.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction(function(ev){
      var picked=viewer.scene.pick(ev.position);
      var id=picked&&picked.id&&picked.id.id;
      if(typeof id==="string"&&id.indexOf("gh-")===0)openEntry(id.slice(3));
    },C.ScreenSpaceEventType.LEFT_CLICK);

    if(requested==="history"||requested==="archaeology"){
      setLayer(requested,true);
      if(hasPoint)fly(lat,lon);
      if(entryId)openEntry(entryId);
      document.body.dataset.ghDeepLink="ready";
    }else if(requested){
      var tries=0;
      (function activate(){
        var x=window.GsaExtraLayers;
        var b=Array.prototype.slice.call(document.querySelectorAll("[data-xl-toggle]")).filter(function(el){return el.getAttribute("data-xl-toggle")===requested;})[0];
        if((!x||!b)&&tries++<50){setTimeout(activate,200);return;}
        try{
          if(x&&x.setActive){if(!x.isOn(requested))x.setActive(requested,true);}
          else if(b&&b.getAttribute("aria-pressed")!=="true")b.click();
          if(window.GsaWelcome&&window.GsaWelcome.syncSwitches)window.GsaWelcome.syncSwitches();
        }catch(e){}
        if(hasPoint)fly(lat,lon);
        document.body.dataset.ghDeepLink="ready";
      })();
    }else{
      setLayer("history",true);
      setLayer("archaeology",true);
    }
  }

  document.addEventListener("click",function(ev){
    var b=ev.target.closest&&ev.target.closest("#open-categories");
    var W=window.GsaWelcome;
    if(!b||!W)return;
    var before=W.isOpen();
    setTimeout(function(){
      document.documentElement.classList.remove("welcome-pending");
      if(W.isOpen()!==before)return;
      if(before)W.close();
      else W.open({spin:false,dock:!window.matchMedia("(max-width: 800px)").matches});
      addUI();
    },0);
  },true);

  function start(){
    addUI();cleanLinks(document);
    new MutationObserver(function(records){
      var need=false;
      records.forEach(function(r){
        r.addedNodes.forEach(function(n){if(n.nodeType===1){cleanLinks(n);need=true;}});
        if(r.type==="attributes")cleanLinks(r.target);
      });
      if(need&&!document.getElementById("gh-globe-layers"))addUI();
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]});
    initViewer();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
