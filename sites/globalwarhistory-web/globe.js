/* globalwarhistory.app: bridge between the 3D globe and Website View. */
(function () {
  "use strict";
  var launch = window.GsaWarLaunch || {};
  var started = Date.now();

  function addButton() {
    var header=document.querySelector("header.hud-top");
    if(!header||document.getElementById("war-website-view"))return;
    var a=document.createElement("a");
    a.id="war-website-view";a.href="/app/";a.textContent="Website View";
    a.setAttribute("aria-label","Switch to Website View");
    var brand=header.querySelector(".brand");
    if(brand&&brand.nextSibling)header.insertBefore(a,brand.nextSibling);
    else header.appendChild(a);
  }

  function stripLinks(root) {
    if(!root||!root.querySelectorAll)return;
    var list=[];
    if(root.matches&&root.matches("a[href]"))list.push(root);
    Array.prototype.push.apply(list,root.querySelectorAll("a[href]"));
    list.forEach(function(a){
      var href=a.getAttribute("href")||"";
      if(/^\s*(?:https?:)?\/\//i.test(href)) {
        try {
          var u=new URL(href,location.href);
          if(u.origin===location.origin)return;
        } catch(e){}
        a.removeAttribute("href");
        a.removeAttribute("target");
      }
    });
  }

  function renameGroups() {
    [["group-conflict-military","CONFLICT"],["group-history-archaeology","HISTORY"]].forEach(function(pair){
      var g=document.getElementById(pair[0]);
      var s=g&&g.querySelector(":scope > summary span");
      if(s&&s.textContent!==pair[1])s.textContent=pair[1];
    });
  }

  function activate(id) {
    id=String(id||"").replace(/^x:/,"");
    if(!id)return false;
    var X=window.GsaExtraLayers;
    if(X&&X.registry&&X.registry.layers.some(function(l){return l.key===id;})) {
      if(!X.isOn(id))X.setActive(id,true);
      return true;
    }
    if(window.GsaMap) {
      try {
        if(!window.GsaMap.isOn(id))window.GsaMap.setLayer(id,true);
        return true;
      } catch(e){return false;}
    }
    return false;
  }

  function startLaunch() {
    var ids=[];
    if(launch.layer)ids.push(launch.layer);
    if(launch.on)ids=ids.concat(launch.on.split(","));
    if(!ids.length)return;
    function attempt() {
      var X=window.GsaExtraLayers;
      var ready=window.GsaMap&&X&&document.querySelector("#cesium canvas");
      if(!ready) {
        if(Date.now()-started<60000)setTimeout(attempt,250);
        return;
      }
      ids.forEach(activate);
      var tries=0;
      function camera() {
        var api=window.GsaWarApi;
        var v=api&&api.viewer&&api.viewer();
        if(!v) {
          if(++tries<40)setTimeout(camera,250);
          return;
        }
        if(launch.lat!==null&&launch.lat!==undefined&&launch.lon!==null&&launch.lon!==undefined&&window.Cesium) {
          var lat=Number(launch.lat),lon=Number(launch.lon),z=Number(launch.z)||180000;
          if(Number.isFinite(lat)&&Number.isFinite(lon)) {
            v.camera.setView({destination:window.Cesium.Cartesian3.fromDegrees(lon,lat,z)});
            v.scene.requestRender();
          }
        }
        if(launch.entry&&window.GsaWarData) {
          window.GsaWarData().then(function(d){
            var e=d.entries.filter(function(x){return x.id===launch.entry;})[0];
            if(e)showEntry(e);
          }).catch(function(){});
        }
      }
      camera();
    }
    setTimeout(attempt,800);
  }

  /* A compact, resizable card for the entry selected on the Website View. */
  function showEntry(e) {
    if(document.getElementById("war-launch-card"))return;
    var el=document.createElement("section");
    el.id="war-launch-card";el.setAttribute("role","dialog");el.setAttribute("aria-label",e.title);
    var head=document.createElement("div");head.className="war-card-head";
    var title=document.createElement("strong");title.textContent=e.title;head.appendChild(title);
    function button(label,text,fn) {
      var b=document.createElement("button");b.type="button";b.title=label;b.setAttribute("aria-label",label);b.textContent=text;
      b.addEventListener("click",fn);head.appendChild(b);return b;
    }
    var body=document.createElement("div");body.className="war-card-body";
    var img=document.createElement("img");img.src=e.image;img.alt=e.title;body.appendChild(img);
    var meta=document.createElement("p");meta.className="war-card-meta";meta.textContent=e.date+" · "+e.location;body.appendChild(meta);
    var p=document.createElement("p");p.textContent=e.excerpt;body.appendChild(p);
    var a=document.createElement("a");a.href="/app/?entry="+encodeURIComponent(e.id);a.textContent="Read the full entry";body.appendChild(a);
    var min=button("Minimize","−",function(){
      var m=el.classList.toggle("war-min");
      min.textContent=m?"+":"−";min.title=m?"Restore":"Minimize";min.setAttribute("aria-label",min.title);
    });
    var full=button("Full screen","⛶",function(){
      el.classList.remove("war-min");min.textContent="−";min.title="Minimize";min.setAttribute("aria-label","Minimize");
      var f=el.classList.toggle("war-full");full.title=f?"Exit full screen":"Full screen";full.setAttribute("aria-label",full.title);
    });
    button("Close","×",function(){el.remove();});
    var resize=document.createElement("div");resize.className="war-card-resize";resize.setAttribute("role","separator");resize.setAttribute("aria-label","Resize window");
    el.appendChild(head);el.appendChild(body);el.appendChild(resize);document.body.appendChild(el);
    function drag(handle,mode) {
      handle.addEventListener("pointerdown",function(ev){
        if(ev.button!==0&&ev.pointerType==="mouse")return;
        if(mode==="move"&&ev.target.closest("button"))return;
        if(el.classList.contains("war-full"))return;
        ev.preventDefault();
        var r=el.getBoundingClientRect(),sx=ev.clientX,sy=ev.clientY;
        handle.setPointerCapture(ev.pointerId);
        el.style.right="auto";el.style.bottom="auto";
        function move(m) {
          var dx=m.clientX-sx,dy=m.clientY-sy;
          if(mode==="move") {
            el.style.left=Math.max(0,Math.min(innerWidth-r.width,r.left+dx))+"px";
            el.style.top=Math.max(0,Math.min(innerHeight-50,r.top+dy))+"px";
          } else {
            el.style.left=r.left+"px";el.style.top=r.top+"px";
            el.style.width=Math.max(240,Math.min(innerWidth-r.left,r.width+dx))+"px";
            el.style.height=Math.max(160,Math.min(innerHeight-r.top,r.height+dy))+"px";
          }
        }
        function end(){handle.removeEventListener("pointermove",move);handle.removeEventListener("pointerup",end);handle.removeEventListener("pointercancel",end);}
        handle.addEventListener("pointermove",move);handle.addEventListener("pointerup",end);handle.addEventListener("pointercancel",end);
      });
    }
    drag(head,"move");drag(resize,"resize");
  }

  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("#open-categories");
    var W=window.GsaWelcome;
    if(!b||!W)return;
    var before=W.isOpen();
    setTimeout(function(){
      if(W.isOpen()!==before)return;
      if(before)W.close();
      else W.open({spin:false,dock:!window.matchMedia("(max-width: 800px)").matches});
    },0);
  },true);

  function start() {
    addButton();renameGroups();stripLinks(document);
    new MutationObserver(function(records){
      for(var i=0;i<records.length;i++) {
        var r=records[i];
        if(r.type==="attributes")stripLinks(r.target);
        else for(var j=0;j<r.addedNodes.length;j++) {
          var n=r.addedNodes[j];
          if(n.nodeType===1)stripLinks(n);
        }
      }
    }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["href"]});
    startLaunch();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);
  else start();
})();
