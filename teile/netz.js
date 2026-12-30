/* ===== Zoomen und Schieben im Netz =====
   vz = Ausschnitt in Anteilen der Fläche. Zwei Finger, Mausrad oder die Knöpfe zoomen, ein Finger schiebt auf freier Fläche. */
function netzZoom(r,bild,vz,stopp,{max=4,ziehen=false,alles=null}={}){
  const T=new Map();let z=null,weg=false;const heil=()=>{const f=(a)=>vz.k>=1?clamp(a,1-vz.k,0):(1-vz.k)/2;vz.x=f(vz.x);vz.y=f(vz.y);};
  const setz=sanft=>{heil();bild.style.transition=sanft&&!ruhig.matches?'transform .45s cubic-bezier(.4,.1,.2,1)':'none';bild.style.transform=`translate(${(vz.x*100).toFixed(2)}%,${(vz.y*100).toFixed(2)}%) scale(${vz.k.toFixed(3)})`;bild.style.setProperty('--zk',Math.pow(vz.k,-.25).toFixed(3));bild.style.setProperty('--z1',(1/vz.k).toFixed(4));r.toggleAttribute('data-nah',Math.abs(vz.k-1)>.02);};
  const um=(k,cx,cy,sanft)=>{k=clamp(k,ziehen?1:.6,max);vz.x=cx-(cx-vz.x)/vz.k*k;vz.y=cy-(cy-vz.y)/vz.k*k;vz.k=k;setz(sanft);},ort=(x,y)=>{const b=r.getBoundingClientRect();return[(x-b.left)/b.width,(y-b.top)/b.height];};
  const lage=()=>{const[a,b]=[...T.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,m:ort((a.x+b.x)/2,(a.y+b.y)/2)};};
  let zug=null;r.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!T.size){T.clear();weg=false;}T.set(e.pointerId,{x:e.clientX,y:e.clientY});if(ziehen)zug=T.size<2&&vz.k>1.02&&!e.target.closest('.nzoom')?{x:e.clientX,y:e.clientY,x0:vz.x,y0:vz.y}:null;if(T.size<2)return;stopp();weg=true;e.stopPropagation();if(T.size===2){z=lage();z.k=vz.k;for(const id of T.keys())try{r.setPointerCapture(id);}catch(_){}}},true);
  r.addEventListener('pointermove',e=>{const t=T.get(e.pointerId);if(!t)return;t.x=e.clientX;t.y=e.clientY;if(zug&&T.size<2){const dx=e.clientX-zug.x,dy=e.clientY-zug.y;if(!weg&&Math.hypot(dx,dy)<8)return;if(!weg){weg=true;try{r.setPointerCapture(e.pointerId);}catch(_){}}const b=r.getBoundingClientRect();vz.x=zug.x0+dx/b.width;vz.y=zug.y0+dy/b.height;return setz();}if(weg)e.stopPropagation();if(!z||T.size<2)return;const n=lage(),k=clamp(z.k*n.d/z.d,ziehen?1:.6,max);vz.x=n.m[0]-(z.m[0]-vz.x)/vz.k*k;vz.y=n.m[1]-(z.m[1]-vz.y)/vz.k*k;vz.k=k;z.m=n.m;setz();},true);
  for(const a of['pointerup','pointercancel'])r.addEventListener(a,e=>{T.delete(e.pointerId);if(weg)e.stopPropagation();if(T.size<2)z=null;},true);
  r.addEventListener('click',e=>{if(weg&&!e.target.closest('.nzoom')){e.stopPropagation();e.preventDefault();}},true);
  r.addEventListener('wheel',e=>{e.preventDefault();um(vz.k*Math.exp(-clamp(e.deltaY,-60,60)*(e.ctrlKey?.012:.004)),...ort(e.clientX,e.clientY));},{passive:false});
  const kn=(t,l,fn,k='')=>h('button',{class:'btn small '+k,'aria-label':l,on:{pointerdown:e=>e.stopPropagation(),click:fn}},t);
  r.append(h('div',{class:'nzoom'},kn('Alles zeigen','Das ganze Netz zeigen',()=>{if(alles&&alles())return;Object.assign(vz,{k:1,x:0,y:0});setz(true);},'nalles'),kn('−','Verkleinern',()=>um(vz.k/1.4,.5,.5,true)),kn('+','Vergrößern',()=>um(vz.k*1.4,.5,.5,true))));
  return{setz,nach:v=>{Object.assign(vz,v);vz.k=clamp(vz.k,ziehen?1:.6,max);setz(true);},schieb:(x,y)=>{vz.x=x;vz.y=y;setz();}};
}
/* Wer noch keine Verbindung hat, steht geordnet unten in Reihen. Darüber liegt das eigentliche Netz. */
function netzLage(c,B,H,von,sanft){
  const n=c.students.length,{E,nah,g}=netzKanten(c),ix=Object.fromEntries(c.students.map((s,i)=>[s.id,i])),G=(c.gruppen||[]).filter(x=>x.m.length>1).map(x=>x.m.map(s=>ix[s]).filter(i=>i!==undefined)),verb=new Set([...E.flatMap(e=>[e[0],e[1]]),...G.flat()]);
  const frei=idSort(c.students.filter((s,i)=>!verb.has(i)).map(s=>s.id),c).map(s=>ix[s]),je=Math.max(1,Math.floor((B-16)/86)),reihen=Math.ceil(frei.length/je),alle=frei.length===n,hoch=alle?Math.min(92,H/reihen):74,streif=!frei.length?0:reihen*hoch+(alle?0:12),geht=alle||streif<=H*.42;
  /* Neu angeordnet nutzt das Netz die ganze Fläche */
  const weit=(L,h_)=>{if(von||L.length<3)return L;const X=L.map(p=>p.x),Y=L.map(p=>p.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),fx=clamp((B-150)/(x1-x0||1),1,1.4),fy=clamp((h_-140)/(y1-y0||1),1,1.4);return L.map(p=>({x:B/2+(p.x-(x0+x1)/2)*fx,y:(h_-14)/2+(p.y-(y0+y1)/2)*fy}));};
  if(!frei.length||!geht){const K=netzKern(n,E,nah,g,G,B,H,von,sanft);return{...K,P:weit(K.P,H),frei:0};}
  const P=Array(n),y0=alle?(H-reihen*hoch)/2:H-streif+10,M=[...verb].sort((a,b)=>a-b),neu=Object.fromEntries(M.map((i,k)=>[i,k])),ab=i=>neu[i];
  frei.forEach((i,k)=>{const z=Math.floor(k/je),l=Math.min(je,frei.length-z*je),w=Math.min(alle?130:104,(B-16)/l);P[i]={x:B/2+(k%je-(l-1)/2)*w,y:y0+z*hoch+26};});
  if(alle)return{P,E,g,ax:B/2-54,ay:H/2-56,w:0,frei:0};
  const K=netzKern(M.length,E.map(([a,b,...r])=>[ab(a),ab(b),...r]),M.map(i=>[...nah[i]].map(ab)),M.map(i=>g[i]),G.map(x=>x.map(ab)),B,H-streif,von&&M.map(i=>von[i]),sanft);
  const Q=weit(K.P,H-streif);M.forEach((i,k)=>{P[i]=Q[k];});return{P,E,g,ax:K.ax,ay:K.ay,w:K.w,frei:H-streif};
}
