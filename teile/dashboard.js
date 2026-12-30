'use strict';
/* Dashboard: die Kacheln, zum Beispiel Uhr, Wetter, Kalender und Aufgaben. */
const kachInhalt=(...i)=>h('div',{class:'kr'},h('div',{class:'ki'},i));
function malStart(){
  const e=$('#start');if(!S.start||KZ)return;const roll=e.scrollTop,frei=tagesArt()!=='schule',K=unterrichte(),N=Object.fromEntries(K.map(u=>[u.id,naechsteStunde(u.c.id,u.f)])),erst=K.filter(u=>N[u.id]).sort((a,b)=>N[a.id].z-N[b.id].z)[0],plan_=Object.keys(db.tt.cells).length>0,planDa=Object.values(db.tt.cells).some(z=>cls(z.c));
  if(!K.length)S.anord=S.nurK=false;
  const auf=u=>{const w=N[u.id];startZu();waehle(u.c.id,w&&room(w.r)?w.r:null,true,u.f);};
  /* Ein Feld je Unterricht: Klasse, Fach, kleiner Sitzplan, nächste Stunde */
  const karte=u=>{const c=u.c,w=N[u.id],dran=u===erst&&!frei&&w&&w.d===0,bild=klBild(c,w,u.f),t=fachDazu(c,u.f),r=w&&room(w.r)||raeumeEigen(c,u.f)[0],n=r?raumKl(c,r.id).students.length:c.students.length,zeit=w?w.jetzt?'bis '+uhrz(w.bis):(w.d===0?'Heute':w.d===1?'Morgen':w.d<7?TAGL[dOf(w.iso).getDay()].slice(0,2):dKurz(w.iso).replace(/\.$/,''))+', '+w.von.replace(/^0/,''):null;
    return h('div',{class:'stk'+(dran?' dran':''),style:'--b:'+klFarbe(c.id,u.f)},dran?h('div',{class:'stmarke'},w.jetzt?'Jetzt':'Als Nächstes'):null,kachInhalt(h('button',{class:'auf','aria-label':c.name+(t?' '+t:'')+' öffnen',on:{click:()=>auf(u)}},h('div',{class:'kopfz'+(bild?'':' gross')},symBild(klSym(c,u.f)),h('div',{},h('b',{class:c.name.length<9?'kurz':''},c.name),t?h('em',{class:t.length<11?'kurz':''},t):null,n&&!t?h('i',{},ic('gruppe',17),n):null)),
      bild?h('span',{class:'kbildw'},bild):null,zeit?h('span',{class:'kzeit wenig'},zeit):null)),h('button',{class:'kver','aria-label':'Verlauf von '+c.name+(t?' '+t:''),on:{click:()=>{waehle(c.id,w&&room(w.r)?w.r:null,true,u.f);mUebersicht('protokoll');}}},ic('liste',19)));};
  const knopf=(t,fn,k='')=>h('button',{class:'btn '+k,on:{click:fn}},t);
  e.classList.toggle('anord',!!S.anord);e.classList.toggle('fest',istFest());e.classList.remove('zieht');e.toggleAttribute('data-prast',db.set.planRaster!==false);dunkelSetzen();
  if(!K.length){e.replaceChildren(h('div',{class:'stkl'},h('div',{class:'stleer'},h('h1',{},'Sitzplan'),h('p',{},'Leg deine erste Klasse an oder schau dich mit einer erfundenen um.')),h('div',{class:'stfuss'},knopf('Klasse anlegen',()=>{startZu();neueKlasse();},'strong'),knopf('Beispielklasse ausprobieren',()=>{startZu();beispiel();}),knopf('Sicherung einlesen',()=>mSicherung()))));return;}
  if(!S.dash){e.classList.remove('anord','fest','leer','oben','malt');const G=new Map();for(const u of K){const g=klGruppe(u);G.set(g,[...(G.get(g)||[]),{...u,auf:()=>auf(u)}]);}return malTitel(e,K,[...G].sort((a,b)=>!a[0]-!b[0]));}
  const T=startBausteine(planDa);S.nurK=false;
  e.replaceChildren(S.anord?anordLeiste():'',h('div',{class:'stkl'},h('div',{class:'kfeld'},T.map(([k,r,name])=>h('div',{class:'kach','data-k':k},r,S.anord?kachGriffe(k,name||{uhr:'Uhr',stunde:'Nächste Stunde',wissen:'Wissen',spruch:'Spruch',stopp:'Zeit bis zur Pause'}[k]||BAU[k][0]):null))),
    S.anord?null:h('button',{class:'anpk hausk',on:{click:()=>uebergang(()=>{S.dash=false;malStart();},{von:'#start .stkl',nach:'.tkl:last-child'})}},ic('haus',22),'Übersicht'),S.anord?null:h('div',{class:'dasht'},'Dashboard'),S.anord?null:h('button',{class:'anpk','aria-label':'Dashboard anpassen',on:{click:()=>anordnen(true)}},ic('stift',20)),S.anord||plan_?null:h('div',{class:'stfuss'},'Mit deinem Stundenplan steht hier auch die Unterrichtszeit.',knopf('Stundenplan eintragen',()=>mStundenplan()))));
  kachZeigen();e.scrollTop=roll;
}
/* ===== Feste Seite ab iPad-Größe: Alles passt in ein Fenster, nichts blättert. Quer hat sie 24 mal 24 Felder, hochkant 16 mal 36. Auf dem Handy bleibt es bei der Liste zum Blättern.
   Ohne eigene Anordnung richtet sich die Seite selbst aus und nutzt den ganzen Platz. Eigene Plätze stehen in db.set.dseite.q (quer) und .h (hochkant).
   Je Art: kleinste Breite, kleinste Höhe, angenehme Höhe ===== */
const FEST={name:[7,2,3],uhr:[4,4,5],stunde:[4,5,6],termine:[4,5,6],wissen:[5,5,6],themen:[6,5,6],spruch:[5,4,5],klasse:[3,4,8],ordner:[4,4,8],plus:[3,2,8],heute:[5,6,8],wetter:[5,6,7],kalender:[5,8,9],aufgaben:[4,5,6],ferien:[4,4,5],zitat:[5,4,5],bild:[4,4,7],foto:[3,4,6],stopp:[4,6,7]};
const istKlK=k=>/^[kg]:/.test(k),festArt=k=>k==='plan'?[9,Math.ceil(4+planReihen()*.9),Math.ceil(5+planReihen()*1.1)]:FEST[k.startsWith('k:')?'klasse':k.startsWith('g:')?'ordner':k];
/* So viele Stunden hat der Stundenplan am Tag */
const planReihen=()=>Math.max(4,...Object.keys(db.tt.cells).filter(k=>cls(db.tt.cells[k].c)).map(k=>+k.split('-')[1]+1));
const istFest=()=>{const e=$('#start'),b=e.clientWidth,a=e.clientHeight;return b>=560&&a>=520;};
const nameFest=()=>db.set.nameLos!==true;
/* Fixiert: lässt sich nicht ziehen, und nichts anderes verschiebt oder verkleinert es. db.set.fix = {Schlüssel: true} */
const fixiert=k=>k==='name'?nameFest():!!(db.set.fix||{})[k];
/* Solange der Name fixiert ist, bleiben alle Klassen darunter. Liegt er ganz unten, gilt das nicht. */
const klAb=(L,z)=>{const n=nameFest()&&L.find(q=>q.k==='name');return n&&n.y+n.h<=z-3?n.y+n.h:0;};
/* In welchen Zeilen darf die Kachel liegen, wenn sie ausweichen muss? Klassen unter dem Namen, Widgets auf ihrer Seite davon */
function festZone(q,L,z){const ab=klAb(L,z);if(!ab)return[0,z];if(istKlK(q.k))return[ab,z];const n=L.find(x=>x.k==='name');return q.y>=ab?[ab,z]:n.y>=3?[0,n.w>12||z>30&&n.w>9?n.y:ab]:[ab,z];}
/* Alle Klassen gleichmäßig in Reihen, so dass sie den Platz unter dem Namen genau füllen */
function klReihen(D,L,ab,c,z){let b=null;const n=L.length,H=z-ab;for(let r=1;r<=Math.min(n,8);r++){const w=c/Math.ceil(n/r),h=H/r,e=Math.abs(Math.log(w*1.5/h/1.05))+(w<3?(3-w)*3:0)+(h<3?(3-h)*3:0);if(!b||e<b.e)b={e,r};}if(n)festReihen(D,L,b.r,0,ab,c,H,c===24?8:12);}
/* n Kacheln in r Reihen, jede Reihe so breit wie der Platz, darin alle genau gleich breit */
const rd3=v=>Math.round(v*1e3)/1e3;
function festReihen(D,L,r,x0,y0,w,h,max=99){let i=0;for(let z=0;z<r;z++){const m=Math.floor(L.length/r)+(z<L.length%r?1:0),b=Math.min(w,m*max),x1=x0+(w-b)/2;for(let j=0;j<m;j++)D.push({k:L[i++],x:rd3(x1+b*j/m),y:rd3(y0+h*z/r),w:rd3(b/m),h:rd3(h/r)});}}
/* Kacheln in Spalten: immer in die kürzeste, dann füllt jede Spalte die Höhe ganz aus. Gibt null, wenn es nicht passt. */
function festSpalten(L,n,x0,y0,w,H,g){
  const S_=Array.from({length:n},(_,i)=>({x:rd3(x0+w*i/n),w:rd3(w/n),h:0,L:[]})),D=[];
  for(const k of L){const d=festArt(k),s=S_.filter(s=>s.w>=d[0]).sort((a,b)=>a.h-b.h||a.x-b.x)[0];if(!s)return null;s.L.push(k);s.h+=g*d[2]+(1-g)*d[1];}
  if(S_.some(s=>!s.L.length||s.h>H+.01))return null;
  for(const s of S_){const m=s.L.map(k=>festArt(k)[1]),r=H-m.reduce((a,b)=>a+b,0),v=s.L.map(k=>festArt(k)[2]),V=v.reduce((a,b)=>a+b,0);let y=0,t=0,u=0;s.L.forEach((k,i)=>{t+=m[i]+Math.max(0,r)*v[i]/V;const e=i===s.L.length-1?H:Math.round(t);D.push({k,x:s.x,y:y0+y,w:s.w,h:e-y});y=e;});}
  return D.every(q=>q.h>=festArt(q.k)[1])?D:null;
}
/* Selbst ausrichten: oben die Widgets, in der Mitte der Name, darunter die Klassen. Der ganze Platz wird genutzt. */
const FRANG=['plan','stopp','uhr','stunde','wetter','termine','aufgaben','kalender','bild','foto','ferien','heute','themen','wissen','spruch','zitat'];
function festAuto(T,hoch,z=hoch?36:24){
  /* Passt nicht alles auf eine Seite, bleibt zuletzt Genanntes weg, damit der Rest lesbar ist */
  const W=T.filter(k=>FRANG.includes(k)).sort((a,b)=>FRANG.indexOf(a)-FRANG.indexOf(b)),weg=[];for(;;){const R=festVersuch(T.filter(k=>!weg.includes(k)),hoch,z);if(R.mehr<=(hoch?2:1)||W.length<2)return{...R,weg};weg.push(W.pop());}
}
function festVersuch(T,hoch,z){
  const c=hoch?16:24,K=T.filter(k=>istKlK(k)||k==='plus'),W=T.filter(k=>FRANG.includes(k)).sort((a,b)=>FRANG.indexOf(a)-FRANG.indexOf(b)),nm=T.includes('name'),n=K.length,D=[];
  if(!W.length||S.nurK&&!S.anord){const m=W.length?Math.ceil(W.length/(hoch?7:12)):0;if(m)festReihen(D,W,m,0,0,c,m*2);const o=m*2+(nm?(hoch?4:3):0),q=hoch?(n<3?n:n<7?3:n<13?4:5):n<4?1:n<9?2:n<16?3:4;if(nm)D.push({k:'name',x:0,y:m*2,w:c,h:o-m*2});festReihen(D,K,Math.max(1,q),0,o,c,z-o,hoch?16:9);return{L:D,z,mehr:0};}
  const r=Math.ceil(n/(hoch?4:7)),kh=hoch?[0,7,11,15,18][Math.min(r,4)]:[0,8,11,12][Math.min(r,3)],nh=nm?3:0,plan_=W[0]==='plan',R=plan_?W.slice(1):W;
  const H0=Math.max(z-nh-kh,plan_?festArt('plan')[1]:0);for(let H=H0;H<z+60;H++){
    let gut=null;
    for(const g of[1,.6,.3,0]){
      if(!plan_){for(let s=Math.min(R.length,Math.floor(c/5));s>=1&&!gut;s--)gut=festSpalten(R,s,0,0,c,H,g);if(!gut)gut=festSpalten(R,Math.min(R.length,Math.floor(c/4)),0,0,c,H,g);}
      else if(!R.length)gut=H>=festArt('plan')[1]?[{k:'plan',x:0,y:0,w:c,h:H}]:null;
      else if(hoch){for(let ph=festArt('plan')[2];ph>=festArt('plan')[1];ph--){for(let s=Math.min(R.length,3);s>=1&&!gut;s--)gut=festSpalten(R,s,0,0,c,H-ph,g);if(!gut&&R.length>3)gut=festSpalten(R,4,0,0,c,H-ph,g);if(gut){gut.push({k:'plan',x:0,y:H-ph,w:c,h:ph});break;}}}
      else for(const pw of[15,14,13,12,11,10,9]){const w=c-pw;for(let s=1;s<=Math.min(R.length,Math.floor(w/4))&&!gut;s++)if(w/s<=9||R.length===1)gut=festSpalten(R,s,pw,0,w,H,g);if(gut){gut.push({k:'plan',x:0,y:0,w:pw,h:H});break;}}
      if(gut)break;
    }
    if(gut){D.push(...gut);if(nm)D.push({k:'name',x:0,y:H,w:c,h:nh});if(n)festReihen(D,K,r,0,H+nh,c,kh,hoch?8:12);return{L:D,z:Math.max(z,H+nh+kh),mehr:H-H0};}
  }
  return{L:D,z,mehr:99};
}
/* Nächste freie Stelle zu (x0,y0), nur in den Zeilen a bis b */
function festFrei(D,w,h,c,z,x0,y0,a=0,e_=z){let b=null,m=1e9;for(let y=a;y+h<=e_;y++)for(let x=0;x+w<=c;x++){const e=Math.abs(x-x0)*1.5+Math.abs(y-y0);if(e<m&&!D.some(d=>kachStoss({x,y,w,h},d))){m=e;b={x,y};}}return b;}
/* Freier Platz für eine neue Kachel: die größte Lücke, sonst gibt eine große Kachel etwas ab. Fixierte bleiben unberührt. */
function festDazu(D,k,c,z){
  const[mw,mh,gh]=festArt(k),ab=klAb(D,z),n=D.find(q=>q.k==='name'),[a,b]=istKlK(k)?[ab,z]:ab&&n.y>=3?[0,n.y]:[ab,z];
  if(istKlK(k)){/* Klassen: passende Lücke, sonst teilen sich alle den Platz unter dem Namen neu */
    const K=D.filter(q=>istKlK(q.k)),w0=K.length?Math.round(K.reduce((s,q)=>s+q.w,0)/K.length):6,h0=K.length?Math.round(K.reduce((s,q)=>s+q.h,0)/K.length):8,p=festFrei(D,Math.max(3,w0-1),Math.max(4,h0-1),c,z,c,z,a,b);if(p)return[...D,{k,...p,w:Math.max(3,w0-1),h:Math.max(4,h0-1)}];return klNeu([...D,{k,x:c-3,y:z-1,w:3,h:1}],c,z);}
  for(const[w,h]of[[mw+3,gh+2],[mw+2,gh],[mw+1,gh],[mw,gh],[mw+2,mh+1],[mw,mh]]){const p=festFrei(D,w,h,c,z,0,0,a,b);if(p)return[...D,{k,...p,w,h}];}
  for(const t of D.filter(t=>!fixiert(t.k)&&t.k!=='name'&&!istKlK(t.k)&&t.y>=a&&t.y+t.h<=b).sort((a,b)=>b.w*b.h-a.w*a.h)){const[u,v]=festArt(t.k),A=D.filter(q=>q!==t);
    if(t.w>=mw&&t.h-mh>=v){const h=clamp(Math.round(t.h*.4),mh,t.h-v);return[...A,{...t,h:t.h-h},{k,x:t.x,y:t.y+t.h-h,w:t.w,h}];}
    if(t.h>=mh&&t.w-mw>=u){const w=clamp(Math.round(t.w*.4),mw,t.w-u);return[...A,{...t,w:t.w-w},{k,x:t.x+t.w-w,y:t.y,w,h:t.h}];}}
  return null;
}
/* Alle nicht fixierten Klassen neu verteilen. Liegt nichts im Weg, in Reihen, sonst um das Fixierte herum. */
function klNeu(D,c,z){
  const ab=klAb(D,z),los=D.filter(q=>istKlK(q.k)&&!fixiert(q.k)).sort((a,b)=>a.y-b.y||a.x-b.x),R=D.filter(q=>!los.includes(q)),weg=R.filter(q=>q.y+q.h>ab&&q.k!=='name');if(!weg.length&&ab){klReihen(R,los.map(q=>q.k),ab,c,z);return R;}
  const O=[],frei=festPassen(R,los.map(q=>({...q,w:Math.max(q.w,4),h:Math.max(q.h,5)})),c,z);return frei;
}
/* Kacheln der Reihe nach an freie Stellen setzen, so groß wie möglich, danach wachsen sie in die Lücken. null: es passt nicht. */
function festPassen(D0,L,c,z,weg){
  const D=[...D0],neu_=[];
  for(const t of L){const[a,b]=festArt(t.k),[z0,z1]=festZone(t,D0,z);let q=null;for(const g of[1,.85,.7,.5,0]){const w=Math.max(Math.min(a,t.w),Math.round(t.w*g)),h=Math.max(Math.min(b,t.h),Math.round(t.h*g));for(const[u,v]of[[w,h],[t.w,h],[w,t.h]]){const p=festFrei(D,u,v,c,z,t.x,t.y,z0,z1);if(p&&(!q||u*v>q.w*q.h))q={...t,...p,w:u,h:v};}if(q)break;}
    if(!q){if(weg&&!istKlK(t.k)){weg.push(t.k);continue;}return null;}D.push(q);neu_.push(q);}
  if(weg)for(let n=0,an=true;an&&n<40;n++){an=false;for(const q of neu_){const[z0,z1]=festZone(q,D0,z);for(const[x,y,w,h]of[[0,0,1,0],[0,0,0,1],[-1,0,1,0],[0,-1,0,1]]){const m={...q,x:q.x+x,y:q.y+y,w:q.w+w,h:q.h+h};if(m.x<0||m.x+m.w>c||m.y<z0||m.y+m.h>z1||D.some(d=>d!==q&&kachStoss(d,m)))continue;Object.assign(q,m);an=true;}}}
  return D;
}
/* Selbst ausrichten, wenn etwas fixiert ist: Das bleibt liegen, der Rest ordnet sich darum herum und füllt die Lücken. */
function festUm(L,hoch,c,z){
  const fix=L.filter(q=>fixiert(q.k)),A=festAuto(L.map(q=>q.k),hoch).L,ab=klAb(L,z),o=k=>A.find(q=>q.k===k)||L.find(q=>q.k===k),W=L.filter(q=>!fix.includes(q)&&!istKlK(q.k)).map(q=>({...o(q.k)})).sort((a,b)=>b.w*b.h-a.w*a.h),K=L.filter(q=>!fix.includes(q)&&istKlK(q.k)).map(q=>({...o(q.k)})),weg=[];
  let D=[...fix];if(!fix.some(q=>q.k==='name')){const n=W.find(q=>q.k==='name');if(n){W.splice(W.indexOf(n),1);W.unshift(n);}}
  if(K.length&&ab&&!fix.some(q=>q.k!=='name'&&q.y+q.h>ab))klReihen(D,K.map(q=>q.k),ab,c,z);else{const M=festPassen(D,K,c,z,[]);if(!M)return null;D=M;}
  return festPassen(D,W,c,z,weg);
}
/* Wo liegt was auf der festen Seite? */
function festLage(T,hoch,A=9e9){
  const c=hoch?16:24,z=hoch?36:24,st=S.nurK?null:(db.set.dseite||{})[hoch?'h':'q'];if(!st)return festAuto(T,hoch,clamp(Math.round(A/27),hoch?24:17,z));/* kleines Fenster: weniger Felder, damit alles lesbar bleibt */
  let D=[];const neu_=[],weg=[],ord=[...T].sort((a,b)=>(b==='name')-(a==='name')||fixiert(b)-fixiert(a));
  for(const k of ord){const p=st[k],q=p&&{k,x:clamp(p[0],0,c-p[2]),y:Math.max(0,p[1]),w:p[2],h:p[3]};if(q&&!D.some(d=>kachStoss(d,q))&&!(istKlK(k)&&q.y<klAb(D,z)))D.push(q);else neu_.push(k);}
  /* Klassen zuerst, damit wirklich alle da sind */
  neu_.sort((a,b)=>istKlK(b)-istKlK(a));
  for(const k of neu_){const M=festDazu(D,k,c,z);if(M)D=M;else if(FRANG.includes(k))weg.push(k);else{const d=festArt(k),y=Math.max(z,...D.map(q=>q.y+q.h)),zeile=D.filter(q=>q.y>=z),x=zeile.length?Math.max(...zeile.map(q=>q.x+q.w)):0;D.push(x+d[0]<=c&&zeile.length?{k,x,y:zeile[0].y,w:d[0],h:zeile[0].h}:{k,x:0,y,w:d[0],h:d[1]});}}
  return{L:D,z:Math.max(z,...D.map(q=>q.y+q.h)),weg};
}
/* Kachel f liegt frei an ihrer neuen Stelle, auch mit Lücken drum herum. Was dort lag, weicht auf den nächsten freien Platz aus. Ist die Seite voll, tauschen zwei Kacheln die Plätze, sonst rücken alle anderen nach und werden dabei nur so viel kleiner wie nötig. Fixiertes bleibt liegen, Klassen bleiben unter dem Namen. null: dort geht es nicht. */
function festSetzen(L,f,c,z,ecke){
  const nm=f.k!=='name'&&nameFest()&&L.find(q=>q.k==='name'),ab=f.k==='name'?0:klAb(L,z);
  if(nm&&!ecke){if(istKlK(f.k)&&ab){if(f.h>z-ab)return null;f={...f,y:Math.max(f.y,ab)};}
    /* Widgets rasten über oder unter dem Namen ein */
    else if(kachStoss(nm,f)){const y=[nm.y-f.h,nm.y+nm.h].filter(y=>y>=0&&y+f.h<=z).sort((a,b)=>Math.abs(a-f.y)-Math.abs(b-f.y))[0];if(y===undefined)return null;f={...f,y};}}
  if(istKlK(f.k)&&f.y<ab)return null;
  const alt=L.find(q=>q.k===f.k),B=L.filter(q=>q.k!==f.k),zu_=q=>fixiert(q.k),T=B.filter(q=>kachStoss(q,f)).sort((a,b)=>b.w*b.h-a.w*a.h);if(!T.length)return[...B,f];if(T.some(zu_))return null;
  const kurz=(D,t)=>{/* an der Seite abschneiden, die am wenigsten kostet */
    const[a,b]=festArt(t.k);return[{...t,x:f.x+f.w,w:t.x+t.w-f.x-f.w},{...t,w:f.x-t.x},{...t,y:f.y+f.h,h:t.y+t.h-f.y-f.h},{...t,h:f.y-t.y}].filter(q=>q.w>=a&&q.h>=b&&!D.some(d=>kachStoss(d,q))).sort((p,q)=>q.w*q.h-p.w*p.h)[0];},
    ruecken=art=>{const D=[...B.filter(q=>!T.includes(q)),f];for(const t of T){let q=null;if(art)q=kurz(D,t);if(!q){const[z0,z1]=festZone(t,L,z),p=festFrei(D,t.w,t.h,c,z,t.x,t.y,z0,z1);if(p)q={...t,...p};}if(!q)return null;D.push(q);}return D;};
  const M=ecke?ruecken(1):ruecken(0);if(M)return M;
  if(!ecke){/* Plätze tauschen mit der Kachel unter der Mitte */
    const mx=f.x+f.w/2,my=f.y+f.h/2,t=T.find(q=>mx>=q.x&&mx<=q.x+q.w&&my>=q.y&&my<=q.y+q.h),p=festArt(f.k),q=t&&festArt(t.k);if(t&&t.w>=p[0]&&t.h>=p[1]&&alt.w>=q[0]&&alt.h>=q[1]&&!(istKlK(t.k)&&alt.y<ab))return[...B.filter(o=>o!==t),{...t,x:alt.x,y:alt.y,w:alt.w,h:alt.h},{...f,x:t.x,y:t.y,w:t.w,h:t.h}];
    const N=ruecken(1);if(N)return N;}
  /* alle anderen rücken nach */
  const F=[f,...B.filter(zu_)];return festPassen(F,B.filter(q=>!zu_(q)).sort((a,b)=>b.w*b.h-a.w*a.h),c,z);
}
/* ----- Kacheln: Jede liegt auf einem Raster, quer 12 Felder breit, hochkant 8, auf dem Handy 4. Für jede Breite merkt sich die App eine eigene Anordnung in db.set.kach.
   Je Art: Breite quer, hochkant, Handy, Höhe (0 = so hoch wie der Inhalt, auf dem Handy immer), kleinste Breite, kleinste Höhe, größte Schrift ----- */
const KACH={plan:[7,8,4,0,4,5,1.8],uhr:[2,3,4,5,2,2,3.4],stunde:[3,5,4,5,2,3,2.4],termine:[5,4,4,0,2,3,1.8],wissen:[5,4,4,4,2,2,2],themen:[6,8,4,0,3,3,1.8],spruch:[6,8,4,0,2,2,2.2],name:[12,8,4,2,3,1,1.6],ordner:[3,4,4,0,2,3,1.6],klasse:[3,4,4,4,2,3,2],plus:[3,4,4,2,2,2,1.8],heute:[3,4,4,6,3,3,1.8],wetter:[3,4,4,4,2,3,2.2],kalender:[6,8,4,6,3,4,1.8],aufgaben:[3,4,4,4,2,3,1.8],ferien:[3,4,4,4,2,3,2.6],zitat:[6,8,4,3,3,3,2.2],foto:[3,4,4,5,2,2,1],bild:[6,4,4,7,2,3,1],stopp:[3,4,4,5,2,3,2.6]};
const kluft=()=>S.k&&S.k.fest?14:20,kachArt=k=>KACH[k.startsWith('k:')?'klasse':k.startsWith('g:')?'ordner':k],kachStoss=(a,b)=>a.x<b.x+b.w-.01&&b.x<a.x+a.w-.01&&a.y<b.y+b.h-.01&&b.y<a.y+a.h-.01,kachSort=L=>[...L].sort((a,b)=>a.y-b.y||a.x-b.x),kachEl=k=>[...document.querySelectorAll('#start .kach')].find(e=>e.dataset.k===k);
let KZ=null;
/* Kachel, die gerade gezogen wird */
/* Alles rutscht nach oben, soweit Platz ist. Was sich überlappt, geht darunter. */
function kachRutsch(L){const D=[];for(const q of kachSort(L)){const n={...q},voll=y=>D.some(d=>kachStoss({...n,y},d));while(voll(n.y))n.y++;while(n.y>0&&!voll(n.y-1))n.y--;D.push(n);}return D;}
/* Kachel f kommt an ihre neue Stelle, die anderen machen Platz. Liegt f schon unter der Mitte einer anderen, kommt sie darunter. */
function kachSetzen(L,f,ecke){
  const R=kachRutsch(L.filter(q=>q.k!==f.k)),D=[f={...f}];for(let i=0;i<60;i++){const t=R.find(q=>kachStoss(f,q)&&(ecke?q.y<f.y:f.y>=q.y+q.h/2));if(!t)break;f.y=t.y+t.h;}
  for(const q of kachSort(R)){const n={...q};while(D.some(d=>kachStoss(n,d)))n.y++;D.push(n);}return kachRutsch(D);
}
/* Zur Seite gezogen: Kachel und Nachbarn tauschen die Plätze, sobald die Kachel zur Hälfte drüber ist. Vorher bleibt alles ruhig liegen. Gibt null, wenn ein Tausch nicht aufgeht. */
function kachTausch(L,f,c,sofort){
  const q=L.find(a=>a.k===f.k),B=L.filter(a=>a!==q),r=Math.sign(f.x-q.x);if(!r||Math.abs(f.y-q.y)>1)return null;
  const an=r>0?q.x+q.w:q.x,vorn=r>0?f.x+f.w:f.x;let bis=vorn,N=[];for(let i=0;i<12;i++){const w=r>0?{x:an,w:bis-an}:{x:bis,w:an-bis};N=B.filter(t=>kachStoss(t,{...w,y:q.y,h:q.h}));const b=r>0?Math.max(bis,...N.map(t=>t.x+t.w)):Math.min(bis,...N.map(t=>t.x));if(b===bis)break;bis=b;}
  if(!N.length)return null;const neu_=[{...q,x:r>0?bis-q.w:bis},...N.map(t=>({...t,x:t.x-r*q.w}))],Rest=B.filter(t=>!N.includes(t));
  if(neu_.some((a,i)=>a.x<0||a.x+a.w>c||Rest.some(t=>kachStoss(a,t))||neu_.some((b,j)=>j>i&&kachStoss(a,b))))return null;
  return sofort||r*(vorn-(an+bis)/2)>0?kachRutsch([...Rest,...neu_]):L;
}
function kachPlatz(L,q,c,ab=0){for(let y=0;;y++)for(let x=ab;x+q.w<=c;x++){const n={...q,x,y};if(!L.some(d=>kachStoss(n,d)))return n;}}
/* Wo liegt was? Gemerktes zuerst. Was noch keinen Platz hat, kommt an die erste freie Stelle. */
function kachLage(T,c,hoch){
  const st=(db.set.kach||{})[c],rang=c===12?['plan','uhr','stunde','termine','wissen']:c===8?['uhr','stunde','plan']:['stunde','uhr','plan'],nr=k=>k==='name'?-1:rang.includes(k)?rang.indexOf(k):9,neu_=c===12&&!st&&T.includes('plan');/* noch nichts angepasst: links der Stundenplan, rechts daneben die kleinen Kacheln */
  const D=kachRutsch(T.filter(k=>st&&st[k]).map(k=>{const[x,y,w,h_]=st[k];return{k,x:Math.min(x,c-w),y,w,h:h_};}));
  for(const k of T.filter(k=>!st||!st[k]).sort((a,b)=>nr(a)-nr(b))){const d=kachArt(k),w=d[c===12?0:c===8?1:2];D.push(kachPlatz(D,{k,w,h:c>4&&d[3]||hoch(k,w)},c,neu_&&nr(k)>0&&nr(k)<9?7:0));}
  /* Der Stundenplan geht so weit nach unten wie die Kacheln rechts daneben */
  if(neu_){const pl=D.find(q=>q.k==='plan');const u=Math.max(0,...D.filter(q=>q.x>=pl.w&&rang.includes(q.k)).map(q=>q.y+q.h))-pl.y;if(u>pl.h&&u<=pl.h+4){pl.h=u;return kachRutsch(D);}}
  return D;
}
/* Schrift so groß wie möglich, damit eine größere Kachel auch besser zu lesen ist. Passt der Inhalt gar nicht, lässt er sich in der Kachel schieben. */
function kachPassen(el,hoechstens){
  if(el.dataset.k==='bild')return 1;
  const r=el.querySelector('.kr'),i=r.firstChild,wo=i.querySelector('.woche'),zellen=wo?[...wo.querySelectorAll('td button')]:[],eng=[...i.querySelectorAll('.kurz,.kzeit,.eng')],li=i.querySelector('.bliste,.aufl,.htl,.thl'),drin=()=>{const a=i.getBoundingClientRect(),b=r.getBoundingClientRect();return a.bottom<=b.bottom+1&&a.top>=b.top-1;},passt=()=>r.scrollHeight<=r.clientHeight+1&&r.scrollWidth<=r.clientWidth+1&&drin()&&eng.every(b=>b.scrollWidth<=b.clientWidth+1),ok=z=>{i.style.zoom=z/10;return passt()&&(z<=10||zellen.every(b=>b.scrollWidth<=b.clientWidth+1));};
  r.classList.remove('rollt','knapp');for(const b of i.querySelectorAll('.ueber'))b.classList.remove('ueber');for(const b of i.querySelectorAll('.mehrz'))b.remove();if(wo)wo.style.removeProperty('--zh');let a=8,b=Math.round(10*(hoechstens||kachArt(el.dataset.k)[6]));if(!ok(S.k.fest&&!/^k:/.test(el.dataset.k)?9:S.k.fest?6:8)&&i.querySelector('.wenig'))r.classList.add('knapp');if(!ok(8)){if(S.k.fest){for(const z of[7,6])if(ok(z))return z/10;if(/^k:/.test(el.dataset.k)||['name','uhr','stopp','wetter','ferien'].includes(el.dataset.k))return ok(5),.5;/* Listen: was nicht mehr passt, steht als Zahl darunter */if(li){const L=[...li.children],h0=h('p',{class:'bhin mehrz'});li.after(h0);for(let n=L.length-1;n>0;n--){L[n].classList.add('ueber');h0.textContent='und '+(L.length-n)+' weitere';if(ok(7))return .7;}for(const b of L)b.classList.remove('ueber');h0.remove();}/* Ganz sehen geht vor groß */for(const z of[5,4.5,4,3.5,3])if(ok(z))return z/10;}i.style.zoom=S.k.fest?.75:.9;r.classList.add('rollt');return .9;}
  while(a<b){const m=(a+b+1)>>1;if(ok(m))a=m;else b=m-1;}i.style.zoom=a/10;
  if(wo){const n=wo.querySelectorAll('tbody tr').length,rest=(r.clientHeight-8-i.getBoundingClientRect().height)/(a/10)/n;if(rest>1){wo.style.setProperty('--zh',Math.min(90,37+Math.floor(rest))+'px');if(!passt())wo.style.removeProperty('--zh');}}
  return a/10;
}
const kachHin=(el,q)=>{const{sx,sy}=S.k,g=kluft();el.style.left=q.x*sx+'px';el.style.top=q.y*sy+'px';el.style.width=q.w*sx-g+'px';el.style.height=q.h*sy-g+'px';};
function kachLegen(ausser){for(const q of S.kL)if(q.k!==ausser){const el=kachEl(q.k);if(el)kachHin(el,q);}if(S.k.fest)return;const H=Math.max(0,...S.kL.map(q=>q.y+q.h))*S.k.sy-kluft(),f=$('#start .kfeld');f.style.height=(KZ?Math.max(H,f.offsetHeight):H)+'px';}
function kachZeigen(){
  const f=$('#start .kfeld');if(!f||!f.clientWidth)return;
  if($('#start').classList.contains('fest')){
    const B=f.clientWidth,A=f.clientHeight,hoch=$('#start').clientHeight>$('#start').clientWidth,c=hoch?16:24,T=[...f.children].map(e=>e.dataset.k),R=festLage(T,hoch,A);S.k={fest:hoch?'h':'q',c,z:R.z,b:B,a:A,sx:(B+14)/c,sy:(A+14)/R.z};S.kL=R.L;S.weg=R.weg||[];for(const e of f.children)e.hidden=S.weg.includes(e.dataset.k);f.style.setProperty('--sx',S.k.sx+'px');f.style.setProperty('--sy',S.k.sy+'px');if(!S.nurK&&!(db.set.dseite&&db.set.dseite[S.k.fest]))festAusgleich();kachLegen();for(const q of S.kL)kachEl(q.k).classList.toggle('klein',q.w*S.k.sx<215);return kachSchrift();}
  S.k=null;const B=f.clientWidth,c=B>=900?12:B>=560?8:4,sx=(B+20)/c,sy=c===12?clamp(sx*.62,54,78):60,E=[...f.children],hoch=(k,w)=>{const el=E.find(e=>e.dataset.k===k);el.style.width=w*sx-20+'px';el.classList.add('mess');const H=el.offsetHeight;el.classList.remove('mess');return Math.ceil((H+20)/sy);};
  S.k={c,sx,sy,b:B,a:f.clientHeight};S.kL=kachLage(E.map(e=>e.dataset.k),c,hoch);kachLegen();kachSchrift();
}
/* Wer viel Text hat, bekommt in seiner Spalte mehr Höhe, wer wenig hat, gibt etwas ab */
function festAusgleich(){
  const Sp=new Map();for(const q of S.kL)if(FRANG.includes(q.k)&&q.k!=='plan'){const k=q.x+'|'+q.w;Sp.set(k,[...(Sp.get(k)||[]),q]);}
  for(const L of Sp.values()){if(L.length<2)continue;L.sort((a,b)=>a.y-b.y);const y0=L[0].y,H=L.reduce((s,q)=>s+q.h,0),b=L.map(q=>{const el=kachEl(q.k);el.style.width=q.w*S.k.sx-14+'px';el.classList.add('mess');const v=el.offsetHeight;el.classList.remove('mess');return clamp((v*.92+14)/S.k.sy,3,H);}),B=b.reduce((s,v)=>s+v,0);
    /* reicht der Platz, wird der Rest gleichmäßig verteilt, sonst geben alle im selben Verhältnis ab */
    let y=y0;L.forEach((q,i)=>{const m=B<=H?b[i]+(H-B)*b[i]/B:b[i]*H/B;q.y=rd3(y);q.h=rd3(i===L.length-1?y0+H-y:m);y=q.y+q.h;});}
}
function kachSchrift(){
  /* Gleich große Klassenkarten bekommen dieselbe Schriftgröße */
  const G={};for(const q of S.kL){const z=kachPassen(kachEl(q.k));if(q.k.startsWith('k:')){const g=S.k.fest?'alle':q.w+'x'+q.h;(G[g]=G[g]||[]).push([q.k,z]);}}
  for(const g of Object.values(G)){const m=Math.min(...g.map(x=>x[1]));for(const[k,z]of g)if(z>m)kachPassen(kachEl(k),m);}
}
/* ----- Anordnen: am Griff verschieben, an der Ecke größer ziehen ----- */
function anordnen(an){clearTimeout(S.kt);S.anord=an;if(an)S.nurK=false;S.kundo=[];malStart();}
function anordLeiste(){
  const k=(t,fn,o={})=>h('button',{class:'btn '+(o.k||''),disabled:o.aus,on:{click:fn}},t),c=S.k&&S.k.c;
  const f=S.k&&S.k.fest,eig=f?!!(db.set.dseite&&db.set.dseite[f]):!!(db.set.kach&&db.set.kach[c]);
  return h('div',{class:'anl'},h('p',{},$('#start').classList.contains('fest')?'Zieh ein Fenster dorthin, wo du es haben willst. Das Schloss hält es fest.':'Oben am Griff verschiebst du eine Kachel. Am blauen Punkt ziehst du sie größer oder kleiner.'),k('Selbst ausrichten',()=>{
    if(f&&S.kL.some(q=>q.k!=='name'&&fixiert(q.k))){const M=festUm(S.kL,f==='h',S.k.c,f==='h'?36:24);if(!M)return toast('Um das Fixierte herum passt nicht alles. Löse eins davon.');S.kL=M;kachMerken();return malStart();}
    kachVorher();const F=f?'dseite':'kach',A={...db.set[F]};delete A[f||c];if(Object.keys(A).length)db.set[F]=A;else delete db.set[F];save();malStart();},{aus:!eig}),k('Kacheln',mBausteine),k('Rückgängig',()=>{const a=S.kundo.pop();if(a!==undefined){for(const x of['kach','dseite','bau','fix'])if(a[x])db.set[x]=a[x];else delete db.set[x];db.set.nameLos=a.los;save();malStart();}},{aus:!(S.kundo||[]).length}),k('Fertig',()=>anordnen(false),{k:'strong'}));
}
function kachGriffe(k,name){
  const fest=$('#start').classList.contains('fest'),nm=k==='name',kc=k.startsWith('k:')?uVon(k):null,zu_=fest&&fixiert(k),x=!nm&&!!BAU[k],t=fest?name.replace(/^Klasse (?!\\d+$)/,''):name,knopf=(l,f,i)=>h('button',{class:'kx','aria-label':l,on:{click:f}},ic(i,19));
  const schloss=fest?knopf(zu_?t+' lösen, dann lässt es sich verschieben':t+' hier fixieren',()=>{
    /* Beim Fixieren die jetzigen Plätze merken, sonst ordnet sich die Seite weiter selbst */
    if(nm){kachVorher();db.set.nameLos=zu_;}else if(zu_){kachVorher();const F={...db.set.fix};delete F[k];db.set.fix=F;}else{kachMerken();db.set.fix={...db.set.fix,[k]:true};}save();malStart();},zu_?'schloss':'offen'):null;
  return[h('button',{class:'griff','aria-disabled':String(zu_),'aria-label':name+(zu_?', fixiert':': mit den Pfeiltasten verschieben, mit Umschalt und Pfeiltasten Größe ändern'),on:{keydown:e=>kachTaste(e,k)}},svg('<svg width="18" height="24" viewBox="0 0 18 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="2.400"/><circle cx="13" cy="5" r="2.400"/><circle cx="5" cy="12" r="2.400"/><circle cx="13" cy="12" r="2.400"/><circle cx="5" cy="19" r="2.400"/><circle cx="13" cy="19" r="2.400"/></svg>'),h('span',{},nm&&zu_?'Sitzplan, fixiert':t)),
    h('div',{class:'kxs'},schloss,kc?knopf('Symbol, Farbe und Gruppe von '+uName(kc.c,kc.f),()=>mKlKachel(kc.c,kc.f),'stift'):null,k.startsWith('g:')?knopf('Bündel '+name+' ändern',mBuendel,'stift'):null,x?knopf(name+' ausblenden',()=>{kachVorher();db.set.bau={...db.set.bau,[k]:false};save();malStart();},'zu'):null),
    zu_?null:h('div',{class:'eck'},svg('<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M11 16h5v-5M4.500 4.500l11 11"/></svg>'))];
}
const kachVorher=()=>{(S.kundo=S.kundo||[]).push({kach:db.set.kach&&clone(db.set.kach),dseite:db.set.dseite&&clone(db.set.dseite),los:db.set.nameLos,fix:db.set.fix&&clone(db.set.fix),bau:db.set.bau&&clone(db.set.bau)});if(S.kundo.length>30)S.kundo.shift();};
function kachMerken(){kachVorher();if(S.k.fest){const A={...(db.set.dseite||{})},B={...(A[S.k.fest]||{})};for(const k in B)if(k.startsWith('k:')&&!uVon(k))delete B[k];for(const q of S.kL)B[q.k]=[q.x,q.y,q.w,q.h];A[S.k.fest]=B;db.set.dseite=A;save();return;}const c=S.k.c,A={...(db.set.kach||{})},B={...(A[c]||{})};for(const k in B)if(k.startsWith('k:')&&!uVon(k))delete B[k];for(const q of S.kL)B[q.k]=[q.x,q.y,q.w,q.h];A[c]=B;db.set.kach=A;save();}
function kachTaste(e,k){
  const r={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],q=S.kL.find(q=>q.k===k),c=S.k.c,d=kachArt(k);if(!r||!q||KZ)return;e.preventDefault();const n={...q};
  if(S.k.fest){if(fixiert(k))return;const f=festArt(k);if(e.shiftKey){n.w=clamp(q.w+r[0],f[0],c-q.x);n.h=clamp(q.h+r[1],f[1],S.k.z-q.y);}else{n.x=clamp(q.x+r[0],0,c-q.w);n.y=clamp(q.y+r[1],0,S.k.z-q.h);}const M=festSetzen(S.kL,n,c,S.k.z,true)||festSetzen(S.kL,n,c,S.k.z,false);if(!M)return;S.kL=M;kachMerken();malStart();kachEl(k).querySelector('.griff').focus({preventScroll:true});return;}
  if(e.shiftKey){n.w=clamp(q.w+r[0],d[4],c-q.x);n.h=clamp(q.h+r[1],d[5],24);}else{n.x=clamp(q.x+r[0],0,c-q.w);if(r[1]){const t=S.kL.filter(o=>o.k!==k&&o.x<q.x+q.w&&q.x<o.x+o.w&&(r[1]>0?o.y>=q.y+q.h:o.y+o.h<=q.y)).sort((a,b)=>r[1]*(a.y-b.y))[0];if(!t)return;n.y=r[1]>0?t.y-q.h+Math.ceil(t.h/2):t.y;}}
  S.kL=!e.shiftKey&&kachTausch(S.kL,n,c,true)||kachSetzen(S.kL,n,e.shiftKey);kachMerken();malStart();const g=kachEl(k).querySelector('.griff');g.focus({preventScroll:true});g.scrollIntoView({block:'nearest'});
}
function kachRunter(e){
  const el=e.target.closest('.kach');if(!el||KZ||MODS.length||e.pointerType==='mouse'&&e.button>0)return;clearTimeout(S.kt);S.kx=[e.clientX,e.clientY];const k=el.dataset.k;
  if(!S.anord){if(!S.nurK)S.kt=setTimeout(()=>{if(S.start&&!S.anord&&!MODS.length)anordnen(true);},650);return;}/* Lange drücken öffnet das Anordnen */
  if(e.target.closest('.kx'))return;if(S.k.fest&&fixiert(k))return toast(k==='name'?'Der Name ist fixiert. Tipp auf das Schloss, um ihn zu lösen.':'Das ist fixiert. Tipp auf das Schloss, um es zu lösen.');const ecke=!!e.target.closest('.eck');
  if(S.k.fest||ecke||e.target.closest('.griff')||e.pointerType==='mouse')kachLos(k,ecke,e);else S.kt=setTimeout(()=>kachLos(k,false,e),220);/* Kurz wischen blättert, kurz halten nimmt die Kachel mit */
}
function kachLos(k,ecke,e){
  const el=kachEl(k),q=S.kL.find(q=>q.k===k),st=$('#start');if(!el||!q||!S.anord||KZ)return;const{sx,sy}=S.k;
  KZ={k,el,ecke,id:e.pointerId,x:S.kx[0],y:S.kx[1],cx:S.kx[0],cy:S.kx[1],roll:st.scrollTop,q,L:S.kL,key:[q.x,q.y,q.w,q.h].join(),ziel:h('div',{class:'kziel'})};
  try{st.setPointerCapture(e.pointerId);}catch(x){}el.classList.add('faehrt');st.classList.add('zieht');kachHin(KZ.ziel,q);el.before(KZ.ziel);
  const lauf=()=>{if(!KZ)return;const o=$('#start .anl').offsetHeight+50,u=innerHeight-70,v=KZ.cy<o?(KZ.cy-o)/6:KZ.cy>u?(KZ.cy-u)/6:0;if(v&&!S.k.fest&&(KZ.cx!==KZ.x||KZ.cy!==KZ.y)){const alt=st.scrollTop;st.scrollTop+=clamp(v,-10,10);if(st.scrollTop!==alt)kachZug();}requestAnimationFrame(lauf);};requestAnimationFrame(lauf);
}
function kachZug(){
  const z=KZ,{c,sx,sy}=S.k,d=kachArt(z.k),n={...z.q},dx=z.dx=z.cx-z.x,dy=z.dy=z.cy-z.y+$('#start').scrollTop-z.roll;
  if(S.k.fest){const m=festArt(z.k),Z_=S.k.z;
    if(z.ecke){const w=clamp(z.q.w*sx+dx,m[0]*sx,(c-n.x)*sx),h_=clamp(z.q.h*sy+dy,m[1]*sy,(Z_-n.y)*sy);n.w=Math.round(w/sx);n.h=Math.round(h_/sy);z.el.style.width=w-14+'px';z.el.style.height=h_-14+'px';}
    else{n.x=clamp(Math.round(z.q.x+dx/sx),0,c-n.w);n.y=clamp(Math.round(z.q.y+dy/sy),0,Z_-n.h);z.el.style.transform=`translate(${dx}px,${dy}px)`;}
    const key=[n.x,n.y,n.w,n.h].join();if(key===z.key)return;z.key=key;const M=key===[z.q.x,z.q.y,z.q.w,z.q.h].join()?z.L:festSetzen(z.L,n,c,Z_,z.ecke);if(!M)return;S.kL=M;kachLegen(z.k);kachHin(z.ziel,M.find(q=>q.k===z.k));if(z.ecke)kachPassen(z.el);return;}
  if(z.ecke){const w=clamp(z.q.w*sx+dx,d[4]*sx,(c-n.x)*sx),h_=clamp(z.q.h*sy+dy,d[5]*sy,24*sy);n.w=Math.round(w/sx);n.h=Math.round(h_/sy);z.el.style.width=w-20+'px';z.el.style.height=h_-20+'px';}
  else{n.x=clamp(Math.round(z.q.x+dx/sx),0,c-n.w);n.y=Math.max(0,Math.round(z.q.y+dy/sy));z.el.style.transform=`translate(${dx}px,${dy}px)`;}
  const key=[n.x,n.y,n.w,n.h].join();if(key===z.key)return;z.key=key;S.kL=!z.ecke&&kachTausch(z.L,n,c)||kachSetzen(z.L,n,z.ecke);kachLegen(z.k);kachHin(z.ziel,S.kL.find(q=>q.k===z.k));if(z.ecke)kachPassen(z.el);
}
function kachBewegt(e){
  if(KZ){if(e.pointerId!==KZ.id)return;KZ.cx=e.clientX;KZ.cy=e.clientY;kachZug();}
  else if(S.kt&&S.kx&&Math.hypot(e.clientX-S.kx[0],e.clientY-S.kx[1])>9){clearTimeout(S.kt);S.kt=0;}
}
function kachHoch(e){
  clearTimeout(S.kt);S.kt=0;const z=KZ;if(!z||e.pointerId!==z.id)return;const ab=e.type==='pointercancel',neu_=!ab&&JSON.stringify(kachSort(S.kL))!==JSON.stringify(kachSort(z.L));if(ab)S.kL=z.L;KZ=null;z.ziel.remove();$('#start').classList.remove('zieht');
  /* von der Fingerstelle sanft an den neuen Platz */
  if(z.el.style.transform){z.el.style.left=z.q.x*S.k.sx+z.dx+'px';z.el.style.top=z.q.y*S.k.sy+z.dy+'px';z.el.style.transform='';}z.el.offsetWidth;z.el.classList.remove('faehrt');
  if(neu_)kachMerken();kachLegen();setTimeout(()=>{if(S.start&&!KZ&&!MODS.length)malStart();},200);
}
/* ----- Unnützes Wissen zum Fach der jetzigen und der nächsten Stunde ----- */
const FACH={mathe:[/^(m|ma|mat|mathe.*)$/,'Mathe'],physik:[/^(ph|phy|physik.*)$/,'Physik'],nawi:[/^(nw|naw|nawi|naturwissenschaft.*|bi|bio|biologie)$/,'Nawi'],chemie:[/^(ch|che|chemie)$/,'Chemie'],info:[/^(mk|if|inf|info|informatik|medien.*|itg)$/,'Medien'],deutsch:[/^(d|de|deu|deutsch)$/,'Deutsch'],englisch:[/^(e|en|eng|englisch)$/,'Englisch'],geschichte:[/^(g|ge|ges|geschichte|gl|gesellschaftslehre)$/,'Geschichte'],erdkunde:[/^(ek|geo|erdkunde|geografie|geographie)$/,'Erdkunde'],sport:[/^(s|sp|spo|sport)$/,'Sport'],musik:[/^(mu|mus|musik)$/,'Musik'],kunst:[/^(k|ku|kun|bk|kunst)$/,'Kunst']};
const WISSEN={
  mathe:['Faltest du ein Blatt Papier 42-mal, reicht der Stapel theoretisch bis zum Mond.','111.111.111 mal 111.111.111 ergibt 12.345.678.987.654.321.','Schon bei 23 Leuten haben mit über 50 Prozent Wahrscheinlichkeit zwei am selben Tag Geburtstag.','Das Gleichheitszeichen gibt es seit 1557. Robert Recorde hatte es satt, immer „ist gleich“ auszuschreiben.','52 Spielkarten lassen sich auf mehr Arten mischen, als die Erde Atome hat.','Für die Null gibt es kein römisches Zahlzeichen.','Manche Zikaden schlüpfen nur alle 13 oder 17 Jahre. Beides sind Primzahlen.','Alle Zahlen beim Roulette ergeben zusammen 666.','Eine Pizza mit Radius z und Dicke a hat das Volumen Pi mal z mal z mal a.','1 + 3 + 5 + 7 = 16: Addierst du die ersten ungeraden Zahlen, kommt immer eine Quadratzahl heraus.','Der klassische Fußball besteht aus 12 Fünfecken und 20 Sechsecken.','Eine Million Sekunden sind knapp 12 Tage, eine Milliarde Sekunden fast 32 Jahre.','Bienen bauen Sechsecke, weil sie so bei gleicher Fläche am wenigsten Wachs brauchen.'],
  physik:['Ein Blitz ist rund fünfmal so heiß wie die Oberfläche der Sonne.','Das Sonnenlicht ist gut acht Minuten alt, wenn es bei uns ankommt.','Auf dem Mond wiegst du nur ein Sechstel.','Auf der Venus dauert eine Drehung um sich selbst länger als ein ganzes Venusjahr.','Der Eiffelturm ist im Sommer bis zu 15 Zentimeter höher als im Winter.','Schall ist in Wasser mehr als viermal so schnell wie in Luft.','Der Knall einer Peitsche ist ein kleiner Überschallknall.','Ein Teelöffel Neutronenstern würde mehr als eine Milliarde Tonnen wiegen.','Astronauten schweben nicht, weil oben keine Schwerkraft ist. Sie fallen ständig um die Erde herum.','Der Mond entfernt sich jedes Jahr um knapp 4 Zentimeter von uns.','Man kann hören, ob heißes oder kaltes Wasser eingegossen wird.','Im Weltall ist es still: Ohne Luft trägt nichts den Schall.'],
  nawi:['Ein Oktopus hat drei Herzen und blaues Blut.','Botanisch ist die Banane eine Beere, die Erdbeere aber nicht.','Wombats machen würfelförmige Häufchen.','Seeotter halten beim Schlafen manchmal Pfötchen, damit sie nicht auseinandertreiben.','Eine Giraffe hat genauso viele Halswirbel wie du: sieben.','Unter dem weißen Fell haben Eisbären schwarze Haut.','Flamingos sind nur rosa, weil ihr Futter Farbstoffe enthält.','Schmetterlinge schmecken mit den Füßen.','Babys haben mehr Knochen als Erwachsene, viele wachsen erst später zusammen.','Bananen sind ein winziges bisschen radioaktiv. Schuld ist das Kalium, und es ist harmlos.','Orang-Utans bauen sich fast jeden Abend ein neues Schlafnest.'],
  chemie:['Ein Diamant besteht aus demselben Stoff wie eine Bleistiftmine: Kohlenstoff.','Quecksilber ist das einzige Metall, das bei Zimmertemperatur flüssig ist.','Helium wurde erst auf der Sonne entdeckt und dann auf der Erde.','Das Feuerzeug wurde vor dem Streichholz erfunden.','Gut verschlossener Honig hält sich praktisch ewig.'],
  info:['Die erste Computermaus war aus Holz.','1947 klebte im Computer Mark II eine echte Motte. Der „Bug“ wurde ins Protokoll geheftet.','Das @ kam 1971 in die E-Mail, weil es sonst kaum jemand brauchte.','Die erste Webcam filmte eine Kaffeemaschine in Cambridge.','„123456“ gehört seit Jahren zu den häufigsten Passwörtern der Welt.'],
  deutsch:['„Reliefpfeiler“ liest sich rückwärts genauso.','Das ß gibt es erst seit 2017 offiziell als Großbuchstaben.','Der erste Duden hatte rund 27.000 Stichwörter, heute sind es etwa 150.000.','Auf „Mensch“ findet kaum jemand einen sauberen Reim.'],
  englisch:['„The quick brown fox jumps over the lazy dog“ enthält alle 26 Buchstaben.','„Handy“ ist auf Englisch kein Telefon, sondern praktisch.','Shakespeare hat seinen eigenen Namen in mehreren Schreibweisen unterschrieben.','„Set“ gehört zu den englischen Wörtern mit den meisten Bedeutungen.'],
  geschichte:['Kleopatra lebte näher an der Mondlandung als am Bau der großen Pyramide.','Die Universität Oxford ist älter als das Reich der Azteken.','Der kürzeste Krieg dauerte keine Stunde: 1896 zwischen Großbritannien und Sansibar.','Im alten Rom wurde Wäsche mit Urin gewaschen.'],
  erdkunde:['Russland hat elf Zeitzonen, Frankreich mit seinen Überseegebieten sogar zwölf.','In Kanada liegen mehr Seen als in jedem anderen Land.','Istanbul liegt auf zwei Kontinenten.','Der ganze Vatikan ist nur so groß wie rund 60 Fußballfelder.','Der Mount Everest wächst jedes Jahr um ein paar Millimeter.'],
  sport:['Ein Golfball hat meistens zwischen 300 und 500 Dellen.','Beim ersten Basketballspiel 1891 hingen Pfirsichkörbe an der Wand.','Tauziehen war von 1900 bis 1920 olympisch.'],
  musik:['Als Beethoven seine neunte Sinfonie schrieb, war er fast taub.','Ein Klavier hat 88 Tasten, aber rund 230 Saiten.','Mozart schrieb seine ersten Stücke mit etwa fünf Jahren.'],
  kunst:['Die Mona Lisa hat keine sichtbaren Augenbrauen.','Die Mona Lisa ist nur 77 mal 53 Zentimeter groß.','Van Gogh verkaufte zu Lebzeiten nur wenige Bilder.'],
  alles:['Das Wort „Schule“ kommt vom griechischen Wort für freie Zeit.','Der Bleistift heißt so, weil man Graphit früher für Blei hielt.','Mit einem einzigen Bleistift kann man theoretisch eine rund 50 Kilometer lange Linie ziehen.','Orang-Utan heißt auf Malaiisch „Waldmensch“.']};
/* Das Fach steht an der Stunde (vom Import), sonst an der Klasse, sonst vielleicht in ihrem Namen */
const fachText=l=>{const c=cls(l.c);return(l.f||c&&c.fach||'').trim();},fachKurz=l=>{const t=fachText(l),c=cls(l.c);return t&&t.length<=12&&!(c&&nrm(c.name).includes(nrm(t)))?t:'';};
function fachArt(l){const c=cls(l.c);for(const w of[...fachText(l).split(/[\s_.,/-]+/),...(c?c.name.split(/[\s_.,/-]+/):[])]){const k=nrm(w);for(const a in FACH)if(k.length>(l.f?0:1)&&FACH[a][0].test(k))return a;}return'alles';}
function wissen(l,neuer){const a=fachArt(l),L=WISSEN[a],W=S.wissen=S.wissen||{},k=today()+l.c+l.p;if(W[k]===undefined||neuer){let i;do i=Math.random()*L.length|0;while(L.length>1&&(i===W[k]||W[k]===undefined&&Object.entries(W).some(([q,v])=>v===i&&q!==k)&&Math.random()<.9));W[k]=i;}return{a,t:L[W[k]%L.length]};}
/* Gerade laufende Stunde laut Plan */
function jetztLauf(){const n=now(),m=n.getHours()*60+n.getMinutes();return schulfrei(today())?null:tagStunden(n.getDay()).find(q=>min(q.von)<=m&&m<min(q.bis))||null;}
function wissenKarten(neu){const l=jetztLauf(),x=naechsteAlle();return[l?['Für jetzt, ',l]:null,x?[l?'Für danach, ':'Für die nächste Stunde, ',x]:null].filter(Boolean).filter((q,i,A)=>!i||fachArt(q[1])!=='alles'||fachArt(A[0][1])!=='alles').map(([t,q])=>{const w=wissen(q);return h('button',{class:'wis','aria-label':'Unnützes Wissen, antippen zeigt ein anderes',on:{click:()=>{wissen(q,true);neu();}}},h('small',{},t+cls(q.c).name+(FACH[w.a]?' '+FACH[w.a][1]:'')),h('span',{},w.t));});}
/* ----- Bausteine des Startbildschirms. Jeder lässt sich abschalten. ----- */
const BAU={uhr:['Uhr und Datum','uhr'],stunde:['Jetzt und nächste Stunde','hut'],plan:['Mein Stundenplan','tisch'],termine:['Tests und Hausaufgaben','stift'],stopp:['Zeit bis zur Pause','uhr','ein Ring, der leer läuft, eine Doppelstunde bis zu ihrem Ende'],themen:['Themen der Woche','hut'],wissen:['Unnützes Wissen zum Fach','info'],spruch:['Begrüßung und Spruch','info','passend zum Tag'],wetter:['Wetter','info','Temperatur und die nächsten Tage, braucht Internet'],kalender:['Kalender','liste','Monat mit deinen Terminen und Tests'],aufgaben:['Aufgaben','stift','deine Liste zum Abhaken'],ferien:['Bis zu den Ferien','uhr','zählt die Tage und Schultage'],zitat:['Zitat des Tages','info','aus Büchern und Briefen'],bild:['Schönes Bild','bild','jeden Tag eine andere Landschaft, von der App gemalt']};
const BAUZ=['themen','wissen','spruch','wetter','kalender','aufgaben','ferien','zitat','bild'];
/* Kacheln, die sich einzeln neu laden lassen */
const NEUL={
  wissen(){for(const l of[jetztLauf(),naechsteAlle(),...(db.classes.filter(c=>!c.alt).slice(0,1).map(c=>({c:c.id,p:0})))])if(l)wissen(l,true);},
  spruch(){neuerSpruch();},zitat(){S.zit=(S.zit||0)+1;},bild(){db.set.bildN=(db.set.bildN||0)+1;save();},wetter(){if(!db.set.wetter)return mWetter();if(db.set.wetter.w)db.set.wetter.w.am=0;S.wf=0;wetterHolen();}};
function neuLaden(k,e){const b=e.currentTarget.querySelector('svg');NEUL[k]();if(MODS.length)return;const dreh=()=>{const q=$('#start .bauneu[data-n="'+k+'"] svg')||b,el=kachEl(k);if(ruhig.matches)return;q.animate([{transform:'none'},{transform:'rotate(360deg)'}],{duration:520,easing:'cubic-bezier(.3,.1,.2,1)'});if(el&&el.querySelector('.ki'))el.querySelector('.ki').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'});};malStart();dreh();}
/* erst da, wenn man sie einschaltet */
const bauAn=k=>{const v=(db.set.bau||{})[k];return BAUZ.includes(k)?v===true:v!==false;};
function mBausteine(){
  const zeile=([k,[t,,x]])=>h('button',{class:'li tap bauz',role:'switch','aria-checked':String(bauAn(k)),on:{click:()=>{if(S.anord)kachVorher();const an=!bauAn(k);S.neuK=an?k:null;db.set.bau={...db.set.bau,[k]:an};save();neu();}}},h('span',{class:'sw2'}),h('div',{class:'g'},h('b',{},t),['stunde','plan','termine','heute','stopp'].includes(k)&&!Object.keys(db.tt.cells).length?h('small',{},'erscheint, sobald ein Stundenplan da ist'):k==='themen'&&!hatThemen()?h('small',{},'erscheint, sobald Themen eingetragen oder importiert sind'):x?h('small',{},x):null,bauAn(k)&&(S.weg||[]).includes(k)?h('small',{},h('b',{},'Gerade kein Platz auf der Seite')):null)),L=Object.entries(BAU);
  fenster('Kacheln im Dashboard',()=>[h('h3',{style:'margin-top:0'},'Kacheln'),h('div',{class:'bauw'},L.filter(q=>!BAUZ.includes(q[0])).map(zeile)),h('h3',{},'Weitere Kacheln'),h('div',{class:'bauw'},L.filter(q=>BAUZ.includes(q[0])).map(zeile)),
    h('h3',{},'Raster im Stundenplan'),h('div',{class:'row'},[[true,'An'],[false,'Aus']].map(([w,t])=>h('button',{class:'btn small','aria-pressed':String((db.set.planRaster!==false)===w),on:{click:()=>{db.set.planRaster=w;save();neu();}}},t))),
    h('div',{class:'row',style:'margin-top:16px'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'))],{w:760,zu:()=>{if(!S.start)return;const k=S.neuK;S.neuK=null;malStart();const el=k&&kachEl(k);if(!el)return;
      /* Auf der festen Seite ist irgendwann alles belegt */
      if(S.k.fest&&S.weg.length){db.set.bau={...db.set.bau,[k]:false};save();malStart();return toast('„'+BAU[k][0]+'“ passt nicht mehr auf die Seite. Blende zuerst etwas anderes aus.');}
      if(!S.k.fest)el.scrollIntoView({block:'center'});el.classList.add('neu');}});
}
/* Jede gibt [Überschrift, Inhalt …] zurück */
const tageBis=(a,b)=>Math.round((dOf(b)-dOf(a))/864e5),tagWort=iso=>{const n=tageBis(today(),iso);return n===0?'Heute':n===1?'Morgen':n===-1?'Gestern':dKurz(iso);};
/* Was läuft gerade und wie lange noch? Eine Doppelstunde zählt bis zu ihrem Ende. Liegt mittendrin eine Pause, zählt sie bis zur Pause. */
function stoppStand(){
  const n=now(),s=n.getHours()*3600+n.getMinutes()*60+n.getSeconds(),L=schulfrei(today())?[]:tagStunden(n.getDay()),B=[];
  for(const l of L){let b=null;for(let p=l.p;p<=l.p1;p++){const q=db.tt.per[p];if(b&&min(q.from)<=min(b.bis)+1){b.bis=q.to;b.n++;}else B.push(b={l,von:q.from,bis:q.to,n:1});}}
  const i=B.findIndex(b=>s<min(b.bis)*60),b=B[i],ort=l=>[cls(l.c).name,(room(l.r)||{}).name].filter(Boolean).join(', ');if(!b){const x=naechsteAlle();return{art:'aus',x};}
  if(s>=min(b.von)*60){const d=B[i+1];return{art:'lauf',k:'l'+i,rest:min(b.bis)*60-s,ganz:(min(b.bis)-min(b.von))*60,t:!d?'bis Feierabend':min(d.von)<=min(b.bis)+1?', dann '+cls(d.l.c).name:'bis zur Pause',u:cls(b.l.c).name+', '+(b.n===1?'Einzelstunde':b.n===2?'Doppelstunde':b.n+' Stunden')+' bis '+uhrz(b.bis)};}
  const v=B[i-1],ab=v?min(v.bis):null,frei=min(b.von)-(ab===null?min(b.von):ab);return{art:'pause',k:'p'+i,rest:min(b.von)*60-s,ganz:v?frei*60:0,t:!v?'bis zur ersten Stunde':frei>=40?'frei':'Pause',u:'Um '+uhrz(b.von)+': '+ort(b.l)};
}
/* Minuten, in der letzten Minute Sekunden, über 99 Minuten Stunden */
const stoppZahl=r=>{const m=Math.ceil(r/60);return r<60?[r,r===1?'Sekunde':'Sekunden']:m>99?[(m/60|0)+':'+pad(m%60),'Stunden']:[m,'Minuten'];};
function stoppTick(){
  if(!S.start||KZ||S.anord||MODS.length||document.hidden)return;const el=$('#start .stopp');if(!el)return;const z=stoppStand();if((z.k||'aus')!==el.dataset.k)return malStart();if(z.art==='aus')return;
  const[a,b]=stoppZahl(z.rest),B=el.querySelector('b'),T=a+b;if(el.dataset.t===T)return;el.dataset.t=T;const kurz=B.textContent.length!==String(a).length;B.textContent=a;el.querySelector('span').textContent=b+(z.t[0]===','?'':' ')+z.t;const r=el.querySelector('.ringz');if(r&&z.ganz)r.setAttribute('stroke-dasharray',(z.rest/z.ganz*100).toFixed(1)+' 100');el.classList.toggle('knapp5',z.art==='lauf'&&z.rest<=300);el.classList.toggle('halb',!!z.ganz&&z.rest<z.ganz/2);if(kurz)kachPassen(el.closest('.kach'));
}
const KNEU={
  stopp(){
    const z=stoppStand();if(z.art==='aus')return[null,h('div',{class:'stopp aus','data-k':'aus'},h('span',{},'Kein Unterricht mehr'),z.x?h('small',{class:'wenig'},'Weiter geht es '+(z.x.d===1?'morgen':'am '+dKurz(z.x.iso))+' um '+uhrz(z.x.von)):null)];
    const[a,b]=stoppZahl(z.rest);return[null,h('div',{class:'stopp '+z.art+(z.art==='lauf'&&z.rest<=300?' knapp5':'')+(z.ganz&&z.rest<z.ganz/2?' halb':''),'data-k':z.k,'data-t':a+b},h('div',{class:'sring'},svg('<svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle class="ringb" cx="60" cy="60" r="52" stroke-width="14"/>'+(z.ganz?'<circle class="ringz" cx="60" cy="60" r="52" stroke-width="14" pathLength="100" stroke-dasharray="'+(z.rest/z.ganz*100).toFixed(1)+' 100" stroke-linecap="round" transform="rotate(-90 60 60)"/>':'')+'</svg>'),h('b',{},a)),h('span',{},b+(z.t[0]===','?'':' ')+z.t),h('small',{class:'wenig'},z.u))];
  },
  foto(){
    const L=S.sf||[];if(!L.length)return['Fotos',h('p',{class:'bhin'},'Zeig hier eigene Bilder vom Gerät.'),h('button',{class:'btn small',on:{click:mFotos}},'Fotos wählen')];
    const i=(tageBis('2026-01-01',today())+(S.fot||0))%L.length;return[null,h('button',{class:'fbild'+(db.set.fotoGanz?' ganz':''),'aria-label':L.length>1?'Foto '+(i+1)+' von '+L.length+', antippen zeigt das nächste':'Fotos bearbeiten',on:{click:()=>{if(L.length>1){S.fot=(S.fot||0)+1;malStart();}else mFotos();}}},h('img',{src:L[i].b,alt:'',draggable:'false'})),L.length>1?h('button',{class:'fstift','aria-label':'Fotos bearbeiten',on:{click:mFotos}},ic('stift',18)):null];
  },
  heute(){
    const n=now(),m=n.getHours()*60+n.getMinutes(),t=today();let L=schulfrei(t)?[]:tagStunden(n.getDay()),iso=t;if(!L.length||m>=min(L[L.length-1].bis)){const x=naechsteAlle();if(!x)return null;iso=x.iso;L=tagStunden(dOf(iso).getDay());}
    return[iso===t?'Heute':iso===tagPlus(t,1)?'Morgen':TAGL[dOf(iso).getDay()]+', '+dOf(iso).getDate()+'. '+MON[dOf(iso).getMonth()],h('div',{class:'htl'},L.map(l=>{const vorbei=iso===t&&m>=min(l.bis),lauf=iso===t&&!vorbei&&m>=min(l.von),E=termineVon(iso,l).filter(ohneThema),T=themaVon(iso,l);
      return h('button',{class:vorbei?'alt':lauf?'lauf':'',on:{click:()=>{startZu();waehle(l.c,room(l.r)?l.r:null,true,fachVon(l));}}},h('i',{style:'background:'+klFarbe(l.c,fachVon(l))}),h('span',{},l.von.replace(/^0/,'')),h('div',{},h('b',{},cls(l.c).name),' ',[fachKurz(l),(room(l.r)||{}).name].filter(Boolean).join(', '),T?h('small',{class:'wenig'},T):null),h('em',{},lauf?h('u',{},'Jetzt'):null,E.map(q=>h('i',{class:'m'+q.art},TART[q.art][0]))));}))];
  },
  wetter(){
    const o=db.set.wetter;if(!o)return['Wetter',h('p',{class:'bhin'},'Für welchen Ort?'),h('button',{class:'btn small',on:{click:mWetter}},'Ort wählen')];
    wetterHolen();const w=o.w;if(!w)return[null,h('button',{class:'wort',on:{click:mWetter}},o.n),h('p',{class:'bhin'},S.wf?'Gerade kommt kein Wetter an. Dafür braucht die App Internet.':'Das Wetter wird geladen …')];
    const T=w.t.filter(q=>q.d>=today()),h0=T[0]&&T[0].d===today()?T[0]:null,alt=Date.now()-w.am>5400e3;
    return[null,h('div',{class:'wnow'},wBild(w.c,w.tag),h('div',{},h('b',{},w.g+'°'),h('span',{},wetterText(w.c))),h('div',{class:'wrechts'},h('button',{class:'wort',on:{click:mWetter}},o.n),h0?h('span',{class:'wenig'},h0.a+'° bis '+h0.b+'°'):null,h0?h('span',{class:'wenig'},'Regen '+h0.r+' %'):null)),
      h('div',{class:'wtage wenig'},T.filter(q=>q!==h0).slice(0,3).map(q=>h('div',{},h('b',{},TAGE[dOf(q.d).getDay()]),wBild(q.c,1),h('span',{},q.b+'°'),h('small',{},q.a+'°')))),
      h('p',{class:'wq'},alt?'Stand '+(isoOf(new Date(w.am))===today()?'':dKurz(isoOf(new Date(w.am)))+' ')+new Date(w.am).getHours()+':'+pad(new Date(w.am).getMinutes())+'. ':'',h('a',{href:'https://open-meteo.com/',target:'_blank',rel:'noopener'},'Wetterdaten: Open-Meteo.com'))];
  },
  kalender(){
    const t=today(),e=S.kmo||t.slice(0,8)+'01',d1=dOf(e),vor=(d1.getDay()+6)%7,n=new Date(d1.getFullYear(),d1.getMonth()+1,0).getDate(),geh=r=>()=>{const x=dOf(e);x.setMonth(x.getMonth()+r);S.kmo=isoOf(x);malStart();},A=kalAlle(),
      Z=Array.from({length:vor+n},(_,i)=>{if(i<vor)return h('span',{});const iso=tagPlus(e,i-vor),D=A.filter(q=>q.d===iso),f=schulfrei(iso);return h('button',{class:(iso===t?'heute ':'')+(f||(i%7>4)?'frei':''),'aria-label':dLang(iso)+(f?', '+f:'')+(D.length?', '+mehr(D.length,'Eintrag','Einträge'):''),on:{click:()=>mTermin(iso)}},i-vor+1,D.length?h('i',{class:D.some(q=>q.test)?'mt':''}):null);}),
      K=A.filter(q=>q.d>=t).slice(0,6);
    return[null,h('div',{class:'kalw'},h('div',{class:'kalm'},h('div',{class:'kalk'},h('button',{'aria-label':'Monat davor',on:{click:geh(-1)}},'‹'),h('b',{},MON[d1.getMonth()]+' '+d1.getFullYear()),h('button',{'aria-label':'Monat danach',on:{click:geh(1)}},'›')),h('div',{class:'kalg'},['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>h('small',{},x)),Z)),
      h('div',{class:'kall wenig'},K.length?K.map(q=>h('button',{on:{click:()=>mTermin(q.d)}},h('b',{},tagWort(q.d)+(q.z?', '+q.z.replace(/^0/,''):'')),h('span',{},q.t))):h('p',{class:'bhin'},'Tipp auf einen Tag, um einen Termin einzutragen.')))];
  },
  aufgaben(){
    const t=today(),L=(db.aufg||[]).filter(a=>!a.ok||a.ok===t).sort((a,b)=>!!a.ok-!!b.ok||((a.d||'9')<(b.d||'9')?-1:(a.d||'9')>(b.d||'9')?1:0));
    return['Aufgaben',h('div',{class:'aufl'},L.map(a=>h('button',{role:'checkbox','aria-checked':String(!!a.ok),on:{click:()=>{if(a.ok)delete a.ok;else a.ok=t;save();malStart();}}},h('i',{},a.ok?ic('da',16):null),h('span',{},a.t),a.d&&!a.ok?h('small',{class:a.d<t?'spaet':''},tagWort(a.d)):null)),L.length?null:h('p',{class:'bhin'},'Nichts zu tun.')),h('button',{class:'aufn',on:{click:mAufgabe}},ic('plus',18),'Aufgabe')];
  },
  ferien(){
    const t=today(),f=inFerien(t),e=f?db.epochs.filter(q=>q.from>t).sort((a,b)=>a.from<b.from?-1:1)[0]:db.epochs.find(q=>q.from<=t&&t<=q.to);if(!e)return['Bis zu den Ferien',h('p',{class:'bhin'},'Unter „Stundenplan und Epochen“ stehen keine kommenden Ferien.')];
    const z=(n,a,b)=>[null,h('b',{class:'fzahl'},n),h('span',{class:'ftext'},a),b?h('small',{class:'wenig'},b):null];
    if(f){const n=tageBis(t,e.from);return z(n,n===1?'Tag Ferien noch':'Tage Ferien noch','Weiter geht es am '+dLang(e.from).replace(/ \d{4}$/,''));}
    const n=tageBis(t,e.to)+1,m=/bis\s+(\S+)/.exec(e.name||''),w=m&&{Weihnachten:'Weihnachtsferien',Ostern:'Osterferien',Herbst:'Herbstferien',Sommer:'Sommerferien',Winter:'Winterferien',Pfingsten:'Pfingstferien'}[m[1]]||'Ferien';let s_=0;for(let i=0;i<n;i++){const x=tagPlus(t,i);if(dOf(x).getDay()%6&&!feiertag(x))s_++;}
    return z(n,(n===1?'Tag':'Tage')+' bis zu den '+w,mehr(s_,'Schultag','Schultage')+' mit heute, der letzte ist '+dLang(e.to).replace(/ \d{4}$/,''));
  },
  bild(){const n=tageBis('2026-01-01',today())+(db.set.bildN||0);return[null,h('button',{class:'lbk','aria-label':landName(n)+'. Antippen zeigt das nächste Bild.',on:{click:()=>{NEUL.bild();malStart();}}},landBild(n),h('span',{},landName(n)))];},
  zitat(){const[a,b]=ZITAT[(tageBis('2026-01-01',today())+(S.zit||0))%ZITAT.length];return[null,h('button',{'aria-label':a+' '+b+'. Antippen zeigt ein anderes.',on:{click:()=>{S.zit=(S.zit||0)+1;malStart();}}},h('b',{},'„'+a+'“'),h('small',{},b))];}
};
/* Nur Texte, deren Herkunft klar ist und die gemeinfrei sind */
const ZITAT=[['Es irrt der Mensch, solang er strebt.','Goethe, Faust I'],['Früh übt sich, was ein Meister werden will.','Schiller, Wilhelm Tell'],['Habe Mut, dich deines eigenen Verstandes zu bedienen!','Kant, Was ist Aufklärung?'],['Also lautet ein Beschluss: dass der Mensch was lernen muss.','Wilhelm Busch, Max und Moritz'],['Spät kommt Ihr, doch Ihr kommt!','Schiller, Die Piccolomini'],['Wenn ich weiter gesehen habe, dann weil ich auf den Schultern von Riesen stand.','Isaac Newton in einem Brief an Robert Hooke'],['Kein Mensch muss müssen.','Lessing, Nathan der Weise'],['Wer nichts weiß, muss alles glauben.','Marie von Ebner-Eschenbach, Aphorismen'],['Zwar weiß ich viel, doch möcht ich alles wissen.','Goethe, Faust I'],['Die Axt im Haus erspart den Zimmermann.','Schiller, Wilhelm Tell'],['Es ist nicht genug zu wissen, man muss auch anwenden.','Goethe, Wilhelm Meisters Wanderjahre'],['Dieses war der erste Streich, doch der zweite folgt sogleich.','Wilhelm Busch, Max und Moritz'],['Ich denke, also bin ich.','René Descartes'],['Nicht weil es schwer ist, wagen wir es nicht, sondern weil wir es nicht wagen, ist es schwer.','Seneca, Briefe an Lucilius'],['Da steh ich nun, ich armer Tor, und bin so klug als wie zuvor!','Goethe, Faust I'],['Die ich rief, die Geister, werd ich nun nicht los.','Goethe, Der Zauberlehrling'],['Die Uhr schlägt keinem Glücklichen.','Schiller, Die Piccolomini'],['Grau, teurer Freund, ist alle Theorie, und grün des Lebens goldner Baum.','Goethe, Faust I'],['Der Worte sind genug gewechselt, lasst mich auch endlich Taten sehn!','Goethe, Faust I'],['Mit dem Wissen wächst der Zweifel.','Goethe, Maximen und Reflexionen'],['Gebt mir einen festen Punkt, und ich bewege die Erde.','Archimedes, überliefert'],['Ich weiß, dass ich nichts weiß.','Sokrates, überliefert']];
/* ----- Eigene Fotos für den Startbildschirm. Sie liegen nur auf diesem Gerät und kommen nicht in die Sicherung, weil die im dienstlichen OneDrive landet. ----- */
const fotosMerken=()=>Store.put('kv','startfotos',S.sf).catch(()=>toast('Die Fotos konnten nicht gespeichert werden. Vielleicht ist der Speicher voll.'));
function fotoKlein(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const z=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.naturalWidth*z));c.height=Math.max(1,Math.round(i.naturalHeight*z));c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);const b=c.toDataURL('image/jpeg',.84);c.width=c.height=0;b.length>100?ok(b):no();};i.onerror=()=>{URL.revokeObjectURL(u);no();};i.src=u;});}
function mFotos(){
  let laeuft='';const dazu=async F=>{let n=0,voll=0;S.sf=S.sf||[];for(const f of F){if(S.sf.length>=20){voll++;continue;}laeuft='Lade Foto '+(++n)+' …';neu();try{S.sf.push({id:uid(),b:await fotoKlein(f)});}catch(e){toast('„'+f.name+'“ ließ sich nicht öffnen');}}laeuft=voll?'Mehr als 20 Fotos passen nicht hinein.':'';await fotosMerken();neu();};
  fenster('Fotos',()=>{const L=S.sf||[];return[h('p',{},'Wähl eins oder mehrere aus. Bei mehreren kommt jeden Tag ein anderes, ein Tipp aufs Foto zeigt das nächste.'),
    h('div',{class:'row'},h('button',{class:'btn strong',on:{click:()=>{const i=h('input',{type:'file',accept:'image/*',multiple:true,style:'display:none'});document.body.append(i);i.addEventListener('change',()=>{const F=[...i.files];i.remove();if(F.length)dazu(F);});i.click();}}},ic('plus',20),L.length?'Weitere Fotos':'Fotos wählen'),L.length?h('button',{class:'btn','aria-pressed':String(!!db.set.fotoGanz),on:{click:()=>{db.set.fotoGanz=!db.set.fotoGanz;save();neu();}}},'Ganzes Bild zeigen'):null),
    laeuft?h('p',{role:'status'},laeuft):null,L.length?h('div',{class:'fgal'},L.map((f,i)=>h('div',{},h('img',{src:f.b,alt:'Foto '+(i+1)}),h('button',{class:'x','aria-label':'Foto '+(i+1)+' entfernen',on:{click:()=>{S.sf=S.sf.filter(x=>x!==f);S.korb=[{id:uid(),t:+now(),art:'Foto',name:'Foto vom Startbildschirm',wo:'',bild:f},...(S.korb||[])];korbSichern();fotosMerken();neu();}}},ic('muell',18))))):null,
    h('p',{class:'leise'},'Die Fotos bleiben auf diesem Gerät und kommen nicht in die Sicherung. Zeigst du den Startbildschirm am Board, sieht die Klasse sie auch.'),h('div',{class:'row'},h('button',{class:'btn',on:{click:zu}},'Fertig'))];},{w:640});
}
/* ----- Kalender und Aufgaben ----- */
const kalAlle=()=>[...(db.kal||[]),...(db.termine||[]).filter(q=>q.art==='test'&&cls(q.c)).map(q=>({d:q.d,z:'',t:'Test '+cls(q.c).name+(q.t?': '+q.t:''),test:1}))].sort((a,b)=>a.d+(a.z||'')<b.d+(b.z||'')?-1:1);
function mTermin(iso){
  let d=iso,z='',t='';fenster('Termin',()=>{const L=kalAlle().filter(q=>q.d===d),i=h('input',{type:'text',lang:'de',value:t,placeholder:'Zum Beispiel: Fachkonferenz','aria-label':'Termin'}),rein=()=>{if(!i.value.trim())return i.focus();(db.kal=db.kal||[]).push({id:uid(),d,z,t:i.value.trim()});t=z='';save();neu();};
    i.addEventListener('input',()=>{t=i.value;});i.addEventListener('keydown',e=>{if(e.key==='Enter')rein();});
    return[h('div',{class:'row',style:'margin-bottom:6px'},feld('Tag','date',d,v=>{if(v){d=v;neu();}},{style:'flex:1 1 170px'}),feld('Uhrzeit, wenn du magst','time',z,v=>{z=v;},{style:'flex:1 1 170px'})),
      L.map(q=>h('div',{class:'li'},h('div',{class:'g'},(q.z?q.z.replace(/^0/,'')+' Uhr, ':'')+q.t),q.test?h('small',{},'aus dem Stundenplan'):h('button',{class:'x','aria-label':q.t+' löschen',on:{click:()=>{korbToast(inKorb('Termin',q.t,()=>{db.kal=db.kal.filter(x=>x!==q);},{wo:dKurz(q.d)}));neu();}}},ic('muell',20)))),
      h('h3',{},'Eintragen'),i,h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn strong',on:{click:rein}},'Eintragen'),h('button',{class:'btn',on:{click:zu}},'Schließen'))];},{w:520});
}
function mAufgabe(){
  let t='',d='';fenster('Aufgabe',()=>{const i=h('input',{type:'text',lang:'de',value:t,placeholder:'Zum Beispiel: Elternbrief schreiben','aria-label':'Aufgabe'}),rein=()=>{if(!i.value.trim())return i.focus();(db.aufg=db.aufg||[]).push({id:uid(),t:i.value.trim(),...(d?{d}:{})});t=d='';save();neu();},offen=(db.aufg||[]).filter(a=>!a.ok);
    i.addEventListener('input',()=>{t=i.value;});i.addEventListener('keydown',e=>{if(e.key==='Enter')rein();});
    return[i,h('div',{class:'row',style:'margin:8px 0 12px'},feld('Bis wann, wenn du magst','date',d,v=>{d=v;},{style:'flex:0 1 240px'})),h('div',{class:'row'},h('button',{class:'btn strong',on:{click:rein}},'Hinzufügen'),h('button',{class:'btn',on:{click:zu}},'Fertig')),
      offen.length?h('h3',{},'Offen'):null,offen.map(a=>h('div',{class:'li'},h('div',{class:'g'},a.t,a.d?h('small',{},'bis '+tagWort(a.d)):null),h('button',{class:'x','aria-label':a.t+' löschen',on:{click:()=>{korbToast(inKorb('Aufgabe',a.t,()=>{db.aufg=db.aufg.filter(x=>x!==a);}));neu();}}},ic('muell',20))))];},{w:520});
}
/* ----- Wetter: Die App schickt dafür nur die gerundeten Koordinaten des Orts an open-meteo.com, sonst nichts. Ohne Internet bleibt der letzte Stand stehen. ----- */
const wetterText=c=>c===0?'klar':c===1?'heiter':c===2?'wolkig':c===3?'bedeckt':c<50?'Nebel':c<60?'Nieselregen':c===66||c===67?'gefrierender Regen':c<70?'Regen':c<80?'Schnee':c<83?'Schauer':c<90?'Schneeschauer':'Gewitter';
function wBild(c,tag){
  const st='stroke="#1a1a1a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"',sonne=(x,y,r)=>tag?`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd84d" ${st}/>`+Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,p=q=>(x+Math.cos(a)*q).toFixed(1)+' '+(y+Math.sin(a)*q).toFixed(1);return`<path class="wl" d="M${p(r+5)}L${p(r+10)}" ${st}/>`;}).join(''):`<path d="M${x+r*.5} ${y-r}a${r} ${r} 0 1 0 ${r*.6} ${r*1.5}a${r*.9} ${r*.9} 0 0 1 ${-r*.6} ${-r*1.5}z" fill="#ffe89a" ${st}/>`,
    wolke=(y,f)=>`<path d="M18 ${y+18}a10 10 0 0 1 1-20 14 14 0 0 1 26-3 11 11 0 0 1 3 23z" class="wk" fill="${f}" ${st}/>`,tropf=(f,L)=>L.map(x=>`<path d="M${x} 48l-3 9" stroke="${f}" stroke-width="4" stroke-linecap="round"/>`).join(''),flocke=[20,32,44].map((x,i)=>`<circle cx="${x}" cy="${i%2?57:51}" r="3" class="fl" fill="#fff" stroke="#1a1a1a" stroke-width="2"/>`).join('');
  const m=c===0?sonne(32,32,14):c<3?sonne(42,20,10)+wolke(30,'#fff'):c===3?wolke(24,'#dfe5ea'):c<50?wolke(16,'#e9edf0')+`<path class="wl n" d="M14 46h36M20 55h26" ${st}/>`:c<70||c>=80&&c<83?wolke(20,'#cfd8e0')+tropf('#1c6fd0',c<60?[26,42]:[22,33,44]):c<90?wolke(20,'#e9edf0')+flocke:wolke(18,'#b9c4ce')+`<path d="M34 38l-9 13h8l-4 11 13-15h-8l5-9z" fill="#ffd84d" ${st} stroke-width="2.500"/>`;
  return svg(`<svg class="wbild" viewBox="0 0 64 64" fill="none" aria-hidden="true">${m}</svg>`);
}
const wAbruf=async u=>{const k=new AbortController(),t=setTimeout(()=>k.abort(),12e3);try{const r=await fetch(u,{signal:k.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error(r.status);return await r.json();}finally{clearTimeout(t);}};
async function wetterHolen(){
  const o=db.set.wetter;if(!o||S.wl||o.w&&Date.now()-o.w.am<1800e3||S.wf&&Date.now()-S.wf<300e3)return;S.wl=true;
  try{const j=await wAbruf('https://api.open-meteo.com/v1/forecast?latitude='+o.la+'&longitude='+o.lo+'&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5'),r=Math.round,D=j.daily;
    if(db.set.wetter!==o)return;o.w={am:Date.now(),g:r(j.current.temperature_2m),c:j.current.weather_code,tag:j.current.is_day,t:D.time.map((d,i)=>({d,c:D.weather_code[i],a:r(D.temperature_2m_min[i]),b:r(D.temperature_2m_max[i]),r:r(D.precipitation_probability_max[i]||0)}))};S.wf=0;save();}
  catch(e){S.wf=Date.now();}finally{S.wl=false;if(S.start&&!S.anord&&!MODS.length&&bauAn('wetter'))malStart();}
}
function mWetter(){
  let q=(db.set.wetter||{}).n||'',L=null,mel='';fenster('Wetter für welchen Ort?',()=>{const i=h('input',{type:'text',lang:'de',value:q,placeholder:'Ort oder Postleitzahl','aria-label':'Ort oder Postleitzahl'}),los_=async()=>{q=i.value.trim();if(!q)return i.focus();L=null;mel='Suche läuft …';neu();try{const j=await wAbruf('https://geocoding-api.open-meteo.com/v1/search?count=6&language=de&format=json&name='+encodeURIComponent(q));L=j.results||[];mel=L.length?'':'Diesen Ort habe ich nicht gefunden.';}catch(e){mel='Die Suche braucht Internet. Versuch es später noch einmal.';}neu();};
    i.addEventListener('input',()=>{q=i.value;});i.addEventListener('keydown',e=>{if(e.key==='Enter')los_();});
    return[h('p',{},'Für das Wetter fragt die App bei open-meteo.com nach. Dabei schickt sie nur den Ort, keine Klassen und keine Namen.'),h('div',{class:'row'},h('div',{style:'flex:1 1 220px'},i),h('button',{class:'btn strong',on:{click:los_}},'Suchen')),mel?h('p',{role:'status'},mel):null,
      (L||[]).map(o=>h('button',{class:'li tap bauz',on:{click:()=>{db.set.wetter={n:o.name,la:+o.latitude.toFixed(2),lo:+o.longitude.toFixed(2)};S.wf=0;save();zu();}}},h('div',{class:'g'},h('b',{},o.name),h('small',{},[o.admin1,o.country].filter(Boolean).join(', ')))))];},{w:520});
}
const dauer=m=>m<60?m+(m===1?' Minute':' Minuten'):(m/60|0)+' Std. '+(m%60?m%60+' Min.':'');
function startBausteine(planDa){
  const n=now(),m=n.getHours()*60+n.getMinutes(),o=[],l=planDa?jetztLauf():null,x=planDa?naechsteAlle():null,k=(art,t,...i)=>[art,h('div',{class:'bau b'+art+(BAUZ.includes(art)&&!['themen','wissen'].includes(art)||art==='stopp'?' bz':''),style:'--b:'+({uhr:'#a9d1ff',stunde:'#ffd84d',termine:'#ffb3d1',themen:'#d3bcf5',wissen:'#a8e0b0',spruch:'#ffc39b',heute:'#a8e0b0',wetter:'#a9d1ff',kalender:'#ffb3d1',aufgaben:'#ffd84d',ferien:'#ffc39b',zitat:'#d3bcf5',foto:'#ffd84d',stopp:'#a8e0b0',bild:'#a9d1ff'}[art])},kachInhalt(t?h('h2',{},t):null,...i),NEUL[art]&&!S.anord&&!(art==='wetter'&&!db.set.wetter)?h('button',{class:'bauneu','data-n':art,'aria-label':BAU[art][0]+' neu laden',on:{click:e=>neuLaden(art,e)}},ic('neu',19)):null)];
  if(bauAn('uhr'))o.push(k('uhr','',h('div',{class:'gruhr'},n.getHours()+':'+pad(n.getMinutes())),h('p',{},TAGL[n.getDay()]+', ',h('br',{class:'wenig'}),n.getDate()+'. '+MON[n.getMonth()]),schulfrei(today())?h('p',{class:'bhin wenig'},schulfrei(today())):null));
  if(bauAn('stunde')&&(l||x)){const z=(t,q,s,a)=>h('button',{class:'stdz mits '+a,on:{click:()=>{startZu();waehle(q.c,room(q.r)?q.r:null,true,fachVon(q));}}},symBild(klSym(cls(q.c),fachVon(q))),h('small',{},t),h('b',{},cls(q.c).name),h('span',{},[fachDazu(cls(q.c),fachVon(q)),(room(q.r)||{}).name].filter(Boolean).join(', ')),s?h('em',{},s):null,th(q)?h('i',{class:'wenig'},th(q)):null),th=q=>themaVon(q.iso||today(),q);
    o.push(k('stunde','',l?z('Jetzt',l,bauAn('stopp')?'':'noch '+dauer(min(l.bis)-m),'lauf'):null,x?z(l?'Danach':'Als Nächstes',x,x.d?wannTag(x).replace(/^a/,'A').replace(/^m/,'M')+', '+uhrz(x.von):'um '+uhrz(x.von)+(min(x.von)-m<=60?', in '+dauer(min(x.von)-m):''),''):null));}
  if(bauAn('plan')&&planDa)o.push(['plan',h('div',{class:'stplan'},kachInhalt(wochenBlatt({neu:malStart,ein:true,auf:q=>stundeAuf(q)}),h('p',{class:'bhin wenig'},'Ein Tipp auf eine Stunde öffnet ihre Sitzordnung.')))]);
  if(bauAn('termine')&&planDa){const L=(db.termine||[]).filter(t=>t.d>=today()&&ohneThema(t)&&cls(t.c)).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.p-b.p);const pl=$('#start').classList.contains('fest')?null:((db.set.kach||{})[(S.k||{}).c]||{}).termine,wie=pl?Math.max(5,Math.floor(pl[3]*1.5)-2):5;o.push(k('termine','Tests und Hausaufgaben',L.length?terminListe(L.slice(0,wie)):h('p',{class:'bhin'},'Noch nichts eingetragen. Das geht im Stundenplan mit „Eintragen“.'),L.length>wie?h('p',{class:'bhin'},'und '+(L.length-wie)+' weitere'):null));}
  if(bauAn('themen')&&planDa&&hatThemen()){const W=S.wmo||planWoche(),L=themenListe(W);o.push(k('themen','Themen der Woche',L.length?h('div',{class:'thl'},L):h('p',{class:'bhin'},'Für diese Woche ist kein Thema eingetragen.')));}
  if(bauAn('wissen')){const W=planDa?wissenKarten(malStart):[];if(!W.length&&db.classes.length)W.push(...[db.classes.find(c=>!c.alt)].filter(Boolean).map(c=>{const q={c:c.id,p:0},w=wissen(q);return h('button',{class:'wis',on:{click:()=>{wissen(q,true);malStart();}}},h('span',{},w.t));}));if(W.length)o.push(k('wissen','Unnützes Wissen',W));}
  if(bauAn('spruch')){const art=tagesArt();if(!S.spruch||S.spruch.art!==art||S.spruch.d!==today())neuerSpruch();const w=art==='schule'?'':weiterText();o.push(k('spruch','',h('button',{'aria-label':gruss(art)+' '+S.spruch.t+' Antippen zeigt einen anderen Spruch.',on:{click:()=>{neuerSpruch();malStart();}}},h('b',{},gruss(art)),S.spruch.t,w?h('small',{},w):null)));}
  for(const a of['stopp',...BAUZ])if(KNEU[a]&&bauAn(a)&&(!['heute','stopp'].includes(a)||planDa)){const x=KNEU[a]();if(x)o.push(k(a,...x));}
  return o;
}
