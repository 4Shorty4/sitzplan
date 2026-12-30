'use strict';
/* Der Raum lebt: Ein Tipp auf Karte, Globus, Tafel, Uhr, Fenster, Bücher, Pflanze oder Tür öffnet etwas dazu.
   Welcher Gegenstand gemeint ist, rechnet wandTipp aus der Lage im Raum. Nur in der normalen Ansicht, nie beim Umsetzen. */
const WAUF={karte:()=>gKarte(),globus:()=>gGlobus(),pse:()=>gPse(),buecher:()=>gBuecher(),regalw:()=>gBuecher(),pflanze:()=>gPflanze(),uhr:()=>gUhr(),fenster:()=>gFenster(),tafel:()=>gTafel(),digi:()=>gTafel(),glas:()=>gLabor(),bank:()=>gLabor(),wasch:()=>gLabor(),pinn:()=>gPinnwand(),poster:d=>gBild('poster',d),bilder:d=>gBild('bilder',d)};
function wandDing(x,y){
  const r=room(),L=S.rl;if(!r||!L||!S.auge)return null;const ganz=S.dinge||[],w=Object.fromEntries((L.wd||[]).map(q=>[q.k,q]));
  /* Wände, die man von außen sieht, sind nur als niedriger Streifen da: Dort zählt auch nur der Streifen */
  const sicht=ganz.map(o=>{const q=w[o.k];if(!q)return o;const[wx,wy,g]=S.ecke3[q.s],[nx,ny]=rotp(0,1,g);if((S.auge.x-wx)*nx+(S.auge.y-wy)*ny>0)return o;return{k:o.k,P:o.P.map((p,i)=>[p[0],p[1],i%2?34:-4])};});
  S.dinge=sicht;const vor=S.sel;S.sel=null;let k=null;try{const b=$('#stage').getBoundingClientRect();k=dingAn(x-b.left,y-b.top);}finally{S.dinge=ganz;S.sel=vor;}
  if(!k||k==='pult')return null;const q=w[k],d=q?q.d:dingObj(k),t=k==='digi'?'digi':d&&d.t,o=sicht.find(z=>z.k===k);if(!t)return null;const H=dingHuelle(o),X=H.map(p=>p[0]),Y=H.map(p=>p[1]),b=$('#stage').getBoundingClientRect();
  return{t,d,r:{x:b.left+Math.min(...X),y:b.top+Math.min(...Y),b:Math.max(...X)-Math.min(...X),h:Math.max(...Y)-Math.min(...Y)}};
}
function wandTipp(x,y){
  if(S.mode||S.vers||S.lern||S.sug||S.fak||S.tafel||MODS.length||blick3()===null)return false;const z=wandDing(x,y);if(!z)return false;
  if(z.t==='tuer'){tuerAuf(z.r);return true;}const f=WAUF[z.t];if(!f)return false;zuPop();f(z.d);gHin(z.r);return true;
}
/* Morph: Der Blick fährt auf den Gegenstand zu, dabei wächst das Fenster aus ihm heraus. Beim Schließen geht es denselben Weg zurück. */
let GZOOM=null;
function gHin(a){
  const m=$('#mods .mod'),s=$('#sicht');if(!m||!a||ruhig.matches||document.hidden)return;for(const q of m.getAnimations())q.cancel();
  const b=s.getBoundingClientRect(),z=clamp(Math.min(b.width*.6/Math.max(20,a.b),b.height*.6/Math.max(20,a.h)),1.3,3.4),px=a.x+a.b/2-b.left,py=a.y+a.h/2-b.top,T=`translate(${(b.width/2-px*z).toFixed(1)}px,${(b.height/2-py*z).toFixed(1)}px) scale(${z.toFixed(3)})`,ziel={x:b.left+b.width/2-a.b*z/2,y:b.top+b.height/2-a.h*z/2,b:a.b*z,h:a.h*z};
  GZOOM={T,ziel,s:s.animate([{transform:'translate(0px,0px) scale(1)'},{transform:T}],{duration:640,easing:'cubic-bezier(.5,.05,.2,1)',fill:'forwards'})};
  const r=m.getBoundingClientRect(),k=(q)=>`translate(${q.x-r.left}px,${q.y-r.top}px) scale(${Math.max(.04,q.b/r.width)},${Math.max(.04,q.h/r.height)})`,mitte_={x:(a.x+ziel.x)/2,y:(a.y+ziel.y)/2,b:(a.b+ziel.b)/2,h:(a.h+ziel.h)/2};m.style.transformOrigin='0 0';
  m.animate([{transform:k(mitte_),opacity:0},{transform:k(ziel),opacity:.9,offset:.45},{transform:'none',opacity:1}],{duration:620,delay:220,fill:'backwards',easing:'cubic-bezier(.35,.1,.2,1)'});
  const v=$('#mods .veil');if(v){for(const q of v.getAnimations())q.cancel();v.animate([{backgroundColor:'transparent'},{}],{duration:560,delay:240,fill:'backwards'});}
}
/* Zurück: Eine Kopie des Fensters schrumpft in den Gegenstand, der Blick fährt wieder hinaus */
function gZurueck(ohne){
  const g=GZOOM;if(!g)return;GZOOM=null;g.s.cancel();if(ruhig.matches||document.hidden||S.start)return;const s=$('#sicht'),m=ohne?null:$('#mods .mod');
  if(m){const r=m.getBoundingClientRect(),k=m.cloneNode(true),A=m.querySelectorAll('canvas');k.querySelectorAll('canvas').forEach((c,i)=>{try{c.width=A[i].width;c.height=A[i].height;c.getContext('2d').drawImage(A[i],0,0);}catch(_){}});const o=h('div',{class:'gkopie','aria-hidden':'true',inert:true},k);o.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;k.style.cssText+=';width:100%;height:100%;max-width:none;max-height:none;margin:0;transform:none';document.body.append(o);
    const q=o.animate([{transform:'none',opacity:1},{opacity:.85,offset:.55},{transform:`translate(${g.ziel.x-r.left}px,${g.ziel.y-r.top}px) scale(${g.ziel.b/r.width},${g.ziel.h/r.height})`,opacity:0}],{duration:380,easing:'cubic-bezier(.45,0,.4,1)',fill:'forwards'});q.onfinish=q.oncancel=()=>o.remove();}
  s.animate([{transform:g.T},{transform:g.T,offset:m?.3:0},{transform:'translate(0px,0px) scale(1)'}],{duration:m?760:460,easing:'cubic-bezier(.45,.05,.2,1)'});
}
function tuerAuf(a){
  const s=$('#sicht'),b=s.getBoundingClientRect();if(ruhig.matches||document.hidden)return startAuf();s.style.transformOrigin=`${a.x+a.b/2-b.left}px ${a.y+a.h/2-b.top}px`;
  const q=s.animate([{transform:'none',opacity:1},{transform:'scale(3.4)',opacity:0}],{duration:460,easing:'cubic-bezier(.6,0,.9,.5)',fill:'forwards'});q.onfinish=()=>{startAuf();q.cancel();s.style.transformOrigin='';$('#start').animate([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});};
}
/* Zeichenschleife, die von selbst endet, sobald das Bild nicht mehr da ist */
function gLauf(c,fn){let t0=0,war=false;const l=t=>{if(c.isConnected)war=true;else if(war)return;if(!t0)t0=t;if(war&&!document.hidden)fn((t-t0)/1000);requestAnimationFrame(l);};requestAnimationFrame(l);return c;}
const gFenster_=(t,bau,o={})=>fenster(t,bau,{w:1100,...o,vor:()=>gZurueck()});

/* ===== Weltkarte ===== */
const EFARB=['#ffd58a','#a8e0b0','#a9c8ff','#ffc0a3','#d9c0f5','#ffb3d1'],EERD=['Nordamerika','Südamerika','Europa','Afrika','Asien','Australien und Ozeanien'];
const EBLICK={Welt:null,Europa:[817,58,1183,278],Afrika:[800,259,1250,736],Asien:[1070,55,1769,569],Nordamerika:[9,15,771,453],Südamerika:[400,421,830,862],Ozeanien:[1488,470,2000,820]};
const flagge=a=>a==='XK'?'🇽🇰':[...a].map(x=>String.fromCodePoint(0x1F1E6+x.charCodeAt(0)-65)).join('');
function gKarte(start){
  let wahl=start||null,such=null,stand=null,fertig=0,vz={k:1,x:0,y:0};const L=WELT.l,gross=L.filter(l=>l[6]>420&&l[0]!=='TF');
  gFenster_('Weltkarte',()=>{
    const info=h('div',{class:'winfo','aria-live':'polite'}),karte=svg(`<svg class="welt" viewBox="0 0 ${WELT.b} ${WELT.h}" aria-label="Weltkarte">${L.map((l,i)=>`<path data-i="${i}" d="${l[7]}" fill="${EFARB[l[3]]}"/>`).join('')}<text class="wname" text-anchor="middle"></text></svg>`),bild=h('div',{class:'netz'},karte),rahmen=h('div',{class:'netzr weltr',style:`aspect-ratio:${WELT.b}/${WELT.h};width:min(100%,calc((100dvh - 236px)*${(WELT.b/WELT.h).toFixed(3)}))`},bild),zo=netzZoom(rahmen,bild,vz,()=>{},{max:9,ziehen:true}),pf=i=>karte.querySelector(`[data-i="${i}"]`),name=karte.querySelector('.wname');
    const setzI=(...k)=>info.replaceChildren(...k.filter(Boolean)),zeig=()=>{
      for(const p of karte.querySelectorAll('.an,.ja,.nein'))p.classList.remove('an','ja','nein');name.textContent='';const l=wahl&&L.find(q=>q[0]===wahl);
      if(such){const z=L.find(q=>q[0]===such);setzI(h('span',{},'Wo liegt ',h('b',{},z[1]),'?'),stand?h('span',{class:stand.ok?'ja':'nein'},stand.t):h('span',{class:'leise'},'Tipp das Land auf der Karte an.'),h('i',{style:'flex:1'}),fertig?h('span',{class:'leise'},fertig+' gefunden'):null,h('button',{class:'btn small',on:{click:()=>{stand={ok:true,t:'Hier ist es.'};wahl=such;zeig();hin(z);}}},'Zeigen'),h('button',{class:'btn small strong',on:{click:neuLand}},'Nächstes'),h('button',{class:'btn small',on:{click:()=>{such=stand=wahl=null;zeig();}}},'Beenden'));if(stand&&stand.ok)mal(z,'ja');else if(l)mal(l,'nein');return;}
      if(l){mal(l,'an');setzI(h('span',{class:'wflag','aria-hidden':'true'},flagge(l[0])),h('span',{},h('b',{},l[1]),h('small',{},EERD[l[3]])),l[2]?h('span',{},h('small',{},'Hauptstadt'),h('b',{},l[2])):null);}
      else info.replaceChildren(h('span',{class:'leise'},'Tipp ein Land an. Mit zwei Fingern holst du die Karte heran.'));
    },mal=(l,k)=>{const p=pf(L.indexOf(l));if(!p)return;p.classList.add(k);p.parentNode.insertBefore(p,name);name.setAttribute('x',l[4]);name.setAttribute('y',l[5]);if(k!=='nein'||!such)name.textContent=l[1];},
      hin=l=>{const k=clamp(Math.max(vz.k,2.2),1,5);zo.nach({k,x:.5-k*l[4]/WELT.b,y:.5-k*l[5]/WELT.h});},neuLand=()=>{const vor=such;let z;do z=gross[Math.random()*gross.length|0];while(z[0]===vor);such=z[0];stand=wahl=null;if(vz.k>1)zo.nach({k:1,x:0,y:0});zeig();};
    karte.addEventListener('click',e=>{const p=e.target.closest('[data-i]');if(!p){if(!such&&wahl){wahl=null;zeig();}return;}const l=L[+p.dataset.i];if(such){if(stand&&stand.ok)return;wahl=l[0];const ok=l[0]===such;stand=ok?{ok,t:'Richtig!'}:{ok,t:'Das ist '+l[1]+'.'};if(ok)fertig++;}else wahl=wahl===l[0]?null:l[0];zeig();});
    zeig();if(wahl)setTimeout(()=>hin(L.find(q=>q[0]===wahl)),420);
    return[h('div',{class:'row wleiste'},Object.entries(EBLICK).map(([n,b])=>h('button',{class:'btn small',on:{click:()=>{if(!b)return zo.nach({k:1,x:0,y:0});const k=Math.min(WELT.b/(b[2]-b[0]),WELT.h/(b[3]-b[1]));zo.nach({k,x:.5-k*(b[0]+b[2])/2/WELT.b,y:.5-k*(b[1]+b[3])/2/WELT.h});}}},n)),h('i',{style:'flex:1'}),h('button',{class:'btn small strong',on:{click:neuLand}},ic('lupe',18),'Länder suchen')),rahmen,info];
  },{w:1500});
}
/* ===== Globus aus Punkten, dreht sich von selbst und mit dem Finger ===== */
let GPKT=null;
function globusPunkte(){
  if(GPKT)return GPKT;const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',R=Math.PI/180,o=[];let i=0;for(let la=-87;la<=87;la+=2.5){const m=Math.max(1,Math.round(144*Math.cos(la*R)));for(let k=0;k<m;k++,i++)if(A.indexOf(WELT.punkte[i/6|0])>>(5-i%6)&1){const lo=(-180+360*(k+.5)/m)*R,c=Math.cos(la*R);o.push([c*Math.sin(lo),Math.sin(la*R),c*Math.cos(lo),la]);}}return GPKT=o;
}
function gGlobus(){
  let dreh=-.35,kipp=.35,v=.22,z=null;
  gFenster_('Globus',()=>{
    const c=h('canvas',{class:'gglob','aria-label':'Globus, mit dem Finger drehen'}),P=globusPunkte();let alt=0;
    gLauf(c,t=>{const dt=Math.min(.05,t-alt);alt=t;if(!z){dreh+=v*dt;v+=(.22-v)*dt*.8;}const q=Math.min(devicePixelRatio||1,2),s=c.clientWidth*q|0;if(!s)return;if(c.width!==s)c.width=c.height=s;const g=c.getContext('2d'),r=s*.43,m=s/2,ck=Math.cos(kipp),sk=Math.sin(kipp),cd=Math.cos(dreh),sd=Math.sin(dreh);
      g.clearRect(0,0,s,s);let f=g.createRadialGradient(m-r*.35,m-r*.4,r*.1,m,m,r);f.addColorStop(0,'#9adcff');f.addColorStop(.6,'#3f97dd');f.addColorStop(1,'#17508f');g.fillStyle=f;g.beginPath();g.arc(m,m,r,0,7);g.fill();
      for(const p of P){const x=p[0]*cd+p[2]*sd,z0=-p[0]*sd+p[2]*cd,y=p[1]*ck-z0*sk,zz=p[1]*sk+z0*ck;if(zz<.02)continue;g.globalAlpha=.35+.65*zz;g.fillStyle=Math.abs(p[3])>66?'#ffffff':Math.abs(p[3])<14?'#4fae55':Math.abs(p[3])<32?'#d8c56a':'#74c26e';g.beginPath();g.arc(m+x*r,m-y*r,r*.0215*(.45+.55*zz),0,7);g.fill();}
      g.globalAlpha=1;f=g.createRadialGradient(m-r*.4,m-r*.45,0,m-r*.4,m-r*.45,r*.9);f.addColorStop(0,'rgba(255,255,255,.34)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.beginPath();g.arc(m,m,r,0,7);g.fill();});
    c.addEventListener('pointerdown',e=>{z={x:e.clientX,y:e.clientY,t:performance.now()};c.setPointerCapture(e.pointerId);});
    c.addEventListener('pointermove',e=>{if(!z)return;const w=c.clientWidth*.43,dx=(e.clientX-z.x)/w,t=performance.now();dreh+=dx;kipp=clamp(kipp+(e.clientY-z.y)/w,-1.3,1.3);v=clamp(dx/Math.max(.008,(t-z.t)/1000),-6,6);z={x:e.clientX,y:e.clientY,t};});
    for(const a of['pointerup','pointercancel'])c.addEventListener(a,()=>{z=null;});
    return[c,h('div',{class:'row',style:'justify-content:center'},h('span',{class:'leise'},'Mit dem Finger drehen.'),h('button',{class:'btn small strong',on:{click:()=>{alleZu();gKarte();}}},'Zur Weltkarte'))];
  },{w:640});
}
/* ===== Periodensystem ===== */
const pseOrt=z=>{const E=[2,10,18,36,54,86,118];if(z>=57&&z<=71)return[z-57+3,9];if(z>=89&&z<=103)return[z-89+3,10];let p=E.findIndex(e=>z<=e);const v=p?E[p-1]:0,i=z-v,n=E[p]-v;if(n===2)return[i===1?1:18,1];if(n===8)return[i<3?i:i+10,p+1];if(n===18)return[i,p+1];return[i<3?i:i-14,p+1];};
const PFARB={ed:['Edelgas','#d3bcf5'],ha:['Halogen','#a9d1ff'],nm:['Nichtmetall','#a8e0b0'],hm:['Halbmetall','#8fdcd6'],al:['Alkalimetall','#ffb0a0'],er:['Erdalkalimetall','#ffd0a0'],me:['Metall','#ffe69a'],ue:['Übergangsmetall','#ffd84d'],la:['Lanthanoid','#ffc0da'],ac:['Actinoid','#f0b8ee']};
const pseArt=z=>{const[g]=pseOrt(z);if(z>=57&&z<=71)return'la';if(z>=89&&z<=103)return'ac';if(g===18)return'ed';if(g===17)return'ha';if([1,6,7,8,15,16,34].includes(z))return'nm';if([5,14,32,33,51,52].includes(z))return'hm';if(g===1)return'al';if(g===2)return'er';return g<13?'ue':'me';};
function gPse(){
  let w=6;gFenster_('Periodensystem',()=>{
    const e=PSE[w-1],[g,p]=pseOrt(w),art=pseArt(w),S_=e[4].split(' ').map(Number);
    const atom=svg(`<svg class="patom" viewBox="-100 -100 200 200" aria-label="Schalenmodell von ${e[1]}: ${S_.join(', ')} Elektronen"><circle r="13" fill="${PFARB[art][1]}" stroke="#1a2340" stroke-width="1.500"/><text text-anchor="middle" y="4.500" font-size="12" font-weight="700" fill="#1a2340">${e[0]}</text>${S_.map((n,i)=>{const r=26+(i+1)*(68/Math.max(2,S_.length));return`<circle r="${r}" fill="none" stroke="currentColor" stroke-opacity=".28"/><g class="pel" style="--d:${8+i*5}s">${Array.from({length:n},(_,k)=>{const a=k/n*2*Math.PI;return`<circle cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" r="${n>18?2:2.900}" fill="#1f6fe0"/>`;}).join('')}</g>`;}).join('')}</svg>`);
    const kopf=h('div',{class:'pkarte',style:'--f:'+PFARB[art][1]},atom,h('div',{},h('b',{},w+'  '+e[1]),h('span',{},PFARB[art][0]+(e[3]?', bei 20 °C '+e[3]:'')),h('span',{},'Atommasse '+e[2]+' u'),h('span',{},(w>=57&&w<=71?'Lanthanoide':w>=89&&w<=103?'Actinoide':'Gruppe '+g)+', Periode '+(p>8?p-3:p)),h('span',{},'Elektronen je Schale: '+S_.join(', '))));
    return[h('div',{class:'psew'},h('div',{class:'pse'},kopf,PSE.map((q,i)=>{const[a,b]=pseOrt(i+1);return h('button',{style:`grid-area:${b}/${a};--f:${PFARB[pseArt(i+1)][1]}`,'aria-pressed':String(w===i+1),'aria-label':q[1],on:{click:()=>{w=i+1;neu();}}},h('small',{},i+1),h('b',{},q[0]));}),h('i',{style:'grid-area:6/3'},'57–71'),h('i',{style:'grid-area:7/3'},'89–103'))),h('div',{class:'row pleg'},Object.values(PFARB).map(([t,f])=>h('span',{},h('i',{style:'background:'+f}),t)))];
  },{w:1300,still:false});
}
/* ===== Bücherliste je Klasse und Fach ===== */
function gBuecher(){
  const c=cls(),f=fachJetzt(c),k=fk(f)||'_';gFenster_('Bücherliste '+uName(c,f),()=>{
    const L=(c.buecher||{})[k]||[],F=['#e0533d','#2f7dd1','#e8a92c','#3f9b5b','#8a5ac9','#d0702f','#2a9aa3','#c2407f'],i=h('input',{type:'text',lang:'de',placeholder:'Titel, zum Beispiel Mathebuch','aria-label':'Titel des Buchs',maxlength:60}),rein=()=>{const t=i.value.trim();if(!t)return i.focus();c.buecher={...c.buecher,[k]:[...L,t]};save();neu();const q=$('#mods input');if(q)q.focus();};i.addEventListener('keydown',e=>{if(e.key==='Enter')rein();});
    return[h('div',{class:'gregal'},L.length?L.map((t,n)=>h('div',{class:'gbuch',style:`--f:${F[n%8]};--n:${n};height:${84+((n*37)%4)*5}%`},h('span',{},t))):h('p',{},'Noch keine Bücher eingetragen.')),
      h('div',{class:'row',style:'margin:14px 0'},h('div',{style:'flex:1 1 220px'},i),h('button',{class:'btn strong',on:{click:rein}},'Dazu')),
      L.map((t,n)=>h('div',{class:'li'},h('div',{class:'g'},t),h('button',{class:'x','aria-label':t+' löschen',on:{click:()=>{const vor=L;c.buecher={...c.buecher,[k]:L.filter((_,j)=>j!==n)};undoPush('Buch gelöscht',()=>{c.buecher={...c.buecher,[k]:vor};});save();neu();}}},ic('muell',20))))];
  },{w:760});
}
/* ===== Pflanze: wächst, wiegt sich und blüht beim Gießen ===== */
function gPflanze(){
  let n=S.blume||0;const F=['#ff8fc0','#ffd84d','#a77be8','#ff9d6b','#7fc4f2'],B=[[200,96],[142,142],[262,150],[118,210],[286,226],[164,196],[238,204]];
  gFenster_('Klassenpflanze',()=>{
    const blatt=(x,y,w,g,i)=>`<g transform="translate(${x} ${y}) rotate(${w}) scale(${g})"><path class="gbl" style="--i:${i}" d="M0 0C-26-18-30-58 0-92 30-58 26-18 0 0z" fill="${i%2?'#4f9b63':'#69b67c'}"/><path class="gbl" style="--i:${i}" d="M0-4V-78" stroke="#2f7a48" stroke-width="2.500" fill="none"/></g>`;
    const bl=B.slice(0,n).map(([x,y],i)=>`<g transform="translate(${x} ${y})"><g class="gblu${i===n-1?' neu':''}" fill="${F[i%5]}">${[0,72,144,216,288].map(w=>`<ellipse cx="0" cy="-15" rx="10" ry="15" transform="rotate(${w})"/>`).join('')}<circle r="8" fill="#ffe27a"/></g></g>`).join('');
    return[h('div',{class:'gpfl'},svg(`<svg viewBox="0 0 400 420" aria-label="Eine Topfpflanze, die sich leicht bewegt"><ellipse cx="200" cy="396" rx="96" ry="12" fill="rgba(20,30,60,.14)"/><g class="gwieg"><path class="gstiel" d="M200 306C196 240 204 170 200 104M200 250C170 236 150 200 142 152M200 236c30-14 52-44 62-76M200 280c-40-6-70-30-82-62M200 270c40-4 72-18 86-36" pathLength="1" fill="none" stroke="#3f8a52" stroke-width="7" stroke-linecap="round"/>${blatt(200,190,-52,.9,1)+blatt(200,180,54,.9,2)+blatt(166,214,-74,.75,3)+blatt(240,206,70,.8,4)+blatt(142,156,-24,.7,5)+blatt(262,162,26,.7,6)+blatt(200,118,0,.8,7)+blatt(122,222,-96,.6,8)+blatt(282,236,98,.6,9)+blatt(200,150,-18,.7,10)+blatt(200,150,20,.7,11)}${bl}</g><path d="M130 306h140l-18 84a12 12 0 0 1-12 10h-80a12 12 0 0 1-12-10z" fill="#d8744a"/><path d="M122 292h156v26H122z" fill="#e8895d"/></svg>`),h('div',{class:'gtropf','aria-hidden':'true'})),
      h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn strong',on:{click:e=>{const t=$('.gtropf');t.replaceChildren(...Array.from({length:12},(_,i)=>h('i',{style:`left:${28+Math.random()*44}%;animation-delay:${i*55}ms`})));setTimeout(()=>{if(!t.isConnected)return;n=S.blume=n>=B.length?1:n+1;neu();},ruhig.matches?0:900);}}},'Gießen'),h('span',{class:'leise'},n?mehr(n,'Blüte','Blüten')+(n>=B.length?', sie blüht ganz.':'.'):'Gieß sie, dann blüht sie.'))];
  },{w:560,still:false});
}
/* ===== Uhr mit Sekunden, startet auch die Arbeitszeit ===== */
function gUhr(){
  gFenster_('Uhr',()=>{
    const z=svg(`<svg class="guhr" viewBox="-110 -110 220 220" aria-hidden="true"><circle r="104" fill="#fff" stroke="#26355f" stroke-width="10"/>${Array.from({length:60},(_,i)=>`<path d="M0-${i%5?91:86}V-95" stroke="#26355f" stroke-width="${i%5?1.500:4}" transform="rotate(${i*6})"/>`).join('')}${Array.from({length:12},(_,i)=>{const a=(i+1)*Math.PI/6;return`<text x="${(Math.sin(a)*71).toFixed(1)}" y="${(-Math.cos(a)*71+6.500).toFixed(1)}" text-anchor="middle" font-size="18" font-weight="700" fill="#26355f">${i+1}</text>`;}).join('')}<g stroke="#26355f" stroke-linecap="round"><path class="zs" d="M0 8V-46" stroke-width="8"/><path class="zm" d="M0 10V-74" stroke-width="5.500"/></g><path class="zk" d="M0 18V-82" stroke="#d8402f" stroke-width="2.500"/><circle r="6" fill="#d8402f"/></svg>`),t=h('b',{class:'guhrt'}),l=h('span',{class:'leise'}),kl=aktiv()||null,jetzt=planVoll()?jetztLauf():null;
    const setz=()=>{const n=now(),s=n.getSeconds()+n.getMilliseconds()/1000,m=n.getMinutes()+s/60,st=n.getHours()%12+m/60;z.querySelector('.zs').setAttribute('transform',`rotate(${st*30})`);z.querySelector('.zm').setAttribute('transform',`rotate(${m*6})`);z.querySelector('.zk').setAttribute('transform',`rotate(${ruhig.matches?Math.floor(s)*6:s*6})`);const x=n.getHours()+':'+pad(n.getMinutes());if(t.textContent!==x)t.textContent=x;if(jetzt){const r=min(jetzt.bis)-n.getHours()*60-n.getMinutes(),y=r>0?'Noch '+mehr(r,'Minute','Minuten')+' bis zum Ende der Stunde.':'';if(l.textContent!==y)l.textContent=y;}};setz();gLauf(z,setz);
    const los=m=>{alleZu();if(!S.tafel)tafelUm();uhrNeu(m);uhrAn();};
    return[h('div',{class:'guhrw'},z,h('div',{},t,l,h('h3',{},'Arbeitszeit starten'),h('div',{class:'row'},[3,5,10,15,20,30].map(m=>h('button',{class:'btn',on:{click:()=>los(m)}},m+' min')))))];
  },{w:760});
}
/* ===== Blick aus dem Fenster: echtes Wetter, wenn ein Ort gewählt ist, sonst Tageszeit ===== */
function gFenster(){
  gFenster_('Blick nach draußen',()=>{
    const o=db.set.wetter;if(o)wetterHolen();const w=o&&o.w,n=now(),st=n.getHours()+n.getMinutes()/60,mo=n.getMonth(),auf=[8.2,7.4,6.6,6.6,5.7,5.3,5.6,6.3,7.1,7.8,7.6,8.2][mo],un=[16.7,17.6,18.4,20.2,21,21.6,21.4,20.6,19.5,18.4,16.7,16.4][mo],tag=w?!!w.tag:st>auf&&st<un,c=w?w.c:1,regen=c>=51&&c<70||c>=80&&c<83||c>=95,schnee=c>=70&&c<80||c>=85&&c<87,nebel=c>=45&&c<50,wolk=c>=3||regen||schnee?1:c===2?.6:c===1?.25:.05,winter=mo<2||mo===11,rand=tag&&(Math.abs(st-auf)<1||Math.abs(st-un)<1);
    const cv=h('canvas',{class:'gwet','aria-label':'Aussicht: '+(w?wetterText(w.c):tag?'Tag':'Nacht')}),T=Array.from({length:schnee?130:200},()=>[Math.random(),Math.random(),.5+Math.random()]),W=Array.from({length:Math.round(2+wolk*7)},(_,i)=>[Math.random(),.06+Math.random()*.26,.6+Math.random()*.8,.4+Math.random()]),SN=Array.from({length:70},()=>[Math.random(),Math.random()*.55,Math.random()]);
    gLauf(cv,t=>{const q=Math.min(devicePixelRatio||1,2),b=cv.clientWidth*q|0,H=cv.clientHeight*q|0;if(!b)return;if(cv.width!==b||cv.height!==H){cv.width=b;cv.height=H;}const g=cv.getContext('2d'),f=g.createLinearGradient(0,0,0,H*.75),[a1,a2]=!tag?['#0b1436','#2b3f78']:rand?['#5f86c9','#ffc79a']:regen?['#7d93aa','#c3ced8']:wolk>.9?['#9db4cc','#dbe5ee']:['#4fa3ea','#cbe9ff'];f.addColorStop(0,a1);f.addColorStop(1,a2);g.fillStyle=f;g.fillRect(0,0,b,H);
      if(!tag){for(const s of SN){if(wolk>.8&&s[2]<.8)continue;g.globalAlpha=.4+.6*Math.abs(Math.sin(t*.8+s[2]*20));g.fillStyle='#fff';g.fillRect(s[0]*b,s[1]*H,q*1.6,q*1.6);}g.globalAlpha=1;}
      const sx=b*(tag?clamp((st-auf)/(un-auf),.12,.88):.76),sy=H*(tag?.62-.44*Math.sin(Math.PI*clamp((st-auf)/(un-auf),.08,.92)):.2);if(wolk<.95){const r=H*(tag?.075:.055),k=g.createRadialGradient(sx,sy,r*.5,sx,sy,r*4);k.addColorStop(0,tag?'rgba(255,240,180,.75)':'rgba(230,238,255,.35)');k.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=k;g.fillRect(0,0,b,H);g.fillStyle=tag?'#ffe27a':'#f2f4ff';g.beginPath();g.arc(sx,sy,r,0,7);g.fill();if(!tag){g.fillStyle=a1;g.beginPath();g.arc(sx-r*.45,sy-r*.2,r*.85,0,7);g.fill();}}
      const wolke=(x,y,s,al)=>{g.globalAlpha=al;g.fillStyle=!tag?'#4a5a88':regen?'#8796a6':wolk>.9?'#eef2f6':'#ffffff';for(const[u,v,r]of[[0,0,1],[.9,.15,.8],[-.9,.18,.75],[.35,-.45,.8],[-.4,-.35,.7]]){g.beginPath();g.arc(x+u*s,y+v*s,r*s*.72,0,7);g.fill();}g.globalAlpha=1;};for(const c_ of W)wolke(((c_[0]+t*.006*c_[3])%1.3-.15)*b,c_[1]*H,H*.07*c_[2],.88);
      const boden=winter&&schnee?'#eef3fa':winter?'#8fae84':'#6fb866',dkl=x=>tag?x:'color-mix(in srgb,'+x+' 38%,#0a1230)',hu=(y,h_,f_,ph)=>{g.fillStyle=dkl(f_);g.beginPath();g.moveTo(0,H);for(let i=0;i<=40;i++)g.lineTo(i/40*b,H*y-Math.sin(i/40*5+ph)*H*h_);g.lineTo(b,H);g.fill();};hu(.66,.05,winter&&schnee?'#cfdcec':'#7fa3a8',.4);hu(.74,.04,boden,2.1);
      /* Schulhof: Baum, der sich wiegt, und ein Haus */
      g.fillStyle=dkl('#e8c9a0');g.fillRect(b*.64,H*.56,b*.2,H*.22);g.fillStyle=dkl(schnee?'#f4f8ff':'#c2563f');g.beginPath();g.moveTo(b*.62,H*.565);g.lineTo(b*.74,H*.44);g.lineTo(b*.86,H*.565);g.fill();g.fillStyle=tag?'#bfe0f5':'#ffd978';for(const x of[.665,.72,.775])g.fillRect(b*x,H*.62,b*.032,H*.065);
      const wi=Math.sin(t*1.1)*.018;g.save();g.translate(b*.22,H*.82);g.rotate(wi);g.strokeStyle=dkl('#7a5636');g.lineWidth=H*.032;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(0,-H*.24);g.stroke();g.lineWidth=H*.013;for(const s of[-1,1]){g.beginPath();g.moveTo(0,-H*.17);g.lineTo(s*H*.08,-H*.29);g.moveTo(0,-H*.22);g.lineTo(s*H*.045,-H*.35);g.stroke();}
      if(!winter||schnee){g.fillStyle=dkl(schnee?'#f7fbff':mo>7&&mo<11?'#e29a3a':mo===3||mo===4?'#f2a9c8':'#4f9b56');for(const[x,y,r]of[[0,-.38,.1],[-.09,-.31,.08],[.09,-.31,.08],[0,-.27,.09]]){g.beginPath();g.arc(x*H,y*H,r*H*(schnee?.72:1),0,7);g.fill();}}g.restore();hu(.86,.015,boden,.9);
      if(regen){g.strokeStyle='rgba(225,238,255,.55)';g.lineWidth=q*1.4;g.beginPath();for(const p of T){const y=(p[1]+t*1.5*p[2])%1.1-.05,x=(p[0]-y*.08+1)%1;g.moveTo(x*b,y*H);g.lineTo(x*b-H*.006,y*H+H*.035*p[2]);}g.stroke();}
      if(schnee){g.fillStyle='#fff';for(const p of T){const y=(p[1]+t*.09*p[2])%1.05,x=(p[0]+Math.sin(t*.7+p[2]*9)*.02+1)%1;g.beginPath();g.arc(x*b,y*H,H*.0065*p[2],0,7);g.fill();}}
      if(nebel){g.fillStyle='rgba(235,240,245,.55)';g.fillRect(0,H*.35,b,H*.65);}if(c>=95&&t%6<.14){g.fillStyle='rgba(255,255,255,.6)';g.fillRect(0,0,b,H);}});
    return[h('div',{class:'gfen'},cv,h('i',{}),h('b',{})),h('div',{class:'row',style:'margin-top:12px'},w?h('span',{},h('b',{},w.g+' Grad, '+wetterText(w.c)),' in '+o.n):h('span',{class:'leise'},o?'Das Wetter wird geladen …':'Such deinen Ort aus, dann siehst du hier das echte Wetter.'),h('i',{style:'flex:1'}),h('button',{class:'btn small'+(o?'':' strong'),on:{click:mWetter}},o?'Ort ändern':'Ort wählen'),w?h('a',{class:'leise',href:'https://open-meteo.com/',target:'_blank',rel:'noopener'},'Open-Meteo.com'):null)];
  },{w:860});
}
/* ===== Rotkohlsaft zeigt, ob etwas sauer oder basisch ist ===== */
function gLabor(){
  const ST=[['Zitronensaft',2.3,'sauer'],['Essig',2.9,'sauer'],['Mineralwasser',5.5,'leicht sauer'],['Leitungswasser',7.3,'neutral'],['Backpulver',8.4,'leicht basisch'],['Seifenlauge',10,'basisch'],['Rohrreiniger',13.5,'stark basisch']],FA=[[1,'#d9203f'],[3,'#e0447c'],[5,'#b553a6'],[7,'#6b55b8'],[8.4,'#3f72c4'],[10,'#2f9f86'],[12,'#7fae3a'],[14,'#d8c83a']],fb=p=>{for(let i=1;i<FA.length;i++)if(p<=FA[i][0]){const k=Math.round((p-FA[i-1][0])/(FA[i][0]-FA[i-1][0])*100);return`color-mix(in srgb,${FA[i][1]} ${k}%,${FA[i-1][1]})`;}return FA[7][1];};let w=3;
  gFenster_('Rotkohlsaft-Labor',()=>{const[n,p,a]=ST[w];return[h('p',{style:'margin-top:0'},'Rotkohlsaft wechselt seine Farbe. So sieht man, ob etwas sauer, neutral oder basisch ist.'),
    h('div',{class:'glab',style:'--f:'+fb(p)},svg(`<svg viewBox="0 0 300 300" aria-label="Kolben mit ${n}"><defs><clipPath id="gkol"><path d="M124 40v80L52 244a24 24 0 0 0 21 36h154a24 24 0 0 0 21-36L176 120V40z"/></clipPath></defs><g clip-path="url(#gkol)"><rect class="gsaft" x="30" y="150" width="240" height="140"/><g class="gblas" fill="#fff" fill-opacity=".5">${Array.from({length:12},(_,i)=>`<circle cx="${84+(i*47)%134}" cy="272" r="${3+i%4*1.500}" style="--i:${i}"/>`).join('')}</g></g><path d="M124 40v80L52 244a24 24 0 0 0 21 36h154a24 24 0 0 0 21-36L176 120V40M112 38h76" fill="rgba(255,255,255,.14)" stroke="#4d6a7c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 236l46-82" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/></svg>`),h('div',{},h('b',{},n),h('span',{},a),h('span',{},'pH-Wert etwa '+String(p).replace('.',',')),h('div',{class:'gskala'},h('i',{style:`left:${p/14*100}%`})),h('div',{class:'gskalt'},h('span',{},'sauer'),h('span',{},'neutral'),h('span',{},'basisch')))),
    h('div',{class:'row'},ST.map(([t],i)=>h('button',{class:'btn small','aria-pressed':String(i===w),on:{click:()=>{w=i;neu();}}},t)))];},{w:760});
}
/* ===== Pinnwand: was in dieser Klasse ansteht ===== */
function gPinnwand(){
  const c=cls();gFenster_('Pinnwand '+c.name,()=>{const L=(db.termine||[]).filter(t=>t.c===c.id&&t.d>=today()&&ohneThema(t)).sort((a,b)=>a.d<b.d?-1:1).slice(0,9),F=['#ffe27a','#a9d1ff','#ffb9d2','#b8e8bf','#ffffff'];return[h('div',{class:'gpinn'},L.length?L.map((t,i)=>h('button',{class:'gzet',style:`--f:${F[i%5]};--w:${[-2.5,1.8,-1.2,2.6,-.6][i%5]}deg;--n:${i}`,on:{click:()=>mEintrag(t.d,terminStunde(t))}},h('small',{},TART[t.art][1]+', '+(t.d===today()?'heute':dKurz(t.d))),h('b',{},t.t||TART[t.art][1]))):h('p',{},'Hier hängt gerade nichts. Tests und Hausaufgaben trägst du im Stundenplan ein.')),h('div',{class:'row',style:'margin-top:14px'},h('button',{class:'btn strong',on:{click:()=>{alleZu();mWoche();}}},'Zum Stundenplan'))];},{w:860});
}
const gBild=(t,d)=>gFenster_(DEKO[t].n,()=>[h('div',{class:'ggross'},dingBild(t,d,room()))],{w:t==='poster'?460:900});

/* Die Uhr an der Wand geht mit */
setInterval(()=>{if(!document.hidden&&!S.start)for(const e of $$('#world .bild3[data-dt=uhr]'))e.replaceChildren(dingBild('uhr'));},20000);
