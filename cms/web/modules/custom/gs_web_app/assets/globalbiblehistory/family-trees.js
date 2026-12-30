/* Shared visual genealogy for globalbiblehistory.app Website View and 3D globe. */
(function(root){
"use strict";
const DATA={"matthew":[{"name":"Abraham","notes":[],"ref":"Matthew 1:2","gen":"Entry 1 of 41 in Matthew"},{"name":"Isaac","notes":[],"ref":"Matthew 1:2","gen":"Entry 2 of 41 in Matthew"},{"name":"Jacob","notes":[],"ref":"Matthew 1:2","gen":"Entry 3 of 41 in Matthew"},{"name":"Judah (and his brothers)","notes":["by Tamar: Perez and Zerah"],"ref":"Matthew 1:2","gen":"Entry 4 of 41 in Matthew"},{"name":"Perez","notes":[],"ref":"Matthew 1:3","gen":"Entry 5 of 41 in Matthew"},{"name":"Hezron","notes":[],"ref":"Matthew 1:3","gen":"Entry 6 of 41 in Matthew"},{"name":"Ram","notes":[],"ref":"Matthew 1:3","gen":"Entry 7 of 41 in Matthew"},{"name":"Amminadab","notes":[],"ref":"Matthew 1:4","gen":"Entry 8 of 41 in Matthew"},{"name":"Nahshon","notes":[],"ref":"Matthew 1:4","gen":"Entry 9 of 41 in Matthew"},{"name":"Salmon","notes":[],"ref":"Matthew 1:4","gen":"Entry 10 of 41 in Matthew"},{"name":"Boaz","notes":["by Rahab"],"ref":"Matthew 1:5","gen":"Entry 11 of 41 in Matthew"},{"name":"Obed","notes":["by Ruth"],"ref":"Matthew 1:5","gen":"Entry 12 of 41 in Matthew"},{"name":"Jesse","notes":[],"ref":"Matthew 1:5","gen":"Entry 13 of 41 in Matthew"},{"name":"David the king","notes":[],"ref":"Matthew 1:6","gen":"Entry 14 of 41 in Matthew"},{"name":"Solomon","notes":["by the wife of Uriah"],"ref":"Matthew 1:6","gen":"Entry 15 of 41 in Matthew"},{"name":"Rehoboam","notes":[],"ref":"Matthew 1:7","gen":"Entry 16 of 41 in Matthew"},{"name":"Abijah","notes":[],"ref":"Matthew 1:7","gen":"Entry 17 of 41 in Matthew"},{"name":"Asa","notes":[],"ref":"Matthew 1:7","gen":"Entry 18 of 41 in Matthew"},{"name":"Jehoshaphat","notes":[],"ref":"Matthew 1:8","gen":"Entry 19 of 41 in Matthew"},{"name":"Joram","notes":[],"ref":"Matthew 1:8","gen":"Entry 20 of 41 in Matthew"},{"name":"Uzziah","notes":[],"ref":"Matthew 1:8","gen":"Entry 21 of 41 in Matthew"},{"name":"Jotham","notes":[],"ref":"Matthew 1:9","gen":"Entry 22 of 41 in Matthew"},{"name":"Ahaz","notes":[],"ref":"Matthew 1:9","gen":"Entry 23 of 41 in Matthew"},{"name":"Hezekiah","notes":[],"ref":"Matthew 1:9","gen":"Entry 24 of 41 in Matthew"},{"name":"Manasseh","notes":[],"ref":"Matthew 1:10","gen":"Entry 25 of 41 in Matthew"},{"name":"Amon","notes":[],"ref":"Matthew 1:10","gen":"Entry 26 of 41 in Matthew"},{"name":"Josiah","notes":[],"ref":"Matthew 1:10","gen":"Entry 27 of 41 in Matthew"},{"name":"Jeconiah (and his brothers)","notes":[],"ref":"Matthew 1:11","gen":"Entry 28 of 41 in Matthew"},{"name":"Shealtiel","notes":[],"ref":"Matthew 1:12","gen":"Entry 29 of 41 in Matthew"},{"name":"Zerubbabel","notes":[],"ref":"Matthew 1:12","gen":"Entry 30 of 41 in Matthew"},{"name":"Abiud","notes":[],"ref":"Matthew 1:13","gen":"Entry 31 of 41 in Matthew"},{"name":"Eliakim","notes":[],"ref":"Matthew 1:13","gen":"Entry 32 of 41 in Matthew"},{"name":"Azor","notes":[],"ref":"Matthew 1:13","gen":"Entry 33 of 41 in Matthew"},{"name":"Zadok","notes":[],"ref":"Matthew 1:14","gen":"Entry 34 of 41 in Matthew"},{"name":"Achim","notes":[],"ref":"Matthew 1:14","gen":"Entry 35 of 41 in Matthew"},{"name":"Eliud","notes":[],"ref":"Matthew 1:14","gen":"Entry 36 of 41 in Matthew"},{"name":"Eleazar","notes":[],"ref":"Matthew 1:15","gen":"Entry 37 of 41 in Matthew"},{"name":"Matthan","notes":[],"ref":"Matthew 1:15","gen":"Entry 38 of 41 in Matthew"},{"name":"Jacob","notes":[],"ref":"Matthew 1:15","gen":"Entry 39 of 41 in Matthew"},{"name":"Joseph (husband of Mary)","notes":[],"ref":"Matthew 1:16","gen":"Entry 40 of 41 in Matthew"},{"name":"Jesus (born of Mary)","notes":[],"ref":"Matthew 1:16","gen":"Entry 41 of 41 in Matthew"}],"luke":[{"name":"Jesus","notes":[],"ref":"Luke 3:23","gen":"Entry 1 of 77 in Luke"},{"name":"Joseph (as was supposed)","notes":[],"ref":"Luke 3:23","gen":"Entry 2 of 77 in Luke"},{"name":"Heli","notes":[],"ref":"Luke 3:23","gen":"Entry 3 of 77 in Luke"},{"name":"Matthat","notes":[],"ref":"Luke 3:24","gen":"Entry 4 of 77 in Luke"},{"name":"Levi","notes":[],"ref":"Luke 3:24","gen":"Entry 5 of 77 in Luke"},{"name":"Melchi","notes":[],"ref":"Luke 3:24","gen":"Entry 6 of 77 in Luke"},{"name":"Jannai","notes":[],"ref":"Luke 3:24","gen":"Entry 7 of 77 in Luke"},{"name":"Joseph","notes":[],"ref":"Luke 3:24","gen":"Entry 8 of 77 in Luke"},{"name":"Mattathias","notes":[],"ref":"Luke 3:25","gen":"Entry 9 of 77 in Luke"},{"name":"Amos","notes":[],"ref":"Luke 3:25","gen":"Entry 10 of 77 in Luke"},{"name":"Nahum","notes":[],"ref":"Luke 3:25","gen":"Entry 11 of 77 in Luke"},{"name":"Esli","notes":[],"ref":"Luke 3:25","gen":"Entry 12 of 77 in Luke"},{"name":"Naggai","notes":[],"ref":"Luke 3:25","gen":"Entry 13 of 77 in Luke"},{"name":"Maath","notes":[],"ref":"Luke 3:26","gen":"Entry 14 of 77 in Luke"},{"name":"Mattathias","notes":[],"ref":"Luke 3:26","gen":"Entry 15 of 77 in Luke"},{"name":"Semein","notes":[],"ref":"Luke 3:26","gen":"Entry 16 of 77 in Luke"},{"name":"Josech","notes":[],"ref":"Luke 3:26","gen":"Entry 17 of 77 in Luke"},{"name":"Joda","notes":[],"ref":"Luke 3:26","gen":"Entry 18 of 77 in Luke"},{"name":"Joanan","notes":[],"ref":"Luke 3:27","gen":"Entry 19 of 77 in Luke"},{"name":"Rhesa","notes":[],"ref":"Luke 3:27","gen":"Entry 20 of 77 in Luke"},{"name":"Zerubbabel","notes":[],"ref":"Luke 3:27","gen":"Entry 21 of 77 in Luke"},{"name":"Shealtiel","notes":[],"ref":"Luke 3:27","gen":"Entry 22 of 77 in Luke"},{"name":"Neri","notes":[],"ref":"Luke 3:27","gen":"Entry 23 of 77 in Luke"},{"name":"Melchi","notes":[],"ref":"Luke 3:28","gen":"Entry 24 of 77 in Luke"},{"name":"Addi","notes":[],"ref":"Luke 3:28","gen":"Entry 25 of 77 in Luke"},{"name":"Cosam","notes":[],"ref":"Luke 3:28","gen":"Entry 26 of 77 in Luke"},{"name":"Elmadam","notes":[],"ref":"Luke 3:28","gen":"Entry 27 of 77 in Luke"},{"name":"Er","notes":[],"ref":"Luke 3:28","gen":"Entry 28 of 77 in Luke"},{"name":"Joshua","notes":[],"ref":"Luke 3:29","gen":"Entry 29 of 77 in Luke"},{"name":"Eliezer","notes":[],"ref":"Luke 3:29","gen":"Entry 30 of 77 in Luke"},{"name":"Jorim","notes":[],"ref":"Luke 3:29","gen":"Entry 31 of 77 in Luke"},{"name":"Matthat","notes":[],"ref":"Luke 3:29","gen":"Entry 32 of 77 in Luke"},{"name":"Levi","notes":[],"ref":"Luke 3:29","gen":"Entry 33 of 77 in Luke"},{"name":"Simeon","notes":[],"ref":"Luke 3:30","gen":"Entry 34 of 77 in Luke"},{"name":"Judah","notes":[],"ref":"Luke 3:30","gen":"Entry 35 of 77 in Luke"},{"name":"Joseph","notes":[],"ref":"Luke 3:30","gen":"Entry 36 of 77 in Luke"},{"name":"Jonam","notes":[],"ref":"Luke 3:30","gen":"Entry 37 of 77 in Luke"},{"name":"Eliakim","notes":[],"ref":"Luke 3:30","gen":"Entry 38 of 77 in Luke"},{"name":"Melea","notes":[],"ref":"Luke 3:31","gen":"Entry 39 of 77 in Luke"},{"name":"Menna","notes":[],"ref":"Luke 3:31","gen":"Entry 40 of 77 in Luke"},{"name":"Mattatha","notes":[],"ref":"Luke 3:31","gen":"Entry 41 of 77 in Luke"},{"name":"Nathan","notes":[],"ref":"Luke 3:31","gen":"Entry 42 of 77 in Luke"},{"name":"David","notes":[],"ref":"Luke 3:31","gen":"Entry 43 of 77 in Luke"},{"name":"Jesse","notes":[],"ref":"Luke 3:32","gen":"Entry 44 of 77 in Luke"},{"name":"Obed","notes":[],"ref":"Luke 3:32","gen":"Entry 45 of 77 in Luke"},{"name":"Boaz","notes":[],"ref":"Luke 3:32","gen":"Entry 46 of 77 in Luke"},{"name":"Salmon","notes":[],"ref":"Luke 3:32","gen":"Entry 47 of 77 in Luke"},{"name":"Nahshon","notes":[],"ref":"Luke 3:32","gen":"Entry 48 of 77 in Luke"},{"name":"Amminadab","notes":[],"ref":"Luke 3:33","gen":"Entry 49 of 77 in Luke"},{"name":"Ram (or Admin / Arni)","notes":[],"ref":"Luke 3:33","gen":"Entry 50 of 77 in Luke"},{"name":"Hezron","notes":[],"ref":"Luke 3:33","gen":"Entry 51 of 77 in Luke"},{"name":"Perez","notes":[],"ref":"Luke 3:33","gen":"Entry 52 of 77 in Luke"},{"name":"Judah","notes":[],"ref":"Luke 3:33","gen":"Entry 53 of 77 in Luke"},{"name":"Jacob","notes":[],"ref":"Luke 3:34","gen":"Entry 54 of 77 in Luke"},{"name":"Isaac","notes":[],"ref":"Luke 3:34","gen":"Entry 55 of 77 in Luke"},{"name":"Abraham","notes":[],"ref":"Luke 3:34","gen":"Entry 56 of 77 in Luke"},{"name":"Terah","notes":[],"ref":"Luke 3:34","gen":"Entry 57 of 77 in Luke"},{"name":"Nahor","notes":[],"ref":"Luke 3:34","gen":"Entry 58 of 77 in Luke"},{"name":"Serug","notes":[],"ref":"Luke 3:35","gen":"Entry 59 of 77 in Luke"},{"name":"Reu","notes":[],"ref":"Luke 3:35","gen":"Entry 60 of 77 in Luke"},{"name":"Peleg","notes":[],"ref":"Luke 3:35","gen":"Entry 61 of 77 in Luke"},{"name":"Eber","notes":[],"ref":"Luke 3:35","gen":"Entry 62 of 77 in Luke"},{"name":"Shelah","notes":[],"ref":"Luke 3:35","gen":"Entry 63 of 77 in Luke"},{"name":"Cainan","notes":[],"ref":"Luke 3:36","gen":"Entry 64 of 77 in Luke"},{"name":"Arphaxad","notes":[],"ref":"Luke 3:36","gen":"Entry 65 of 77 in Luke"},{"name":"Shem","notes":[],"ref":"Luke 3:36","gen":"Entry 66 of 77 in Luke"},{"name":"Noah","notes":[],"ref":"Luke 3:36","gen":"Entry 67 of 77 in Luke"},{"name":"Lamech","notes":[],"ref":"Luke 3:36","gen":"Entry 68 of 77 in Luke"},{"name":"Methuselah","notes":[],"ref":"Luke 3:37","gen":"Entry 69 of 77 in Luke"},{"name":"Enoch","notes":[],"ref":"Luke 3:37","gen":"Entry 70 of 77 in Luke"},{"name":"Jared","notes":[],"ref":"Luke 3:37","gen":"Entry 71 of 77 in Luke"},{"name":"Mahalalel","notes":[],"ref":"Luke 3:37","gen":"Entry 72 of 77 in Luke"},{"name":"Cainan","notes":[],"ref":"Luke 3:37","gen":"Entry 73 of 77 in Luke"},{"name":"Enos","notes":[],"ref":"Luke 3:38","gen":"Entry 74 of 77 in Luke"},{"name":"Seth","notes":[],"ref":"Luke 3:38","gen":"Entry 75 of 77 in Luke"},{"name":"Adam","notes":[],"ref":"Luke 3:38","gen":"Entry 76 of 77 in Luke"},{"name":"God","notes":[],"ref":"Luke 3:38","gen":"Entry 77 of 77 in Luke"}],"traditional":["Matthew 1 traces the LEGAL / ROYAL line of Joseph (through David’s son Solomon).","Luke 3 is commonly understood as the BIOLOGICAL line of Mary (through David’s son Nathan), with Joseph listed as the “son” of Heli (Mary’s father) by marriage."],"matthewNotes":["Structured in three groups of 14 generations (Matthew 1:17).","Passes through the royal line of the kings of Judah (Solomon to Jeconiah).","Joseph is the legal father of Jesus (virgin birth)."],"lukeNotes":["Ascends from Jesus all the way to Adam and God.","Branches from David through his son Nathan (not Solomon).","Heli is understood by many as Mary’s father; Joseph is listed as his “son” by marriage.","Shared names with Matthew after the exile: Shealtiel and Zerubbabel."],"differences":["Matthew: Abraham → David → Solomon → Joseph (legal/royal line)","Luke: Jesus → Joseph → Heli → Nathan → David → Adam (biological line, commonly Mary’s)","Both affirm Jesus as the Son of David and fulfill the promises to Abraham and David.","The virgin birth means Jesus has no biological father; Joseph is His legal father."],"source":"Source: Matthew 1:1–17 and Luke 3:23–38 (KJV / standard English translations)"};
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const M=DATA.matthew,L=DATA.luke;
const clone=n=>Object.assign({},n,{notes:(n.notes||[]).slice()});
const keyNames=new Set(["God","Adam","Noah","Abraham","Judah","David","David the king","Solomon","Nathan","Joseph","Mary","Jesus Christ"]);
let uid=0;

function parse(arr,line){
 return arr.map((n,i)=>{
   const name=n.name;
   const base=name.replace(/\s*\(.*$/,"");
   return {id:line+i,name,base,notes:(n.notes||[]).slice(),refs:n.ref?[n.ref]:[],line,
     key:false,gen:n.gen||"",order:i};
 });
}
const MM=parse(M,"m"),LL=parse(L,"l"); // LL is ascending: Jesus to God
const find=(arr,name)=>arr.findIndex(n=>n.base===name);
const mDavid=find(MM,"David the king"),lDavid=find(LL,"David"),lAbraham=find(LL,"Abraham");

function sharedNode(mi){
 const a=clone(MM[mi]);
 // Abraham is the same starting point in both lists.
 const b=LL[lAbraham-mi];
 a.id="s"+mi;a.line="shared";
 if(b){
   a.refs=a.refs.concat(b.refs);
   if(b.name!==a.name && b.name.indexOf("(")>=0 && b.base===a.base)a.notes.push("Luke: "+b.name);
 }
 return a;
}
function maryNode(){
 return {id:"mary",name:"Mary",base:"Mary",line:"mary",key:true,inferred:true,refs:["Matthew 1:16","Luke 1:26–38"],
 notes:["Mother of Jesus","Commonly understood as Heli’s daughter"],gen:"Traditional understanding"};
}
function jesusNode(refs){
 return {id:"jesus",name:"Jesus Christ",base:"Jesus Christ",line:"jesus",key:true,refs:refs,order:40,
 notes:["Born of Mary"],gen:"Crown"};
}


function personIdFor(n){
 const G=root.GsGenealogyPeople;
 if(!G||!G.ready()||!n)return null;
 if(n.id==="mary")return G.mary();
 if(n.id==="jesus")return G.slot("matthew",40);
 if(n.line==="matthew"||n.id.charAt(0)==="m"||n.id.charAt(0)==="s")return G.slot("matthew",n.order);
 if(n.id.charAt(0)==="l")return G.slot("luke",n.order);
 return null;
}
function lineOf(n){
 if(n.id==="mary")return "mary";
 if(n.id==="jesus"||n.id.charAt(0)==="s")return "matthew";
 return n.id.charAt(0)==="l"?"luke":"matthew";
}
function linkNotes(html,links){
 const marks=[];
 links.slice().sort((a,b)=>b.label.length-a.label.length).forEach(l=>{
   if(!l.id)return;
   const lab=esc(l.label);
   let from=0,at;
   while((at=html.indexOf(lab,from))!==-1){
     const end=at+lab.length;
     if(!marks.some(m=>at<m.end&&end>m.at)){marks.push({at,end,id:l.id,label:l.label});break;}
     from=at+1;
   }
 });
 marks.sort((a,b)=>b.at-a.at).forEach(m=>{
   html=html.slice(0,m.at)+'<span class="gft-person" role="link" tabindex="0" data-gfp-open="'+esc(m.id)+'" aria-label="'+esc(m.label+': open person details')+'">'+html.slice(m.at,m.end)+'</span>'+html.slice(m.end);
 });
 return html;
}
function nameHtml(n){
 const html=esc(n.name);
 if(n.id!=="jesus")return html;
 const G=root.GsGenealogyPeople;
 return linkNotes(html,G&&G.ready()?G.noteLinks("matthew",40):[]);
}
function noteHtml(n){
 const G=root.GsGenealogyPeople;
 const links=G&&G.ready()?G.noteLinks(lineOf(n),n.order):[];
 return n.notes.map(t=>'<span class="gft-note">'+linkNotes(esc(t),links)+'</span>').join('');
}

function mount(host,options){
 options=options||{};
 const instance=++uid;
 let view="combined",query="",selected=null,maryOrder="tree",lastWidth=0;
 let nodes=[],edges=[],byId={};
 host.classList.add("gft");
 host.innerHTML=
 '<div class="gft-tabs" role="tablist" aria-label="Choose a family tree">'+
 '<button type="button" role="tab" data-gft-view="combined"><b>Combined Family Tree</b><span>Matthew 1 &amp; Luke 3</span></button>'+
 '<button type="button" role="tab" data-gft-view="joseph"><b>Joseph’s Family Tree</b><span>Matthew 1:1–16 · Legal / Royal Line</span></button>'+
 '<button type="button" role="tab" data-gft-view="mary"><b>Mary’s Family Tree</b><span>Luke 3:23–38 · Biological Line</span></button>'+
 '</div>'+
 '<div class="gft-toolbar"><label class="gft-search"><span class="gft-sr">Find a person in this family tree</span><input type="search" placeholder="Find a person (e.g. David, Ruth, Nathan)" aria-label="Find a person in this family tree"></label>'+
 '<button type="button" class="gft-control" data-gft-next hidden>Next match</button>'+
 '<div class="gft-jumps" aria-label="Jump to a key figure"></div></div>'+
 '<div class="gft-status" aria-live="polite"></div>'+
 '<div class="gft-detail" aria-live="polite"></div>'+
 '<div class="gft-legend"><span><i class="gft-dot shared"></i>Shared ancestry</span><span><i class="gft-dot joseph"></i>Joseph · Legal / Royal Line</span><span><i class="gft-dot mary"></i>Mary · Biological Line</span><span><i class="gft-dot post"></i>Shared post-exile names</span></div>'+
 '<div class="gft-canvas"></div>'+
 '<div class="gft-info">'+
 '<section><h3>Traditional Understanding</h3><ul>'+DATA.traditional.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></section>'+
 '<section><h3>Key Differences</h3><ul>'+DATA.differences.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></section>'+
 '</div>'+
 '<div class="gft-info">'+
 '<section><h3>Notes on Joseph’s Genealogy — Matthew 1:1–16</h3><ul>'+DATA.matthewNotes.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></section>'+
 '<section><h3>Notes on Mary’s Genealogy — Luke 3:23–38</h3><ul>'+DATA.lukeNotes.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></section>'+
 '</div>'+
 '<p class="gft-source">'+esc(DATA.source)+'</p>';

 const canvas=host.querySelector(".gft-canvas");
 const detail=host.querySelector(".gft-detail");
 const search=host.querySelector(".gft-search input");
 const next=host.querySelector("[data-gft-next]");
 const status=host.querySelector(".gft-status");
 const jumps=host.querySelector(".gft-jumps");
 let labels=[],backgrounds=[],height=0,W=0;

 function add(n,x,y,w,h){
   n=clone(n);n.x=x;n.y=y;n.w=w;n.h=h;
   if((n.base==="Shealtiel"||n.base==="Zerubbabel")&&(n.line==="joseph"||n.line==="mary")){
     n.post=true;
     n.notes.push(n.line==="joseph"?"Also named in Luke 3":"Also named in Matthew 1");
   }
   nodes.push(n);byId[n.id]=n;return n;
 }
 function edge(a,b,kind,dashed){
   if(a&&b)edges.push({a:a.id,b:b.id,kind:kind||b.line,dashed:!!dashed});
 }
 function nodeHeight(n,w){
   const narrow=w<170;
   const fs=narrow?13:15;
   const chars=Math.max(7,Math.floor((w-16)/(fs*.57)));
   const wrap=s=>{
     let lines=1,len=0;
     String(s).split(/\s+/).forEach(word=>{
       if(len&&len+1+word.length>chars){lines++;len=word.length;}
       else len+=(len?1:0)+word.length;
       while(len>chars){lines++;len-=chars;}
     });
     return lines;
   };
   let h=0;
   h=32+wrap(n.name)*(narrow?17:19);
   const notes=n.notes.slice();
   if((n.base==="Shealtiel"||n.base==="Zerubbabel")&&(n.line==="joseph"||n.line==="mary"))notes.push("Also named in Matthew 1");
   notes.forEach(t=>h+=wrap(t)*15+2);
   return Math.max(narrow?64:68,h);
 }
 function colsFor(width,max){
   if(width<300)return 2;
   return Math.max(1,Math.min(max,Math.floor((width+16)/(width<500?135:190))));
 }

 // Lay out a chronological sequence with the oldest generation at the bottom.
 // Returns nodes in chronological order.
 function upward(seq,x,width,top,cols,kind,mirror){
   if(!seq.length)return {items:[],bottom:top};
   cols=Math.max(1,Math.min(cols,seq.length));
   // Prefer a column count that avoids leaving a single person alone on the top row.
   if(cols>2&&seq.length%cols===1){
     const baseRows=Math.ceil(seq.length/cols);
     for(let c=cols-1;c>=Math.max(2,cols-2);c--){
       if(seq.length%c!==1&&Math.ceil(seq.length/c)<=baseRows+1){cols=c;break;}
     }
   }
   const rows=Math.ceil(seq.length/cols);
   const gapX=width<400?18:26,gapY=width<400?22:30;
   const nw=Math.min(230,(width-gapX*(cols-1))/cols);
   const used=nw*cols+gapX*(cols-1);
   const left=x+(width-used)/2;
   const chunks=[];
   // Fill each row on a fixed grid; only the uppermost row may be partial.
   for(let r=0;r<rows;r++)chunks.push(seq.slice(r*cols,(r+1)*cols));
   const placed=new Array(rows);
   let y=top;
   for(let r=rows-1;r>=0;r--){
     const ch=chunks[r];
     const rh=Math.max(...ch.map(n=>nodeHeight(n,nw)));
     let ltr=(r%2===0);
     if(mirror)ltr=!ltr;
     placed[r]=ch.map((n,j)=>{
       const col=ltr?j:cols-1-j;
       return add(n,left+col*(nw+gapX),y,nw,rh);
     });
     y+=rh+(r?gapY:0);
   }
   const items=[].concat(...placed);
   for(let i=1;i<items.length;i++)edge(items[i-1],items[i],kind);
   return {items,bottom:y};
 }

 function label(text,x,y,w,kind){
   labels.push({text,x,y,w,kind:kind||"shared"});
 }
 function single(n,cx,y,w){
   w=Math.min(w,W-24);
   const h=n.line==="jesus"?92:nodeHeight(n,w);
   return add(n,cx-w/2,y,w,h);
 }

 function crown(top){
   const cx=W/2;
   const jesus=single(jesusNode(view==="joseph"?["Matthew 1:16"]:view==="mary"?["Luke 3:23"]:["Matthew 1:16","Luke 3:23"]),cx,top,Math.min(300,W-30));
   let y=top+jesus.h+48;
   const pw=Math.min(260,(W-48)/2);
   const lx=W*.25,rx=W*.75;
   let left,right;
   if(view==="mary"){
     left=clone(LL[1]);left.line="joseph";left.notes=["Listed as Heli’s son by marriage"];
     right=maryNode();
   }else{
     left=clone(MM[MM.length-2]);if(view==="combined"){left.refs.push("Luke 3:23");left.notes.push("Luke: Joseph (as was supposed)");}
     right=maryNode();
   }
   const h=Math.max(nodeHeight(left,pw),nodeHeight(right,pw));
   left=add(left,lx-pw/2,y,pw,h);
   right=add(right,rx-pw/2,y,pw,h);
   edge(left,jesus,"joseph",true);
   edge(right,jesus,"mary",false);
   return {jesus,left,right,bottom:y+h};
 }

 function render(){
   W=Math.max(260,Math.floor(canvas.clientWidth||host.clientWidth||320));
   lastWidth=W;
   nodes=[];edges=[];byId={};labels=[];backgrounds=[];
   const pad=W<500?10:24;
   const inner=W-pad*2;
   let y=22;

   if(view==="mary"&&maryOrder==="luke"){
     // Luke's own reading order, from Jesus back to God, read from top to bottom.
     label("Luke 3:23–38 · Reading from Jesus back to God",pad,y,inner,"mary");y+=42;
     const seq=LL.map(clone);
     seq[0]=jesusNode(["Luke 3:23"]);
     seq.splice(1,0,maryNode());
     const cols=colsFor(inner,6);
     const gapX=inner<400?18:26,gapY=30;
     const nw=Math.min(230,(inner-gapX*(cols-1))/cols);
     const rows=Math.ceil(seq.length/cols);
     let at=0,prev=null;
     for(let r=0;r<rows;r++){
       const size=Math.floor(seq.length/rows)+(r<seq.length%rows?1:0);
       const ch=seq.slice(at,at+size);at+=size;
       const rh=Math.max(...ch.map(n=>nodeHeight(n,nw)));
       const used=nw*cols+gapX*(cols-1),left=(W-used)/2;
       ch.forEach((n,j)=>{
         const col=r%2===0?j:cols-1-j;
         const p=add(n,left+col*(nw+gapX),y,nw,rh);
         if(prev)edge(p,prev,n.line==="shared"?"shared":"mary",n.id==="mary"||prev.id==="mary");
         prev=p;
       });
       y+=rh+gapY;
     }
     height=y;
   }else{
     const c=crown(y);
     y=c.bottom+48;

     if(view==="combined"){
       const gap=W<600?12:40;
       const bw=(inner-gap)/2;
       const xs=[pad,pad+bw+gap];
       const branchTop=y-12;
       label("Joseph’s Legal / Royal Line · Matthew 1",xs[0],y,bw,"joseph");
       label("Mary’s Biological Line · Luke 3",xs[1],y,bw,"mary");
       y+=W<600?58:44;

       const js=MM.slice(mDavid+1,MM.length-2).map(clone);
       const ms=LL.slice(2,lDavid).reverse().map(clone);
       let jc,mc;
       if(bw>=650){jc=3;mc=4;}
       else if(bw>=430){jc=2;mc=3;}
       else if(bw>=300){jc=2;mc=2;}
       else if(bw>=230){jc=1;mc=2;}
       else {jc=1;mc=1;}
       const a=upward(js,xs[0]+6,bw-12,y,jc,"joseph",false);
       const b=upward(ms,xs[1]+6,bw-12,y,mc,"mary",true);

       // Stretch the shorter branch vertically so both branches meet David together.
       const ah=a.bottom-y,bh=b.bottom-y,target=Math.max(ah,bh);
       [a,b].forEach(br=>{
         const bh2=br.bottom-y;
         if(bh2<target&&bh2>0){
           const rows=[...new Set(br.items.map(n=>n.y))].sort((p,q)=>p-q);
           if(rows.length>1){
             const extra=(target-bh2)/(rows.length-1);
             br.items.forEach(n=>{n.y+=rows.indexOf(n.y)*extra;});
           }
         }
       });
       edge(a.items[a.items.length-1],c.left,"joseph");
       edge(b.items[b.items.length-1],c.right,"mary",true);
       [[a,0],[b,1]].forEach(([br,i])=>{
         const lab=labels.find(l=>l.y===branchTop+12&&l.x===xs[i]);
         const end=br.items[br.items.length-1];
         if(lab){
           const center=end.x+end.w/2;
           lab.align=center<xs[i]+bw/2?"right":"left";
           if(bw<300)lab.align="center";
         }
       });
       y=y+target+18;
       backgrounds.push({x:xs[0],y:branchTop,w:bw,h:y-branchTop,kind:"joseph"});
       backgrounds.push({x:xs[1],y:branchTop,w:bw,h:y-branchTop,kind:"mary"});
       y+=48;

       const david=single(sharedNode(mDavid),W/2,y,Math.min(280,inner));
       edge(david,a.items[0],"joseph");
       edge(david,b.items[0],"mary");
       y+=david.h+48;

       label("Shared ancestry · Abraham to David",pad,y,inner,"shared");y+=42;
       const common=[];
       for(let i=0;i<mDavid;i++)common.push(sharedNode(i));
       const cs=upward(common,pad,inner,y,colsFor(inner,6),"shared",false);
       edge(cs.items[cs.items.length-1],david,"shared");
       y=cs.bottom+48;

       label("Earlier ancestry recorded by Luke · God to Terah",pad,y,inner,"shared");y+=42;
       const early=LL.slice(lAbraham+1).reverse().map(clone);
       early.forEach(n=>n.line="shared");
       const es=upward(early,pad,inner,y,colsFor(inner,6),"shared",false);
       edge(es.items[es.items.length-1],cs.items[0],"shared");
       y=es.bottom+24;
     }else if(view==="joseph"){
       label("Royal line · Solomon to Jacob",pad,y,inner,"joseph");y+=42;
       const js=MM.slice(mDavid+1,MM.length-2).map(clone);
       const a=upward(js,pad,inner,y,colsFor(inner,6),"joseph",false);
       edge(a.items[a.items.length-1],c.left,"joseph");
       y=a.bottom+48;
       label("From Abraham to David",pad,y,inner,"joseph");y+=42;
       const b=upward(MM.slice(0,mDavid+1).map(clone),pad,inner,y,colsFor(inner,6),"joseph",false);
       edge(b.items[b.items.length-1],a.items[0],"joseph");
       y=b.bottom+24;
     }else{
       label("Through Nathan · Nathan to Heli",pad,y,inner,"mary");y+=42;
       const ms=LL.slice(2,lDavid).reverse().map(clone);
       const a=upward(ms,pad,inner,y,colsFor(inner,6),"mary",false);
       const heli=a.items[a.items.length-1];
       edge(heli,c.right,"mary",true);
       edge(heli,c.left,"joseph",true);
       y=a.bottom+48;
       label("From Abraham to David",pad,y,inner,"mary");y+=42;
       const b=upward(LL.slice(lDavid,lAbraham+1).reverse().map(clone),pad,inner,y,colsFor(inner,6),"mary",false);
       edge(b.items[b.items.length-1],a.items[0],"mary");
       y=b.bottom+48;
       label("From God to Terah",pad,y,inner,"mary");y+=42;
       const d=upward(LL.slice(lAbraham+1).reverse().map(clone),pad,inner,y,colsFor(inner,6),"mary",false);
       edge(d.items[d.items.length-1],b.items[0],"mary");
       y=d.bottom+24;
     }
     height=y;
   }

   const colors={shared:"#d6b365",joseph:"#63b8f0",mary:"#d5a0f2",jesus:"#ffe08a"};
   let paths="";
   edges.forEach((e,i)=>{
     const a=byId[e.a],b=byId[e.b];
     let d;
     const acx=a.x+a.w/2,bcx=b.x+b.w/2;
     if(Math.abs(a.y-b.y)<2){
       const sy=a.y+a.h/2,ey=b.y+b.h/2;
       const dir=bcx>acx?1:-1;
       d='M'+(acx+dir*a.w/2)+' '+sy+' L'+(bcx-dir*b.w/2)+' '+ey;
     }else{
       const up=b.y<a.y;
       const sy=up?a.y:a.y+a.h;
       const ey=up?b.y+b.h:b.y;
       const mid=(sy+ey)/2;
       d='M'+acx+' '+sy+' C'+acx+' '+mid+' '+bcx+' '+mid+' '+bcx+' '+ey;
     }
     paths+='<path class="gft-edge" data-a="'+e.a+'" data-b="'+e.b+'" d="'+d+'" stroke="'+(colors[e.kind]||colors.shared)+'"'+(e.dashed?' stroke-dasharray="6 5"':'')+' marker-end="url(#gft-arrow-'+instance+'-'+(colors[e.kind]?e.kind:"shared")+')"/>';
   });

   const defs='<defs>'+Object.keys(colors).map(k=>'<marker id="gft-arrow-'+instance+'-'+k+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="'+colors[k]+'"/></marker>').join('')+'</defs>';
   canvas.style.height=height+"px";
   canvas.innerHTML=backgrounds.map(b=>'<div class="gft-branch '+b.kind+'" style="left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px"></div>').join('')+
    '<svg class="gft-svg" width="'+W+'" height="'+height+'" viewBox="0 0 '+W+' '+height+'" aria-hidden="true">'+defs+paths+'</svg>'+
    labels.map(l=>{
      let align="center";
      if(l.w>W*.8){
        const crossing=edges.filter(e=>{
          const a=byId[e.a],b=byId[e.b];
          const lo=Math.min(a.y+a.h/2,b.y+b.h/2),hi=Math.max(a.y+a.h/2,b.y+b.h/2);
          return lo<l.y+12&&hi>l.y+12;
        });
        if(crossing.length){
          const e=crossing[0],a=byId[e.a],b=byId[e.b];
          const mid=(a.x+a.w/2+b.x+b.w/2)/2;
          align=mid<W/2?"right":"left";
        }
      }
      if(l.align)align=l.align;
      return '<div class="gft-label '+l.kind+'" style="left:'+l.x+'px;top:'+l.y+'px;width:'+l.w+'px;text-align:'+align+'"><span>'+esc(l.text)+'</span></div>';
    }).join('')+
    nodes.map(n=>'<button type="button" class="gft-node '+n.line+(n.key?' key':'')+(n.post?' post':'')+(n.inferred?' inferred':'')+'" data-gft-node="'+n.id+'" style="left:'+n.x+'px;top:'+n.y+'px;width:'+n.w+'px;height:'+n.h+'px" aria-label="'+esc(n.name+(n.notes.length?', '+n.notes.join(', '):'')+', '+n.refs.join('; '))+'">'+
      (n.line==="jesus"?'<span class="gft-crown" aria-hidden="true">✦</span>':'')+
      '<b>'+nameHtml(n)+'</b>'+noteHtml(n)+
      '<small>'+esc(n.refs[0]||"")+'</small></button>').join('');

   host.querySelectorAll("[data-gft-view]").forEach(b=>{
     const on=b.dataset.gftView===view;
     b.setAttribute("aria-selected",String(on));b.classList.toggle("active",on);b.tabIndex=on?0:-1;
   });
   renderJumps();
   applySearch();
   markSelected();
 }

 function findNode(name){
   return nodes.find(n=>n.base===name||n.name===name);
 }
 function renderJumps(){
   const names=view==="joseph"?["David the king","Solomon","Abraham"]:["God","Adam","Noah","Abraham","David","Nathan"];
   let html='<button type="button" class="gft-control" data-gft-jump="Jesus Christ">Jesus Christ</button>';
   names.forEach(n=>{if(findNode(n))html+='<button type="button" class="gft-control" data-gft-jump="'+esc(n)+'">'+esc(n==="David the king"?"David":n)+'</button>';});
   if(view==="mary")html+='<button type="button" class="gft-control gft-order" data-gft-order>'+(maryOrder==="tree"?"Read in Luke’s order: Jesus to God":"Show as a tree: God to Jesus")+'</button>';
   jumps.innerHTML=html;
 }
 function scrollNode(n){
   if(!n)return;
   const el=canvas.querySelector('[data-gft-node="'+n.id+'"]');
   if(el)el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center",inline:"nearest"});
 }
 function parents(n){return edges.filter(e=>e.b===n.id).map(e=>byId[e.a]);}
 function children(n){return edges.filter(e=>e.a===n.id).map(e=>byId[e.b]);}
 function relation(list,title){
   if(!list.length)return "";
   return '<div class="gft-relations"><span>'+title+'</span>'+list.map(n=>'<button type="button" class="gft-control" data-gft-select="'+n.id+'">'+esc(n.name)+'</button>').join('')+'</div>';
 }
 function markSelected(){
   canvas.querySelectorAll(".gft-node").forEach(el=>el.classList.toggle("selected",el.dataset.gftNode===selected));
   canvas.querySelectorAll(".gft-edge").forEach(el=>el.classList.toggle("selected",el.dataset.a===selected||el.dataset.b===selected));
 }
 function showDetail(){
   const n=byId[selected];
   if(!n){
     detail.innerHTML='<span>Select any person to see family connections and Scripture. Arrows point from parent to child.</span>';
     detail.classList.remove("has-selection");return;
   }
   const lineage=n.line==="joseph"?"Joseph’s Legal / Royal Line":n.line==="mary"?"Mary’s Biological Line":n.line==="jesus"?"Son of David · Son of Abraham":"Shared ancestry";
   let picture="";
   try{picture=options.picture?options.picture(n)||"":"";}catch(e){picture="";}
   detail.classList.add("has-selection");
   detail.innerHTML=picture+'<div class="gft-detail-body"><div class="gft-detail-head"><b>'+esc(n.name)+'</b><button type="button" class="gft-control" data-gft-clear aria-label="Clear selected person">Clear</button></div>'+
    '<div class="gft-detail-meta">'+esc(lineage)+' · '+esc(n.refs.join("; "))+(n.gen?' · '+esc(n.gen):'')+'</div>'+
    (n.notes.length?'<p>'+esc(n.notes.join(" · "))+'</p>':'')+
    relation(parents(n),"Parent / preceding generation:")+relation(children(n),"Child / following generation:")+
    (personIdFor(n)?'<p class="gft-open-person"><button type="button" class="gft-control" data-gfp-open="'+esc(personIdFor(n))+'">Open full details for '+esc(n.name)+'</button></p>':'')+'</div>';
 }
 let matchIndex=-1;
 function matches(){
   const q=query.trim().toLowerCase();
   if(!q)return [];
   return nodes.filter(n=>[n.name,n.notes.join(" "),n.refs.join(" ")].join(" ").toLowerCase().includes(q));
 }
 function applySearch(){
   const q=query.trim(),ms=matches(),ids=new Set(ms.map(n=>n.id));
   canvas.querySelectorAll(".gft-node").forEach(el=>{
     el.classList.toggle("match",!!q&&ids.has(el.dataset.gftNode));
     el.classList.toggle("dim",!!q&&!ids.has(el.dataset.gftNode));
   });
   next.hidden=!q||!ms.length;
   const desc=view==="combined"?"Combined tree: the line divides at David into Solomon and Nathan and comes together at Jesus Christ.":
     view==="joseph"?"Matthew 1:1–16 · Legal / Royal Line — Abraham to Jesus.":
     maryOrder==="luke"?"Luke 3:23–38 · Biological Line — Jesus to Adam and God. Mary is added according to the traditional understanding.":
     "Luke 3:23–38 · Biological Line — from God and Adam through David and Nathan to Mary and Jesus.";
   status.textContent=q?ms.length+(ms.length===1?" matching person":" matching people"):desc;
 }
 function setView(v,focus){
   view=v;selected=null;matchIndex=-1;
   render();showDetail();
   canvas.classList.remove("gft-enter");void canvas.offsetWidth;canvas.classList.add("gft-enter");
   if(focus)host.querySelector('[data-gft-view="'+v+'"]').focus();
 }
 host.addEventListener("click",ev=>{
   const pl=ev.target.closest("[data-gfp-open]");
   if(pl&&host.contains(pl)){ev.preventDefault();ev.stopPropagation();if(root.GsGenealogyPeople)root.GsGenealogyPeople.open(pl.dataset.gfpOpen,pl);return;}
   const t=ev.target.closest("button");if(!t||!host.contains(t))return;
   if(t.dataset.gftView){setView(t.dataset.gftView);return;}
   if(t.dataset.gftNode||t.dataset.gftSelect){
     selected=t.dataset.gftNode||t.dataset.gftSelect;
     markSelected();showDetail();
     const pid=personIdFor(byId[selected]);
     if(pid&&root.GsGenealogyPeople)root.GsGenealogyPeople.open(pid,t);
     if(t.dataset.gftSelect)scrollNode(byId[selected]);
     return;
   }
   if(t.dataset.gftJump){
     const n=findNode(t.dataset.gftJump);
     if(n){selected=n.id;markSelected();showDetail();scrollNode(n);}
     return;
   }
   if(t.hasAttribute("data-gft-order")){maryOrder=maryOrder==="tree"?"luke":"tree";selected=null;render();showDetail();return;}
   if(t.hasAttribute("data-gft-clear")){selected=null;markSelected();showDetail();return;}
   if(t===next){
     const ms=matches();if(ms.length){matchIndex=(matchIndex+1)%ms.length;selected=ms[matchIndex].id;markSelected();showDetail();scrollNode(ms[matchIndex]);}
   }
 });
 host.addEventListener("keydown",ev=>{
   if(ev.key!=="Enter"&&ev.key!==" ")return;
   const pl=ev.target.closest&&ev.target.closest("[data-gfp-open]");
   if(pl&&host.contains(pl)){ev.preventDefault();ev.stopPropagation();if(root.GsGenealogyPeople)root.GsGenealogyPeople.open(pl.dataset.gfpOpen,pl);}
 });
 host.querySelector(".gft-tabs").addEventListener("keydown",ev=>{
   if(!["ArrowLeft","ArrowRight","Home","End"].includes(ev.key))return;
   ev.preventDefault();
   const vs=["combined","joseph","mary"];let i=vs.indexOf(view);
   if(ev.key==="Home")i=0;else if(ev.key==="End")i=2;else i=(i+(ev.key==="ArrowRight"?1:2))%3;
   setView(vs[i],true);
 });
 search.addEventListener("input",()=>{query=search.value;matchIndex=-1;applySearch();});
 search.addEventListener("keydown",ev=>{if(ev.key==="Enter"){ev.preventDefault();next.click();}});
 render();showDetail();
 if(root.GsGenealogyPeople&&!root.GsGenealogyPeople.ready()){
   root.addEventListener("gs-genealogy-people",()=>{if(host.isConnected){render();showDetail();}},{once:true});
 }
 if(root.ResizeObserver){
   let pending=0;
   const ro=new ResizeObserver(()=>{
     if(!host.isConnected){ro.disconnect();return;}
     const w=Math.floor(canvas.clientWidth);
     if(w&&Math.abs(w-lastWidth)>1){
       cancelAnimationFrame(pending);
       pending=requestAnimationFrame(()=>{render();showDetail();});
     }
   });
   ro.observe(canvas);
 }
 return {setView};
}
root.BibleFamilyTrees={mount,data:DATA};
})(window);
