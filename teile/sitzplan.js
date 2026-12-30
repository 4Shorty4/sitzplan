'use strict';
/* Sitzplan: Raum, Tische, Schüler, Plätze, Zeichen und Noten. */
/* ===== Frühere Sitzpläne ===== */
const standVon=p=>({desks:clone(p.desks),seats:clone(p.seats),dw:p.dw,dh:p.dh,cfg:p.cfg?clone(p.cfg):null,raster:p.raster,echt:!!p.echt,wand:p.wand?{...p.wand}:null,...(p.zu&&p.zu.length?{zu:[...p.zu]}:{})});
/* Zähler der Stunde: Meldungen insgesamt und wer noch gar nicht dran war */
function zaehler(l,c=cls(l.cid)){const m=l.ev.filter(e=>'+-o'.includes(e.k)),dran=new Set(m.map(e=>e.s));return{n:m.length,offen:sorted(c).filter(s=>!dran.has(s.id)&&!wegIn(l,s.id)).map(s=>s.id)};}
function standMerken(p=plan(),fest=false){ // fest: dieser Stand bleibt auf jeden Fall erhalten
  if(!p||!p.desks.length||!Object.keys(p.seats).length||istEntwurf(p))return;
  p.hist=p.hist||[];const a=standVon(p),l=p.hist[p.hist.length-1],t=+now();
  if(l&&JSON.stringify(l.s)===JSON.stringify(a)){if(fest)l.fest=true;return;}
  if(l&&!l.fest&&t-l.t<20*60e3)p.hist.pop();
  p.hist.push({t,s:a,fest});if(p.hist.length>40)p.hist.shift();
}
/* ===== Raummaße (Einheiten im Plan) ===== */
const WW=1340,WH=900,TW=112,TH=104,PULT={x:670,y:852,w:300,h:58,r:0},BODEN=800,SONDER={dw:124,dh:84};
const V={k:1,ox:0,oy:0},U={z:1,x:0,y:0,w:0};
const norm=a=>((a%360)+540)%360-180;
const rotp=(x,y,a)=>{const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return[x*c-y*s,x*s+y*c];};
/* Beim Zeigen für die Klasse gilt eine eigene Blickrichtung, die gespeicherte bleibt unberührt */
const gedreht=()=>S.zeigen?S.zeigen.flip:!!db.set.flip;
const vp=p=>gedreht()?{x:WW-p.x,y:WH-p.y,r:norm((p.r||0)+180)}:{x:p.x,y:p.y,r:norm(p.r||0)};
const toWorld=(cx,cy)=>{const b=$('#stage').getBoundingClientRect();let x=(cx-b.left-V.ox)/V.k,y=(cy-b.top-V.oy)/V.k;if(V.d)({x,y}=proZu(x,y,V.d.h));return gedreht()?{x:WW-x,y:WH-y}:{x,y};};
const toStage=p=>{let v=vp(p);if(V.d)v=pro(v.x,v.y,V.d.h);return{x:v.x*V.k+V.ox,y:v.y*V.k+V.oy};};
/* ===== Der Raum: Boden, Wände und Blick ===== */
/* Von oben mit Wänden, schräg vom Pult aus oder flach ohne Wände. Beim Tischestellen ist der Plan flach, damit jeder Griff genau sitzt; Wände und Möbel stellt man direkt im Raum. */
const BLICKE={oben:0,schraeg:42},TISCHH=44,PULTH=58,WANDH=190,augeFuer=w=>2300+w*14;
const BOEDEN=[['holz','Holzboden'],['dielen','Dielen'],['stein','Steinboden'],['fliesen','Fliesen'],['tafel','Tafelgrün'],['comic','Großes Karo'],['karo','Kleines Karo'],['ruhig','Ohne Muster'],['labor','Laborboden']],BODM={labor:[240,240],holz:[620,336],dielen:[560,384],stein:[300,300],fliesen:[224,224],tafel:[900,700]};
/* Der Boden gehört zum Raum. Ohne eigene Wahl gilt, was früher für alle eingestellt war, sonst Holz oder Laborboden. */
const bodenArt=()=>(room()||{}).boden||(istLabor()?db.set.bodenL||(GLAS()||db.set.raum3&&db.set.raum3!=='flach'?'labor':db.set.raster===false?'ruhig':'karo'):db.set.boden||(GLAS()?'holz':db.set.raster===false?'ruhig':'karo')),raumArt=()=>db.set.raum3||(GLAS()?'oben':'flach');
const raumTab=()=>S.mode==='tische'&&!!S.rtab&&S.rtab!=='tische'&&!S.aus&&(S.rtab==='raum'||!(room()||{}).zu);
const blick3=()=>{const p=plan(),w=BLICKE[raumArt()]===undefined?undefined:neigung();if(!room()||!p||S.aus)return null;if(S.mode==='tische')return raumTab()?w||0:null;return w===undefined||!p.desks.length?null:w;};
/* Punkt im Raum auf den Bildschirm und zurück; V.d ist nur gesetzt, solange der Raum räumlich gezeigt oder gedreht wird */
function pro(x,y,z){const d=V.d,a=x-d.cx,b=y-d.cy,X=a*d.dc-b*d.ds,Y=a*d.ds+b*d.dc,f=d.A/(d.A-Y*d.s-z*d.c);return{x:X*f,y:(Y*d.c-z*d.s)*f,f};}
function proZu(sx,sy,z){const d=V.d,A=d.A,Y=(sy*(A-z*d.c)+A*z*d.s)/(A*d.c+sy*d.s),X=sx*(A-Y*d.s-z*d.c)/A;return{x:X*d.dc+Y*d.ds+d.cx,y:-X*d.ds+Y*d.dc+d.cy};}
/* Räumlich gezeigte Flächen zeichnet das iPad in fester Auflösung. Herangezoomt wird der Raum deshalb doppelt so fein gezeichnet, sonst wäre die Schrift weich. */
let WQ=1;
const CHR=/Chrome\//.test(navigator.userAgent);
function obenAuf(){
  const w=$('#world');if(!CHR||!w.querySelector('#lines,.zlin'))return;let o=$('#world2');if(!o){o=h('div',{id:'world2'});w.after(o);}
  o.append(...[...w.children].filter(e=>e.matches('#lines,.zlin,.desk.oben,.xweg,.schild3,.nr')));o.style.cssText=w.style.cssText;
}
const obenWeg=wahl=>{for(const e of $$('#world2>'+wahl))e.remove();};
const scharf3=()=>V.d&&!V.d.flach&&V.k>1.15?2:1;
function weltLage(q){
  WQ=q||1;const s=$('#world').style,r=$('#sicht').style,k=V.k/WQ,d=V.d;s.zoom=WQ===1?'':WQ;s.setProperty('--vw',(d?d.dw:0)+'deg');s.setProperty('--vk',(d&&!d.flach?d.w:0)+'deg');
  if(d&&!d.flach){r.perspective=d.A*V.k+'px';r.perspectiveOrigin=`${V.ox}px ${V.oy}px`;s.transform=`translate(${V.ox/WQ}px,${V.oy/WQ}px) scale3d(${k},${k},${k}) rotateX(${d.w}deg) rotateZ(${d.dw}deg) translate(${-d.cx}px,${-d.cy}px)`;}
  else{r.perspective=r.perspectiveOrigin='';s.transform=`translate(${V.ox/WQ}px,${V.oy/WQ}px) scale(${k})`+(d?` rotate(${d.dw}deg) translate(${-d.cx}px,${-d.cy}px)`:'');}
  const o=$('#world2');if(o)o.style.cssText=$('#world').style.cssText;
}
/* Was der Raum an Platz auf dem Bildschirm braucht: Boden und Wände, vorn nur so viel Wand, wie man vom Blickpunkt aus sieht */
function raumRand(K,g){
  const d=V.d,E=[[K.x0,K.y0],[K.x1,K.y0],[K.x1,K.y1],[K.x0,K.y1]].map(([x,y])=>({x,y,v:(x-d.cx)*d.ds+(y-d.cy)*d.dc})),m=Math.max(1,...E.map(e=>Math.abs(e.v))),vorn=WANDH*.75+(30-WANDH*.75)*Math.min(g,42)/42;
  const P=E.flatMap(e=>{const t=(e.v/m+1)/2;return[pro(e.x,e.y,0),pro(e.x,e.y,WANDH*(1-t)+vorn*t)];});return{x0:Math.min(...P.map(q=>q.x))-4,x1:Math.max(...P.map(q=>q.x))+4,y0:Math.min(...P.map(q=>q.y))-4,y1:Math.max(...P.map(q=>q.y))+6};
}
/* ----- Klassenraum oder Labor ----- */
/* Ohne eigene Wahl entscheidet der Name des Raums */
const laborName=n=>/nawi|natur|physik|chemi|bio|labor|fachraum|fachsaal|\bnw\b|science/i.test(n||'')&&!/klassen/i.test(n||''),istLabor=(r=room())=>!!r&&(r.labor===undefined?laborName(r.name):!!r.labor);
const LABORG={
  kolben:c=>`<path d="M16 5h12v13l12 23a5 5 0 0 1-4.500 7h-27A5 5 0 0 1 4 41l12-23z" fill="#f3fbff"/><path d="M10.500 30h23l6 11.500a4.500 4.500 0 0 1-4 6h-27a4.500 4.500 0 0 1-4-6z" fill="${c}"/><path d="M14 5h16M16 5v13L4 41a5 5 0 0 0 4.500 7h27a5 5 0 0 0 4.500-7L28 18V5"/>`,
  becher:c=>`<path d="M8 12h28v32a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#f3fbff"/><path d="M8 27h28v17a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="${c}"/><path d="M5 12h31v32a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V15zM28 21h8M30 33h6"/>`,
  gestell:()=>`<path d="M8 12v27a3.500 3.500 0 0 0 7 0V12z" fill="#ff8a7a"/><path d="M18.500 12v27a3.500 3.500 0 0 0 7 0V12z" fill="#ffd84d"/><path d="M29 12v27a3.500 3.500 0 0 0 7 0V12z" fill="#7ed08f"/><path d="M8 8v31a3.500 3.500 0 0 0 7 0V8M18.500 8v31a3.500 3.500 0 0 0 7 0V8M29 8v31a3.500 3.500 0 0 0 7 0V8"/><path d="M3 19h38v6H3zM3 43h38v5H3z" fill="#d9a86c"/>`,
  brenner:()=>`<path d="M22 2c7 8 6 15 0 18-6-3-7-10 0-18z" fill="#6cb6ff" stroke="#2f7fd6"/><path d="M18 20h8v20h-8z" fill="#c9d3dc"/><path d="M15 28h14v5H15z" fill="#93a4b2"/><path d="M8 48c0-5 5-8 14-8s14 3 14 8z" fill="#5f7384"/>`,
  mikro:()=>`<path d="M8 48h28v-5H8z" fill="#5f7384"/><path d="M26 14c10 4 12 20 2 29h-8c10-4 12-15 4-21z" fill="#dfe7ee"/><path d="M14 4l8-3 8 21-8 3z" fill="#fff"/><path d="M9 31h16v4H9z" fill="#93a4b2"/>`};
const laborBild=(k,c)=>svg(`<svg aria-hidden="true" viewBox="0 0 44 50" fill="none" stroke="#2d4a60" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round">${LABORG[k](c)}</svg>`);
/* Wasserhahn, steht hinter dem Becken */
const hahnBild=()=>svg('<svg aria-hidden="true" viewBox="0 0 28 40" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 38V15c0-13 -11-12-10-1v3" stroke="#5d7380" stroke-width="6"/><path d="M14 37V15c0-12 -10-11-10-1v2" stroke="#c8d6dd" stroke-width="2.400"/><path d="M9 38h10M17 24h7" stroke="#5d7380" stroke-width="5"/></svg>');
/* Glasschrank von vorn: drei Böden mit Flaschen und Gläsern, unten zwei Türen */
const schrankBild=()=>{const F=['#ff9d8c','#8cc4ff','#ffd84d','#93d8a4','#c9a8f0','#ffc07a'];let o='',n=0;for(const y of[36,64,92])for(let i=0;i<8;i++){const x=16+i*22.500+(i>3?4:0),c=F[(n*n+3*i+y)%6],a=(n++*5+i)%3;o+=a===0?`<path d="M${x} ${y-19}h7v6l5 10a2 2 0 0 1-2 3H${x-3}a2 2 0 0 1-2-3l5-10z" fill="${c}"/>`:a===1?`<path d="M${x-2} ${y-14}h11v14H${x-2}z" fill="${c}"/><path d="M${x} ${y-18}h7v4H${x}z" fill="#5f7384"/>`:`<path d="M${x-3} ${y-11}h13v11H${x-3}z" fill="${c}"/>`;}
  return svg(`<svg aria-hidden="true" viewBox="0 0 200 150" preserveAspectRatio="none"><path class="lk" d="M0 0h200v150H0z"/><path class="lg" d="M7 8h90v88H7zM103 8h90v88h-90z"/>${o}<path class="lb" d="M7 36h90v3H7zM103 36h90v3h-90zM7 64h90v3H7zM103 64h90v3h-90zM7 92h90v4H7zM103 92h90v4h-90z"/><path d="M20 12L50 12 16 80 12 80 12 30zM116 12l30 0-34 68-4 0 0-50z" fill="#fff" opacity=".28"/><path class="lt" d="M7 102h90v42H7zM103 102h90v42h-90z"/><path d="M84 118v10M116 118v10" stroke="#5f7384" stroke-width="4" stroke-linecap="round"/></svg>`);};
/* Periodensystem als buntes Raster */
const pseBild=()=>{let o='';const da=(z,s)=>z===0?s===0||s===17:z<3?s<2||s>11:true,f=(z,s)=>s===17?'#c9a8f0':z===0?'#93d8a4':s===0?'#ff9d8c':s===1?'#ffc07a':s<12?'#ffe27a':s>14?'#8cc4ff':'#a6e0c8';for(let z=0;z<6;z++)for(let s=0;s<18;s++)if(da(z,s))o+=`<rect x="${8+s*10.300}" y="${20+z*13}" width="9" height="11.500" rx="1" fill="${f(z,s)}"/>`;return svg(`<svg aria-hidden="true" viewBox="0 0 200 106" preserveAspectRatio="none"><rect width="200" height="106" fill="#fff"/><rect x="50" y="7" width="100" height="6" rx="2" fill="#3a5568"/>${o}</svg>`);};
/* ----- Einrichtung: was an der Wand hängt (w: Länge l, Höhe h, Abstand vom Boden z) und was auf dem Boden steht (b breit, t tief, h hoch) ----- */
const DEKO={pinn:{n:'Pinnwand',w:1,l:230,z:74,h:88},karte:{n:'Weltkarte',w:1,l:220,z:72,h:102},poster:{n:'Poster',w:1,l:82,z:70,h:104},bilder:{n:'Bilder',w:1,l:236,z:82,h:76},uhr:{n:'Uhr',w:1,l:54,z:118,h:54},wimpel:{n:'Wimpelkette',w:1,l:330,z:134,h:44},regalw:{n:'Wandregal',w:1,l:170,z:82,h:78},haken:{n:'Garderobe',w:1,l:200,z:42,h:92},pse:{n:'PSE',w:1,l:270,z:74,h:100},
  pflanze:{n:'Pflanze',b:50,t:50,h:92,rund:1},buecher:{n:'Bücherregal',b:180,t:34,h:112},schrank:{n:'Schrank',b:150,t:42,h:146},glas:{n:'Glasschrank',b:220,t:34,h:150},bank:{n:'Laborzeile',b:600,t:54,h:64},wasch:{n:'Waschbecken',b:92,t:46,h:58},teppich:{n:'Teppich',b:230,t:150,h:0},sofa:{n:'Sofa',b:176,t:64,h:52},globus:{n:'Globus',b:44,t:44,h:72,rund:1}};
const WZ={tafel:[45,118],fenster:[62,100],tuer:[0,166]},dingLang=t=>WMASS[t]?WMASS[t].l:DEKO[t].l,dingName=t=>WMASS[t]?WMASS[t].n:DEKO[t].n;
const F6=['#ff9d8c','#8cc4ff','#ffd84d','#93d8a4','#c9a8f0','#ffc07a'];
const buchReihe=(x0,x1,y,h,s)=>{let o='',x=x0,n=s;while(x<x1-7){const b=6+(n*7)%6,hh=h*(.72+((n*5)%4)*.09);if(n%9===8){x+=9;n++;continue;}o+=`<path d="M${x} ${y-hh}h${Math.min(b,x1-x)}v${hh}h${-Math.min(b,x1-x)}z" fill="${F6[(n*3+(n>>2))%6]}"/>`;x+=b+1;n++;}return o;};
const DBILD={
  pinn:()=>`<path d="M3 3h224v82H3z" fill="#e0c294" stroke="#b98a55" stroke-width="6"/><path d="M18 16h38v48H18z" fill="#fff" transform="rotate(-3 37 40)"/><path d="M72 20h42v32H72z" fill="#a9d1ff" transform="rotate(2 93 36)"/><path d="M128 14h36v44h-36z" fill="#ffd84d" transform="rotate(-1 146 36)"/><path d="M178 22h36v46h-36z" fill="#ffb9d2" transform="rotate(3 196 45)"/><path d="M78 60h30v14H78z" fill="#fff"/><path d="M24 26h26M24 34h26M24 42h18M184 34h22M184 42h22" stroke="#8a98a8" stroke-width="3"/><g fill="#d8402f"><circle cx="37" cy="17" r="3"/><circle cx="93" cy="21" r="3"/><circle cx="146" cy="15" r="3"/><circle cx="196" cy="24" r="3"/></g>`,
  karte:()=>`<path d="M3 3h214v96H3z" fill="#cfe8f7" stroke="#8a6a44" stroke-width="5"/><g stroke="#fff" stroke-width="1.500"><path d="M22 24l28-9 24 8-7 14-15 5-5 14-11-6-6-14z" fill="#f2b872"/><path d="M57 58l15 2 5 13-11 19-8-4-4-17z" fill="#8fce8f"/><path d="M103 23l17-7 13 6-6 13-17 4-9-6z" fill="#c9a8f0"/><path d="M103 44l21-2 12 10-6 17-12 20-10-12-7-17z" fill="#ffd66b"/><path d="M134 18l38-7 30 11-7 17-20 8-9 15-13-10-16-5-8-12z" fill="#f59a8b"/><path d="M174 70l19-4 9 10-11 11-17-5z" fill="#8cc4ff"/><path d="M70 9l16-2 6 8-12 7z" fill="#fff"/></g>`,
  poster:(d,r)=>{const v=d&&d.v!==undefined?d.v:r&&istLabor(r)?3:d?[...d.id].reduce((a,c)=>a+c.charCodeAt(0),0)%3:0,k=(f,i)=>`<path d="M2 2h78v100H2z" fill="${f}" stroke="#fff" stroke-width="4"/>${i}`;
    return v===3?k('#ffe27a','<path d="M33 24h16M36 24v18L23 72a5 5 0 0 0 5 7h26a5 5 0 0 0 5-7L46 42V24" fill="#fff" stroke="#2d4a60" stroke-width="3.500" stroke-linejoin="round"/><path d="M29 60h24l5 12a4 4 0 0 1-4 5H28a4 4 0 0 1-4-5z" fill="#5fb0ff"/><path d="M20 88h42" stroke="#2d4a60" stroke-width="4"/>'):v===2?k('#bfe3ff','<circle cx="58" cy="28" r="10" fill="#ffd84d"/><path d="M6 80l24-38 16 22 10-12 20 28z" fill="#5fa86b"/><path d="M24 52l6-10 7 10-6-2z" fill="#fff"/><path d="M6 80h70v18H6z" fill="#3f8f66"/>'):v===1?k('#ffcfdf','<path d="M14 40c12-6 20-4 27 3 7-7 15-9 27-3v32c-12-5-20-3-27 4-7-7-15-9-27-4z" fill="#fff" stroke="#7a3550" stroke-width="3"/><path d="M41 43v33" stroke="#7a3550" stroke-width="3"/><path d="M22 22h38" stroke="#7a3550" stroke-width="5" stroke-linecap="round"/>'):k('#d9e6ff','<path d="M12 48l18-28 18 28z" fill="#ff9d8c" stroke="#26355f" stroke-width="2.500"/><circle cx="58" cy="34" r="13" fill="#ffd84d" stroke="#26355f" stroke-width="2.500"/><path d="M16 60h24v24H16z" fill="#93d8a4" stroke="#26355f" stroke-width="2.500"/><path d="M50 84l8-24 14 24z" fill="#c9a8f0" stroke="#26355f" stroke-width="2.500"/>');},
  bilder:()=>[['#fff6da','<circle cx="16" cy="16" r="8" fill="#ffd84d"/><path d="M20 50V32l14-11 14 11v18z" fill="#ff9d8c"/><path d="M4 50h56" stroke="#5fa86b" stroke-width="5"/>'],['#e3f3ff','<path d="M10 38h44l-9 12H19z" fill="#c9853f"/><path d="M32 38V12l18 20H32z" fill="#fff" stroke="#8fa3b5" stroke-width="2"/><path d="M4 53h56" stroke="#5fb0ff" stroke-width="5"/>'],['#eaf7e6','<path d="M32 52V30" stroke="#5fa86b" stroke-width="4"/><g fill="#ff8fc0"><circle cx="32" cy="14" r="7"/><circle cx="22" cy="22" r="7"/><circle cx="42" cy="22" r="7"/><circle cx="26" cy="32" r="7"/><circle cx="38" cy="32" r="7"/></g><circle cx="32" cy="23" r="6" fill="#ffd84d"/>']].map(([f,i],n)=>`<g transform="translate(${6+n*80} 6)"><path d="M0 0h64v62H0z" fill="${f}" stroke="#a9773f" stroke-width="5"/>${i}</g>`).join(''),
  uhr:()=>{const n=now(),m=n.getMinutes()*6,s=(n.getHours()%12)*30+m/12,z=(w,l,b)=>`<path d="M27 27l${(Math.sin(w*Math.PI/180)*l).toFixed(1)} ${(-Math.cos(w*Math.PI/180)*l).toFixed(1)}" stroke-width="${b}"/>`;return`<circle cx="27" cy="27" r="24" fill="#fff" stroke="#26355f" stroke-width="5"/><path d="M27 8v4M27 42v4M8 27h4M42 27h4" stroke="#26355f" stroke-width="2.500"/><g stroke="#26355f" stroke-linecap="round">${z(s,10,4)}${z(m,15,3)}</g><circle cx="27" cy="27" r="2.500" fill="#d8402f"/>`;},
  wimpel:()=>{let o='<path d="M2 4Q165 34 328 4" fill="none" stroke="#8a98a8" stroke-width="2.500"/>';for(let i=0;i<11;i++){const x=14+i*28,y=4+30*(1-Math.pow((x+11-165)/163,2))*.5;o+=`<path d="M${x} ${y.toFixed(1)}h22l-11 24z" fill="${F6[i%6]}"/>`;}return o;},
  regalw:()=>`${buchReihe(8,108,34,30,2)}${buchReihe(60,162,72,30,5)}<path d="M4 34h162v5H4zM4 72h162v5H4z" fill="#b98a55"/><path d="M130 34v-9h18v9z" fill="#d8744a"/><path d="M139 25c-12-2-13-12-10-16 5 1 9 6 10 12 1-8 5-14 11-15 2 7-3 16-11 19z" fill="#4f9b63"/><path d="M18 72V56h22v16z" fill="#fff" stroke="#8fa3b5" stroke-width="2"/>`,
  haken:()=>`<path d="M3 4h194v14H3z" fill="#c99a66"/><g fill="#5b4326"><circle cx="22" cy="18" r="4"/><circle cx="61" cy="18" r="4"/><circle cx="100" cy="18" r="4"/><circle cx="139" cy="18" r="4"/><circle cx="178" cy="18" r="4"/></g><path d="M61 20l16 10 5 30-8 2-2-12v34H50V50l-2 12-8-2 5-30z" fill="#5f9be0"/><path d="M61 24v60" stroke="#fff" stroke-width="2"/><path d="M139 20l15 10 5 26-8 2-2-10v30h-20V48l-2 10-8-2 5-26z" fill="#ff8a7a"/><path d="M168 30c0-14 20-14 20 0h4v34h-28V30z" fill="#ffd84d"/><path d="M170 44h16v12h-16z" fill="#e8b92b"/><path d="M22 20c-9 8-9 30-6 44h12c3-14 3-36-6-44z" fill="#93d8a4"/>`,
  buecher:()=>`<path d="M0 0h180v112H0z" fill="#c99a66"/><path d="M8 8h164v28H8zM8 42h164v28H8zM8 76h164v28H8z" fill="#8a6238"/>${buchReihe(10,170,36,25,1)}${buchReihe(10,118,70,25,4)}<path d="M126 70V52h38v18z" fill="#dfe8f2"/>${buchReihe(10,170,104,25,7)}`,
  schrank:()=>`<path d="M0 0h150v146H0z" fill="#d9b483"/><path d="M6 6h66v134H6zM78 6h66v134H78z" fill="#e6c79c" stroke="#b98a55" stroke-width="3"/><path d="M64 66v16M86 66v16" stroke="#7a5a35" stroke-width="5" stroke-linecap="round"/>`,
  wasch:()=>`<path d="M0 0h92v58H0z" fill="#eef4f6"/><path d="M6 10h38v42H6zM48 10h38v42H48z" fill="#fff" stroke="#b9cbd2" stroke-width="2"/><path d="M38 26v10M54 26v10" stroke="#7d8f9a" stroke-width="4" stroke-linecap="round"/>`,
  bank:()=>{let o='<path d="M0 0h600v64H0z" fill="var(--bt)"/><path d="M0 9h600v7H0z" fill="var(--kors)" opacity=".7"/>';for(let i=1;i<8;i++)o+=`<path d="M${i*75} 9V56" stroke="var(--kors)" stroke-width="${i%2?1.6:3}"/>`;for(let i=0;i<8;i++)o+=`<path d="M${22+i*75} 24h31" stroke="#7d8f9a" stroke-width="4" stroke-linecap="round"/>`;return o+'<path d="M0 0h600v9H0z" fill="var(--lab,#2a9aa3)"/><path d="M0 55h600v9H0z" fill="#5b7078"/>';},
  sofa:()=>`<path d="M0 0h176v30H0z" fill="#5f8fd0"/><path d="M8 4h76v22H8zM92 4h76v22H92z" fill="#79a6e2"/>`};
const PFLANZE='<path d="M20 62h30l-5 28H25z" fill="#d8744a"/><path d="M17 58h36v9H17z" fill="#e8895d"/><g fill="#4f9b63"><path d="M35 60C10 54 4 36 8 26c14 2 25 14 27 34z"/><path d="M35 60c25-6 31-24 27-34-14 2-25 14-27 34z"/></g><g fill="#69b67c"><path d="M35 60C20 44 20 20 30 6c10 10 14 34 5 54z"/><path d="M35 60c-8-14-20-22-29-20 4 14 14 22 29 20zM35 60c8-14 20-22 29-20-4 14-14 22-29 20z"/></g>',
  PFLOBEN='<circle cx="35" cy="35" r="15" fill="#b85f3a"/><g fill="#4f9b63">'+[0,60,120,180,240,300].map(w=>`<path d="M35 35c-9-8-9-24 0-33 9 9 9 25 0 33z" transform="rotate(${w} 35 35)"/>`).join('')+'</g><g fill="#7cc48d">'+[30,90,150,210,270,330].map(w=>`<path d="M35 35c-6-6-6-17 0-23 6 6 6 17 0 23z" transform="rotate(${w} 35 35)"/>`).join('')+'</g>',
  GLOBUS='<path d="M14 84h24M26 84V66" stroke="#8a6238" stroke-width="6" stroke-linecap="round"/><circle cx="26" cy="40" r="22" fill="#7fc4f2" stroke="#4d8fbf" stroke-width="2"/><path d="M12 28c6-8 14-10 20-6-2 6-8 6-8 12-6 2-10 0-12-6zM30 38c6-2 12 0 16 4-2 8-6 14-12 16-4-6-6-14-4-20zM10 46c4 0 8 4 8 10-4-2-7-6-8-10z" fill="#7fbf74"/><path d="M26 12a28 28 0 0 1 0 56" fill="none" stroke="#c99a4a" stroke-width="4"/>';
const sv=(b,t,i,p='none',k='')=>svg(`<svg ${k} aria-hidden="true" viewBox="0 0 ${b} ${t}" preserveAspectRatio="${p}">${i}</svg>`);
/* Bild eines Gegenstands: an der Wand, von vorn oder für die Auswahl */
function dingBild(t,d,r){
  if(t==='pse')return pseBild();if(t==='glas')return schrankBild();if(t==='pflanze')return sv(70,92,PFLANZE,'xMidYMax meet');if(t==='globus')return sv(52,88,GLOBUS,'xMidYMax meet');const g=DEKO[t];return sv(g.w?g.l:g.b,t==='sofa'?30:t==='bank'?64:g.h,DBILD[t](d,r));
}
/* Kleines Bild für die Auswahl in der Leiste */
function dingIcon(t){
  const f={tafel:'<path d="M3 5h54v30H3z" fill="#2f6f57" stroke="#c79a63" stroke-width="4"/><path d="M12 15h22M12 23h14" stroke="#fff" stroke-width="2.500"/>',digi:'<path d="M4 4h52v30H4z" fill="#2c4f94" stroke="#131b2e" stroke-width="4"/><path d="M22 40h16" stroke="#5b6b74" stroke-width="4"/>',fenster:'<path d="M9 3h42v34H9z" fill="#c9e6fb" stroke="#8fa3b5" stroke-width="4"/><path d="M30 3v34" stroke="#8fa3b5" stroke-width="4"/>',tuer:'<path d="M18 2h24v38H18z" fill="#c99a66" stroke="#a97c48" stroke-width="4"/><circle cx="36" cy="22" r="2.500" fill="#5b4326"/>',teppich:'<ellipse cx="30" cy="22" rx="27" ry="15" fill="#e5746a"/><ellipse cx="30" cy="22" rx="19" ry="10" fill="#ffd9a8"/><ellipse cx="30" cy="22" rx="10" ry="5" fill="#5f9be0"/>',sofa:'<path d="M8 8h44v16H8z" fill="#5f8fd0"/><path d="M4 18h52v18H4z" fill="#79a6e2"/><path d="M4 14h8v22H4zM48 14h8v22h-8z" fill="#4c78b5"/>',bank:'<path d="M2 18h56v18H2z" fill="#dde9ec" stroke="#8fb1b8" stroke-width="2"/><path d="M2 14h56v5H2z" fill="#2a9aa3"/><path d="M12 14V3h6v11zM30 14l-4-9h14l-4 9z" fill="#5fb0ff"/>'}[t];
  return f?sv(60,42,f,'xMidYMid meet','class="dki"'):(e=>{const q=e.querySelector?e:e;q.setAttribute&&q.setAttribute('class','dki');q.setAttribute&&q.setAttribute('preserveAspectRatio','xMidYMid meet');return q;})(dingBild(t));
}
/* Grundausstattung, solange im Raum nichts Eigenes eingerichtet ist. Sie weicht allem aus, was schon an der Wand eingetragen ist. */
function standard(r){
  const W=wand(r),B=W.x1-W.x0,T=W.y1-W.y0,m=W.s?W.s/149:1,e=waende(r),lab=istLabor(r),eigen=e.some(t=>t.t!=='tafel'),w=[],d=[],len=s=>s%2?T:B,frei=(s,f,l)=>![...e,...w].some(t=>t.s===s&&Math.abs(t.f-f)*len(s)<(l+dingLang(t.t)*m)/2+6),id=(t,s,f)=>'std'+t+s+Math.round(f*100);
  const an=(t,s,f,v)=>{if(frei(s,f,dingLang(t)*m))(WMASS[t]?w:d).push({id:id(t,s,f),t,s,f,a:1,...(v===undefined?{}:{v})});},steh=(t,s,f)=>{const g=DEKO[t],q=g.t*m/2,l=g.b*m;if(g.h>70&&!frei(s,f,l))return;d.push({id:id(t,s,f),t,a:1,r:[0,90,180,-90][s],...(s%2?{x:s===1?W.x1-q:W.x0+q,y:W.y0+f*T}:{x:W.x0+f*B,y:s===0?W.y0+q:W.y1-q})});};
  if(!eigen)for(const f of[.2,.5,.8])an('fenster',3,f);
  if(lab){steh('glas',0,.13);steh('glas',0,.87);an('pse',0,.5);if(innerWidth>=600){const s=[1,3].find(s=>!e.some(t=>t.s===s&&t.t==='tuer'));if(s)steh('bank',s,.55);}an('poster',2,.14,3);an('uhr',2,.82);}
  else{an('pinn',0,.19);an('uhr',0,.345);an('karte',0,.52);steh('buecher',0,.79);steh('pflanze',0,.965);an('bilder',1,.32);an('poster',1,.68,0);an('poster',2,.12,1);an('poster',2,.88,2);}
  return{w,d};
}
const einr=r=>{if(r.deko)return{w:waende(r),d:r.deko};const s=standard(r);return{w:[...waende(r),...s.w],d:s.d};};
/* Sobald man etwas daran ändert, gehört die Ausstattung fest zum Raum */
function festmachen(r){if(r.deko)return;const s=standard(r);waende(r).push(...s.w);r.deko=s.d;}
/* Wechsel zwischen Klassenraum und Labor: Eigenes bleibt, die Grundausstattung wird getauscht */
function lookSetz(r,lab){r.labor=lab;grundAus(r);}
function grundAus(r,alles){const eigen=alles?[]:(r.deko||[]).filter(x=>!x.a);r.wand=waende(r).filter(t=>!t.a);delete r.deko;if(!r.digi&&!r.wand.some(t=>t.t==='tafel'))r.wand.push({id:uid(),t:'tafel',s:2,f:.5});if(eigen.length){festmachen(r);r.deko.push(...eigen);}}
/* Lage von allem im Raum. Q ist das Rechteck der Wände im Raum, K dasselbe so, wie es auf dem Bildschirm liegt. Im Unterricht rücken die Wände eng um die Tische, Möbel an der Wand rücken mit. */
function raumLage(p,r){
  const W=wand(r),ganz=S.mode==='tische'&&(S.rtab!=='raum'||!p.desks.length),m=W.s?W.s/149:1,E=einr(r),dreh=gedreht()?2:0,box=[];let Q={x0:W.x0,y0:W.y0,x1:W.x1,y1:W.y1};
  for(const d of p.desks){const{dw,dh}=dm(d,p),[a,b]=rotp(0,-((quer(d)?dw:dh)/2+34),(d.r||0)+(d.q||0)),P=[...ecken(d,p),{x:d.x+a,y:d.y+b}];box.push({x0:Math.min(...P.map(q=>q.x))-6,x1:Math.max(...P.map(q=>q.x))+6,y0:Math.min(...P.map(q=>q.y))-6,y1:Math.max(...P.map(q=>q.y))+6});}
  const u=pultVon(r),ub=huelle([u],{dw:u.w,dh:u.h});box.push(ub);
  const M=E.d.filter(d=>DEKO[d.t]&&!DEKO[d.t].w).map(d=>{const g=DEKO[d.t],b=g.b*m,t=g.t*m,k=Math.abs(norm(d.r||0)),q=Math.abs(k-90)<30,ex=(q?t:b)/2,ey=(q?b:t)/2;return{d,g,b,t,h:g.h*(m<1?.6+.4*m:1),ex,ey,hx:g.h?d.x-ex-W.x0<24?-1:W.x1-d.x-ex<24?1:0:0,hy:g.h?d.y-ey-W.y0<24?-1:W.y1-d.y-ey<24?1:0:0};});
  const lage=()=>{for(const o of M){const lx=Q.x0+(o.d.x-W.x0)/(W.x1-W.x0)*(Q.x1-Q.x0),ly=Q.y0+(o.d.y-W.y0)/(W.y1-W.y0)*(Q.y1-Q.y0);o.x=ganz?o.d.x:o.hx<0?Q.x0+o.ex+3:o.hx>0?Q.x1-o.ex-3:o.hy?lx:o.d.x;o.y=ganz?o.d.y:o.hy<0?Q.y0+o.ey+3:o.hy>0?Q.y1-o.ey-3:o.hx?ly:o.d.y;}};
  if(!ganz){
    const R=rahmen(p,r);Q={x0:Math.min(R.x0-8,...box.map(b=>b.x0-10)),y0:Math.min(R.y0-8,...box.map(b=>b.y0-10)),x1:Math.max(R.x1+8,...box.map(b=>b.x1+10)),y1:Math.max(R.y1+36,...box.map(b=>b.y1+10))};
    for(const o of M)if(!o.hx&&!o.hy){Q.x0=Math.min(Q.x0,o.d.x-o.ex-8);Q.x1=Math.max(Q.x1,o.d.x+o.ex+8);Q.y0=Math.min(Q.y0,o.d.y-o.ey-8);Q.y1=Math.max(Q.y1,o.d.y+o.ey+8);}
    /* Vor jedem Möbel an der Wand muss Platz bis zum nächsten Tisch sein, sonst rückt die Wand hinaus */
    for(let n=0;n<2;n++){lage();for(const o of M){const v=o.d.t==='bank'?10:4;for(const b of box){
      if(o.hy&&b.x1>o.x-o.ex-4&&b.x0<o.x+o.ex+4){if(o.hy<0)Q.y0=Math.min(Q.y0,b.y0-2*o.ey-v);else Q.y1=Math.max(Q.y1,b.y1+2*o.ey+v);}
      if(o.hx&&b.y1>o.y-o.ey-4&&b.y0<o.y+o.ey+4){if(o.hx<0)Q.x0=Math.min(Q.x0,b.x0-2*o.ex-v);else Q.x1=Math.max(Q.x1,b.x1+2*o.ex+v);}}}}
  }
  lage();const K=dreh?{x0:WW-Q.x1,x1:WW-Q.x0,y0:WH-Q.y1,y1:WH-Q.y0}:Q;
  const wd=[...E.w,...E.d.filter(d=>DEKO[d.t]&&DEKO[d.t].w)].map(d=>{const L=d.s%2?Q.y1-Q.y0:Q.x1-Q.x0,l=Math.min(dingLang(d.t)*m,L*.6),a=clamp(d.f*L,l/2+4,L-l/2-4),v=vp({x:d.s===1?Q.x1:d.s===3?Q.x0:Q.x0+a,y:d.s===0?Q.y0:d.s===2?Q.y1:Q.y0+a}),s=(d.s+dreh)%4,[z,hh]=WZ[d.t]||[DEKO[d.t].z,DEKO[d.t].h];
    return{d,s,l,z,h:hh,u:s===0?v.x-K.x0:s===1?v.y-K.y0:s===2?K.x1-v.x:K.y1-v.y,k:(WMASS[d.t]?'w:':'d:')+d.id};});
  return{Q,K,M:M.map(o=>({...o,v:vp({x:o.x,y:o.y,r:o.d.r||0})})),wd};
}
/* Beim Umschalten kippt der Raum weich in die neue Lage */
function blickSetz(k){
  const von=V.d&&!V.d.flach?V.d.w:null;db.set.raum3=k;U.g=null;document.body.removeAttribute('data-kippt');save();render();const nach=blick3();if(von===null||nach===null||von===nach||ruhig.matches)return;
  cancelAnimationFrame(S.kf);const t0=performance.now(),lauf=t=>{const f=clamp((t-t0)/520,0,1),e=f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2;S.kipp=f<1?von+(nach-von)*e:null;zoom();if(f<1)S.kf=requestAnimationFrame(lauf);};S.kipp=von;zoom();S.kf=requestAnimationFrame(lauf);
}
/* ----- Sicht drehen: mit drei Fingern oder mit dem Knopf ----- */
let Drei=null;
function allesSeiten(an){S.dreh3=an;if(an&&blick3()!==null)malRaum(sichtPlan(plan()),room());}
function dreiStart(){
  if(S.mode==='tische'&&!raumTab()||Zwei&&Zwei.art==='dreh')return;
  if(Zwei)Object.assign(U,Zwei.U0);Zwei=null;Z=null;cancelAnimationFrame(S.wf);Drei={w:U.w||0,alt:dreiLage()};allesSeiten(true);
}
const dreiLage=()=>{const l=[...P.values()],x=l.reduce((a,q)=>a+q.x,0)/l.length,y=l.reduce((a,q)=>a+q.y,0)/l.length;return{x,y,w:l.map(q=>Math.atan2(q.y-y,q.x-x)*180/Math.PI),g:l.map(q=>Math.hypot(q.x-x,q.y-y))};};
/* Es zählt beides: die Finger wie an einem Knopf drehen oder alle drei zur Seite schieben. Vorn folgt der Raum dem Finger. */
function dreiZieh(){
  const n=dreiLage(),a=Drei.alt;if(n.w.length!==a.w.length){Drei.alt=n;return;}const g=n.g.reduce((s,q)=>s+q,0)||1,d=n.w.reduce((s,w,i)=>s+norm(w-a.w[i])*n.g[i],0)/g-(n.x-a.x)*.28;Drei.alt=n;Drei.w+=d;U.w=norm(Drei.w);zoom();
}
function dreiEnde(){Drei=null;const w=U.w||0,z=Math.round(w/90)*90;if(Math.abs(w-z)<9)return sichtFahrt(z,150);S.dreh3=false;U.w=norm(w);render();}
function sichtFahrt(ziel,ms=420){
  const von=U.w||0,ende=()=>{S.dreh3=false;U.w=norm(ziel);if(Math.abs(U.w)<.01)U.w=0;render();};cancelAnimationFrame(S.wf);if(ruhig.matches||von===ziel)return ende();allesSeiten(true);
  const t0=performance.now(),lauf=t=>{const f=clamp((t-t0)/ms,0,1);U.w=von+(ziel-von)*(1-Math.pow(1-f,3));if(f<1){zoom();S.wf=requestAnimationFrame(lauf);}else ende();};S.wf=requestAnimationFrame(lauf);
}
const blickName=k=>k==='oben'?'Von oben':gedreht()?'Von hinten':'Vom Pult aus';
function malBlick(){
  const e=$('#blick'),da=blick3()!==null&&!S.zeigen&&!S.lern;$('#blicke').hidden=!da;if(!da){S.frd=false;return;}const k=neigung()>20?'oben':'schraeg',fr=$('#wdreh');fr.setAttribute('aria-pressed',String(!!S.frd));fr.setAttribute('aria-label',S.frd?'Freies Bewegen ausschalten':'Raum frei bewegen');
  e.setAttribute('aria-label','Blick: '+blickName(k));e.replaceChildren(svg(`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">${k==='schraeg'?'<path d="M7 8.500h10l4 11H3zM7 8.500V4h10v4.500"/>':'<rect x="3.500" y="4" width="17" height="16" rx="1.500"/><rect x="7" y="7.500" width="10" height="9"/>'}</svg>`),h('span',{},blickName(k)));
}
const SITZH=25,STUHLH=56;
 // Stuhl im Raum
function malRaum(p,r){
  const w=$('#world');w.querySelectorAll('.r3').forEach(e=>e.remove());obenWeg('.r3');S.dinge=[];if(blick3()===null||!p||!r)return;
  const dreh3=gedreht(),lab=istLabor(r),L=S.rl=raumLage(p,r),K=L.K,B=K.x1-K.x0,T=K.y1-K.y0,w3=blick3()*Math.PI/180,tw=(U.w||0)*Math.PI/180,mx=(K.x0+K.x1)/2,my=(K.y0+K.y1)/2,D=augeFuer(blick3())*Math.sin(w3),auge={x:mx+D*Math.sin(tw),y:my+D*Math.cos(tw)},teile=[],ding=(k,P)=>S.dinge.push({k,P});
  const flaeche=(k,x,y,l,hh,tr,...z)=>h('div',{class:'r3 '+k,style:`left:${x}px;top:${y}px;width:${l}px;height:${hh}px;transform:${tr}`},...z),zurueck='rotateZ(calc(var(--vw,0deg)*-1))';
  const offen3=tischOffen(r);S.auge=auge;
  /* Boden mit Schatten und dem Licht der Fenster */
  const boden=flaeche('fussb',K.x0,K.y0,B,T,'none'),schatten=(x,y,b,t,g,k='')=>boden.append(h('i',{class:'sch3'+k,style:`left:${x-K.x0-b/2}px;top:${y-K.y0-t/2+4}px;width:${b}px;height:${t}px;transform:rotate(${g}deg)`}));
  /* Vier Wände. Von innen sieht man sie ganz, von außen nur als niedrigen Rand, damit nichts den Blick verstellt. */
  const ecke=[[K.x0,K.y0,0,B],[K.x1,K.y0,90,T],[K.x1,K.y1,180,B],[K.x0,K.y1,-90,T]],W3=ecke.map(([x,y,g,l],i)=>flaeche('wand3'+(i%2?' seit3':''),x,y-WANDH,l,WANDH,`rotate(${g}deg) rotateX(-90deg)`)),A3=ecke.map((_,i)=>{const[x,y,g,l]=ecke[(i+1)%4];return flaeche('aussen3',x,y-30,ecke[i][3],30,`rotate(${ecke[i][2]+180}deg) rotateX(-90deg)`);});
  S.ecke3=ecke;const tsch=tafelSchild();
  for(const q of L.wd){const{d,s,l,z,u}=q,e=W3[s],t=d.t;
    if(WMASS[t])e.append(h('div',{class:'ding3 '+t+'3',style:`left:${u-l/2}px;width:${l}px`},t==='tafel'?tafelWand(S.rallg?null:cls()):h('i',{})));else e.append(h('div',{class:'ding3 bild3','data-dt':t,style:`left:${u-l/2}px;width:${l}px;top:${WANDH-z-q.h}px;height:${q.h}px`},dingBild(t,d,r)));
    if(WMASS[t])A3[s].append(h('i',{class:t+'a3',style:`right:${u-l/2}px;width:${l}px`},t==='tafel'?tsch:''));
    if(t==='fenster')boden.append(h('i',{class:'licht3',style:s%2?`${s===3?'left':'right'}:0;top:${(s===3?T-u:u)-l/2}px;width:${Math.min(300,B*.26)}px;height:${l}px;transform:skewY(${s===3?16:-16}deg) scaleX(${s===3?1:-1})`:'display:none'}));
    const[x0,y0,g]=ecke[s],P=[];for(const a of[u-l/2,u+l/2])for(const zz of[z,z+q.h]){const[a1,a2]=rotp(a,0,g);P.push([x0+a1,y0+a2,zz]);}ding(q.k,P);}
  /* Von oben liegt die Beschriftung der Tafel zusätzlich vorn auf dem Boden */
  if(!w3)for(const q of L.wd)if(q.d.t==='tafel'&&q.s===2)teile.push(flaeche('pille3',K.x1-q.u-q.l/2,K.y1-31,q.l,26,'translateZ(1px)',h('span',{},tsch)));
  teile.push(boden,...W3,...A3);
  /* Seitenflächen, die man vom Blickpunkt aus sieht, beim Drehen alle. Wo zwei Tische aneinanderstoßen, bleibt die Fuge frei. */
  const alle=p.desks.filter(d=>!(S.zeigen&&d.sonder)).map(d=>{const v=vp(d),{dw,dh}=dm(d,p);return{d,v,dw,dh};}),
    drin=(x,y,o)=>alle.some(q=>{if(q===o)return false;const[a,b]=rotp(x-q.v.x,y-q.v.y,-q.v.r);return Math.abs(a)<q.dw/2&&Math.abs(b)<q.dh/2;}),
    seiten=(k,x,y,r0,b,t,hoch,o,vorn,lehn=0,z0=0,rund=false)=>{for(const a of[0,90,180,270]){const l=a%180?t:b,e=a%180?b/2:t/2,[nx,ny]=rotp(0,1,r0+a),n=a?0:lehn;if(!S.dreh3&&!rund&&(auge.x-x-nx*e)*nx+(auge.y-y-ny*e)*ny<=(n?-900:0))continue;if(o&&drin(x+nx*(e+12),y+ny*(e+12),o))continue;teile.push(flaeche('s3 '+k,x,y,l,hoch/Math.cos(n*Math.PI/180),`translateZ(${hoch+z0}px) rotate(${r0+a}deg) translate(${-l/2}px,${e}px) rotateX(${n-90}deg)`,!a&&vorn?vorn():null));}},
    platte=(k,x,y,r0,b,t,z,...i)=>teile.push(flaeche(k,x,y,b,t,`translateZ(${z}px) rotate(${r0}deg) translate(${-b/2}px,${-t/2}px)`,...i)),
    kiste=(k,v,b,t,hoch,vorn,lehn,...oben)=>{schatten(v.x,v.y,b,t,v.r);seiten(k,v.x,v.y,v.r,b,t,hoch,null,vorn,lehn);platte(k+'d',v.x,v.y,v.r,b,t,hoch,...oben);},
    /* Aufrecht stehende Gegenstände: in der Schrägsicht stehen sie mit Schatten auf ihrer Fläche, von oben liegen sie flach */
    steht=(bild,x,y,z,b,hh,gerade)=>{if(w3)teile.push(flaeche('fleck3',x-b*.42,y-b*.17,b*.84,b*.34,`translateZ(${z+.7}px) ${zurueck}`));teile.push(flaeche('geraet3',x-b/2,y-hh+(w3?0:hh/2),b,hh,`translateZ(${z+(w3?.5:1.5)}px) ${zurueck} rotateX(${w3?gerade?'calc(var(--vk,42deg)*-1)':'-74deg':'0deg'})`,bild));};
  for(const q of alle){
    const{d,v,dw,dh}=q,e=w.querySelector(`.desk[data-id="${d.id}"]`),leer=!e||!e.querySelector('.tag'),weg3=!leer&&e.classList.contains('weg'),k=d.sonder?' so':leer||weg3?' le':e.classList.contains('gm')?' gm':e.classList.contains('gw')?' gw':'';
    schatten(v.x,v.y,dw-6,dh-6,v.r,leer?' le':'');seiten((offen3?'bein3':'korpus3')+(leer?' le':''),v.x,v.y,v.r,dw-8,dh-8,TISCHH,q,undefined,0,0,offen3);
    /* Draufsicht: der Kopf sitzt als eigene Scheibe am Tisch, sonst würde ihn die Tischkante abschneiden */
    const kf=stil()==='drauf'&&!leer&&e.querySelector('.kopf');if(kf){const kg=parseFloat(kf.style.width),[a,b]=rotp(parseFloat(kf.style.left)+kg/2-dw/2,parseFloat(kf.style.top)+kg/2-dh/2,v.r),c=kf.cloneNode(true);c.style.left=c.style.top='0';c.style.transform='none';const cs=getComputedStyle(kf);c.style.backgroundColor=cs.backgroundColor;c.style.borderColor=cs.borderColor;c.style.color=cs.color;teile.push(flaeche('kopf3'+(weg3?' weg':''),v.x+a-kg/2,v.y+b-kg/2,kg,kg,`translateZ(52px) ${zurueck} rotateX(${w3?-18:0}deg)`,c));}
    if(w3&&!leer&&stil()!=='drauf'){const tg=e.querySelector('.tag'),nm=(tg.firstChild&&tg.firstChild.nodeValue||'').trim(),iw=parseFloat(tg.parentNode.style.width)||dw,ih=parseFloat(tg.parentNode.style.height)||dh,fs=clamp((iw-12)/(nm.length*.59),9,Math.min(20,ih*.26)),hs=Math.round(fs*1.42)+3,bs=Math.min(iw*1.06,Math.max(iw*.5,nm.length*fs*.6+18)),sch=Math.abs(Math.sin(2*(v.r+(U.w||0))*Math.PI/180)),y=-ih/2*(1-.1*sch)+hs+5,pkt=tg.querySelector('.offen');
      teile.push(flaeche('schild3'+(weg3?' weg':'')+(blassD(d,sitzt(d))?' blass':'')+(S.vers&&!S.mode&&sitzt(d)===S.vers?' an':''),v.x-bs/2,v.y-hs,bs,hs,`translateZ(49px) ${zurueck} translateY(${y}px) rotateX(-54deg)`,h('span',{style:`font-size:${fs}px;line-height:${hs-3}px;${tg.style.backgroundColor?'color:#1a1a1a;background-color:'+tg.style.backgroundColor:''}`},nm,pkt?h('i',{class:'offen'}):null)));teile[teile.length-1].dataset.s=d.id;}
    if(stil()==='drauf'&&!leer)continue;
    const g=v.r+(d.q||0),t=(quer(d)?dw:dh)/2;
    /* Schulstuhl: Sitz, Lehne mit Beinen dahinter und die Seiten. Steht dahinter gleich der nächste Tisch, ist er angeschoben und die Lehne niedriger. */
    const b=Math.min(52,(quer(d)?dh:dw)*.5),ort=(x,y)=>{const[a,c]=rotp(x,y,g);return[v.x+a,v.y+c];},eng=[-b/2,0,b/2].some(x=>drin(...ort(x,-t-29),q)),hoch=eng?TISCHH-3:STUHLH,da=(x,y,nx,ny)=>{const[X,Y]=ort(x,y),[n,m]=rotp(nx,ny,g);return(auge.x-X)*n+(auge.y-Y)*m>0;},
      vorn=da(0,-t-23,0,1),st=(k2,l,hh,z,tr,...i)=>teile.push(flaeche('st3 '+k2+k,v.x,v.y,l,hh,`translateZ(${z}px) rotate(${g}deg) ${tr}`,...i));
    schatten(...ort(0,-t-10),b,32,g,' st');
    st('ssitz3',b,33,SITZH,`translate(${-b/2}px,${-t-25}px)`);
    st('srueck3'+(vorn?'':' hin'),b,hoch,hoch,`translate(${-b/2}px,${-t-(vorn?21:26)}px) rotateX(-90deg)`,h('b',{}),h('i',{}));
    st('soben3',b,5,hoch,`translate(${-b/2}px,${-t-26}px)`);
    for(const n of[-1,1])if(S.dreh3||da(n*b/2,-t-9,n,0))st('sseit3'+(n>0?' re':''),33,hoch,hoch,`rotate(${n*-90}deg) translate(${n<0?-t-25:t-8}px,${b/2-1}px) rotateX(-90deg)`,h('b',{}),h('i',{}));
  }
  const q=pultVon(r),v=vp(q);schatten(v.x,v.y,q.w,q.h,v.r);seiten('kasten3',v.x,v.y,v.r,q.w-2,q.h-2,PULTH);
  const kasten4=(v,b,t,z)=>{const P=[];for(const a of[-1,1])for(const c of[-1,1]){const[x,y]=rotp(a*b/2,c*t/2,v.r);P.push([v.x+x,v.y+y,0],[v.x+x,v.y+y,z]);}return P;};ding('pult',kasten4(v,q.w,q.h,PULTH));
  if(lab&&q.w>120){platte('pultbecken3',...(([a,b])=>[v.x+a,v.y+b])(rotp(-q.w*.355,0,v.r)),v.r,q.w*.17,q.h*.5,PULTH+.8);const[gx,gy]=rotp(q.w*.36,q.h*.18,v.r);steht(laborBild('kolben','#ff8fc0'),v.x+gx,v.y+gy,PULTH,32,36);}
  if(r.digi){const g=digiVon(r),u=vp(g);ding('digi',kasten4(u,g.w,g.h,w3?142:50));if(w3){schatten(u.x,u.y,g.w,g.h,u.r);const o=Math.abs(norm(u.r+(U.w||0)))>95;teile.push(flaeche('digi3',u.x,u.y,g.w,96,`translateZ(142px) rotate(${u.r}deg) translate(${-g.w/2}px,0) rotateX(-90deg)`,h('span',{style:o?'':'transform:none'},'Digitaltafel')),flaeche('fuss3',u.x,u.y,g.w,46,`translateZ(46px) rotate(${u.r}deg) translate(${-g.w/2}px,0) rotateX(-90deg)`));}}
  /* Möbel */
  /* Steht ein hohes Möbel an der Wand, die zum Betrachter hin weggeschnitten ist, bleibt nur sein Fuß stehen, sonst verdeckt es Schüler */
  const offen=o=>{if(!w3||S.dreh3||S.sel==='d:'+o.d.id||o.h<60)return false;const f=dreh3?-1:1,nx=-(o.hx||0)*f,ny=-(o.hy||0)*f;return!!(nx&&(auge.x-(nx<0?K.x1:K.x0))*nx<=0||ny&&(auge.y-(ny<0?K.y1:K.y0))*ny<=0);};
  for(const o of L.M){const zu_=offen(o),{d,v,b,t}=o,hh=zu_?24:o.h,k=d.t,oben=()=>dingBild(k,d,r);
    if(k==='teppich')platte('tepp3',v.x,v.y,v.r,b,t,.8,h('i',{}),h('b',{}));
    else if(k==='pflanze'){if(zu_)continue;schatten(v.x,v.y,34,34,0,' rund');if(w3)steht(dingBild(k),v.x,v.y+8,0,66,hh);else teile.push(flaeche('geraet3',v.x-33,v.y-33,66,66,'translateZ(60px)',sv(70,70,PFLOBEN)));}
    else if(k==='globus'){schatten(v.x,v.y,30,30,0,' rund');steht(dingBild(k),v.x,v.y+(w3?6:0),w3?0:50,46,hh);}
    else if(k==='sofa'){const[a,c]=rotp(0,-t/2+9,v.r);kiste('sofa3',v,b,t,27,oben);seiten('sofa3',v.x+a,v.y+c,v.r,b,18,hh);platte('sofa3d',v.x+a,v.y+c,v.r,b,18,hh);}
    else if(k==='bank'){const q=Math.abs(Math.sin(v.r*Math.PI/180))>.7;kiste('bank3',v,b,t,hh,oben,0,...[.27,.735].map(f=>h('i',{class:'becken3',style:`left:${f*100}%`})));
      const auf=(bild,f,y,br,ho)=>{const[x,g]=rotp((f-.5)*b,y,v.r);steht(bild,v.x+x,v.y+g+(w3&&q?6:0),hh,br,ho,q);};for(const f of[.27,.735])auf(hahnBild(),f,-t/2+9,24,34);
      [['kolben','#5fb0ff',.055],['gestell','',.155],['brenner','',.4],['becher','#ffb45e',.5],['mikro','',.605],['kolben','#7ed08f',.865],['becher','#c9a8f0',.955]].forEach(([n,c,f])=>auf(laborBild(n,c),f,-2,34,39));}
    else if(k==='wasch'){kiste('schrank3',v,b,t,hh,oben,0,h('i',{class:'becken3',style:'left:50%'}));const[x,g]=rotp(0,-t/2+8,v.r);steht(hahnBild(),v.x+x,v.y+g+(w3?4:0),hh,24,34,Math.abs(Math.sin(v.r*Math.PI/180))>.7);}
    else kiste(k==='glas'?'schrank3':'holz3',v,b,t,hh,zu_?null:oben);
    ding('d:'+d.id,kasten4(v,Math.max(b,36),Math.max(t,36),hh));}
  w.prepend(...teile);obenAuf();
}
/* Umriss eines Gegenstands auf dem Bildschirm */
function dingHuelle(o){
  const P=o.P.map(([x,y,z])=>{const q=pro(x,y,z);return[q.x*V.k+V.ox,q.y*V.k+V.oy];}).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),kreuz=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),halb=l=>{const s=[];for(const q of l){while(s.length>1&&kreuz(s[s.length-2],s[s.length-1],q)<=0)s.pop();s.push(q);}s.pop();return s;};return[...halb(P),...halb([...P].reverse())];
}
const dingDaVon=(L,x,y)=>L.length>2&&L.every((a,i)=>{const b=L[(i+1)%L.length];return(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])>=0;});
function dingAn(x,y){
  const da=(S.dinge||[]).find(o=>o.k===S.sel);if(da&&dingDaVon(dingHuelle(da),x,y))return S.sel; // das Gewählte behält den Vorrang
  let b=null;for(const o of S.dinge||[]){const L=dingHuelle(o),xs=L.map(q=>q[0]),ys=L.map(q=>q[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),mx=(x0+x1)/2,my=(y0+y1)/2,nah=dingDaVon(L,x,y)||Math.abs(x-mx)<Math.max(22,(x1-x0)/2)&&Math.abs(y-my)<Math.max(22,(y1-y0)/2)&&(x1-x0<44||y1-y0<44);if(!nah)continue;const g=(x1-x0)*(y1-y0);if(!b||g<b.g)b={g,k:o.k};}return b&&b.k;
}
/* Rahmen und Knöpfe am angetippten Gegenstand */
function dingMark(){
  const s=$('#dingr'),w=$('#dingw'),o=raumTab()&&S.sel&&(S.dinge||[]).find(q=>q.k===S.sel);s.replaceChildren();w.hidden=!o||!!(Z&&Z.weg);if(!o||!V.d)return;
  const L=dingHuelle(o),b=$('#stage').getBoundingClientRect(),y0=Math.min(...L.map(q=>q[1])),y1=Math.max(...L.map(q=>q[1])),mx=(Math.min(...L.map(q=>q[0]))+Math.max(...L.map(q=>q[0])))/2;s.append(svg(`<svg width="100%" height="100%"><path d="M${L.map(q=>q.map(n=>n.toFixed(1)).join(' ')).join('L')}Z"/></svg>`));
  const g=dingObj(S.sel),boden=S.sel==='pult'||S.sel==='digi'||g&&DEKO[g.t]&&!DEKO[g.t].w&&!DEKO[g.t].rund;w.replaceChildren(...[boden?h('button',{class:'btn small',on:{click:dingDreh}},ic('dreh',20),'Drehen'):null,g&&g.t==='poster'?h('button',{class:'btn small',on:{click:()=>{undoPlan('Poster');festmachen(room());const q=dingObj(S.sel);q.v=((q.v===undefined?0:q.v)+1)%4;delete q.a;save();render();}}},ic('tausch',20),'Anderes'):null,S.sel==='pult'?null:h('button',{class:'btn small warn',on:{click:loeschMarkiert}},ic('muell',20),'Löschen')].filter(Boolean));
  if(!w.children.length){w.hidden=true;return;}const bw=w.offsetWidth,bh=w.offsetHeight,oben=y0-bh-10>4;w.style.left=clamp(mx-bw/2,6,b.width-bw-6)+'px';w.style.top=clamp(oben?y0-bh-10:y1+10,6,b.height-bh-($('#bar').hidden?6:$('#bar').offsetHeight+10))+'px';
}
function dingObj(k,r=room()){if(!k)return null;const E=einr(r);return k.startsWith('w:')?E.w.find(t=>'w:'+t.id===k):k.startsWith('d:')?E.d.find(t=>'d:'+t.id===k):null;}
function dingDreh(){
  const r=room();undoPlan('Gedreht');if(S.sel==='pult'||S.sel==='digi'){const q=S.sel==='pult'?pultVon(r):digiVon(r);r[S.sel]={x:q.x,y:q.y,r:norm(q.r+45)};}else{festmachen(r);const d=dingObj(S.sel);d.r=norm((d.r||0)+45);delete d.a;}S.dirty=true;save();render();
}
/* Punkt unter dem Finger in der Höhe z, im Raum */
function bodenPkt(cx,cy,z){const b=$('#stage').getBoundingClientRect(),q=proZu((cx-b.left-V.ox)/V.k,(cy-b.top-V.oy)/V.k,z);return gedreht()?{x:WW-q.x,y:WH-q.y}:q;}
const dingHoehe=k=>{const o=dingObj(k);if(!o)return 0;const t=o.t,[z,hh]=WZ[t]||(DEKO[t].w?[DEKO[t].z,DEKO[t].h]:[0,0]);return z+hh/2;};
/* Möbel nahe einer Wand stellen sich mit dem Rücken daran */
function moebelOrt(d,x,y,r){
  const W=wand(r),m=W.s?W.s/149:1,g=DEKO[d.t],t=g.t*m/2,b=g.b*m/2;if(g.h&&!g.rund){const ab=[y-W.y0,W.x1-x,W.y1-y,x-W.x0],s=ab.indexOf(Math.min(...ab));if(ab[s]<t+46){d.r=[0,90,180,-90][s];const q=s%2?clamp(y,W.y0+b,W.y1-b):clamp(x,W.x0+b,W.x1-b);d.x=s===1?W.x1-t:s===3?W.x0+t:q;d.y=s===0?W.y0+t:s===2?W.y1-t:q;return;}}
  const q=Math.abs(Math.abs(norm(d.r||0))-90)<30,ex=q?t:b,ey=q?b:t;d.x=clamp(x,W.x0+ex+2,W.x1-ex-2);d.y=clamp(y,W.y0+ey+2,W.y1-ey-2);
}
function dingZieh(e){
  const p=plan(),r=room();if(!Z.weg){if(Math.hypot(e.clientX-Z.wx,e.clientY-Z.wy)<7)return;Z.weg=true;undoPlan('Raum gestaltet');if(Z.k!=='pult'&&Z.k!=='digi')festmachen(r);}
  const w=bodenPkt(e.clientX,e.clientY,Z.hoch);
  if(Z.k==='pult'||Z.k==='digi'){const W=wand(r);r[Z.k]={x:clamp(Z.q.x+w.x-Z.a.x,W.x0+40,W.x1-40),y:clamp(Z.q.y+w.y-Z.a.y,W.y0+34,W.y1-24),r:Z.q.r};if(Z.k==='pult')malPult(r);else malDigi(r);}
  else{const d=dingObj(Z.k);if(!d)return;delete d.a;if(WMASS[d.t]||DEKO[d.t].w)Object.assign(d,wandNah(w,wand(r)));else moebelOrt(d,Z.q.x+w.x-Z.a.x,Z.q.y+w.y-Z.a.y,r);}
  if(!S.dz)S.dz=requestAnimationFrame(()=>{S.dz=0;if(!raumTab())return;S.rl=null;malRaum(plan(),room());zoom();});
}
/* Neues aus der Leiste: hingezogen oder angetippt, dann an die erste freie Stelle */
function neuesDing(k,e){
  const r=room(),W=wand(r),w=e&&bodenPkt(e.clientX,e.clientY,0);undoPlan('Neu im Raum');festmachen(r);S.dirty=true;let key;
  if(k==='digi'){const s=W.s||150;r.digi=w?{x:w.x,y:w.y,r:0}:{x:W.x1-1.15*s,y:W.y1-.75*s,r:-35};key='digi';}
  else if(WMASS[k]||DEKO[k].w){
    const m=W.s?W.s/149:1,l=dingLang(k)*m,an=[...r.wand,...r.deko.filter(q=>DEKO[q.t]&&DEKO[q.t].w)],mz=WZ[k]||[DEKO[k].z,DEKO[k].h];let o=e?wandNah(bodenPkt(e.clientX,e.clientY,mz[0]+mz[1]/2),W):null;
    if(!o)for(const s of k==='tafel'?[2,0]:[0,1,3,2]){const L=s%2?W.y1-W.y0:W.x1-W.x0;for(let f=.5,n=0;n<40&&!o;n++,f=.5+(n%2?1:-1)*Math.ceil(n/2)*.022){if(f*L<l/2||f*L>L-l/2)continue;if(!an.some(q=>q.s===s&&Math.abs(q.f-f)*L<(l+dingLang(q.t)*m)/2+4))o={s,f};}if(o)break;}
    const t={id:uid(),t:k,...(o||{s:0,f:.5})};if(WMASS[k])r.wand.push(t);else r.deko.push(t);key=(WMASS[k]?'w:':'d:')+t.id;
  }else{
    const d={id:uid(),t:k,x:0,y:0,r:0};if(w)moebelOrt(d,w.x,w.y,r);else{const g=DEKO[k],p=plan(),st=[...p.desks.map(q=>huelle([q],p)),...r.deko.filter(q=>q!==d&&DEKO[q.t]&&!DEKO[q.t].w).map(q=>{const a=DEKO[q.t],n=Math.abs(Math.abs(norm(q.r||0))-90)<30;return{x0:q.x-(n?a.t:a.b)/2,x1:q.x+(n?a.t:a.b)/2,y0:q.y-(n?a.b:a.t)/2,y1:q.y+(n?a.b:a.t)/2};}),(q=>huelle([q],{dw:q.w,dh:q.h}))(pultVon(r))],passt=()=>{const n=Math.abs(Math.abs(d.r)-90)<30,a=(n?g.t:g.b)/2+3,b=(n?g.b:g.t)/2+3;if(g.h>70&&!g.rund){const s=[0,90,180,-90].indexOf(d.r),L=s%2?W.y1-W.y0:W.x1-W.x0,f=(s%2?d.y-W.y0:d.x-W.x0)/L;if([...r.wand,...r.deko.filter(q=>DEKO[q.t]&&DEKO[q.t].w)].some(q=>q.s===s&&Math.abs(q.f-f)*L<(g.b+dingLang(q.t))/2))return false;}return!st.some(q=>q.x1>d.x-a&&q.x0<d.x+a&&q.y1>d.y-b&&q.y0<d.y+b);};let ok=false;
      for(const s of[0,1,3,2]){for(let i=0;i<=24&&!ok;i++){const f=i/24;moebelOrt(d,s%2?(s===1?W.x1:W.x0):W.x0+f*(W.x1-W.x0),s%2?W.y0+f*(W.y1-W.y0):s===0?W.y0:W.y1,r);ok=passt();}if(ok)break;}
      for(let y=W.y0+60;y<W.y1-60&&!ok;y+=40)for(let x=W.x0+60;x<W.x1-60&&!ok;x+=40){d.r=0;d.x=x;d.y=y;ok=passt();}if(!ok){d.r=0;d.x=(W.x0+W.x1)/2;d.y=W.y0+(W.y1-W.y0)*.6;}}
    r.deko.push(d);key='d:'+d.id;
  }
  S.sel=key;save();render();const o=dingObj(key);return{art:'ding',k:key,q:key==='digi'?digiVon(r):{...o},a:e?bodenPkt(e.clientX,e.clientY,key==='digi'?0:dingHoehe(key)):null,hoch:key==='digi'?0:dingHoehe(key),weg:true};
}
/* Beim Tischestellen liegen die Möbel blass und flach dahinter, damit kein Tisch hineingerät */
function malMoebelFlach(p,r){
  if(S.mode!=='tische'||raumTab())return;for(const o of raumLage(p,r).M)$('#world').prepend(h('div',{class:'dkf dkf_'+o.d.t,style:`left:${o.v.x-o.b/2}px;top:${o.v.y-o.t/2}px;width:${o.b}px;height:${o.t}px;transform:rotate(${o.v.r}deg)`},o.b>120?h('span',{style:Math.abs(o.v.r)>95?'transform:rotate(180deg)':''},DEKO[o.d.t].n):null));
}
/* Nutzen mehrere Fächer einer Klasse denselben Raum, bekommt das offene Fach beim Umbauen einen eigenen. So bleibt jeder Raum für sich. */
const raumTeilt=()=>{const c=cls(),r=room(),f=c&&fachJetzt(c);return!c||!r||S.entwurf||S.rallg||faecherAlle(c).length<2?[]:faecher(c).filter(x=>!gleichF(x,f)&&((hauptRaum(c,x)||{}).id===r.id||ttVon(c).some(z=>z.r===r.id&&gleichF(fachVon(z),x))));};
function raumTrennen(lab){
  const c=cls(),r=room(),f=c&&fachJetzt(c),A=raumTeilt();if(!A.length)return'';
  const sn={rooms:clone(db.rooms),plans:clone(db.plans),cells:clone(db.tt.cells),fx:clone(c.fx||[]),raeume:clone(c.raeume||{}),ohne:clone(c.ohne||{}),rz:clone(c.rz||{})},rid=r.id,mo=S.mode,tab=S.rtab,U0=U.w;
  const b=eigenerPlan(c,f,rid);if(lab!==undefined&&lab!==laborName(r.name)){let n=lab?'Labor':'Klassenraum';if(db.rooms.some(x=>x!==b&&nrm(x.name)===nrm(n)))n+=' '+c.name;if(db.rooms.some(x=>x!==b&&nrm(x.name)===nrm(n)))n+=' '+fachZeig(f);b.name=n;}
  if(mo==='tische'){setMode('tische');S.rtab=tab;}U.w=U0;save();
  undoPush('Eigener Raum',()=>{const k=cls(c.id);db.rooms=sn.rooms;db.plans=sn.plans;db.tt.cells=sn.cells;Object.assign(k,{fx:sn.fx,raeume:sn.raeume,ohne:sn.ohne,rz:sn.rz});db.set.rid=rid;});
  return' Das gilt nur für '+uName(c,f)+', '+A.map(x=>uName(c,x)).join(' und ')+' bleibt, wie es war.';
}
/* Raum aus der Leiste oben nehmen: Er gehört dann nicht mehr zu diesem Fach, der Raum selbst und sein Sitzplan bleiben. */
function raumRaus(r){
  const c=cls(),f=fachJetzt(c),alt=c.raeume?{...c.raeume}:null,rz=clone(c.rz||{}),war=db.set.rid,L=raeumeFuer(c).filter(x=>x!==r);if(!L.length)return;
  c.raeume={...c.raeume,[fk(f)+'|'+r.id]:false};if((c.rz||{})[fk(f)]===r.id)delete c.rz[fk(f)];if(war===r.id)waehle(c.id,L[0].id,true,f);else{save();render();}
  undoPush('Raum entfernt',()=>{const k=cls(c.id);if(alt)k.raeume=alt;else delete k.raeume;k.rz=rz;db.set.rid=war;});toast('„'+r.name+'“ gehört nicht mehr zu '+uName(c,f),true);
}
/* Kleine Bilder: Klassenraum und Labor */
function raumArtBild(k){
  const TS=[[33,31,12,6],[45,31,12,6],[64,31,12,6],[76,31,12,6],[27,43,14,8],[41,43,14,8],[65,43,14,8],[79,43,14,8]].map(([x,y,b,t])=>`<rect x="${x}" y="${y}" width="${b}" height="${t}" rx="2.500" fill="#fff" stroke="#9aa9bd" stroke-width=".8"/>`).join('');
  const art=(a,b,c)=>`<path d="M26 8h68v18H26z" fill="${a}"/><path d="M26 8L6 34v40L26 26zM94 8l20 26v40L94 26z" fill="${b}"/><path d="M26 26h68l20 48H6z" fill="${c}"/>`,A={klasse:art('#efe9dd','#e2dac9','#ecd9b9')+'<path d="M46 11h26v9H46z" fill="#e0c294" stroke="#b98a55"/>'+TS+'<path d="M42 60h36l2 8H40z" fill="#26355f"/>',labor:art('#eef6f7','#d9e9eb','#e1edf0')+'<path d="M29 6h18v22H29zM73 6h18v22H73z" fill="#fff" stroke="#6d8b95"/><path d="M32 12h12M32 18h12M76 12h12M76 18h12" stroke="#8cc4ff" stroke-width="3"/><path d="M96 30l8 0 9 40-10 0z" fill="#fff" stroke="#6d8b95"/>'+TS+'<path d="M42 60h36l2 8H40z" fill="#17616b"/>'};return A[k];
}
/* Einen anderen Raum für dieses Fach nehmen. „Statt“ zieht den Stundenplan mit, „zusätzlich“ lässt beide Räume stehen. */
function raumNehmen(id,statt){
  S.rallg=null;
  const c=cls(),f=fachJetzt(c),a=room(),r=room(id),alt=a.id,mo=S.mode,tab=S.rtab,U0=U.w,war=raumDabei(c,r),k=c.id+'|'+id,sn={cells:clone(db.tt.cells),fx:clone(c.fx||[]),raeume:c.raeume?clone(c.raeume):null,ohne:clone(c.ohne||{}),rz:clone(c.rz||{}),raum:c.raum,p:db.plans[k]?clone(db.plans[k]):null,fach:db.set.fach};let std=0,mit='';
  if(!war){
    if(statt){for(const x in db.tt.cells){const z=db.tt.cells[x];if(z&&z.c===c.id&&z.r===alt&&gleichF(fachVon(z),f)){z.r=id;std++;}}for(const x of c.fx||[])if(x.r===alt&&gleichF(x.f,f))x.r=id;if(c.raum===alt&&faecherAlle(c).length<2)c.raum=id;}
    c.raeume={...c.raeume,[fk(f)+'|'+id]:true,...(statt?{[fk(f)+'|'+alt]:false}:{})};
    /* Stehen dort noch keine Tische, kommen die einer anderen Klasse aus diesem Raum, sonst die bisherigen. Die Schüler rücken mit. */
    if(!planDrin(c,r)&&planDrin(c,a)){const gd=r.grund&&r.grund.desks.length?r.grund:null,v=gd||db.plans[Object.keys(db.plans).find(x=>x.endsWith('|'+id)&&(db.plans[x].desks||[]).length)],ma=x=>JSON.stringify(x.mass&&x.mass.an?x.mass:0);
      if(v||ma(a)===ma(r)){db.plans[k]={...clone(db.plans[c.id+'|'+alt]),hist:[]};if(ohneIn(c,alt).length)c.ohne={...c.ohne,[id]:[...ohneIn(c,alt)]};if(v){const{seats:_,...q}=standVon(v);setzePlan(q,c.id,id);}const n=raumKl(c,id).students.filter(s=>!deskOf(s.id,db.plans[k])).length;mit=n?' '+mehr(n,'Schüler hat','Schüler haben')+' noch keinen Platz.':' Die Schüler sitzen schon.';}else mit=' Nimm hier eine Raumvorlage.';}
    else if(!planDrin(c,r)&&r.grund&&r.grund.desks.length){db.plans[k]={...clone(r.grund),seats:{},hist:[]};mit=' Die Tische stehen schon.';}
  }
  save();waehle(c.id,id,true,f);if(mo==='tische'&&plan()){setMode('tische');S.rtab=tab;}U.w=U0;render();
  if(!war)undoPush('Raum geändert',()=>{const q=cls(c.id);db.tt.cells=sn.cells;Object.assign(q,{fx:sn.fx,ohne:sn.ohne,rz:sn.rz,raum:sn.raum});if(sn.raeume)q.raeume=sn.raeume;else delete q.raeume;if(sn.p)db.plans[k]=sn.p;else delete db.plans[k];db.set.rid=alt;db.set.fach=sn.fach;});
  toast(war?uName(c,f)+' im Raum „'+r.name+'“':uName(c,f)+' ist jetzt '+(statt?'':'auch ')+'im Raum „'+r.name+'“.'+(std?' Der Stundenplan ist angepasst.':'')+mit,!war);
}
function mRaumbild(){
  const bild={oben:'<path d="M10 6h100v68H10z" fill="#efe9dd"/><path d="M20 15h80v52H20z" fill="#ecd9b9"/>#<rect x="44" y="58" width="32" height="8" rx="2" fill="#26355f"/>',schraeg:'<path d="M26 8h68v18H26z" fill="#efe9dd"/><path d="M26 8L6 34v40L26 26zM94 8l20 26v40L94 26z" fill="#e2dac9"/><path d="M26 26h68l20 48H6z" fill="#ecd9b9"/>#<path d="M42 60h36l2 8H40z" fill="#26355f"/>',flach:'<rect width="120" height="80" fill="#e3ecf6"/>#<rect x="44" y="62" width="32" height="8" rx="4" fill="#26355f"/>'};
  const tisch=(x,y,b=15,t=11)=>`<rect x="${x}" y="${y}" width="${b}" height="${t}" rx="2.500" fill="#fff" stroke="#9aa9bd" stroke-width=".8"/>`,T={oben:[[28,24],[43,24],[78,24],[63,24],[28,40],[43,40],[63,40],[78,40]].map(q=>tisch(...q)).join(''),schraeg:[[33,31,12,6],[45,31,12,6],[64,31,12,6],[76,31,12,6],[27,43,14,8],[41,43,14,8],[65,43,14,8],[79,43,14,8]].map(q=>tisch(...q)).join('')};T.flach=[[22,16],[38,16],[68,16],[84,16],[22,38],[38,38],[68,38],[84,38]].map(q=>tisch(...q)).join('');
  fenster('Raum gestalten',()=>[room()?[h('h3',{style:'margin-top:0'},'„'+room().name+'“ sieht aus wie'),h('div',{class:'rwahl'},[['klasse','Klassenraum'],['labor','Labor']].map(([k,t])=>h('button',{'aria-pressed':String(istLabor()===(k==='labor')),on:{click:()=>{const lab=k==='labor';if(istLabor()===lab)return;const t=raumTrennen(lab);undoPlan('Aussehen');lookSetz(room(),lab);save();render();neu();if(t)toast('„'+room().name+'“ ist jetzt ein eigener Raum.'+t,true);}}},svg(`<svg aria-hidden="true" viewBox="0 0 120 80">${raumArtBild(k)}</svg>`),t)))]:null,h('h3',{},'Blick in den Raum'),h('div',{class:'rwahl'},[['oben','Von oben'],['schraeg','Vom Pult aus'],['flach','Flach, ohne Wände']].map(([k,t])=>h('button',{'aria-pressed':String(raumArt()===k),on:{click:()=>{blickSetz(k);neu();}}},svg(`<svg aria-hidden="true" viewBox="0 0 120 80">${bild[k].replace('#<',T[k]+'<')}</svg>`),t))),
    h('p',{class:'leise',style:'margin-top:8px'},'Zwischen „Von oben“ und „Vom Pult aus“ wechselst du auch mit dem Knopf links oben im Raum. Der runde Knopf daneben schaltet freies Bewegen ein: ein Finger dreht und neigt, zwei Finger zoomen. Möbel und Deko stellst du unter „Sitzordnung“, „Räume“ auf.'),
    h('h3',{},room()?'Boden in „'+room().name+'“':'Boden'),h('div',{class:'rwahl'},(istLabor()?[BOEDEN[BOEDEN.length-1],...BOEDEN.slice(0,-1)]:BOEDEN).map(([k,t])=>h('button',{'aria-pressed':String(bodenArt()===k),on:{click:()=>{const t=raumTeilt().length?raumTrennen():'';if(room())room().boden=k;else db.set.boden=k;save();render();neu();if(t)toast('„'+room().name+'“ ist jetzt ein eigener Raum.'+t,true);}}},h('i',{class:'bodm','data-b':k}),t))),
    h('div',{class:'row',style:'margin-top:18px'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'))],{w:680});
}
/* Aussehen: jeder Raum hat seines, freie Räume beginnen mit der Draufsicht */
const stil=(r=room())=>GLAS()?'comic':r?(r.stil==='comic'||r.stil==='drauf'?r.stil:r.typ==='frei'?'drauf':'comic'):'comic';
const dm=(d,p)=>d.sonder?SONDER:p;
 // Größe eines Tisches: {dw,dh}
/* q: Auf welcher Seite des Tisches der Stuhl steht, gedreht gegenüber der normalen Seite (0, 90, −90). So bleibt an Gruppentischen die Seite zur Tafel frei. */
const quer=d=>Math.abs(d.q||0)%180===90,sitzR=d=>(d.r||0)+(d.q||0);
const fest=p=>p.desks.filter(d=>!d.sonder);
const ohneS=p=>({...p,desks:fest(p)});
/* Wände: ohne echte Maße füllt der Raum die ganze Fläche, mit echten Maßen steht s für einen Meter */
function wand(r=room()){
  if(r&&r.mass&&r.mass.an){const s=Math.min(WW/r.mass.b,WH/r.mass.t),w=r.mass.b*s,t=r.mass.t*s;return{x0:(WW-w)/2,y0:(WH-t)/2,x1:(WW+w)/2,y1:(WH+t)/2,s};}
  return{x0:0,y0:0,x1:WW,y1:WH,s:0};
}
const pultVon=(r=room())=>{const w=wand(r),g=w.s?{w:1.6*w.s,h:.7*w.s}:{w:PULT.w,h:PULT.h};return{x:PULT.x,y:w.s?w.y1-.55*w.s:PULT.y,r:0,...(r&&r.pult||{}),...g};};
const waende=r=>{if(!r.wand)r.wand=[{id:'t1',t:'tafel',s:2,f:.5}];return r.wand;};
/* ----- Tische aufstellen ----- */
/* Tischform je Raum: b und t sind Faktoren für Breite und Tiefe eines Platzes. Mit echten Raummaßen gelten die Zentimeter. */
const tm=r=>{const f=r&&r.form||{};return{TW:112*(f.b||1),TH:104*(f.t||1)};};
const rasterGap=(rows,dh)=>{const[t,g]=RASTER[Math.min(rows,7)];return g+(t-dh)*.4;},RASTER={1:[178,82],2:[178,82],3:[178,82],4:[134,64],5:[106,48],6:[88,36],7:[76,36]};
function rasterMass(cfg,r){
  const cols=cfg.links+cfg.rechts,gang=cfg.links&&cfg.rechts?74:0,breit=Math.floor((1306-gang)/cols-8),dw0=Math.min(112,breit),t=RASTER[Math.min(cfg.rows,7)][0],f=r&&r.form||{};
  const dw=Math.min(breit,dw0*(f.b||1)),dh=Math.min(t,Math.min(t,dw0*1.15)*(f.t||1));return{dw,dh,gap:rasterGap(cfg.rows,dh)};
}
function reihen(rows,links,rechts,r,alt){ // alt: {dw,dh} eines vorhandenen Plans, um seine alten Plätze zu finden
  const W=wand(r),cols=links+rechts,b=W.x1-W.x0;let dw,dh,gap,gang=links&&rechts?74:0,luft=8;
  if(W.s){dw=r.mass.tb/100*W.s;dh=r.mass.tt/100*W.s;luft=3;gang=links&&rechts?Math.max(20,Math.min(1.2*W.s,b-cols*(dw+luft)-30)):0;gap=clamp((W.y1-W.y0-1.7*W.s-rows*dh)/rows,24,1.0*W.s);}
  else({dw,dh,gap}=alt?{...alt,gap:rasterGap(rows,alt.dh)}:rasterMass({rows,links,rechts},r));
  const u=W.s?W.y1-1.35*W.s:BODEN-14,lage=(q,c)=>{
    const br=cols*(dw+luft)-luft+gang;let x=WW/2-br/2+dw/2+c*(dw+luft);if(gang&&c>=links)x+=gang;return{x,y:u-dh/2-q*(dh+gap)};};
  const desks=[];for(let q=0;q<rows;q++)for(let c=0;c<cols;c++){const id=uid();desks.push({id,...lage(q,c),r:0,g:id});}
  return{desks,dw,dh,cfg:{rows,links,rechts},raster:true,echt:!!W.s};
}
function zellen(cfg,r){return reihen(cfg.rows,cfg.links,cfg.rechts,r).desks.map(d=>({x:d.x,y:d.y}));}
function block(n,x,y,dw=TW,dh=TH){
  const g=uid(),o=[],c=n===6?3:n===1?1:2,r=n===1?1:2;
  for(let j=0;j<r;j++)for(let i=0;i<c;i++)o.push({id:uid(),x:x+(i-(c-1)/2)*dw,y:y+(j-(r-1)/2)*dh,r:r===2&&j===1?180:0,g});
  return o;
}
function gruppen(n,anzahl,r){
  const{TW,TH}=tm(r);
  const kopf=stil(r)==='drauf'?26:0,bw=(n===6?3:n===1?1:2)*TW,bh=(n===1?1:2)*TH+34+kopf*(n===1?1:2);
  let best=1,wert=-1;
  for(let c=1;c<=Math.min(anzahl,11);c++){const z=Math.ceil(anzahl/c),fx=(WW-40-c*bw)/(c+1),fy=(BODEN-20-z*bh)/(z+1);const w=Math.min(fx,fy*1.4);if(fx>=6&&fy>=0&&w>wert){wert=w;best=c;}}
  if(wert<0)best=Math.min(11,Math.ceil(Math.sqrt(anzahl*1.7)));
  const z=Math.ceil(anzahl/best),desks=[],px=Math.min((WW-20)/best,bw+190),py=Math.min((BODEN-6)/z,bh+110);
  for(let i=0;i<anzahl;i++){const q=Math.floor(i/best),im=Math.min(best,anzahl-q*best),c=i%best;
    desks.push(...block(n,WW/2+(c-(im-1)/2)*px,BODEN-py/2-q*py+8,TW,TH));}
  return passeMass({desks,dw:TW,dh:TH,cfg:null,raster:false,echt:false},r,{x0:0,y0:0,x1:WW,y1:WH});
}
/* Vierer-, Sechser- und Einzeltische zusammen: große Gruppen hinten, Einzeltische vorn, Lücken möglichst gleich */
function gemischt(a,r){
  const{TW,TH}=tm(r),arten=[[4,a.g4],[6,a.g6],[1,a.g1]].filter(x=>x[1]);if(arten.length<2)return gruppen(arten.length?arten[0][0]:4,arten.length?arten[0][1]:1,r);
  const kopf=stil(r)==='drauf'?26:0,gross=[...Array(a.g6).fill(6),...Array(a.g4).fill(4)],klein=Array(a.g1).fill(1),br=n=>(n===6?3:n===1?1:2)*TW,ho=n=>(n===1?1:2)*(TH+kopf)+34;
  const reihe=(l,z)=>{const R=Array.from({length:z},()=>[]);for(const n of l)R.reduce((x,y)=>y.reduce((s,q)=>s+br(q)+60,0)<x.reduce((s,q)=>s+br(q)+60,0)?y:x).push(n);return R.map(q=>{const li=[],re=[];q.forEach((n,i)=>i%2?re.unshift(n):li.push(n));return[...li,...re];});};
  let best=null;for(let z=gross.length?1:0;z<=Math.min(gross.length,5);z++)for(let k=klein.length?1:0;k<=Math.min(klein.length,6);k++){
    const R=[...reihe(gross,z),...reihe(klein,k)].filter(q=>q.length),fx=Math.min(...R.map(q=>(WW-40-q.reduce((s,n)=>s+br(n),0))/(q.length+1))),fy=(BODEN-20-R.reduce((s,q)=>s+ho(q[0]),0))/(R.length+1),w=Math.min(fx,fy*1.4,120)+Math.min(fx,fy*1.4)*.01;if(!best||w>best.w)best={w,R,fy};}
  const desks=[],luft=clamp(best.fy,4,120);let y=BODEN-8-Math.max(8,Math.min(luft,40));
  for(const q of [...best.R].reverse()){const b=q.reduce((s,n)=>s+br(n),0),fx=Math.min((WW-40-b)/(q.length+1),190);let x=WW/2-(b+fx*(q.length-1))/2;for(const n of q){desks.push(...block(n,x+br(n)/2,y-ho(n)/2+17,TW,TH));x+=br(n)+fx;}y-=ho(q[0])+luft;}
  return passeMass({desks,dw:TW,dh:TH,cfg:null,raster:false,echt:false},r,{x0:0,y0:0,x1:WW,y1:WH});
}
/* Wie viele Tische welcher Art stehen da? Zusammengeschobene zählen als das, woraus sie bestehen */
function zaehleTische(p){
  const o={g4:0,g6:0,g1:0},m={};for(const d of fest(p))m[d.g]=(m[d.g]||0)+1;
  for(let n of Object.values(m)){if(n%4===0){o.g4+=n/4;continue;}while(n>=6){o.g6++;n-=6;}if(n>=4){o.g4++;n-=4;}o.g1+=n;}return o;
}
/* Plätze einer Gruppe strecken oder stauchen, die Gruppe bleibt, wo sie ist (oder rückt nach n) */
function streckeGruppe(t,fx,fy,n){const m=mitte(t),bas=t[0].r;n=n||m;for(const d of t){const[a,b]=rotp(d.x-m.x,d.y-m.y,-bas),s=d.sonder?[a,b]:[a*fx,b*fy],q=rotp(s[0],s[1],bas);d.x=n.x+q[0];d.y=n.y+q[1];}}
const gruppenVon=p=>[...new Set(p.desks.map(d=>d.g))].map(g=>p.desks.filter(d=>d.g===g));
/* Reihen im Raster auf neue Platzgröße bringen: jeder Tisch bleibt in seiner Zelle, Lücken bleiben Lücken */
function rasterNeu(p,r,neu){
  const c=p.cfg,A=reihen(c.rows,c.links,c.rechts,r,{dw:p.dw,dh:p.dh}).desks,N=reihen(c.rows,c.links,c.rechts,r).desks,fx=neu.dw/p.dw,fy=neu.dh/p.dh;
  for(const t of gruppenVon(p)){if(t[0].sonder)continue;const m=mitte(t);let b=0,bd=1e9;A.forEach((z,i)=>{const e=Math.hypot(z.x-m.x,z.y-m.y);if(e<bd){bd=e;b=i;}});streckeGruppe(t,fx,fy,{x:N[b].x+m.x-A[b].x,y:N[b].y+m.y-A[b].y});}
  p.dw=neu.dw;p.dh=neu.dh;
}
/* Schmäler, breiter, kürzer, länger: gilt für den aktuellen Plan und für alles, was in diesem Raum neu aufgestellt wird */
function tischForm(b,t){
  const p=plan(),r=room(),f={b:1,t:1,...r.form};if(!p||r.zu||wand(r).s)return;
  const n=b||t?{b:clamp(f.b+b*.08,.6,1.24),t:clamp(f.t+t*.08,.6,1.4)}:{b:1,t:1},fx=n.b/f.b,fy=n.t/f.t;
  if(p.cfg){const a=rasterMass(p.cfg,r),z=rasterMass(p.cfg,{form:n});if(Math.abs(a.dw-z.dw)<.5&&Math.abs(a.dh-z.dh)<.5)return toast(b+t>0?'Größer geht es hier nicht':b||t?'Kleiner geht es nicht':'Das ist schon die normale Form');undoPlan('Tischform');r.form=n;rasterNeu(p,r,z);}
  else{if(Math.abs(fx-1)<.001&&Math.abs(fy-1)<.001)return toast(b+t>0?'Größer geht es hier nicht':b||t?'Kleiner geht es nicht':'Das ist schon die normale Form');undoPlan('Tischform');r.form=n;gruppenVon(p).forEach(g=>streckeGruppe(g,fx,fy));p.dw*=fx;p.dh*=fy;}
  S.dirty=true;save();render();
}
/* Tischgröße und Lage an die eingestellten Raummaße anpassen; Gruppen bleiben zusammen */
function passeMass(p,r,alt){
  const{TW,TH}=tm(r),W=wand(r),dw=W.s?r.mass.tb/100*W.s:TW,dh=W.s?r.mass.tt/100*W.s:TH;alt=alt||(p.wand||{x0:0,y0:0,x1:WW,y1:WH});
  if(p.cfg){if(!!p.echt!==!!W.s||p.echt){const n=reihen(p.cfg.rows,p.cfg.links,p.cfg.rechts,r),ord=l=>[...l].sort((a,b)=>b.y-a.y||a.x-b.x),z=ord(n.desks);ord(fest(p)).forEach((d,i)=>{if(z[i]){d.x=z[i].x;d.y=z[i].y;d.r=0;}});p.dw=n.dw;p.dh=n.dh;p.echt=n.echt;}}
  else if(W.s||p.echt){
    const fx=dw/p.dw,fy=dh/p.dh,map=(x,y)=>({x:W.x0+(x-alt.x0)/(alt.x1-alt.x0)*(W.x1-W.x0),y:W.y0+(y-alt.y0)/(alt.y1-alt.y0)*(W.y1-W.y0)});
    for(const g of new Set(p.desks.map(d=>d.g))){const t=p.desks.filter(d=>d.g===g),m=mitte(t),n=map(m.x,m.y),bas=t[0].r;
      for(const d of t){const[a,b]=rotp(d.x-m.x,d.y-m.y,-bas),s=d.sonder?[a,b]:[a*fx,b*fy],q=rotp(s[0],s[1],bas);d.x=n.x+q[0];d.y=n.y+q[1];}}
    p.dw=dw;p.dh=dh;p.echt=!!W.s;
  }
  p.wand={x0:W.x0,y0:W.y0,x1:W.x1,y1:W.y1};return p;
}
const ecken=(d,p)=>{const{dw,dh}=dm(d,p);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const[x,y]=rotp(a*dw/2,b*dh/2,d.r||0);return{x:d.x+x,y:d.y+y};});};
function huelle(l,p){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const d of l)for(const e of ecken(d,p)){x0=Math.min(x0,e.x);x1=Math.max(x1,e.x);y0=Math.min(y0,e.y);y1=Math.max(y1,e.y);}return{x0,y0,x1,y1};}
function zuEng(p,r){const W=wand(r),B=huelle(p.desks,p);if(B.x0<W.x0-2||B.x1>W.x1+2||B.y0<W.y0-2||B.y1>W.y1+2)return true;
  for(let i=0;i<p.desks.length;i++)for(let j=0;j<i;j++)if(p.desks[i].g!==p.desks[j].g&&ueber(p.desks[i],p.desks[j],p,4))return true;return false;}
const ordne=l=>[...l].sort((a,b)=>b.y-a.y||a.x-b.x);
function setzePlan(neu,cid,rid,vid=null){
  if(S.rallg&&cid===undefined&&rid===undefined)return grundSetz(neu,vid);cid=cid===undefined?db.set.cid:cid;rid=rid===undefined?db.set.rid:rid;
  const k=cid+'|'+rid,T=S.entwurf&&db.entwurf[k]?'entwurf':'plans',alt=db[T][k],p=db[T][k]={...(T==='entwurf'?{ab:alt.ab,t:alt.t}:{}),...neu,seats:{},hist:alt?alt.hist:[],merk:alt&&alt.merk||{},vid,fix:alt&&alt.fix||[],...(alt&&alt.ub?{ub:alt.ub}:{}),...(neu.zu||alt&&alt.zu?{zu:neu.zu||alt.zu}:{}),...(alt&&alt.tabu?{tabu:alt.tabu}:{}),...(alt&&alt.an?{an:alt.an}:{})};
  if(alt){
    if(alt.vid)p.merk[alt.vid]=clone(alt.seats);
    const c=cls(cid),da=new Set(p.desks.map(d=>d.id)),kennt=s=>c.students.some(x=>x.id===s),mk=vid&&p.merk[vid],sitzt=new Set();
    if(mk)for(const d in mk)if(da.has(d)&&kennt(mk[d])&&!sitzt.has(mk[d])){p.seats[d]=mk[d];sitzt.add(mk[d]);}
    const wer=ordne(fest(alt)).map(d=>alt.seats[d.id]).filter(s=>s&&!sitzt.has(s)),ziel=ordne(fest(p)).filter(d=>!p.seats[d.id]);wer.forEach((s,i)=>{if(ziel[i])p.seats[ziel[i].id]=s;});
  }
  return p;
}
/* ----- Einrasten wie Magnete ----- */
const gruppe=(p,d)=>p.desks.filter(x=>x.g===d.g);
function einrasten(p,mov){
  const ids=new Set(mov.map(d=>d.id)),still=p.desks.filter(d=>!ids.has(d.id)&&!d.sonder),W=p.dw,H=p.dh,nah=Math.min(36,W*.33);let best=null;
  if(p.desks.some(d=>ids.has(d.id)&&d.sonder))return null;
  for(const m of mov)for(const s of still){
    if(Math.hypot(m.x-s.x,m.y-s.y)>W+H)continue;
    const[lx,ly]=rotp(m.x-s.x,m.y-s.y,-s.r),dr=norm(m.r-s.r),q=Math.round(dr/90)*90;
    if(Math.abs(norm(dr-q))>25)continue; // bewusst schräg gestellte Tische bleiben schräg
    const quer=Math.abs(q)%180===90,hw=(quer?H:W)/2,hh=(quer?W:H)/2,cand=[];
    for(const sx of[-1,1])for(const oy of[0,H/2-hh,hh-H/2,H/2,-H/2])cand.push([sx*(W/2+hw),oy]);
    for(const sy of[-1,1])for(const ox of[0,W/2-hw,hw-W/2,W/2,-W/2])cand.push([ox,sy*(H/2+hh)]);
    for(const[cx,cy]of cand){
      const dist=Math.hypot(lx-cx,ly-cy)+((cx===0||cy===0)?0:5);if(dist>nah||best&&dist>=best.dist)continue;
      const[ox,oy]=rotp(cx,cy,s.r),dreh=norm(s.r+q-m.r);
      const neu=mov.map(d=>{const[a,b]=rotp(d.x-m.x,d.y-m.y,dreh);return{id:d.id,x:s.x+ox+a,y:s.y+oy+b,r:norm(d.r+dreh)};});
      if(neu.some(n=>still.some(f=>ueber(n,f,p))))continue;
      best={dist,neu,g:s.g};
    }
  }
  return best;
}
function ueber(a,b,p,luft=12){
  const A=dm(a,p),B=dm(b,p),[x,y]=rotp(a.x-b.x,a.y-b.y,-b.r),t=norm(a.r-b.r)*Math.PI/180,c=Math.abs(Math.cos(t)),s=Math.abs(Math.sin(t));
  return Math.abs(x)<B.dw/2+(A.dw*c+A.dh*s)/2-luft&&Math.abs(y)<B.dh/2+(A.dw*s+A.dh*c)/2-luft;
}
/* ----- Zeichnungen ----- */
function zufall(seed){let s=0;for(const c of String(seed))s=(s*31+c.charCodeAt(0))%2147483647;s=s||7;return()=>(s=s*16807%2147483647)/2147483647;}
function skizze(x,y,w,hh){const r=Math.min(14,w*.2,hh*.26);return`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+hh-r}Q${x+w} ${y+hh} ${x+w-r} ${y+hh}H${x+r}Q${x} ${y+hh} ${x} ${y+hh-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`;}
function tischGlas(d,W,H,leer){
  const w2=quer(d)?H:W,h2=quer(d)?W:H,cw=Math.min(46,Math.round(w2*.4)),dreh=d.q?`transform="translate(${W/2} ${H/2}) rotate(${d.q}) translate(${-w2/2} ${-h2/2})"`:'';
  const d3=blick3()!==null;return`<svg width="${W}" height="${H}" fill="none"><rect ${d3?'display="none"':''} ${dreh} x="${(w2-cw)/2}" y="-8" width="${cw}" height="6" rx="3" fill="${d.sonder?'#ffb45e':leer?'var(--kr)':'var(--stuhl)'}"/><rect x="2.500" y="2.500" width="${W-5}" height="${H-5}" rx="${d3?istLabor()?6:11:18}" fill="${d.sonder?'var(--ksf)':leer?'var(--kl)':'var(--kf)'}" stroke="var(${leer?'--klr':'--kr'})" stroke-width="1.5" ${leer?'stroke-dasharray="7 7"':''}/></svg>`;
}
function tischBild(d,W,H,leer){
  if(GLAS())return tischGlas(d,W,H,leer);
  const w2=quer(d)?H:W,h2=quer(d)?W:H,cw=Math.min(54,Math.round(w2*.46)),cx=(w2-cw)/2,s=d.sonder,dreh=d.q?`transform="translate(${W/2} ${H/2}) rotate(${d.q}) translate(${-w2/2} ${-h2/2})"`:'';
  if(stil()==='comic')return`<svg width="${W}" height="${H}" fill="none" stroke="var(--strich)" stroke-width="2.6" stroke-linejoin="round" ${leer&&!s?'opacity=".45"':''}><path ${blick3()!==null?'display="none"':''} ${dreh} d="${skizze(cx,-14,cw,22,d.id+'s')}" fill="${s?'var(--sstuhl)':leer?'var(--tisch)':'var(--stuhl)'}"/><path d="${skizze(1.5,1.5,W-3,H-3,d.id)}" fill="${s?'var(--stisch)':'var(--tisch)'}" ${leer?'stroke-dasharray="9 7"':''}/></svg>`;
  return`<svg width="${W}" height="${H}"><rect ${blick3()!==null?'display="none"':''} ${dreh} x="${cx}" y="-21" width="${cw}" height="32" rx="10" fill="${s?'#c0672a':'#33688f'}" ${leer?'opacity=".75"':''}/><rect width="${W}" height="${H}" rx="${s?6:1.5}" fill="${s?'var(--stisch)':'var(--tisch)'}"/><rect x=".75" y=".75" width="${W-1.5}" height="${H-1.5}" rx="${s?6:1.5}" fill="none" stroke="var(--tischr)" stroke-opacity=".45" stroke-width="1.5"/></svg>`;
}
function pultBild(w,hh){
  if(GLAS())return`<svg width="${w}" height="${hh}"><rect x="1" y="1" width="${w-2}" height="${hh-2}" rx="${blick3()===null?18:7}" fill="var(--pf)"/></svg>`;
  const c=stil()==='comic',m=hh/2,b=Math.min(hh-20,40),R=Math.min(14,hh*.24),x=w-Math.max(30,w*.14),bx=w*.07;
  return`<svg width="${w}" height="${hh}" fill="none" stroke-linejoin="round" ${c?'stroke="#1a1a1a" stroke-width="3"':''}>${c?`<path d="${skizze(2,2,w-4,hh-4,'pult',3)}" fill="#ffd84d"/>`:`<rect width="${w}" height="${hh}" rx="5" fill="#a87342"/>`}<g transform="translate(${bx} ${m-b/2}) rotate(${c?-5:0} ${b*.6} ${b/2})"><rect width="${b*1.2}" height="${b}" rx="2" fill="${c?'#a9d8ff':'#fff'}"/><path d="M${b*.2} ${b*.3}h${b*.8}M${b*.2} ${b*.55}h${b*.55}" stroke="${c?'#1a1a1a':'#8aa0ab'}" stroke-width="2"/></g><path d="M${x+R} ${m-5}c${R*.8}-3 ${R*.8} 11 0 9" ${c?'':'stroke="#fff" stroke-width="3"'}/><circle cx="${x}" cy="${m}" r="${R}" fill="#fff"/><circle cx="${x}" cy="${m}" r="${R*.6}" fill="#7a4a2b" ${c?'':'stroke="none"'}/></svg>`;
}
const WMASS={tafel:{l:340,n:'Tafel'},fenster:{l:190,n:'Fenster'},tuer:{l:96,n:'Tür'}};
function wandBild(t,l){
  if(GLAS()&&t==='tafel')return`<svg width="${l}" height="30" style="overflow:visible"><rect width="${l}" height="28" rx="14" fill="#1f7a5c"/></svg>`;
  if(GLAS()&&t==='fenster')return`<svg width="${l}" height="30" style="overflow:visible"><rect y="10" width="${l}" height="10" rx="5" fill="var(--fen)"/></svg>`;
  if(GLAS()&&S.mode!=='tische')return`<svg width="${l}" height="30" style="overflow:visible"><rect y="10" width="${l}" height="10" rx="5" fill="var(--tuer)"/></svg>`;
  const c=stil()==='comic',st='var(--wandl)';
  if(t==='tafel')return`<svg width="${l}" height="30" style="overflow:visible" fill="none">${c?`<path d="${skizze(1,1,l-2,27,'tafel')}" fill="#2f6b52" stroke="#1a1a1a" stroke-width="3"/>`:`<rect width="${l}" height="28" rx="3" fill="#8a5a30"/><rect x="4" y="4" width="${l-8}" height="20" fill="#24513f"/>`}</svg>`;
  if(t==='fenster')return`<svg width="${l}" height="30" style="overflow:visible" fill="none" stroke="${st}" stroke-width="2.500"><rect x="1" y="9" width="${l-2}" height="13" fill="#bfe4fb"/><path d="M${l/2} 9v13M8 15.500H${l-8}" stroke-width="1.600"/></svg>`;
  if(S.mode!=='tische')return`<svg width="${l}" height="30" style="overflow:visible" stroke="${st}" stroke-width="2.500"><rect x="1" y="8" width="${l-2}" height="14" rx="2" fill="#d9a566"/><circle cx="${l-13}" cy="15" r="3" fill="${st}" stroke="none"/></svg>`;
  return`<svg width="${l}" height="30" style="overflow:visible" fill="none" stroke="${st}" stroke-width="2.500"><rect x="0" y="9" width="${l}" height="13" fill="var(--boden)" stroke="none"/><path d="M0 7v17M${l} 7v17" stroke-width="4"/><path d="M2 22V${l*.62}" stroke-width="5" stroke-linecap="round"/><path d="M2 ${l*.62}A${l*.96} ${l*.6} 0 0 0 ${l-2} 22" stroke-dasharray="5 6"/></svg>`;
}
/* ===== Plan zeichnen ===== */
function kasten(p,r=room()){ // alles, was im Unterricht zu sehen sein muss
  const q=pultVon(r),B=huelle(p.desks,p),kopf=stil(r)==='drauf'?30:18,e=r&&r.digi&&digiVon(r),P=[huelle([q],{dw:q.w,dh:q.h}),...(e?[huelle([e],{dw:e.w,dh:e.h+34})]:[])];
  return{x0:Math.min(B.x0-kopf*.6,...P.map(a=>a.x0)),y0:Math.min(B.y0-kopf,...P.map(a=>a.y0-4)),x1:Math.max(B.x1+kopf*.6,...P.map(a=>a.x1)),y1:Math.max(B.y1+kopf,...P.map(a=>a.y1))};
}
function rahmen(p,r=room()){ // Rechteck der Wände: beim Tischestellen der ganze Raum, im Unterricht eng um die Tische
  if(S.mode==='tische'&&(S.rtab!=='raum'||!p.desks.length))return wand(r);
  const k=kasten(p,r),m=waende(r).length?15:0;return{x0:k.x0-m,y0:k.y0-m,x1:k.x1+m,y1:k.y1+m,s:0};
}
function zoom(){
  const st=$('#stage'),b={width:st.offsetWidth,height:st.offsetHeight},p=sichtPlan(plan()),r=room();if(!b.width)return;
  let{x0,y0,x1,y1}=p&&p.desks.length?rahmen(p,r):{x0:0,y0:0,x1:WW,y1:WH};const m=waende(r||{}).length||S.mode==='tische'?(S.mode==='tische'?18:9):4;
  x0-=m;y0-=m;x1+=m;y1+=m;if(gedreht())[x0,x1,y0,y1]=[WW-x1,WW-x0,WH-y1,WH-y0];
  const w3=blick3(),dw=U.w||0,dr={dw,dc:Math.cos(dw*Math.PI/180),ds:Math.sin(dw*Math.PI/180)};V.d=null;
  if(w3!==null&&p&&r){const g=S.kipp!=null?S.kipp:w3,a=g*Math.PI/180,K=(S.rl=S.rl||raumLage(p,r)).K;V.d={...dr,w:g,c:Math.cos(a),s:Math.sin(a),cx:(K.x0+K.x1)/2,cy:(K.y0+K.y1)/2,A:augeFuer(g),h:TISCHH};({x0,x1,y0,y1}=raumRand(K,g));}
  else if(dw&&p&&p.desks.length){V.d={...dr,w:0,c:1,s:0,cx:(x0+x1)/2,cy:(y0+y1)/2,A:2300,h:0,flach:true};const E=[pro(x0,y0,0),pro(x1,y0,0),pro(x1,y1,0),pro(x0,y1,0)];x0=Math.min(...E.map(q=>q.x));x1=Math.max(...E.map(q=>q.x));y0=Math.min(...E.map(q=>q.y));y1=Math.max(...E.map(q=>q.y));}
  const bar=$('#bar'),neben=!bar.hidden&&bar.classList.contains('neben'),rechts=neben?bar.offsetWidth+10:0,unten=bar.hidden||neben?6:bar.offsetHeight+14,hh=b.height-unten-6,w=b.width-12-rechts;
  const k=Math.min(w/(x1-x0),hh/(y1-y0),1.5),ox=6+(w-(x1-x0)*k)/2-x0*k,oy=6+(hh-(y1-y0)*k)/2-y0*k;
  if(S.halt){const H=typeof S.halt==='function'?S.halt():S.halt;U.z=H.k/k;U.x=H.ox-ox*U.z;U.y=H.oy-oy*U.z;}
  else if(U.z===1){U.x=0;U.y=0;}
  else if(!S.frei){const L=(x0*k+ox)*U.z,R=(x1*k+ox)*U.z,T=(y0*k+oy)*U.z,B=(y1*k+oy)*U.z,H=b.height-unten;U.x=R-L>w?clamp(U.x,w-R-30,30-L):(w+12-R-L)/2;U.y=B-T>H?clamp(U.y,H-B-30,30-T):(H-B-T)/2;}
  V.k=k*U.z;V.ox=ox*U.z+U.x;V.oy=oy*U.z+U.y;
  st.style.setProperty('--tb',(bar.hidden||neben?12:bar.offsetHeight+16)+'px');st.style.setProperty('--tr',rechts+8+'px');
  weltLage(V.d&&WQ);clearTimeout(S.zs);if(V.d&&scharf3()!==WQ)S.zs=setTimeout(()=>weltLage(scharf3()),220);for(const q of $$('#world,#world2'))q.style.setProperty('--xs',Math.max(1,.7/V.k).toFixed(3));$('#ganz').hidden=Math.abs(U.z-1)<=.02&&!dw&&U.g==null;if(S.mode==='tische')dingMark();if(S.fak)fakOrt();
  const bm=(!V.d||V.d.flach)&&BODM[bodenArt()]||stil()==='drauf'&&bodenArt()==='karo'&&[118,118];if(bm){st.style.backgroundSize=`${bm[0]*V.k}px ${bm[1]*V.k}px`;st.style.backgroundPosition=`${V.ox}px ${V.oy}px`;}else{st.style.backgroundSize='';st.style.backgroundPosition='';}
}
/* Ist neben dem Plan mehr Platz als darunter? Dann stehen die Knöpfe von „Umsetzen“ rechts. */
/* Handy? 'hoch', 'quer' oder nichts. Dieselben Grenzen stehen in den Stilen. */
const handy=()=>innerHeight>=innerWidth?innerWidth<=600?'hoch':'':innerHeight<=500?'quer':'';
function barNeben(p=plan()){
  if(handy()==='quer'&&p&&p.desks.length&&['sitz','bez','tische'].includes(S.mode))return true;
  if(S.mode!=='sitz'||!p||!p.desks.length)return false;const b=$('#stage').getBoundingClientRect(),K=rahmen(p,room()),B=K.x1-K.x0+18,H=K.y1-K.y0+18;
  return Math.min((b.width-250)/B,(b.height-12)/H,1.5)>Math.min((b.width-12)/B,(b.height-110)/H,1.5)*1.03;
}
/* Doppeltipp auf einen Tisch: sanft heranzoomen, noch einmal führt zurück zur Übersicht */
function zoomFahrt(z,x,y){
  const a={...U};cancelAnimationFrame(S.zf);if(ruhig.matches){Object.assign(U,{z,x,y});if(!S.fak)S.frei=!!S.frd;return zoom();}
  const t0=performance.now(),lauf=t=>{const f=clamp((t-t0)/340,0,1),e=f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2;U.z=a.z+(z-a.z)*e;U.x=a.x+(x-a.x)*e;U.y=a.y+(y-a.y)*e;if(f>=1&&z===1){U.z=1;U.x=U.y=0;}if(f>=1&&!S.fak)S.frei=!!S.frd;zoom();if(f<1)S.zf=requestAnimationFrame(lauf);};S.zf=requestAnimationFrame(lauf);
}
function zoomTisch(d){
  const p=plan(),t=gruppe(p,d),b=$('#stage').getBoundingClientRect(),bar=$('#bar'),unten=bar.hidden?6:bar.offsetHeight+14;let K=huelle(t.length>8?[d]:t,p);if(t.length<2||t.length>8){const w=p.dw*1.25;K={x0:K.x0-w,x1:K.x1+w,y0:K.y0-p.dh*.3,y1:K.y1+p.dh*.3};}
  const e=[vp({x:K.x0,y:K.y0}),vp({x:K.x1,y:K.y1})];if(V.d){const q=[[0,0],[0,1],[1,0],[1,1]].map(([a,b])=>pro(e[a].x,e[b].y,V.d.h));e[0]={x:Math.min(...q.map(o=>o.x)),y:Math.min(...q.map(o=>o.y))};e[1]={x:Math.max(...q.map(o=>o.x)),y:Math.max(...q.map(o=>o.y))};}
  const x0=Math.min(e[0].x,e[1].x)-34,x1=Math.max(e[0].x,e[1].x)+34,y0=Math.min(e[0].y,e[1].y)-38,y1=Math.max(e[0].y,e[1].y)+38,k0=V.k/U.z,ox=(V.ox-U.x)/U.z,oy=(V.oy-U.y)/U.z,H=b.height-unten,z=clamp(Math.min(b.width/(x1-x0),H/(y1-y0))/k0,1.3,ZMAX);
  zoomFahrt(z,b.width/2-((x0+x1)/2*k0+ox)*z,H/2-((y0+y1)/2*k0+oy)*z);
}
const zoomZurueck=()=>zoomFahrt(db.set.z||1,0,0);
/* Größer als „alles zu sehen“ gilt nur für den Moment. Kleiner gezogen bleibt der Plan so, bis man „Alles zeigen“ antippt. */
const ZMIN=.3,ZMAX=5,zoomWeg=ganz=>{U.z=!ganz&&db.set.z||1;U.x=U.y=0;U.w=0;U.g=null;S.halt=null;S.dreh3=false;S.fak=null;S.frei=!!S.frd;document.body.removeAttribute('data-kippt');cancelAnimationFrame(S.wf);cancelAnimationFrame(S.zf);};
function zoomMerk(){if(Math.abs(U.z-1)<=.02){U.z=1;zoom();}if(S.mode==='tische'||S.frd||U.w||U.g!=null)return;const z=U.z<1?U.z:null;if(z!==(db.set.z||null)){db.set.z=z;save();}}
function zeichen(ev){
  const z={'+':0,'-':0,o:0,H:0};for(const e of ev)if(e.k in z)z[e.k]++;
  const n=z['+']+z['-']+z.o+z.H;if(!n)return null;
  const G={'+':['p','+'],'-':['m','−'],o:['o','○'],H:['h','H']},out=h('div',{class:'mk'});
  if(n<=3)for(const e of ev){if(G[e.k])out.append(h('b',{class:G[e.k][0]},G[e.k][1]));}
  else for(const k of['+','-','o','H'])if(z[k])out.append(h('b',{class:G[k][0]},z[k]>1?h('span',{class:'t'},z[k]+' '):'',G[k][1]));
  return out;
}
const amSonder=(sid,l=aktiv())=>l&&l.sonder&&plan()?Object.keys(l.sonder).find(d=>l.sonder[d]===sid&&plan().desks.some(q=>q.id===d)):undefined;
/* Wer sitzt gerade an diesem Tisch? Sonderplätze gelten nur für die laufende Stunde. */
function sitzt(d,p=plan(),l=aktiv()){return d.sonder?l&&l.sonder&&l.sonder[d.id]||null:heuteSitz(p,l)[d.id]||null;}
function posDesk(e,d,p){const v=vp(d),{dw,dh}=dm(d,p);e.style.left=(v.x-dw/2)+'px';e.style.top=(v.y-dh/2)+'px';e.style.transform=`rotate(${v.r}deg)`;}
/* Ist eine Gruppe gewählt, treten alle anderen zurück, außer sie wechseln mit */
const blassD=(d,sid)=>!!(S.mehr&&S.mehr.length&&!S.sug&&S.mode==='sitz'&&!(sid&&S.mehr.includes(sid))&&!(S.mehrV&&S.mehrV.nach[d.id]));
function renderDesk(d,p,c,st,l,seats){
  const v=vp(d),sw=S.mode==='tische'&&!raumTab()?0:U.w||0,q=Math.round((v.r+sw)/90),odd=Math.abs(q)%2===1,{dw:W,dh:H}=dm(d,p),iw=odd?H:W,ih=odd?W:H,drauf=stil()==='drauf';
  const sid=d.sonder?sitzt(d,p,l):seats[d.id],s=sid&&stu(sid,c),leer=!s,ev=s&&l?l.ev.filter(e=>e.s===sid):[],weg=s&&l&&l.abs.includes(sid),fort=s&&!d.sonder&&l&&amSonder(sid,l)!==undefined;
  const zeig=S.data&&!S.lern,x=s&&st[sid],bg=zeig&&x?farbe(x.net):'',f=s&&!S.zeigen&&fotos[sid];
  const e=h('div',{class:'desk'+((weg||fort)&&S.mode!=='tische'?' weg':'')+(d.sonder?' sonder':''),'data-id':d.id,style:`width:${W}px;height:${H}px`},svg(tischBild(d,W,H,leer&&S.mode!=='tische')));
  posDesk(e,d,p);
  if(!d.sonder&&S.mode==='sitz'&&S.ziel&&!S.ziel.wahl&&istTabu(S.ziel.sid,d,p))e.classList.add('zup');
  if(!d.sonder&&TFA[d.tf])e.append(h('div',{class:'tfarb',style:'background:'+TFA[d.tf][1]}));
  /* Markierte Gruppe: dicker farbiger Rahmen, solange „Daten“ an ist */
  if(s&&!d.sonder&&!S.lern){const ga=S.mehr&&!S.sug&&S.mode==='sitz'?grpJetzt(c):null,hv=ga?ga.m.includes(sid)?[ga.f]:[]:S.data&&S.mode!=='tische'?starke(c).filter(g=>g.m.includes(sid)).map(g=>g.f):[];
    if(hv.length)e.append(h('div',{class:'stark',style:`border-color:${GF[hv[0]]};background:${GF[hv[0]]}40;${hv.length>1?`box-shadow:inset 0 0 0 5px ${GF[hv[1]]}`:''}`}));}
  const kg=drauf?Math.min(46,(quer(d)?H:W)*.47):0,ks=kg?Math.max(4,kg/2-6):0; // Kopf: Größe und wie weit er in den Tisch ragt
  const sq=q+Math.round((d.q||0)/90),seite=['top','right','bottom','left'][((sq%4)+4)%4],opp=s&&kg?`padding-${seite}:${ks+5}px;`:'';
  const inn=h('div',{class:'in',style:`width:${iw}px;height:${ih}px;left:${(W-iw)/2}px;top:${(H-ih)/2}px;transform:rotate(${-q*90}deg);${opp}`});
  if(s){
    const name=S.lern?(S.lern.zeig===sid?kurz(s,c):'?'):kurz(s,c),hin=S.ziel&&!S.ziel.wahl&&!d.sonder?S.ziel.map[d.id]:S.vers&&!S.mode&&S.versM&&!d.sonder?S.versM[d.id]:null,hier=S.mehr&&!S.sug&&S.mehrV&&S.mode==='sitz'&&!S.bildNur?S.mehrV.nach[d.id]:null,mk=hier?h('span',{class:'hins'},h('span',{class:'hin hier'},kurz(stu(hier,c),c)+' hierher')):hin?hinText(hin,iw-(opp&&(seite==='left'||seite==='right')?ks+5:0),ih-(opp&&(seite==='top'||seite==='bottom')?ks+5:0)-30):!weg&&!fort&&!S.lern&&!S.zeigen&&!S.sug&&(zeig||markenAn()&&(!S.mode||S.mode==='anw'))?zeichen(markenVon(sid,c).map(q=>q.e)):null,status=hin?'':weg?'fehlt':fort?'am Sonderplatz':S.mode==='anw'&&S.anw==='H'&&zeig&&hatH(sid,l)?'ohne HA':'';
    const gross=(S.zeigen||S.lern||S.mode==='umzug')&&!zeig&&!(f&&!drauf)&&!status&&!(S.ziel&&!S.ziel.wahl),breit=iw-(opp&&(seite==='left'||seite==='right')?ks+5:0),hoch=ih-(opp&&(seite==='top'||seite==='bottom')?ks+5:0),klein=breit<70,fs=klein?clamp(Math.min((breit-11)/(name.length*(drauf||GLAS()?.56:.46)),hoch*.34),8,13):clamp(Math.min((breit-16)/(name.length*(drauf||GLAS()?.56:.44)),hoch*.34),11,gross?30:drauf||GLAS()?19:22);if(klein)inn.classList.add('klein');
    if(gross)inn.classList.add('gross');
    const dran=!l||!zeig||weg||ev.some(k=>'+-o'.includes(k.k));
    inn.append(h('div',{class:'tag',style:`font-size:${fs}px;line-height:${Math.round(fs*1.36)}px;${bg?'color:#1a1a1a;background-color:'+bg:''}`},name,dran?null:h('i',{class:'offen',title:'heute noch nicht dran'})));
    if(drauf)inn.append(h('div',{class:'bod'},status?h('span',{class:'weg'},status):mk));
    else{const frei=ih-29-16,gr=Math.min(mk?56:78,frei,iw*(mk?.46:.8));inn.append(h('div',{class:'bod'},f&&gr>22?h('img',{class:'pic',src:f,alt:'',style:`width:${gr}px;height:${gr}px`}):'',status?h('span',{class:'weg'},status):mk));}
    if(S.mode==='sitz'&&!d.sonder&&isFix(sid,p))inn.append(h('i',{class:'festp',title:'fester Platz'},ic('schloss',20)));
    if(zeig&&s.fb&&s.fb.length&&!S.ziel)inn.append(h('i',{class:'foe'+(S.mode==='sitz'&&!d.sonder&&isFix(sid,p)?' neben':''),title:'Förderbedarf '+fbText(s)},s.fb.join(' ')));
    if(zeig&&!d.sonder&&S.mode==='sitz'&&S.wo&&S.wo[d.id]&&!(S.ziel&&!S.ziel.wahl)){const w=Object.keys(BEDC).filter(k=>s.bed&&s.bed[k]),at=anTische(p,anVon(p,sid)),t=tabuVon(p,sid).length,nein=bedFehler(s,S.wo[d.id]).length||istTabu(sid,d,p);if(w.length||at.length||t)inn.append(h('i',{class:'wo'+(nein?' nein':''),title:[w.length||at.length?'soll sitzen: '+[...at.map(x=>'an '+x.l),...w.map(k=>bedText(s,k))].join(', '):'',t?mehr(t,'Platz','Plätze')+' gesperrt':''].filter(Boolean).join('; ')},[...anKurz(p,anVon(p,sid)),...w.map(k=>BEDC[k]+(k==='pult'?' '+s.bed.pult:''))].slice(0,2).join(', '),t?svg('<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7" cy="7" r="5.600"/><path d="M3 3l8 8"/></svg>'):null));}
    if(zeig&&!weg&&!d.sonder&&!S.ziel&&S.still&&S.still[sid]>=STILL)inn.append(h('i',{class:'still',title:'seit '+S.still[sid]+' Stunden nicht gemeldet'},ic('still',20)));
  }else if(S.ziel&&!S.ziel.wahl&&S.ziel.map[d.id])inn.append(h('div',{class:'bod'},hinText(S.ziel.map[d.id],iw,ih-10)));
  else if(S.vers&&!S.mode&&S.versM&&S.versM[d.id])inn.append(h('div',{class:'bod'},hinText(S.versM[d.id],iw,ih-10)));
  else if(d.sonder)inn.append(h('div',{class:'bod'},h('span',{class:'weg'},'Sonderplatz')));
  else if(istZu(d,p)){e.classList.add('zup');inn.append(h('div',{class:'bod'},h('span',{class:'zut'},ic('schloss',22),'gesperrt')));}
  e.append(inn);
  if(kg&&s&&!fort){
    const[kx,ky]=rotp(0,-((quer(d)?W:H)/2-ks+kg/2),d.q||0),stl=`left:${W/2+kx-kg/2}px;top:${H/2+ky-kg/2}px;width:${kg}px;height:${kg}px;transform:rotate(${-v.r-sw}deg);`;
    e.append(f?h('img',{class:'kopf',src:f,alt:'',style:stl}):h('div',{class:'kopf',style:stl+`font-size:${kg*.36}px;line-height:${kg-6}px`},S.lern&&S.lern.zeig!==sid?'?':kurz(s,c).slice(0,2)));}
  /* Junge blau, Mädchen rosa: in der Draufsicht der Kreis (mit Foto der Rand), im Comic der Stuhl */
  if(s)e.classList.add(db.set.gfarbe!==false&&!S.lern&&s.g?'g'+s.g:'gx');
  const ring=k=>{e.append(h('div',{class:'ring '+k}));e.classList.add('sel');};
  if(s&&S.lern&&S.lern.sid===sid)ring('pick');
  if(s&&(S.vers===sid&&!S.mode||S.karte===sid))ring('wahl');
  if(s&&S.mode==='anw'&&S.anw==='H'&&zeig&&!weg&&hatH(sid,l))ring('schlecht');
  if(S.mode==='tische'&&S.sel===d.g)ring('wahl');
  if(S.mode==='tische'&&(S.aus?S.aus.list[S.aus.i].wege.zu:S.wege&&S.wegeErg?S.wegeErg.zu:[]).includes(d.id))ring('schlecht');
  if(S.aus&&!d.sonder&&blick(d,tafelZiel(room()))>RUECKEN)ring('ruecken');
  if(S.mode==='bez'&&s&&S.sel===sid)ring('wahl');
  if(!d.sonder){
    if(S.vers&&!S.mode&&S.versM&&S.versM[d.id]&&!['fest','zu'].includes(S.versM[d.id].art))ring(S.versM[d.id].art);
    if(S.tausch&&sid===S.tausch&&S.mode==='sitz')ring('wahl tausch');
    if(S.sug&&sid&&S.sug.wer===sid)ring('wahl');
    if(S.sug&&s&&(S.sug.fokus&&S.sug.fokus.includes(sid)||(S.sug.list[S.sug.i].hand||{})[sid]))ring('fokus');
    else if(S.sug&&s&&seats[d.id]!==p.seats[d.id])ring('neu');
    if(S.mehr&&!S.sug&&S.mode==='sitz'&&sid&&S.mehr.includes(sid)&&!S.mehrG)ring('fokus');if(blassD(d,sid))e.classList.add('blass');
    if(S.mehr&&!S.sug&&S.mode==='sitz'&&S.mehrV&&S.mehrV.nach[d.id])ring('hier');
    if(S.ziel){
      if(sid&&sid===S.ziel.sid)ring('wahl');
      const z=S.ziel.map[d.id];if(z&&!S.ziel.wahl&&z.art!=='fest'&&z.art!=='zu')ring(z.art);
      if(S.ziel.wahl&&S.ziel.wahl.plan[d.id]!==p.seats[d.id])ring('neu');
    }
  }
  return e;
}
/* Gruppennummern: von vorn nach hinten, von links nach rechts */
function nummern(p){
  const m=new Map();for(const d of fest(p)){if(!m.has(d.g))m.set(d.g,[]);m.get(d.g).push(d);}
  const L=[...m.values()].filter(t=>t.length>1).map(t=>({t,m:mitte(t)})).sort((a,b)=>Math.round((b.m.y-a.m.y)/170)||a.m.x-b.m.x),weg=new Set();
  /* Eigene Nummern gehen vor, die übrigen Tische bekommen der Reihe nach, was noch frei ist */
  for(const x of L){const n=x.t[0].nr;if(n&&!weg.has(n)){x.n=n;weg.add(n);}}let k=1;for(const x of L)if(!x.n){while(weg.has(k))k++;x.n=k;weg.add(k);}
  return L.sort((a,b)=>a.n-b.n);
}
/* Eigene Beschriftung (tn) und Farbe (tf) stehen an jedem Platz des Tischs, damit sie mit in Vorlagen, Entwürfe und frühere Pläne wandern */
const TFA=[['Rot','#d9402f'],['Orange','#ef8a1d'],['Gelb','#f2c81b'],['Grün','#3c9d4e'],['Blau','#2f74d0'],['Lila','#8353c4'],['Rosa','#ea6aa2'],['Türkis','#199c97']];
const tischName=t=>(t.find(d=>d.tn)||{}).tn||'',tischFarbe=t=>{const d=t.find(d=>TFA[d.tf]);return d?d.tf:null;},tischText=(t,n)=>tischName(t)||'Tisch '+n;
/* alle Tische mit Schild: Gruppentische immer, einzelne nur mit eigenem Namen oder eigener Farbe */
const schilder=p=>[...nummern(p).map(({t,n})=>({t,text:tischName(t)||String(n),eigen:!!tischName(t)})),...gruppenVon(p).filter(t=>t.length===1&&!t[0].sonder&&tischName(t)).map(t=>({t,text:tischName(t),eigen:true}))];
const eckeLO=(t,p)=>{let b=null;for(const d of t)for(const e of ecken(d,p)){const v=vp(e);if(!b||v.x+v.y<b.x+b.y)b=v;}return b;};
function malNummern(p){
  $$('.nr').forEach(n=>n.remove());
  /* Lange Namen weichen den Köpfen der Draufsicht aus: erst an der Ecke, dann darüber, dann links daneben */
  const kopf=stil()==='drauf'?p.desks.filter(d=>!d.sonder).map(d=>{const v=vp(d),[a,b]=rotp(0,-((quer(d)?p.dw:p.dh)/2+8),(d.q||0)+v.r);return{x:v.x+a,y:v.y+b};}):[];
  schilder(p).forEach(({t,text,eigen})=>{const mi=t.length>1&&!!t[0].g&&text.length<4,b=mi?nrOrt(t,p):eckeLO(t,p),f=tischFarbe(t);if(eigen&&t[0].fb&&S.data&&!S.lern)text+=' ('+t[0].fb+')';const w=text.length*8.4+22,dreh=Math.abs(norm((t[0].r||0)*4))/4>18,l=[...(dreh?[[Math.max(2-b.x,-6-w),-14]]:[]),[-11,-27],[-11,-64],[-11,-78],[-11,-92],[8-w,-27],[-6-w,-8]],[dx,dy]=mi?[0,0]:!eigen?[-3,-3]:l.find(([x,y])=>b.x+x>=2&&b.x+x+w<=WW-2&&b.y+y>=-34&&!kopf.some(k=>k.x>b.x+x-25&&k.x<b.x+x+w+25&&k.y>b.y+y-25&&k.y<b.y+y+50))||[-11,-27];$('#world').append(h('div',{class:'nr'+(mi?' mi':eigen?' tn':''),'data-g':t[0].g||null,style:`left:${b.x+dx}px;top:${b.y+dy}px;${f===null?'':`background:${TFA[f][1]};color:${f===2||f===1?'#1a1a1a':'#fff'}`}`},text));});
  /* Tisch für G oder L */
  if(S.data&&!S.lern)for(const t of gruppenVon(p))if(t[0].fb&&!t[0].sonder&&!tischName(t)){let b=null;for(const d of t)for(const e of ecken(d,p)){const v=vp(e);if(!b||v.x+v.y<b.x+b.y)b=v;}$('#world').append(h('div',{class:'nr tfb',style:`left:${b.x+6}px;top:${b.y-3}px`},'für '+t[0].fb));}
}
/* Wände mit Tafel, Fenstern und Türen */
function malWand(p,r){
  $$('.wd').forEach(n=>n.remove());const R=rahmen(p,r),w=$('#world'),liste=waende(r);if(!liste.length&&S.mode!=='tische')return;
  const a=vp({x:R.x0,y:R.y0}),b=vp({x:R.x1,y:R.y1}),x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);
  w.prepend(h('div',{class:'wd linie',style:`left:${x-7}px;top:${y-7}px;width:${R.x1-R.x0+14}px;height:${R.y1-R.y0+14}px`}));
  for(const t of liste){
    const q=wandOrt(t,R),v=vp(q),e=h('div',{class:'wd teil'+(S.sel==='w:'+t.id?' an':''),'data-wand':t.id,style:`left:${v.x-q.l/2}px;top:${v.y-15}px;width:${q.l}px;height:30px;transform:rotate(${v.r}deg)`},svg(wandBild(t.t,q.l)));
    if(t.t==='tafel')e.append(h('span',{style:`transform:rotate(${Math.abs(v.r)>95?180:0}deg)`},'Tafel'));w.append(e);
  }
}
function wandOrt(t,R){
  const lang=t.s%2?R.y1-R.y0:R.x1-R.x0,l=Math.min(WMASS[t.t].l*(R.s?R.s/149:1),lang*.6),u=clamp(t.f*lang,l/2+4,lang-l/2-4);
  return t.s===0?{x:R.x0+u,y:R.y0,r:0,l}:t.s===2?{x:R.x0+u,y:R.y1,r:180,l}:t.s===1?{x:R.x1,y:R.y0+u,r:90,l}:{x:R.x0,y:R.y0+u,r:-90,l};
}
function malPult(r){
  let e=$('#pult');if(!e){e=h('div',{id:'pult','data-pult':'pult'});$('#world').append(e);}
  const q=pultVon(r),v=vp(q);e.style.cssText=`left:${v.x-q.w/2}px;top:${v.y-q.h/2}px;width:${q.w}px;height:${q.h}px;transform:rotate(${v.r}deg)`;
  const res=Math.round(norm(v.r+(S.mode==='tische'&&!raumTab()?0:U.w||0))/90)*90;e.replaceChildren(svg(pultBild(q.w,q.h)),h('span',{style:`transform:rotate(${Math.abs(res)===180?180:0}deg)`},'Pult'));
  if(S.mode==='tische'&&S.sel==='pult')e.append(h('div',{class:'ring wahl'}));
}
/* Abstände in echten Metern, nur beim Tischestellen */
function malMasse(p,r,neu){
  $$('#masse').forEach(n=>n.remove());const W=wand(r);if(S.mode!=='tische'||!W.s)return;
  const m=v=>(v/W.s).toFixed(2).replace('.',',')+' m',fl=gedreht(),vx=x=>fl?WW-x:x,vy=y=>fl?WH-y:y;let o='';
  const text=(x,y,t,eng)=>`<g transform="translate(${vx(x)} ${vy(y)})"><rect x="-37" y="-14" width="74" height="28" rx="7" fill="${eng?'#c02a14':'#1c4fa0'}"/><text y="6" text-anchor="middle" font-family="Barlow" font-weight="600" font-size="18" fill="#fff">${t}</text></g>`;
  o+=text((W.x0+W.x1)/2,W.y0+(fl?-2:2),m(W.x1-W.x0))+text(W.x0+(fl?-2:2),(W.y0+W.y1)/2,m(W.y1-W.y0));
  const lage=p.desks.map(d=>{const n=neu&&neu.find(x=>x.id===d.id);return n?{...d,...n}:d;}),sel=lage.filter(d=>d.g===S.sel);
  if(sel.length){
    const A=huelle(sel,p),q=pultVon(r),and=[...new Set(lage.filter(d=>d.g!==S.sel).map(d=>d.g))].map(g=>huelle(lage.filter(d=>d.g===g),p));and.push(huelle([q],{dw:q.w,dh:q.h}));if(r.digi){const e=digiVon(r);and.push(huelle([e],{dw:e.w,dh:e.h}));}
    const cx=(A.x0+A.x1)/2,cy=(A.y0+A.y1)/2,qx=B=>B.y1>A.y0+4&&B.y0<A.y1-4,qy=B=>B.x1>A.x0+4&&B.x0<A.x1-4;
    const re=Math.min(W.x1,...and.filter(B=>qx(B)&&B.x0>=A.x1-6).map(B=>B.x0)),li2=Math.max(W.x0,...and.filter(B=>qx(B)&&B.x1<=A.x0+6).map(B=>B.x1)),un=Math.min(W.y1,...and.filter(B=>qy(B)&&B.y0>=A.y1-6).map(B=>B.y0)),ob=Math.max(W.y0,...and.filter(B=>qy(B)&&B.y1<=A.y0+6).map(B=>B.y1));
    const li=(x1,y1,x2,y2)=>{const g=Math.hypot(x2-x1,y2-y1);if(g<10)return'';const eng=g<.8*W.s,f=eng?'#c02a14':'#1c4fa0';return`<path d="M${vx(x1)} ${vy(y1)}L${vx(x2)} ${vy(y2)}" stroke="${f}" stroke-width="3" stroke-dasharray="7 5"/>`+text((x1+x2)/2,(y1+y2)/2,m(g),eng);};
    o+=li(A.x1,cy,re,cy)+li(li2,cy,A.x0,cy)+li(cx,A.y1,cx,un)+li(cx,ob,cx,A.y0);
  }
  $('#world').append(svg(`<svg id="masse" width="${WW}" height="${WH}" fill="none">${o}</svg>`));
}
function render(){
  dunkelSetzen();document.body.dataset.style=stil();if(S.gesperrt)return;document.body.toggleAttribute('data-raum3',blick3()!==null);document.body.dataset.blick=blick3()?'schraeg':'oben';document.body.toggleAttribute('data-labor',istLabor());document.body.dataset.tisch=tischLook();weltLage(1);S.rl=null;
  S.dreh=S.mode==='tische'&&!raumTab()&&S.sel&&!S.aus&&plan()&&room()?besserDrehen(plan(),room(),S.sel):null;
  ohneRaus();renderHead();renderRail();renderBar();malBlick();malOben();
  const w=$('#world'),p=sichtPlan(plan()),c=cls(),r=room();
  w.replaceChildren();obenWeg('*');w.classList.toggle('dots',S.mode==='tische'&&!!p&&p.raster&&!p.cfg);
  $('#leer').hidden=true;$('#knob').hidden=true;$('#ganz').hidden=true;$('#dingw').hidden=true;$('#dingr').replaceChildren();
  if(!c||!p||S.mode!=='tische'&&(!p.desks.length||!c.students.length)){renderLeer(c,p);if(!p||!p.desks.length){zoom();return;}}
  if(!c)return;
  stimmig(p,r);malWand(p,r);malPult(r);malDigi(r);if(S.mode==='tische'&&S.wege&&!S.aus)malWege(p,r);
  S.still=S.data?still(c):null;
  const st=stats(c.id,curEpoch()),l=S.entwurf||S.zeigen?null:aktiv(),seats=S.zeigen?heuteSitz(p):S.sug?S.sug.list[S.sug.i].seats:S.ziel&&S.ziel.wahl?S.ziel.wahl.plan:l?heuteSitz(p,l):p.seats;
  if(stil()==='drauf')for(const d of p.desks){if(S.zeigen&&d.sonder)continue;const{dw,dh}=dm(d,p),e=h('div',{class:'schatten','data-sch':d.id,style:`width:${dw}px;height:${dh}px`});posDesk(e,d,p);w.append(e);}

  if(S.mode==='sitz'&&S.data&&(c.students.some(s=>s.bed)||p.tabu||p.an)){const q=ohneS(p),E=lagen(q);S.wo=Object.fromEntries(q.desks.map((d,i)=>[d.id,E[i]]));}else S.wo=null;
  for(const d of p.desks)if(!(S.zeigen&&d.sonder))w.append(renderDesk(d,p,c,st,l,seats));
  if(S.mehr&&!S.sug&&S.mehrV&&S.mode==='sitz'&&db.set.pfeile!==false)w.append(mehrPfeile(p));
  malNummern(p);if(S.sug)sugMal(w,p,c,seats);
  if(S.mode==='bez'){w.append(renderLinien(p,c,seats));namenOben(w);xeSetzen(w);
    /* X auf jeder Linie: antippen löscht die Beziehung */
    S.xe.forEach((q,i)=>w.append(h('div',{class:'xweg','data-x':i,role:'button','aria-label':(q.r.t==='wunsch'?'Wunsch ':'Beziehung ')+kurz(stu(q.r.a))+' und '+kurz(stu(q.r.b))+' löschen',style:`left:${q.x-32}px;top:${q.y-32}px`},svg(`<svg width="64" height="64" viewBox="-3 -3 64 64" fill="none"><circle cx="29" cy="29" r="15" fill="#fff" stroke="${q.f}" stroke-width="4"/><path d="M23 23l12 12M35 23l-12 12" stroke="${q.f}" stroke-width="4" stroke-linecap="round"/></svg>`))));}
  if(S.ziel&&!S.ziel.fest&&!S.ziel.sperr){const z=zielLinien(p,c,seats,S.ziel.wahl?S.ziel.wahl.zuege.map(z=>z[0]):[S.ziel.sid],!!S.ziel.wahl);w.append(z.linien);namenOben(w);w.append(z.schilder);}
  if(S.mode==='sitz'&&c.jm&&!(S.ziel&&!S.ziel.wahl))w.append(jmLinien(c,p,seats));
  malTier(w,p,c,r);malMasse(p,r);malMoebelFlach(p,r);malRaum(p,r);zoom();weltLage(scharf3());wandern(p,c,seats);
  if(S.mode==='umzug')umzMal(w,p,c);if(S.dreh)w.append(malDreh(p,S.dreh));if(S.mode==='tische'&&S.sel&&!r.zu&&!S.aus&&!raumTab())knopf(p);
  if(S.such)zeigFund();malKreis();
}
/* Namen wandern sichtbar vom alten zum neuen Platz, bei jeder Änderung der Sitzordnung */
const ruhig=matchMedia('(prefers-reduced-motion: reduce)');
function wandern(p,c,seats){
  const k=c.id+'|'+db.set.rid,neu={};for(const d of p.desks)if(!d.sonder&&seats[d.id])neu[seats[d.id]]={x:d.x,y:d.y,id:d.id};
  const alt=S.orte,ohne=S.ohneFlug;S.orte={k,o:neu};S.ohneFlug=null;if(!alt||alt.k!==k||S.lern||S.gesperrt||S.mode==='tische'&&Z)return;
  const zug=Object.keys(neu).filter(s=>s!==ohne&&alt.o[s]&&alt.o[s].id!==neu[s].id&&Math.hypot(alt.o[s].x-neu[s].x,alt.o[s].y-neu[s].y)>20);if(zug.length)flug(alt.o,neu,zug,c,false);
}
function flug(von,nach,zug,c,gross,start=0,takt=0){
  if(ruhig.matches&&!gross||document.hidden)return;const w=$('#world'),dauer=gross?2600:zug.length>6?1300:1200,D3=blick3()!==null,K3=blick3()?' rotateX(-'+Math.round(blick3())+'deg)':'',stufe=takt||gross?takt||Math.min(260,5200/zug.length):zug.length>6?18:0;
  zug.map(s=>stu(s,c)).filter(Boolean).forEach((s,i)=>{
    const a=vp({...von[s.id],r:0}),b=vp({...nach[s.id],r:0}),tisch=$(`.desk[data-id="${nach[s.id].id}"]`),[dx,dy]=rotp(a.x-b.x,a.y-b.y,D3?U.w||0:0),bg=Math.min(70,Math.hypot(dx,dy)*.18),L=Math.hypot(dx,dy)||1;
    const e=h('div',{class:'flug '+(db.set.gfarbe!==false&&s.g?'g'+s.g:'gx')+(gross?' gross':''),style:`left:${b.x}px;top:${b.y}px`+(D3?';transform-origin:0 0;rotate:calc(var(--vw,0deg)*-1)':'')},kurz(s,c));w.append(e);
    const m=`translate(-50%,-50%) translate(${dx/2-dy/L*bg}px,${dy/2+dx/L*bg}px) scale(1.16)`+K3,an=e.animate([{transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(1)`+K3,opacity:1},{transform:m,opacity:1,offset:.5},{transform:'translate(-50%,-50%) scale(1)'+K3,opacity:1,offset:.94},{transform:'translate(-50%,-50%) scale(1)'+K3,opacity:0}],{duration:dauer,delay:start+i*stufe,easing:'cubic-bezier(.45,.05,.3,1)',fill:'both'});
    const teile=[tisch,$(`.desk.oben[data-oben="${nach[s.id].id}"]`),$(`.schild3[data-s="${nach[s.id].id}"]`)].filter(Boolean).flatMap(x=>[...x.querySelectorAll('.tag,.kopf,.pic,.schild3 span')]);teile.forEach(x=>x.animate([{opacity:0},{opacity:0,offset:.96},{opacity:1}],{duration:start+dauer+i*stufe,fill:'backwards'}));
    an.onfinish=()=>e.remove();
  });
}
/* Für den Beamer: vom alten Platz direkt zum neuen. Alles, was dazwischen ausprobiert wurde, zählt nicht. */
function umzugJetzt(p=plan()){if(!p||!p.ub||istEntwurf(p))return null;const von=p.ub.o,nach=sitzOrte(p),zug=Object.keys(nach).filter(s=>von[s]&&Math.hypot(von[s].x-nach[s].x,von[s].y-nach[s].y)>30);return zug.length?{von,nach,zug}:null;}
/* So viele Gründe, wie auf den Tisch passen; der wichtigste steht immer da */
function hinText(z,B,H){let r=H;const l=(z.texte||[z.text]).map(t=>B<125?t.replace('nicht mehr am Nachbartisch von','weiter weg von').replace('Nachbartisch','Nachbar- tisch'):t).filter((t,i)=>{const n=t.split(' ').reduce((a,w)=>{const b=w.length*7.1;return a.x&&a.x+b+4>B-18?{n:a.n+1,x:b}:{n:a.n,x:a.x+b+4};},{n:1,x:0}).n;r-=n*15.4+7;return!i||r>=0;});return h('span',{class:'hins'},l.map(t=>h('span',{class:'hin '+z.art},t.replace('Nachbar- tisch','Nachbar\u00adtisch'))));}
/* rote Klammer, wo zwei Jungen oder zwei Mädchen nebeneinander sitzen */
function jmLinien(c,p,seats){
  const pos={};for(const d of fest(p))if(seats[d.id])pos[seats[d.id]]=vp(d);
  return svg(`<svg id="lines" width="${WW}" height="${WH}" fill="none" stroke-linecap="round">${jmPaare(c,p,seats).map(([a,b])=>{const A=pos[a],B=pos[b],m=t=>[A.x+(B.x-A.x)*t,A.y+(B.y-A.y)*t];return`<path d="M${m(.42)}L${m(.58)}" stroke="#fff" stroke-width="17"/><path d="M${m(.42)}L${m(.58)}" stroke="var(--lbad)" stroke-width="10"/>`;}).join('')}</svg>`);
}
/* Namen noch einmal über die Linien legen: Die Linien laufen dann unter den Namen durch */
function namenOben(w){for(const e of [...w.children].filter(x=>x.classList.contains('desk')&&!x.classList.contains('oben'))){if(!e.querySelector('.tag'))continue;const k=e.cloneNode(true);k.dataset.oben=k.dataset.id;k.removeAttribute('data-id');k.classList.add('oben');k.querySelectorAll('svg,.ring,.bod,.still,.festp,.blickp,.foe,.gpk,.wo,.stark,.tfarb').forEach(x=>x.remove());w.append(k);}}
/* Farbe und Strich je Art: Dunkelrot heißt „geht gar nicht“, Hellrot gestrichelt „lieber nicht“ */
/* „klappt gut“ und vom Lehrer gekoppelte Paare sind beide grün, gekoppelt hat eine doppelte Linie */
const istGut=t=>t==='gut'||t==='paar',linieInnen=(d,b=4)=>`<path d="${d}" stroke="#fff" stroke-width="${b}"/>`;
const LF={gut:'var(--lgood)',paar:'var(--lgood)',nie:'var(--lbad)',schlecht:'var(--lbad2)',wunsch:'#2b6fd0'},LD={schlecht:'stroke-dasharray="13 11"',wunsch:'stroke-dasharray="2 9"'};
const linieZeigen=t=>!S.bf||S.bf==='alle'||S.bf!=='keine'&&t!=='wunsch'&&(S.bf==='gut')===istGut(t);
/* Linien auch außerhalb von „Beziehung“ stehen lassen */
function renderLinien(p,c,seats){
  const pos={};for(const d of p.desks)if(seats[d.id])pos[seats[d.id]]=vp(d);
  S.xe=[];let o='';const alle=[...c.rels,...(c.wuensche||[]).map(w=>({...w,t:'wunsch'}))].filter(r=>linieZeigen(r.t));
  /* Paare aus einer Gruppe zeigt schon der farbige Punkt. Seine Linie ist blass, solange das Paar passend sitzt. Kräftig wird sie, wenn es ungünstig sitzt oder gewählt ist. */
  const q0=ohneS(p),Zo=(c.gruppen||[]).length?zone(q0):null,ix=Zo&&sitzIx(q0,seats);
  for(const r of alle){const a=pos[r.a],b=pos[r.b];let leise=false;if(!a||!b)continue;
    if(r.gr){const z=Zo[ix[r.a]][ix[r.b]];leise=!S.sel&&!(r.t==='gut'?z!==3:z>0);}
    const L=Math.hypot(b.x-a.x,b.y-a.y),bg=Math.min(46,L*.16)*(r.t==='wunsch'?-1:1),mx=(a.x+b.x)/2-(b.y-a.y)/L*bg,my=(a.y+b.y)/2+(b.x-a.x)/L*bg*(b.x>=a.x?-1:1);
    const f=LF[r.t],d=`M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`,mein=!S.sel||r.a===S.sel||r.b===S.sel;
    o+=`<g opacity="${S.sel?(mein?.95:.13):leise?.3:.55}"><path d="${d}" stroke="#fff" stroke-width="${r.t==='nie'?13:r.t==='paar'?16:9}" opacity=".7"/><path d="${d}" stroke="${f}" stroke-width="${r.t==='nie'?8:r.t==='paar'?12:5}" ${LD[r.t]||''}/>${r.t==='paar'?linieInnen(d):''}${(r.t==='wunsch'?[b]:[a,b]).map(q=>`<circle cx="${q.x}" cy="${q.y}" r="8" fill="${f}" stroke="#fff" stroke-width="2"/>`).join('')}</g>`;
    if(mein&&!leise)S.xe.push({q:k=>({x:(1-k)*(1-k)*a.x+2*k*(1-k)*mx+k*k*b.x,y:(1-k)*(1-k)*a.y+2*k*(1-k)*my+k*k*b.y}),f,r});
  }
  return svg(`<svg id="lines" width="${WW}" height="${WH}" fill="none" stroke-linecap="round">${o}</svg>`);
}
/* Die X zum Löschen rutschen auf ihrer Linie dorthin, wo kein Name und kein anderes X liegt */
function xeSetzen(w){
  const k=V.k||1,b=w.getBoundingClientRect(),N=[...w.querySelectorAll('.oben .tag,.oben .kopf')].map(e=>{const r=e.getBoundingClientRect();if(V.d){const f=(x,y)=>{const q=toWorld(x,y);return vp(q);},E=[f(r.left,r.top),f(r.right,r.top),f(r.right,r.bottom),f(r.left,r.bottom)],X=E.map(q=>q.x),Y=E.map(q=>q.y);return{x0:Math.min(...X)-15,x1:Math.max(...X)+15,y0:Math.min(...Y)-15,y1:Math.max(...Y)+15};}return{x0:(r.left-b.left)/k-15,x1:(r.right-b.left)/k+15,y0:(r.top-b.top)/k-15,y1:(r.bottom-b.top)/k+15};}),da=[];
  for(const x of S.xe){const frei=q=>!da.some(z=>Math.hypot(z.x-q.x,z.y-q.y)<38),leer=q=>!N.some(z=>q.x>z.x0&&q.x<z.x1&&q.y>z.y0&&q.y<z.y1),T=[.5,.45,.55,.4,.6,.35,.65,.3,.7,.25,.75,.2,.8,.15,.85].map(x.q),z=T.find(q=>frei(q)&&leer(q))||T.find(frei)||T[0];x.x=z.x;x.y=z.y;da.push(z);}
}
function knopf(p){
  let m,o,r0;if(S.sel==='pult'||S.sel==='digi'){const q=S.sel==='pult'?pultVon():digiVon(room());m=q;r0=q.r;o=q.h/2+48;}
  else{const g=p.desks.filter(d=>d.g===S.sel);if(!g.length)return;m=mitte(g);r0=g[0].r;const{dw,dh}=dm(g[0],p);o=Math.max(...g.map(d=>Math.hypot(d.x-m.x,d.y-m.y)))+Math.hypot(dw,dh)/2+24;}
  const a=r0*Math.PI/180,q=toStage({x:m.x+Math.sin(a)*o,y:m.y-Math.cos(a)*o}),b=$('#stage').getBoundingClientRect();
  const k=$('#knob');k.style.left=clamp(q.x,26,b.width-26)+'px';k.style.top=clamp(q.y,26,b.height-26)+'px';k.hidden=false;
  const o2=o+(S.sel==='digi'?0:6),t=toStage({x:m.x-Math.sin(a)*o2,y:m.y+Math.cos(a)*o2}),x=$('#tdel'),un=$('#bar').hidden||$('#bar').classList.contains('neben')?0:$('#bar').offsetHeight+8;x.style.left=clamp(t.x,26,b.width-26)+'px';x.style.top=clamp(t.y,26,b.height-26-un)+'px';x.hidden=S.sel==='pult';
}
const mitte=g=>({x:g.reduce((a,d)=>a+d.x,0)/g.length,y:g.reduce((a,d)=>a+d.y,0)/g.length});
function renderLeer(c,p){
  const L=$('#leer');L.hidden=false;
  if(!db.classes.length)return L.replaceChildren(leerBild(),h('h1',{},'Noch keine Klasse angelegt'),h('p',{},'Leg deine erste Klasse an oder probier alles mit einer erfundenen Beispielklasse aus.'),
    h('div',{class:'row'},h('button',{class:'btn strong',on:{click:neueKlasse}},'Klasse anlegen'),h('button',{class:'btn',on:{click:beispiel}},'Beispielklasse ausprobieren'),h('button',{class:'btn quiet',on:{click:mSicherung}},'Sicherung einlesen')));
  const vor=(room().vorl||[]).length;
  if(!p||!p.desks.length)return L.replaceChildren(leerBild(),h('h1',{},'Wie stehen die Tische?'),h('p',{},c.name+' hat im Raum „'+room().name+'“ noch keine Tische. Nimm eine Raumvorlage oder stell sie selbst.'),
    h('div',{class:'row'},h('button',{class:'btn strong',on:{click:mVorlagen}},ic('stapel',20),'Raumvorlagen'),h('button',{class:'btn',on:{click:mAufstellen}},'Anzahl selbst wählen'),p?h('button',{class:'btn',on:{click:()=>setMode('tische')}},'Leerer Raum'):null,S.entwurf?null:h('button',{class:'btn',on:{click:()=>uebergang(()=>modus('tische','raum'))}},ic('haus',20),'Räume')));
  L.replaceChildren(h('div',{class:'kasten'},h('h1',{style:'font-size:28px'},'Die Klasse hat noch keine Namen'),h('div',{class:'row'},h('button',{class:'btn strong',on:{click:()=>mNamen(c.id)}},'Namen eintragen'))));
}
const leerBild=()=>svg(`<svg aria-hidden="true" width="352" height="170" viewBox="0 0 352 170" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${[0,1,2].map(i=>[0,1].map(j=>`<path d="${skizze(18+i*52,20+j*58,46,36,'a'+i+j)}" fill="#fff"/><path d="${skizze(30+i*52,10+j*58,22,8,'b'+i+j)}" fill="#a9d8ff"/><path d="${skizze(188+i*52,20+j*58,46,36,'c'+i+j)}" fill="#fff"/><path d="${skizze(200+i*52,10+j*58,22,8,'d'+i+j)}" fill="#ffd84d"/>`).join('')).join('')}<path d="${skizze(124,136,104,26,'p')}" fill="#ffd84d"/><path d="M33 38h16M41 30v16M203 40h16" stroke-width="4"/><circle cx="93" cy="96" r="8" stroke-width="4"/></svg>`);
/* ===== Zeichen erkennen ===== */
const PI=Math.PI;
function merkmale(s){
  let L=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  s.forEach((p,i)=>{if(i)L+=Math.hypot(p.x-s[i-1].x,p.y-s[i-1].y);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);});
  const a=s[0],b=s[s.length-1],d=Math.hypot(b.x-a.x,b.y-a.y),w=x1-x0,hh=y1-y0;
  return{L,d,ger:L?d/L:0,win:Math.atan2(Math.abs(b.y-a.y),Math.abs(b.x-a.x))*180/PI,w,h:hh,diag:Math.hypot(w,hh),cx:(x0+x1)/2,cy:(y0+y1)/2,x0,x1,y0,y1};
}
function gleich(s,n){
  const L=merkmale(s).L,I=L/(n-1),o=[{...s[0]}];let D=0,p=s.map(q=>({...q}));
  for(let i=1;i<p.length;i++){const d=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);
    if(D+d>=I&&d>0){const t=(I-D)/d,q={x:p[i-1].x+t*(p[i].x-p[i-1].x),y:p[i-1].y+t*(p[i].y-p[i-1].y)};o.push(q);p.splice(i,0,q);D=0;}else D+=d;}
  while(o.length<n)o.push({...p[p.length-1]});return o.slice(0,n);
}
function umlauf(s){const q=gleich(s,24);let t=0;for(let i=2;i<q.length;i++){let a=Math.atan2(q[i].y-q[i-1].y,q[i].x-q[i-1].x)-Math.atan2(q[i-1].y-q[i-2].y,q[i-1].x-q[i-2].x);while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;t+=a;}return Math.abs(t)*180/PI;}
function wolke(strokes,n=40){
  const tot=strokes.reduce((a,s)=>a+merkmale(s).L,0)||1;let pts=[];
  strokes.forEach(s=>pts.push(...gleich(s,Math.max(2,Math.round(n*merkmale(s).L/tot)))));
  while(pts.length<n)pts.push({...pts[pts.length-1]});pts=pts.slice(0,n);
  const m=merkmale(pts),g=Math.max(m.w,m.h)||1,cx=pts.reduce((a,p)=>a+p.x,0)/n,cy=pts.reduce((a,p)=>a+p.y,0)/n;
  return pts.map(p=>({x:(p.x-cx)/g,y:(p.y-cy)/g}));
}
const li=(...k)=>{const o=[];for(let i=0;i<k.length;i+=2)o.push({x:k[i],y:k[i+1]});return o;};
const kreis=Array.from({length:25},(_,i)=>({x:Math.cos(i/12*PI)*50,y:Math.sin(i/12*PI)*50}));
const MUSTER=[['+',[li(0,-50,0,50),li(-50,0,50,0)]],['+',[li(0,-40,0,40,-40,0,40,0)]],['+',[li(-40,0,40,0,0,-40,0,40)]],
  ['H',[li(-32,-50,-32,50),li(32,-50,32,50),li(-32,0,32,0)]],['H',[li(-22,-50,-22,50),li(22,-50,22,50),li(-22,0,22,0)]],
  ['H',[li(-32,-50,-32,50),li(-32,0,32,0),li(32,-50,32,50)]],['H',[li(-32,-50,-32,50,-32,0,32,0,32,-50,32,50)]],
  ['o',[kreis]],['o',[kreis.map(p=>({x:p.x*.7,y:p.y}))]],['o',[kreis.map(p=>({x:p.x,y:p.y*.7}))]]].map(([k,s])=>[k,wolke(s)]);
function abstand(a,b){
  const einweg=(p,q)=>{const n=p.length,f=q.map(()=>0);let sum=0;for(let i=0;i<n;i++){let m=1e9,mi=0;for(let j=0;j<n;j++)if(!f[j]){const d=Math.hypot(p[i].x-q[j].x,p[i].y-q[j].y);if(d<m){m=d;mi=j;}}f[mi]=1;sum+=m;}return sum/n;};
  return Math.min(einweg(a,b),einweg(b,a));
}
function erkenne(strokes){
  const alle=merkmale(strokes.flat());
  let M=strokes.map(merkmale);
  const gut=M.map((m,i)=>i).filter(i=>M[i].L>alle.diag*.13);strokes=gut.map(i=>strokes[i]);M=gut.map(i=>M[i]);
  if(!strokes.length)return null;
  const waag=m=>m.ger>.8&&m.win<38,senk=m=>m.ger>.8&&m.win>52;
  if(M.length===1){const m=M[0];
    if(m.ger>.86)return m.win<38?'-':null;
    const u=umlauf(strokes[0]);
    if(m.d<m.diag*.5&&u>225&&m.w>m.h*.3&&m.h>m.w*.3&&m.L<m.diag*4.6){const w=wolke(strokes);const eck=Math.min(...MUSTER.filter(x=>x[0]!=='o').map(x=>abstand(w,x[1]))),r=Math.min(...MUSTER.filter(x=>x[0]==='o').map(x=>abstand(w,x[1])));if(r<=eck)return'o';}
  }
  if(M.length===2){
    const a=M.find(waag),b=M.find(senk);
    if(a&&b){
      const quer=b.cx>a.x0-a.w*.1&&b.cx<a.x1+a.w*.1&&a.cy>b.y0-b.h*.1&&a.cy<b.y1+b.h*.1;
      return quer?'+':null;
    }
    if(M.every(senk)||M.every(waag))return null;
  }
  if(M.length===3&&M.filter(senk).length===2&&M.filter(waag).length===1)return'H';
  const w=wolke(strokes);let b=null,bd=1e9;for(const[k,m]of MUSTER){const d=abstand(w,m);if(d<bd){bd=d;b=k;}}
  return bd<.135?b:null;
}
/* ===== Kopfzeile, Seitenleiste ===== */
/* Der Raum, der sich für ein Fach öffnet: der zuletzt benutzte, sonst der aus Stundenplan oder Import */
function hauptRaum(c,f){const E=raeumeEigen(c,f),x=(c.fx||[]).find(q=>gleichF(q.f,f))||{},z=(c.rz||{})[fk(f)];return E.find(r=>r.id===z)||db.rooms.find(r=>r.id===z&&planDrin(c,r)&&(c.raeume||{})[fk(f)+'|'+z]!==false)||E.find(r=>r.id===x.r)||E.find(r=>r.id===c.raum)||E[0]||room(c.raum);}
function waehle(cid,rid,vonHand,f){
  if(S.entwurf)entwurfZu();S.rallg=null;
  const gl=cid===db.set.cid,vor=db.set.fach;db.set.cid=cid;S.frd=false;zoomWeg();const c=cls(cid);
  if(c){const F=faecherAlle(c),A=faecher(c),g=f===undefined||f===null?undefined:F.find(x=>gleichF(x,f));
    /* ohne Angabe: dasselbe Fach behalten, wenn es passt, sonst das Fach, das in diesem Raum stattfindet */
    const passt=x=>!rid||raeumeEigen(c,x).some(r=>r.id===rid);db.set.fach=g!==undefined?g:gl&&F.some(x=>gleichF(x,vor))?vor:[...A.filter(x=>gleichF(x,vor)),...A].find(passt)||A[0];}
  if(rid)db.set.rid=rid;else if(c)db.set.rid=(hauptRaum(c,db.set.fach)||db.rooms[0]||{}).id;
  if(c&&db.set.rid)(c.rz=c.rz||{})[fk(db.set.fach)]=db.set.rid; // jedes Fach merkt sich seinen Raum
  if(vonHand)S.auto=autoKey();
  setMode('');save();
}
const autoKey=()=>today()+'/'+jetztStunde(5);
function automatisch(){
  const p=jetztStunde(5);if(p<0||S.start||S.tafel||S.auto===autoKey()||S.mode||S.entwurf||$('#mods').children.length)return;
  const z=db.tt.cells[now().getDay()+'-'+p];S.auto=autoKey();
  if(z&&cls(z.c)&&(z.c!==db.set.cid||z.r!==db.set.rid||!gleichF(fachVon(z),fachJetzt()))){waehle(z.c,room(z.r)?z.r:null,false,fachVon(z));S.auto=autoKey();toast('Laut Stundenplan: '+uName(cls())+' im '+room().name);}
}
function tabRand(n){n.classList.toggle('mehrr',n.scrollLeft+n.clientWidth<n.scrollWidth-4);}
function tabsRichten(){for(const n of[$('#ctabs'),$('#rtabs')]){if(!n._h){n._h=1;n.addEventListener('scroll',()=>tabRand(n),{passive:true});}
  const a=$('[aria-pressed=true]',n),k=(a?a.textContent:'')+n.clientWidth;if(a&&n._w!==k){n._w=k;n.scrollLeft=a.offsetLeft-n.offsetLeft-(n.clientWidth-a.offsetWidth)/2;}tabRand(n);}}
function renderHead(){kopfBau();tabsRichten();}
/* Die Reiter oben: jeder Unterricht, dazu die offene Klasse, falls sie zu den früheren gehört oder ihr Fach gerade nicht im Stundenplan steht */
function reiter(){const L=unterrichte(),c=cls(),f=c&&fachJetzt(c);if(c&&!L.some(u=>u.c===c&&gleichF(u.f,f))){let n=-1;L.forEach((u,i)=>{if(u.c===c)n=i;});L.splice(n<0?L.length:n+1,0,{c,f,id:c.id+'|'+(fk(f)||'x')});}return L;}
/* ----- Reihenfolge ändern: einen Reiter kurz halten und seitlich schieben ----- */
let TZ=null;
const reiheSetz=(R,text)=>{const alt=db.set.reihe;db.set.reihe=R;undoPush('Reihenfolge',()=>{if(alt)db.set.reihe=alt;else delete db.set.reihe;});save();renderHead();renderRail();toast(text,true);};
function reiterRuecke(u,r){const R=reiter().map(x=>x.id),i=R.indexOf(u),n=i+r;if(i<0||n<0||n>=R.length)return;R.splice(n,0,R.splice(i,1)[0]);reiheSetz(R,'Reihenfolge geändert');}
function reiterRunter(e){
  const t=e.target.closest('.tab[data-u]');if(!t||TZ||MODS.length||e.pointerType==='mouse'&&e.button>0)return;TZ={t,id:e.pointerId,x:e.clientX,x0:e.clientX,y:e.clientY,maus:e.pointerType==='mouse'};if(!TZ.maus)TZ.uhr=setTimeout(reiterLos,380);
}
function reiterLos(){const z=TZ;if(!z||z.an)return;const n=$('#ctabs');z.an=true;z.vor=$$('.tab[data-u]',n).map(b=>b.dataset.u).join();z.gr=z.x-z.t.getBoundingClientRect().left;try{n.setPointerCapture(z.id);}catch(x){}z.t.classList.add('faehrt');n.classList.add('ordnen');reiterLauf();}
/* Am Rand läuft die Leiste weiter */
function reiterLauf(){const z=TZ;if(!z||!z.an)return;const n=$('#ctabs'),r=n.getBoundingClientRect(),v=z.x<r.left+44?-7:z.x>r.right-44?7:0;if(v&&z.bew){const a=n.scrollLeft;n.scrollLeft+=v;if(n.scrollLeft!==a)reiterZug();}requestAnimationFrame(reiterLauf);}
function reiterZug(){
  const z=TZ,n=$('#ctabs'),t=z.t;t.style.transform='';const ort=()=>t.getBoundingClientRect();let r=ort();const soll=z.x-z.gr;
  for(let i=0;i<30;i++){const m=soll+r.width/2,v=t.previousElementSibling,w=t.nextElementSibling;
    if(v&&v.dataset.u!==undefined&&m<v.getBoundingClientRect().left+v.offsetWidth/2)n.insertBefore(t,v);else if(w&&w.dataset.u!==undefined&&m>w.getBoundingClientRect().left+w.offsetWidth/2)n.insertBefore(w,t);else break;r=ort();}
  t.style.transform=`translateX(${soll-r.left}px)`;
}
function reiterBewegt(e){
  const z=TZ;if(!z||e.pointerId!==z.id)return;z.x=e.clientX;if(!z.an){const w=Math.hypot(e.clientX-z.x0,e.clientY-z.y);if(z.maus&&w>7)reiterLos();else if(!z.maus&&w>9){clearTimeout(z.uhr);TZ=null;}return;}
  z.bew=true;reiterZug();
}
function reiterHoch(e){
  const z=TZ;if(!z||e.pointerId!==z.id)return;clearTimeout(z.uhr);TZ=null;if(!z.an)return;z.t.style.transform='';z.t.classList.remove('faehrt');const n=$('#ctabs');n.classList.remove('ordnen');
  /* Der Klick nach dem Schieben soll nichts öffnen */
  S.keinKlick=Date.now();const R=$$('.tab[data-u]',n).map(b=>b.dataset.u);if(e.type==='pointercancel'||R.join()===z.vor){renderHead();if(!z.bew)toast('Zieh die Klasse jetzt nach links oder rechts');return;}reiheSetz(R,'Reihenfolge geändert');
}
function kopfBau(){
  if(TZ&&TZ.an)return;
  const c=cls();
  $('#such').hidden=!(c&&c.students.length)||!!S.lern;$('#ctabs').replaceChildren(h('button',{class:'tab haus','aria-label':'Übersicht',on:{click:()=>uebergang(startAuf,{von:'#stage',nach:'.thero'})}},ic('haus',22)),...reiter().map(({c:k,f,id})=>{const da=k.id===db.set.cid&&gleichF(f,fachJetzt(k));return h('button',{class:'tab','data-u':id,'aria-pressed':String(da),on:{click:()=>da?mKlasse(k.id):uebergang(()=>{const rg=S.rallg,tab=S.rtab;waehle(k.id,null,true,f);/* Unter „Räume“ bleibt der Raum offen, nur die Klasse wechselt */if(rg){modus('tische','raum');S.rallg=rg;S.rtab=tab;if(tab==='tische')grundFest();render();}})}},k.name,faecher(k).length>1||!faecher(k).some(x=>gleichF(x,f))?h('small',{},' '+(fachZeig(f)||'ohne Fach')):null);}),h('button',{class:'tab','aria-label':'Neue Klasse',on:{click:neueKlasse}},'+'));
  $('#rtabs').replaceChildren(...(c?raeumeFuer(c).map((r,i,A)=>h('button',{class:'tab'+(A.length>1&&!S.entwurf?' mitx':''),'aria-pressed':String(r.id===(S.rallg||db.set.rid)),on:{click:()=>{if(S.rallg)raumTipp(r);else if(r.id!==db.set.rid)uebergang(()=>waehle(c.id,r.id,true,fachJetzt()));else if(!S.entwurf&&!istRaumTab())uebergang(()=>modus('tische','raum'));}}},r.name,A.length>1&&!S.entwurf?h('i',{class:'tabx',role:'button','aria-label':r.name+' bei '+uName(c)+' entfernen',on:{click:e=>{e.stopPropagation();raumRaus(r);}}},ic('zu',14)):null)):[]),c&&entw()&&!S.entwurf?h('button',{class:'tab etab',on:{click:entwurfAuf}},ic('stift',16),'Entwurf '+(entw().ab?abText(entw(),true):'')):'');
  const m=$('#mid');m.replaceChildren();if(!c)return;
  const e=curEpoch(),t=today();
  if(e){const a=+dOf(e.from),b=+dOf(e.to),f=clamp((+dOf(t)-a)/(b-a),0,1);
    m.append(h('button',{id:'epo',on:{click:()=>mUebersicht('noten')}},t>e.to?'Epoche beendet am '+dMini(e.to):'Epoche bis '+dMini(e.to),h('i',{},h('b',{style:`width:${f*100}%`}))));}
  if(S.entwurf){m.replaceChildren();return;}
  const l=aktiv();if(l){const z=zaehler(l,c);$('#epo')&&$('#epo').classList.add('eng');m.append(h('button',{id:'zaehl',on:{click:()=>mStunde(l.id)}},h('b',{},mehr(z.n,'Meldung','Meldungen')),h('span',{},z.offen.length?z.offen.length+' noch nicht dran':'alle waren dran')));}
  m.append(l?h('button',{class:'btn',id:'less',on:{click:()=>mStunde(l.id)}},h('span',{class:'dot'}),l.p>=0?lName(l)+' läuft':'Stunde läuft'):h('button',{class:'btn strong',id:'less',on:{click:()=>stundeStarten()}},'Stunde starten'));
}
function renderRail(){
  renderEntwurf();const c=cls(),p=S.rallg?plan(db.set.cid,db.set.rid):plan(),ok=!!(c&&p&&p.desks.length&&c.students.length),m=S.mode;
  const b=(icon,text,fn,o={})=>h('button',{class:'rb'+(o.k?' '+o.k:''),'aria-pressed':o.an===undefined?null:String(o.an),disabled:o.aus,on:{click:fn}},o.sw?h('span',{class:'sw'}):ic(icon,24),h('span',{},text));
  const daten=b('auge','Daten',datenUm,{an:S.data,sw:true,k:'data',aus:!ok}),zur=b('zurueck','Zurück',undo,{aus:!S.undo.length&&!(S.sug&&S.sug.weg&&S.sug.weg.length)}),gr=c&&(c.gruppen||[]).length?b('gruppe','Gruppen',gruppenZeigen,{an:!!starke(c).length,aus:!ok}):'',luecke=h('div',{class:'gap'}),menu=b('menu','Menü',mMenue),steht=!!(c&&p&&p.desks.length);
  const teil=(x,icon,text,aus)=>b(icon,text,()=>uebergang(()=>modus(x)),{an:m===x||x==='sitz'&&m==='umzug',aus}),raum=istRaumTab();
  $('#rail').classList.toggle('planend',imPlanen());if(imPlanen())$('#rail').replaceChildren(daten,teil('sitz','tausch','Umsetzen',!ok),teil('bez','link','Beziehung',!ok),b(room()&&room().zu?'schloss':'tisch','Tische',()=>uebergang(()=>modus('tische','tische'),{flach:true}),{an:m==='tische'&&!raum,aus:!steht}),S.entwurf?'':b('haus','Räume',()=>uebergang(()=>modus('tische','raum')),{an:raum,aus:!c||!room()||!p}),
    gr,h('hr',{}),zur,luecke,b('hut','Unterricht',()=>uebergang(()=>S.entwurf?entwurfZu():setMode('')),{k:'plan'}),menu);
  else $('#rail').replaceChildren(daten,b('fehlt','Fehlt',()=>uebergang(()=>setMode(m==='anw'?'':'anw')),{an:m==='anw',aus:!ok}),b('wurf','Wer?',losen,{aus:!ok}),gr,b('kurs','Kurs\u00adliste',()=>mDabei(),{k:'kursl',an:!!(c&&ohneIn(c).length)||undefined,aus:!(c&&c.students.length)}),h('hr',{}),zur,luecke,b('stift','Sitz\u00adordnung',()=>uebergang(planen),{aus:!steht,k:'plan'}),menu);
}
const wannTag=x=>x.d===0?'heute':x.d===1?'morgen':x.d<7?'am '+TAGL[dOf(x.iso).getDay()]:'am '+dKurz(x.iso);
function planDrehen(){db.set.flip=!db.set.flip;save();render();toast(db.set.flip?'Blick von hinten zum Pult':'Blick vom Pult in die Klasse');}
/* Zwei Leisten: im Unterricht nur das Nötigste, unter „Sitzordnung“ alles zum Umsetzen. Welche zu sehen ist, ergibt sich aus dem, was gerade offen ist. */
const imPlanen=()=>!!S.entwurf||!!S.ord||['sitz','bez','tische','umzug'].includes(S.mode);
const planen=()=>{const c=cls(),p=plan();if(p&&p.desks.length)c.students.length?setMode('',true):setMode('tische');};
function setMode(m,ord){
  $('#toast').hidden=true;
  if(m==='tische'||S.mode==='tische'||S.fak)zoomWeg(m==='tische');
  if((S.mode==='sitz'||S.mode==='tische')&&m!==S.mode&&S.dirty){standMerken();S.dirty=false;save();}
  if(m!=='tische')S.rallg=null;if(S.tafel&&S.tafelIn)tafelRuhe();if(m==='bez'&&S.bf==='keine')S.bf='alle';if(m!==S.mode)S.auf=S.frd=false;S.anw='abs';S.mode=m;S.ord=!!ord&&!m;if(m!=='tische')S.rtab='tische';S.sel=null;S.vers=null;S.ziel=null;S.sug=null;S.lern=null;S.pick=null;S.aus=null;S.grund=null;S.mehr=null;S.tausch=null;S.mehrG=null;S.dreh=null;S.umz=m==='umzug'?{art:'alle',wege:false,wer:null}:null;umzStopp();S.ausNeu=S.wege=S.form=false;zuPop();render();
}
/* ===== Leiste unten ===== */
const btn=(t,fn,k='',o={})=>h('button',{class:'btn small '+k,disabled:o.aus,'aria-pressed':o.an===undefined?null:String(o.an),'aria-label':o.label,on:{click:fn}},o.ic?ic(o.ic,18):'',t);
const txt=(...k)=>h('div',{class:'txt'},...k);
/* Zusammengehörige Knöpfe in einem Block mit kleiner Überschrift */
const block_=(t,...k)=>h('div',{class:'cl',role:'group','aria-label':t},h('span',{},t),h('div',{},...k.filter(Boolean)));
/* Seltenes steckt hinter „Mehr“ */
const mehrKnopf=()=>btn(S.auf?'Weniger':'Mehr',()=>{S.auf=!S.auf;render();},'',{ic:'mehr',an:!!S.auf,label:S.auf?'Weniger Knöpfe zeigen':'Weitere Knöpfe zeigen'});
/* Welche Beziehungslinien: alle, nur grün, nur rot oder keine */
const linSeg=()=>h('div',{class:'seg',role:'group','aria-label':'Welche Linien'},[['alle','Alle'],['gut','Grün'],['rot','Rot'],['keine','Keine']].map(([k,t])=>btn(t,()=>{S.bf=k;render();},{gut:'lgut',rot:'lrot'}[k]||'',{an:(S.bf||'alle')===k,label:{alle:'Alle Linien zeigen, auch Wünsche',gut:'Nur grüne Linien zeigen',rot:'Nur rote Linien zeigen',keine:'Keine Linien zeigen'}[k]})));
function datenUm(){S.data=!S.data;render();toast(S.data?'Zeichen, Punkte und Farben sind sichtbar':'Nur Namen und Plätze sichtbar');}
/* Schritte: jede Änderung an den Plätzen wird gemerkt, ein Tipp springt dorthin zurück oder wieder vor */
function schrittText(c,A,B){
  const wo=q=>{const o={};for(const d in q)o[q[d]]=d;return o;},a=wo(A),b=wo(B),n=s=>stu(s,c)?kurz(stu(s,c),c):'',neu_=Object.keys(b).filter(s=>!(s in a)),weg=Object.keys(a).filter(s=>!(s in b)),zug=Object.keys(b).filter(s=>s in a&&a[s]!==b[s]);
  if(zug.length===2&&!neu_.length&&!weg.length&&a[zug[0]]===b[zug[1]]&&a[zug[1]]===b[zug[0]])return n(zug[0])+' ⇄ '+n(zug[1]);
  if(zug.length+neu_.length+weg.length===1)return zug.length?n(zug[0])+' umgesetzt':neu_.length?n(neu_[0])+' gesetzt':n(weg[0])+' ohne Platz';
  return zug.length?mehr(zug.length,'Wechsel','Wechsel'):neu_.length?neu_.length+' gesetzt':weg.length+' ohne Platz';
}
function schritteMerken(c,p){
  const k=planKey()+(S.entwurf?'e':''),jetzt=JSON.stringify(Object.entries(p.seats).sort()),T=p.desks.map(d=>d.id).sort().join();let Q=S.schritte;
  if(!Q||Q.k!==k||Q.T!==T)Q=S.schritte={k,T,i:0,l:[{j:jetzt,seats:{...p.seats},t:'Anfang'}]};if(Q.l[Q.i].j===jetzt)return Q;
  const da=[Q.i-1,Q.i+1,...Q.l.keys()].find(i=>Q.l[i]&&Q.l[i].j===jetzt);if(da!==undefined){Q.i=da;return Q;}
  Q.l=Q.l.slice(0,Q.i+1);Q.l.push({j:jetzt,seats:{...p.seats},t:schrittText(c,Q.l[Q.i].seats,p.seats)});if(Q.l.length>13)Q.l.splice(1,1);Q.i=Q.l.length-1;return Q;
}
function schrittZu(i){const Q=S.schritte,p=plan();if(!Q||!Q.l[i]||i===Q.i)return;undoPlan('Schritt');p.seats={...Q.l[i].seats};Q.i=i;S.ziel=null;S.tausch=null;S.dirty=true;save();render();}
function schrittLeiste(){
  const Q=S.schritte;if(!Q||Q.l.length<2)return'';const L=h('div',{class:'schritte',role:'group','aria-label':'Schritte'},h('b',{},'Schritte'),Q.l.map((x,i)=>h('button',{class:'btn small'+(i>Q.i?' spaeter':''),'aria-pressed':String(i===Q.i),on:{click:()=>schrittZu(i)}},i?h('i',{},i):null,x.t)));
  requestAnimationFrame(()=>{const a=L.querySelector('[aria-pressed=true]');if(a)L.scrollLeft=Math.max(0,a.offsetLeft-L.clientWidth/2);});return L;
}
function barRand(){const b=$('#bar');b.classList.toggle('mehru',b.scrollTop+b.clientHeight<b.scrollHeight-10);}
function renderBar(){grpStimmt(cls());barBau();const b=$('#bar');if(!b._h){b._h=1;b.addEventListener('scroll',barRand,{passive:true});}barRand();}
function barBau(){
  const b=$('#bar'),c=cls(),p=plan();b.replaceChildren();b.className='';b.hidden=true;$('#stage').classList.toggle('edit',S.mode==='tische'&&!!room()&&!room().zu);if(!c||!p)return;
  const fertig=()=>btn('Fertig',()=>uebergang(()=>setMode('')),'strong'),ohne=sorted(raumKl(c)).filter(s=>!deskOf(s.id,p));
  if(S.sug){b.classList.toggle('neben',barNeben(p));b.classList.add('vor');return barVorschlag(b,c,p);}
  if(S.lern)return barLernen(b,c);
  b.classList.toggle('neben',barNeben(p));
  if(S.mode==='bez'){
    const k=konflikte(c,p,p.seats),w=(c.wuensche||[]).length,ab=paarLage(c,p,p.seats).ab;
    b.append(txt(S.sel?h('span',{},h('b',{},kurz(stu(S.sel))),' ist gewählt, nur seine Linien sind kräftig. Tipp jetzt den zweiten Schüler an oder noch einmal auf '+kurz(stu(S.sel))+'.'):'Zieh eine Linie von einem Schüler zum anderen oder tipp beide nacheinander an. Das X auf einer Linie löscht sie.',k.length?h('div',{},mehr(k.length,'Paar sitzt','Paare sitzen')+' gerade ungünstig.'):'',c.jm?h('div',{},jmText(c)):'',ab.length?h('div',{},mehr(ab.length,'gekoppeltes Paar sitzt','gekoppelte Paare sitzen')+' noch getrennt. „Plätze vorschlagen“ setzt es zusammen.'.replace('es zusammen',ab.length>1?'sie zusammen':'es zusammen')):''),gruppenLeiste(c,false),
      block_('Linien',c.rels.length||w?linSeg():''),block_('Übersicht',btn('Netz',()=>mNetz(S.sel),'',{ic:'netz'})),block_('Setzen',btn('Plätze vorschlagen',vorschlagen),fertig()));
  }else if(S.mode==='anw'){
    const l=aktiv(),H=S.anw==='H',n=!l?0:H?c.students.filter(s=>hatH(s.id,l)).length:l.abs.length,art=(k,t)=>btn(t,()=>{S.anw=k;render();},'',{an:(S.anw||'abs')===k});
    b.append(h('div',{class:'seg',role:'group','aria-label':'Was wird eingetragen?'},art('abs','Fehlt'),art('H','Ohne Hausaufgabe')),
      H?txt('Tipp alle an, die keine Hausaufgabe haben. ',h('b',{},n?n+' ohne Hausaufgabe':'Noch niemand eingetragen')):txt('Tipp an, wer heute fehlt. ',h('b',{},n?mehr(n,'Schüler fehlt','Schüler fehlen'):'Alle da')),H?'':btn('Kursliste',()=>mDabei()),!H&&n&&gruppenGross(p).length?btn('Lücken füllen',lueckenFuellen):'',fertig());
  }else if(S.mode==='sitz'){
    const Q=S.sug?null:schritteMerken(c,p);
    if(S.mehr)barMehr(b,c);
    else if(S.ziel)barZiel(b,c,p);
    else if(S.grund&&barGrund(b,c)){}
    else{
      const jm=c.jm?jmPaare(c,p,p.seats).length:0;
      b.append(h('div',{class:'txt breit'},ohne.length?'Zieh die Namen auf freie Plätze oder lass alle automatisch setzen.':db.set.direkt?'Direkt schieben ist an: Zieh jemanden auf einen Platz oder tipp erst den Schüler und dann den Platz an. Es gilt sofort.':'Tipp jemanden an, dann zeigt die App passende Plätze.',jm?h('div',{class:'dagegen'},'An '+mehr(jm,'Stelle','Stellen')+(jmGetrennt(c)?' sitzen Junge und Mädchen zusammen.':' sitzen zwei Jungen oder zwei Mädchen nebeneinander.')):null),gruppenLeiste(c));
      /* Oben nur, was man ständig braucht: erst setzen, dann „Fertig“, ganz am Ende „Zurück“. Der Rest liegt hinter „Mehr“. */
      b.append(ohne.length?btn('Alle setzen',alleSetzen,'strong'):'',btn('Plätze vorschlagen',vorschlagen,'',{ic:'tausch'}),btn('Direkt schieben',()=>{db.set.direkt=!db.set.direkt;save();render();},'',{an:!!db.set.direkt}),mehrKnopf(),h('i',{class:'luecke'}),btn('Fertig',()=>uebergang(()=>setMode('')),ohne.length?'':'strong'));
      if(S.auf)b.append(h('div',{class:'mehrz'},block_('Setzen',btn('Kursliste',()=>mDabei(),'',{an:!!ohneIn(c).length})),block_('Junge/Mädchen',btn('Abwechselnd',()=>jmSchalter(true),'',{an:c.jm===true,label:'Junge/Mädchen abwechselnd'}),btn('Getrennt',()=>jmSchalter('getrennt'),'',{an:c.jm==='getrennt',label:'Junge/Mädchen getrennt'}),btn('Zwei Seiten',()=>jmSchalter('seiten'),'',{an:jmSeiten(c),label:'Mädchen auf eine Seite, Jungen auf die andere'}),jmSeiten(c)?btn('Seiten tauschen',seitenTausch,'',{ic:'tausch'}):''),
        block_('Pläne',btn('Frühere Pläne',mFrueher),S.entwurf?'':btn('Entwurf',entwurfAuf)),
        block_('Ansicht',btn('Drehen',planDrehen,'',{ic:'dreh',an:!!db.set.flip}),S.entwurf?'':btn('Umzug',umzugZeigen,'',{aus:!umzugJetzt(),label:'Umzug zeigen'}))));
      b.append(schrittLeiste());
      if(ohne.length)b.append(h('div',{class:'chips'},ohne.map(s=>h('button',{class:'chip','data-sid':s.id},kurz(s)))));
    }
  }else if(S.mode==='tische')barTische(b,p,room(),fertig);
  else if(S.mode==='umzug')barUmzug(b,c,p);
  else if(S.vers&&!S.mode){const l=aktiv();b.append(ic('tausch',24),txt(h('b',{},kurz(stu(S.vers))+' versetzen: '),'Tipp auf den neuen Platz. Wer dort sitzt, tauscht mit.'+(S.versM?' Grün geht, Gelb hängt an einer Verbindung, Rot geht nicht.':'')+(l&&l.rid===db.set.rid?' Es gilt nur für diese Stunde.':'')),l?btn(amSonder(S.vers,l)!==undefined?'Fester Platz':'Sonderplatz',()=>{const q=S.vers;S.vers=null;sonderplatz(q);},'',{ic:'ecke'}):'',btn('Abbrechen',()=>{S.vers=null;render();}));}
  else if(!S.entwurf&&aktiv()&&heuteSitz(p)!==p.seats){const w=heuteSitz(p);b.append(txt(h('b',{},'Nur diese Stunde: '),mehr(wechsel(p,w),'Schüler sitzt','Schüler sitzen')+' anders. Danach gilt wieder der feste Platz.'),btn('Feste Plätze',heuteWeg));}
  else if(ohne.length&&c.students.length)b.append(txt(mehr(ohne.length,'Schüler hat','Schüler haben')+' noch keinen Platz.'),btn('Plätze verteilen',()=>setMode('sitz'),'strong'));
  b.hidden=!b.children.length;
}
const TB={1:'<rect x="19" y="9" width="22" height="19" rx="2"/>',4:'<path d="M11 2H49V34H11ZM30 2V34M11 18H49"/>',6:'<path d="M2 2H58V34H2ZM20.700 2V34M39.300 2V34M2 18H58"/>',s:'<rect x="17" y="10" width="26" height="18" rx="4" stroke-dasharray="4 3"/><path d="M30 14v10M25 19h10" stroke-width="1.700"/>',tafel:'<rect x="3" y="11" width="54" height="13" rx="2"/><path d="M12 17.500h26" stroke-width="1.700"/>',fenster:'<path d="M5 12H55V23H5ZM30 12V23M5 17.500H55"/>',digi:'<rect x="5" y="6" width="50" height="19" rx="2"/><path d="M18 25l-4 8M42 25l4 8M12 12h20"/>',tuer:'<path d="M13 30V5M13 5A25 25 0 0 1 38 30M3 30H13M38 30H56"/>'};
function barTische(b,p,r,fertig){
  if(!S.rtab)S.rtab='tische';if(S.rtab==='raum'&&!S.aus)return barRaum(b,p,r,fertig);
  if(r.zu){const raum=S.rtab!=='tische';b.append(...(raum?[raumTabs(b,p,fertig)]:[]),ic('schloss',26),txt(h('b',{},r.name+' ist abgeschlossen.'),raum?' Wände und Möbel lassen sich nicht ändern.':' Die Tische lassen sich nicht verschieben.'),!raum&&nummern(p).length?btn('Tische beschriften',()=>mTischNamen(null),'',{ic:'stift'}):'',btn('Aufschließen',()=>{r.zu=false;save();render();},'strong'),raum?'':btn('Fertig',()=>uebergang(()=>setMode(''))));if(raum)b.className='stellen';return;}
  if(S.aus)return barAusrichten(b,p,r);
  b.className='stellen'+(barNeben(p)?' neben':'');if(S.wege)S.wegeErg=wege(p,r);
  const reiter3=raumTabs(b,p,fertig);
  if(raumTab()){
    const L=S.rtab==='wand'?['tafel','digi','fenster','tuer','pinn','karte','poster','bilder','uhr','wimpel','regalw','haken','pse']:['pflanze','buecher','schrank','teppich','sofa','globus','glas','bank','wasch'];
    b.append(reiter3,h('div',{class:'palette dpal'},L.map(k=>h('button',{class:'pal','data-neu':k,on:{click:e=>{if(e.detail===0)neuesDing(k);}}},dingIcon(k),k==='digi'?'Digitaltafel':dingName(k)))),
      h('div',{class:'zeile'},btn('Grundausstattung',()=>{undoPlan('Grundausstattung');grundAus(room(),true);S.sel=null;S.dirty=true;save();render();toast('Die Grundausstattung steht wieder',true);},'',{ic:'zurueck'}),btn('Alles löschen',mRaumLeer,'',{ic:'muell'}),h('span',{class:'txt tipp'},S.rtab==='wand'?'Zieh etwas an eine Wand. Antippen zum Verschieben oder Löschen.':'Zieh etwas in den Raum. An der Wand stellt es sich von selbst gerade.')));
    return;
  }
  const teil=(k,t)=>h('button',{class:'pal','data-neu':k,on:{click:e=>{if(e.detail===0)neuesTeil(k);}}},svg(`<svg aria-hidden="true" viewBox="0 0 60 36" width="60" height="36" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round" stroke-linecap="round">${TB[k]}</svg>`),t);
  const g=S.sel&&p.desks.filter(d=>d.g===S.sel),v=(r.vorl||[]).find(x=>x.id===p.vid);
  b.append(reiter3,h('div',{class:'palette'},teil('1','Einzeltisch'),teil('4','Vierertisch'),teil('6','Sechsertisch'),teil('s','Sonderplatz'),h('i',{class:'tr'}),
      h('button',{id:'korb',class:'pal','aria-label':'Papierkorb: Markiertes löschen',on:{click:()=>{if(S.sel)loeschMarkiert();else toast('Zieh einen Tisch hier hinein, dann ist er weg');}}},ic('muell',32),'Papierkorb')),
    h('div',{class:'zeile'},tischLookWahl(),btn(v?'Vorlage: '+v.name:'Raumvorlagen',mVorlagen,p.desks.length?'':'strong',{ic:'stapel'}),btn('Alles löschen',mRaumLeer,'',{ic:'muell',aus:!p.desks.length&&!waende(r).length&&!r.digi}),p.desks.length&&!S.rallg?btn('Optimal verteilen',()=>massstab(p,r)?ausrichten():ohneMass(true),'',{ic:'richt'}):'',
      g&&g.length>1?btn('Gruppe lösen',()=>loesen(S.sel)):'',g&&g.length&&!g[0].sonder?btn('Beschriften',()=>mTischNamen(S.sel),'',{ic:'stift'}):nummern(p).length?btn('Tische beschriften',()=>mTischNamen(null),'',{ic:'stift'}):'',g&&g.length&&!g[0].sonder&&S.data?btn(g[0].fb?'Tisch für '+g[0].fb:'Tisch für …',()=>popTischFb(g[0]),'',{an:!!g[0].fb}):'',mehrKnopf()),
    S.auf?h('div',{class:'zeile'},btn('Maße',mMasse,'',{ic:'mass',an:!!(r.mass&&r.mass.an)}),btn('Tischform',()=>{S.form=!S.form;render();},'',{ic:'form',an:!!S.form}),btn('Raster',()=>{undoPlan('Raster');p.raster=!p.raster;if(p.raster)p.cfg=null;save();render();},'',{an:p.raster}),btn('Laufwege',()=>{if(!S.wege&&!massstab(p,r))return ohneMass();S.wege=!S.wege;render();},'',{ic:'weg',an:!!S.wege}),btn('Abschließen',abschliessen,'',{ic:'schloss'})):'',
    S.dreh?h('div',{class:'zeile tform'},btn('So drehen',drehNehmen,'strong',{ic:'richt'}),txt('Die blaue Vorschau zeigt, wie der Tisch am besten zur '+S.dreh.name+' steht'+(S.dreh.vor>S.dreh.nach?(S.dreh.nach?', dann säßen nur noch '+S.dreh.nach+' mit dem Rücken dazu':', dann säße niemand mit dem Rücken dazu'):'')+'.')):'',!S.dreh&&!S.form&&!S.wege?h('div',{class:'txt tipp'},S.sel?'Ziehen verschiebt. Drehen mit zwei Fingern oder am runden Knopf.':p.desks.length?'Tisch antippen oder in den Raum ziehen. Nah aneinander rasten sie ein.':'Der Raum ist leer. Nimm eine Raumvorlage oder zieh Tische hinein.'):'',S.rallg&&p.desks.length&&!S.sel?h('div',{class:'zeile grundz'},txt('So stehen die Tische in „'+r.name+'“, wenn eine Klasse neu dazukommt.'),planDrin(cls(),r)?btn('Für '+cls().name+' übernehmen',grundAnKlasse,'',{ic:'tisch'}):''):'',S.form?h('div',{class:'zeile tform'},...(wand(r).s?[txt('Die Tischgröße kommt aus den echten Raummaßen.'),btn('Maße ändern',mMasse)]:[txt(h('b',{},'Sitzplätze:')),btn('Schmäler',()=>tischForm(-1,0)),btn('Breiter',()=>tischForm(1,0)),btn('Kürzer',()=>tischForm(0,-1)),btn('Länger',()=>tischForm(0,1)),btn('Normal',()=>tischForm(0,0))])):'',S.wege?h('div',{class:'txt breit'+(S.wegeErg.zu.length||S.wegeErg.tuer&&!S.wegeErg.tuerFrei?' dagegen':'')},wegeText(S.wegeErg)):'');
}
/* ===== Tische bearbeiten ===== */
function neuesTeil(k,w){ // w: Ort im Raum; ohne Ort sucht sich das Teil selbst einen freien Platz
  const p=plan(),r=room(),W=wand(r);undoPlan('Neu im Raum');S.dirty=true;
  if(k==='digi'){const s=W.s||150;r.digi=w?{x:w.x,y:w.y,r:0}:{x:W.x1-1.15*s,y:W.y1-.75*s,r:-35};S.sel='digi';save();render();return{art:'pult',k:'digi',q:digiVon(r),a:w,weg:true};}
  if(WMASS[k]){const t={id:uid(),t:k,...(w?wandNah(w,W):k==='tuer'?tuerOrt(p,r):{s:k==='fenster'?1:2,f:.5})};waende(r).push(t);S.sel='w:'+t.id;save();render();return{art:'wand',id:t.id,weg:true};}
  const n=k==='s'?1:+k,mach=(x,y)=>{const g=block(n,x,y,p.dw,p.dh);if(k==='s')g[0].sonder=true;return g;};let ort=null;
  if(w)ort=mach(w.x,w.y);
  else{
    if(p.cfg&&k==='1'){const f=zellen(p.cfg,r).find(z=>!p.desks.some(d=>Math.hypot(d.x-z.x,d.y-z.y)<20));if(f)ort=mach(f.x,f.y);}
    const q=pultVon(r),frei=(g,l=16,u=14)=>{const B=huelle(g,p);return B.x0>W.x0+4&&B.x1<W.x1-4&&B.y0>W.y0+22&&B.y1<W.y1-u&&g.every(a=>p.desks.every(d=>!ueber(a,d,p,-l)))&&(B.x1<q.x-q.w/2-10||B.x0>q.x+q.w/2+10||B.y1<q.y-q.h/2-10);};
    if(k==='s')for(const s of[-1,1]){const g=mach(q.x+s*(q.w/2+SONDER.dw/2+70),Math.min(q.y,W.y1-SONDER.dh/2-5));if(!ort&&frei(g,8,4))ort=g;}
    for(let y=W.y1-150;y>W.y0+50&&!ort;y-=36)for(let x=W.x0+70;x<W.x1-50&&!ort;x+=36){const g=mach(x,y);if(frei(g))ort=g;}
    if(!ort)ort=mach(WW/2,WH*.45);
  }
  p.desks.push(...ort);S.sel=ort[0].g;save();render();
  return{art:'tisch',start:ort.map(q=>({...q})),a:w,weg:true};
}
/* Neue Tür dorthin, wo davor nichts steht: erst vorn an den Seiten, dann hinten */
function tuerOrt(p,r){
  const W=wand(r);for(const[s,f]of[[3,.86],[1,.86],[3,.14],[1,.14],[2,.12],[2,.88],[0,.12],[0,.88]]){const o=wandOrt({t:'tuer',s,f},W),tief=W.s?.9*W.s:70,x=o.x+(s===3?tief/2:s===1?-tief/2:0),y=o.y+(s===0?tief/2:s===2?-tief/2:0),B={x0:x-(s%2?tief:o.l)/2,x1:x+(s%2?tief:o.l)/2,y0:y-(s%2?o.l:tief)/2,y1:y+(s%2?o.l:tief)/2};
    if(waende(r).some(t=>t.s===s&&Math.abs(t.f-f)<.12))continue;const q=pultVon(r);if([...p.desks.map(d=>huelle([d],p)),huelle([q],{dw:q.w,dh:q.h})].every(H=>H.x0>B.x1||H.x1<B.x0||H.y0>B.y1||H.y1<B.y0))return{s,f};}
  return{s:3,f:.86};
}
function wandNah(w,R){
  const ab=[w.y-R.y0,R.x1-w.x,R.y1-w.y,w.x-R.x0].map(Math.abs),s=ab.indexOf(Math.min(...ab));
  return{s,f:clamp(s%2?(w.y-R.y0)/(R.y1-R.y0):(w.x-R.x0)/(R.x1-R.x0),0,1)};
}
function loeschMarkiert(){
  const p=plan(),r=room();if(S.sel==='pult')return toast('Das Pult bleibt im Raum. Du kannst es verschieben und drehen.');
  if(S.sel==='digi'){undoPlan('Gelöscht');r.digi=null;}
  else if(String(S.sel).startsWith('d:')){undoPlan('Gelöscht');festmachen(r);r.deko=r.deko.filter(t=>'d:'+t.id!==S.sel);}
  else if(String(S.sel).startsWith('w:')){undoPlan('Gelöscht');if(raumTab())festmachen(r);r.wand=waende(r).filter(t=>'w:'+t.id!==S.sel);}
  else{const t=p.desks.filter(d=>d.g===S.sel);if(!t.length||gesperrt(...t.map(d=>p.seats[d.id])))return;undoPlan('Tisch gelöscht');for(const d of t)delete p.seats[d.id];p.desks=p.desks.filter(d=>d.g!==S.sel);S.dirty=true;}
  S.sel=null;save();render();toast('Gelöscht',true);
}
function loesen(g){const p=plan(),t=p.desks.filter(d=>d.g===g);if(t.length<2)return;undoPlan('Gruppe gelöst');t.forEach(d=>{d.g=uid();delete d.q;delete d.tn;delete d.tf;});S.sel=null;S.dirty=true;save();render();toast('Gruppe gelöst, die Tische lassen sich jetzt einzeln verschieben',true);}
function drehGruppe(g,w,m=mitte(g)){return g.map(d=>{const[a,b]=rotp(d.x-m.x,d.y-m.y,w);return{id:d.id,x:m.x+a,y:m.y+b,r:norm(d.r+w),sonder:d.sonder};});}
function imRaum(p,neu){
  const W=wand(),B=huelle(neu,p),dx=B.x0<W.x0?W.x0-B.x0:B.x1>W.x1?W.x1-B.x1:0,dy=B.y0<W.y0+12?W.y0+12-B.y0:B.y1>W.y1-8?W.y1-8-B.y1:0;return neu.map(n=>({...n,x:n.x+dx,y:n.y+dy}));
}
function schiebe(p,start,dx,dy){
  let neu=start.map(d=>({id:d.id,x:d.x+dx,y:d.y+dy,r:d.r,sonder:d.sonder})),g=null;neu=imRaum(p,neu);
  if(start[0].sonder)return{neu,g};
  if(p.raster&&p.cfg&&start.length===1){
    let b=null,bd=1e9;for(const z of zellen(p.cfg,room())){if(p.desks.some(d=>d.id!==start[0].id&&Math.hypot(d.x-z.x,d.y-z.y)<20))continue;const e=Math.hypot(z.x-neu[0].x,z.y-neu[0].y);if(e<bd){bd=e;b=z;}}
    return{neu:b&&bd<150?[{...neu[0],x:b.x,y:b.y}]:neu,g:null};
  }
  if(p.raster){const a=neu[0],ex=Math.round((a.x-p.dw/2)/28)*28+p.dw/2-a.x,ey=Math.round((a.y-p.dh/2)/28)*28+p.dh/2-a.y;neu=neu.map(n=>({...n,x:n.x+ex,y:n.y+ey}));}
  const e=einrasten(p,neu);if(e){neu=e.neu;g=e.g;}
  return{neu,g};
}
function uebernehmeLage(p,neu,g){neu.forEach(n=>Object.assign(p.desks.find(d=>d.id===n.id),{x:n.x,y:n.y,r:n.r}));if(g){const ids=neu.map(n=>n.id);p.desks.forEach(d=>{if(ids.includes(d.id))d.g=g;});S.sel=g;}S.dirty=true;save();}
const ueberKorb=e=>{const k=$('#korb');if(!k)return false;const b=k.getBoundingClientRect(),ja=e.clientX>b.left-14&&e.clientX<b.right+14&&e.clientY>b.top-26&&e.clientY<b.bottom+20;k.classList.toggle('auf',ja);return ja;};
/* ===== Berührungen ===== */
const G={strokes:[],desk:null,t:0,lang:0,cur:null},P=new Map();
 // P: alle Finger, die gerade aufliegen
let Z=null,Zwei=null,warte=false,stiftZeit=0;
 // laufendes Ziehen, Zwei-Finger-Geste
const deskAt=(x,y)=>{const e=document.elementsFromPoint(x,y).find(n=>n.closest&&n.closest('.desk'));const d=e&&e.closest('.desk');return d&&plan()?plan().desks.find(q=>q.id===d.dataset.id):null;};
/* Beim Zeichnen zählt der Anfang; knapp daneben gilt auch noch */
function deskNah(x,y){const d=deskAt(x,y);if(d||!plan())return d;const p=plan(),w=toWorld(x,y),l=13/V.k;let b=null,bd=1e9;for(const q of p.desks){const[a,c]=rotp(w.x-q.x,w.y-q.y,-q.r),{dw,dh}=dm(q,p),e=Math.max(Math.abs(a)-dw/2,Math.abs(c)-dh/2);if(e<l&&e<bd){bd=e;b=q;}}return b;}
const inkPfad=pts=>pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join('')+(pts.length===1?'l.1 0':'');
function stagePt(e){const b=$('#stage').getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top};}
function inkUhr(){clearTimeout(S.inkT);S.inkT=setTimeout(()=>{const n=$('#ink');if(!n.children.length)return;clearTimeout(G.t);clearTimeout(G.lang);G.cur=G.pfad=G.desk=null;G.strokes=[];n.classList.add('weg');setTimeout(()=>{if(!G.cur)inkWeg();n.classList.remove('weg');},320);},1500);}
function inkNeu(){inkUhr();$('#ink').classList.remove('weg');const p=document.createElementNS('http://www.w3.org/2000/svg','path');$('#ink').append(p);return p;}
function inkWeg(){$('#ink').replaceChildren();$('#ink').classList.remove('nein');}
const fange=e=>{try{$('#stage').setPointerCapture(e.pointerId);}catch(_){}};
function abbruch(){ // laufende Ein-Finger-Aktion beenden, ohne etwas einzutragen
  clearTimeout(G.lang);if(G.cur){G.cur=null;if(G.pfad){G.pfad.remove();G.pfad=null;}if(!G.strokes.length)G.desk=null;}
  if(Z&&Z.lang)clearTimeout(Z.lang);if(Z&&Z.art==='rad')zuPop();if(Z&&Z.pf)inkWeg();$('#ghost').hidden=true;$$('.zieht').forEach(x=>x.classList.remove('zieht'));
}
/* Zweiter Tipp auf denselben Platz innerhalb einer knappen halben Sekunde? Gerechnet wird mit der Zeit des Fingers, nicht mit der des Rechnens dazwischen. */
function doppelt(d,t){const x=S.dt;S.dt={id:d.id,t};if(x&&x.id===d.id&&t-x.t<480){S.dt=null;return true;}return false;}
function runter(e){
  if(!P.size&&$('.pop.rad')&&!e.target.closest('.pop.rad'))return zuPop();
  if(e.target.closest('#planv'))return planUm();if(e.target.closest('#plano,#obent,#bar,#toast,#ban,.pop,#fkreis,#leer,#ganz,#blicke,#tdel,#dingw'))return;
  if(e.pointerType==='mouse'&&e.button>0)return;
  if(e.pointerType==='touch'&&([...P.values()].some(q=>q.t==='pen')||Date.now()-stiftZeit<350))return; // Handballen neben dem Stift
  if(e.pointerType==='pen'){stiftZeit=Date.now();if([...P.values()].some(q=>q.t==='touch')){abbruch();P.clear();Z=Zwei=null;warte=false;}
    if(!db.set.stift&&!S.stiftFrage&&!S.mode){S.stiftFrage=true;toastKnopf('Stift erkannt. Soll nur noch der Stift zeichnen?','Ja',()=>{db.set.stift=true;save();toast('Der Stift zeichnet, der Finger schiebt und zoomt. Umstellen geht im Menü.');});}}
  P.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.pointerType,z:e.target});fange(e);
  if(warte)return;if(P.size===2)return freiDa()?freiZwei():zweiStart();if(P.size===3)return freiDa()?undefined:dreiStart();if(P.size>3)return;
  zuPop();const p=plan(),c=cls();if(!p||!c)return;
  const pt=stagePt(e),d=deskAt(e.clientX,e.clientY),pan=()=>{Z={art:'pan',x:e.clientX,y:e.clientY,U0:{...U}};},r=room();
  if(S.zeigen)return pan();
  if(freiDa()){const s0=d&&sitzt(d);Z={art:'frei',e,x:e.clientX,y:e.clientY,weg:false};if(s0&&!S.mode&&!S.vers)Z.lang=setTimeout(()=>{if(Z&&Z.art==='frei'&&!Z.weg)radAuf(d,Z.x,Z.y);},420);return;}
  if(S.mode==='tische'){
    if(r.zu||S.aus||S.rtab==='raum')return pan();
    if(raumTab()){const k=dingAn(pt.x,pt.y);if(!k){if(S.sel){S.sel=null;dingMark();}return pan();}S.sel=k;dingMark();const o=dingObj(k),hoch=dingHoehe(k);Z={art:'ding',k,q:k==='pult'?pultVon(r):k==='digi'?digiVon(r):{...o},a:bodenPkt(e.clientX,e.clientY,hoch),hoch,wx:e.clientX,wy:e.clientY,weg:false};return;}
    const knob=e.target.closest('#knob'),wd=e.target.closest('[data-wand]'),pu=e.target.closest('[data-pult]'),w=toWorld(e.clientX,e.clientY);
    if(knob){if(S.sel==='pult'||S.sel==='digi'){Z={art:'pknob',k:S.sel,m:S.sel==='pult'?pultVon(r):digiVon(r)};}else{const g=p.desks.filter(q=>q.g===S.sel).map(q=>({...q}));Z={art:'knob',g,m:mitte(g)};}return;}
    if(d&&!(pu&&pu.dataset.pult==='digi')){
      if(S.sel!==d.g){S.sel=d.g;render();}
      Z={art:'tisch',d,start:gruppe(p,d).map(q=>({...q})),a:w,weg:false,wx:e.clientX,wy:e.clientY};return;}
    if(pu){const k=pu.dataset.pult;S.sel=k;render();const q=k==='pult'?pultVon(r):digiVon(r);Z={art:'pult',k,q,a:w,wx:e.clientX,wy:e.clientY};return;}
    if(wd){S.sel='w:'+wd.dataset.wand;render();Z={art:'wand',id:wd.dataset.wand,wx:e.clientX,wy:e.clientY};return;}
    if(S.sel){S.sel=null;render();}
    return pan();
  }
  const nr=['','sitz','bez'].includes(S.mode)&&!S.vers&&!S.mehr&&!S.ziel&&!S.sug&&!S.lern&&!S.fak&&e.target.closest&&e.target.closest('.nr[data-g]');if(nr){Z={art:'nr',g:nr.dataset.g,x:e.clientX,y:e.clientY};return;}
  /* Pult: antippen schaltet die Daten, der Kaffeebecher holt das Klassentier in diesen Raum */
  if(!d&&!S.lern&&!S.sug&&!e.target.closest('.tier')){const q=pultVon(r),w=toWorld(e.clientX,e.clientY),[x,y]=rotp(w.x-q.x,w.y-q.y,-q.r);if(Math.abs(x)<=q.w/2+6&&Math.abs(y)<=q.h/2+6){Z={art:'pultT',kaffee:['','umzug'].includes(S.mode)&&x>q.w/2-Math.max(30,q.w*.14)-Math.max(30,24/V.k),x:e.clientX,y:e.clientY,U0:{...U}};return;}}
  const sid=d&&sitzt(d);
  if(S.mode==='bez'){const x=e.target.closest&&e.target.closest('.xweg');if(x){Z={art:'xweg',r:S.xe[+x.dataset.x].r,x:e.clientX,y:e.clientY};return;}if(sid)Z={art:'bez',sid,a:toStage(d),x:e.clientX,y:e.clientY};else pan();return;}
  if(S.mode==='umzug'){if(sid)Z={art:'umz',sid,x:e.clientX,y:e.clientY};else pan();return;}
  if(S.mode==='anw'){if(sid)Z={art:'anw',sid,x:e.clientX,y:e.clientY};else pan();return;}
  if(S.mode==='sitz'){
    if(S.tauschT&&performance.now()-S.tauschT<450)return pan();
    if(S.tausch&&!S.sug&&d&&!d.sonder){Z={art:'tausch',d,sid,x:e.clientX,y:e.clientY};return;}
    if(S.sug&&d&&!d.sonder){Z={art:'sugw',d,sid:S.sug.list[S.sug.i].seats[d.id]||null,x:e.clientX,y:e.clientY,U0:{...U}};return;}
    if(S.sug||!d||d.sonder)return pan();
    if(S.mehr){const zs=S.mehrV&&S.mehrV.nach[d.id];if(!sid&&!zs)return pan();Z={art:'mehr',sid:zs||sid,tipp:sid,x:e.clientX,y:e.clientY};}
    else if(S.ziel)Z={art:'ziel',d,x:e.clientX,y:e.clientY};
    else if(sid)Z={art:'sitz',sid,d,x:e.clientX,y:e.clientY,weg:false};else Z={art:'leer',d,x:e.clientX,y:e.clientY,U0:{...U}};return;
  }
  if(S.sug&&d&&!d.sonder){Z={art:'sugw',d,sid:S.sug.list[S.sug.i].seats[d.id]||null,x:e.clientX,y:e.clientY,U0:{...U}};return;}
  if(S.vers){if(!d)return pan();Z={art:'vers',d,x:e.clientX,y:e.clientY};return;}
  if(S.lern||S.sug)return pan();
  if(e.target.closest('.tier')){Z={art:'tier',x:e.clientX,y:e.clientY,weg:false};return;}
  /* Unterricht: zeichnen, tippen, lange drücken */
  if(db.set.stift&&e.pointerType==='touch'){ // nur der Stift zeichnet
    if(!d)return pan();
    Z={art:'finger',d,x:e.clientX,y:e.clientY,U0:{...U}};if(sid)Z.lang=setTimeout(()=>{if(Z&&Z.art==='finger'&&!Z.weg)radAuf(d,Z.x,Z.y);},420);return;
  }
  clearTimeout(G.t);
  let ziel=d||deskNah(e.clientX,e.clientY);
  if(G.strokes.length&&G.desk){
    const m=toStage(G.desk),nah=Math.hypot(pt.x-m.x,pt.y-m.y)<Math.max(p.dw,p.dh)*V.k*.95;
    if((d&&d.id===G.desk.id)||(nah&&(!d||G.strokes.length<3)))ziel=G.desk;else fertigZeichen();
  }
  if(!ziel)return pan();
  if(!sitzt(ziel)){Z={art:'leer',d:ziel,x:e.clientX,y:e.clientY,U0:{...U}};return;}
  G.desk=ziel;G.cur=[pt];G.pfad=null;const cx=e.clientX,cy=e.clientY;
  if(!G.strokes.length)G.lang=setTimeout(()=>{if(G.cur&&!G.pfad){G.cur=null;const q=G.desk;G.desk=null;radAuf(q,cx,cy);}},420);
}
/* ----- Zwei Finger: zoomen, beim Tischestellen auch drehen ----- */
function zweiLage(){const b=$('#stage').getBoundingClientRect(),[a,c]=[...P.values()];return{d:Math.max(20,Math.hypot(a.x-c.x,a.y-c.y)),a:Math.atan2(c.y-a.y,c.x-a.x)*180/PI,x:(a.x+c.x)/2-b.left,y:(a.y+c.y)/2-b.top,cx:(a.x+c.x)/2,cy:(a.y+c.y)/2};}
function zweiStart(){
  const p=plan();abbruch();if(G.strokes.length)fertigZeichen();if(!p||!p.desks.length){Z=null;warte=true;return;}
  let g=null;
  if(S.mode==='tische'&&!room().zu&&!raumTab()){
    if(Z&&Z.art==='tisch')g=Z.erg?Z.start.map((q,i)=>({...q,...Z.erg.neu[i]})):Z.start;
    else{for(const q of P.values()){const d=deskAt(q.x,q.y);if(d){g=gruppe(p,d).map(x=>({...x}));break;}}}
    if(g){if(!(Z&&Z.weg))undoPlan('Gedreht');S.sel=p.desks.find(d=>d.id===g[0].id).g;$('#knob').hidden=true;}
  }
  Z=null;const l=zweiLage();Zwei={art:g?'dreh':'zoom',l,U0:{...U},g,m:g&&mitte(g),w:toWorld(l.cx,l.cy)};
}
function zweiZieh(){
  const l=zweiLage(),q=Zwei,p=plan();
  if(q.art==='zoom'){const z=clamp(q.U0.z*l.d/q.l.d,ZMIN,ZMAX);U.z=z;U.x=l.x-(q.l.x-q.U0.x)*z/q.U0.z;U.y=l.y-(q.l.y-q.U0.y)*z/q.U0.z;zoom();if(!$('#knob').hidden)knopf(p);return;}
  const s=p.raster?90:5,r0=q.g[0].r,w=Math.round((r0+norm(l.a-q.l.a))/s)*s-r0,o=toWorld(l.cx,l.cy);
  q.neu=imRaum(p,drehGruppe(q.g,w,q.m).map(n=>({...n,x:n.x+o.x-q.w.x,y:n.y+o.y-q.w.y})));zeigLage(p,q.neu);
}
function zweiEnde(){const q=Zwei,p=plan();Zwei=null;if(q.art==='dreh'&&q.neu){const e=einrasten(p,q.neu);uebernehmeLage(p,e?e.neu:q.neu,e&&e.g);}if(q.art==='zoom')zoomMerk();render();}
function zieh(e){
  const f=P.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;if(f.t==='pen')stiftZeit=Date.now();
  if(Drei)return dreiZieh();if(Zwei)return Zwei.art==='frei'?freiZweiZieh():zweiZieh();if(warte)return;const p=plan(),r=room();
  if(Z){
    if(Z.art==='frei')return freiZieh(e);
    const weit=(n=9)=>Math.hypot(e.clientX-Z.x,e.clientY-Z.y)>=n;
    if(Z.art==='pan'||Z.art==='pultT'||Z.art==='finger'||Z.art==='leer'||Z.art==='sugw'&&!Z.sid){
      if(!Z.weg&&!weit())return;Z.weg=true;clearTimeout(Z.lang);if(U.z>1){U.x=Z.U0.x+e.clientX-Z.x;U.y=Z.U0.y+e.clientY-Z.y;zoom();if(S.mode==='tische'&&S.sel)knopf(p);}
    }else if(Z.art==='neu'){
      if(!weit())return;const w=toWorld(e.clientX,e.clientY),k=Z.k;Z=raumTab()?neuesDing(k,e):neuesTeil(k,w);if(Z.art==='ding')dingMark();
    }else if(Z.art==='ding'){dingZieh(e);
    }else if(Z.art==='tisch'){
      if(!Z.weg&&Math.hypot(e.clientX-Z.wx,e.clientY-Z.wy)<7)return;
      if(!Z.weg){Z.weg=true;undoPlan('Tisch verschoben');}$('#knob').hidden=true;
      const w=toWorld(e.clientX,e.clientY);Z.erg=schiebe(p,Z.start,w.x-Z.a.x,w.y-Z.a.y);zeigLage(p,Z.erg.neu);ueberKorb(e);
    }else if(Z.art==='pult'){
      if(!Z.weg&&Math.hypot(e.clientX-Z.wx,e.clientY-Z.wy)<7)return;if(!Z.weg){Z.weg=true;undoPlan(Z.k==='pult'?'Pult verschoben':'Digitaltafel verschoben');}$('#knob').hidden=true;
      const w=toWorld(e.clientX,e.clientY),W=wand(r);r[Z.k]={x:clamp(Z.q.x+w.x-Z.a.x,W.x0+40,W.x1-40),y:clamp(Z.q.y+w.y-Z.a.y,W.y0+34,W.y1-24),r:Z.q.r};if(Z.k==='pult')malPult(r);else{malDigi(r);ueberKorb(e);}malMasse(p,r);
    }else if(Z.art==='pknob'){
      if(!Z.weg){Z.weg=true;undoPlan('Gedreht');}const w=toWorld(e.clientX,e.clientY);r[Z.k]={x:Z.m.x,y:Z.m.y,r:norm(Math.round(Math.atan2(w.x-Z.m.x,-(w.y-Z.m.y))*180/PI/15)*15)};if(Z.k==='pult')malPult(r);else malDigi(r);
      const st=stagePt(e),k=$('#knob');k.style.left=st.x+'px';k.style.top=st.y+'px';
    }else if(Z.art==='wand'){
      if(!Z.weg&&Math.hypot(e.clientX-Z.wx,e.clientY-Z.wy)<7)return;if(!Z.weg){Z.weg=true;undoPlan('Wand geändert');}
      const t=waende(r).find(x=>x.id===Z.id);if(!ueberKorb(e))Object.assign(t,wandNah(toWorld(e.clientX,e.clientY),wand(r)));malWand(p,r);
    }else if(Z.art==='knob'){
      if(!Z.weg){Z.weg=true;undoPlan('Gedreht');}
      const w=toWorld(e.clientX,e.clientY),s=p.raster?90:5;let a=Math.atan2(w.x-Z.m.x,-(w.y-Z.m.y))*180/PI-Z.g[0].r;a=Math.round((a+Z.g[0].r)/s)*s-Z.g[0].r;
      Z.neu=drehGruppe(Z.g,a,Z.m);zeigLage(p,Z.neu);const st=stagePt(e),k=$('#knob');k.style.left=st.x+'px';k.style.top=st.y+'px';
    }else if(Z.art==='bez'){
      const s=stagePt(e);if(!Z.pf){if(!weit())return;Z.pf=inkNeu();}
      Z.pf.setAttribute('d',`M${Z.a.x} ${Z.a.y}L${s.x} ${s.y}`);
    }else if(Z.art==='sitz'||Z.art==='chip'||Z.art==='mehr'||Z.art==='sugw'){
      if(!Z.weg){if(!weit())return;Z.weg=true;const g=$('#ghost');g.replaceChildren(h('span',{class:'chip'},kurz(stu(Z.sid))));g.hidden=false;const q=Z.art==='sugw'?Z.d:deskOf(Z.sid);if(q){const el=$(`.desk[data-id="${q.id}"]`);if(el)el.classList.add('zieht');}}
      const g=$('#ghost');g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';
      const q=deskAt(e.clientX,e.clientY);$$('.ring.wahl').forEach(x=>x.remove());if(q&&!q.sonder){const el=$(`.desk[data-id="${q.id}"]`);if(el)el.append(h('div',{class:'ring wahl'}));}
    }else if(Z.art==='rad')radZiel(e.clientX-Z.x,e.clientY-Z.y);
    else if(Z.art==='tier'){if(!Z.weg){if(!weit())return;Z.weg=true;const g=$('#ghost');g.replaceChildren(orangIcon(76));g.hidden=false;$$('.tier').forEach(x=>x.classList.add('zieht'));}
      const g=$('#ghost');g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';const q=deskAt(e.clientX,e.clientY);$$('.ring.wahl').forEach(x=>x.remove());if(q&&sitzt(q)){const el=$(`.desk[data-id="${q.id}"]`);if(el)el.append(h('div',{class:'ring wahl'}));}
    }else if(Z.art==='anw'||Z.art==='ziel'||Z.art==='umz'||Z.art==='vers'){if(weit(16))Z={art:'pan',x:e.clientX,y:e.clientY,U0:{...U},weg:true};}
    return;
  }
  if(!G.cur)return;
  const pts=e.getCoalescedEvents?e.getCoalescedEvents():[e];
  for(const q of pts.length?pts:[e]){const s=stagePt(q),l=G.cur[G.cur.length-1];if(Math.hypot(s.x-l.x,s.y-l.y)>=1.5)G.cur.push(s);}
  if(!G.pfad){const a=G.cur[0],b=G.cur[G.cur.length-1];if(Math.hypot(a.x-b.x,a.y-b.y)<8)return;clearTimeout(G.lang);G.pfad=inkNeu();}
  inkUhr();G.pfad.setAttribute('d',inkPfad(G.cur));
}
function hoch(e){
  if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(e.pointerType==='pen')stiftZeit=Date.now();
  if(Drei){dreiEnde();warte=P.size>0;return;}
  if(Zwei){if(Zwei.art==='frei'){Zwei=null;freiFertig();}else zweiEnde();warte=P.size>0;return;}
  if(warte){if(!P.size)warte=false;return;}
  const p=plan(),r=room(),ab=e.type==='pointercancel';
  if(Z){
    const z=Z;Z=null;clearTimeout(z.lang);
    if(z.art==='frei')return z.weg?freiFertig():ab?undefined:freiTipp(z,e);
    if(z.art==='neu'){if(!ab)raumTab()?neuesDing(z.k):neuesTeil(z.k);}
    else if(z.art==='ding'){if(z.weg){S.dirty=true;save();render();}else dingMark();}
    else if(z.art==='tisch'){
      if(z.weg){S.tipp=null;if(!ab&&ueberKorb(e))loeschMarkiert();else{if(z.erg)uebernehmeLage(p,z.erg.neu,z.erg.g);render();}}
      else if(!ab){const doppel=S.tipp&&S.tipp.id===z.d.id&&Date.now()-S.tipp.t<450;S.tipp=doppel?null:{id:z.d.id,t:Date.now()};if(doppel)loesen(z.d.g);}
    }else if(z.art==='wand'){if(z.weg){if(!ab&&ueberKorb(e))loeschMarkiert();else{S.dirty=true;save();render();}}}
    else if(z.art==='pult'&&z.k==='digi'&&z.weg&&!ab&&ueberKorb(e))loeschMarkiert();
    else if(z.art==='pult'||z.art==='pknob'){if(z.weg)save();render();}
    else if(z.art==='pultT'){if(!ab&&!z.weg){if(z.kaffee)kaffee();else datenUm();}}
    else if(z.art==='knob'){if(z.neu)uebernehmeLage(p,z.neu);render();}
    else if(z.art==='bez'){inkWeg();if(ab)return;const d=deskAt(e.clientX,e.clientY),t=d&&sitzt(d);
      if(z.pf){if(t&&t!==z.sid)popPaar(z.sid,t,stagePt(e));}
      else if(S.sel&&S.sel!==z.sid)popPaar(S.sel,z.sid,stagePt(e));
      else{S.sel=S.sel===z.sid?null:z.sid;render();}
    }else if(z.art==='xweg'){if(ab||Math.hypot(e.clientX-z.x,e.clientY-z.y)>24)return;const c=cls(),{a,b,t}=z.r;if(t==='wunsch')setWunsch(c,a,b,false);else setPaar(c,a,b,null);S.sel=null;render();toast((t==='wunsch'?'Wunsch':'Beziehung')+' zwischen '+kurz(stu(a))+' und '+kurz(stu(b))+' gelöscht',true);}
    else if(z.art==='rad')radLos(z,ab);
    else if(z.art==='tier'){$('#ghost').hidden=true;if(ab)return render();if(!z.weg)return mTier();const d=deskAt(e.clientX,e.clientY),s=d&&sitzt(d);if(s)tierGeben(s);else if(!d&&document.elementsFromPoint(e.clientX,e.clientY).some(n=>n.id==='pult'))tierGeben(null);render();}
    else if(z.art==='umz'){if(!ab)umzTipp(z.sid);}
    else if(z.art==='vers'){if(!ab&&S.vers)versetzen(z.d);}
    else if(z.art==='sugw'){$('#ghost').hidden=true;if(!z.weg){if(!ab)sugTipp(z.d);return;}if(!z.sid)return;const d=ab?null:deskAt(e.clientX,e.clientY);if(d&&!d.sonder&&d!==z.d)sugSetzen(z.sid,d);else render();}
    else if(z.art==='anw'){if(!ab){if(S.anw==='H')toggleHA(z.sid);else toggleAbs(z.sid,true);}}
    else if(z.art==='mehr'){$('#ghost').hidden=true;if(ab||!S.mehr)return render();if(!z.weg)return z.tipp?mehrTipp(z.tipp):undefined;const d=deskAt(e.clientX,e.clientY);if(d&&!d.sonder)mehrZiehen(z.sid,d);else render();}
    else if(z.art==='ziel'){if(ab||!S.ziel)return;if(S.ziel.sperr){const q=S.ziel.sid;tabuTipp(q,z.d);return zielSperren(q);}if(deskOf(S.ziel.sid)===z.d){S.ziel=null;render();}else zielWahl(z.d);}
    else if(z.art==='sitz'||z.art==='chip'){
      $('#ghost').hidden=true;
      if(!z.weg){if(ab)return;
        zielZeigen(z.sid);return;}
      const d=deskAt(e.clientX,e.clientY),aufLeiste=document.elementsFromPoint(e.clientX,e.clientY).some(n=>n.id==='bar');S.ziel=null;
      if(!ab&&d&&!d.sonder&&deskOf(z.sid)){if(deskOf(z.sid)!==d){S.ohneFlug=z.sid;if(db.set.direkt)return direktSetzen(z.sid,d);render();zielZeigen(z.sid);zielWahl(d,'direkt');return;}}
      else if(!ab&&d&&!d.sonder){setzeAuf(z.sid,d);if(istZu(d,p)||istTabu(z.sid,d,p))return;}else if(!ab&&d&&d.sonder)sonderplatz(z.sid,d);else if(!ab&&aufLeiste&&deskOf(z.sid)&&!gesperrt(z.sid)){undoPlan('Platz geräumt');delete p.seats[deskOf(z.sid).id];S.dirty=true;save();}
      render();
    }else if(z.art==='leer'&&!ab&&!z.weg){if(S.mode==='sitz')popLeer(z.d);else tippe(z.d,()=>z.d.sonder?mSonder(z.d):mWerSitzt(z.d));}
    else if(z.art==='finger'&&!ab&&!z.weg){const s=sitzt(z.d);if(s){S.tip=null;tippSchueler(s);}else tippe(z.d,()=>z.d.sonder?mSonder(z.d):mWerSitzt(z.d));}
    else if(z.art==='nr'){if(!ab&&Math.hypot(e.clientX-z.x,e.clientY-z.y)<16)tischAuf(z.g);}
    else if(z.art==='pan'&&!ab&&!z.weg&&S.fak)kreisZu();
    else if(z.art==='pan'&&!ab&&!z.weg&&wandTipp(z.x,z.y));
    else if(z.art==='pan'&&!ab&&!z.weg&&S.mode===''&&U.z>1.02){const j=Date.now();if(S.panT&&j-S.panT<380){S.panT=0;zoomZurueck();}else S.panT=j;}
    return;
  }
  clearTimeout(G.lang);
  if(!G.cur)return;
  const s=G.cur;G.cur=null;
  if(ab){if(G.pfad)G.pfad.remove();G.strokes=[];G.desk=null;inkWeg();return;}
  if(!G.pfad){
    if(!G.strokes.length){const sid=sitzt(G.desk),q=G.desk;G.desk=null;S.tip=null;tippSchueler(sid);}
    else G.t=setTimeout(fertigZeichen,420);
    return;
  }
  G.strokes.push(s);G.pfad=null;
  const k=erkenne(G.strokes),n=G.strokes.length;
  G.t=setTimeout(fertigZeichen,k==='+'&&n===2||k==='H'&&n===3?230:k==='o'?300:720);
}
/* Einmal tippen öffnet die Karte, zweimal schnell auf denselben Tisch zoomt heran. Dafür wartet ein einzelner Tipp einen Augenblick. */
function tippe(d,fn){
  const T=S.tip;if(T&&T.g===d.g&&S.mode===''){clearTimeout(T.t);S.tip=null;return U.z>1.02?zoomZurueck():zoomTisch(d);}
  if(T)clearTimeout(T.t);const x=S.tip={g:d.g};x.t=setTimeout(()=>{if(S.tip!==x)return;S.tip=null;if(!MODS.length&&!S.tafel&&S.mode==='')fn();},260);
}
/* Leerer Platz unter „Umsetzen“: sperren, freigeben oder jemanden hinsetzen */
function popLeer(d){const p=plan(),m=toStage(d),zu=istZu(d,p);pop({x:m.x,y:m.y-p.dh*V.k/2+10},h('button',{on:{click:()=>{zuPop();sperrePlatz(d,!zu);}}},ic(zu?'offen':'schloss',26),zu?'freigeben':'sperren'),zu?null:h('button',{on:{click:()=>{zuPop();mWerSitzt(d);}}},ic('fehlt',26),'wer hierher?'));}
/* Tische beschriften: Name statt Nummer und auf Wunsch eine Farbe */
function setTischFarbe(g,f){const p=plan();undoPlan('Tischfarbe');for(const d of p.desks)if(d.g===g){if(f===null)delete d.tf;else d.tf=f;}S.dirty=true;save();render();neu();}
/* Eine Zahl tauscht die Nummern, alles andere ist ein eigener Name. Leer heißt: wieder die Nummer. */
function setTischName(g,v){
  const p=plan(),t=p.desks.filter(d=>d.g===g),zahl_=/^\d{1,2}$/.test(v)&&+v>0&&t.length>1;undoPlan('Tischname');for(const d of t)if(v&&!zahl_)d.tn=v.slice(0,18);else delete d.tn;S.dirty=true;save();render();if(zahl_){const ich=nummern(p).find(x=>x.t[0].g===g);if(ich&&ich.n!==+v){S.undo.pop();setNummer(g,+v);}}neu();
}
function alleBeschriften(art){
  const p=plan(),L=nummern(p);undoPlan('Tische beschriftet');L.forEach(({t},i)=>{for(const d of t){if(art==='zahl'){delete d.tn;delete d.tf;}else if(art==='abc')d.tn=String.fromCharCode(65+i%26);else{d.tf=i%TFA.length;d.tn=TFA[i%TFA.length][0]+(i>=TFA.length?' '+(1+Math.floor(i/TFA.length)):'');}}});S.dirty=true;save();render();neu();
}
function mTischNamen(gid){
  fenster('Tische beschriften',()=>{
    const p=plan(),c=cls(),L=[...nummern(p),...gruppenVon(p).filter(t=>t.length===1&&!t[0].sonder&&(t[0].g===gid||tischName(t)||tischFarbe(t)!==null)).map(t=>({t,n:0}))];if(gid)L.sort((a,b)=>(b.t[0].g===gid)-(a.t[0].g===gid));
    if(!L.length)return h('p',{},'Hier stehen keine Gruppentische. Einen einzelnen Tisch tippst du unter „Tische“ an und wählst dann „Beschriften“.');
    return[h('p',{},'Schreib hinein, was auf dem Tisch stehen soll. Leer gelassen steht dort wieder die Nummer. Eine Farbe ist freiwillig.'),
      nummern(p).length>1?h('div',{class:'row',style:'margin-bottom:8px'},h('span',{},'Alle auf einmal:'),[['zahl','1, 2, 3'],['abc','A, B, C'],['farbe','Nach Farben']].map(([k,t])=>h('button',{class:'btn small',on:{click:()=>alleBeschriften(k)}},t))):null,
      L.map(({t,n})=>{const g=t[0].g,f=tischFarbe(t),wer=namenL(idSort(t.map(d=>p.seats[d.id]).filter(Boolean),c),c);return h('div',{class:'li tischz'},h('div',{class:'g'},h('input',{type:'text',maxlength:18,value:tischName(t)||(n?String(n):''),placeholder:n?String(n):'Name','aria-label':n?'Beschriftung für Tisch '+n:'Beschriftung',on:{change:x=>setTischName(g,x.target.value.trim())}}),h('small',{},wer||'frei')),
        h('div',{class:'row',style:'gap:5px'},h('button',{class:'btn small','aria-pressed':String(f===null),on:{click:()=>setTischFarbe(g,null)}},'ohne'),TFA.map(([name,farbe],i)=>h('button',{class:'gfarb','aria-label':name,title:name,'aria-pressed':String(f===i),style:'background:'+farbe,on:{click:()=>setTischFarbe(g,i)}}))));}),
      h('div',{class:'row',style:'margin-top:18px'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'))];
  },{w:820});
}
function setNummer(g,n){const p=plan(),L=nummern(p),ich=L.find(x=>x.t[0].g===g),er=L.find(x=>x.n===n);if(!ich||er===ich)return;undoPlan('Tischnummer');for(const x of L)for(const d of x.t)d.nr=x.n;for(const d of ich.t)d.nr=n;if(er)for(const d of er.t)d.nr=ich.n;S.dirty=true;save();render();toast(er?'Tisch '+n+' und Tisch '+ich.n+' haben die Nummern getauscht':'Das ist jetzt Tisch '+n,true);}
function popTischFb(d){const p=plan(),t=gruppe(p,d),m=toStage(mitte(t)),k=fbListe();pop({x:m.x,y:m.y},h('button',{class:'eng','aria-pressed':String(!d.fb),on:{click:()=>{zuPop();setTischFb(d.g,'');}}},'alle'),...k.map(x=>h('button',{class:'eng','aria-pressed':String(d.fb===x),title:FB[x]||x,on:{click:()=>{zuPop();setTischFb(d.g,x);}}},x)));}
function rad(e){ // Mausrad am PC
  if(e.target.closest('#bar')||!plan())return;e.preventDefault();const p=stagePt(e),z=clamp(U.z*Math.exp(-e.deltaY*.0022),ZMIN,ZMAX),a=U.z;U.x=p.x-(p.x-U.x)*z/a;U.y=p.y-(p.y-U.y)*z/a;U.z=z;zoom();clearTimeout(S.zt);S.zt=setTimeout(zoomMerk,300);if(S.mode==='tische'&&S.sel)knopf(plan());
}
function zeigLage(p,neu){for(const n of neu){for(const el of $$(`.desk[data-id="${n.id}"],.schatten[data-sch="${n.id}"]`))posDesk(el,n,p);const k=$(`.desk[data-id="${n.id}"] .kopf`);if(k)k.style.transform=`rotate(${-vp(n).r}deg)`;}$$('.nr').forEach(x=>x.remove());malMasse(p,room(),neu);}
function fertigZeichen(){
  clearTimeout(G.t);const s=G.strokes,d=G.desk;G.strokes=[];G.desk=null;G.pfad=null;
  if(!s.length||!d)return inkWeg();
  const k=erkenne(s),sid=sitzt(d);
  if(!k){$('#ink').classList.add('nein');setTimeout(()=>{if(!G.cur&&!G.strokes.length)inkWeg();},500);toast('Nicht erkannt. Zeichne +, −, ○ oder H noch einmal.');return;}
  inkWeg();const m=toStage(d);addEv(sid,k);
  if(markenAn())blitz(m,{'+':'+','-':'−',o:'○',H:'H'}[k],{'+':'#15713a','-':'#c02a14',o:'#1a1a1a',H:'#c02a14'}[k]);else blitz(m,'✓','#1a1a1a');
}
function blitz(m,t,farb){const f=h('div',{class:'flash',style:`left:${m.x}px;top:${m.y-10}px;color:${farb};text-shadow:0 0 6px #fff`},t);$('#stage').append(f);setTimeout(()=>f.remove(),760);}
function toastKnopf(text,label,fn){toast(text);$('#toast').append(h('button',{on:{click:()=>{$('#toast').hidden=true;fn();}}},label));clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').hidden=true,9000);}
/* ----- Sonderplätze: nur für die laufende Stunde, der feste Platz bleibt ----- */
function sonderplatz(sid,ziel){
  if(imEntwurf())return;
  const l=aktiv();if(!l)return ohneStunde(()=>sonderplatz(sid,ziel));const p=plan(),da=amSonder(sid,l),alt={...(l.sonder||{})},n=kurz(stu(sid));l.sonder=l.sonder||{};
  if(da!==undefined&&!ziel)delete l.sonder[da];
  else{
    let d=ziel||p.desks.find(q=>q.sonder&&!l.sonder[q.id]);
    if(!d){const sel=S.sel,mo=S.mode;neuesTeil('s');S.undo.pop();d=p.desks[p.desks.length-1];S.sel=sel;S.mode=mo;S.dirty=false;}
    if(da!==undefined)delete l.sonder[da];l.sonder[d.id]=sid;
  }
  undoPush('Sonderplatz '+n,()=>{l.sonder=alt;});save();render();toast(da!==undefined&&!ziel?n+' sitzt wieder auf dem festen Platz':n+' sitzt bis zum Ende der Stunde am Sonderplatz',true);
}
function mSonder(d){const c=cls(),l=aktiv();fenster('Wer soll an den Sonderplatz?',()=>[h('p',{},'Der feste Platz bleibt erhalten. Am Ende der Stunde gilt wieder der normale Sitzplan.'),h('div',{class:'row'},nachVor(raumKl(c)).filter(s=>!(l&&l.abs.includes(s.id))).map(s=>h('button',{class:'btn',on:{click:()=>{alleZu();sonderplatz(s.id,d);}}},kurz(s,c))))],{w:640});}
/* ----- Aufklappmenüs am Platz ----- */
function zuPop(){$$('.pop').forEach(p=>p.remove());}
function pop(pt,...k){
  zuPop();const e=h('div',{class:'pop'},...k),st=$('#stage');st.append(e);
  const b=st.getBoundingClientRect(),w=e.offsetWidth,hh=e.offsetHeight;
  e.style.left=clamp(pt.x-w/2,6,b.width-w-6)+'px';e.style.top=clamp(pt.y-hh-20,6,b.height-hh-6)+'px';
}
function versetzStart(sid){zuPop();if(imEntwurf())return;kreisZu();S.vers=sid;$('#toast').hidden=true;
  /* Vor der Klasse nur Farbe und ein Wort, die Gründe stehen unter „Umsetzen“ */
  S.versM=null;if(S.data&&plan()){const{map}=tauschKarte(sid,{...plan(),seats:heuteSitz(plan())});S.versM={};for(const d in map){const z=map[d];S.versM[d]={art:z.art,texte:[z.art==='gut'?z.text==='frei'?'frei':'Tausch möglich':z.art==='geht'?'Verbindung':z.art==='schlecht'?'geht nicht':z.text]};}}
  render();}
function versetzen(q){
  const sid=S.vers,c=cls(),p=plan(),l=aktiv(),von=ortVon(sid),n=kurz(stu(sid));S.vers=null;if(!von||von.id===q.id)return render();
  if(q.sonder){sonderplatz(sid,q);return;}if(istZu(q,p)){render();return zuHinweis(q);}
  if(!l||l.rid!==db.set.rid){setzeAuf(sid,q);return render();}
  const W={...heuteSitz(p,l)},a=Object.keys(W).find(k=>W[k]===sid),b=W[q.id],alt=l.heute,so=l.sonder?{...l.sonder}:null;
  if(b!==sid){W[q.id]=sid;if(a){if(b)W[a]=b;else delete W[a];}}for(const k in l.sonder||{})if(l.sonder[k]===sid)delete l.sonder[k];
  if(fest(p).every(d=>(W[d.id]||'')===(p.seats[d.id]||'')))delete l.heute;else l.heute=W;
  undoPush('Versetzt: '+n,()=>{if(alt)l.heute=alt;else delete l.heute;if(so)l.sonder=so;});nbMerken(l);save();render();
  toast((b&&b!==sid?n+' und '+kurz(stu(b))+' haben getauscht':n+' sitzt jetzt hier')+(l.heute?', nur für diese Stunde. Danach gilt wieder der feste Platz.':'. Das ist wieder der feste Platz.'),true);
}
function radZiel(dx,dy){const n=Math.hypot(dx,dy)<34?-1:(Math.round((Math.atan2(dy,dx)+Math.PI/2)/(Math.PI/4))+8)%8;if(n===Z.wahl)return;Z.wahl=n;$$('.rk').forEach((k,i)=>k.classList.toggle('an',i===n));}
function radLos(z,ab){if(ab)return zuPop();if(z.wahl>=0)z.tun[z.wahl]();}
const PAAR={paar:'gekoppelt',gut:'klappt gut',schlecht:'lieber nicht',nie:'geht gar nicht'};
function setPaar(c,a,b,t){
  relsUndo(c,'Beziehung '+kurz(stu(a,c),c)+' und '+kurz(stu(b,c),c));const k=paarKey(a,b);c.rels=c.rels.filter(r=>paarKey(r.a,r.b)!==k);
  if(t)c.rels.push({a,b,t});else for(const g of c.gruppen||[])if(g.t&&g.m.includes(a)&&g.m.includes(b))g.ohne=[...new Set([...(g.ohne||[]),k])]; // dieses Paar ist ausgenommen
  gruppenSync(c);save();
}
function setWunsch(c,a,b,an){
  const alt=clone(c.wuensche||[]);c.wuensche=(c.wuensche||[]).filter(w=>!(w.a===a&&w.b===b));if(an)c.wuensche.push({a,b});
  undoPush('Wunsch von '+kurz(stu(a,c),c),()=>c.wuensche=alt);save();
}
function popPaar(a,b,pt){
  const c=cls(),da=c.rels.find(r=>r.a===a&&r.b===b||r.a===b&&r.b===a),f=t=>()=>{zuPop();setPaar(c,a,b,t);S.sel=null;if(t&&!linieZeigen(t))S.bf='alle';render();toast(kurz(stu(a))+' und '+kurz(stu(b))+': '+(t?PAAR[t]:'keine Angabe'),true);};
  const l=(st,w,dash,doppelt)=>svg(`<svg aria-hidden="true" width="44" height="14" stroke="${st}" stroke-width="${w}" stroke-linecap="round" ${dash?'stroke-dasharray="8 9"':''}><path d="${doppelt?'M5 3.5H39M5 10.5H39':'M5 7H39'}"/></svg>`);
  pop(pt,h('button',{on:{click:f('paar')}},l('var(--lgood)',4,0,1),'koppeln'),h('button',{on:{click:f('gut')}},l('var(--lgood)',5),'klappt gut'),h('button',{on:{click:f('schlecht')}},l('var(--lbad2)',5,1),'lieber nicht'),h('button',{on:{click:f('nie')}},l('var(--lbad)',10),'geht gar nicht'),h('button',{on:{click:()=>{zuPop();const an=!(c.wuensche||[]).some(w=>w.a===a&&w.b===b);setWunsch(c,a,b,an);S.sel=null;if(an)S.bf='alle';render();toast(an?kurz(stu(a))+' möchte neben '+kurz(stu(b))+' sitzen':'Wunsch entfernt',true);}}},ic('herz',24),'Wunsch'),da?h('button',{on:{click:f(null)}},ic('zu',24),'entfernen'):null);
}
/* ===== Wer kommt dran? Wer selten dran war, wird öfter gezogen. ===== */
const LOS_N=12,losTakt=i=>260+Math.pow(i/(LOS_N-1),2)*640;
/* Die Namen wechseln groß im Vordergrund, dort wo das Pult steht. Antippen springt gleich zum Ergebnis. */
function losSchild(tipp){
  const q=toStage(pultVon(room())),st=$('#stage'),b=st.getBoundingClientRect(),w=Math.min(520,b.width-24),kopf=h('small',{},'Wer kommt dran?'),bild=h('span',{class:'losf'}),name=h('b',{}),k=h('div',{class:'losk',style:`width:${w}px`},kopf,h('div',{},bild,name)),e=h('div',{class:'losd',on:{pointerdown:x=>x.stopPropagation(),click:tipp}},k);
  st.append(e);const hh=k.offsetHeight;k.style.left=clamp(q.x,w/2+12,b.width-w/2-12)+'px';k.style.top=clamp(q.y,hh/2+12,b.height-hh/2-12)+'px';
  return{weg:()=>e.remove(),zeig:(s,c,fertig)=>{const n=kurz(s,c);name.textContent=n;name.style.fontSize=Math.min(76,(w-(fotos[s.id]?150:50))/(Math.max(4,n.length)*.46))+'px';bild.replaceChildren(...(fotos[s.id]?[h('img',{src:fotos[s.id],alt:''})]:[]));if(fertig){kopf.textContent='Dran ist';k.classList.add('fertig');}}};
}
function losen(){
  if(S.tafel)tafelZu();
  if($('.losd'))return;
  const c=cls(),p=plan();if(S.mode)setMode('');
  const l=aktiv(),st=stats(c.id,curEpoch()),da=c.students.filter(s=>deskOf(s.id,p)&&!(l&&l.abs.includes(s.id)));
  if(!da.length)return toast('Heute ist niemand als anwesend eingetragen');
  /* Zuerst alle, die heute noch nicht dran waren, danach wieder alle */
  if(!S.gezogen||S.gezogen.k!==c.id+today()+fk(fachJetzt()))S.gezogen={k:c.id+today()+fk(fachJetzt()),wer:new Set()};
  const heute=new Set([...S.gezogen.wer,...(l?l.ev.filter(e=>'+-oz'.includes(e.k)).map(e=>e.s):[])]);let offen=da.filter(s=>!heute.has(s.id));if(!offen.length)S.gezogen.wer.clear();
  const frei=(offen.length?offen:da).filter(s=>s.id!==S.letzter),wer=frei.length?frei:da,mal=s=>{const x=st[s.id];return x.p+x.m+x.o+x.z;},kl=Math.min(...wer.map(mal)),g=wer.map(s=>1/Math.pow(1+mal(s)-kl,1.3));
  let r=Math.random()*g.reduce((a,b)=>a+b,0),i=0;while((r-=g[i])>0&&i<g.length-1)i++;
  const s=wer[i],ruhig=matchMedia('(prefers-reduced-motion: reduce)').matches;let n=ruhig?0:LOS_N,takt=0,zuletzt=null,uhr=null,offen_=true;
  const zeig=id=>{$$('.ring.pick').forEach(x=>x.remove());const d=ortVon(id),e=d&&$(`.desk[data-id="${d.id}"]`);if(e)e.append(h('div',{class:'ring pick'}));};
  const schluss=()=>{clearTimeout(uhr);if(!$('.losd'))return;schild.weg();mDran(s);},schild=losSchild(()=>{if(!offen_)return schluss();clearTimeout(uhr);n=0;lauf();});
  const lauf=()=>{if(S.mode||cls()!==c)return schild.weg();if(n-->0){const w=da.length>2?da.filter(x=>x.id!==zuletzt&&(n>0||x.id!==s.id)):da,x=w[Math.random()*w.length|0];zuletzt=x.id;zeig(x.id);schild.zeig(x,c);uhr=setTimeout(lauf,losTakt(takt++));}else{offen_=false;zeig(s.id);schild.zeig(s,c,true);const vor=S.letzter,zid=uid();S.letzter=s.id;S.gezogen.wer.add(s.id);if(l){l.ev.push({id:zid,s:s.id,k:'z',t:+now()});save();}
    /* Wollte man eigentlich Gruppen auslosen, zählt diese Ziehung nicht */
    S.losWeg=()=>{S.letzter=vor;if(S.gezogen)S.gezogen.wer.delete(s.id);if(l){l.ev=l.ev.filter(e=>e.id!==zid);save();}};uhr=setTimeout(schluss,ruhig?900:1700);}};
  lauf();
}
function lernWeiter(){
  const L=S.lern;L.zeig=null;L.falsch=null;L.sid=L.rest.shift();
  if(!L.sid){const{ok,n}=L;S.lern=null;render();return hinweis('Alle Namen geschafft','Beim ersten Versuch richtig: '+ok+' von '+n+'.');}
  const c=cls(),and=c.students.filter(s=>s.id!==L.sid).sort(()=>Math.random()-.5).slice(0,3);L.wahl=[stu(L.sid),...and].sort(()=>Math.random()-.5).map(s=>s.id);render();
}
function barLernen(b,c){
  const L=S.lern;
  b.append(h('div',{class:'txt'},L.zeig?h('span',{},L.falsch?'Das ist ':'Richtig, das ist ',h('b',{},ganz(stu(L.sid)))):h('b',{},'Wer sitzt am markierten Platz?'),h('div',{},'Noch '+(L.rest.length+(L.zeig?0:1))+' von '+L.alle)),btn('Beenden',()=>setMode('')),
    h('div',{class:'wahl4'},L.wahl.map(id=>h('button',{class:'btn'+(L.zeig&&id===L.sid?' strong':''),disabled:!!L.zeig,on:{click:()=>{
      if(!L.nochmal||!L.nochmal.includes(L.sid)){L.n++;if(id===L.sid)L.ok++;}
      if(id!==L.sid){L.falsch=id;L.rest.push(L.sid);L.alle=L.alle;(L.nochmal=L.nochmal||[]).push(L.sid);}
      L.zeig=L.sid;render();setTimeout(()=>{if(S.lern===L)lernWeiter();},id===L.sid?800:2000);}}},kurz(stu(id))))));
  b.hidden=false;
}
/* ===== Junge oder Mädchen aus dem Vornamen =====
   Eigene Liste häufiger Vornamen. Was nicht darin steht oder für beide üblich ist, bleibt offen. */
const VN_M=`aaron abbas abdallah abdul abdulaziz abdulkadir abdulla abdullah abdulrahman abdurrahman abel abraham achim achmed adam adel adem adil admir adnan adrian adriano adrijan agim agron ahmad ahmed ahmet aiden ajdin akin alan alban albert alberto albin albion aldin aldo alejandro aleksandar aleksander aleksandr aleksej aleksey aleksy alen alessandro alessio alexander alexandre alexandru alexej alexey alexis alfie alfred ali alihan almir alparslan alper alperen altin alvaro alwin amar amer amin amine amir ammar anas anatol anatoli anatolii anatoliy anders andi andre andreas andrei andrej andres andrew andrey andrii andrij andriy andrzej angelo anis ante anto anton antoni antonio antonios antonius anvar anwar arben arber arda ardian ares arian arif arjan arjen arman armin arnd arne arno arnold aron arsen artan artem arthur artjom artur arvid arwin asim aslan atakan atilla august aurel aurelius axel ayaan ayaz ayberk aydin ayhan aykut ayman ayoub azad aziz bajram baraa baran bardh baris bartosz bashkim bassam bastian batuhan bayram bekir bela ben benedikt benett benjamin bennet bennett bennit benno berat berkan berkay berke bernd bernhard besnik bilal bilel birol bjarne björn blerim bogdan bohdan bojan boran boris borys bosko brandon branko brian bruno bryan bugra burak burhan burkhard bülent cafer cagatay caglar cagri can carl carlo carlos carsten caspar cedric celal cem cemal cemil cengiz cenk cetin christian christof christoph christopher cihad cihan cihat claudio claus clemens colin collin conner connor conrad constantin cornel corvin cosimo cristian cristiano curt cyrill cüneyt dalibor damian damir damon dan daniel danilo danny danylo dardan dario darius dariusz darko david davide davin davud davut dawid dean dejan denis dennis denny denys detlef devin devrim diego dieter dietmar dietrich dimitri dimitrij dimitrios dimitris dino dion dior dirk diyar dmitri dmitrij dmitriy dmitry dmytro dogan domenic domenico domenik dominic dominik donat dorian doruk dragan dren drin dumitru dursun dusan dusko dustin dylan dzenan eberhard eckart eckhard eddie eddy edgar edgars edin edmond eduard eduardo edward efe ege egon ekrem eldar eldin elia eliah elian eliano elias elija elijah elio elmar elmin elton elvis elyas emanuel emil emilian emiliano emilio emin emir emircan emirhan emrah emre endrit enes engin enis ennio enno enrico ensar enver enzo eray ercan erdal erdem erdogan eren ergün erhan erhard eric erich erik erion erjon erkan ermal ernst erol eron ersin ertan ertugrul ervin erwin esad etienne eugen evan evgeni evgeny ewald eymen eyüp ezra fabian fabiano fabio fabrice fabrizio fadi fahri faisal falk fares farid faris faruk fatih fatmir faysal federico felix feras ferdi ferdinand ferhat fernando ferris fiete fikret filip filippo finlay finley finn finnley firas firat fjonn flamur flavio florent florentin florian florim florin floris fouad francesco francisco franciszek franco francois frank franz fred frederic frederick frederik fridolin friedemann frieder friedhelm friedrich friso fritz fuad fuat furkan fynn gabor gabriel gael gaetano genc gennadi gentian georg george georgios georgiy gerald gerd gerhard gero gerold gezim ghassan gheorghe gian giancarlo gianfranco gianluca gianni gilbert gino giorgio giovanni giuliano giulio giuseppe goran gordon gottfried granit gregor grigori grzegorz guido guillaume gunnar guntram gustav gökhan görkem götz günter günther haci hadi hagen haitham hakan hakki halil halim halit hamdi hamid hamit hamza hamzah hanad hani hannes hanno hanns hans harald haris harm harry hartmut hartwig harun hasan hassan hassib haydar haytham heiko heiner heino heinrich heinz helge helmut hendrik hennes henning henri henrik henry herbert hermann hikmet hinrich hisham hlib holger homam horst hossein houssam hubert hugo humam hussain hussam hussein hüseyin ian ibrahim idris ignaz igor ihor ihsan ilay ilhan ilias ilie ilija ilir ilja iljas ilkan ilker illia ilya ilyas imad imran ingo ioan ioannis ion irfan isaac isaak isak islam ismael ismail ismet issam ivan iven ivo iwan izzet jaako jacek jack jacob jacques jaden jake jakob jakub jalal jamal james jamil jan janek janick janik janis janko jann jannek jannes jannic jannick jannik jannis janno janosch janusz jarne jarno jaromir jaron jaroslav jaroslaw jasin jason jaspar jasper javier jayden jeff jefferson jeffrey jendrik jens jeremia jeremias jeremie jeremy jermaine jerome jerzy jesper jesse jesus jihad jiri joachim joaquin jochen joel joerg johan johann johannes john johnny jonah jonas jonathan jonte joost jordan jorge joris joscha joschka jose josef joseph joshua josia josip josua jozef juan julian julien julius junis jurij justin justus jusuf jörg jörn jürgen kaan kacper kadir kagan kai kamal kamil karam kareem karim karl karlo karol karsten kaspar kazim keanu kemal kenan keno kerem kerim kevin khaled khalid khalil kian kieran kilian kimo kinan kirill klaus klemens knud konrad konstantin konstantinos koray korbinian kornelius kostas kostiantyn kostyantyn kreshnik krzysztof kuba kujtim kunibert kurt kushtrim kyrylo kürsat laith lamin lamine lars lasse laurens laurent laurenz laurin lauro lazar leander leandro leart ledion len lenard lenn lennard lennart lenni lennie lennox lenny leo leon leonard leonardo leonas leonhard leonid leonidas leopold leroy leszek leutrim levent levi levin levio levon lewin lewis liam lian lias lino linus lio lion lionel liridon liviu ljubomir logan lorent lorenz lorenzo lorik lorin loris lothar louie louis luan luca lucas lucca lucian luciano lucien ludger ludwig luigi luis luiz luka lukas lukasz luke lutz maciej maddox madox mads magnus magomed mahdi maher mahir mahmood mahmoud mahmud mahmut maik mailo majd majed majid maksim maksym malek malik malo malte manfred manolo mansour manuel marat marc marcel marcello marcin marco marcos marcus marek marian mariano marijan marin mario marius mariusz mark marko markus marlo marlon marten martin marvin marwan marwin masoud massimo mateo mateusz matheo mathias mathieu mathis mathys mato mats matteo mattes mattheo matthew matthias matthis matthäus matti mattia mattis matvii matviy maurice mauricio maurits maurizio mauro maurus max maxim maximilian maximilien maximus maxwell mazen mehdi mehmed mehmet melih melvin mergim mert mesut metehan metin meto michael michail michal michel miguel mihai mihail mihajlo mika mikael mikail mike mikhail mikita mikka mikkel mikolaj milad milan miles milian miljan milo milosz milow mio mirac miran mircea mirco mirkan mirko miro miroslav miroslaw mirsad mirza mischa mladen moayad moaz mohamad mohamed mohammad mohammed mohanad mojtaba moritz moses mostafa mouaz mouhamed mounir mourad moussa moustafa muath muaz muhamed muhammad muhammed muhammet muharem muharrem munir murad murat musa mustafa mustapha mykhailo mykhaylo mykola mykyta müslüm nabeel nabil nadeem nadim naeem nael naim naji najib nando naseem nasir nasser nassim nathan nathanael nathaniel navid nawar nazar nazim necati nedim nedzad neil nelson nemanja neo neven nevio nick nicklas niclas nico nicolae nicolai nicolaj nicolas niels nihat niklas niklaus niko nikodem nikolai nikolaj nikolaos nikolas nikolaus nikolay nils nino nizar noah noam noel nojus norbert norman nurettin nuri obada obaida odin oemer ognjen oguz oguzhan okan oktay olaf ole oleg oleh oleksander oleksandr oleksii oleksiy olexandr oliver olivier olli omar omer omid onat onur orcun orhan orlando osama osamah oscar oskar osman ostap oswald othmar otis otto ousmane oussama ove ovidiu owen ozan pablo paco paolo pascal pasquale patrick patrik patryk paul paulo pavel pavlo pawel pedro peer pelle pepe pepijn per petar peter petre petrit petro petros petru phil phileas philip philipp philippe philo pierre piet pietro piotr pius pjotr poyraz przemyslaw quentin quirin qusay rabih radu rafael rafal raffaele rafik rahim raik raimund rainer ralf ralph ramazan rami ramin ramon ramzi raoul raphael raphi rashid rasim rasmus raul rayan rayk raymond rayyan razvan recep reiner reinhard reinhold relja remo remzi renan renato rene resul rexhep reza riad ricardo riccardo richard rick rico rinor riza roald robert roberto rocco rodrigo roland rolf roman romeo ron ronald ronan ronny rostyslav rouven ruben rudi rudolf rufat rui rune ruslan rustam ruven ryan ryszard rüdiger saad saban sabri sadik saeed safak sahin said salah saleem saleh salem salih salim salvatore samer samet sami samir sammy samu samuel samuele samy sandro santiago santino sarp sascha savelij sayed sebastian sebastiano sedat sefa selahattin selcuk selim semih semir senad sener senol sercan serdar seref serge sergei sergej sergey sergio sergiy serhan serhat serhii serhiy serif serkan servet severin sevket seyfi shaban shawn shpend siegfried sigmund silas silvan silvano silvio simeon simon sinan sixten siyar skender slawomir sohail soner sorin spencer srdjan stanislaus stanislav stanislaw stefan stefano stefanos stefanut steffen stellan stepan stephan stephen steve steven strahinja suhail suheil suleiman sulejman sven svend swen sylvester szymon sönke sören sükrü süleyman tadeusz taha tahir taim taio talal talha tamer tamerlan tamino tamme tammo tamo taner taras tarek tareq tarik tariq tarkan tassilo tayfun taylan ted tekin temel teo teodor thaddäus thees theo theodor theodoros thiago thies thilo thimo thomas thoralf thorben thore thorge thorin thorsten tiago tibor till tillmann tilman tilo tim timm timmo timmy timo timon timothee timothy timucin timur titus tizian tjard tjark tjorben tobias toby tolga tom tomas tomaso tomasz tomislav tommaso tommy torben torsten traian tristan tudor tugay tuna tunahan tuncay turan turgay turgut tyler tylor tymofii tymofiy tymon tyron tyson udo ufuk ugur ulas ulf ullrich ulrich umut uros urs usama uwe vadim vadym valentin valentino valentyn valerian valerio valon vasile vasilis vasyl vedad vedat veit veli veljko veysel victor viggo vigo viktor vince vincent vincenzo vinzent virgil visar vitali vitalii vitaliy vitaly vito vittorio vitus vjacheslav vlad vladimir vladislav vladyslav volkan volker volodymir volodymyr vuk vyacheslav wael wahid waldemar waleed walid walter wasim wassim wendelin wenzel werner wesley wieland wiktor wilfried wilhelm willi william willy wim winfried winston wisam wladimir wojciech wolf wolfgang wolfram xaver xavier yahya yakup yalcin yanick yanik yann yannek yannic yannick yannik yannis yaroslav yasin yasser yassin yassine yassir yavuz yazan yekta yevgen yevgeni yevhen yigit yildiray yildirim yilmaz ylli younes younis yousef yousif youssef yousuf yunus yuri yurii yuriy yusef yussuf yusuf yves yvo zacharias zafer zaher zahir zaid zain zakaria zakhar zaki zayd zayn zbigniew zdenko zeki zelimhan zeljko zeno ziad ziya zlatan zlatko zoran zuhair ömer önder özcan özer özgür özkan ümit ünal`;
const VN_W=`aaliyah abby abeer abigail abir ada adela adele adelheid adelina adriana adriane agata agatha agnes agnieszka ahlam aicha aida aigerim aigul aileen ailin aischa aische aisha aissatou ajla ajsa alara albana albina alea aleksandra alena alenka alesia alessa alessandra alessia alexa alexandra alexia alia alice alicia alicja alida alina aline aliona alisa alischa alisha alisia alissa aliya aliyah aliyya aliza alla allegra alma almila almina almira alona alya alyona alyssa amal amalia amalie amanda amani amara amba amber amela amelia amelie amelija amely amina aminata amira amna amra amy ana anabel anabell anabella anais anastasia anastasiia anastasija anastasiya anastassija anastazja anca andjela andjelina andrada andrea andreea aneta anette angela angelika angelina angelique anhelina aniela anika anina anisa anissa anita anja anka anke ankica ann anna annabel annabell annabella annabelle annabeth annalena anne annegret anneke anneli annelie annelies anneliese annemarie annemieke annett annette anni annie annika annina anouk antigona antje antonella antonia antonietta antonija antonina anya anzhelika arabella arbnora ardiana ariana ariane arianna ariella arina arjana arjeta arjona arlinda arnela arta arwen arzu asel asena asiye asja asli aslihan asma asmaa astrid asude asya athena aurelia aurelie aurora ava aveline avin aya aybüke ayca ayla ayleen aylin aynur ayse aysegül aysel aysenur aysu aysun ayten aziza azize azra bahar barbara batoul batul beata beate beatrice beatrix begüm belinay belinda bella belma beren berenike berfin beril berina berit berivan bernadette besa bettina betül beyza beyzanur bianca bianka birgit birsen birte birthe blerina blerta bogna bohdana bojana bozena branka brenda brigitta brigitte britta brittany bruna brunhilde burcu bushra bärbel büsra cagla camelia camila camilla camille canan cansel cansu cara carina carla carlotta carmela carmen carola carolin carolina caroline carolyn cassandra cassidy catalina catarina caterina catharina catherine cathleen cathrin cecile cecilia celia celin celina celine cemile ceren ceyda ceylin chantal charleen charlene charlotta charlotte chayenne chelsea cheyenne chiara chloe christa christel christiane christin christina christine cigdem cilia cindy claire clara clarissa claudia clea clementine colette constanze cora cordula corinna corinne cornelia cosima cristina cynthia dafina dagmar daisy dajana dalia dalila damaris damla dana dania daniela daniella danielle danijela danuta daphne daria darija darina dariya darja darya daryna dascha dasha debora deborah defne delia delila delilah delina denisa denise desiree diana diane diellza dijana dilara dilay dilek dima dina dinah dinara dita djamila donika doreen dorina doris dorota dorothea dorothee dragana drita dubravka dunja duygu dzenana dzenita ebrar ebru ecaterina ecrin eda edanur edda edeltraud edina edith edlira edona efsa eileen ekaterina ela elanur elea eleanor elena elene eleni eleonora eleonore elfi elfriede eliana eliane elif elifnur elin elina eline elira elis elisa elisabeta elisabeth elisabetta elise eliza elizabeth elke ella ellen elli ellie elly elma elmira eloise elona elsa else elsie elva elvira elzbieta ema emanuela emel emely emerita emilia emilie emiliia emilija emiliya emily emina emine emira emma emmelie emmeline emmi emmy ena enia enisa enise enna enya erblina erika ermira erna erva erza esila esin eslem esma esmanur esmeralda esra estella estelle esther etta eugenia eugenie eva evangelia eve evelin evelina eveline evelyn evgenia evi evin ewa eylem eylin eylül ezgi fabia fabiana fabienne fabiola fadime faiza farah farida fatema fatima fatimah fatjona fatlinda fatma fatmanur fatme fatmira fatou felicia felicitas felina feline felizia fenja ferda feride fernanda feyza fidan filiz fine finia finja finnja fiona fjolla flaka flavia fleur flora florence florentina florentine franca francesca franka franziska frauke freda frederike freja freya frida frieda friederike fritzi funda gabi gabriela gabriele gabriella galina gamze gerda gerlinde gertrud gesa gesine ghada ghazal ghina giada gianna gina ginevra ginny giovanna gisela gisele giulia giuliana gizem gloria gordana grace graciela grazia grazyna gresa greta gretchen grete grit gudrun gulnara gönül gözde gül gülay gülcan güler gülhan gülnur gülsah gülsen gülseren gülsüm gülten hacer hadia hafsa hailey hajar hajrije hala hale halina hamide hana hanan haneen hania hanife hanin hanka hanna hannah hanne hannelore hanni hatice havin havva hayat hayriye heba hedda hedi hediye hedwig hedy heide heidemarie heidi heidrun heike helen helena helene helga helia helin hella henni henny henriette henrike hermine hermione herta hevin hiba hidaya hilal hilda hilde hildegard hira hiranur huda huriye hülya ida iga ikram ilaria ilayda ildiko ileana ilka ilke ilknur ilma ilona ilse imke ina inci indira ines inessa inga inge ingeborg ingrid inka inken inna insa ioana ipek iphigenie irem irena irene irina iris irma irmgard iryna isabel isabell isabella isabelle isadora isla ismihan isolde isra israa istra iuliana iva ivana ivanka ivona ivonne iwona izabela jacqueline jadranka jadwiga jael jale jamila jana jane janet janette janin janina janine janna jara jasemin jasmin jasmina jasmine jasminka jasna jaz jeanette jeanne jelena jelina jella jenna jennifer jenny jessica jessika jetta jette jil jill jimena joana joanna joelina joeline joelle johanna johanne jolanta joleen jolie jolien jolina joline jonna josefina josefine josephina josephine josie josy joud jovana joy joyce juana judi judith judy jule julia juliana juliane julianna julianne julie julienne juliet juliette julija juliya julnar jumana juna june justina justyna jutta kaja kaltrina kamila kamilla kara karen karima karin karina karla karola karolin karolina karoline kassandra katalin katarina katarzyna kate katerina kateryna katharina kathi kathleen kathrin katie katinka katja katrin katy katya kawthar kayla keira kerstin kezban khadija khrystyna kiana kiara kimberley kimberly kira kirsten klara klaudia klea konstanze korinna kornelia kristin kristina krystyna ksenia kseniia kyra käthe kübra laetitia laila lale lama lamar lamia lamija lamis lana lara larina larissa larysa latifa laura laureen lauren laurena lavin lavinia layan layla lea leah leana leandra leann leena leila lejla lena lene leni lenia lenka lenya leona leonie leonita leonora leonore leontine lesia leticia leticija letizia leyla leyna lia liana lidia lidija lieke lien liesa liesbeth liese liesel lieselotte lilia lilian liliana liliane liliia lilija lilith lilja lilla lilli lillian lilliana lillie lilly lily lina linda line linea linn linnea lioba liridona lisa lisanne lisbeth lise lissy liudmyla liv livia liya ljiljana ljubica ljudmila lola lore loreen loreley lorena loretta lotta lotte lotti louisa louise luana lubov lucia luciana lucie lucienne lucy ludmila luisa luise luna luzia luzie lya lyanna lydia lynette lynn lyubov lyudmila maarit madeleine madeline madina madita madlen magda magdalena maha maida maike maila maileen mailin maira maisa maisie maja majlinda malaika malak malea maleen malena malgorzata malia malika malin malina malou manal mandy manja manuela mara marah maram mareen mareike maren margareta margarete margaretha margarita margaux margherita margit margot margret margrit marharyta maria mariam mariama mariana marianna marianne marica marie marieke mariella marielle marietta mariia marija marika marilena marina marion marisa marit marita mariya mariyam marla marleen marlena marlene marlies marlise marta martha martina martine marwa mary maryam maryna masa mascha mathea mathilda mathilde matilda maud maxima maxine maya mayla mayra medina medine mehtap meike melanie melda melek melia meliha melike melina melinda melis melisa melissa mellina meltem meral mercedes merima merita merjem merle merve meryem mia michaela michelle mieke mihaela mila milana milena milica milla millie mina mine minna minou mira miranda miray mireille mirela miriam mirja mirjam mirjana mirla mirsada mischelle mona monica monika monique monja mouna mounia muna muriel myroslava nabila nada nadezhda nadia nadiia nadin nadine nadiya nadja nadya nahid nahla naila naima najwa nala nalan nancy naomi narin nasrin nastasia natalia natalie nataliia natalija nataliya natalja natalya natasa natascha natasha nathalia nathalie naya nayla naz nazan nazli necla neele nehir nejla nejra nele nelia nelli nellie nelly nena neriman nermina nese neslihan nesrin nesrine neva nevin nia nicole nicoleta nicoletta nida nihal nika nike nikolina nilay nilgün nilüfer nina ninette nisa nisanur noelia noelle noemi noemie noor nora norah noreen noria nour noura nur nuran nuray nurcan nurgül nurhan nuria nuriye nursel nurten oceane octavia oda odilia ofelia oksana oleksandra olena olesia olesya olga olha olivia oliwia ophelia ornela ornella orsolya ottilie ovidia oxana oya pamela paola parisa patricia patrizia paula paulina pauline peggy pelin penelope perihan pernille petra petronella philine philippa philomena phoebe pia pinar polina priska qendresa rabia rachel rafaela raghad ragna rahaf rahel rahime rahma raluca ramona rana rand randa rania raphaela raquel rawan rayana razan rebecca rebekka reem regina regine reglinde reham renata renate reyhan ria ricarda rieke rihanna rike rim rima rinesa rita rital ritva roberta rojda rojin roksana roksolana rola romina romy ronja rosa rosalia rosalie rosanna rosanne rosaria rosemarie rosi rosina roswitha roula roxana roxane ruba rukiye rula runa ruslana ruth rümeysa saadet sabah sabina sabine sabrina sadia safa safiya safiye sahar sahra saida sajida sakura saliha salima salma salome salwa samanta samantha samar samia samira samra sana sanaa sandra sandrine sanela saniye sanja sanna saphira sara sarah sarina saskia saule saxana schirin seda sedanur sedef seher sejla selda selen selena selene selin selina selma sema semanur semiha semra sena senada senay senem sengül senna serafina serap serena serife serpil sevda sevgi sevil sevilay sevim sevinc sevval seyma shabnam shahd shaima shakira sham shania shanice sharon shereen sherin shirin shirley sibel sibylle sidonie sidra sieglinde sienna signe sigrid siham sila silja silke silvana silvia simay simona simone sina sinem siri sirin siwar skadi smilla snezana sofia sofie sofiia sofija sofiya sohaila solomiia solomiya solveig songül sonia sonja sophia sophie soraya souad soumaya stefania stefanie steffi stella stephanie stina sude sueda suha sule sumeyye suna sundus sunna susan susana susann susanna susanne suse suzan suzana svea svenja svetlana svitlana swantje swetlana sybille sylvia sylvie sylwia sühal süheyla sükran sümeyra sümeyye süreyya tabea tabita tabitha taisiia tala talea talia talina tamara tamia tamila tamina tania tanja tara tasnim tatiana tatjana tatyana teodora teresa tessa tetiana tetyana teuta thalia thea thekla theodora theresa therese theresia thora tiana tiara tijana tilda tina tonia tuana tuanna tuba tugba tugce tuqa tyra tülay tülin türkan uliana ulla ulrike ulviye ulyana undine ursel ursula urszula uta ute valbona valentina valentine valentyna valeria valerie valeriia valeriya valmira vanessa varvara vera verena veronica veronika vesna victoria vienna vika viktoria viktoriia viktoriya vilma viola violet violeta violetta vira virginia viviana vivien vivienne vjosa vlada vladyslava vlora wafa waltraud wanda wencke wendy wiam wiebke wiktoria wilhelmine wilma xenia yagmur yana yara yaren yaryna yasemin yasmeen yasmin yasmina yasmine yelda yelena yeliz yelizaveta yelyzaveta yesim yeva yevgeniya yevheniia yildiz ylva ylvi ylvie yolanda yulia yuliia yuliya yuna yusra yvette yvonne zahra zainab zana zara zarina zayna zaynab zehra zeina zeinab zelal zelda zeliha zelina zeynab zeynep zhanna zilan ziva zlata zoe zoey zofia zohra zora zoriana zoya zuhal zuzanna zuzia zübeyde zülal züleyha zümra özge özgü özlem`;
const vnKlein=v=>v.toLowerCase().replace(/ı/g,'i').replace(/ß/g,'ss').replace(/ł/g,'l').replace(/ø/g,'o').replace(/æ/g,'a').replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const VN=(()=>{const o=Object.create(null);for(const[l,g]of[[VN_M,'m'],[VN_W,'w']])for(const n of l.split(' ')){const k=vnKlein(n);o[k]=o[k]&&o[k]!==g?'?':g;}return o;})();
/* 'm', 'w' oder '' (unklar). Bei Doppelnamen zählt der erste Teil, der eindeutig ist. */
function geschlecht(vor){
  for(const t of vnKlein(vor||'').split(/[\s\-.]+/)){if(t.length<2)continue;const u=t.replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u'),g=VN[t]||VN[u];if(g&&g!=='?')return g;}
  return'';
}
/* Nur wo noch nie etwas stand (undefined). Ein bewusst geleertes Feld ('') bleibt leer. */
function erkenneG(c){let n=0;for(const s of c.students)if(s.g===undefined){const g=geschlecht(s.vor);if(g){s.g=g;s.ga=true;n++;}}return n;}
const istVorname=t=>vnKlein(t).split(/[\s\-.]+/).slice(0,1).some(x=>x in VN||x.replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u')in VN||/^(kim|robin|deniz|noa|jona|alex|toni|sam|charlie|lou|jamie|luca|dilan|isa|iman|nikita|sidney|quinn|dominique)$/.test(x));
/* ===== Sitzplätze: Nähe, Regeln, Vorschläge ===== */
/* Tischnummer je Platz. Sehr große Verbünde (mehr als acht Plätze) zählen wie Reihen, dort sitzt nicht jeder mit jedem zusammen. */
function tischNr(p){const n={};for(const d of p.desks)n[d.g]=(n[d.g]||0)+1;return p.desks.map(d=>n[d.g]>8?d.id:d.g);}
/* Benachbarte Gruppentische: Der Spalt dazwischen ist höchstens gut anderthalb Plätze breit */
function nachbarTische(p){
  const G=tischNr(p),n=G.length,N=Array.from({length:n},()=>new Uint8Array(n)),K={};G.forEach((g,i)=>(K[g]=K[g]||[]).push(p.desks[i]));
  const B=Object.entries(K).filter(([,t])=>t.length>=3).map(([g,t])=>{const m=mitte(t),w=t[0].r;let a=0,b=0;for(const d of t)for(const e of ecken(d,p)){const[x,y]=rotp(e.x-m.x,e.y-m.y,-w);a=Math.max(a,Math.abs(x));b=Math.max(b,Math.abs(y));}return{g,x:m.x,y:m.y,r:w,a,b};}),nah=new Set();
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(abstandGruppen(B[i],B[j]).d<p.dw*1.6){nah.add(B[i].g+'|'+B[j].g);nah.add(B[j].g+'|'+B[i].g);}
  if(nah.size)for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(nah.has(G[i]+'|'+G[j]))N[i][j]=1;return N;
}
function naehe(p){
  const G=tischNr(p),n=p.desks.length,M=Array.from({length:n},()=>new Float64Array(n));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const a=p.desks[i],b=p.desks[j];let w;
    if(G[i]===G[j])w=1;
    else{const d=Math.hypot((a.x-b.x)/(p.dw+8),(a.y-b.y)/(p.dh+50)*1.15);w=d<=1.1?1:d>=2.4?0:(2.4-d)/1.3*.8;}
    M[i][j]=M[j][i]=w;
  }
  return M;
}
/* Sperrzone für alle, die nicht zusammen sollen: zwei Plätze zur Seite und zwei Reihen nach vorn und hinten.
   3 = direkt daneben oder am selben Tisch, 2 = ein Platz weiter, 1 = zwei Plätze weiter, 0 = weit genug */
function reihenAbstand(p){const ys=[...new Set(p.desks.map(d=>Math.round(d.y)))].sort((a,b)=>a-b),R=p.cfg&&ys.length>1?Math.min(...ys.slice(1).map((y,i)=>y-ys[i]).filter(x=>x>p.dh*.6)):p.dh*1.35;return isFinite(R)?R:p.dh*1.35;}
function zone(p){
  const G=tischNr(p),n=p.desks.length,Z=Array.from({length:n},()=>new Uint8Array(n)),W=p.dw+8,H=reihenAbstand(p);
  const h=new Set(nebenan(p).filter(q=>q.h).map(q=>q.i+'-'+q.j));
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=p.desks[i],b=p.desks[j],u=Math.abs(a.x-b.x)/W,v=Math.abs(a.y-b.y)/H;Z[i][j]=Z[j][i]=G[i]===G[j]||h.has(i+'-'+j)?3:u<=1.35&&v<=1.35?2:u<=2.35&&v<=2.35?1:0;}
  return Z;
}
/* Strafpunkte je Stufe: zwei Plätze Abstand sind das Ziel. Direkt daneben oder am selben Tisch ist für „geht gar nicht“ (nie)
   praktisch verboten. „Lieber nicht“ (schlecht) gibt zuerst nach, wenn es nicht aufgeht. TN: am Nachbartisch, wenn vermeidbar nicht. */
const ZN=[0,560,1300,9000],ZS=[0,80,170,850],TN={nie:65,schlecht:25},RUECK=40;
const RT={nie:'geht gar nicht',schlecht:'lieber nicht'};
/* Gesperrte Plätze bleiben frei: weder Vorschläge noch Ziehen setzen dort jemanden hin */
const istZu=(d,p)=>!!(p.zu&&p.zu.includes(d.id)&&!p.seats[d.id]);
/* Plätze, auf denen ein bestimmter Schüler nicht sitzen soll. Gilt je Raum und steht im Plan: tabu = {Schüler: [Platz, …]} */
const TABU=12000,tabuVon=(p,sid)=>(p.tabu&&p.tabu[sid]||[]).filter(id=>p.desks.some(d=>d.id===id)),istTabu=(sid,d,p)=>!!(p.tabu&&p.tabu[sid]&&p.tabu[sid].includes(d.id));
function tabuSetzen(sid,l){const p=plan();undoPlan('Plätze für '+kurz(stu(sid)));p.tabu={...(p.tabu||{}),[sid]:l};if(!l.length)delete p.tabu[sid];save();}
const tabuTipp=(sid,d)=>{const l=tabuVon(plan(),sid);tabuSetzen(sid,l.includes(d.id)?l.filter(x=>x!==d.id):[...l,d.id]);};
/* Soll an einem bestimmten Tisch sitzen. Zur Wahl steht, was auf dem Plan zu sehen ist: nummerierte Gruppentische und Tische mit eigenem Namen.
   Gilt je Raum und steht im Plan: an = {Schüler: [Platz, …]} */
const anVon=(p,sid)=>(p.an&&p.an[sid]||[]).filter(id=>p.desks.some(d=>d.id===id)),tischWahl=p=>{const L=schilder(p);return L.length===1&&L[0].t.length===fest(p).length?[]:L.map(x=>({t:x.t,k:x.eigen?x.text:'Tisch '+x.text,l:x.eigen?'„'+x.text+'“':'Tisch '+x.text}));},anTische=(p,ids)=>tischWahl(p).filter(x=>x.t.some(d=>ids.includes(d.id))),nurZahl=l=>l.length>1&&l.every(x=>/^Tisch \d+$/.test(x.k)),anText=(p,ids)=>{const l=anTische(p,ids);return nurZahl(l)?'Tisch '+l.map(x=>x.k.slice(6)).join(' oder '):l.map(x=>x.l).join(' oder ');},anKurz=(p,ids)=>{const l=anTische(p,ids);return nurZahl(l)?['Tisch '+l.map(x=>x.k.slice(6)).join('/')]:l.map(x=>x.k);};
function anSetzen(sid,t){const p=plan(),ids=t.map(d=>d.id),l=anVon(p,sid),n=ids.some(x=>l.includes(x))?l.filter(x=>!ids.includes(x)):[...l,...ids];undoPlan('Tisch für '+kurz(stu(sid)));p.an={...(p.an||{}),[sid]:n};if(!n.length)delete p.an[sid];save();}
const tischKnoepfe=(sid,fn,kl='')=>{const p=plan(),l=anVon(p,sid);return tischWahl(p).map(x=>{const f=tischFarbe(x.t);return h('button',{class:'btn'+kl,'aria-pressed':String(x.t.some(d=>l.includes(d.id))),on:{click:()=>{anSetzen(sid,x.t);fn();}}},f!==null?h('i',{class:'gpunkt',style:'background:'+TFA[f][1]}):null,x.k);});};
function tabuHinweis(sid,d){toastKnopf('Dieser Platz ist für '+kurz(stu(sid))+' gesperrt.','Freigeben',()=>{tabuTipp(sid,d);if(S.ziel)zielZeigen(sid);else render();});}
/* Wer säße nach dem Umsetzen neu auf einem Platz, der für ihn gesperrt ist? */
const tabuWarnung=(c,p,vor,nach)=>{const wo=(q,s)=>Object.keys(q).find(d=>q[d]===s),l=Object.keys(p.tabu||{}).filter(s=>{const n=stu(s,c)&&wo(nach,s);return n&&n!==wo(vor,s)&&p.tabu[s].includes(n);});return l.length?'Achtung: '+namenL(l,c)+(l.length>1?' sitzen jetzt auf Plätzen, die für sie gesperrt sind':' sitzt jetzt auf einem Platz, der gesperrt ist'):'';};
const setzWarnung=(c,p,vor,nach)=>[paarWarnung(paarGetrennt(c,p,vor,nach),c),tabuWarnung(c,p,vor,nach)].filter(Boolean).map((t,i)=>i?t.replace('Achtung: ',''):t).join('. ');
/* Bleiben Plätze übrig, sollen sie hinten frei sein: Jeder besetzte Platz kostet, je weiter hinten, desto mehr */
const LEER=600;
function sperrePlatz(d,an){const p=plan();undoPlan(an?'Platz gesperrt':'Platz freigegeben');p.zu=(p.zu||[]).filter(x=>x!==d.id);if(an)p.zu.push(d.id);S.dirty=true;save();render();toast(an?'Der Platz ist gesperrt und bleibt frei':'Der Platz ist wieder frei',true);}
function zuHinweis(d){toastKnopf('Dieser Platz ist gesperrt.','Freigeben',()=>sperrePlatz(d,false));}
/* Tische für G, L und andere: Wer das Kürzel hat, soll dort sitzen. Alle anderen nur, wenn sonst kein Platz ist. */
const TF_SOLL=2200,TF_REST=60;
function tischWunsch(p){const da=new Set(p.desks.map(d=>d.fb).filter(Boolean)),will=s=>s&&s.fb?s.fb.filter(k=>da.has(k)):[];return{da,will,k:(s,j)=>{if(!da.size||!s)return 0;const w=will(s),f=p.desks[j].fb;return w.length?(f&&w.includes(f)?0:TF_SOLL):f?TF_REST:0;}};}
/* Gekoppelt: Paare mit „klappt gut“ sollen wirklich zusammen sitzen. Direkt nebeneinander ist am besten, am selben Tisch geht auch. */
const KOPPEL=1600,TISCHG=1500,JM_NEBEN=700,JM_REIHE=85;
/* Vom Lehrer gekoppelt (paar): Diese zwei sollen nebeneinander sitzen. Das geht allem vor, nur nicht „geht gar nicht“ am selben Tisch. */
const PAAR_FEST=5200,PAAR_TISCH=350;
/* da: gekoppelte Paare mit Platz, ab: davon die, die weder nebeneinander noch am selben Tisch sitzen */
function paarLage(c,p,seats){const l=aktivRels(c).filter(r=>r.t==='paar');if(!l.length)return{da:l,ab:l};p=ohneS(p);const Z=zone(p),ix=sitzIx(p,seats),da=l.filter(r=>r.a in ix&&r.b in ix);return{da,ab:da.filter(r=>Z[ix[r.a]][ix[r.b]]!==3)};}
/* Welche gekoppelten Paare saßen in „vor“ zusammen und in „nach“ nicht mehr? */
function paarGetrennt(c,p,vor,nach){const v=paarLage(c,p,vor),ab=new Set(v.ab);return paarLage(c,p,nach).ab.filter(r=>v.da.includes(r)&&!ab.has(r));}
const paarWarnung=(l,c)=>l.length?'Achtung: '+l.slice(0,2).map(r=>paarName(r,c)).join(', ')+(l.length>2?' und '+mehr(l.length-2,'weiteres Paar','weitere Paare'):'')+' sind gekoppelt und sitzen'+' nicht mehr zusammen':'';
/* Sitzen Jungen und Mädchen abwechselnd, zählen Verbindungen nicht. Ausnahme: Spannungen zwischen einem Jungen und einem Mädchen. */
/* Sitzen sie getrennt, fällt nur weg, was Junge und Mädchen zusammenbringen würde. Unter Jungen und unter Mädchen zählt alles weiter. */
const jmSeiten=c=>c.jm==='seiten',jmGetrennt=c=>c.jm==='getrennt'||jmSeiten(c),jmFalsch=(c,x,y)=>!!x&&!!y&&(jmGetrennt(c)?x!==y:x===y),jmQuer=(c,r)=>{const a=stu(r.a,c),b=stu(r.b,c);return!!(a&&b&&a.g&&b.g&&a.g!==b.g);},
  /* Welche Nachbarn zählen? Abwechselnd: wer nebeneinander sitzt. Getrennt: wer am selben Tisch sitzt, bei Einzelplätzen wer nebeneinander sitzt. */
  jmNah=(c,G)=>{if(!jmGetrennt(c))return q=>q.h;const n={};for(const g of G)n[g]=(n[g]||0)+1;return q=>G[q.i]===G[q.j]||q.h&&(n[G[q.i]]===1||n[G[q.j]]===1);},
  jmText=c=>jmGetrennt(c)?'Jungen und Mädchen sitzen getrennt: Was sie zusammenbringen würde, zählt gerade nicht.':'„Junge/Mädchen“ ist an: Bei Vorschlägen zählen „geht gar nicht“ und Spannungen zwischen Junge und Mädchen.';
const aktivRels=c=>jmGetrennt(c)?c.rels.filter(r=>!istGut(r.t)||!jmQuer(c,r)):c.jm?c.rels.filter(r=>{if(r.t==='nie')return true;if(istGut(r.t))return false;const a=stu(r.a,c),b=stu(r.b,c);return!(a&&b&&a.g&&a.g===b.g);}):c.rels,aktivW=c=>jmGetrennt(c)?(c.wuensche||[]).filter(w=>!jmQuer(c,w)):c.jm?[]:c.wuensche||[];
const koppelVon=c=>{const o={};for(const r of aktivRels(c))if(istGut(r.t)){(o[r.a]=o[r.a]||{})[r.b]=1;(o[r.b]=o[r.b]||{})[r.a]=1;}return o;};
/* Tischnachbarn: nebeneinander oder in der Gruppe direkt gegenüber (h = harte Regel bei Junge/Mädchen), davor und dahinter nur leicht */
function nebenan(p){
  const K=[],W=p.dw,H=p.dh,V=p.cfg?Math.max(H*1.75,reihenAbstand(p)*1.1):H*1.75;
  for(let i=0;i<p.desks.length;i++)for(let j=i+1;j<p.desks.length;j++){
    const a=p.desks[i],b=p.desks[j],[x,y]=rotp(b.x-a.x,b.y-a.y,-a.r).map(Math.abs);
    if(x<W*1.35&&x>W*.5&&y<H*.45||a.g===b.g&&y<H*1.2&&y>H*.5&&x<W*.45)K.push({i,j,h:true});
    else if(a.g!==b.g&&x<W*.6&&y<V)K.push({i,j,h:false});
  }
  return K;
}
/* Wohin schaut die Klasse? Tafel oder digitale Tafel, je nach Einstellung des Raums */
function tafelZiel(r=room(),art=r.ziel){
  const W=wand(r),t=waende(r).find(w=>w.t==='tafel'),dg=r.digi&&digiVon(r),ta=()=>{const q=wandOrt(t,W),n=rotp(0,1,q.r);return{x:q.x,y:q.y,b:q.l,nx:n[0],ny:n[1],art:'tafel',name:'Tafel'};},di=()=>{const n=rotp(0,-1,dg.r);return{x:dg.x,y:dg.y,nx:n[0],ny:n[1],art:'digi',name:'digitalen Tafel'};};
  if(art==='digi'&&dg)return di();if(t)return ta();if(dg)return di();
  const q=pultVon(r),n=rotp(0,-1,q.r);return{x:q.x,y:q.y,nx:n[0],ny:n[1],art:'pult',name:'Pultseite'};
}
const blick=(d,B)=>{const[fx,fy]=rotp(0,1,sitzR(d)),dx=B.x-d.x,dy=B.y-d.y;return Math.acos(clamp((fx*dx+fy*dy)/(Math.hypot(dx,dy)||1),-1,1))*180/Math.PI;};
const RUECKEN=110;
 // ab diesem Winkel sitzt jemand mit dem Rücken zur Tafel
/* Eigenschaften der Plätze: 0 = ganz vorn / direkt an der Tür, 1 = am weitesten weg */
function lagen(p,r=room()){
  const B=tafelZiel(r),W=wand(r),tu=waende(r).filter(w=>w.t==='tuer').map(t=>wandOrt(t,W)),v=p.desks.map(d=>(d.x-B.x)*B.nx+(d.y-B.y)*B.ny),t=p.desks.map(d=>Math.min(...tu.map(q=>Math.hypot(q.x-d.x,q.y-d.y))));
  const n=l=>{const a=Math.min(...l),b=Math.max(...l);return l.map(x=>b-a<1?0:(x-a)/(b-a));},V=n(v),T=tu.length?n(t):null;
  const q=pultVon(r),weg=p.desks.map(d=>Math.hypot(d.x-q.x,d.y-q.y)),mw=Math.max(1,...weg);
  /* Vom Pult gut zu sehen: erste Reihe, oder höchstens einer sitzt in der Linie und der Platz ist nicht zu weit weg */
  const sicht=p.desks.map((d,i)=>{const L=weg[i]||1,ux=(d.x-q.x)/L,uy=(d.y-q.y)/L;let k=0;p.desks.forEach((e,j)=>{if(j===i)return;const s=(e.x-q.x)*ux+(e.y-q.y)*uy;if(s>p.dw*.4&&s<L-p.dw*.5&&Math.abs((e.x-q.x)*uy-(e.y-q.y)*ux)<p.dw*.36)k++;});return{k,n:L/mw,gut:V[i]<=.08||k===0&&L/mw<=.85||k===1&&L/mw<=.6};});
  /* rand: 0 = genau in der Mitte des Raums, 1 = ganz außen links oder rechts */
  const seit=p.desks.map(d=>(d.x-B.x)*B.ny-(d.y-B.y)*B.nx),s0=Math.min(...seit),s1=Math.max(...seit),R_=seit.map(x=>s1-s0<1?0:Math.abs(x-(s0+s1)/2)/((s1-s0)/2));
  /* pw: wie viele Reihen ist der Platz weiter vom Pult weg als der nächste? */
  const st_=[];for(const x of [...v].sort((a,b)=>a-b))if(!st_.length||x-st_[st_.length-1]>p.dh*.6)st_.push(x);const takt=st_.length>1?Math.max(p.dh*1.5,(st_[st_.length-1]-st_[0])/(st_.length-1)):p.dh*1.7,q_=(q.x-B.x)*B.ny-(q.y-B.y)*B.nx,vq=(q.x-B.x)*B.nx+(q.y-B.y)*B.ny,wp=p.desks.map((d,i)=>Math.hypot(v[i]-vq,.7*(seit[i]-q_))),nah=Math.min(...wp);
  const soll=p.an?Object.fromEntries(Object.keys(p.an).map(s=>[s,anVon(p,s)]).filter(x=>x[1].length).map(([s,l])=>[s,{ids:new Set(l),text:anText(p,l)||'dem gewünschten Tisch'}])):null;
  return p.desks.map((d,i)=>({id:d.id,soll,pw:(wp[i]-nah)/takt,rand:R_[i],vorn:V[i],tuer:T?T[i]:null,winkel:blick(d,B),sicht:sicht[i].gut,verdeckt:Math.min(1,sicht[i].n*.5+sicht[i].k*.25)}));
}
const BED={vorn:'vorn',hinten:'hinten',mitte:'in der Mitte',tafel:'mit Blick zur Tafel',tuer:'nah an der Tür',blick:'im Blick vom Pult',pult:'nah am Pult'},bedText=(s,k)=>k==='pult'?'höchstens '+mehr(s.bed.pult,'Reihe','Reihen')+' vom Pult':BED[k],BEDK={vorn:'Vorn',mitte:'Mitte',hinten:'Hinten',tafel:'Blick zur Tafel',tuer:'Nah an der Tür',blick:'Im Blick'},BEDC={vorn:'vorn',hinten:'hinten',mitte:'Mitte',tafel:'Tafel',tuer:'Tür',blick:'Blick',pult:'Pult'};
/* Wer in dieser Epoche deutlich mehr Daumen runter als hoch hat, soll möglichst im Blick sitzen */
const imBlick=(c,st=stats(c.id,curEpoch()))=>new Set(c.students.filter(s=>s.bed&&s.bed.blick||st[s.id].net<=-3).map(s=>s.id));
function bedFehler(s,e){
  const b=s.bed||{},o=[];
  if(b.vorn&&e.vorn>.34)o.push(['zu weit hinten',120+160*e.vorn]);
  if(b.hinten&&e.vorn<.66)o.push(['zu weit vorn',120+160*(1-e.vorn)]);
  const z=!s.ohneAn&&e.soll&&e.soll[s.id];if(z&&!z.ids.has(e.id))o.push(['nicht an '+z.text,300]);
  if(b.pult&&e.pw>b.pult-.4)o.push(['zu weit weg vom Pult',120+80*Math.min(2,e.pw-b.pult+1)]);
  if(b.mitte&&e.rand>.5)o.push(['zu weit am Rand',120+160*e.rand]);
  if((b.vorn||b.tafel)&&e.winkel>RUECKEN)o.push(['mit dem Rücken zur Tafel',240]);
  if(b.tuer&&e.tuer!==null&&e.tuer>.3)o.push(['zu weit weg von der Tür',100+120*e.tuer]);
  if(b.blick&&!e.sicht)o.push(['vom Pult schlecht zu sehen',110+90*e.verdeckt]);
  return o;
}
/* Wünsche der Schüler zählen nur leicht, rote Paare gehen immer vor */
const alleBez=c=>[...aktivRels(c),...aktivW(c).map(w=>({...w,t:'wunsch'}))];
/* Entfernung aller Plätze zueinander: 1 = weiter geht es in diesem Raum nicht */
function weite(p){const D=p.desks.map(a=>p.desks.map(b=>Math.hypot(a.x-b.x,a.y-b.y))),m=Math.max(1,...D.map(z=>Math.max(...z)));return D.map(z=>z.map(x=>x/m));}
const FERN_AB=.55;
/* Gruppen, die an einen Tisch sollen. Ob eine Gruppe nur markiert ist oder zusammensitzen soll, legt der Schalter „tisch“ je Gruppe fest.
   In Räumen ohne Gruppentische heißt das: dicht beieinander. */
const tischGruppen=c=>(c.gruppen||[]).filter(g=>g.tisch&&g.m.length>1),mitGruppentisch=G=>{const n={};return G.some(g=>(n[g]=(n[g]||0)+1)>2);};
function gruppeSitzt(p0,seats,g){ // {ok, text} für eine Gruppe in dieser Sitzordnung, null = weniger als zwei sitzen
  const p=ohneS(p0),G=tischNr(p),ix=sitzIx(p,seats),l=g.m.map(s=>ix[s]).filter(i=>i!==undefined&&i>=0);if(l.length<2)return null;
  if(mitGruppentisch(G)){const t=new Set(l.map(i=>G[i])).size,w=anText(p,l.map(i=>p.desks[i].id));return{ok:t===1,text:g.name+(t===1?' sitzt an '+(w||'einem Tisch'):' verteilt sich auf '+t+' Tische')};}
  const Z=zone(p),da=new Set([l[0]]),q=[l[0]];while(q.length){const i=q.pop();for(const j of l)if(!da.has(j)&&Z[i][j]>1){da.add(j);q.push(j);}}
  return{ok:da.size===l.length,text:g.name+(da.size===l.length?' sitzt beieinander':' sitzt nicht ganz beieinander')};
}
/* Zwei Seiten: Die Plätze werden quer zur Tafel geordnet, ganze Tische bleiben zusammen. Die Grenze liegt da, wo es zur Zahl der Mädchen und Jungen passt.
   Welche Seite wem gehört, richtet sich danach, wie es jetzt schon am besten passt, oder nach „Seiten tauschen“ (c.jmS). */
function jmSeite(c,p,p0,seats=p0.seats){
  const B=tafelZiel(room()),G=tischNr(p),q=p.desks.map(d=>(d.x-B.x)*B.ny-(d.y-B.y)*B.nx),T={};G.forEach((g,i)=>(T[g]=T[g]||[]).push(i));
  const lat=[...q];for(const g in T){const l=T[g].map(i=>q[i]),a=Math.min(...l),b=Math.max(...l);if(b-a<2.2*Math.max(p.dw,p.dh))for(const i of T[g])lat[i]=l.reduce((x,y)=>x+y,0)/l.length;}
  const frei=lat.filter((_,i)=>!istZu(p.desks[i],p0)),n=Math.max(1,frei.length),t=lat.map(x=>(frei.filter(y=>y<x-6).length+frei.filter(y=>Math.abs(y-x)<=6).length/2)/n);
  const w=c.students.filter(s=>s.g==='w').length,m=c.students.filter(s=>s.g==='m').length,ab=(g,j,o)=>{if(!g||!w||!m)return 0;const b=(o>0?w:m)/(w+m),x=(g==='w')===(o>0)?t[j]-b:b-t[j];return x>.004?x:0;};
  const ix=sitzIx(p,seats),sum=o=>c.students.reduce((k,s)=>k+(ix[s.id]>=0?ab(s.g,ix[s.id],o):0),0),o=c.jmS||(sum(-1)<sum(1)-.01?-1:1);
  return{o,t,ab:(g,j)=>ab(g,j,o),k:(g,j)=>{const x=ab(g,j,o);return x?260+900*x:0;}};
}
/* Wer sitzt noch auf der falschen Seite? */
function falscheSeite(c,p0,seats){if(!jmSeiten(c))return[];c=raumKl(c);const p=ohneS(p0),S_=jmSeite(c,p,p0,seats),ix=sitzIx(p,seats);const l=c.students.filter(s=>ix[s.id]>=0&&S_.ab(s.g,ix[s.id])>0).map(s=>s.id);l.muss=['w','m'].reduce((k,g)=>k+Math.max(0,c.students.filter(s=>s.g===g&&ix[s.id]>=0).length-p.desks.filter((d,i)=>!istZu(d,p0)&&!S_.ab(g,i)).length),0);return l;}
/* Alle Regeln einer Klasse für einen Plan. sitz: Platzindex je Schüler, −1 = ohne Platz.
   Rangfolge: geht gar nicht, gekoppelt, Gruppe an einem Tisch, klappt gut, lieber nicht am selben Tisch, Junge/Mädchen abwechselnd, feste Bedürfnisse, Abstand, Wunsch */
function regelwerk(c,p0,fern=true,bez=alleBez(c),nb=null){
  c=raumKl(c);
  const p=ohneS(p0),G=tischNr(p),M=naehe(p),Z=zone(p),NT=nachbarTische(p),A=weite(p),E=lagen(p),K=nebenan(p),TW_=tischWunsch(p),jm=!!c.jm,ge={},brauch=c.students.filter(s=>s.bed&&(s.bed.vorn||s.bed.mitte||s.bed.tafel||s.bed.tuer||s.bed.blick||s.bed.pult||s.bed.hinten)||!s.ohneAn&&p.an&&p.an[s.id]),frh=new Set(c.students.filter(s=>s.bed&&s.bed.hinten||p.an&&p.an[s.id]).map(s=>s.id)),kop=koppelVon(c),still=c.ohneBlick?[]:[...imBlick(c)].filter(s=>!(stu(s,c).bed||{}).blick);for(const s of c.students)ge[s.id]=s.g||'';
  const TAB=Object.fromEntries(Object.entries(p.tabu||{}).filter(([s,l])=>l.length&&stu(s,c)).map(([s,l])=>[s,new Set(p.desks.map((d,i)=>l.includes(d.id)?i:-1).filter(i=>i>=0))])),leer=!c.ohneLeer&&c.students.length<p.desks.filter(d=>!istZu(d,p0)).length;
  const N=p.desks.length,eng=new Set(K.filter(q=>q.h).flatMap(q=>[q.i*1000+q.j,q.j*1000+q.i])),kPaar=(a,b)=>eng.has(a*1000+b)?0:Z[a][b]===3?PAAR_TISCH:PAAR_FEST*(.55+.45*A[a][b]);
  /* Gruppen an einen Tisch: jeder mit jedem. Sitzen Jungen und Mädchen abwechselnd, geht das vor. */
  const tgr=tischGruppen(c),TG=tgr.flatMap(g=>{const m=g.m.filter(s=>stu(s,c));return m.flatMap((a,i)=>m.slice(i+1).map(b=>[a,b]));}),gt=mitGruppentisch(G),W_=jm?300:TISCHG,jmT=jmGetrennt(c),falsch=(x,y)=>jmFalsch(c,x,y),jmN=jmNah(c,G),JMN=jmT?1400:JM_NEBEN,kTg=(a,b)=>gt?G[a]===G[b]?0:W_*(.6+.4*A[a][b]):Z[a][b]===3?0:Z[a][b]===2?W_*.1:W_*(.4+.6*A[a][b]),bei=(i,j)=>gt?G[i]===G[j]:Z[i][j]>1;
  const SE=jmSeiten(c)?jmSeite(c,p,p0):null;
  const kosten=sitz=>{
    let k=0;for(const[x,y]of TG){const a=sitz[x],b=sitz[y];if(a>=0&&b>=0)k+=kTg(a,b);}for(const r of bez){const a=sitz[r.a],b=sitz[r.b];if(a===undefined||b===undefined||a<0||b<0)continue;if(r.t==='nie')k+=ZN[Z[a][b]]+(NT[a][b]?TN.nie:0)+(fern?130*(1-A[a][b]):0);else if(r.t==='schlecht')k+=ZS[Z[a][b]]+(NT[a][b]?TN.schlecht:0)+(fern?110*(1-A[a][b]):0);else if(r.t==='paar')k+=kPaar(a,b);else if(r.t==='gut')k+=eng.has(a*1000+b)?0:Z[a][b]===3?30:KOPPEL*(.55+.45*A[a][b]);else k-=12*M[a][b];}
    for(const s of brauch){const j=sitz[s.id];if(j>=0)for(const f of bedFehler(s,E[j]))k+=2*f[1];}
    for(const s of still){const j=sitz[s];if(j>=0&&!E[j].sicht)k+=14+30*E[j].verdeckt;}
    for(const s in TAB)if(sitz[s]>=0&&TAB[s].has(sitz[s]))k+=TABU;if(leer)for(const s in sitz)if(sitz[s]>=0&&!frh.has(s))k+=LEER*E[sitz[s]].vorn;
    for(const s in sitz)if(sitz[s]>=0&&E[sitz[s]].winkel>RUECKEN)k+=RUECK;
    if(TW_.da.size)for(const s in sitz)if(sitz[s]>=0)k+=TW_.k(stu(s,c),sitz[s]);
    if(SE)for(const s in sitz)if(sitz[s]>=0)k+=SE.k(ge[s],sitz[s]);
    if(nb){const a=Array(N);for(const s in sitz)if(sitz[s]>=0)a[sitz[s]]=s;for(const q of K)if(q.h&&a[q.i]&&a[q.j]){const n=nb[paarKey(a[q.i],a[q.j])];if(n)k+=NB_KOST*Math.min(1,n/8);}}
    if(jm){const a=Array(N);for(const s in sitz)if(sitz[s]>=0)a[sitz[s]]=ge[s];const w=Array(N);for(const s in sitz)if(sitz[s]>=0)w[sitz[s]]=s;for(const q of K)if(falsch(a[q.i],a[q.j])&&!(kop[w[q.i]]&&kop[w[q.i]][w[q.j]]))k+=jmN(q)?JMN:JM_REIHE;}
    return k;
  };
  const wo=(i,j)=>eng.has(i*1000+j)?'neben ':G[i]===G[j]?'am Tisch mit ':'nah bei ';
  /* Was ändert sich für einen Schüler zwischen zwei Sitzordnungen? s = kurz für den Platz, t = ganzer Satzteil für die Leiste */
  const warum=(sid,vor,nach)=>{
    const o={plus:[],minus:[],bleibt:[]},s=stu(sid,c),n=id=>kurz(stu(id,c),c),i0=vor.indexOf(sid),i1=nach.indexOf(sid),da=new Set();if(i1<0){o.minus.push({v:9,s:'ohne Platz',t:'hat dann keinen Platz mehr'});return o;}
    for(const r of bez){if(r.a!==sid&&(r.b!==sid||r.t==='wunsch'))continue;const u=r.a===sid?r.b:r.a,j0=vor.indexOf(u),j1=nach.indexOf(u);if(j1<0||da.has(u))continue;da.add(u);
      const alt=i0>=0&&j0>=0,w1=M[i1][j1],w0=alt?M[i0][j0]:0,z1=Z[i1][j1],z0=alt?Z[i0][j0]:0,N=n(u),dort=wo(i1,j1)+N,kz=(eng.has(i1*1000+j1)?'neben ':'bei ')+N;
      if(r.t==='paar'){const A1=z1===3,A0=z0===3;
        if(A1&&!A0)o.plus.push({v:5.5,s:kz,t:dort+' (gekoppelt)'});else if(A1)o.bleibt.push('weiter '+dort+' (gekoppelt)');else if(A0)o.minus.push({v:6.5,s:'nicht mehr bei '+N,t:'nicht mehr '+wo(i0,j0)+N+', obwohl die beiden gekoppelt sind'});}
      else if(r.t==='gut'||r.t==='wunsch'){const A1=w1>.7,A0=w0>.7,g=r.t==='gut'?'klappt gut':'wie gewünscht';
        if(A1&&!A0)o.plus.push({v:r.t==='gut'?3:2,s:kz,t:dort+' ('+g+')'});else if(A1)o.bleibt.push('weiter '+dort+' ('+g+')');else if(A0)o.minus.push({v:r.t==='gut'?4.6:1.5,s:'nicht mehr bei '+N,t:'nicht mehr '+wo(i0,j0)+N+(r.t==='gut'?', obwohl es gut klappt':', obwohl gewünscht')});}
      else{const nie=r.t==='nie',D1=z1>0,D0=z0>0,zn=z1===3?dort:'zu nah an '+N,zk=z1===3?kz:'zu nah an '+N,a1=A[i1][j1],a0=alt?A[i0][j0]:0,g=RT[r.t],W=nie?6:5,n1=NT[i1][j1],n0=alt?NT[i0][j0]:0;
        if(D1&&D0&&z1<z0&&a1>a0+.02)o.plus.push({v:2.5,s:'weiter weg von '+N,t:'weiter weg von '+N+' als vorher, aber noch keine zwei Plätze ('+g+')',halb:true});
        else if(D1)D0?o.minus.push({v:z1>z0?W+1:W,s:zk,t:(z1===z0?'weiter ':'')+zn+' ('+g+')'}):o.minus.push({v:W+1,s:zk,t:zn+' ('+g+')'});
        else if(D0)o.plus.push({v:W,s:(a1>=FERN_AB?'weit weg von ':'weg von ')+N,t:(a1>=FERN_AB?'weit weg von ':'weg von ')+N+' ('+g+'), vorher '+(eng.has(i0*1000+j0)?'direkt daneben':G[i0]===G[j0]?'am selben Tisch':'zu nah')+(n1?', jetzt am Nachbartisch':'')});
        else if(n1&&!n0)o.minus.push({v:nie?2.7:1.2,s:'Nachbartisch von '+N,t:'am Nachbartisch von '+N+' ('+g+')'});
        else if(n0&&!n1&&!(a1>=FERN_AB&&a0<FERN_AB))o.plus.push({v:nie?2.7:1.2,s:'nicht mehr am Nachbartisch von '+N,t:'nicht mehr am Nachbartisch von '+N+' ('+g+')'});
        else if(alt&&a1>=FERN_AB&&a0<FERN_AB)o.plus.push({v:W-1,s:'weit weg von '+N,t:'weit weg von '+N+' ('+g+'), vorher näher dran'});
        else if(!alt&&a1>=FERN_AB)o.plus.push({v:W-1,s:'weit weg von '+N,t:'weit weg von '+N+' ('+g+')'});
        else if(alt&&a1>a0+.1)o.plus.push({v:1,s:'weiter weg von '+N,t:'weiter weg von '+N+' als vorher ('+g+')'});
        else if(alt&&a1<a0-.1)o.minus.push({v:1,s:'näher an '+N,t:'näher an '+N+' als vorher ('+g+')'});
        else if(a1>=FERN_AB)o.bleibt.push('weiter weit weg von '+N);else if(!alt)o.bleibt.push('nicht in der Nähe von '+N);}}
    if(jm&&s.g){const f=(l,j)=>j<0?0:K.filter(q=>jmN(q)&&(q.i===j||q.j===j)).map(q=>l[q.i===j?q.j:q.i]).filter(x=>x&&x!==sid&&falsch(ge[x],s.g)&&!(kop[sid]&&kop[sid][x])).length,x0=f(vor,i0),x1=f(nach,i1),mj=(s.g==='m')!==jmT,t=mj?'einem Jungen':'einem Mädchen',so=jmT?'getrennt':'abwechselnd';
      if(x1)o.minus.push({v:4.5,s:mj?'neben Junge':'neben Mädchen',t:(x0?'weiter ':'')+'neben '+t+', nicht '+so});else if(x0)o.plus.push({v:4.5,s:so,t:'nicht mehr neben '+t+', also '+so});}
    if(SE&&s.g){const x0=i0<0?0:SE.ab(s.g,i0),x1=SE.ab(s.g,i1),w=s.g==='m'?'Jungen':'Mädchen';if(x1)o.minus.push({v:4.3,s:'falsche Seite',t:(x0?'weiter ':'')+'nicht auf der Seite der '+w});else if(x0)o.plus.push({v:4.3,s:'Seite der '+w,t:'sitzt dann auf der Seite der '+w});}
    for(const g of tgr)if(g.m.includes(sid)){const f=(l,j)=>j<0?0:g.m.filter(u=>u!==sid&&l.includes(u)&&bei(j,l.indexOf(u))).length,x0=f(vor,i0),x1=f(nach,i1),al=g.m.filter(u=>u!==sid&&nach.includes(u)).length;if(x1>x0)o.plus.push({v:4.6,s:'bei '+g.name,t:'sitzt bei '+g.name});else if(x1<x0)o.minus.push({v:4.6,s:'nicht bei '+g.name,t:'nicht mehr bei '+g.name});else if(al&&x1===al)o.bleibt.push('weiter bei '+g.name);}
    const b0=i0<0?[]:bedFehler(s,E[i0]).map(x=>x[0]),b1=bedFehler(s,E[i1]).map(x=>x[0]);
    for(const f of b1)o.minus.push({v:4,s:f.replace('mit dem Rücken zur Tafel','Rücken zur Tafel').replace('zu weit weg von der Tür','weit zur Tür').replace('zu weit hinten','weit hinten').replace('zu weit vorn','weit vorn').replace('zu weit am Rand','am Rand').replace('zu weit weg vom Pult','weit vom Pult').replace('vom Pult schlecht zu sehen','schlecht zu sehen'),t:(b0.includes(f)?'weiter ':'')+f});
    for(const f of b0)if(!b1.includes(f)){const g={'zu weit hinten':['weiter vorn','sitzt weit genug vorn'],'zu weit vorn':['weiter hinten','sitzt weit genug hinten'],'zu weit am Rand':['in der Mitte','sitzt in der Mitte'],'zu weit weg vom Pult':['nah am Pult','sitzt nah genug am Pult'],'mit dem Rücken zur Tafel':['Blick zur Tafel','schaut zur Tafel'],'zu weit weg von der Tür':['nah an der Tür','sitzt nah an der Tür'],'vom Pult schlecht zu sehen':['gut im Blick','vom Pult gut zu sehen']}[f]||[f.replace(/^nicht /,''),'sitzt '+f.replace(/^nicht /,'')];o.plus.push({v:4,s:g[0],t:g[1]});}
    {const t1=TAB[sid]&&TAB[sid].has(i1),t0=i0>=0&&TAB[sid]&&TAB[sid].has(i0);if(t1)o.minus.push({v:8,s:'gesperrt',t:(t0?'weiter ':'')+'auf einem Platz, der für '+n(sid)+' gesperrt ist'});else if(t0)o.plus.push({v:5,s:'nicht mehr gesperrt',t:'nicht mehr auf einem gesperrten Platz'});}
    if(leer&&i0>=0&&!vor[i1]){const q=E[i0].vorn-E[i1].vorn;if(q>.15)o.plus.push({v:1.2,s:'hinten wird frei',t:'dadurch bleibt hinten ein Platz frei statt vorne'});else if(q<-.15)o.minus.push({v:1.1,s:'vorne wird frei',t:'dadurch wird weiter vorne ein Platz frei'});}
    if(TW_.da.size){const w=TW_.will(s),t1=TW_.k(s,i1),t0=i0<0?-1:TW_.k(s,i0),f=p.desks[i1].fb;
      if(w.length){if(!t1){if(t0)o.plus.push({v:4.4,s:'am Tisch für '+f,t:'sitzt am Tisch für '+f});}else o.minus.push({v:4.4,s:'nicht am Tisch für '+w[0],t:(t0>0?'weiter ':'')+'nicht am Tisch für '+w[0]});}else if(t1&&t0<=0)o.minus.push({v:1,s:'Tisch für '+f,t:'sitzt dann am Tisch für '+f});}
    if(!(s.bed&&(s.bed.vorn||s.bed.tafel))&&i0>=0){const r0=E[i0].winkel>RUECKEN,r1=E[i1].winkel>RUECKEN;if(r0&&!r1)o.plus.push({v:1.3,s:'Blick zur Tafel',t:'nicht mehr mit dem Rücken zur Tafel'});else if(r1&&!r0)o.minus.push({v:1.3,s:'Rücken zur Tafel',t:'mit dem Rücken zur Tafel'});}
    if(still.includes(sid)){const v0=i0>=0&&E[i0].sicht,v1=E[i1].sicht;if(v1&&!v0)o.plus.push({v:1.5,s:'gut im Blick',t:'vom Pult gut zu sehen (zuletzt viele Daumen runter)'});else if(!v1&&v0)o.minus.push({v:1.4,s:'schlecht zu sehen',t:'vom Pult schlechter zu sehen (zuletzt viele Daumen runter)'});}
    {const v=nbZahlen(c);for(const u of K.filter(q=>q.h&&(q.i===i1||q.j===i1)).map(q=>nach[q.i===i1?q.j:q.i]).filter(Boolean)){const m=v[paarKey(sid,u)];if(m&&i1!==i0)o.bleibt.push('saß schon '+mehr(m,'Stunde','Stunden')+' neben '+n(u));}}
    for(const k of['plus','minus'])o[k].sort((a,b)=>b.v-a.v);return o;
  };
  /* Was spricht an Platz j für oder gegen diesen Schüler? wer: Platzindex -> Schüler */
  const gruende=(sid,j,wer)=>{
    const o={hart:[],gut:[],fern:[]},s=stu(sid,c),n=id=>kurz(stu(id,c),c),ix={};wer.forEach((x,i)=>{if(x)ix[x]=i;});
    for(const r of bez){if(r.a!==sid&&r.b!==sid)continue;const u=r.a===sid?r.b:r.a,i=ix[u];if(i===undefined||i===j)continue;const w=M[j][i],q=Z[j][i],Q=q===3?wo(j,i):'zu nah an ';
      if(r.t==='nie'&&q)o.hart.unshift([Q.replace('am Tisch mit','bei')+n(u),Q+n(u)+', geht gar nicht']);else if(r.t==='schlecht'&&q)o.hart.push([Q.replace('am Tisch mit','bei')+n(u),Q+n(u)+', lieber nicht']);
      else if((r.t==='nie'||r.t==='schlecht')&&A[j][i]>=FERN_AB)o.fern.push('weit weg von '+n(u));
      else if(r.t==='paar'){if(q===3)o.gut.push(wo(j,i)+n(u)+', gekoppelt');}else if(r.t==='gut'&&w>.7)o.gut.push(wo(j,i)+n(u)+', klappt gut');else if(r.t==='wunsch'&&r.a===sid&&w>.7)o.gut.push(wo(j,i)+n(u)+', wie gewünscht');}
    if(jm&&s.g){const mj=(s.g==='m')!==jmT,l=K.filter(q=>jmN(q)&&(q.i===j||q.j===j)).map(q=>wer[q.i===j?q.j:q.i]).filter(x=>x&&x!==sid&&falsch(ge[x],s.g)&&!(kop[sid]&&kop[sid][x]));if(l.length)o.hart.push([mj?'neben Junge':'neben Mädchen','neben '+l.map(n).join(' und ')+(jmT?', ':', auch ')+(mj?(l.length>1?'Jungen':'ein Junge'):(l.length>1?'Mädchen':'ein Mädchen'))]);}
    if(SE&&s.g&&SE.ab(s.g,j)>0)o.hart.push(['falsche Seite','auf der Seite der '+(s.g==='m'?'Mädchen':'Jungen')]);
    {const w=TW_.will(s);if(w.length&&TW_.k(s,j))o.hart.push(['nicht am Tisch für '+w[0],'nicht am Tisch für '+w[0]]);}
    for(const g of tgr)if(g.m.includes(sid)){const l=g.m.filter(u=>u!==sid&&u in ix&&ix[u]!==j),x=l.filter(u=>bei(j,ix[u])).length;if(l.length&&!x)o.hart.push(['nicht bei '+g.name,'nicht bei '+g.name]);else if(l.length&&x===l.length)o.gut.push('bei '+g.name);}
    if(TAB[sid]&&TAB[sid].has(j))o.hart.unshift(['gesperrt','für '+n(sid)+' gesperrt']);
    for(const f of bedFehler(s,E[j]))o.hart.push([f[0].replace('mit dem Rücken zur Tafel','Rücken zur Tafel').replace('zu weit weg von der Tür','weit zur Tür').replace('zu weit hinten','weit hinten').replace('zu weit vorn','weit vorn').replace('zu weit am Rand','am Rand').replace('zu weit weg vom Pult','weit vom Pult').replace('vom Pult schlecht zu sehen','schlecht zu sehen'),f[0]]);
    return o;
  };
  /* Dieselbe Rechnung wie „kosten“, aber mit Zahlen statt Namen und vorbereiteten Tabellen: rund zehnmal so schnell.
     pos[Schüler] = Platz oder −1, occ[Platz] = Schüler oder −1 */
  let schnell=null;
  const kern=()=>{
    if(schnell)return schnell;const ids=c.students.map(s=>s.id),n=ids.length,ix=Object.fromEntries(ids.map((s,i)=>[s,i])),T={nie:new Float64Array(N*N),schlecht:new Float64Array(N*N),gut:new Float64Array(N*N),paar:new Float64Array(N*N),wunsch:new Float64Array(N*N)};
    for(let a=0;a<N;a++)for(let b=0;b<N;b++){const k=a*N+b;T.nie[k]=ZN[Z[a][b]]+(NT[a][b]?TN.nie:0)+(fern?130*(1-A[a][b]):0);T.schlecht[k]=ZS[Z[a][b]]+(NT[a][b]?TN.schlecht:0)+(fern?110*(1-A[a][b]):0);T.paar[k]=kPaar(a,b);T.gut[k]=eng.has(a*1000+b)?0:Z[a][b]===3?30:KOPPEL*(.55+.45*A[a][b]);T.wunsch[k]=-12*M[a][b];}
    const re=bez.filter(r=>r.a in ix&&r.b in ix).map(r=>({a:ix[r.a],b:ix[r.b],t:T[r.t]})),eigen=new Float64Array(n*N);let hat=false;
    if(TG.length){T.tg=new Float64Array(N*N);for(let a=0;a<N;a++)for(let b=0;b<N;b++)T.tg[a*N+b]=kTg(a,b);for(const[a,b]of TG)if(a in ix&&b in ix)re.push({a:ix[a],b:ix[b],t:T.tg});}
    for(const s of brauch)for(let j=0;j<N;j++){let k=0;for(const f of bedFehler(s,E[j]))k+=2*f[1];if(k){eigen[ix[s.id]*N+j]+=k;hat=true;}}
    for(const s of still)for(let j=0;j<N;j++)if(!E[j].sicht){eigen[ix[s]*N+j]+=14+30*E[j].verdeckt;hat=true;}
    for(const s in TAB)if(s in ix)for(const j of TAB[s]){eigen[ix[s]*N+j]+=TABU;hat=true;}if(leer)for(let j=0;j<N;j++)if(E[j].vorn){for(let i=0;i<n;i++)if(!frh.has(ids[i]))eigen[i*N+j]+=LEER*E[j].vorn;hat=true;}
    for(let j=0;j<N;j++)if(E[j].winkel>RUECKEN){for(let i=0;i<n;i++)eigen[i*N+j]+=RUECK;hat=true;}
    if(TW_.da.size)for(let i=0;i<n;i++)for(let j=0;j<N;j++){const k=TW_.k(c.students[i],j);if(k){eigen[i*N+j]+=k;hat=true;}}
    if(SE)for(let i=0;i<n;i++)for(let j=0;j<N;j++){const k=SE.k(ge[ids[i]],j);if(k){eigen[i*N+j]+=k;hat=true;}}
    const paar=new Float64Array(n*n),reihe=new Float64Array(n*n),tischm=new Float64Array(n*n);let hatP=false;
    if(jm)for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b&&falsch(ge[ids[a]],ge[ids[b]])&&!(kop[ids[a]]&&kop[ids[a]][ids[b]])){reihe[a*n+b]+=JM_REIHE;tischm[a*n+b]+=JMN;hatP=true;}
    if(nb)for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b){const q=nb[paarKey(ids[a],ids[b])];if(q){paar[a*n+b]+=NB_KOST*Math.min(1,q/8);hatP=true;}}
    const H=K.filter(q=>q.h),V=K.filter(q=>!jmN(q)),VT=jm?K.filter(q=>jmN(q)):[],ti=Int16Array.from(VT.map(q=>q.i)),tj=Int16Array.from(VT.map(q=>q.j)),hi=Int16Array.from(H.map(q=>q.i)),hj=Int16Array.from(H.map(q=>q.j)),vi=Int16Array.from(V.map(q=>q.i)),vj=Int16Array.from(V.map(q=>q.j)),ra=Int16Array.from(re.map(r=>r.a)),rb=Int16Array.from(re.map(r=>r.b)),rt=re.map(r=>r.t);
    const k=(pos,occ)=>{let s=0;for(let i=0;i<ra.length;i++){const a=pos[ra[i]],b=pos[rb[i]];if(a>=0&&b>=0)s+=rt[i][a*N+b];}
      if(hat)for(let i=0;i<n;i++)if(pos[i]>=0)s+=eigen[i*N+pos[i]];
      if(hatP){for(let i=0;i<hi.length;i++){const a=occ[hi[i]],b=occ[hj[i]];if(a>=0&&b>=0)s+=paar[a*n+b];}if(jm)for(let i=0;i<vi.length;i++){const a=occ[vi[i]],b=occ[vj[i]];if(a>=0&&b>=0)s+=reihe[a*n+b];}for(let i=0;i<ti.length;i++){const a=occ[ti[i]],b=occ[tj[i]];if(a>=0&&b>=0)s+=tischm[a*n+b];}}return s;};
    return schnell={k,ids,ix,n};
  };
  return{p,G,M,Z,NT,A,E,K,kosten,gruende,warum,wo,kern};
}
const sitzIx=(p,seats)=>{const o={};p.desks.forEach((d,i)=>{if(seats[d.id])o[seats[d.id]]=i;});return o;};
function konflikte(c,p,seats){p=ohneS(p);const Z=zone(p),ix=sitzIx(p,seats);return aktivRels(c).filter(r=>!istGut(r.t)&&r.a in ix&&r.b in ix&&Z[ix[r.a]][ix[r.b]]>0);}
function gutDabei(c,p,seats,l=aktivRels(c).filter(r=>r.t==='gut')){p=ohneS(p);const M=naehe(p),ix=sitzIx(p,seats),g=l.filter(r=>r.a in ix&&r.b in ix);return[g.filter(r=>M[ix[r.a]][ix[r.b]]>.7).length,g.length];}
/* Stellen, an denen es nicht passt: abwechselnd = zwei Jungen oder zwei Mädchen nebeneinander, getrennt = Junge neben Mädchen oder am selben Tisch gegenüber */
function jmPaare(c,p,seats,neben=true){if(!c.jm)return[];p=ohneS(p);const ko=koppelVon(c),g=i=>{const s=stu(seats[p.desks[i].id],c);return s&&s.g||'';};const nah=jmNah(c,tischNr(p));return nebenan(p).filter(q=>nah(q)===neben&&jmFalsch(c,g(q.i),g(q.j))).map(q=>[seats[p.desks[q.i].id],seats[p.desks[q.j].id]]).filter(([a,b])=>!(ko[a]&&ko[a][b]));}
/* Wie viele Stellen bleiben mindestens übrig? Genau ausgerechnet aus der Zahl der Jungen und Mädchen und den Tischgruppen. null = zu groß zum Rechnen */
let jmC={k:'',v:null};
function jmMindest(c,p0){
  c=raumKl(c);
  if(jmGetrennt(c))return 0;
  const p={...p0,desks:fest(p0).filter(d=>!istZu(d,p0))},N=p.desks.length,m=c.students.filter(s=>s.g==='m').length,w=c.students.filter(s=>s.g==='w').length,key=[m,w,N,p.dw,p.dh,p.desks.map(d=>Math.round(d.x)+','+Math.round(d.y)+','+Math.round(d.r)).join()].join('/');if(jmC.k===key)return jmC.v;
  const K=nebenan(p).filter(q=>q.h),teil=[...Array(N).keys()],find=i=>teil[i]===i?i:teil[i]=find(teil[i]);for(const q of K)teil[find(q.i)]=find(q.j);
  const T={};for(let i=0;i<N;i++)(T[find(i)]=T[find(i)]||[]).push(i);let dp=new Map([[0,0]]),v=null;const offen=N-m-w;
  if(m+w<=N&&Object.values(T).every(t=>t.length<=(offen?10:16))){
    const merk={};
    for(const t of Object.values(T)){const ix=new Map(t.map((x,i)=>[x,i])),E=K.filter(q=>ix.has(q.i)).map(q=>[ix.get(q.i),ix.get(q.j)]),sig=t.length+':'+E.join(';');let tab=merk[sig];
      if(!tab){tab=merk[sig]=new Map();const f=Array(t.length).fill(0),nb=t.map((_,i)=>E.filter(e=>Math.max(...e)===i).map(e=>Math.min(...e)));const geh=(i,a,b,k)=>{if(i===t.length){const s=a*100+b;if(!tab.has(s)||tab.get(s)>k)tab.set(s,k);return;}for(const x of offen?[1,2,0]:[1,2]){f[i]=x;geh(i+1,a+(x===1),b+(x===2),k+(x?nb[i].filter(j=>f[j]===x).length:0));}};geh(0,0,0,0);}
      const n=new Map();for(const[s,k]of dp)for(const[u,l]of tab){const a=Math.floor(s/100)+Math.floor(u/100),b=s%100+u%100;if(a>m||b>w)continue;const z=a*100+b;if(!n.has(z)||n.get(z)>k+l)n.set(z,k+l);}dp=n;}
    v=dp.has(m*100+w)?dp.get(m*100+w):null;
  }
  jmC={k:key,v};return v;
}
function bedOffen(c,p,seats){p=ohneS(p);const E=lagen(p),o=[];p.desks.forEach((d,i)=>{const s=stu(seats[d.id],c);if(s)for(const f of bedFehler(s,E[i]))o.push([s.id,f[0]]);});return o;}
/* Wer sitzt direkt daneben? Für Protokoll und Elterngespräch */
function nachbarn(c,p,seats,sid){p=ohneS(p);const j=p.desks.findIndex(d=>seats[d.id]===sid);if(j<0)return[];return nebenan(p).filter(q=>q.h&&(q.i===j||q.j===j)).map(q=>seats[p.desks[q.i===j?q.j:q.i].id]).filter(Boolean);}
/* F, start: Zusatzwunsch für ausgewählte Schüler, Züge zählen dann ab der Sitzordnung „start“ */
function loese(c,p0,{zug,misch,n,fern,R=regelwerk(c,p0,fern!==false,undefined,c.neuNb===false?null:nbZahlen(c,true)),F,start:von}){
  c=raumKl(c);const p=R.p,D=p.desks.length,sperr=new Set(p.desks.map((d,i)=>istZu(d,p0)?i:-1).filter(i=>i>=0)),platz=Array(D+Math.max(0,c.students.length-D+sperr.size)).fill(null),start={};n=n||(c.jm?20000:12000);
  p.desks.forEach((d,i)=>{const s=p0.seats[d.id];if(s&&stu(s,c)){platz[i]=s;start[s]=i;}});
  const ohne=c.students.map(s=>s.id).filter(s=>!(s in start));
  const vorn=[...platz.keys()].filter(i=>i<D).sort((a,b)=>p.desks[b].y-p.desks[a].y||p.desks[a].x-p.desks[b].x);
  for(const s of ohne){let i=vorn.find(k=>!platz[k]&&!sperr.has(k));if(i===undefined)i=platz.findIndex((x,k)=>x===null&&k>=D);platz[i]=s;}
  const zu=new Set([...fixListe(p0).map(s=>start[s]),...sperr]),offen=[...platz.keys()].filter(i=>!zu.has(i));
  if(misch)for(let i=offen.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[platz[offen[i]],platz[offen[j]]]=[platz[offen[j]],platz[offen[i]]];}
  /* Zwei Seiten: gleich zu Beginn alle auf ihre Hälfte setzen, sonst bliebe die Suche an halb gemischten Tischen hängen */
  if(jmSeiten(c)&&!F){const T_=jmSeite(c,p,p0),ord=[...Array(D).keys()].filter(i=>!sperr.has(i)).sort((a,b)=>T_.t[a]-T_.t[b]||a-b),auf=new Set(offen);
    for(const g of['w','m']){const n_=c.students.filter(s=>s.g===g).length,Z_=(g==='w')===(T_.o>0)?ord.slice(0,n_):ord.slice(-n_),da=new Set(Z_),ist=i=>platz[i]&&stu(platz[i],c).g===g;
      const frei_=Z_.filter(i=>auf.has(i)&&!ist(i));for(const i of offen)if(ist(i)&&!da.has(i)&&frei_.length){const j=frei_.shift();[platz[i],platz[j]]=[platz[j],platz[i]];}}}
  const sitz={};platz.forEach((s,i)=>{if(s)sitz[s]=i<D?i:-1;});
  const vonwo=von||start,kosten=()=>{let k=R.kosten(sitz);if(F)k+=F(sitz);for(const s in sitz){if(sitz[s]<0)k+=5000;else if(s in vonwo&&sitz[s]!==vonwo[s])k+=zug;}return k;};
  const tausch=(i,j)=>{[platz[i],platz[j]]=[platz[j],platz[i]];if(platz[i])sitz[platz[i]]=i<D?i:-1;if(platz[j])sitz[platz[j]]=j<D?j:-1;};
  const N=offen.length;
  if(!F&&N>1){ // schneller Weg mit Zahlen
    const Q=R.kern(),m=Q.n,occ=Int16Array.from(platz.map(s=>s?Q.ix[s]:-1)),pos=new Int16Array(m).fill(-1),soll=new Int16Array(m).fill(-2),off=Int16Array.from(offen),geb=c.jm?c.students.map(s=>s.g==='m'?1:s.g==='w'?2:0):null;occ.forEach((s,i)=>{if(s>=0)pos[s]=i<D?i:-1;});for(const s in vonwo)if(s in Q.ix)soll[Q.ix[s]]=vonwo[s];
    const voll=()=>{let k=Q.k(pos,occ);for(let s=0;s<m;s++){if(pos[s]<0)k+=5000;else if(soll[s]!==-2&&pos[s]!==soll[s])k+=zug;}return k;};
    const dreh=(i,j)=>{const a=occ[i],b=occ[j];occ[i]=b;occ[j]=a;if(b>=0)pos[b]=i<D?i:-1;if(a>=0)pos[a]=j<D?j:-1;};
    const frei=new Set(offen),PA=aktivRels(c).filter(r=>r.t==='paar'&&r.a in Q.ix&&r.b in Q.ix).map(r=>[Q.ix[r.a],Q.ix[r.b]]),HK=PA.length?R.K.filter(q=>q.h&&frei.has(q.i)&&frei.has(q.j)):[],zuZweit=(x,q,um)=>{const i=pos[x[0]],j=pos[x[1]],u=um?q.j:q.i,v=um?q.i:q.j;if(i<0||j<0||!frei.has(i)||!frei.has(j)||u===i||u===j||v===i||v===j)return null;dreh(i,u);dreh(j,v);return()=>{dreh(j,v);dreh(i,u);};};
    n*=c.jm?5:3;let k=voll(),best=k,bo=occ.slice();const T0=c.jm?260:90;
    for(let t=0;t<n;t++){
      if(HK.length&&t%6===0){const z=zuZweit(PA[Math.random()*PA.length|0],HK[Math.random()*HK.length|0],Math.random()<.5);if(z){const q=voll(),f=1-t/n,T=T0*f*f*f+.01;if(q<=k||Math.random()<Math.exp((k-q)/T)){k=q;if(k<best-1e-9){best=k;bo=occ.slice();}}else z();}continue;}
      const i=off[Math.random()*N|0];let j=off[Math.random()*N|0];if(geb&&t&1&&occ[i]>=0)for(let v=0;v<6&&(j===i||occ[j]<0||geb[occ[j]]!==geb[occ[i]]);v++)j=off[Math.random()*N|0];
      if(i===j||occ[i]<0&&occ[j]<0)continue;dreh(i,j);const q=voll(),f=1-t/n,T=T0*f*f*f+.01;if(q<=k||Math.random()<Math.exp((k-q)/T)){k=q;if(k<best-1e-9){best=k;bo=occ.slice();}}else dreh(i,j);
    }
    /* zum Schluss jeden Tausch einmal der Reihe nach probieren, bis nichts mehr besser wird */
    occ.set(bo);pos.fill(-1);occ.forEach((s,i)=>{if(s>=0)pos[s]=i<D?i:-1;});for(let r=0,bes=true;bes&&r<20;r++){bes=false;for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){const i=off[a],j=off[b];if(occ[i]<0&&occ[j]<0)continue;dreh(i,j);const q=voll();if(q<best-1e-9){best=q;bes=true;}else dreh(i,j);}for(const x of PA)for(const h_ of HK)for(const um of[false,true]){const z=zuZweit(x,h_,um);if(!z)continue;const q=voll();if(q<best-1e-9){best=q;bes=true;}else z();}}
    const seats={};for(let i=0;i<D;i++)if(occ[i]>=0)seats[p.desks[i].id]=Q.ids[occ[i]];return{seats,kosten:best};
  }
  let k=kosten(),best=k,bp=[...platz];const T0=c.jm?150:60;if(N<2)n=0;
  for(let t=0;t<n;t++){
    const i=offen[Math.random()*N|0],j=offen[Math.random()*N|0];if(i===j||!platz[i]&&!platz[j])continue;
    tausch(i,j);const q=kosten(),T=T0*Math.pow(1-t/n,2)+.01;
    if(q<=k||Math.random()<Math.exp((k-q)/T)){k=q;if(k<best-1e-9){best=k;bp=[...platz];}}else tausch(i,j);
  }
  const seats={};for(let i=0;i<D;i++)if(bp[i])seats[p.desks[i].id]=bp[i];
  return{seats,kosten:best};
}
const beste=(c,p,o,m=4)=>{let b=null;const lauf=x=>{const r=loese(c,p,x);if(!b||r.kosten<b.kosten)b=r;};for(let i=0;i<m;i++)lauf(o);if(c.jm&&o.zug<10){const mi=jmMindest(c,p);for(let i=0;i<4&&mi!==null&&jmPaare(c,p,b.seats).length>mi;i++)lauf({...o,n:36000});}return b;};
const hatRegeln=c=>(c=raumKl(c)).rels.length||tischGruppen(c).length||(p=>p&&p.desks.some(d=>d.fb)&&c.students.some(s=>(s.fb||[]).length))(plan())||(c.wuensche||[]).length||c.jm||c.students.some(s=>s.bed&&Object.values(s.bed).some(Boolean))||Object.keys((plan()||{}).tabu||{}).length||Object.keys((plan()||{}).an||{}).length;
function alleSetzen(){const c=raumKl(),p=plan();undoPlan('Alle gesetzt');p.seats=beste(c,p,{zug:Object.keys(p.seats).length?200:0,misch:!Object.keys(p.seats).length&&!!hatRegeln(c)},3).seats;S.dirty=true;save();render();
  const o=c.students.filter(s=>!deskOf(s.id)).length,x=hartePaare(c,p,p.seats)[0];toast(o?'Es fehlen noch '+mehr(o,'Platz','Plätze')+'. Stell mehr Tische auf.':x?'Alle sitzen. '+paarName(x,c)+' ließen sich nicht trennen, schau unter „Plätze vorschlagen“ nach Notlösungen.':'Alle haben einen Platz',true);}
function vorschlagen(){
  const c=cls();
  if(!hatRegeln(c)&&S.mode!=='bez'){return frage('Noch keine Beziehungen eingetragen','Damit die App gute Plätze vorschlagen kann, trag zuerst ein, wer gut und wer nicht gut zusammen klappt.','Beziehungen eintragen','Trotzdem neu mischen').then(j=>{if(j)setMode('bez');else if(j===false){setMode('sitz');rechneVorschlag();}});}
  setMode('sitz');rechnen(rechneVorschlag);
}
/* Erst „Ich rechne …“ zeigen, dann rechnen, sonst wirkt das iPad kurz wie eingefroren */
function rechnen(fn){const b=$('#bar');b.className='';b.replaceChildren(txt(h('b',{},'Ich rechne …')));b.hidden=false;S.ziel=null;setTimeout(()=>{if(!MODS.length)fn();},45);}
/* Bis zu fünf Alternativen. Die erste ist die beste, die anderen brechen keine Regel mehr als sie und unterscheiden sich deutlich voneinander. */
function alternativen(c,p,o,m,k=5){
  c=raumKl(c);
  const t0=performance.now(),erst=beste(c,p,o,m).seats,maß=s=>[hartePaare(c,p,s).length,konflikte(c,p,s).length,paarLage(c,p,s).ab.length,bedOffen(c,p,s).length,tischGruppen(c).filter(g=>(gruppeSitzt(p,s,g)||{ok:true}).ok===false).length,c.jm?jmPaare(c,p,s).length+falscheSeite(c,p,s).length:0,p.desks.filter(d=>s[d.id]&&istTabu(s[d.id],d,p)).length],g=maß(erst),L=[],anders=(a,b)=>Object.keys(b).filter(d=>b[d]!==a[d]).length;
  for(let i=0;i<18&&performance.now()-t0<900;i++){const r=loese(c,p,c.jm&&o.zug<10?{...o,n:36000}:o);if(anders(p.seats,r.seats)&&maß(r.seats).every((x,j)=>x<=g[j]))L.push(r);}
  L.sort((a,b)=>a.kosten-b.kosten);const aus=[erst];for(const D of[6,3])for(const r of L)if(aus.length<k&&aus.every(s=>anders(s,r.seats)>=D))aus.push(r.seats);return aus;
}
function rechneVorschlag(q,hand){
  const c=cls(),p=q||plan(),l=[];
  const mach=(name,o,m)=>{for(const seats of alternativen(c,p,o,m)){const key=JSON.stringify(seats);if(!l.some(x=>JSON.stringify(x.seats)===key))l.push({name,seats});}};
  if(hatRegeln(c)||c.neuNb!==false&&Object.keys(nbZahlen(c)).length){mach('Wenig umsetzen',{zug:16},4);}
  mach('Neu gemischt',{zug:0,misch:true},4);
  /* Geht es ohne „geht gar nicht“ am selben Tisch, zeigt die App nur solche Vorschläge. Sonst fragt sie nach, welche Notlösung denkbar wäre. */
  const off=l.map(x=>hartePaare(c,p,x.seats).length),min=Math.min(...off),gut=l.filter((x,i)=>off[i]===min);S.ziel=null;S.grund=null;
  if(min&&!hand)return notFrage(c,p);S.sug={i:0,list:hand?gut.map(x=>({...x,hand})):gut,neu:rechneVorschlag,grund:''};render();
}
/* ----- Wenn es nicht aufgeht: Notlösungen zeigen und nachfragen ----- */
function hartePaare(c,p0,seats){const p=ohneS(p0),Z=zone(p),ix=sitzIx(p,seats);return aktivRels(c).filter(r=>r.t==='nie'&&r.a in ix&&r.b in ix&&Z[ix[r.a]][ix[r.b]]===3);}
const paarName=(r,c)=>kurz(stu(r.a,c),c)+' und '+kurz(stu(r.b,c),c);
function notloesungen(c,p){
  c=raumKl(c);
  const erst=beste(c,p,{zug:3},3).seats,V0=hartePaare(c,p,erst),nie=aktivRels(c).filter(r=>r.t==='nie'),drin=new Set(V0.flatMap(r=>[r.a,r.b])),L=[],plus=seats=>{const v=hartePaare(c,p,seats);const k=v.map(r=>paarKey(r.a,r.b)).sort().join();if(!L.some(x=>x.k===k))L.push({k,v,seats,zu:regelwerk(c,p).kosten(sitzIx(ohneS(p),seats))});};
  for(let n=-1;n!==drin.size;){n=drin.size;for(const r of nie)if(drin.has(r.a)||drin.has(r.b)){drin.add(r.a);drin.add(r.b);}}
  plus(erst);for(const r of [...V0,...nie.filter(r=>!V0.includes(r)&&drin.has(r.a))].slice(0,8))plus(beste({...c,rels:c.rels.filter(x=>x!==r)},p,{zug:3},2).seats);
  const mi=Math.min(...L.map(x=>x.v.length));return L.filter(x=>x.v.length===mi).sort((a,b)=>a.zu-b.zu).slice(0,4);
}
function notFrage(c,p){
  const L=notloesungen(c,p);if(!L[0].v.length){S.sug={i:0,list:[{name:'Vorschlag',seats:L[0].seats}],neu:rechneVorschlag,grund:''};return render();}
  const q=ohneS(p),G=tischNr(q),fx=fixListe(p).length,wie=(r,s)=>{const ix=sitzIx(q,s);return G[ix[r.a]]===G[ix[r.b]]?'am selben Tisch':'direkt nebeneinander';};render();
  fenster('Es geht nicht ganz auf',()=>[h('p',{},'Nicht alle Paare mit „geht gar nicht“ lassen sich hier trennen. Welche Notlösung wäre noch denkbar?'),
    L.map(x=>h('div',{class:'li not'},h('div',{class:'g'},h('b',{},x.v.map(r=>paarName(r,c)+' '+wie(r,x.seats)).join(', ')),h('small',{},mehr(wechsel(p,x.seats),'Schüler wechselt','Schüler wechseln')+' den Platz.')),h('button',{class:'btn small strong',on:{click:()=>{const s=x;alleZu();S.sug={i:0,list:[{name:'Notlösung',seats:s.seats},...L.filter(y=>y!==s).map((y,i)=>({name:'Andere '+(i+1),seats:y.seats}))],neu:rechneVorschlag,grund:''};render();}}},'Erlauben'))),
    h('p',{class:'leise',style:'margin-top:14px'},'„Erlauben“ zeigt erst die Vorschau, eingetragen wird noch nichts. Sonst hilft ein Tisch mehr'+(fx?' oder ein gelöster fester Platz':'')+', oder du stufst ein Paar auf „lieber nicht“ herunter.'),h('div',{class:'row'},h('button',{class:'btn',on:{click:()=>{alleZu();render();}}},'Nichts davon'))],{w:620});
}
const wechsel=(p,seats)=>fest(p).filter(d=>seats[d.id]&&seats[d.id]!==p.seats[d.id]).length;
function bilanz(c,p,seats){ // in Worten, was an dieser Sitzordnung gut ist und was nicht
  c=raumKl(c);
  const o=[],k=konflikte(c,p,seats),g=gutDabei(c,p,seats),wu=gutDabei(c,p,seats,aktivW(c)),jm=jmPaare(c,p,seats),b=bedOffen(c,p,seats),n=i=>kurz(stu(i,c),c);
  if(aktivRels(c).some(r=>!istGut(r.t))){
    const q=ohneS(p),Z=zone(q),NT=nachbarTische(q),G=tischNr(q),ix=sitzIx(q,seats),da=aktivRels(c).filter(r=>!istGut(r.t)&&r.a in ix&&r.b in ix),hart=k.filter(r=>Z[ix[r.a]][ix[r.b]]===3).sort((a,b)=>(b.t==='nie')-(a.t==='nie')),rest=k.length-hart.length,nt=da.filter(r=>!Z[ix[r.a]][ix[r.b]]&&NT[ix[r.a]][ix[r.b]]).length;
    for(const r of hart.slice(0,3))o.push('Kompromiss: '+n(r.a)+' und '+n(r.b)+' ('+RT[r.t]+') '+(G[ix[r.a]]===G[ix[r.b]]?'am selben Tisch':'direkt nebeneinander'));if(hart.length>3)o.push('dazu '+mehr(hart.length-3,'weiteres Paar','weitere Paare')+' am selben Tisch');
    if(rest)o.push(mehr(rest,'Paar sitzt','Paare sitzen')+' näher als zwei Plätze');if(nt)o.push(mehr(nt,'Paar sitzt','Paare sitzen')+' an Nachbartischen');if(!k.length)o.push('alle, die nicht zusammen sollen, haben mindestens zwei Plätze Abstand');}
  {const q=ohneS(p),A=weite(q),ix=sitzIx(q,seats),l=aktivRels(c).filter(r=>!istGut(r.t)&&r.a in ix&&r.b in ix),f=l.filter(r=>A[ix[r.a]][ix[r.b]]>=FERN_AB).length;if(l.length&&!k.length)if(f)o.push((f===l.length?'alle':f+' von '+l.length)+' davon weit auseinander');}
  {const q=paarLage(c,p,seats);if(q.da.length)o.unshift(q.ab.length?'gekoppelt, aber nicht nebeneinander: '+q.ab.slice(0,3).map(r=>paarName(r,c)).join(', ')+(q.ab.length>3?' und '+(q.ab.length-3)+' weitere':''):q.da.length===1?paarName(q.da[0],c)+' sitzen gekoppelt zusammen':(q.da.length===2?'beide':'alle '+q.da.length)+' gekoppelten Paare sitzen zusammen');}
  {const l=tischGruppen(c).map(x=>gruppeSitzt(p,seats,x)).filter(Boolean);o.push(...l.sort((a,b)=>a.ok-b.ok).map(x=>x.text));}
  if(g[1])o.push(g[0]+' von '+g[1]+' Paaren mit „klappt gut“ zusammen');if(wu[1])o.push(wu[0]+' von '+wu[1]+' Wünschen erfüllt');
  if(jmSeiten(c)){const f=falscheSeite(c,p,seats);o.push(f.length>f.muss?'noch nicht auf ihrer Seite '+(f.length===1?'sitzt ':'sitzen ')+f.slice(0,4).map(n).join(', ')+(f.length>4?' und '+(f.length-4)+' weitere':''):'Mädchen sitzen auf der einen Seite, Jungen auf der anderen');}
  if(jmGetrennt(c))o.push(jm.length?'noch nicht getrennt sitzen '+jm.slice(0,3).map(q=>q.map(n).join(' und ')).join(', ')+(jm.length>3?' und '+mehr(jm.length-3,'weiteres Paar','weitere Paare'):''):'Jungen und Mädchen sitzen überall getrennt');
  else if(c.jm){const mi=jm.length?jmMindest(c,p):0,hi=jm.length?0:jmPaare(c,p,seats,false).length;o.push(jm.length?(mi!==null&&jm.length<=mi?'besser geht es bei '+c.students.filter(s=>s.g==='m').length+' Jungen und '+c.students.filter(s=>s.g==='w').length+' Mädchen nicht: ':'')+'nicht abwechselnd bei '+jm.slice(0,3).map(q=>q.map(n).join(' und ')).join(', ')+(jm.length>3?' und '+mehr(jm.length-3,'weiterem Paar','weiteren Paaren'):''):'Jungen und Mädchen überall abwechselnd'+(hi?', nur hintereinander an '+mehr(hi,'Stelle','Stellen')+' nicht':', auch nach vorn und hinten'));}
  {const v=nbZahlen(c),q=ohneS(p),l=nebenan(q).filter(x=>x.h).map(x=>[seats[q.desks[x.i].id],seats[q.desks[x.j].id]]).filter(x=>x[0]&&x[1]);if(Object.keys(v).length&&l.length)o.push(l.filter(x=>!v[paarKey(...x)]).length+' von '+l.length+' Nachbarn sitzen zum ersten Mal zusammen');}
  {const l=p.desks.filter(d=>seats[d.id]&&istTabu(seats[d.id],d,p)).map(d=>seats[d.id]);if(l.length)o.push(namenL(l,c)+(l.length>1?' sitzen auf gesperrten Plätzen':' sitzt auf einem gesperrten Platz'));}
  {const q=ohneS(p),E=lagen(q),fr=q.desks.map((d,i)=>i).filter(i=>!seats[q.desks[i].id]&&!istZu(q.desks[i],p)),be=q.desks.map((d,i)=>i).filter(i=>seats[q.desks[i].id]);if(fr.length&&be.length){const hi=Math.max(...be.map(i=>E[i].vorn)),v=fr.filter(i=>E[i].vorn<hi-.05).length;o.push(v?mehr(v,'freier Platz liegt','freie Plätze liegen')+' weiter vorne':fr.length===1?'der freie Platz ist hinten':'die freien Plätze sind hinten');}}
  if(b.length)o.push(b.slice(0,3).map(q=>n(q[0])+' '+q[1]).join(', '));
  {const q=ohneS(p),T=tischWunsch(q);for(const k of T.da){const l=c.students.filter(s=>(s.fb||[]).includes(k)),da=l.filter(s=>q.desks.some(d=>d.fb===k&&seats[d.id]===s.id)).length;if(l.length)o.push(da===l.length?'alle mit '+k+' sitzen am Tisch für '+k:da+' von '+l.length+' mit '+k+' sitzen am Tisch für '+k);}}
  return o;
}
const satz=l=>{const t=l.join('; ');return t?t[0].toUpperCase()+t.slice(1)+'.':'';};
function barVorschlag(b,c,p){
  const v=S.sug.list[S.sug.i],w=wechsel(p,v.seats),fo=S.sug.fokus;
  /* Gleiche Art = ein Knopf, dazwischen blättern die Pfeile */
  const X=S.sug,arten=[...new Set(X.list.map(x=>x.name))],hier=X.list.map((x,i)=>i).filter(i=>X.list[i].name===v.name),nr=hier.indexOf(X.i),geh=d=>{X.i=hier[(nr+d+hier.length)%hier.length];(X.stand=X.stand||{})[v.name]=X.i;render();},viele=X.list.length>arten.length,anders_=X.neu?btn('Anders rechnen',()=>rechnen(X.neu)):'';
  if(X.setz&&X.wer){b.append(txt('Tipp den Platz an, auf dem ',h('b',{},kurz(stu(X.wer,c),c)),' sitzen soll. Sitzt dort jemand, tauschen beide.'),btn('Abbrechen',()=>{X.setz=false;render();}));b.hidden=false;return;}
  const hn=Object.keys(v.hand||{});
  const pfl=w?btn('Pfeile',()=>{db.set.pfeile=db.set.pfeile===false;save();render();},'',{ic:'weg',an:db.set.pfeile!==false,label:db.set.pfeile===false?'Pfeile zeigen':'Pfeile ausblenden'}):'';
  b.append(...arten.map(n=>btn(n,()=>{X.i=(X.stand||{})[n]??X.list.findIndex(x=>x.name===n);render();},'',{an:n===v.name})),
    hier.length>1?h('span',{class:'blaett',role:'group','aria-label':'Vorschläge durchblättern'},h('button',{class:'btn','aria-label':'Voriger Vorschlag',on:{click:()=>geh(-1)}},ic('links',22)),h('b',{'aria-live':'polite'},(nr+1)+' von '+hier.length),h('button',{class:'btn','aria-label':'Nächster Vorschlag',on:{click:()=>geh(1)}},ic('pfeil',22))):'',
    h('div',{class:'txt breit'},h('b',{},w?mehr(w,'Schüler wechselt','Schüler wechseln')+' den Platz. ':'Es ändert sich nichts, besser geht es nicht. '),hn.length?h('span',{},'Blau: '+namenL(idSort(hn,c),c)+(hn.length>1?' sitzen':' sitzt')+', wo du willst. '):w?h('span',{class:'leise'},(db.set.pfeile===false?'Antippen zeigt, woher jemand kommt':'Blass steht, wer vorher dort saß. Antippen zeigt einen Weg')+', Ziehen setzt jemanden um. '):'',S.sug.heute?'Nur für diese Stunde. '+(k=>k?mehr(k,'Gruppe bleibt','Gruppen bleiben')+' kleiner als drei. ':'Danach sind es in jeder Gruppe mindestens drei. ')(S.sug.klein(v.seats)):'',fo?fokusText(c,p,v.seats,fo,S.sug.art)+' '+(w>fo.length?'Blau sind deine Gewählten, Gelb rutscht mit. ':''):'',satz([...bilanz(c,p,v.seats),...(fixListe(p).length?['festgehalten bleiben '+namenL(fixListe(p),c)]:[])])),
    X.wer?btn(kurz(stu(X.wer,c),c)+' woanders hin',()=>{X.setz=true;$('#toast').hidden=true;render();},'',{ic:'tausch'}):'',hn.length&&X.neu===rechneVorschlag?btn('Rest anpassen',()=>rechnen(sugRest),'',{ic:'tausch'}):'',
    fo&&S.sug.art!=='neu'&&S.sug.art!=='hand'?btn('Für später merken',()=>{S.sug.merk=!S.sug.merk;render();},'',{an:!!S.sug.merk}):'',X.neu===rechneVorschlag&&S.sugAuf&&(c.gruppen||[]).length?block_('An einen Tisch',...c.gruppen.map(g=>h('button',{class:'btn','aria-pressed':String(!!g.tisch),on:{click:()=>sugGruppe(g)}},h('i',{class:'gpunkt',style:'background:'+GF[g.f]}),g.name))):'',S.sug.neu===rechneVorschlag&&S.sugAuf?btn('Neue Nachbarn',()=>{c.neuNb=c.neuNb===false;save();rechnen(rechneVorschlag);},'',{an:c.neuNb!==false}):'',!viele||S.sugAuf?anders_:'',pfl,btn(S.sugAuf?'Weniger':'Mehr',()=>{S.sugAuf=!S.sugAuf;render();},'',{ic:'mehr',an:!!S.sugAuf}),btn(fo?'Auswahl ändern':'Abbrechen',()=>{S.sug=null;render();}),btn('Übernehmen',()=>sugNehmen(v.seats),'strong',{aus:!w}));
  b.hidden=false;
}
/* ----- Nachbarn-Gedächtnis: jede Stunde weiß, welche Sitzordnung galt. Gleiche Sitzordnungen werden nur einmal gespeichert. ----- */
const paarKey=(a,b)=>a<b?a+'|'+b:b+'|'+a,NB_KOST=11;
function nbMerken(l=aktiv()){
  const c=l&&cls(l.cid),p=l&&db.plans[l.cid+'|'+l.rid];if(!c||!p||!p.desks.length)return;const q=ohneS(p),W=l.heute||p.seats,ist=s=>s&&stu(s,c),o={};q.desks.forEach(d=>{if(ist(W[d.id]))o[W[d.id]]=[Math.round(d.x),Math.round(d.y)];});
  const k=JSON.stringify(Object.keys(o).sort().map(s=>[s,o[s]]));c.nb=c.nb||[];let e=c.nb.find(x=>x.r===l.rid&&x.o&&JSON.stringify(Object.keys(x.o).sort().map(s=>[s,x.o[s]]))===k);
  if(!e){if(!Object.keys(o).length)return;c.nb.push(e={id:uid(),r:l.rid,o,p:nebenan(q).filter(x=>x.h).map(x=>[W[q.desks[x.i].id],W[q.desks[x.j].id]]).filter(x=>ist(x[0])&&ist(x[1])).map(x=>paarKey(...x))});}
  l.nb=e.id;if(c.nb.length>12){const da=new Set(db.lessons.map(x=>x.nb));c.nb=c.nb.filter(x=>da.has(x.id));}
}
/* Stunden nebeneinander je Paar. ohne: gute Paare und Wünsche auslassen, die dürfen ruhig wieder zusammen */
let nbC={k:'',v:{}};
function nbZahlen(c,ohne){
  const ls=db.lessons.filter(l=>l.cid===c.id&&l.nb),k=c.id+ls.length+(ls.length?ls[ls.length-1].id+ls[ls.length-1].nb+ls[ls.length-1].abs.length:'')+(c.nb||[]).length;
  if(nbC.k!==k){const P=Object.fromEntries((c.nb||[]).map(x=>[x.id,x.p])),v={};for(const l of ls){const weg=new Set(l.abs);for(const q of P[l.nb]||[]){const i=q.indexOf('|');if(!weg.has(q.slice(0,i))&&!weg.has(q.slice(i+1)))v[q]=(v[q]||0)+1;}}nbC={k,v};}
  if(!ohne)return nbC.v;const o={...nbC.v};for(const r of alleBez(c))if(istGut(r.t)||r.t==='wunsch')delete o[paarKey(r.a,r.b)];return o;
}
/* Frühere Nachbarn eines Schülers: wie viele Stunden und wie viele Daumen er dabei bekam */
function nbListe(c,sid){
  const P=Object.fromEntries((c.nb||[]).map(x=>[x.id,x.p])),m={};
  for(const l of db.lessons){if(l.cid!==c.id||!l.nb||l.abs.includes(sid))continue;let u=0,d=0;for(const e of l.ev)if(e.s===sid){if(e.k==='u')u++;if(e.k==='d')d++;}
    for(const q of P[l.nb]||[]){const i=q.indexOf('|'),a=q.slice(0,i),b=q.slice(i+1),x=a===sid?b:b===sid?a:null;if(!x||l.abs.includes(x)||!stu(x,c))continue;const y=m[x]=m[x]||{s:x,n:0,u:0,d:0,t:0};y.n++;y.u+=u;y.d+=d;y.t=Math.max(y.t,l.start);}}
  return Object.values(m).sort((a,b)=>b.n-a.n||b.t-a.t);
}
/* ----- Feste Plätze: Wer festgehalten ist, bleibt sitzen, egal was gerade verschoben oder vorgeschlagen wird ----- */
const isFix=(sid,p=plan())=>!!(p&&p.fix&&p.fix.includes(sid)&&deskOf(sid,p));
const fixListe=p=>(p.fix||[]).filter(s=>isFix(s,p));
function schalteFix(ids){
  const p=plan(),l=ids.filter(s=>deskOf(s,p));if(!l.length)return;const alle=l.every(s=>isFix(s,p));undoPlan('Fester Platz');p.fix=alle?(p.fix||[]).filter(s=>!l.includes(s)):[...new Set([...(p.fix||[]),...l])];save();render();
  toast(namenL(l,cls())+(alle?(l.length>1?' können':' kann')+' wieder verschoben werden':(l.length>1?' bleiben':' bleibt')+' jetzt fest auf dem Platz'),true);
}
/* true, wenn sich dieser Platzwechsel verbietet. Sagt auch gleich, warum. */
function gesperrt(...ids){const s=ids.find(x=>x&&isFix(x));if(!s)return false;toast(kurz(stu(s))+' hat einen festen Platz. Zum Lösen antippen und „Platz lösen“ wählen.');return true;}
/* Festgehaltene in einer neuen Sitzordnung wieder auf ihren Platz bringen, der andere bekommt den frei gewordenen */
function haltFest(seats,p,orte=Object.fromEntries(fixListe(p).map(s=>[s,deskOf(s,p).id]))){
  const n={...seats};for(const s in orte){const d=orte[s];if(n[d]===s||!p.desks.some(x=>x.id===d))continue;const o=n[d],e=Object.keys(n).find(k=>n[k]===s);if(e)delete n[e];n[d]=s;if(o){const f=e||(p.desks.find(x=>!x.sonder&&!n[x.id]&&!istZu(x,p))||{}).id;if(f)n[f]=o;}}return n;
}
/* ----- Mehrere auswählen: genau diese Schüler ganz weit auseinander, ganz nah zusammen oder neu verteilen ----- */
function mehrStart(ids=[]){if(S.mode!=='sitz')setMode('sitz');S.ziel=null;S.sug=null;S.grund=null;S.mehr=ids.filter(s=>deskOf(s));S.mehrV=null;S.mehrOrt=null;S.mehrG=null;S.mehrAlle=false;S.auf=false;$('#toast').hidden=true;render();}
function mehrTipp(sid){
  if(S.mehrG)return grpTipp(sid);
  const drin=S.mehr.includes(sid);S.mehr=drin?S.mehr.filter(x=>x!==sid):[...S.mehr,sid];
  if(S.mehrOrt){if(drin)delete S.mehrOrt[sid];else S.mehrOrt[sid]=deskOf(sid).id;if(!S.mehr.length)S.mehrOrt=null;}
  S.mehrV=null;render();if(S.mehrOrt||S.mehrAlle)mehrRechne();
}
/* Einen Markierten auf einen Platz ziehen: er bleibt dort, die anderen Markierten bleiben, wo sie gerade gezeigt werden */
function mehrZiehen(sid,d){
  const p=plan();if(istZu(d,p)){render();return zuHinweis(d);}if(istTabu(sid,d,p)){render();return tabuHinweis(sid,d);}if(gesperrt(sid,p.seats[d.id]))return render();
  if(S.mehrG&&!S.mehr.includes(sid))return render();
  const wo=S.mehrOrt||Object.fromEntries(S.mehr.map(s=>{const z=S.mehrV&&Object.keys(S.mehrV.nach).find(x=>S.mehrV.nach[x]===s);return[s,z||deskOf(s).id];}));
  if(!S.mehr.includes(sid)){S.mehr=[...S.mehr,sid];wo[sid]=deskOf(sid).id;}
  const da=Object.keys(wo).find(s=>s!==sid&&wo[s]===d.id);if(da)wo[da]=wo[sid];wo[sid]=d.id;S.mehrOrt=wo;S.mehrV=null;render();mehrRechne();
}
/* Schon beim Antippen zeigen, wohin die Gewählten kämen. „Übernehmen“ setzt genau diesen Vorschlag. */
function mehrRechne(art){
  if(art){S.mehrArt=art;S.mehrOrt=null;S.mehrV=null;render();}clearTimeout(S.mehrT);const min=S.mehrOrt||S.mehrAlle||S.mehrArt==='neu'?1:2;if(!S.mehr||S.mehr.length<min)return;
  S.mehrT=setTimeout(()=>{if(!S.mehr||S.sug)return;const v=mehrPlan();if(v){S.mehrV=v;render();}},40);
}
/* Zwei Schritte: 1. nur die Gewählten auf ihre Plätze, 2. alle anderen passend dazu */
function mehrPlan(){
  const c=cls(),p=plan(),hand=!!S.mehrOrt,a=hand?'hand':S.mehr.length<2&&S.mehrArt!=='neu'?'hand':S.mehrArt||'weit',ids=S.mehr.filter(s=>deskOf(s)),bleib=ids.every(s=>isFix(s,p));if(!ids.length||bleib&&!S.mehrAlle)return null;
  let basis;
  if(a==='hand'||bleib){
    basis=clone(p.seats);const wo=S.mehrOrt||{},ort=s=>Object.keys(basis).find(d=>basis[d]===s);
    for(const s of ids){const z=wo[s];if(!z)continue;const v=ort(s),b=basis[z];if(v===z)continue;if(b)basis[v]=b;else delete basis[v];basis[z]=s;}
  }else{const{R,F}=fokusRegeln(c,p,ids,a);basis=besterFokus(c,p,R,ids,F,3,7000).seats;}
  const seats=drumherum(c,p,basis,ids,S.mehrAlle),nach={};for(const d in seats)if(ids.includes(seats[d])&&p.seats[d]!==seats[d])nach[d]=seats[d];
  return{art:a,ids,basis,seats,nach,alle:!!S.mehrAlle,hand};
}
/* Die Gewählten bleiben genau da, wo sie in „seats“ sitzen.
   alle: die ganze übrige Klasse wird neu verteilt. Sonst bewegt sich nur, wer nötig ist, damit nichts kaputtgeht, was vorher gepasst hat. */
function drumherum(c,p,seats,ids,alle){
  const drin=new Set(ids),fix=[...new Set([...(p.fix||[]),...ids])],q={...p,seats,fix};let c2=c,bez=alleBez(c).filter(r=>!(drin.has(r.a)&&drin.has(r.b)));
  if(!alle){
    const V=regelwerk(c,p),ix=sitzIx(V.p,p.seats),passt=r=>{const a=ix[r.a],b=ix[r.b];return a===undefined||b===undefined||(istGut(r.t)||r.t==='wunsch'?V.Z[a][b]===3:!V.Z[a][b]);};
    bez=bez.filter(r=>drin.has(r.a)||drin.has(r.b)||passt(r));c2={...c,gruppen:(c.gruppen||[]).map(g=>g.tisch&&!(gruppeSitzt(p,p.seats,g)||{}).ok?{...g,tisch:false}:g),jm:jmPaare(c,p,p.seats).length?false:c.jm,ohneBlick:true,ohneLeer:true,students:c.students.map(s=>(s.bed||p.an&&p.an[s.id])&&!drin.has(s.id)&&ix[s.id]!==undefined&&bedFehler(s,V.E[ix[s.id]]).length?{...s,bed:null,ohneAn:true}:s)};
  }
  const R=regelwerk(c2,p,true,bez,alle&&c.neuNb!==false?nbZahlen(c,true):null),start=sitzIx(R.p,p.seats);let b=null;for(let i=0;i<3;i++){const x=loese(c2,q,{zug:alle?.6:22,R,start,n:alle?12000:9000});if(!b||x.kosten<b.kosten)b=x;}return b.seats;
}
/* Pfeile vom jetzigen zum vorgeschlagenen Platz */
/* Vorschlag: Alle sitzen schon auf dem neuen Platz. Am alten Platz bleibt der Name blass stehen, ein durchsichtiger Pfeil zeigt den Weg.
   Wer angetippt ist, dessen Weg ist kräftig, die anderen treten zurück. */
function sugMal(w,p,c,seats){
  const vorher=p.seats,alt={},neu={};for(const d of fest(p)){if(vorher[d.id])alt[vorher[d.id]]=d;if(seats[d.id])neu[seats[d.id]]=d;}
  const zug=Object.keys(neu).filter(s=>alt[s]&&alt[s]!==neu[s]&&stu(s,c)),wer=zug.includes(S.sug.wer)?S.sug.wer:null;if(!zug.length)return;
  const farbe=s=>{const x=stu(s,c),an=db.set.gfarbe!==false;return an&&x.g==='m'?'#1f6fe0':an&&x.g==='w'?'#d92f86':'#44525c';},hoehe=d=>quer(d)&&vp(d).r%180?p.dw:p.dh,unten=d=>{const v=vp(d);return{x:v.x,y:v.y+hoehe(d)*.17};},oben=d=>{const v=vp(d);return{x:v.x,y:v.y-hoehe(d)*.12};};
  const pfeil=(s,dick)=>{const a=unten(alt[s]),b=oben(neu[s]),L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,bg=Math.min(60,L*.14),mx=(a.x+b.x)/2-uy*bg,my=(a.y+b.y)/2+ux*bg,wx=b.x-mx,wy=b.y-my,W=Math.hypot(wx,wy)||1,cx=wx/W,cy=wy/W,g=dick*3.4,D=`M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}M${b.x-cx*g-cy*g*.62} ${b.y-cy*g+cx*g*.62}L${b.x} ${b.y}L${b.x-cx*g+cy*g*.62} ${b.y-cy*g-cx*g*.62}`;return`<g opacity="${wer?s===wer?.95:.1:.4}"><path d="${D}" stroke="${farbe(s)}" stroke-width="${dick}"/></g>`;};
  /* Pfeile aus: Nur der Weg des Angetippten bleibt zu sehen */
  const zeigt=db.set.pfeile===false?zug.filter(s=>s===wer):zug;if(!zeigt.length)return;
  w.append(svg(`<svg class="zlin sugpf" width="${WW}" height="${WH}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${zeigt.map(s=>pfeil(s,s===wer?8:5)).join('')}</svg>`));namenOben(w);
  for(const s of zeigt){const q=unten(alt[s]);w.append(h('div',{class:'geist'+(wer?s===wer?' an':' weg':''),style:`left:${q.x}px;top:${q.y}px;--f:${farbe(s)}`,title:kurz(stu(s,c),c)+' saß vorher hier'},kurz(stu(s,c),c)));}
}
function sugTipp(d){
  const x=S.sug,seats=x.list[x.i].seats,vorher=plan().seats,wo=(q,s)=>Object.keys(q).find(k=>q[k]===s),neu=seats[d.id],alt=vorher[d.id],zieht=s=>s&&wo(vorher,s)&&wo(seats,s)&&wo(vorher,s)!==wo(seats,s);
  if(x.setz&&x.wer){const s=x.wer;x.setz=false;return neu===s?render():sugSetzen(s,d);}
  const s=neu||(zieht(alt)?alt:null);x.wer=x.wer===s?null:s;if(x.wer&&!zieht(s))toast(kurz(stu(s))+' bleibt sitzen');render();
}
/* Im Vorschlag selbst jemanden setzen: hand = {Schüler: Platz}. Es gilt erst, wenn der Vorschlag übernommen wird. */
const sugStand=x=>({list:[...x.list],i:x.i,stand:{...(x.stand||{})}});
function sugSetzen(sid,d){
  const c=cls(),p=plan(),x=S.sug,v=x.list[x.i],von=Object.keys(v.seats).find(k=>v.seats[k]===sid),er=v.seats[d.id];if(!von||er===sid)return render();
  if(istZu(d,p)){render();return zuHinweis(d);}if(istTabu(sid,d,p)){render();return toast('Dieser Platz ist für '+kurz(stu(sid))+' gesperrt.');}if(gesperrt(sid,er))return render();
  (x.weg=x.weg||[]).push(sugStand(x));const seats={...v.seats},hand={...(v.hand||{}),[sid]:d.id};if(er){seats[von]=er;delete hand[er];}else delete seats[von];seats[d.id]=sid;
  x.list=x.list.map((y,i)=>i===x.i?{...v,seats,hand}:y);x.wer=null;S.ohneFlug=sid;$('#toast').hidden=true;render();const alt=hartePaare(c,p,v.seats).map(r=>paarKey(r.a,r.b)),n=hartePaare(c,p,seats).find(r=>!alt.includes(paarKey(r.a,r.b))),w=setzWarnung(c,p,v.seats,seats);if(n)toast('Achtung: '+paarName(n,c)+' gehen gar nicht zusammen.');else if(w)toast(w);
}
/* Alle anderen passend zu den selbst Gesetzten neu verteilen */
function sugRest(){
  const p=plan(),x=S.sug,v=x.list[x.i],hand=v.hand,seats={...p.seats};
  for(const sid in hand){const z=hand[sid],von=Object.keys(seats).find(k=>seats[k]===sid),er=seats[z];if(er===sid)continue;if(von){if(er)seats[von]=er;else delete seats[von];}seats[z]=sid;}
  rechneVorschlag({...p,seats,fix:[...new Set([...(p.fix||[]),...Object.keys(hand)])]},hand);
  if(S.sug!==x){S.sug.weg=[...(x.weg||[]),sugStand(x)];const i=S.sug.list.findIndex(y=>y.name===v.name);if(i>0)S.sug.i=i;render();}
}
/* Schalter je Gruppe direkt im Vorschlag: umlegen und gleich neu rechnen */
function sugGruppe(g){g.tisch=!g.tisch;if(!g.tisch)delete g.tisch;save();const x=S.sug;rechnen(Object.keys(x.list[x.i].hand||{}).length?sugRest:rechneVorschlag);}
function mehrPfeile(p){
  let o='';for(const id in S.mehrV.nach){const v=deskOf(S.mehrV.nach[id],p),z=p.desks.find(d=>d.id===id);if(!v||!z)continue;const a=vp(v),b=vp(z),L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,bg=Math.min(50,L*.14),ex=b.x-ux*p.dw*.42,ey=b.y-uy*p.dh*.42,mx=(a.x+b.x)/2-uy*bg,my=(a.y+b.y)/2+ux*bg,wx=ex-mx,wy=ey-my,W=Math.hypot(wx,wy)||1,cx=wx/W,cy=wy/W,d=`M${a.x} ${a.y}Q${mx} ${my} ${ex} ${ey}`,s=`M${ex-cx*20-cy*12} ${ey-cy*20+cx*12}L${ex} ${ey}L${ex-cx*20+cy*12} ${ey-cy*20-cx*12}`;
    o+=`<path d="${d}" stroke="#fff" stroke-width="9" opacity=".7"/><path d="${d}${s}" stroke="var(--fokus,#2b6fd0)" stroke-width="4.5" stroke-linejoin="round"/>`;}
  return svg(`<svg class="zlin mehrpf" width="${WW}" height="${WH}" fill="none" stroke-linecap="round">${o}</svg>`);
}
/* Wie gut ist die gewünschte Lage erfüllt? Zählt viel mehr als Freundschaften und Wünsche, aber weniger als „nie zusammen“ und Junge/Mädchen */
function fokusKosten(R,ids,art,start){
  const grp=R.p.desks.map(d=>d.g),gross=new Set(grp).size<grp.length;
  return sitz=>{
    if(art==='neu')return ids.reduce((k,s)=>k+(sitz[s]===start[s]?900:0),0);
    let lo=2,hi=0,sum=0,n=0,fremd=0;for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=sitz[ids[i]],b=sitz[ids[j]];if(a<0||b<0)continue;const d=R.A[a][b];lo=Math.min(lo,d);hi=Math.max(hi,d);sum+=d;n++;if(grp[a]!==grp[b])fremd++;}
    if(!n||art==='hand')return 0;return art==='weit'?16000*(1-lo)+900*(1-sum/n):9000*hi+3000*sum/n+(gross?260*fremd:0);
  };
}
/* Nur die Ausgewählten und ihre Tauschpartner bewegen sich, alle anderen bleiben sitzen */
function loeseFokus(c,p0,R,ids,F,n=9000){
  const p=R.p,at=p.desks.map(d=>{const s=p0.seats[d.id];return s&&stu(s,c)?s:null;}),D=at.length,S0=ids.map(s=>at.indexOf(s)),inS=new Set(ids),basis={};c.students.forEach(s=>basis[s.id]=-1);at.forEach((s,i)=>{if(s)basis[s]=i;});
  const zu=new Set([...fixListe(p0).map(s=>at.indexOf(s)),...p.desks.map((d,i)=>istZu(d,p0)?i:-1).filter(i=>i>=0)]),frei0=ids.map((s,i)=>i).filter(i=>!zu.has(S0[i]));if(!frei0.length)n=0;
  let ziel=[...S0],prio=S0.map(()=>Math.random());
  const bau=()=>{const sitz={...basis},Z=new Set(ziel);ids.forEach((s,i)=>sitz[s]=ziel[i]);const frei=S0.map((j,i)=>[j,prio[i]]).filter(x=>!Z.has(x[0])).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);let k=0;for(const j of ziel)if(at[j]&&!inS.has(at[j]))sitz[at[j]]=frei[k++];return sitz;};
  const kosten=q=>{let k=R.kosten(q)+F(q);for(const s in q)if(q[s]!==basis[s])k+=6;return k;};
  let akt=bau(),k=kosten(akt),best=k,b=akt;
  for(let t=0;t<n;t++){
    const z0=ziel,p1=prio,r=Math.random();ziel=[...ziel];prio=[...prio];
    if(r<.7){const i=frei0[Math.random()*frei0.length|0],j=Math.random()*D|0,o=ziel.indexOf(j);if(o===i||zu.has(j)){ziel=z0;prio=p1;continue;}if(o>=0)ziel[o]=ziel[i];ziel[i]=j;}else if(r<.85&&frei0.length>1){const i=frei0[Math.random()*frei0.length|0],j=frei0[Math.random()*frei0.length|0];[ziel[i],ziel[j]]=[ziel[j],ziel[i]];}else prio[Math.random()*prio.length|0]=Math.random();
    const q=bau(),x=kosten(q),T=220*Math.pow(1-t/n,2)+.01;
    if(x<=k||Math.random()<Math.exp((k-x)/T)){k=x;if(k<best-1e-9){best=k;b=q;}}else{ziel=z0;prio=p1;}
  }
  const seats={};for(const s in b)if(b[s]>=0)seats[p.desks[b[s]].id]=s;return{seats,kosten:best};
}
/* Wer mit einem Gewählten gekoppelt ist, darf mitziehen, damit das Paar zusammenbleibt */
const mitZug=(c,ids)=>{const ko=koppelVon(c);return[...new Set([...ids,...ids.flatMap(s=>Object.keys(ko[s]||{}))])].filter(s=>deskOf(s));};
const besterFokus=(c,p,R,ids,F,m,n)=>{let a=null;for(let i=0;i<m;i++){const r=loeseFokus(c,p,R,mitZug(c,ids),F,n);if(!a||r.kosten<a.kosten)a=r;}return a;};
const fokusRegeln=(c,p,ids,art)=>{const drin=new Set(ids),zug=new Set(mitZug(c,ids)),bez=alleBez(c).filter(r=>(zug.has(r.a)||zug.has(r.b))&&!(art!=='neu'&&drin.has(r.a)&&drin.has(r.b))),R=regelwerk(c,p,true,bez),start=sitzIx(R.p,p.seats);return{R,start,F:fokusKosten(R,ids,art,start)};};
function rechneFokus(art,vor){
  if(!vor){if(art!=='hand'){S.mehrArt=art;S.mehrOrt=null;}vor=mehrPlan();if(!vor)return toast('Die Gewählten haben feste Plätze. Löse sie zuerst.');}
  const c=cls(),p=plan(),ids=vor.ids,andere=drumherum(c,p,vor.basis,ids,!vor.alle),l=[{name:'Wenige Wechsel',seats:vor.alle?andere:vor.seats},{name:'Alle drumherum neu',seats:vor.alle?vor.seats:andere}];
  S.sug={i:vor.alle?1:0,list:l,neu:vor.hand?null:()=>{const x=S.sug;rechneFokus(vor.art);S.sug.merk=x&&x.merk;render();},grund:'',fokus:ids,art:vor.art,merk:false};render();
}
const abstaende=(c,p0,seats,ids)=>{const p=ohneS(p0),ix=sitzIx(p,seats),o=[];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const a=p.desks[ix[ids[i]]],b=p.desks[ix[ids[j]]];if(a&&b)o.push({a:ids[i],b:ids[j],d:Math.hypot(a.x-b.x,a.y-b.y),g:a.g===b.g});}return o;};
function fokusText(c,p,seats,ids,art){
  if(art==='neu')return'Alle Gewählten bekommen einen anderen Platz.';if(art==='hand')return'Die Gewählten sitzen da, wo du sie haben willst.';
  const v=abstaende(c,p,p.seats,ids),n=abstaende(c,p,seats,ids),lo=l=>Math.min(...l.map(x=>x.d)),s=wand(room()).s;
  if(art==='weit'){const a=lo(v),b=lo(n),q=b/Math.max(a,1);return s?'Zwischen ihnen liegen danach mindestens '+meter(b,s)+', jetzt sind es '+meter(a,s)+'.':q<1.12?'Weiter auseinander geht es hier nicht.':'Der kleinste Abstand zwischen ihnen wird rund '+(q<1.95?'anderthalb':zahl(Math.round(q)))+'-mal so groß wie jetzt.';}
  const nie=c.rels.filter(r=>!istGut(r.t)&&ids.includes(r.a)&&ids.includes(r.b)),nm=i=>kurz(stu(i,c),c),t=n.every(x=>x.g)?'Sie sitzen danach alle an einem Tisch.':'Sie sitzen danach so nah beieinander, wie es hier geht.';
  return t+nie.slice(0,2).map(r=>' Achtung: '+nm(r.a)+' und '+nm(r.b)+(r.t==='nie'?' gehen eigentlich gar nicht zusammen.':' sollen eigentlich lieber nicht zusammensitzen.')).join('');
}
/* Auf Wunsch gilt die Lage auch für alle späteren Vorschläge: als rote oder grüne Paare unter Beziehungen */
function merkeFokus(ids,art){
  const c=cls(),alt=clone(c.rels),t=art==='weit'?'schlecht':'gut';
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const r=c.rels.find(x=>x.a===ids[i]&&x.b===ids[j]||x.a===ids[j]&&x.b===ids[i]);if(!r)c.rels.push({a:ids[i],b:ids[j],t});else if(r.t!=='nie'&&!(t==='gut'&&r.t==='paar')){r.t=t;delete r.gr;}}
  const u=S.undo[S.undo.length-1];if(u){const f=u.fn;u.fn=()=>{f();c.rels=alt;};}save();
}
/* Vorschlag übernehmen, egal ob aus der Leiste oder aus dem Vergleich */
function sugNehmen(seats){const x=S.sug;if(x.heute)return heuteNehmen(seats);S.mehr=null;uebernehmen(seats,x.fokus||[],x.fokus?'einzeln':'klasse',x.grund);if(x.fokus&&x.merk&&x.art!=='neu'&&x.art!=='hand'){merkeFokus(x.fokus,x.art);render();}}
/* ----- Eine Person umsetzen: passende Plätze zeigen, Vorschau, übernehmen ----- */
function zielZeigen(sid){
  const c=cls();if(S.mode!=='sitz')setMode('sitz');S.grund=null;
  if(isFix(sid)){S.ziel={sid,map:{},wahl:null,fest:true};return render();}
  const{map,at}=tauschKarte(sid,plan());S.ziel={sid,map,wahl:null,von:at};render();
}
/* Was passiert, wenn dieser Schüler mit jemandem tauscht? Grün: Tausch möglich. Gelb: Da hängt eine Verbindung dran. Rot: geht gar nicht. */
function tauschKarte(sid,P0){
  const c=cls();
  const R=regelwerk(c,P0),p=R.p,D=p.desks.length,at=p.desks.map(d=>p.seats[d.id]||null),von=at.indexOf(sid),map={};
  const sitzVon=a=>{const o={};a.forEach((s,i)=>{if(s)o[s]=i;});return o;},leer=at.map((s,i)=>s||istZu(p.desks[i],p)?-1:i).filter(i=>i>=0),jetzt=R.kosten(sitzVon(at));
  for(let j=0;j<D;j++){if(j===von)continue;if(istZu(p.desks[j],p)){map[p.desks[j].id]={art:'zu',text:'gesperrt',k:1e9};continue;}if(istTabu(sid,p.desks[j],p)){map[p.desks[j].id]={art:'zu',text:'gesperrt',k:1e9};continue;}if(at[j]&&isFix(at[j])){map[p.desks[j].id]={art:'fest',text:'fest',k:1e9};continue;}
    const mit=f=>{const a=[...at];f(a);return{a,k:R.kosten(sitzVon(a))+a.reduce((n,x,i)=>n+(x&&x!==at[i]?5:0),0)};},B=at[j];let direkt,kette=null;
    if(!B)direkt=mit(a=>{if(von>=0)a[von]=null;a[j]=sid;});
    else{
      direkt=mit(a=>{if(von>=0)a[von]=B;a[j]=sid;});
      /* Nur wenn der Tauschpartner dadurch schlecht säße, dürfen andere mitrutschen */
      if(von<0||R.gruende(B,von,direkt.a).hart.length){
        const nimm=(o,q,C)=>{if(kette&&o.k>=kette.k||R.gruende(B,q,o.a).hart.length||C&&R.gruende(C,von,o.a).hart.length)return;kette=o;};
        for(const e of leer)nimm(mit(a=>{if(von>=0)a[von]=null;a[j]=sid;a[e]=B;}),e);
        if(von>=0)for(let q=0;q<D;q++){const C=at[q];if(!C||q===j||q===von||isFix(C))continue;nimm(mit(a=>{a[j]=sid;a[q]=B;a[von]=C;}),q,C);}
      }
    }
    const gr=R.gruende(sid,j,(kette||direkt).a),beid=Math.min(direkt.k,kette?kette.k:1e9);
    map[p.desks[j].id]={art:gr.hart.length?'schlecht':'geht',direkt,kette,gr,k:beid-gr.gut.length*40,text:gr.hart.length?gr.hart[0][0]:!B?'frei':kette?kurz(stu(B))+' rutscht':'Tausch'};
  }
  /* Warum passt es? Erst was sich für den Gewählten bessert, dann für den, der dort sitzt. Grün ohne Grund gibt es nicht. */
  p.desks.forEach((d,j)=>{const z=map[d.id];if(!z||!z.direkt)return;const a=(z.kette||z.direkt).a,W=R.warum(sid,at,a),an=at[j]?[[at[j],R.warum(at[j],at,a)]]:[];z.warum=W;z.an=an;z.fuer=W.plus.length||W.bleibt.length&&z.gr.gut.length?1:an.some(x=>x[1].plus.length&&!(x[1].minus[0]&&x[1].minus[0].v>x[1].plus[0].v))?2:0;});
  Object.values(map).filter(z=>z.art==='geht'&&z.fuer&&(z.gr.gut.length||z.k<jetzt-8)).sort((x,y)=>x.k-y.k).slice(0,8).forEach(z=>z.top=true);
  /* Farbe: Verliert jemand dabei eine gute Verbindung oder rückt jemandem zu nah, bleibt der Platz gelb */
  for(const z of Object.values(map))if(z.direkt&&z.art==='geht'&&!z.warum.minus.length&&!z.an.some(x=>x[1].minus.length))z.art='gut';
  for(const z of Object.values(map)){if(!z.direkt)continue;const N=x=>kurz(stu(x[0])),W=z.warum,l=[];
    if(z.art==='schlecht')l.push(z.text);
    else{
      const gu=W.plus.map(x=>x.s),be=z.gr.gut.map(x=>x.split(',')[0].replace(/^(am Tisch mit|nah bei) /,'bei ')).filter(x=>!gu.includes(x)),an=z.an.filter(x=>x[1].plus.length).sort((a,b)=>b[1].plus[0].v-a[1].plus[0].v).map(x=>N(x)+' '+x[1].plus[0].s);
      const ge=[...z.an.filter(x=>x[1].minus.length&&x[1].minus[0].v>=4).map(x=>N(x)+' '+x[1].minus[0].s),...W.minus.map(x=>x.s),...z.an.filter(x=>x[1].minus.length&&x[1].minus[0].v<4).map(x=>N(x)+' '+x[1].minus[0].s)];
      if(z.art==='gut'){l.push(...buendel([...gu,...be]),...an);if(!l.length)l.push(z.text==='Tausch'?'Tausch möglich':z.text);}else if(ge.length)l.push(...buendel(ge).slice(0,1));else if(gu.length||an.length)l.push([...buendel(gu),...an][0]);else l.push(z.text);
    }
    z.texte=l;}
  return{map,at};
}
/* „weit weg von Ben“ und „weit weg von Max“ werden zu einem Schild */
function buendel(l){const o=[];for(const t of l){const m=/^(weit weg von|weiter weg von|weg von|neben|bei|nicht mehr bei|näher an) (.+)$/.exec(t),q=m&&o.find(x=>x[0]===m[1]);if(q)q[1].push(m[2]);else o.push(m?[m[1],[m[2]]]:[t,null]);}return o.map(([a,n])=>n?a+' '+(n.length>1?n.slice(0,-1).join(', ')+' und '+n[n.length-1]:n[0]):a);}
/* Mit wem klappt es, mit wem nicht? Ein Satz für die Leiste */
function bezSatz(sid){
  const c=cls(),n=t=>[...new Set(aktivRels(c).filter(r=>r.t===t&&(r.a===sid||r.b===sid)).map(r=>r.a===sid?r.b:r.a))],k=n('paar'),g=n('gut'),x=n('nie'),s=n('schlecht'),w=aktivW(c).filter(x=>x.a===sid).map(x=>x.b).filter(x=>!g.includes(x)&&!k.includes(x)),l=[];
  if(k.length)l.push('Gekoppelt mit '+namenL(k,c)+'.');if(g.length)l.push('Klappt gut mit '+namenL(g,c)+'.');if(x.length)l.push('Geht gar nicht mit '+namenL(x,c)+'.');if(s.length)l.push('Lieber nicht mit '+namenL(s,c)+'.');if(w.length)l.push('Wünscht sich '+namenL(w,c)+'.');
  return l.length?l.join(' '):c.jm===true?'„Junge/Mädchen“ ist an, Verbindungen zählen gerade nicht.':'Es ist noch nichts darüber eingetragen, mit wem es klappt. Das geht unter „Sitzordnung“, „Beziehung“.';
}
/* Linien der Schüler, um die es gerade geht: Farbe wie bei „Beziehung“, das Schild sagt, wie es an diesem Platz steht */
function zielLinien(p0,c,seats,ids,schild){
  const R=regelwerk(c,p0),p=R.p,ix=sitzIx(p,seats),da=new Set(),S1=[];let o='',m='';
  for(const r of alleBez(c)){
    if(!ids.includes(r.a)&&(!ids.includes(r.b)||r.t==='wunsch'))continue;const i=ix[r.a],j=ix[r.b],k=[r.a,r.b].sort().join();if(i===undefined||j===undefined||da.has(k))continue;da.add(k);
    const a=vp(p.desks[i]),b=vp(p.desks[j]),L=Math.hypot(b.x-a.x,b.y-a.y)||1,bg=Math.min(46,L*.16),mx=(a.x+b.x)/2-(b.y-a.y)/L*bg,my=(a.y+b.y)/2+(b.x-a.x)/L*bg*(b.x>=a.x?-1:1),f=LF[r.t],d=`M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}`;
    o+=`<path d="${d}" stroke="#fff" stroke-width="${r.t==='paar'?16:10}" opacity=".7"/><path d="${d}" stroke="${f}" stroke-width="${r.t==='nie'?8:r.t==='paar'?12:5}" ${LD[r.t]||''}/>${r.t==='paar'?linieInnen(d):''}<circle cx="${a.x}" cy="${a.y}" r="7" fill="${f}" stroke="#fff" stroke-width="2"/><circle cx="${b.x}" cy="${b.y}" r="7" fill="${f}" stroke="#fff" stroke-width="2"/>`;
    if(schild){const nett=istGut(r.t)||r.t==='wunsch',g=r.t==='paar'?R.Z[i][j]===3:nett?R.M[i][j]>.7:!R.Z[i][j],t=nett?(g?'zusammen':'getrennt'):g?(R.A[i][j]>=FERN_AB?'weit weg':'getrennt'):'zu nah',B=t.length*9.4+20,q=k=>({x:(1-k)*(1-k)*a.x+2*k*(1-k)*mx+k*k*b.x,y:(1-k)*(1-k)*a.y+2*k*(1-k)*my+k*k*b.y}),frei=e=>!S1.some(z=>Math.abs(z.x-e.x)<(z.B+B)/2+4&&Math.abs(z.y-e.y)<32),{x,y}=q([.5,.38,.62,.28,.72,.2,.8].find(k=>frei(q(k)))||.5);S1.push({x,y,B});
      m+=`<rect x="${x-B/2}" y="${y-14}" width="${B}" height="28" rx="14" fill="${g?'#17703c':nett?'#5b6b74':'#b32f19'}" stroke="#fff" stroke-width="2.5"/><text x="${x}" y="${y+6}" text-anchor="middle" fill="#fff" stroke="none" font-family="Barlow,sans-serif" font-weight="600" font-size="17">${t}</text>`;}
  }
  const bild=(k,x)=>svg(`<svg class="zlin ${k}" width="${WW}" height="${WH}" fill="none" stroke-linecap="round">${x}</svg>`);return{linien:bild(schild?'halb':'zart',o),schilder:bild('vorn',m)};
}
/* Direkt schieben: ohne Vorschau und ohne Frage nach dem Grund, jeder Schritt lässt sich zurücknehmen */
function direktSetzen(sid,d){S.ziel=null;setzeAuf(sid,d);render();}
function zielWahl(d,art){
  if(S.ziel.fest){const s=deskOf(S.ziel.sid)===d?null:plan().seats[d.id];S.ziel=null;return s?zielZeigen(s):render();}
  if(S.ziel.map[d.id]&&S.ziel.map[d.id].art==='zu')return istTabu(S.ziel.sid,d,plan())?tabuHinweis(S.ziel.sid,d):zuHinweis(d);
  if(S.ziel.map[d.id]&&S.ziel.map[d.id].art==='fest')return gesperrt(plan().seats[d.id]);
  if(istZu(d,plan()))return zuHinweis(d);
  if(db.set.direkt&&!art)return direktSetzen(S.ziel.sid,d);
  const p=ohneS(plan()),z=S.ziel.map[d.id];if(!z){S.ziel=null;return render();}
  art=art||(z.kette?'kette':'direkt');const fall=x=>{const wo=i=>S.ziel.von[i],zuege=[],pl={};x.a.forEach((s,i)=>{if(s)pl[p.desks[i].id]=s;if(s&&s!==wo(i))zuege.push([s,wo(i)?'auf den Platz von '+kurz(stu(wo(i))):'auf den freien Platz']);});
    for(const s of S.ziel.von)if(s&&!x.a.includes(s))zuege.push([s,'verliert den Platz']);zuege.sort((a,b)=>(b[0]===S.ziel.sid)-(a[0]===S.ziel.sid));return{plan:pl,zuege};};
  S.ziel.wahl={d,art,vor:S.ziel.von,...fall(z[art]||z.direkt),direkt:z.kette?fall(z.direkt):null,kette:z.kette?fall(z.kette):null,gr:z.gr};
  const R=regelwerk(cls(),plan()),wer=R.p.desks.map(q=>S.ziel.wahl.plan[q.id]||null);S.ziel.wahl.gr=R.gruende(S.ziel.sid,wer.indexOf(S.ziel.sid),wer);S.ziel.wahl.warum=S.ziel.wahl.zuege.map(([s])=>[s,R.warum(s,S.ziel.von,wer)]);render();
}
/* Plätze für einen Schüler sperren: jeder Tipp auf einen Platz schaltet um */
function zielSperren(sid){
  if(S.mode!=='sitz')setMode('sitz');S.grund=null;S.mehr=null;S.sug=null;const map={};for(const id of tabuVon(plan(),sid))map[id]={art:'zu',text:'gesperrt'};
  S.ziel={sid,map,wahl:null,sperr:true};$('#toast').hidden=true;render();
}
/* „Soll sitzen“: ein Knopf zeigt, was gilt, und klappt die Auswahl auf */
const wunschText=sid=>{const p=plan(),s=stu(sid),n=tabuVon(p,sid).length;return[...anKurz(p,anVon(p,sid)),...Object.keys(BEDC).filter(k=>s.bed&&s.bed[k]).map(k=>k==='pult'?mehr(s.bed.pult,'Reihe','Reihen')+' vom Pult':BEDC[k]),...(n?['nicht auf '+mehr(n,'Platz','Plätzen')]:[])].join(', ');};
const pwKnopf=sid=>{if(!S.data)return'';const t=wunschText(sid);return btn('Soll sitzen'+(t?': '+t:' …'),()=>{S.pw=!S.pw;render();},'',{ic:'tipp',an:!!S.pw});};
const pwZeile=sid=>{if(!S.data||!S.pw)return'';const s=stu(sid),n=tabuVon(plan(),sid).length,fn=()=>zielZeigen(sid),T=tischKnoepfe(sid,fn);return h('div',{class:'mehrz'},T.length?block_('An welchem Tisch',...T):'',block_('Wo im Raum',...wunschArten(s).map(k=>btn(BEDK[k],()=>{setBed(s,k);fn();tuerFehlt(s,k);},'',{an:!!(s.bed&&s.bed[k])})),pultWahl(s)?btn(pultText(s),()=>pultWeiter(s,fn),'',{an:!!(s.bed&&s.bed.pult)}):''),block_('Hier nicht',btn('Plätze sperren'+(n?' ('+n+')':''),()=>zielSperren(sid),'',{ic:'schloss',an:n?true:undefined})));};
function barZiel(b,c,p){
  const n=kurz(stu(S.ziel.sid)),w=S.ziel.wahl;
  const halt=btn(isFix(S.ziel.sid)?'Platz lösen':'Platz festhalten',()=>{const s=S.ziel.sid;S.ziel=null;schalteFix([s]);},S.ziel.fest?'strong':'',{ic:'schloss',aus:!deskOf(S.ziel.sid)});
  if(S.ziel.sperr){const s=S.ziel.sid,l=tabuVon(p,s);b.append(txt('Tipp alle Plätze an, auf denen ',h('b',{},n),' nicht sitzen soll. ',h('b',{},l.length?mehr(l.length,'Platz ist','Plätze sind')+' gesperrt.':'Noch ist keiner gesperrt.')),btn('Alle freigeben',()=>{tabuSetzen(s,[]);zielSperren(s);},'',{aus:!l.length}),btn('Fertig',()=>zielZeigen(s),'strong'));return;}
  if(S.ziel.fest){b.append(txt(h('b',{},n),' hat hier einen festen Platz und wird nicht verschoben.'),halt,btn('Abbrechen',()=>{S.ziel=null;render();}));return;}
  if(!w&&db.set.direkt){b.append(txt(h('b',{},n),' ist gewählt. '+bezSatz(S.ziel.sid)+' Tipp auf einen Platz, es gilt sofort. Sitzt dort jemand, tauschen beide.'),pwKnopf(S.ziel.sid),halt,btn('Abbrechen',()=>{S.ziel=null;render();}),pwZeile(S.ziel.sid));return;}
  if(!w){b.append(txt(h('b',{},n),' ist gewählt. '+bezSatz(S.ziel.sid)+' Grün heißt: Tausch möglich. Gelb: Da hängt eine Verbindung dran. Rot: Geht gar nicht. Am Platz steht der Grund. Tipp darauf für die Vorschau.'),pwKnopf(S.ziel.sid),halt,btn('Weitere auswählen',()=>mehrStart([S.ziel.sid])),btn('Abbrechen',()=>{S.ziel=null;render();}),pwZeile(S.ziel.sid));return;}
  b.append(h('div',{class:'txt'},h('div',{},h('b',{},'Vorschau: '),w.zuege.map((z,i)=>h('span',{},i?', ':'',h('b',{},kurz(stu(z[0]))),' '+z[1])),'.'),w.warum.map(([s,g])=>h('div',{class:'warum'},h('b',{},kurz(stu(s))+':'),h('div',{},g.plus.map(x=>h('span',{class:'dafuer'},ic('da',18),x.t)),g.minus.map(x=>h('span',{class:'dagegen'},ic('zu',18),x.t)),g.bleibt.map(x=>h('span',{class:'leise'},x)),g.plus.length+g.minus.length+g.bleibt.length?'':h('span',{class:'leise'},'ändert sich nichts Wichtiges'))))),
    w.kette?btn('Nur tauschen',()=>zielWahl(w.d,'direkt'),'',{an:w.art==='direkt'}):'',w.kette?btn('Andere rutschen mit',()=>zielWahl(w.d,'kette'),'',{an:w.art==='kette'}):'',
    '',
    btn('Anderer Platz',()=>{S.ziel.wahl=null;render();}),btn('Übernehmen',()=>uebernehmen(w.plan,[S.ziel.sid],'einzeln',''),'strong'));
}
/* Eine Umsetzung wird erst hier wirklich eingetragen, mit Protokoll und Erinnerung nach zwei Wochen */
function uebernehmen(seats,haupt,art,grund){
  seats=haltFest(seats,plan());const c=cls(),p=plan(),alt=clone(p.seats),ix=q=>{const o={};for(const d in q)o[q[d]]=d;return o;},A=ix(alt),N=ix(seats),zuege=Object.keys(N).filter(s=>A[s]!==N[s]&&A[s]);
  if(istEntwurf(p)){const x=setzWarnung(c,p,alt,seats);undoPlan('Im Entwurf geändert');p.seats=clone(seats);S.ziel=null;S.sug=null;S.dirty=true;save();render();toast(x||'Im Entwurf geändert',true);return;}
  const getrennt=setzWarnung(c,p,alt,seats);haupt=haupt.filter(s=>zuege.includes(s));standMerken(p,true);undoPlan('Umgesetzt');p.seats=clone(seats);
  if(zuege.length){
    const t=+now(),d=now();d.setDate(d.getDate()+14);const e={id:uid(),t,d:today(),rid:db.set.rid,art,haupt:haupt.length?haupt:[],zuege:zuege.map(s=>({s,vor:nachbarn(c,p,alt,s),nach:nachbarn(c,p,seats,s)})),grund:grund||'',pruef:isoOf(d),erg:''};
    c.wechsel=c.wechsel||[];c.wechsel.push(e);const u=S.undo[S.undo.length-1],f=u.fn;u.fn=()=>{f();c.wechsel=c.wechsel.filter(x=>x.id!==e.id);};S.grund=grund?null:e.id;
  }
  S.ziel=null;S.sug=null;S.dirty=true;standMerken(p,true);save();render();
  toast(getrennt||(haupt.length?namenL(haupt,c)+(haupt.length>1?' sitzen':' sitzt')+' jetzt neu':'Neue Sitzordnung übernommen'),true);
}
const GRUND={einzeln:['stört','lässt sich ablenken','eigener Wunsch','sieht oder hört schlecht','soll jemandem helfen'],klasse:['Unruhe in der Klasse','neue Gruppen','Prüfung']};
function barGrund(b,c){
  const e=(c.wechsel||[]).find(x=>x.id===S.grund);if(!e){S.grund=null;return false;}
  const nimm=g=>{e.grund=g;S.grund=null;save();render();toast((g?'Notiert: '+g+'. ':'')+'In zwei Wochen fragt die App, ob es geholfen hat.');};
  b.append(btn('Zurück',undo,'',{ic:'zurueck',aus:!S.undo.length}),h('div',{class:'txt breit'},h('b',{},'Warum umgesetzt? '),e.haupt.length?namenL(e.haupt,c):mehr(e.zuege.length,'Schüler','Schüler')),...GRUND[e.art].map(g=>btn(g,()=>nimm(g))),btn('Anderer Grund',()=>{let v='';fenster('Grund notieren',()=>{const i=h('input',{type:'text','aria-label':'Grund',placeholder:'z. B. nach Gespräch mit den Eltern',on:{input:x=>v=x.target.value.trim()}});return[i,h('div',{class:'row',style:'margin-top:14px'},h('button',{class:'btn strong',on:{click:()=>{zu();if(v)nimm(v);}}},'Notieren'))];},{w:460});}),btn('Umzug zeigen',umzugZeigen,'',{ic:'auge',aus:!umzugJetzt()}),btn('Ohne Grund',()=>nimm(''),'quiet'));
  return true;
}
/* Direkt setzen, ohne Vorschau: nur für Schüler, die noch keinen Platz haben, oder auf leere Plätze im Unterricht */
function setzeAuf(sid,d){
  const p=plan(),von=deskOf(sid),da=p.seats[d.id];if(da===sid||gesperrt(sid,da))return;if(istZu(d,p))return zuHinweis(d);if(istTabu(sid,d,p))return tabuHinweis(sid,d);
  const vor={...p.seats};undoPlan('Platzwechsel');if(von)delete p.seats[von.id];if(da&&von)p.seats[von.id]=da;p.seats[d.id]=sid;S.dirty=true;save();warne(da&&von?kurz(stu(sid))+' und '+kurz(stu(da))+' haben getauscht':kurz(stu(sid))+' sitzt neu',vor);
}
function warne(text,vor){const c=cls(),p=plan(),x=vor?setzWarnung(c,p,vor,p.seats):'',k=konflikte(c,p,p.seats).filter(r=>r.t==='nie')[0];toast(k?'Achtung: '+kurz(stu(k.a))+' und '+kurz(stu(k.b))+' gehen gar nicht zusammen'+(x?'. '+x.replace('Achtung: ',''):''):x||text,true);}
const wText=(e,c)=>e.haupt.length?namenL(e.haupt,c):'die Klasse ('+mehr(e.zuege.length,'Wechsel','Wechsel')+')';
const ERG={ja:'hat geholfen',nein:'hat nicht geholfen'};
function wechselZeile(e,c,sid){
  const z=sid&&e.zuege.find(x=>x.s===sid),n=l=>l&&l.length?'neben '+namenL(l,c):'ohne direkten Nachbarn';
  return h('div',{class:'li'},h('div',{class:'g'},h('b',{},dKurz(e.d)+' '),z?'vorher '+n(z.vor)+', jetzt '+n(z.nach):wText(e,c),h('small',{},(e.grund?'Grund: '+e.grund:'kein Grund notiert')+(e.erg?', '+ERG[e.erg]:''))));
}
/* ----- Junge oder Mädchen ----- */
function gTeil(c,folge,fertig){
  const off=c.students.filter(s=>!s.g).length;return[h('p',{},'Die App erkennt es am Vornamen. Schau bitte kurz drüber und tipp um, was nicht stimmt. '+(off?mehr(off,'Name ist','Namen sind')+' noch offen und '+(off===1?'steht':'stehen')+' ganz oben. Wer offen bleibt, wird beim Abwechseln nicht berücksichtigt.':'Alle sind eingetragen.')),
    h('div',{class:'row',style:'margin:0 0 12px'},h('span',{},'Auf dem Sitzplan farbig zeigen'),[[true,'Ja'],[false,'Nein']].map(([w,t])=>h('button',{class:'btn small','aria-pressed':String((db.set.gfarbe!==false)===w),on:{click:()=>{db.set.gfarbe=w;save();render();neu();}}},t))),
    folge.map(s=>h('div',{class:'li'},h('div',{class:'g'},ganz(s)),['m','w'].map(g=>h('button',{class:'btn small g'+g,'aria-pressed':String(s.g===g),on:{click:()=>{s.g=s.g===g?'':g;delete s.ga;c.gok=true;save();neu();}}},g==='m'?'Junge':'Mädchen')))),
    fertig?h('div',{class:'row',style:'margin-top:18px'},h('button',{class:'btn strong',on:{click:fertig}},'Stimmt so')):null];
}
/* Ohne danach: die Schülerliste. Mit danach: kurze Rückfrage, bevor abwechselnd gesetzt wird */
function mGeschlecht(cid,danach){
  if(!danach)return mKlasse(cid,'jm');const c=cls(cid);erkenneG(c);const folge=sorted(c).sort((a,b)=>!!a.g-!!b.g);
  fenster('Junge oder Mädchen?',()=>gTeil(c,folge,()=>{c.gok=true;save();zu();danach();}),{w:560});
}
function seitenTausch(){const c=cls(),p=plan();if(!p)return;c.jmS=-jmSeite(raumKl(c),ohneS(p),p).o;save();vorschlagen();}
function jmSchalter(art){
  const c=cls(),los=()=>{if(!c.students.some(s=>s.g))return;c.jm=art;delete c.jmS;save();render();const n=jmPaare(c,plan(),plan().seats).length;toast((art==='seiten'?'Bei Vorschlägen kommen Mädchen jetzt auf eine Seite und Jungen auf die andere. Tipp auf „Plätze vorschlagen“.':art===true?'Jungen und Mädchen sitzen jetzt bei Vorschlägen abwechselnd. „Geht gar nicht“ zählt weiter, Verbindungen zählen dabei nicht.':'Jungen und Mädchen sitzen jetzt bei Vorschlägen getrennt. Unter Jungen und unter Mädchen zählen die Beziehungen weiter.')+(n&&art!=='seiten'?' Gerade passt es an '+mehr(n,'Stelle','Stellen')+' nicht.':''));};
  if(c.jm===art){c.jm=false;save();render();toast('Junge/Mädchen ist aus');}else if(!c.gok||c.students.some(s=>s.g===undefined&&!geschlecht(s.vor)))mGeschlecht(c.id,los);else los();
}
const tuerFehlt=(s,k)=>{if(k==='tuer'&&s.bed.tuer&&!waende(room()).some(w=>w.t==='tuer'))toast('Dafür muss die Tür eingezeichnet sein. Das geht unter „Sitzordnung“, „Tische“.');};
function setBed(s,k){const b=s.bed=s.bed||{};b[k]=!b[k];if(b[k]&&k==='hinten'){b.vorn=false;b.pult=0;}if(b[k]&&k==='vorn')b.hinten=false;save();}
/* Zur Wahl steht nur, was hier Sinn hat: „Mitte“ und Reihen vom Pult nur ohne Gruppentische, die Tür nur mit eingezeichneter Tür, „im Blick“ nur, wenn es schon eingetragen ist (das berücksichtigt die App sonst von selbst) */
const mitTischen=()=>{const p=plan();return!!p&&nummern(p).length>1;},wunschArten=s=>['vorn',...(s.bed&&s.bed.mitte||!mitTischen()?['mitte']:[]),'hinten','tafel',...(s.bed&&s.bed.tuer||room()&&waende(room()).some(w=>w.t==='tuer')?['tuer']:[]),...(s.bed&&s.bed.blick?['blick']:[])];
/* Nah am Pult: jeder Tipp geht einen Schritt weiter, höchstens 1, 2, 3 Reihen und wieder aus */
const pultWahl=s=>!!(s.bed&&s.bed.pult)||!mitTischen(),pultText=s=>s.bed&&s.bed.pult?'Höchstens '+mehr(s.bed.pult,'Reihe','Reihen')+' vom Pult':'Nah am Pult',pultWeiter=(s,fn)=>{s.bed=s.bed||{};s.bed.pult=((s.bed.pult||0)+1)%4;if(s.bed.pult)s.bed.hinten=false;save();fn();};
const bedKnoepfe=s=>h('div',{class:'row',style:'gap:8px'},wunschArten(s).map(k=>h('button',{class:'btn small','aria-pressed':String(!!(s.bed&&s.bed[k])),on:{click:()=>{setBed(s,k);neu();tuerFehlt(s,k);}}},BEDK[k])),pultWahl(s)?h('button',{class:'btn small','aria-pressed':String(!!(s.bed&&s.bed.pult)),on:{click:()=>pultWeiter(s,neu)}},pultText(s)):null);
/* ===== Digitale Tafel, Laufwege, Tische zur Tafel ausrichten ===== */
const digiVon=r=>{const W=wand(r);return{x:0,y:0,r:0,...(r.digi||{}),w:W.s?1.8*W.s:200,h:W.s?Math.max(22,.3*W.s):34};};
function digiBild(w,hh){
  const c=stil()==='comic';
  return`<svg width="${w}" height="${hh}" style="overflow:visible" fill="none" stroke-linejoin="round" ${c?'stroke="#1a1a1a" stroke-width="2.600"':''}><path d="M${w*.2} ${hh*.5}v${hh*.75}M${w*.8} ${hh*.5}v${hh*.75}M${w*.12} ${hh*1.25}h${w*.16}M${w*.72} ${hh*1.25}h${w*.16}" stroke="${c?'#1a1a1a':'#5b6b74'}" stroke-width="4" stroke-linecap="round"/>${c?`<path d="${skizze(1,1,w-2,hh-2,'digi')}" fill="#2b4c8c"/>`:`<rect width="${w}" height="${hh}" rx="4" fill="#1c2b33"/>`}<path d="M6 ${c?6:4}H${w-6}" stroke="#7fd1ff" stroke-width="5" stroke-linecap="round"/></svg>`;
}
function malDigi(r){
  $$('#digi').forEach(n=>n.remove());if(!r.digi)return;const q=digiVon(r),v=vp(q),e=h('div',{id:'digi','data-pult':'digi',style:`left:${v.x-q.w/2}px;top:${v.y-q.h/2}px;width:${q.w}px;height:${q.h}px;transform:rotate(${v.r}deg)`},svg(digiBild(q.w,q.h)),h('span',{style:`transform:rotate(${Math.abs(v.r)>95?180:0}deg)`},'Digitaltafel'));
  if(S.mode==='tische'&&S.sel==='digi')e.append(h('div',{class:'ring wahl'}));$('#world').append(e);
}
/* ----- Laufwege: Wie breit ist der engste Durchgang von der Tür (sonst vom Pult) zu jedem Platz? ----- */
function abstandRechteck(x,y,o){if(o.c===undefined){const a=-o.r*Math.PI/180;o.c=Math.cos(a);o.si=Math.sin(a);}const c=o.c,s=o.si,dx=x-o.x,dy=y-o.y,u=Math.abs(dx*c-dy*s)-o.a,v=Math.abs(dx*s+dy*c)-o.b;return u<0?(v<0?Math.max(u,v):v):v<0?u:Math.sqrt(u*u+v*v);}
/* In Rasterplänen ohne Maße sind die Tische viel größer gezeichnet als in echt. Dort wären Laufwege geraten. */
const massstab=(p,r)=>!!wand(r).s||p.dh<=TH+2||!p.cfg&&!p.raster&&p.dh<=TH*1.41;
function ohneMass(richten){
  frage('Dafür braucht die App die echten Maße','In diesem Plan sind die Tische zum Schreiben größer gezeichnet, als sie sind. Miss den Raum und einen Tisch einmal aus, dann stimmen Abstände und Laufwege.','Maße eintragen',richten?'Ohne Maße ausrichten':'Schließen').then(j=>{if(j)mMasse();else if(j===false&&richten)ausrichten();});
}
function wege(p,r=room(),grob){
  const W=wand(r),s=W.s,g=(s?s*.1:13)*(grob?1.5:1),nx=Math.ceil((W.x1-W.x0)/g),ny=Math.ceil((W.y1-W.y0)/g),eng=s?.6*s:42,gut=s?.9*s:64,ob=[],st=s?.42*s:26,sb=s?.42*s:48,tu=waende(r).filter(t=>t.t==='tuer').map(t=>({...wandOrt(t,W),s:t.s}));
  const stuhl=d=>{const{dw,dh}=dm(d,p),a=sitzR(d),[x,y]=rotp(0,-((quer(d)?dw:dh)/2+st/2),a);return{x:d.x+x,y:d.y+y,r:a,a:sb/2,b:st/2};};
  for(const d of p.desks){const{dw,dh}=dm(d,p);ob.push({x:d.x,y:d.y,r:d.r,a:dw/2,b:dh/2});ob.push(stuhl(d));}
  const q=pultVon(r);ob.push({x:q.x,y:q.y,r:q.r,a:q.w/2,b:q.h/2});if(r.digi){const e=digiVon(r);ob.push({x:e.x,y:e.y,r:e.r,a:e.w/2,b:e.h/2+8});}
  for(const o of ob)o.R=Math.hypot(o.a,o.b);
  const frei=new Float32Array(nx*ny),X=i=>W.x0+(i+.5)*g,Y=j=>W.y0+(j+.5)*g;
  const an=(k,x,y)=>{for(const t of tu)if(t.s===k&&Math.abs(k%2?y-t.y:x-t.x)<t.l/2)return true;return false;};
  const deckel=grob?gut*.55:gut*.8; // weiter weg als das muss kein Hindernis genau gemessen werden
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=X(i),y=Y(j);let m=deckel;
    if(y-W.y0<m&&!an(0,x,y))m=y-W.y0;if(W.y1-y<m&&!an(2,x,y))m=W.y1-y;if(x-W.x0<m&&!an(3,x,y))m=x-W.x0;if(W.x1-x<m&&!an(1,x,y))m=W.x1-x;
    frei[j*nx+i]=m;
  }
  for(const o of ob){
    const q=o.R+deckel,i0=Math.max(0,Math.floor((o.x-q-W.x0)/g)),i1=Math.min(nx-1,Math.ceil((o.x+q-W.x0)/g)),j0=Math.max(0,Math.floor((o.y-q-W.y0)/g)),j1=Math.min(ny-1,Math.ceil((o.y+q-W.y0)/g));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*nx+i;if(frei[k]<=0)continue;const m=abstandRechteck(X(i),Y(j),o);if(m<frei[k])frei[k]=m;}
  }
  for(let k=0;k<frei.length;k++)frei[k]*=2;
  /* Tür selbst: davor muss eine Fläche frei bleiben */
  const tief=s?.9*s:70;let tuerFrei=true;const zone=(x,y,t)=>t.s===0?Math.abs(x-t.x)<t.l/2&&y-W.y0<tief:t.s===2?Math.abs(x-t.x)<t.l/2&&W.y1-y<tief:t.s===3?Math.abs(y-t.y)<t.l/2&&x-W.x0<tief:Math.abs(y-t.y)<t.l/2&&W.x1-x<tief;
  for(const t of tu)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(zone(X(i),Y(j),t)&&frei[j*nx+i]<=0)tuerFrei=false;
  /* breitester Weg von der Quelle zu jeder Stelle */
  const B=new Float32Array(nx*ny).fill(-1),H=[],push=(v,k)=>{H.push([v,k]);let i=H.length-1;while(i){const e=(i-1)>>1;if(H[e][0]>=H[i][0])break;[H[e],H[i]]=[H[i],H[e]];i=e;}},pop2=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<H.length&&H[a][0]>H[m][0])m=a;if(b<H.length&&H[b][0]>H[m][0])m=b;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m;}}return t;};
  const quelle=(x,y,rad)=>{let b=-1,bk=-1;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(Math.hypot(X(i)-x,Y(j)-y)<rad&&frei[j*nx+i]>b){b=frei[j*nx+i];bk=j*nx+i;}if(bk>=0&&b>0){B[bk]=b;push(b,bk);}};
  if(tu.length)for(const t of tu)quelle(t.x,t.y,tief);else quelle(q.x,q.y,Math.max(q.w,q.h)*.5+gut);
  while(H.length){const[v,k]=pop2();if(v<B[k])continue;const i=k%nx,j=(k-i)/nx;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,w=j+b;if(u<0||w<0||u>=nx||w>=ny)continue;const n=w*nx+u,z=Math.min(v,frei[n]);if(z>0&&z>B[n]){B[n]=z;push(z,n);}}}
  const breite={},weit=st/2+eng/2+g*1.6;for(const d of p.desks){const o=stuhl(d);let m=0;const w2=weit+sb*.7,i0=Math.max(0,Math.floor((o.x-w2-W.x0)/g)),i1=Math.min(nx-1,Math.ceil((o.x+w2-W.x0)/g)),j0=Math.max(0,Math.floor((o.y-w2-W.y0)/g)),j1=Math.min(ny-1,Math.ceil((o.y+w2-W.y0)/g));for(let j=j0;j<=j1;j++){for(let i=i0;i<=i1;i++){const k=j*nx+i;if(B[k]>m&&abstandRechteck(X(i),Y(j),o)<eng/2+g*1.6)m=B[k];}}breite[d.id]=m;}
  const zu=p.desks.filter(d=>breite[d.id]<eng).map(d=>d.id);
  return{nx,ny,g,B,frei,eng,gut,breite,zu,tuer:tu.length>0,tuerFrei,engste:Math.min(...Object.values(breite)),s,W};
}
function malWege(p,r){
  const e=S.wegeErg&&S.wegeErg.B?S.wegeErg:wege(p,r),cv=document.createElement('canvas');cv.width=e.nx;cv.height=e.ny;const x=cv.getContext('2d'),im=x.createImageData(e.nx,e.ny);
  /* Ein Weg ist so breit wie der Platz um ihn herum: Fläche rund um jede begehbare Stelle einfärben */
  const A=new Uint8Array(e.B.length);for(const[w,grenze]of[[1,e.eng],[2,e.gut]]){const R=Math.floor(grenze/2/e.g);for(let k=0;k<e.B.length;k++)if(e.B[k]>=grenze){const i=k%e.nx,j=(k-i)/e.nx;for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++)if(a*a+b*b<=R*R+1&&i+a>=0&&j+b>=0&&i+a<e.nx&&j+b<e.ny){const q=(j+b)*e.nx+i+a;if(A[q]<w)A[q]=w;}}}
  for(let k=0;k<e.B.length;k++){const c=A[k]===2?[46,164,88,120]:A[k]===1?[255,176,32,140]:e.frei[k]>e.g*1.5?[224,52,27,115]:null;if(c)im.data.set(c,k*4);}
  x.putImageData(im,0,0);const W=e.W,a=vp({x:W.x0,y:W.y0}),b=vp({x:W.x1,y:W.y1});
  cv.id='wege';cv.style.cssText=`left:${Math.min(a.x,b.x)}px;top:${Math.min(a.y,b.y)}px;width:${e.nx*e.g}px;height:${e.ny*e.g}px;${gedreht()?'transform:rotate(180deg)':''}`;$('#world').prepend(cv);return e;
}
const meter=(v,s)=>(v/s).toFixed(2).replace('.',',')+' m';
function wegeText(e){
  const o=[];if(e.tuer&&!e.tuerFrei)o.push('Vor der Tür steht etwas im Weg');
  o.push(e.zu.length?'Zu '+mehr(e.zu.length,'Platz','Plätzen')+(e.tuer?' ist der Weg zur Tür zu eng':' kommst du nicht durch'):(e.tuer?'Von jedem Platz ist der Weg zur Tür frei':'Du kommst zu jedem Platz'));
  if(e.s&&!e.zu.length)o.push('Engste Stelle '+meter(e.engste,e.s));if(!e.tuer)o.push('Zeichne die Tür ein, dann prüft die App auch den Weg nach draußen');return o.join('. ')+'.';
}
function abschliessen(){
  const r=room(),p=plan(),nix=!massstab(p,r),zu=()=>{r.zu=true;S.sel=null;save();setMode('');toast(r.name+' ist abgeschlossen. Kein Tisch verrutscht mehr.');},e=nix?{}:wege(p,r);
  if(e.tuer&&(!e.tuerFrei||e.zu.length)){S.wege=true;render();return frage('Der Weg zur Tür ist nicht frei',(e.tuerFrei?'':'Direkt vor der Tür steht etwas im Weg. ')+(e.zu.length?'Von '+mehr(e.zu.length,'Platz','Plätzen')+' aus ist der Weg zu eng, im Plan rot markiert. ':'')+'Rück die Tische so, dass alle gut hinauskommen.','Tische rücken','Trotzdem abschließen').then(j=>{if(j===false)zu();});}
  zu();
}
/* ----- Ausrichten: möglichst wenige mit dem Rücken zur Tafel, gleichmäßige Abstände, Wege frei ----- */
/* An welcher Tischseite sitzt wer? w: Drehung der Gruppe gegenüber der Tafelrichtung. Wer sonst mit dem Rücken zur Tafel säße,
   bekommt den Stuhl an die freie Außenseite des Tisches. Dann bleibt die Seite zur Tafel leer. */
function sitzSeiten(rel,w,p){
  return rel.map(d=>{if(Math.abs(norm(d.r+w))<=RUECKEN||rel.length<3)return 0;let b=0,bk=RUECKEN+1;
    for(const q of[90,-90]){const[x,y]=rotp(0,-(p.dw/2+14),d.r+q),zu=rel.some(e=>{if(e===d)return false;const[u,v]=rotp(d.x+x-e.x,d.y+y-e.y,-e.r);return Math.abs(u)<p.dw/2&&Math.abs(v)<p.dh/2;}),k=Math.abs(norm(d.r+w+q));if(!zu&&k<bk){b=q;bk=k;}}
    return b;});
}
const sitzLast=(rel,Q,w,rk=10)=>rel.reduce((k,d,i)=>{const a=Math.abs(norm(d.r+Q[i]+w));return k+(a>RUECKEN?rk:a/90);},0);
const rueckenN=(p,B)=>fest(p).filter(d=>blick(d,B)>RUECKEN).length;
function abstandGruppen(a,b,weit){ // Abstand zweier gedrehter Rechtecke entlang der besten Trennachse; weiter als „weit“ wird nicht genau gerechnet
  const dx=b.x-a.x,dy=b.y-a.y;if(weit){const q=weit+(a.R=a.R||Math.hypot(a.a,a.b))+(b.R=b.R||Math.hypot(b.a,b.b));if(dx*dx+dy*dy>q*q)return FERN;}
  const f=(b.r-a.r)*Math.PI/180,C=Math.abs(Math.cos(f)),N=Math.abs(Math.sin(f));let best=-1e9,ax=1,ay=0;
  const pruefe=(ux,uy,r)=>{const d=dx*ux+dy*uy,e=Math.abs(d)-r;if(e>best){best=e;ax=d<0?-ux:ux;ay=d<0?-uy:uy;}};
  let c=Math.cos(a.r*Math.PI/180),n=Math.sin(a.r*Math.PI/180);pruefe(c,n,a.a+b.a*C+b.b*N);pruefe(-n,c,a.b+b.a*N+b.b*C);
  c=Math.cos(b.r*Math.PI/180);n=Math.sin(b.r*Math.PI/180);pruefe(c,n,b.a+a.a*C+a.b*N);pruefe(-n,c,b.b+a.a*N+a.b*C);
  if(best>0)return{d:best,ax,ay};const D=Math.hypot(dx,dy)||1;return{d:best,ax:ax*.7+dx/D*.3,ay:ay*.7+dy/D*.3};
}
const FERN={d:1e6,ax:0,ay:0};
function ausrichtVorschlaege(p0,r,art){
  const p=massstab(p0,r)?p0:{...p0,dh:TH}; // ohne Maße mit normaler Tischgröße rechnen
  const W=wand(r),s=W.s,T=tafelZiel(r,art),phi=Math.round(Math.atan2(T.nx,-T.ny)*180/Math.PI/90)*90,cx=(W.x0+W.x1)/2,cy=(W.y0+W.y1)/2,hin=(x,y)=>{const[a,b]=rotp(x-cx,y-cy,-phi);return{x:a,y:b};},her=(x,y)=>{const[a,b]=rotp(x,y,phi);return{x:a+cx,y:b+cy};};
  const quer=Math.abs(phi)%180===90,bw=quer?W.y1-W.y0:W.x1-W.x0,bt=quer?W.x1-W.x0:W.y1-W.y0,b=hin(T.x,T.y),st=s?.42*s:(stil(r)==='drauf'?30:20),want=s?1.1*s:88;
  /* Gruppen in ihrer eigenen Lage, Platz 1 ungedreht */
  let leer=Math.max(0,fest(p).length-(raumKl()||{students:[]}).students.length); // überzählige Plätze dürfen mit dem Rücken zur Tafel stehen, dort muss niemand sitzen
  const einheit=t=>{
    const m=mitte(t),base=t[0].r,rel=t.map(d=>{const[x,y]=rotp(d.x-m.x,d.y-m.y,-base);return{id:d.id,x,y,r:norm(d.r-base)};}),jetzt=norm(base-phi);
    const kand=[0,90,180,270].map(w=>{const Q=sitzSeiten(rel,w,p),rk=rel.filter((d,i)=>Math.abs(norm(d.r+Q[i]+w))>RUECKEN).length;return{w,Q,rk,k:sitzLast(rel,Q,w,rk<=leer?1.2:10)};}),best=Math.min(...kand.map(k=>k.k)),ziel=kand.filter(k=>k.k<best+.01).sort((a,c)=>Math.abs(norm(a.w-jetzt))-Math.abs(norm(c.w-jetzt)))[0];if(ziel.rk<=leer)leer-=ziel.rk;rel.forEach((d,i)=>d.q=ziel.Q[i]);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
    for(const q of rel)for(const[u,v,z]of[[-p.dw/2,-p.dh/2,0],[p.dw/2,-p.dh/2,0],[-p.dw/2,p.dh/2,0],[p.dw/2,p.dh/2,0],[-(q.q?p.dh:p.dw)/2,-(q.q?p.dw:p.dh)/2-st,q.q],[(q.q?p.dh:p.dw)/2,-(q.q?p.dw:p.dh)/2-st,q.q]]){const[a,c]=rotp(u,v,q.r+z);x0=Math.min(x0,q.x+a);x1=Math.max(x1,q.x+a);y0=Math.min(y0,q.y+c);y1=Math.max(y1,q.y+c);}
    const f=hin(m.x,m.y);
    return{rel,ox:(x0+x1)/2,oy:(y0+y1)/2,a:(x1-x0)/2,b:(y1-y0)/2,rho:ziel.w,n:t.length,cur:f};};
  const gr=[...new Set(fest(p).map(d=>d.g))].map(id=>einheit(p.desks.filter(d=>d.g===id)));
  if(!gr.length)return[];
  /* Viele Einzeltische: zu Zweier- bis Fünferreihen zusammenschieben, sonst reicht der Platz für Gänge nicht */
  const einz=fest(p).filter(d=>p.desks.filter(e=>e.g===d.g).length===1),saetze=[gr];
  if(einz.length>8){const L=einz.map(d=>({d,...hin(d.x,d.y)})).sort((a,c)=>Math.round((c.y-a.y)/(p.dh*.7))||a.x-c.x).map(q=>q.d),luft=s?.01*s:8,viel=gr.filter(g=>g.n>1);
    for(const m of[2,3,4,5]){const l=[...viel];for(let i=0;i<L.length;i+=m)l.push(einheit(L.slice(i,i+m).map((d,k)=>({id:d.id,x:k*(p.dw+luft),y:0,r:0}))));saetze.push(l);}}
  const kiste=g=>{const[u,v]=rotp(g.ox,g.oy,g.th);return{x:g.x+u,y:g.y+v,r:g.th,a:g.a,b:g.b};},aus=q=>{const t=q.r*Math.PI/180,c=Math.abs(Math.cos(t)),n=Math.abs(Math.sin(t));return[q.a*c+q.b*n,q.a*n+q.b*c];};
  /* feste Hindernisse */
  const hind=[],q=pultVon(r),f=(o,luft)=>{const h=hin(o.x,o.y);hind.push({x:h.x,y:h.y,r:norm(o.r-phi),a:o.a,b:o.b,luft});};f({x:q.x,y:q.y,r:q.r,a:q.w/2,b:q.h/2},s?.7*s:46);
  if(r.digi){const e=digiVon(r);f({x:e.x,y:e.y,r:e.r,a:e.w/2,b:e.h/2},s?.9*s:70);}
  /* Vor der Tafel bleibt ein Streifen frei, zum Schreiben und damit niemand direkt davor klebt */
  {const vt=s?1.2*s:80,tb=T.art==='digi'?digiVon(r).w/2:(T.b||150)*.45;if(T.art!=='pult')f({x:T.x+T.nx*vt/2,y:T.y+T.ny*vt/2,r:Math.atan2(T.nx,-T.ny)*180/Math.PI,a:tb,b:vt/2},s?.2*s:14);}
  for(const d of p.desks.filter(d=>d.sonder))f({x:d.x,y:d.y,r:d.r,a:SONDER.dw/2,b:SONDER.dh/2+st},s?.6*s:42);
  const tief=s?.95*s:78;for(const t of waende(r).filter(t=>t.t==='tuer')){const o=wandOrt(t,W),[ix,iy]=t.s===0?[0,1]:t.s===2?[0,-1]:t.s===3?[1,0]:[-1,0];f({x:o.x+ix*tief/2,y:o.y+iy*tief/2,r:t.s%2?90:0,a:o.l/2+6,b:tief/2},s?.25*s:18);}
  const faecher=g=>{const dx=b.x-g.x,dy=Math.max(b.y-g.y,60);return clamp(Math.round(Math.atan2(-dx,dy)*180/Math.PI/5)*5,-40,40);};
  const setze=(liste,modus,rand=s?.12*s:10)=>{
    const zeilen=modus==='gerade'?[...new Set(liste.map(g=>g.zeile))].map(z=>liste.map((g,i)=>g.zeile===z?i:-1).filter(i=>i>=0)):[];
    for(let it=0;it<(liste.length>16?110:220);it++){
      if(modus!=='gerade'&&it%20===0)for(const g of liste)g.th=norm(g.rho+faecher(g));
      const K=liste.map(kiste),F=liste.map(()=>[0,0]),st2=it<200?.42:.5;let bewegt=0;
      for(let i=0;i<K.length;i++){
        for(let j=i+1;j<K.length;j++){const e=abstandGruppen(K[i],K[j],want);if(e.d<want){const v=(want-e.d)*st2*(e.d<0?.6:.3);F[i][0]-=e.ax*v;F[i][1]-=e.ay*v;F[j][0]+=e.ax*v;F[j][1]+=e.ay*v;}}
        for(const o of hind){const e=abstandGruppen(o,K[i],o.luft);if(e.d<o.luft){const v=(o.luft-e.d)*.6;F[i][0]+=e.ax*v;F[i][1]+=e.ay*v;}}
      }
      for(const z of zeilen){const m=z.reduce((a,i)=>a+F[i][1],0)/z.length;for(const i of z)F[i][1]=m;} // gerade Reihen bleiben gerade
      liste.forEach((g,i)=>{g.x+=clamp(F[i][0],-40,40);g.y+=clamp(F[i][1],-40,40);const k=kiste(g),[u,v]=aus(k);const lx=-bw/2+u+rand,rx=bw/2-u-rand,ly=-bt/2+v+rand,ry=bt/2-v-rand;if(k.x<lx)g.x+=lx-k.x;if(k.x>rx)g.x+=rx-k.x;if(k.y<ly)g.y+=ly-k.y;if(k.y>ry)g.y+=ry-k.y;bewegt+=Math.abs(F[i][0])+Math.abs(F[i][1]);});
      for(const z of zeilen){const m=z.reduce((a,i)=>a+kiste(liste[i]).y,0)/z.length;for(const i of z)liste[i].y+=m-kiste(liste[i]).y;}
      if(bewegt<.5)break;
    }
  };
  const note=liste=>{const K=liste.map(kiste);let k=0;for(let i=0;i<K.length;i++){let nah=1e9;for(let j=0;j<K.length;j++)if(i!==j){const d=abstandGruppen(K[i],K[j],want).d;nah=Math.min(nah,d);if(d<0)k+=4000-d*60;}k+=Math.pow(Math.max(0,want-Math.min(nah,want))/want,2)*60;for(const o of hind){const d=abstandGruppen(o,K[i],o.luft).d;if(d<0)k+=5000-d*60;else if(d<o.luft)k+=70*((o.luft-d)/o.luft)**2;}
      for(const q of liste[i].rel){const[u,v]=rotp(q.x,q.y,liste[i].th),x=liste[i].x+u,y=liste[i].y+v,w=blick({x,y,r:q.r+liste[i].th,q:q.q},b);k+=w>RUECKEN?45:Math.max(0,w-45)/9;k+=Math.hypot(x-b.x,(y-b.y))/(bt)*2.2;}}return k;};
  const lage=liste=>liste.flatMap(g=>g.rel.map(q=>{const[u,v]=rotp(q.x,q.y,g.th),h=her(g.x+u,g.y+v);return{id:q.id,x:Math.round(h.x*2)/2,y:Math.round(h.y*2)/2,r:norm(q.r+g.th+phi),q:q.q||0};}));
  const vorn=s?1.75*s:104,oben=Math.min(bt/2-vorn,b.y>bt/2-2.2*vorn?1e9:b.y-vorn);
  const reihe=(ord,z,modus,rand)=>{
    const tot=ord.reduce((a,g)=>a+(g.rho%180?g.b:g.a)*2+want*.5,0),soll=tot/z,R=[[]];let br=0;
    ord.forEach((g,i)=>{const w=(g.rho%180?g.b:g.a)*2+want*.5;if(br>0&&br+w/2>soll&&R.length<z){R.push([]);br=0;}R[R.length-1].push(g);br+=w;});
    const hoehe=R.map(q=>Math.max(...q.map(g=>(g.rho%180?g.a:g.b)*2))),platz=oben+bt/2-12-hoehe.reduce((a,x)=>a+x,0),gy=Math.min(want*1.25,platz/Math.max(1,R.length));let y=oben;
    const l=[];R.forEach((q,i)=>{const w=q.map(g=>(g.rho%180?g.b:g.a)*2),frei=bw-w.reduce((a,x)=>a+x,0),gx=Math.min(want*1.5,frei/(q.length+1));let x=-(w.reduce((a,v)=>a+v,0)+gx*(q.length-1))/2;q.forEach((g,k)=>{const n={...g,zeile:i,th:g.rho,x:x+w[k]/2,y:y-hoehe[i]/2},[u,v]=rotp(n.ox,n.oy,n.th);n.x-=u;n.y-=v;l.push(n);x+=w[k]+gx;});y-=hoehe[i]+gy;});
    setze(l,modus,rand);return l;
  };
  const nachLage=l=>[...l].sort((a,c)=>Math.round((c.cur.y-a.cur.y)/110)||a.cur.x-c.cur.x),nachGr=l=>[...l].sort((a,c)=>a.n-c.n||c.cur.y-a.cur.y),out=[],plus=(name,l)=>{if(l)out.push({name,lage:lage(l),k:note(l)});};
  /* Nachbessern: kleine zufällige Schritte, behalten wird nur, was Wege, Abstände und Blick verbessert */
  let zufall=7+101*(S.ausNr||0);const Z=()=>(zufall=zufall*16807%2147483647)/2147483647,ein=s||150;
  const prüf=(l,k,genau)=>{const n=mitLage(lage(l)),e=wege(n,r,!genau);let x=k+(e.tuerFrei?0:3000);for(const id in e.breite)x+=e.breite[id]<e.eng*(genau?1.01:1.1)?170+60*(1-e.breite[id]/e.eng):e.breite[id]<e.gut?12*(e.gut-e.breite[id])/(e.gut-e.eng):0;return x;};
  const fein=(l0,modus,n,genau)=>{
    /* „gerade“ heißt: jede Reihe auf einer Linie und gleiche Lücken */
    const Zl=l=>[...new Set(l.map(g=>g.zeile))].map(z=>l.filter(g=>g.zeile===z)),linie=l=>{if(modus==='gerade')for(const z of Zl(l)){const y=z.reduce((a,g)=>a+kiste(g).y,0)/z.length;for(const g of z)g.y+=y-kiste(g).y;}return l;},ordnung=l=>{if(modus!=='gerade')return 0;let k=0;for(const z of Zl(l)){if(z.length<3)continue;const K=z.map(kiste).sort((a,b)=>a.x-b.x),lu=K.slice(1).map((q,i)=>q.x-aus(q)[0]-K[i].x-aus(K[i])[0]),m=lu.reduce((a,x)=>a+x,0)/lu.length;for(const x of lu)k+=Math.abs(x-m)/ein*14;}return k;};
    let l=l0,k=prüf(l,note(l)+ordnung(l),genau),bl=l,bk=k;const rand=.1*ein;
    for(let i=0;i<n;i++){
      const m=l.map(g=>({...g})),w=ein*(genau?.18:modus==='nah'?.35*(1-i/n)+.06:.75*(1-i/n)+.08),a=m[Z()*m.length|0],art=Z();
      if(art<.18&&m.length>1&&!genau&&modus!=='nah'){const b2=m[Z()*m.length|0];[a.x,b2.x]=[b2.x,a.x];[a.y,b2.y]=[b2.y,a.y];[a.zeile,b2.zeile]=[b2.zeile,a.zeile];}
      else{const dx=(Z()-.5)*2*w,dy=(Z()-.5)*2*w;if(modus==='gerade'&&art<.6)for(const g of m)g.y+=g.zeile===a.zeile?dy:0;else{a.x+=dx;if(modus!=='gerade')a.y+=dy;}}
      for(const g of m){if(modus!=='gerade')g.th=norm(g.rho+faecher(g));const q=kiste(g),[u,v]=aus(q);g.x+=clamp(q.x,-bw/2+u+rand,bw/2-u-rand)-q.x;g.y+=clamp(q.y,-bt/2+v+rand,bt/2-v-rand)-q.y;}
      linie(m);const no=note(m)+ordnung(m),frist=k-Math.log(Z()+1e-9)*(genau?4:45)*(1-i/n)**2;if(no>=frist)continue;const q=prüf(m,no,genau);if(q<frist){k=q;l=m;if(k<bk){bk=k;bl=l;}}
    }
    return{l:bl,k:bk};
  };
  /* Zum Schluss mit genauem Raster prüfen und, wenn noch ein Platz eng ist, feiner nachschieben */
  const fertig=(l,modus)=>{for(let n=0;n<4;n++){const e=wege(mitLage(lage(l)),r);if(!e.zu.length&&e.tuerFrei)break;l=fein(l,modus,l.length>16?50:120,true).l;}return l;};
  const mitLage=lg=>({...p,desks:p.desks.map(d=>{const n=lg.find(x=>x.id===d.id);return n?{...d,...n}:d;})});
  for(const[name,modus]of[['Zur Tafel gefächert','faecher'],['Gerade aufgestellt','gerade']]){
    const kand=[];for(const G of saetze){const viel=G.length>16;if(viel&&saetze.length>1)continue;for(let z=1;z<=Math.min(G.length,G.length>14?7:5);z++)for(const o of G===gr&&!viel?[nachLage(G),nachGr(G)]:[G===gr?nachLage(G):[...G]])for(const rand of viel||G!==gr?[s?.5*s:20]:[s?.62*s:46,s?.12*s:10]){const l=reihe(o,z,modus,rand);kand.push({l,k:note(l)});}}
    kand.sort((a,c)=>a.k-c.k);
    const gute=kand.slice(0,7).map(q=>({l:q.l,k:prüf(q.l,q.k)})).sort((a,c)=>a.k-c.k).slice(0,2).map(q=>fein(q.l,modus,q.l.length>16?200:700)).sort((a,c)=>a.k-c.k);plus(name,fertig(gute[0].l,modus));
  }
  /* Nah an der jetzigen Aufstellung bleiben: nur drehen und das Nötigste schieben */
  if(gr.length<=16&&!S.ausNeu){let hb=null;for(const rand of[s?.62*s:46,s?.12*s:10]){const hier=gr.map(g=>({...g,th:g.rho,x:g.cur.x,y:g.cur.y}));setze(hier,'faecher',rand);const k=prüf(hier,note(hier));if(!hb||k<hb.k)hb={l:hier,k};}plus('Nur gedreht',fertig(fein(hb.l,'nah',350).l,'nah'));}
  const alle=out.map(o=>{const n=mitLage(o.lage);return{...o,ruecken:rueckenN(n,T),wege:wege(n,r),eng:zuEng(n,r)};}),gut=alle.filter(o=>o.wege.tuerFrei&&!o.wege.zu.length&&!o.eng);
  /* Der Weg zur Tür ist Pflicht: Vorschläge ohne freien Weg fallen weg, sobald es bessere gibt */
  for(const o of alle)o.dh=p.dh;
  const j={name:S.ausNeu?'Einfach aufgereiht':'Wie jetzt',jetzt:true,lage:[],ruecken:rueckenN(p,T),wege:wege(p,r),eng:zuEng(p0,r)},jgut=j.wege.tuerFrei&&!j.wege.zu.length&&!j.eng;
  return[j,...(gut.length||jgut?gut:alle)];
}
function ausFertig(p,neu,n=0){
  save();const o=raumKl().students.filter(s=>!deskOf(s.id,p)).length,zusatz=n?' '+mehr(n,'Schüler ist','Schüler sind')+' auf einen freien Platz mit Blick zur Tafel gerückt.':'';
  if(neu&&o){setMode('sitz');toast('Tische stehen. Zieh jetzt die Namen auf die Plätze oder tipp auf „Alle setzen“.');}else{render();toast((neu?'Tische verteilt.':'Tische ausgerichtet.')+(zusatz||' Du kannst sie noch verschieben.'),true);}
}
/* Neue Tische gleich gut verteilen: erst einfach hinstellen, dann mehrere Aufstellungen zur Auswahl zeigen */
function verteilen(){S.sel=null;S.ausNeu=true;ausrichten();}
function ausrichten(art,nr=0){
  S.ausNr=nr;  toast('Die App probiert verschiedene Aufstellungen aus …');requestAnimationFrame(()=>setTimeout(()=>{$('#toast').hidden=true;rechneAus(art);},30));
}
function rechneAus(art){
  const p=plan(),r=room();if(art)r.ziel=art;S.sel=null;S.wege=false;const T=tafelZiel(r);
  const list=ausrichtVorschlaege(p,r,T.art),j=list[0];if(!j)return toast('Stell zuerst Tische auf');
  const schon=!j.ruecken&&j.wege.tuerFrei&&!j.wege.zu.length&&!j.eng;
  const knapp=list.length>1&&list.slice(1).every(v=>v.wege.zu.length||!v.wege.tuerFrei);
  S.aus={neu:!!S.ausNeu,knapp,i:schon||list.length<2?0:1,ziel:T.art,name:T.name,jetzt:j.ruecken,schon,list};render();
}
/* Plan, wie er gerade gezeigt wird: mit Vorschau beim Ausrichten */
function sichtPlan(p){if(!S.aus||!p)return p;const l=S.aus.list[S.aus.i];return l&&!l.jetzt?{...p,dh:l.dh,desks:p.desks.map(d=>{const n=l.lage.find(x=>x.id===d.id);return n?{...d,...n}:d;})}:p;}
/* Geht es auf? Wie viele Schüler müssten wirklich mit dem Rücken zur Tafel sitzen, wenn überzählige Plätze leer bleiben */
function platzSatz(v,n,A){
  const k=(raumKl()||{students:[]}).students.length,frei=n-v.ruecken;if(!v.ruecken)return h('b',{},'Niemand sitzt mit dem Rücken zur '+A.name);
  if(!k||k>n)return h('b',{},v.ruecken+' von '+n+(v.ruecken===1?' Platz steht':' Plätzen stehen')+' mit dem Rücken zur '+A.name);
  return k<=frei?h('b',{},'Es geht auf: '+k+' Schüler, '+frei+' Plätze mit Blick zur '+A.name+', '+mehr(v.ruecken,'Platz bleibt','Plätze bleiben')+' leer'):h('b',{},'Es geht nicht ganz auf: '+(k-frei)+' von '+k+(k-frei===1?' sitzt':' sitzen')+' mit dem Rücken zur '+A.name);
}
/* Wer mit dem Rücken zur Tafel sitzt, rückt auf den nächsten freien Platz mit Blick zur Tafel */
function vomRuecken(p,B){
  let n=0;const q=fest(p),frei=q.filter(d=>!p.seats[d.id]&&!istZu(d,p)&&blick(d,B)<=RUECKEN);
  for(const d of q){const s=p.seats[d.id];if(!s||!frei.length||blick(d,B)<=RUECKEN||isFix(s,p))continue;frei.sort((a,b)=>Math.hypot(b.x-d.x,b.y-d.y)-Math.hypot(a.x-d.x,a.y-d.y));p.seats[frei.pop().id]=s;delete p.seats[d.id];n++;}
  return n;
}
/* Dreht jemand einen Gruppentisch, schlägt die App die beste Ausrichtung für genau diesen Tisch vor */
function besserDrehen(p,r,g){
  const t=p.desks.filter(d=>d.g===g);if(!t.length||t[0].sonder||t.length>8||p.cfg||p.raster||r.zu)return null;
  const T=tafelZiel(r),m=mitte(t),W=wand(r),and=p.desks.filter(d=>d.g!==g),rel=t.map(d=>({id:d.id,x:d.x-m.x,y:d.y-m.y,r:d.r})),last=(l)=>l.reduce((k,d)=>{const a=blick(d,T);return k+(a>RUECKEN?10:a/90);},0),jetzt=last(t),phi=blickZu(m,T);let best=null;
  for(let w=0;w<360;w+=5){
    const Q=sitzSeiten(rel,w-phi,p),l=rel.map((d,i)=>{const[x,y]=rotp(d.x,d.y,w);return{id:d.id,x:m.x+x,y:m.y+y,r:norm(d.r+w),q:Q[i]};}),k=last(l)+Math.abs(norm(w))*.0015;if(best&&k>=best.k)continue;
    const B=huelle(l,p);if(B.x0<W.x0||B.x1>W.x1||B.y0<W.y0||B.y1>W.y1||l.some(a=>and.some(b=>ueber(a,b,p,6))))continue;best={k,l};
  }
  return best&&jetzt-best.k>.35*Math.min(3,t.length)?{lage:best.l,vor:t.filter(d=>blick(d,T)>RUECKEN).length,nach:best.l.filter(d=>blick(d,T)>RUECKEN).length,name:T.name}:null;
}
const blickZu=(m,T)=>{const dx=T.x-m.x,dy=T.y-m.y;return Math.atan2(-dx,dy)*180/Math.PI;};
 // Drehung, bei der ein Tisch genau zur Tafel schaut
function malDreh(p,z){
  return svg(`<svg class="zlin" width="${WW}" height="${WH}" fill="none">${z.lage.map(d=>{const v=vp(d);return`<g transform="translate(${v.x} ${v.y}) rotate(${v.r})" stroke="#1f6fe0" stroke-width="3.5" opacity=".85"><rect x="${-p.dw/2}" y="${-p.dh/2}" width="${p.dw}" height="${p.dh}" rx="6" fill="#1f6fe0" fill-opacity=".12" stroke-dasharray="11 8"/><rect transform="rotate(${d.q||0})" x="-22" y="${-(quer(d)?p.dw:p.dh)/2-18}" width="44" height="15" rx="7" fill="#1f6fe0" fill-opacity=".6" stroke="none"/></g>`;}).join('')}</svg>`);
}
function drehNehmen(){const p=plan(),z=S.dreh;if(!z)return;undoPlan('Tisch ausgerichtet');for(const x of z.lage)Object.assign(p.desks.find(d=>d.id===x.id),x);S.dreh=null;S.dirty=true;save();render();toast('Tisch ausgerichtet',true);}
function barAusrichten(b,p,r){
  const A=S.aus,v=A.list[A.i],n=fest(p).length,beide=r.digi&&waende(r).some(t=>t.t==='tafel');
  b.append(beide?h('div',{class:'row',style:'gap:6px'},h('span',{style:'font-size:14px'},'Blick zur'),btn('Tafel',()=>ausrichten('tafel'),'',{an:A.ziel==='tafel'}),btn('Digitaltafel',()=>ausrichten('digi'),'',{an:A.ziel==='digi'}),h('i',{class:'trenn'})):'',...A.list.map((x,i)=>btn(x.name,()=>{A.i=i;render();},'',{an:i===A.i})),
    h('div',{class:'txt breit'},platzSatz(v,n,A),(v.jetzt||A.neu?'. ':' (jetzt '+(A.jetzt?mehr(A.jetzt,'Platz','Plätze'):'auch niemand')+'). ')+(v.jetzt&&A.schon?'Deine Tische stehen schon gut. ':v.jetzt&&A.list.length<2?'Eine bessere Aufstellung passt hier nicht hinein. ':'')+(A.knapp&&!v.jetzt?'Der Raum ist für diese Tische zu klein, freie Wege zu allen Plätzen gehen hier nicht. ':v.eng?'Es ist eng, bitte nachschieben. ':'')+wegeText(v.wege)+(v.wege.zu.length||v.ruecken?' Im Plan: '+[v.ruecken?'Orange steht mit dem Rücken zur '+A.name:'',v.wege.zu.length?'Rot ist zu eng':''].filter(Boolean).join(', ')+'.':'')+(v.wege.s?'':' Genaue Abstände gibt es mit echten Maßen.')),
    btn('Anders rechnen',()=>ausrichten(null,(S.ausNr||0)+1)),btn('Abbrechen',()=>{const neu=A.neu;S.aus=null;S.ausNeu=false;if(neu){undo();setMode('');}else render();}),v.jetzt&&!A.neu?'':btn('Übernehmen',()=>{const neu=A.neu;S.ausNeu=false;if(v.jetzt){S.aus=null;return ausFertig(p,neu);}if(!neu){standMerken(p,true);undoPlan('Tische ausgerichtet');}for(const x of v.lage)Object.assign(p.desks.find(d=>d.id===x.id),x);p.dh=v.dh;p.cfg=null;p.raster=false;S.aus=null;S.dirty=true;ausFertig(p,neu,v.ruecken?vomRuecken(p,tafelZiel(r)):0);},'strong'));
}
/* ===== Schüler suchen: Platz leuchtet auf ===== */
const passt=(s,q)=>(vnKlein(s.vor)+' '+vnKlein(s.nach||'')).split(/[\s-]+/).some(t=>t.startsWith(q))||vnKlein(ganz(s)).startsWith(q);
function sucheAuf(){$('#suchfeld').hidden=false;$('#such').classList.add('auf');$('#suchfeld').focus();}
function sucheZu(){S.such='';$('#suchfeld').value='';$('#suchfeld').hidden=true;$('#such').classList.remove('auf');zeigFund();}
function zeigFund(){
  const w=$('#world'),f=$('#fund'),c=cls(),p=plan(),q=vnKlein((S.such||'').trim());$$('.ring.fund').forEach(x=>x.remove());$$('.desk.fund').forEach(x=>x.classList.remove('fund'));
  const an=!!(q&&c&&p);w.classList.toggle('sucht',false);f.hidden=true;f.replaceChildren();if(!q||!c)return[];
  const hier=sorted(c).filter(s=>passt(s,q)),ohne=[],mit=[];
  for(const s of hier){const d=p&&(p.desks.find(x=>x.sonder&&sitzt(x)===s.id)||deskOf(s.id,p)),e=d&&$(`.desk[data-id="${d.id}"]`);if(e){e.classList.add('fund');e.append(h('div',{class:'ring fund'}));mit.push(s);}else ohne.push(s);}
  w.classList.toggle('sucht',mit.length>0);
  const andere=db.classes.filter(k=>k!==c&&!k.alt).flatMap(k=>sorted(k).filter(s=>passt(s,q)).map(s=>[k,s]));
  const z=[...ohne.map(s=>h('button',{on:{click:()=>mSchueler(s.id)}},ganz(s)+(ohneIn(c).includes(s.id)?', in „'+room().name+'“ nicht dabei':', noch ohne Platz'))),...andere.slice(0,6).map(([k,s])=>h('button',{on:{click:()=>{waehle(k.id,null,true);}}},ganz(s)+', '+k.name))];
  if(!hier.length&&!andere.length)z.push(h('p',{},'Niemand gefunden'));if(z.length){f.replaceChildren(...z);f.hidden=false;}
  return mit;
}
function sucheStart(){
  const i=$('#suchfeld');$('#suchknopf').replaceChildren(ic('lupe',20));
  $('#suchknopf').addEventListener('click',()=>$('#such').classList.contains('auf')?sucheZu():sucheAuf());
  i.addEventListener('input',()=>{S.such=i.value;if(U.z>1){zoomWeg();render();}else zeigFund();});
  i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')sucheZu();if(e.key==='Enter'){const m=zeigFund();i.blur();if(m.length===1){const s=m[0].id;sucheZu();mSchueler(s);}}});
}
/* ===== Wer ist länger still? Stunden in Folge, in denen jemand da war und sich nicht gemeldet hat ===== */
function still(c,f=fachJetzt(c)){
  const ls=db.lessons.filter(l=>l.cid===c.id&&stdFach(l,c,f)&&l.ev.some(e=>'+-o'.includes(e.k))).sort((a,b)=>b.start-a.start),o={};
  for(const s of c.students){let n=0;for(const l of ls){if(wegIn(l,s.id))continue;if(l.ev.some(e=>e.s===s.id&&'+-o'.includes(e.k)))break;n++;}o[s.id]=n;}return o;
}
const STILL=3;
/* ===== Verlaufskurve auf der Schülerkarte ===== */
function kurve(c,s,ep,f){
  const ls=lessonsOf(c.id,ep,f);if(ls.length<2)return null;
  let a=0,b=0;const P=ls.map(l=>{const weg=wegIn(l,s.id),ev=l.ev.filter(e=>e.s===s.id),m=ev.reduce((n,e)=>n+(e.k==='+'?1:e.k==='-'||e.k==='H'?-1:0),0),v=ev.reduce((n,e)=>n+(e.k==='u'?1:e.k==='d'?-1:0),0);a+=m;b+=v;return{d:l.d,weg,m,v,a,b};});
  const W=800,H=210,l=34,r=150,o=16,u=30,hi=Math.max(2,...P.map(p=>Math.max(p.a,p.b))),lo=Math.min(-1,...P.map(p=>Math.min(p.a,p.b))),X=i=>l+(W-l-r)*(P.length<2?0:i/(P.length-1)),Y=v=>o+(H-o-u)*(1-(v-lo)/(hi-lo)),schritt=hi-lo>12?5:hi-lo>6?2:1;
  let g='';for(let v=Math.ceil(lo/schritt)*schritt;v<=hi;v+=schritt)g+=`<path d="M${l} ${Y(v)}H${W-r}" stroke="${v===0?'#8a969e':'#e3e9ed'}"/><text x="${l-8}" y="${Y(v)+4.5}" text-anchor="end">${zahl(v)}</text>`;
  const li=(k,f)=>`<path d="M${P.map((p,i)=>X(i).toFixed(1)+' '+Y(p[k]).toFixed(1)).join('L')}" stroke="${f}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>`,e=P[P.length-1];
  let ya=Y(e.a),yb=Y(e.b);if(Math.abs(ya-yb)<22){const m=clamp((ya+yb)/2,o+11,H-u-11),z=e.a>=e.b?-11:11;ya=m+z;yb=m-z;}
  const name=(y,k,f,t)=>`<path d="M${X(P.length-1)+6} ${Y(e[k])}L${W-r+16} ${y}" stroke="${f}"/><circle cx="${X(P.length-1)}" cy="${Y(e[k])}" r="4.500" fill="${f}" stroke="#fff" stroke-width="2"/><text class="nam" x="${W-r+21}" y="${y+5}">${t} ${zahl(e[k])}</text>`;
  const bild=svg(`<svg class="kurve" viewBox="0 0 ${W} ${H}" fill="none" role="img" aria-label="Verlauf: Mitarbeit ${zahl(e.a)}, Verhalten ${zahl(e.b)}">${g}${li('b','#00b894')}${li('a','#257de0')}${name(ya,'a','#257de0','Mitarbeit')}${name(yb,'b','#00b894','Verhalten')}<text x="${l}" y="${H-6}">${dMini(P[0].d)}</text><text x="${W-r}" y="${H-6}" text-anchor="end">${dMini(e.d)}</text><path class="faden" d="" stroke="#8a969e"/></svg>`);
  const sp=(k)=>{const da=P.filter(p=>!p.weg);if(da.length<4)return'';const h2=da.length>>1,x=da.slice(-h2).reduce((n,p)=>n+p[k],0)/h2;return x>.2?'geht bergauf':x<-.2?'geht bergab':'bleibt gleich';},tm=sp('m'),tv=sp('v');
  const std=tm?h('span',{},'Zuletzt: Mitarbeit ',h('b',{},tm),', Verhalten ',h('b',{},tv),'. Tipp in die Kurve für einzelne Stunden.'):h('span',{},'Für einen Trend sind es noch zu wenige Stunden.'),zeile=h('p',{class:'leise',style:'margin:6px 0 10px;min-height:22px'},std);
  const zeig=ev=>{const q=bild.getBoundingClientRect(),x=(ev.clientX-q.left)/q.width*W,i=clamp(Math.round((x-l)/(W-l-r)*(P.length-1)),0,P.length-1),p=P[i];bild.querySelector('.faden').setAttribute('d',`M${X(i)} ${o}V${H-u}`);zeile.replaceChildren(h('b',{},dKurz(p.d)+' '),p.weg?'gefehlt':'Mitarbeit '+(p.m>0?'+':'')+zahl(p.m)+', Verhalten '+(p.v>0?'+':'')+zahl(p.v)+' in dieser Stunde. Stand danach: '+zahl(p.a)+' und '+zahl(p.b)+'.');};
  bild.addEventListener('pointerdown',zeig);bild.addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'||ev.buttons)zeig(ev);});bild.addEventListener('pointerleave',()=>{bild.querySelector('.faden').setAttribute('d','');zeile.replaceChildren(std);});
  return h('div',{},bild,zeile);
}
/* ===== Klasse ins neue Schuljahr übernehmen: gleiche Schüler, leere Zählung ===== */
function neuesJahr(cid){
  const alt=cls(cid);let name=alt.name.replace(/\d+/,n=>+n+1),weg=true;if(name===alt.name)name+=' neu';
  fenster('Ins neue Schuljahr',()=>[h('p',{},'Aus ',h('b',{},alt.name),' wird eine neue Klasse mit denselben Schülern. Mitgenommen werden Namen, Fotos, Beziehungen, Bedürfnisse, Wünsche und die Sitzpläne. Plus, Minus, Hausaufgaben, Verhalten, Noten und Notizen fangen bei null an.'),
    h('div',{style:'margin:14px 0'},feld('Name der neuen Klasse','text',name,v=>{if(v.trim())name=v.trim();})),
    h('div',{class:'row',style:'margin-bottom:8px'},h('span',{},'Die alte Klasse'),h('button',{class:'btn small','aria-pressed':String(weg),on:{click:()=>{weg=true;neu();}}},'wegräumen'),h('button',{class:'btn small','aria-pressed':String(!weg),on:{click:()=>{weg=false;neu();}}},'oben stehen lassen')),
    h('p',{class:'leise'},weg?'Sie verschwindet aus der Leiste oben, mit allen Noten bleibt sie unter Menü, „Frühere Klassen“.':'Beide Klassen stehen dann oben nebeneinander.'),
    h('button',{class:'btn strong',style:'margin-top:12px',on:{click:()=>{const c=macheNeuesJahr(cid,name,weg);MODS.length=0;malFenster();waehle(c.id,db.set.rid,true);toast(c.name+' ist angelegt, alle Zähler stehen auf null');}}},'Neue Klasse anlegen')],{w:600});
}
function macheNeuesJahr(cid,name,weg){
  const a=cls(cid),neu={},c={id:uid(),name,raum:a.raum,fx:clone(a.fx||[]),students:a.students.map(s=>{const n={...clone(s),id:uid()};neu[s.id]=n.id;return n;})},um=l=>(l||[]).filter(r=>neu[r.a]&&neu[r.b]).map(r=>({...r,a:neu[r.a],b:neu[r.b]})),sitze=q=>Object.fromEntries(Object.entries(q||{}).filter(x=>neu[x[1]]).map(([d,s])=>[d,neu[s]]));
  for(const t of['syms','fbs','raeume'])if(a[t])c[t]=clone(a[t]);Object.assign(c,{rels:um(a.rels),wuensche:um(a.wuensche),wechsel:[],gok:a.gok,...(a.tier?{tier:{r:{...a.tier.r},name:a.tier.name,wer:null,hist:[]}}:{}),gruppen:(a.gruppen||[]).map(g=>({...clone(g),m:g.m.map(s=>neu[s]).filter(Boolean),ohne:(g.ohne||[]).map(k=>k.split('|').map(s=>neu[s])).filter(x=>x[0]&&x[1]).map(x=>paarKey(...x))}))});db.classes.splice(db.classes.indexOf(a)+1,0,c);
  for(const k of Object.keys(db.plans)){const[x,r]=k.split('|');if(x!==cid)continue;const p=clone(db.plans[k]);p.seats=sitze(p.seats);p.fix=(p.fix||[]).map(s=>neu[s]).filter(Boolean);for(const k of['tabu','an'])if(p[k])p[k]=Object.fromEntries(Object.entries(p[k]).filter(x=>neu[x[0]]).map(([s,l])=>[neu[s],l]));p.hist=[];delete p.neu;for(const v in p.merk||{})p.merk[v]=sitze(p.merk[v]);db.plans[c.id+'|'+r]=p;}
  for(const s of a.students)if(fotos[s.id]){fotos[neu[s.id]]=fotos[s.id];Store.put('fotos',neu[s.id],fotos[s.id]).catch(()=>{});}
  if(weg){a.alt=true;for(const k in db.tt.cells)if(db.tt.cells[k].c===cid)db.tt.cells[k].c=c.id;}
  S.undo=[];save();return c;
}
function mAlte(){
  fenster('Frühere Klassen',()=>{const l=db.classes.filter(c=>c.alt);return[l.length?null:h('p',{},'Hier liegen Klassen, die du ins neue Schuljahr übernommen hast.'),l.map(c=>h('div',{class:'li'},h('div',{class:'g'},c.name,h('small',{},mehr(c.students.length,'Schüler','Schüler')+', '+mehr(lessonsOf(c.id).length,'Stunde','Stunden'))),h('button',{class:'btn small',on:{click:()=>{alleZu();waehle(c.id,null,true);}}},'Ansehen'),h('button',{class:'btn small',on:{click:()=>{delete c.alt;save();neu();render();}}},'Wieder nach oben')))];},{w:620});
}
/* ===== Netz: alle Beziehungen der Klasse auf einen Blick =====
   Wer mit vielen gut kann, steht in der Mitte. Bei wem noch nichts Gutes eingetragen ist, der steht am Rand. */
function netzKanten(c){
  const ix=Object.fromEntries(c.students.map((s,i)=>[s.id,i])),nah=c.students.map(()=>new Set()),E=[];
  for(const r of c.rels){if(r.gr)continue;const a=ix[r.a],b=ix[r.b];if(a===undefined||b===undefined)continue;E.push([a,b,r.t]);if(istGut(r.t)){nah[a].add(b);nah[b].add(a);}}
  for(const w of c.wuensche||[]){const a=ix[w.a],b=ix[w.b];if(a===undefined||b===undefined)continue;E.push([a,b,'wunsch']);nah[a].add(b);nah[b].add(a);}
  return{E,nah,g:nah.map(s=>s.size)};
}
/* Das Netz ordnet sich selbst: Wer viele grüne Verbindungen hat, rückt in die Mitte, wer keine hat, an den Rand. Rote Paare stoßen sich ab,
   Gruppen stehen beieinander. Aus mehreren Anläufen gewinnt der übersichtlichste. von: von hier aus nur nachrücken */
function netzHuelle(P,ids,r=46){const p=[];for(const i of ids)for(let k=0;k<14;k++){const w=k/14*2*Math.PI;p.push([P[i].x+Math.cos(w)*r,P[i].y+9+Math.sin(w)*(r+3)]);}p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const q=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),l=[],u=[];for(const x of p){while(l.length>1&&q(l[l.length-2],l[l.length-1],x)<=0)l.pop();l.push(x);}for(const x of p.reverse()){while(u.length>1&&q(u[u.length-2],u[u.length-1],x)<=0)u.pop();u.push(x);}return[...l.slice(0,-1),...u.slice(0,-1)];}
const mitteV=(P,l)=>({x:l.reduce((s,i)=>s+P[i].x,0)/l.length,y:l.reduce((s,i)=>s+P[i].y,0)/l.length});
const huelleDrin=(P,a,b)=>{const A=netzHuelle(P,a,50),Q=netzHuelle(P,b,50);return A.some(p=>imVieleck(p[0],p[1],Q))||Q.some(p=>imVieleck(p[0],p[1],A));};
const imVieleck=(x,y,H)=>{let d=false;for(let i=0,j=H.length-1;i<H.length;j=i++){const[a,b]=H[i],[c,e]=H[j];if((b>y)!==(e>y)&&x<(c-a)*(y-b)/(e-b)+a)d=!d;}return d;};
/* Linie so biegen, dass sie an anderen Namen vorbeiläuft */
function bogen(P,a,b,K){ // K: Rand der Zeichenfläche, Linien sollen nicht hinauslaufen
  const A=P[a],Q=P[b],L=Math.hypot(Q.x-A.x,Q.y-A.y)||1,nx=-(Q.y-A.y)/L,ny=(Q.x-A.x)/L;let best=null;
  for(const k of[0,.09,-.09,.18,-.18,.28,-.28,.4,-.4]){const mx=(A.x+Q.x)/2+nx*L*k*2,my=(A.y+Q.y)/2+ny*L*k*2;let hit=0;for(let i=0;i<P.length;i++){if(i===a||i===b)continue;for(let s=1;s<14;s++){const t=s/14,x=(1-t)*(1-t)*A.x+2*t*(1-t)*mx+t*t*Q.x-P[i].x,y=(1-t)*(1-t)*A.y+2*t*(1-t)*my+t*t*Q.y-P[i].y;if(Math.abs(x)<30&&y>-27&&y<42){hit++;break;}}}
    const ex=(A.x+2*mx+Q.x)/4,ey=(A.y+2*my+Q.y)/4,raus=K&&(ex<K.x0||ex>K.x1||ey<K.y0||ey>K.y1)?35:0,w=hit*10+Math.abs(k)*6+raus;if(!best||w<best.w)best={w,hit,mx,my};}
  return best;
}
function netzKern(n,E,nah,g,G,B,H,von,sanft){
  const inG=new Set(G.flat()),mx=Math.max(1,...g),ax=B/2-56,ay=H/2-58;
  const R=g.map((k,i)=>k?(mx===1?.5:1-.3-.62*(k-1)/Math.max(1,mx-1)):inG.has(i)?.74:1);const GP=G.flatMap((x,i)=>G.slice(i+1).filter(y=>!y.some(k=>x.includes(k))).map(y=>[x,y]));let bestP=null,bw=1e9;
  const lauf=nr=>{
    let P;if(von)P=von.map(q=>({x:q.x-B/2,y:q.y-H/2}));
    else{const da=new Set(),ord=[],los=[...g.keys()].sort((a,b)=>g[b]-g[a]||(nr?Math.random()-.5:0));for(const x of G)for(const i of x)if(!da.has(i)){da.add(i);ord.push(i);}for(const i of los){const q=[i];while(q.length){const x=q.shift();if(da.has(x))continue;da.add(x);ord.push(x);q.push(...nah[x]);}}
      const d0=nr*Math.random()*6.28;P=Array(n);ord.forEach((i,k)=>{const w=k/n*2*Math.PI-Math.PI/2+d0;P[i]={x:Math.cos(w)*ax*R[i],y:Math.sin(w)*ay*R[i]};});}
    const T=sanft?0:von?170:360;
    for(let t=0;t<T;t++){const f=1-t/T,D=P.map(()=>({x:0,y:0}));
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let x=P[i].x-P[j].x,y=(P[i].y-P[j].y)*1.25,d=Math.hypot(x,y)||.1;if(d<190){const k=(190-d)/190*8;x=x/d*k;y=y/d*k;D[i].x+=x;D[i].y+=y;D[j].x-=x;D[j].y-=y;}}
      for(const[a,b,art]of E){const x=P[b].x-P[a].x,y=P[b].y-P[a].y,d=Math.hypot(x,y)||.1,k=art==='paar'?(d-125)*.3:art==='gut'||art==='wunsch'?(d-112)*(art==='gut'?.075:.045):d<250?-(250-d)*.022:0;D[a].x+=x/d*k;D[a].y+=y/d*k;D[b].x-=x/d*k;D[b].y-=y/d*k;}
      for(const x of G){const mx_=x.reduce((s,i)=>s+P[i].x,0)/x.length,my_=x.reduce((s,i)=>s+P[i].y,0)/x.length,r=50*Math.sqrt(x.length),drin=new Set(x);for(let i=0;i<n;i++){const u=mx_-P[i].x,v=my_-P[i].y,d=Math.hypot(u,v)||1;if(drin.has(i)){if(d>r*.8){D[i].x+=u*.13;D[i].y+=v*.13;}}else if(d<r+78){const k=(r+78-d)*.16;D[i].x-=u/d*k;D[i].y-=v/d*k;}}}
      for(const[x,y]of GP){const[a,b]=[mitteV(P,x),mitteV(P,y)],r=46*(Math.sqrt(x.length)+Math.sqrt(y.length))+74,u=a.x-b.x||.1,v=a.y-b.y||.1,d=Math.hypot(u,v);if(d<r){const k=(r-d)*.09;for(const i of x){D[i].x+=u/d*k;D[i].y+=v/d*k;}for(const i of y){D[i].x-=u/d*k;D[i].y-=v/d*k;}}}
      for(let i=0;i<n;i++){const q=P[i],r=Math.hypot(q.x/ax,q.y/ay)||.01,z=R[i]/r-1,k=(g[i]?.12:inG.has(i)?.02:.42)*(von?.5:1);q.x+=clamp(D[i].x,-15,15)*(.35+f)+q.x*z*k;q.y+=clamp(D[i].y,-15,15)*(.35+f)+q.y*z*k;q.x=clamp(q.x,-ax,ax);q.y=clamp(q.y,-ay,ay);}
    }
    /* zum Schluss: keine zwei Namen übereinander und niemand Fremdes im Rahmen einer Gruppe */
    for(let t=0;t<260;t++){let ok=true;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const x=P[i].x-P[j].x,y=P[i].y-P[j].y,dx=80-Math.abs(x),dy=70-Math.abs(y);if(dx>0&&dy>0){ok=false;if(dx/80<dy/70){const k=dx/2*(x<0?-1:1)+.1;P[i].x+=k;P[j].x-=k;}else{const k=dy/2*(y<0?-1:1)+.1;P[i].y+=k;P[j].y-=k;}}}
      if(t%4===0)for(const x of G){const h_=netzHuelle(P,x,58),cx=x.reduce((s,i)=>s+P[i].x,0)/x.length,cy=x.reduce((s,i)=>s+P[i].y,0)/x.length;for(let i=0;i<n;i++)if(!x.includes(i)&&imVieleck(P[i].x,P[i].y+8,h_)){ok=false;const d=Math.hypot(P[i].x-cx,P[i].y-cy)||1;P[i].x+=(P[i].x-cx)/d*16;P[i].y+=(P[i].y-cy)/d*16;}}
      if(t%4===2)for(const[x,y]of GP)if(huelleDrin(P,x,y)){ok=false;const a=mitteV(P,x),b=mitteV(P,y),u=a.x-b.x||.1,v=a.y-b.y||.1,d=Math.hypot(u,v);for(const i of x){P[i].x+=u/d*9;P[i].y+=v/d*9;}for(const i of y){P[i].x-=u/d*9;P[i].y-=v/d*9;}}
      for(const q of P){q.x=clamp(q.x,-ax,ax);q.y=clamp(q.y,-ay,ay);}if(ok)break;}
    /* Wie unübersichtlich ist das? Linien über Namen, Kreuzungen, Fremde im Rahmen, Überdeckung */
    let w=0;const seg=(a,b,c_,d)=>{const o=(p,q,r)=>Math.sign((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x));return a!==c_&&a!==d&&b!==c_&&b!==d&&o(P[a],P[b],P[c_])!==o(P[a],P[b],P[d])&&o(P[c_],P[d],P[a])!==o(P[c_],P[d],P[b]);};
    const K={x0:-B/2+6,x1:B/2-6,y0:-H/2+6,y1:H/2-6};for(const[a,b]of E){const q=bogen(P,a,b,K);w+=q.hit*4+(q.w>=35?6:0);}for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++)if(seg(E[i][0],E[i][1],E[j][0],E[j][1]))w+=1.2;for(const x of G){const h_=netzHuelle(P,x,46);for(let i=0;i<n;i++)if(!x.includes(i)&&imVieleck(P[i].x,P[i].y+8,h_))w+=7;}for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(P[i].x-P[j].x)<62&&Math.abs(P[i].y-P[j].y)<62)w+=9;for(const[x,y]of GP)if(huelleDrin(P,x,y))w+=40;
    if(w<bw){bw=w;bestP=P;}
  };
  const m=von?1:GP.length?16:9;for(let i=0;i<m&&bw>0;i++)lauf(i);
  return{P:bestP.map(q=>({x:q.x+B/2,y:q.y+H/2})),E,g,ax,ay,w:bw};
}
/* Ein Schüler im Mittelpunkt: links alle, mit denen es klappt, rechts alle, mit denen es nicht klappt. Wer keine Verbindung zu ihm hat, steht klein am Rand. */
function fokusLage(n,B,H,i,plus,minus,P0){
  const M={x:B/2,y:H/2-8},P=Array(n),m=plus.length+minus.length,drin=new Set([i,...plus,...minus]),rest=[...Array(n).keys()].filter(j=>!drin.has(j)),eng=rest.length>0;P[i]={...M};
  const rx=Math.min(B/2-(eng?168:66),190+m*26),ry=Math.min(H/2-(eng?122:56),130+m*16),Q=[];let U=0;
  /* Gleiche Abstände auf der Ellipse, gemessen ab ganz links im Uhrzeigersinn */
  for(let k=0;k<=360;k++){const w=Math.PI+k*Math.PI/180,q={x:Math.cos(w)*rx,y:Math.sin(w)*ry};if(k)U+=Math.hypot(q.x-Q[k-1].x,q.y-Q[k-1].y);Q.push({...q,u:U});}
  const auf=(u,f)=>{u=((u%U)+U)%U;const q=Q.find(x=>x.u>=u)||Q[0];return{x:M.x+q.x*f,y:M.y+q.y*f};},beide=plus.length&&minus.length;
  /* Gibt es beides, bleibt jede Seite in ihrer Hälfte. Sonst verteilt sich alles rundherum. */
  const reihe=(L,mitte)=>{const da=Math.min(128,beide?(U/2-90)/Math.max(1,L.length-1):U/Math.max(1,L.length));L.forEach((j,k)=>{P[j]=auf(mitte+(k-(L.length-1)/2)*da,da<86&&k%2?.68:1);});};reihe(plus,0);reihe(minus,U/2);
  const seite=beide?j=>plus.includes(j)?-1:minus.includes(j)?1:0:()=>0,SE=Array.from({length:n},(_,j)=>seite(j));
  if(eng){const x0=44,x1=B-44,y0=30,y1=H-46,b=x1-x0,h_=y1-y0,V=2*(b+h_),ort=v=>{v=((v%V)+V)%V;return v<b?{x:x0+v,y:y0}:v<b+h_?{x:x1,y:y0+v-b}:v<2*b+h_?{x:x1-(v-b-h_),y:y1}:{x:x0,y:y1-(v-2*b-h_)};},w=j=>Math.atan2(P0[j].y-M.y,P0[j].x-M.x),w0=Math.atan2(y0-M.y,x0-M.x),R=rest.map(j=>[j,((w(j)-w0)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)]).sort((a,c)=>a[1]-c[1]),s=V/rest.length;R.forEach(([j],k)=>{P[j]=ort(s*(k+.5)-(s>150?s*.5-b/2%s:0));});}
  for(let r=0;r<240;r++){let ok=true;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const f=a===i||b===i?1.2:1,x=P[a].x-P[b].x,y=P[a].y-P[b].y,dx=82*f-Math.abs(x),dy=70*f-Math.abs(y);if(dx<=0||dy<=0)continue;ok=false;const wa=a===i?0:b===i?1:.5,wb=1-wa;if(dx/82<dy/70){const k=(dx+.2)*(x<0?-1:1);P[a].x+=k*wa;P[b].x-=k*wb;}else{const k=(dy+.2)*(y<0?-1:1);P[a].y+=k*wa;P[b].y-=k*wb;}}
    P.forEach((q,j)=>{q.x=clamp(q.x,SE[j]>0?M.x+52:42,SE[j]<0?M.x-52:B-42);q.y=clamp(q.y,27,H-44);});if(ok)break;}
  return P;
}
/* Verbindungen direkt ziehen: oben die Art wählen, dann mit dem Finger von einem Namen zum anderen. Knapp daneben gilt auch. */
const KREIS='kreis',NSTIFT=[['paar','Koppeln'],['gut','Klappt gut'],['wunsch','Wunsch'],['schlecht','Lieber nicht'],['nie','Geht gar nicht']];
function mNetz(sid){
  const c=cls();if(!c)return;let wer=typeof sid==='string'&&stu(sid,c)?sid:null,viele=null,zeig={gut:true,rot:true,wunsch:true},stift=S.netzStift||'gut',meld=null,zuletzt=null;
  /* Zeichenfläche in echter Größe, damit sich die Namen auf jedem Gerät nicht überdecken */
  const hy=handy(),nz=hy==='hoch'&&innerHeight<700?.7:.78,hoch=innerHeight>innerWidth,B=hy?Math.round((innerWidth-(hy==='quer'?232:52))/nz):Math.max(300,Math.round(Math.min(1500,innerWidth-28)-48)),px=hy?Math.max(260,hy==='quer'?innerHeight-86:innerHeight-318):Math.max(300,innerHeight-28-(hoch?330:272)),H=Math.round(px/(hy?nz:1)),vz={k:1,x:0,y:0};let gw=null,vorher=null,L=netzLage(c,B,H);
  const N=l=>namenL(idSort(l,c),c),art=t=>istGut(t)?'gut':t==='wunsch'?t:'rot',eingetragen=(t,war)=>(t==='paar'?'gekoppelt, sie sollen nebeneinander sitzen':PAAR[t]+' eingetragen')+(war&&war!==t?' (vorher „'+PAAR[war]+'“)':''),sig=()=>JSON.stringify((c.gruppen||[]).map(x=>x.m)),ordne_=sanft=>{L=netzLage(c,B,H,L.P,sanft);gsig=sig();};let gsig=sig();
  const ziehe=(i,j)=>{
    const a=c.students[i],b=c.students[j],n=kurz(a,c)+(stift==='wunsch'?' → ':' und ')+kurz(b,c);let weg,war;
    if(stift==='wunsch'){weg=(c.wuensche||[]).some(w=>w.a===a.id&&w.b===b.id);setWunsch(c,a.id,b.id,!weg);}
    else{const k=paarKey(a.id,b.id),da=c.rels.find(r=>paarKey(r.a,r.b)===k);weg=da&&da.t===stift;war=da&&!da.gr?da.t:'';setPaar(c,a.id,b.id,weg?null:stift);}
    if(!weg)zeig[art(stift)]=true;meld={t:n+': '+(weg?'Verbindung gelöscht':stift==='wunsch'?'Wunsch eingetragen':eingetragen(stift,war)),k:S.undo.length};ordne_();neu();
  };
  /* Eingekreist: Es zählt, wer innen liegt. Wer stattdessen über die Namen malt, hat sie auch gemeint. */
  const innen=(P,l)=>{const drin=p=>{let w=0;for(let i=0;i<l.length;i++){const a=l[i],b=l[(i+1)%l.length],k=(b.x-a.x)*(p.y-a.y)-(p.x-a.x)*(b.y-a.y);if(a.y<=p.y){if(b.y>p.y&&k>0)w++;}else if(b.y<=p.y&&k<0)w--;}return w!==0;},I=P.map((p,i)=>i).filter(i=>drin(P[i]));
    if(I.length>1)return I;const M=P.map((p,i)=>i).filter(i=>l.some(q=>Math.hypot(P[i].x-q.x,P[i].y+6-q.y)<26));return M.length>1?M:I;};
  const kreisFertig=l=>{const ids=l.map(i=>c.students[i].id);
    if(viele){for(const x of ids)viele.add(x);meld=null;return neu();}
    if(ids.length<2){meld={t:ids.length?'Da ist nur ein Name im Kreis. Für eine Gruppe brauchst du mindestens zwei':'In deinem Kreis liegt kein Name'};return neu();}
    const gl=(c.gruppen||[]).find(g=>g.m.length===ids.length&&g.m.every(x=>ids.includes(x)));if(gl){gl.aus=false;save();meld={t:'Das ist schon '+gl.name,g:gl.id};return neu();}
    wer=null;const g=gruppeNeu(c,ids,'');meld={t:g.name+': '+N(ids),k:S.undo.length,g:g.id,sanft:true};ordne_(true);neu();};
  /* Gruppe antippen: Das Netz fährt zu ihr, darunter steht, was für sie gilt */
  const hin=v=>{vorher={...vz};Object.assign(vz,v||{k:1,x:0,y:0});},zuGruppe=id=>{const x=(c.gruppen||[]).find(q=>q.id===id);if(!x)return;if(gw===id){gw=null;hin();return neu();}x.aus=false;save();wer=null;meld=null;viele=null;gw=id;
    const I=x.m.map(s=>c.students.findIndex(q=>q.id===s)).filter(i=>i>=0);if(I.length){const X=I.map(i=>L.P[i].x),Y=I.map(i=>L.P[i].y+9),x0=Math.min(...X)-70,x1=Math.max(...X)+70,y0=Math.min(...Y)-74,y1=Math.max(...Y)+70,k=clamp(Math.min(B/(x1-x0),H/(y1-y0))*.94,1,2.1);hin({k,x:.5-k*(x0+x1)/2/B,y:.5-k*(y0+y1)/2/H});}neu();};
  /* X auf einer Linie: löst genau diese Verbindung, egal welche Art oben gewählt ist */
  const loeseLinie=(a,b,t)=>{const n=kurz(stu(a,c),c)+(t==='wunsch'?' → ':' und ')+kurz(stu(b,c),c);if(t==='wunsch')setWunsch(c,a,b,false);else setPaar(c,a,b,null);meld={t:n+': '+(t==='wunsch'?'Wunsch':'„'+PAAR[t]+'“')+' gelöst',k:S.undo.length};ordne_();neu();};
  /* Mehrere auf einmal: Die Beziehung steht für sich, die farbige Markierung ist eine freiwillige Zusatzwahl */
  const verknuepfe=(t,farbig)=>{const l=farbig||[...viele];if(l.length<2)return;viele=new Set();wer=null;
    if(l.length===2&&t){const da=c.rels.find(r=>!r.gr&&paarKey(r.a,r.b)===paarKey(...l));setPaar(c,l[0],l[1],t);meld={t:N(l).replace(', ',' und ')+': '+eingetragen(t,da&&da.t),k:S.undo.length};}
    else if(t&&!farbig){relsUndo(c,'Beziehungen eingetragen');const vor=S.undo.length;jederMitJedem(c,l,t);meld={t:N(l)+': jeder mit jedem „'+GART[t]+'“',k:vor,farbe:()=>{if(S.undo.length===vor)undo();verknuepfe(t,l);}};}
    else{const g=gruppeNeu(c,l,t);meld={t:g.name+' mit '+mehr(l.length,'Schüler','Schülern')+(t?': jeder mit jedem „'+GART[t]+'“':' markiert'),k:S.undo.length,g:g.id};}
    ordne_();neu();};
  const plaetze=platzOrte();fenster('Netz der Klasse '+c.name,()=>{
    if(!S.data)return h('div',{class:'big'},h('p',{},'Die Beziehungen sind ausgeblendet.'),h('button',{class:'btn strong',on:{click:()=>{S.data=true;neu();}}},ic('auge',20),'Daten anzeigen'));
    if(c.students.length<2)return h('p',{},'Trag zuerst mindestens zwei Schüler ein.');
    if(sig()!==gsig)ordne_();
    const{E,g}=netzKanten(c),st=c.students,ix=Object.fromEntries(st.map((s,i)=>[s.id,i])),an=t=>zeig[art(t)],w=wer===null?-1:ix[wer],GR_=c.gruppen||[],sicht=GR_.filter(x=>!x.aus&&x.m.length),nurF=[];
    /* Mittelpunkt: auch die Paare aus Gruppen bekommen hier eine Linie */
    let P=L.P;if(w>=0){const plus=new Set(),minus=new Set(),bei_=(j,t)=>{if(j===undefined||j===w)return;(art(t)==='rot'?minus:plus).add(j);};
      for(const[a,b,t]of E)if(an(t)&&(a===w||b===w))bei_(a===w?b:a,t);
      for(const x of sicht)if(x.m.includes(wer)&&(!x.t||an(x.t)))for(const s of x.m){const j=ix[s];if(j===undefined||j===w)continue;const r=x.t&&c.rels.find(r=>r.gr===x.id&&paarKey(r.a,r.b)===paarKey(wer,s));if(r){nurF.push([w,j,r.t]);bei_(j,r.t);}else if(!x.t){nurF.push([w,j,'g'+x.f]);bei_(j,'gut');}}
      for(const j of minus)plus.delete(j);const nachW=S_=>[...S_].sort((a,b)=>L.P[a].y-L.P[b].y);
      P=fokusLage(st.length,B,H,w,nachW(plus).reverse(),nachW(minus),L.P);P.ring=new Set([w,...plus,...minus]);P.art=!!plus.size+!!minus.size;}
    const ring=P.ring||new Set();
    let o='';const xe={},SCH=[];
    /* Gruppen: farbiger Rahmen statt vieler Linien */
    if(w<0)for(const x of sicht){const ids=x.m.map(s=>ix[s]).filter(i=>i!==undefined);if(!ids.length)continue;const h_=netzHuelle(P,ids),d='M'+h_.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z',f=GF[x.f],oben=h_.reduce((a,p)=>p[1]<a[1]?p:a),unten=h_.reduce((a,p)=>p[1]>a[1]?p:a),op=1,br=x.name.length*8.6+20,schild=[[oben[0],oben[1]-2],[unten[0],unten[1]+4],...h_.filter((_,i)=>i%3===0)].map(([a,b])=>({x:clamp(a,br/2+2,B-br/2-2),y:clamp(b,12,H-14)})),deckt=(q,x,y,b,h)=>Math.max(0,br/2+b-Math.abs(x-q.x))*Math.max(0,13+h-Math.abs(y-q.y)),eng=q=>P.reduce((s,p)=>s+deckt(q,p.x,p.y,24,24)+2*deckt(q,p.x,p.y+33,32,10),0),{x:tx,y:ty}=schild.reduce((a,q)=>eng(q)<eng(a)?q:a);
      o+=`<g opacity="${gw&&gw!==x.id?.3:op}"><path d="${d}" fill="${f}" fill-opacity=".26" stroke="${f}" stroke-width="5" ${x.t==='nie'||x.t==='schlecht'?'stroke-dasharray="10 7"':''}/></g>`;SCH.push(h("button",{class:"ng","aria-pressed":String(gw===x.id),"aria-label":x.name+" öffnen",style:`left:${tx/B*100}%;top:${ty/H*100}%;--f:${f}${gw&&gw!==x.id?";opacity:.45":""}`,on:{pointerdown:e=>e.stopPropagation(),click:()=>zuGruppe(x.id)}},x.name));}
    for(const[a,b,t]of [...E,...nurF].sort((x,y)=>(istGut(x[2])+(x[2]==='paar'))-(istGut(y[2])+(y[2]==='paar')))){const merk=t[0]==='g'&&t!=='gut';if(!merk&&!an(t)||w>=0&&!(ring.has(a)&&ring.has(b)))continue;const A=P[a],Q=P[b],ra=a===w?36:24,rb=b===w?39:27,m=bogen(P,a,b,{x0:6,x1:B-6,y0:6,y1:H-6}),d1=Math.hypot(m.mx-A.x,m.my-A.y)||1,d2=Math.hypot(m.mx-Q.x,m.my-Q.y)||1,x1=A.x+(m.mx-A.x)/d1*ra,y1=A.y+(m.my-A.y)/d1*ra,ux=(Q.x-m.mx)/d2,uy=(Q.y-m.my)/d2,x2=Q.x-ux*rb,y2=Q.y-uy*rb,op=w<0?(istGut(t)?.9:.6):a===w||b===w?1:.16;
      if(w>=0&&!viele&&(a===w||b===w)){const j=a===w?b:a;(xe[j]=xe[j]||[]).push({a,b,t,merk,q:u=>{const k=a===w?u:1-u;return{x:(1-k)*(1-k)*x1+2*k*(1-k)*m.mx+k*k*x2,y:(1-k)*(1-k)*y1+2*k*(1-k)*m.my+k*k*y2};}});}
      o+=`<g opacity="${op}" stroke="${merk?GF[+t.slice(1)]:LF[t]}" stroke-width="${t==='nie'?5.5:t==='paar'?10:t==='gut'?4.5:3}"><path d="M${x1} ${y1}Q${m.mx} ${m.my} ${x2} ${y2}" ${t==='schlecht'?'stroke-dasharray="11 9"':t==='wunsch'||merk?'stroke-dasharray="2 8"':''}/>${t==='wunsch'?`<path d="M${x2-ux*13-uy*7} ${y2-uy*13+ux*7}L${x2} ${y2}L${x2-ux*13+uy*7} ${y2-uy*13-ux*7}"/>`:''}${t==='paar'?`<path d="M${x1} ${y1}Q${m.mx} ${m.my} ${x2} ${y2}" stroke="var(--panel)" stroke-width="3.6"/><g transform="translate(${(x1+2*m.mx+x2)/4} ${(y1+2*m.my+y2)/4})"><circle r="12.5" fill="#17703c" stroke="var(--panel)" stroke-width="2.5"/><path d="M-2 -3.6H-4.4a3.600 3.600 0 0 0 0 7.200H-2M2 -3.600H4.400a3.600 3.600 0 0 1 0 7.200H2M-3 0H3" stroke="#fff" stroke-width="2.100"/></g>`:''}</g>`;}
    /* Liegen mehrere Linien zwischen denselben zwei, stehen ihre X hintereinander. Beim Paar bleibt die Kette in der Mitte frei. */
    const xk=Object.values(xe).flatMap(l=>l.map((x,i)=>{const u=l.length>1?.2+.6*i/(l.length-1):x.t==='paar'?.76:.5,{x:px,y:py}=x.q(u),A=st[x.a],Q=st[x.b],g=x.merk&&GR_.find(y=>!y.t&&y.m.includes(A.id)&&y.m.includes(Q.id)),f=x.merk?GF[+x.t.slice(1)]:LF[x.t];
      return h('button',{class:'nx','aria-label':kurz(A,c)+(x.t==='wunsch'?' wünscht sich ':' und ')+kurz(Q,c)+(x.merk?': Gruppe bearbeiten':': Verbindung lösen'),style:`left:${px/B*100}%;top:${py/H*100}%;--f:${f}`,on:{pointerdown:e=>e.stopPropagation(),click:()=>x.merk?g&&mGruppe(c,g.id):loeseLinie(A.id,Q.id,x.t)}},ic(x.merk?'stift':'zu',18));}));
    const faden=svg(`<svg class="faden" viewBox="0 0 ${B} ${H}" fill="none" stroke-linecap="round" aria-hidden="true"><path ${viele||stift===KREIS?`stroke="${viele?'#1f6fe0':GF[naechsteFarbe(c)]}" stroke-width="6" stroke-linejoin="round" fill="none"`:`stroke="${LF[stift]}" stroke-width="${stift==='nie'?9:stift==='paar'?12:6}" ${LD[stift]||''}`}/></svg>`),pf=faden.firstElementChild;
    const waehl=s=>{meld=null;if(viele){viele.has(s.id)?viele.delete(s.id):viele.add(s.id);}else{wer=wer===s.id?null:s.id;if(gw||vz.k!==1){gw=null;hin();}}neu();};
    const kn=st.map((s,i)=>{const q=P[i],f=fotos[s.id],gg=sicht.filter(x=>x.m.includes(s.id));return h('button',{class:'nk '+(db.set.gfarbe!==false&&s.g?'g'+s.g:'gx')+(w>=0&&!ring.has(i)?' aussen':'')+(i===w?' mitte':'')+(viele&&viele.has(s.id)?' wahl':''),'data-sid':s.id,'aria-pressed':viele?String(viele.has(s.id)):null,style:`left:${q.x/B*100}%;top:${q.y/H*100}%`,on:{click:e=>{if(e.detail===0)waehl(s);}}},f?h('img',{src:f,alt:'',draggable:'false'}):h('i',{},kurz(s,c).slice(0,2)),h('span',{},kurz(s,c)),gg.length?h('em',{},gg.map(x=>h('u',{style:'background:'+GF[x.f]}))):null);});
    const grund=svg(`<svg viewBox="0 0 ${B} ${H}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${o}</svg>`),bild=h('div',{class:'netz'},grund,kn,SCH,xk,faden),rahmen=h('div',{class:'netzr',style:`aspect-ratio:${B}/${H};width:${hy?'100%;--nz:'+nz:`min(100%,calc(${(px/innerHeight*100).toFixed(2)}vh*${(B/H).toFixed(3)}))`}`},bild);
    /* Umordnen sanft zeigen */
    {const V_=zuletzt;zuletzt=P;if(V_&&V_.length===P.length&&!ruhig.matches){let n=0;kn.forEach((k,i)=>{const a=V_[i],b=P[i];if(Math.hypot(a.x-b.x,a.y-b.y)>2){n++;k.animate([{left:a.x/B*100+'%',top:a.y/H*100+'%'},{left:b.x/B*100+'%',top:b.y/H*100+'%'}],{duration:520,easing:'cubic-bezier(.4,.1,.3,1)'});}});if(n)grund.animate([{opacity:0},{opacity:.1,offset:.5},{opacity:1}],{duration:620});}}
    /* Ziehen: der Name in der Nähe des Fingers zählt, man muss niemanden genau treffen */
    let z=null;const ort=e=>{const b=bild.getBoundingClientRect(),k=B/b.width;return{x:(e.clientX-b.left)*k,y:(e.clientY-b.top)*k,k};},naechster=(q,px,ohne=-1)=>{let b=-1,bd=px*q.k;P.forEach((p,i)=>{if(i===ohne)return;const d=Math.hypot(p.x-q.x,(p.y+11-q.y)*.9);if(d<bd){bd=d;b=i;}});return b;},rein=i=>kn.forEach((k,j)=>k.classList.toggle('ziel',j===i));
    const zo=netzZoom(rahmen,bild,vz,()=>ende(),{alles:()=>gw?(zuGruppe(gw),true):false});if(vorher){const v={...vz};Object.assign(vz,vorher);vorher=null;zo.setz();requestAnimationFrame(()=>requestAnimationFrame(()=>{Object.assign(vz,v);zo.setz(true);}));}else zo.setz();
    const ende=()=>{z=null;pf.removeAttribute('d');rein(-1);};
    bild.addEventListener('pointerdown',e=>{if(z||e.button>0)return;const q=ort(e),i=naechster(q,42),kr=!!viele||stift===KREIS;if(i<0&&!kr){if(vz.k>1.02){z={pan:true,id:e.pointerId,x:e.clientX,y:e.clientY,x0:vz.x,y0:vz.y};try{bild.setPointerCapture(e.pointerId);}catch(_){}}return;}z={i,id:e.pointerId,x:e.clientX,y:e.clientY,weg:false,l:kr?[q]:null};try{bild.setPointerCapture(e.pointerId);}catch(_){}});
    bild.addEventListener('pointermove',e=>{if(!z||e.pointerId!==z.id)return;if(z.pan){const b=rahmen.getBoundingClientRect();return zo.schieb(z.x0+(e.clientX-z.x)/b.width,z.y0+(e.clientY-z.y)/b.height);}if(!z.weg&&Math.hypot(e.clientX-z.x,e.clientY-z.y)<9)return;z.weg=true;const q=ort(e);if(z.l){const v=z.l[z.l.length-1];if(Math.hypot(q.x-v.x,q.y-v.y)>3)z.l.push(q);pf.setAttribute('d','M'+z.l.map(o=>o.x.toFixed(1)+' '+o.y.toFixed(1)).join('L'));const I=innen(P,z.l);kn.forEach((k,i)=>k.classList.toggle('ziel',I.includes(i)));return;}const j=naechster(q,60,z.i),A=P[z.i],Q=j>=0?P[j]:q;pf.setAttribute('d',`M${A.x} ${A.y}L${Q.x} ${Q.y}`);rein(j);});
    bild.addEventListener('pointerup',e=>{if(!z||e.pointerId!==z.id)return;const y=z;if(y.pan){z=null;return;}if(y.l&&y.weg){const l=y.l,gr=Math.max(...l.map(o=>Math.hypot(o.x-l[0].x,o.y-l[0].y)));ende();if(gr>28)kreisFertig(innen(P,l));else if(y.i>=0)waehl(st[y.i]);return;}const j=y.weg?naechster(ort(e),60,y.i):-1;ende();if(!y.weg){if(y.i>=0)waehl(st[y.i]);}else if(j>=0)ziehe(y.i,j);});
    bild.addEventListener('pointercancel',ende);
    const rel=(sid,t)=>c.rels.filter(r=>!r.gr&&(t==='x'?!istGut(r.t):r.t===t)&&(r.a===sid||r.b===sid)).map(r=>r.a===sid?r.b:r.a),W=c.wuensche||[],gek=c.rels.filter(r=>r.t==='paar');
    const rand=st.filter((s,i)=>!g[i]&&!GR_.some(x=>x.t==='gut'&&x.m.includes(s.id))).map(s=>s.id),oft=st.map(s=>[s.id,W.filter(x=>x.b===s.id).length]).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,5),streit=st.map(s=>[s.id,rel(s.id,'x').length]).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,5),einsam=st.filter(s=>W.some(x=>x.a===s.id)&&!W.some(x=>x.b===s.id)&&!rel(s.id,'gut').length&&!rel(s.id,'paar').length).map(s=>s.id);
    const Z=(t,x)=>h('div',{class:'nzeile'},h('b',{},t+': '),x),leer=!c.rels.length&&!W.length;let info;
    if(wer){const s=stu(wer,c),pa=rel(wer,'paar'),gu=rel(wer,'gut'),nie=rel(wer,'nie'),x=rel(wer,'schlecht'),a=W.filter(q=>q.a===wer).map(q=>q.b),b=W.filter(q=>q.b===wer).map(q=>q.a),gg=gruppenVonS(c,wer);
      info=[h('div',{class:'nzeile'},h('b',{},ganz(s))),pa.length?Z('Gekoppelt mit',N(pa)):'',gu.length?Z('Klappt gut mit',N(gu)):'',nie.length?Z('Geht gar nicht mit',N(nie)):'',x.length?Z('Lieber nicht mit',N(x)):'',a.length?Z('Wünscht sich',N(a)):'',b.length?Z('Wird gewünscht von',N(b)):'',gg.map(q=>Z(q.name+(q.t?' ('+GART[q.t]+')':''),N(q.m.filter(y=>y!==wer)))),pa.length+gu.length+nie.length+x.length+a.length+b.length+gg.length?'':h('div',{class:'nzeile leise'},'Hier ist noch nichts eingetragen.')];}
    else info=[gek.length?Z('Gekoppelt',gek.map(r=>paarName(r,c)).join(', ')):'',leer?'':rand.length?Z('Am Rand, noch keine gute Verbindung eingetragen',N(rand)):Z('Am Rand','niemand'),einsam.length?Z('Wünscht sich jemanden, wird aber nicht gewünscht',N(einsam)):'',oft.length?Z('Oft gewünscht',oft.map(([s,n])=>kurz(stu(s,c),c)+' ('+n+')').join(', ')):'',streit.length?Z('Mehrere rote Verbindungen',streit.map(([s,n])=>kurz(stu(s,c),c)+' ('+n+')').join(', ')):'',h('p',{class:'leise',style:'margin:8px 0 0'},'Tipp einen Namen an, dann rückt er in die Mitte und du siehst nur seine Verbindungen. Mit dem X auf einer Linie löst du sie. Das Netz zeigt nur, was du eingetragen hast. Am Rand heißt also nicht, dass jemand keine Freunde hat.')];
    const strich=k=>svg(`<svg aria-hidden="true" width="30" height="10" stroke="currentColor" stroke-width="${k==='nie'?7:k==='paar'?3:4}" stroke-linecap="round" ${k==='schlecht'?'stroke-dasharray="7 7"':k==='wunsch'?'stroke-dasharray="1 7"':''}><path d="${k==='paar'?'M4 2H26M4 8H26':'M4 5H26'}"/></svg>`);
    const alle_=h('button',{class:'btn small strong',on:{click:()=>{wer=null;meld=null;neu();}}},'Alle zeigen');
    const gG=gw&&GR_.find(x=>x.id===gw),zeile=gG&&!viele&&!meld?[h('button',{class:'gtitel',style:'--gf:'+GF[gG.f],'aria-label':gG.name+': Name und Farbe',on:{click:()=>mGruppe(c,gG.id)}},h('i'),gG.name,ic('stift',16)),regelKnoepfe(regelVon(gG),k=>{relsUndo(c,'Regel geändert');regelSetz(c,gG.id,k);neu();}),c.id===db.set.cid&&plan()?h('button',{class:'btn small',on:{click:()=>{const q=gG.id;alleZu();gruppeAuf(q);}}},ic('tausch',18),'Plätze zeigen'):null]
      :viele&&(viele.size||!meld)?[h('span',{class:'nwahl'},h('b',{},viele.size?viele.size+' gewählt: ':'Tipp alle an, die zusammengehören, oder kreis sie mit dem Finger ein. '),viele.size?N([...viele]):''),viele.size>1?[h('button',{class:'btn small',on:{click:()=>verknuepfe('')}},'Nur markieren'),h('span',{},viele.size===2?'Die beiden:':'Jeder mit jedem:'),[...(viele.size===2?[['paar','Koppeln']]:[]),['gut','Klappt gut'],['schlecht','Lieber nicht'],['nie','Geht gar nicht']].map(([k,t])=>h('button',{class:'btn small ns voll '+k,on:{click:()=>verknuepfe(k)}},t))]:null]
      :meld?[h('span',{},h('b',{},meld.t+'.')),meld.g?h('button',{class:'btn small strong',on:{click:()=>mGruppe(c,meld.g)}},ic('stift',18),'Name geben'):null,(g=>g?h('button',{class:'btn small','aria-pressed':String(!!g.tisch),on:{click:()=>{if(g.tisch)delete g.tisch;else g.tisch=true;save();neu();}}},ic('tisch',18),'An einen Tisch'):null)(meld.g&&c.gruppen.find(x=>x.id===meld.g)),meld.farbe?h('button',{class:'btn small',on:{click:()=>meld.farbe()}},ic('gruppe',18),'Auch farbig markieren'):null,meld.k?h('button',{class:'btn small',on:{click:()=>{const w=meld.sanft;if(S.undo.length===meld.k)undo();meld=null;ordne_(w);neu();}}},ic('zurueck',18),'Rückgängig'):null,viele?h('span',{class:'leise'},'Tipp gleich die nächsten an.'):null,wer?alle_:null]
      :wer?[h('span',{},h('b',{},kurz(stu(wer,c),c)),(P.art===2?': links klappt es, rechts nicht. ':P.art===1?' im Mittelpunkt. ':' hat noch keine Verbindung.'),xk.length?'Das X löst eine Verbindung.':''),alle_,h('button',{class:'btn small',on:{click:()=>{const q=wer;alleZu();zielZeigen(q);}}},ic('tausch',18),'Wo passt '+kurz(stu(wer,c),c)+' hin?')]:h('span',{class:'leise'},stift===KREIS?'Mal mit dem Finger einen Kreis um alle, die zusammengehören. Das wird eine Gruppe. Danach kannst du gleich die nächste einkreisen.':'Mit dem Finger von einem Namen zum anderen ziehen. Zum Lösen einen Namen antippen, dann das X auf der Linie.'+(c.jm?' '+jmText(c):''));
    return[h('div',{class:'row nstift'},viele?h('b',{},'Mehrere verknüpfen'):[h('b',{},stift===KREIS?'Einkreisen:':'Linie ziehen:'),NSTIFT.map(([k,t])=>h('button',{class:'btn small ns '+k,'aria-pressed':String(stift===k),on:{click:()=>{stift=S.netzStift=k;meld=null;gw=null;neu();}}},strich(k),t)),h('button',{class:'btn small'+(stift===KREIS?' strong':''),'aria-pressed':String(stift===KREIS),on:{click:()=>{stift=S.netzStift=stift===KREIS?'gut':KREIS;wer=null;meld=null;neu();}}},ic('gruppe',18),'Gruppe einkreisen')],h('button',{class:'btn small'+(viele?' strong':''),'aria-pressed':String(!!viele),style:'margin-left:auto',on:{click:()=>{viele=viele?null:new Set();wer=null;meld=null;neu();}}},viele?viele.size?'Abbrechen':'Fertig':'Mehrere antippen')),
      h('div',{class:'row nmeld',role:'status'},zeile),
      rahmen,h('div',{class:'row nzeig'},h('span',{},'Zeigen:'),[['gut','Grüne'],['rot','Rote'],['wunsch','Wünsche']].map(([k,t])=>h('button',{class:'btn small '+{gut:'lgut',rot:'lrot',wunsch:''}[k],'aria-pressed':String(zeig[k]),on:{click:()=>{zeig[k]=!zeig[k];neu();}}},t)),
        GR_.map(x=>h('button',{class:'gknopf'+(x.aus?' aus':''),style:'--gf:'+GF[x.f],'aria-pressed':String(gw===x.id),'aria-label':x.name+' zeigen',on:{click:()=>zuGruppe(x.id)}},h('i'),h('span',{},x.name,regelVon(x)?h('small',{},GKURZ[regelVon(x)]):null))),
        h('button',{class:'btn small quiet',on:{click:()=>{L=netzLage(c,B,H);wer=null;meld=null;gw=null;hin();neu();}}},'Neu anordnen'),h('button',{class:'btn small quiet',on:{click:()=>mPaare(c.id)}},ic('liste',18),'Als Liste')),h('div',{class:'ninfo'},info)];
  },{w:1500,voll:true,still:true,vor:()=>{const o=netzOrte();setTimeout(()=>{if(!MODS.length)namenFlug(o,platzOrte(),false);},30);}});
  namenFlug(plaetze,netzOrte(),true);
}
/* ===== Entwurf: in Ruhe eine neue Sitzordnung bauen, die alte gilt weiter =====
   Der Entwurf ist eine vollständige Kopie des Plans. Solange er offen ist, arbeiten alle Werkzeuge auf der Kopie. */
const planKey=(cid=db.set.cid,rid=db.set.rid)=>cid+'|'+rid;
const entw=(k=planKey())=>db.entwurf&&db.entwurf[k];
const istEntwurf=p=>!!p&&Object.values(db.entwurf||{}).includes(p);
const inEpoche=d=>db.epochs.some(e=>e.from<=d&&d<=e.to);
const abText=(e,kurzF)=>!e||!e.ab?'noch ohne Termin':e.ab.stunde?'ab der nächsten Stunde':'ab '+(kurzF?dMini(e.ab.d):dLang(e.ab.d).replace(/ \d{4}$/,''));
function entwurfAuf(){
  const k=planKey(),p=db.plans[k];if(!p||!p.desks.length)return;alleZu();setMode('');
  if(!entw(k)){db.entwurf[k]={...standVon(p),...(p.tabu?{tabu:clone(p.tabu)}:{}),...(p.an?{an:clone(p.an)}:{}),fix:[...(p.fix||[])],vid:p.vid||null,merk:{},hist:[],ab:null,t:+now()};save();}
  S.entwurf=true;S.undoAlt=S.undo;S.undo=[];setMode('sitz');toast('Entwurf geöffnet. Alles, was du hier änderst, gilt noch nicht.');
}
function entwurfZu(){if(!S.entwurf)return;if(S.undoAlt){S.undo=S.undoAlt;S.undoAlt=null;}S.entwurf=false;S.dirty=false;setMode('');}
async function entwurfWeg(){
  if(!await frage('Entwurf verwerfen?','Die jetzige Sitzordnung bleibt, wie sie ist. Nur der Entwurf wird gelöscht.','Entwurf verwerfen','Behalten',true))return;
  const k=planKey(),e=entw(k);entwurfZu();delete db.entwurf[k];undoPush('Entwurf verworfen',()=>{db.entwurf[k]=e;});save();render();toast('Entwurf verworfen',true);
}
/* Der Entwurf wird zur gültigen Sitzordnung. Die alte bleibt unter „Frühere Pläne“ und lässt sich mit einem Tipp zurückholen. */
function entwurfGilt(k,vonSelbst){
  const e=entw(k),alt=db.plans[k],[cid]=k.split('|'),c=cls(cid);if(!e||!alt||!c)return false;if(S.entwurf&&k===planKey())entwurfZu();
  const vor=JSON.stringify({...alt,hist:undefined}),da=new Set(c.students.map(s=>s.id)),kopie=JSON.stringify(e);for(const d in e.seats)if(!da.has(e.seats[d]))delete e.seats[d];
  standMerken(alt,true);const wo=q=>{const o={};for(const d in q)o[q[d]]=d;return o;},A=wo(alt.seats),N=wo(e.seats),ort=(p,id)=>{const d=p.desks.find(x=>x.id===id);return d&&[d.x,d.y];};
  const zuege=Object.keys(N).filter(s=>{if(!A[s])return false;const a=ort(alt,A[s]),b=ort(e,N[s]);return!a||!b||Math.hypot(a[0]-b[0],a[1]-b[1])>30;}),altP={...alt};
  const neuP={...standVon(e),...(e.tabu?{tabu:clone(e.tabu)}:{}),...(e.an?{an:clone(e.an)}:{}),vid:e.vid||null,fix:(e.fix||[]).filter(s=>da.has(s)),hist:alt.hist||[],merk:alt.merk||{}};umzugBasis(alt);if(alt.ub)neuP.ub=alt.ub;db.plans[k]=neuP;delete db.entwurf[k];
  if(vonSelbst)neuP.neu={alt:standVon(altP),fix:altP.fix||[],d:today()};let w=null;
  if(zuege.length){const d=now();d.setDate(d.getDate()+14);w={id:uid(),t:+now(),d:today(),rid:k.split('|')[1],art:'klasse',haupt:[],zuege:zuege.map(s=>({s,vor:nachbarn(c,altP,altP.seats,s),nach:nachbarn(c,neuP,neuP.seats,s)})),grund:'Neue Sitzordnung aus dem Entwurf',pruef:isoOf(d),erg:''};c.wechsel=c.wechsel||[];c.wechsel.push(w);}
  undoPush('Entwurf übernommen',()=>{const hist=db.plans[k].hist;db.plans[k]={...JSON.parse(vor),hist};db.entwurf[k]=JSON.parse(kopie);if(w)c.wechsel=c.wechsel.filter(x=>x.id!==w.id);});
  standMerken(neuP,true);save();return true;
}
/* Ist ein Termin erreicht? Wird beim Öffnen, alle halbe Minute und vor jedem Stundenstart geprüft */
function entwurfPruefen(){
  let n=0;for(const k of Object.keys(db.entwurf||{})){const e=db.entwurf[k];if(!e.ab||!e.ab.d||e.ab.d>today()||S.entwurf&&k===planKey())continue;const l=aktiv(k.split('|')[0],null);if(l&&planKey(l.cid,l.rid)===k)continue;if(entwurfGilt(k,true))n++;}
  return n;
}
function entwurfStunde(){const k=planKey(),e=entw(k);if(e&&e.ab&&(e.ab.stunde||e.ab.d<=today())&&entwurfGilt(k,true))return true;return false;}
function alteZurueck(){
  const k=planKey(),p=db.plans[k],n=p&&p.neu;if(!n)return;undoPlan('Alte Sitzordnung');const jetzt=standVon(p),fix=p.fix||[];
  db.entwurf[k]={...jetzt,...(p.tabu?{tabu:clone(p.tabu)}:{}),...(p.an?{an:clone(p.an)}:{}),fix,vid:p.vid||null,merk:{},hist:[],ab:null,t:+now()};Object.assign(p,clone(n.alt));p.fix=n.fix;delete p.neu;standMerken(p,true);save();render();renderBann();toast('Die alte Sitzordnung gilt wieder. Die neue liegt als Entwurf bereit.',true);
}
/* Nächste Unterrichtstage der Klasse laut Stundenplan, ohne Ferien */
function naechsteTage(cid,n=4){
  const o=[],d=now();for(let i=1;i<75&&o.length<n;i++){d.setDate(d.getDate()+1);const t=d.getDay(),iso=isoOf(d);if(t<1||t>5||!inEpoche(iso))continue;const p=db.tt.per.findIndex((_,j)=>(db.tt.cells[t+'-'+j]||{}).c===cid);if(p>=0)o.push({d:iso,p});}
  return o;
}
function mEntwurfAb(){
  const k=planKey(),e=entw(k),c=cls();if(!e)return;
  const setz=(ab,t)=>{e.ab=ab;save();MODS.length=0;malFenster();render();toast(t);};
  fenster('Ab wann gilt der Entwurf?',()=>{
    const tage=naechsteTage(c.id),d1=now(),mo=now();d1.setDate(d1.getDate()+1);do mo.setDate(mo.getDate()+1);while(mo.getDay()!==1);let nach=null;if(!inEpoche(today())){const x=eps().find(q=>q.from>today());if(x)nach=x.from;}
    const tag=(iso,t)=>h('button',{class:'btn','aria-pressed':String(!!(e.ab&&e.ab.d===iso)),on:{click:()=>setz({d:iso},'Der Entwurf gilt ab '+dLang(iso).replace(/ \d{4}$/,''))}},t);
    const heute=today(),i=h('input',{type:'date',value:e.ab&&e.ab.d||'',min:heute,'aria-label':'Datum',on:{change:x=>{const v=x.target.value;if(!v)return;if(v<=heute)return setz({d:heute},'Der Entwurf gilt ab heute, sobald du ihn schließt');setz({d:v},'Der Entwurf gilt ab '+dLang(v).replace(/ \d{4}$/,''));}}});
    return[h('p',{},'Bis dahin bleibt die jetzige Sitzordnung gültig. Die App schaltet dann von selbst um und sagt dir Bescheid.'),
      h('button',{class:'btn strong','aria-pressed':String(!!(e.ab&&e.ab.stunde)),on:{click:()=>setz({stunde:true},'Der Entwurf gilt, sobald du die nächste Stunde startest')}},'Ab der nächsten Stunde'),h('p',{class:'leise',style:'margin:6px 0 14px'},'Sobald du für '+c.name+' im '+room().name+' das nächste Mal auf „Stunde starten“ tippst.'),
      h('h3',{},'Ab einem Tag'),h('div',{class:'row'},tage.length?tage.map(x=>tag(x.d,dKurz(x.d)+', '+(x.p+1)+'. Stunde')):[tag(isoOf(d1),'Morgen'),tag(isoOf(mo),'Montag, '+dMini(isoOf(mo))),nach?tag(nach,'Nach den Ferien, '+dKurz(nach)):null],h('label',{class:'f',style:'min-width:170px'},'Anderes Datum',i)),
      h('div',{class:'row',style:'margin-top:18px'},h('button',{class:'btn',on:{click:()=>{MODS.length=0;malFenster();if(entwurfGilt(k)){render();renderBann();toast('Die neue Sitzordnung gilt ab sofort',true);}}}},'Sofort übernehmen'),h('button',{class:'btn quiet',on:{click:()=>setz(null,'Der Entwurf bleibt erst einmal liegen')}},'Noch offen lassen'))];
  },{w:640});
}
function renderEntwurf(){
  const b=$('#entw'),e=S.entwurf&&entw();b.hidden=!e;$('#app').classList.toggle('mitentw',!!e);$('#stage').classList.toggle('entwurf',!!e);b.replaceChildren();if(!e)return;
  b.append(ic('stift',22),h('div',{class:'etxt'},h('b',{},'Entwurf, '+abText(e)+'. '),'Die jetzige Sitzordnung gilt weiter.'),btn('Gilt ab …',mEntwurfAb,'strong'),btn('Verwerfen',entwurfWeg),btn('Schließen',entwurfZu));
}
/* ===== Platz-Statistik: Wo im Raum gibt es die meisten Daumen runter, egal wer dort sitzt? ===== */
function platzStat(p0,r,nur){
  const p=ohneS(p0),o=p.desks.map(d=>({d,n:0,u:0,r:0,wer:new Set()})),M={};for(const c of db.classes)for(const x of c.nb||[])if(x.o)M[x.id]=x;let st=0;
  for(const l of db.lessons){const x=M[l.nb];if(!x||x.r!==r.id||nur&&l.cid!==nur)continue;st++;const weg=new Set(l.abs);
    for(const s in x.o){if(weg.has(s))continue;const[a,b]=x.o[s];let bi=-1,bd=p.dw*.62;p.desks.forEach((d,i)=>{const e=Math.hypot(d.x-a,d.y-b);if(e<bd){bd=e;bi=i;}});if(bi<0)continue;const q=o[bi];q.n++;q.wer.add(s);for(const e of l.ev)if(e.s===s){if(e.k==='d')q.r++;if(e.k==='u')q.u++;}}}
  const n=o.reduce((a,q)=>a+q.n,0),d=o.reduce((a,q)=>a+q.r,0),mittel=n?d/n:0;for(const q of o){q.rate=q.n?q.r/q.n:0;q.auf=q.n>=8&&q.r>=3&&q.wer.size>=2&&q.rate>=2*mittel;}
  return{o,st,mittel,d};
}
function platzReiter(c,nur,setNur){
  const p=plan(),r=room();if(!p||!p.desks.length)return[h('p',{},'In diesem Raum stehen noch keine Tische.')];const{o,st,d}=platzStat(p,r,nur?c.id:null),andere=db.classes.filter(k=>k.id!==c.id&&db.lessons.some(l=>l.cid===k.id&&l.rid===r.id&&l.nb)).length;
  const kopf=andere?h('div',{class:'row',style:'margin-bottom:10px'},[[false,'Alle Klassen im Raum'],[true,'Nur '+c.name]].map(([w,t])=>h('button',{class:'btn small','aria-pressed':String(nur===w),on:{click:()=>setNur(w)}},t))):null;
  if(!st)return[kopf,h('p',{},'Noch gibt es keine Stunde im '+r.name+', die sich auswerten lässt. Ab jetzt merkt sich die App bei jeder gestarteten Stunde, wer wo saß.')];
  const mx=Math.max(.001,...o.map(q=>q.rate)),K=kasten(p),e=[vp({x:K.x0,y:K.y0}),vp({x:K.x1,y:K.y1})],x0=Math.min(e[0].x,e[1].x)-12,y0=Math.min(e[0].y,e[1].y)-12,B=K.x1-K.x0+24,H=K.y1-K.y0+24,q=pultVon(r),v=vp(q);
  const bild=svg(`<svg viewBox="${x0} ${y0} ${B} ${H}" style="width:100%;height:auto;max-height:52vh" role="img" aria-label="Plan mit Daumen runter je Platz"><g transform="translate(${v.x} ${v.y}) rotate(${v.r})"><rect x="${-q.w/2}" y="${-q.h/2}" width="${q.w}" height="${q.h}" rx="6" fill="var(--soft)" stroke="var(--hair)" stroke-width="2"/></g><text x="${v.x}" y="${v.y+7}" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="600" font-size="20" fill="var(--muted)">Pult</text>${o.map(z=>{const a=vp(z.d),f=z.r?.14+.76*z.rate/mx:0;return`<g transform="translate(${a.x} ${a.y})"><g transform="rotate(${a.r})"><rect x="${-p.dw/2+3}" y="${-p.dh/2+3}" width="${p.dw-6}" height="${p.dh-6}" rx="7" fill="var(--panel)" stroke="${z.auf?'var(--bad)':'var(--hair)'}" stroke-width="${z.auf?6:2}"/><rect x="${-p.dw/2+3}" y="${-p.dh/2+3}" width="${p.dw-6}" height="${p.dh-6}" rx="7" fill="#d8432b" opacity="${f.toFixed(2)}"/></g><text y="4" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="600" font-size="30" fill="${f>.62?'#fff':'var(--ink)'}">${z.n?z.r:'–'}</text><text y="27" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="500" font-size="16" fill="${f>.62?'#fff':'var(--muted)'}">${z.n?'in '+z.n+' Std.':''}</text></g>`;}).join('')}</svg>`);
  const auf=o.filter(z=>z.auf).length,ein=o.filter(z=>z.r&&z.wer.size===1).length;
  return[kopf,h('p',{style:'margin:0 0 8px'},'Die große Zahl zeigt die Daumen runter an diesem Platz, darunter, in wie vielen Stunden dort jemand saß. '+mehr(st,'Stunde','Stunden')+' im '+r.name+' ausgewertet, '+mehr(d,'Daumen runter','Daumen runter')+' insgesamt.'),h('div',{class:'platzbild'},bild),
    h('p',{},h('b',{},auf?mehr(auf,'Platz fällt','Plätze fallen')+' auf. ':'Kein Platz fällt auf. '),auf?'Rot umrandet: Dort gab es bei verschiedenen Schülern mindestens doppelt so oft einen Daumen runter wie im Durchschnitt.':'Ein Platz wird erst rot umrandet, wenn dort verschiedene Schüler saßen, mindestens acht Stunden zusammenkommen und es doppelt so oft Daumen runter gab wie sonst.'),
    ein?h('p',{class:'leise'},'An '+mehr(ein,'Platz','Plätzen')+' mit Daumen runter saß bisher immer dieselbe Person. Dort lässt sich noch nicht sagen, ob es am Platz liegt.'):null];
}
/* ===== Lücken füllen: Wenn jemand fehlt, rutschen andere nur für diese Stunde zusammen ===== */
const heuteSitz=(p=plan(),l=aktiv())=>l&&l.heute&&l.rid===db.set.rid&&!S.entwurf&&S.mode!=='sitz'&&S.mode!=='tische'?l.heute:p.seats;
const gruppenGross=p=>gruppenVon(ohneS(p)).filter(g=>g.length>=3);
function lueckenFuellen(){
  const c=cls(),p=plan(),l=aktiv();if(!l||!p)return;if(!l.abs.length)return toast('Heute fehlt niemand');if(!gruppenGross(p).length)return toast('Das geht nur an Gruppentischen. In diesem Raum stehen keine.');
  const weg=new Set(l.abs),da={...c,ohneLeer:true,students:c.students.filter(s=>!weg.has(s.id)&&deskOf(s.id,p))},seats={};for(const d in p.seats)if(!weg.has(p.seats[d]))seats[d]=p.seats[d];
  const q={...p,seats},gr=ohneS(p).desks.map(d=>d.g),zahl={};for(const g of gr)zahl[g]=(zahl[g]||0)+1;
  /* zu klein: an einem Tisch für vier oder sechs sitzen nur ein oder zwei */
  const F=sitz=>{const n={};for(const s in sitz)if(sitz[s]>=0)n[gr[sitz[s]]]=(n[gr[sitz[s]]]||0)+1;let k=0,a=99,b=0;for(const g in zahl)if(zahl[g]>=3){const x=n[g]||0;if(x===1)k+=900;else if(x===2)k+=520;if(x){a=Math.min(a,x);b=Math.max(b,x);}}return k+(b>a?(b-a)*8:0);};
  const klein=v=>{const n={};ohneS(p).desks.forEach(d=>{if(zahl[d.g]>=3&&v[d.id])n[d.g]=(n[d.g]||0)+1;});return Object.values(n).filter(x=>x<3).length;},vor=klein(seats);if(!vor)return toast('Alle Gruppen sind groß genug, es muss niemand rutschen');
  const R=regelwerk(da,q),L=[];for(const[name,zug]of[['Wenige rutschen',34],['Gleichmäßig verteilen',12]]){let b=null;for(let i=0;i<3;i++){const r=loese(da,q,{zug,R,F,n:9000});if(!b||r.kosten<b.kosten)b=r;}const k=JSON.stringify(b.seats);if(!L.some(x=>JSON.stringify(x.seats)===k))L.push({name,seats:b.seats});}
  if(!L.some(x=>klein(x.seats)<vor))return toast('Hier lässt sich nichts verbessern, ohne Regeln zu brechen');
  setMode('');S.sug={i:0,list:L,neu:lueckenFuellen,grund:'',heute:l.id,klein:v=>klein(v),vor};render();
}
function heuteNehmen(seats){
  const l=aktiv(),x=S.sug;if(!l||l.id!==x.heute){S.sug=null;return render();}const alt=l.heute,p=plan(),n=wechsel(p,seats);l.heute=clone(seats);undoPush('Lücken gefüllt',()=>{if(alt)l.heute=alt;else delete l.heute;});S.sug=null;nbMerken(l);save();render();toast(mehr(n,'Schüler sitzt','Schüler sitzen')+' nur in dieser Stunde anders',true);
}
function heuteWeg(){const l=aktiv();if(!l||!l.heute)return;const alt=l.heute;delete l.heute;undoPush('Zurück auf feste Plätze',()=>{l.heute=alt;});save();render();toast('Alle sitzen wieder auf ihren festen Plätzen',true);}
/* ===== Förderbedarf: Kürzel am Platz und Kopierliste =====
   Sehr persönliche Angaben. Sichtbar nur, wenn „Daten“ an ist, und nie in einem PDF. */
const FB={L:'Lernen',G:'ganzheitliche Entwicklung',A:'Autismus',S:'Sprache',E:'sozial-emotionale Entwicklung',M:'motorische Entwicklung'};
const FBN={L:'Lernen',G:'Ganzheitlich',A:'Autismus',S:'Sprache',E:'Sozial-emotional',M:'Motorik'};
const fbListe=()=>[...Object.keys(FB),...(db.set.fbEigen||[]).filter(k=>!FB[k])];
const fbText=s=>(s.fb||[]).map(k=>FB[k]?k+' ('+FB[k]+')':k).join(', ');
/* Diese Kürzel bekommen beim Kopieren eine eigene Fassung. Am Anfang nur L und G. */
const fbFassung=()=>db.set.fbKopie||['G','L'];
function setFb(s,k){const l=new Set(s.fb||[]);l.has(k)?l.delete(k):l.add(k);s.fb=fbListe().filter(x=>l.has(x));save();}
const fbKnoepfe=s=>h('div',{class:'row',style:'gap:6px'},fbListe().map(k=>h('button',{class:'btn small fbk','aria-pressed':String((s.fb||[]).includes(k)),'aria-label':(FB[k]||k)+' bei '+ganz(s),title:FB[k]||k,on:{click:()=>{setFb(s,k);neu();}}},k)));
/* Wie viele Kopien je Fassung? weg: wer heute fehlt */
function kopien(c,weg=[]){
  const f=fbFassung(),o=new Map([['',[]]]);for(const s of sorted(c)){if(weg.includes(s.id))continue;const k=(s.fb||[]).filter(x=>f.includes(x)).join('+');if(!o.has(k))o.set(k,[]);o.get(k).push(s);}
  return[...o].map(([k,l])=>({k,l})).sort((a,b)=>!!a.k-!!b.k||coll.compare(a.k,b.k));
}
const kopieText=(c,l)=>'Kopien '+c.name+' ('+l.reduce((a,x)=>a+x.l.length,0)+'): '+l.map(x=>x.l.length+' × '+(x.k||'normal')+(x.k?' ('+x.l.map(s=>kurz(s,c)).join(', ')+')':'')).join(', ');
/* Einen Tisch für ein Kürzel vorsehen */
function setTischFb(g,k){const p=plan(),t=p.desks.filter(d=>d.g===g);undoPlan('Tisch zugeordnet');for(const d of t)if(k)d.fb=k;else delete d.fb;S.dirty=true;save();render();toast(k?'Dieser Tisch ist jetzt für '+k+'. „Plätze vorschlagen“ setzt die Schüler dorthin.':'Der Tisch ist wieder für alle',true);}
async function kopiere(t,wo){
  let ok=false;try{await navigator.clipboard.writeText(t);ok=true;}catch(e){const f=h('textarea',{value:t,style:'position:fixed;left:0;top:0;opacity:0'});document.body.append(f);f.select();try{ok=document.execCommand('copy');}catch(_){}f.remove();}
  if(wo)wo.textContent=ok?'Kopiert':'Ging nicht, bitte markieren';toast(ok?'Kopierliste ist in der Zwischenablage':'Kopieren hat nicht geklappt');
}
function fbTeil(c){
    if(!S.data)return h('div',{class:'big'},h('p',{},'Der Förderbedarf ist ausgeblendet.'),h('button',{class:'btn strong',on:{click:()=>{S.data=true;neu();}}},ic('auge',20),'Daten anzeigen'));
    if(!c.students.length)return h('p',{},'Trag zuerst die Namen der Klasse ein.');
    const l=aktiv(c.id),oR=c.id===db.set.cid&&room()?ohneIn(c):[],K=kopien(c,oR),H=l&&l.abs.length?kopien(c,[...l.abs,...oR]):null,da=fbListe().filter(k=>c.students.some(s=>(s.fb||[]).includes(k))),f=fbFassung(),kn=h('button',{class:'btn'},ic('stapel',20),'Liste kopieren');kn.addEventListener('click',()=>kopiere(kopieText(c,H||K),kn));
    const eigen=h('input',{type:'text',maxlength:5,placeholder:'z. B. DaZ','aria-label':'Eigenes Kürzel',style:'width:120px'}),dazu=()=>{const v=eigen.value.trim();if(!v)return eigen.focus();if(fbListe().some(x=>x.toLowerCase()===v.toLowerCase()))return toast('Dieses Kürzel gibt es schon');db.set.fbEigen=[...(db.set.fbEigen||[]),v];save();neu();};
    return[h('div',{class:'kop'},K.map(x=>h('div',{class:x.k?'be':''},h('b',{},x.l.length),h('span',{},x.k||'normal'),x.k?h('small',{},x.l.map(s=>kurz(s,c)).join(', ')):null))),
      oR.length?h('p',{class:'leise',style:'margin:0 0 10px'},mehr(oR.length,'Schüler ist','Schüler sind')+' in „'+room().name+'“ nicht dabei und hier schon abgezogen.'):null,
      H?h('p',{style:'margin:0 0 10px'},h('b',{},'Heute '+(l.abs.length===1?'fehlt 1':'fehlen '+l.abs.length)+', du brauchst: '),H.map(x=>x.l.length+' × '+(x.k||'normal')).join(', ')+'.'):null,
      h('div',{class:'row',style:'margin-bottom:6px'},kn,da.length?[h('span',{},'Eigene Fassung für'),da.map(k=>h('button',{class:'btn small','aria-pressed':String(f.includes(k)),on:{click:()=>{db.set.fbKopie=f.includes(k)?f.filter(x=>x!==k):[...f,k];save();neu();}}},k))]:null),
      h('p',{class:'leise'},Object.entries(FB).map(([k,t])=>k+' = '+t).join(', ')+'.'),
      sorted(c).map(s=>h('div',{class:'li'},h('div',{class:'g'},ganz(s)),fbKnoepfe(s))),
      c.id===db.set.cid&&plan()?[h('h3',{},'Welcher Tisch ist für wen? ('+room().name+')'),(N=>N.length?[N.map(({t,n})=>h('div',{class:'li'},h('div',{class:'g'},tischText(t,n),h('small',{},namenL(idSort(t.map(d=>plan().seats[d.id]).filter(Boolean),c),c)||'frei')),h('div',{class:'row',style:'gap:6px'},['',...(da.length?da:['L','G'])].map(k=>h('button',{class:'btn small'+(k?' fbk':''),'aria-pressed':String((t[0].fb||'')===k),'aria-label':'Tisch '+n+(k?' für '+k:' für alle'),on:{click:()=>{setTischFb(t[0].g,k);neu();}}},k||'alle'))))),h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn strong',on:{click:()=>{alleZu();vorschlagen();}}},ic('tausch',20),'Plätze vorschlagen'))]:h('p',{class:'leise'},'Hier stehen keine Gruppentische. Einzelne Tische ordnest du unter „Sitzordnung“, „Tische“ zu: antippen, dann „Tisch für …“.'))(nummern(plan()))]:null,
      h('h3',{},'Eigenes Kürzel'),h('div',{class:'row'},eigen,h('button',{class:'btn',on:{click:dazu}},'Dazu'),(db.set.fbEigen||[]).map(k=>h('button',{class:'btn small quiet','aria-label':'Kürzel '+k+' löschen',on:{click:async()=>{if(!await frage('Kürzel „'+k+'“ löschen?','Es wird bei allen Schülern in allen Klassen entfernt.','Löschen','Abbrechen',true))return;db.set.fbEigen=db.set.fbEigen.filter(x=>x!==k);if(db.set.fbKopie)db.set.fbKopie=db.set.fbKopie.filter(x=>x!==k);for(const q of db.classes)for(const s of q.students)if(s.fb)s.fb=s.fb.filter(x=>x!==k);save();neu();}}},k,ic('zu',16)))),
      h('p',{class:'leise',style:'margin-top:16px'},'Das Kürzel steht auf dem Sitzplan nur, wenn „Daten“ an ist, und in keinem PDF. Es bleibt auf diesem Gerät und ist in deiner Sicherung enthalten.')];
}
/* ===== Gruppen mit Namen: „Unruhe-Ecke“ oder „Fußball-Clique“ =====
   Eine Gruppe verknüpft alle Mitglieder untereinander, jeder mit jedem. Die Paare stehen als normale Beziehungen in c.rels
   und tragen dort gr = Gruppe. So gelten sie bei allen Vorschlägen, ohne dass im Netz lauter Linien liegen. */
const GF=['#e07a00','#7b4fc4','#0f9b9b','#8a5a2b','#c4a000','#44525c'];
const GART={nie:'geht gar nicht',schlecht:'lieber nicht',gut:'klappt gut','':'nur markieren'};
/* Was beim Setzen für die ganze Gruppe gilt */
const REGEL=[['','Dürfen zusammensitzen','Beim Setzen zählt die Gruppe nicht, sie ist nur farbig markiert.'],['zus','Sollen zusammensitzen','Vorschläge setzen alle an einen Tisch, in Reihen dicht beieinander.'],['schlecht','Lieber auseinander','Vorschläge halten Abstand, wenn es sich einrichten lässt.'],['nie','Müssen auseinander','Vorschläge setzen niemanden aus der Gruppe zusammen an einen Tisch.']],regelVon=g=>g.t==='nie'||g.t==='schlecht'?g.t:g.tisch||g.t==='gut'?'zus':'';
function regelSetz(c,id,k){
  const g=c.gruppen.find(x=>x.id===id);if(!g)return;g.t=k==='zus'?g.t==='gut'?'gut':'':k;if(k==='zus')g.tisch=true;else delete g.tisch;g.ohne=[];if(g.t==='nie'||g.t==='schlecht'){const m=new Set(g.m);c.rels=c.rels.filter(r=>r.gr||g.t==='schlecht'&&r.t==='nie'||!(m.has(r.a)&&m.has(r.b)));}
  gruppenSync(c);save();
}
/* Wie viele Paare der Gruppe sitzen gerade gegen die Regel? */
function regelBruch(c,g){
  const p0=plan(),k=regelVon(g);if(!p0||c.id!==db.set.cid||!k)return 0;const p=ohneS(p0),ix=sitzIx(p,p0.seats),Z=zone(p),L=g.m.filter(s=>s in ix);let n=0;if(k==='zus')return(gruppeSitzt(p,p0.seats,g)||{ok:true}).ok===false?1:0;
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(Z[ix[L[i]]][ix[L[j]]]>=(k==='nie'?2:3))n++;return n;
}
const regelKnoepfe=(an,fn)=>h('div',{class:'row regelz',role:'group','aria-label':'Beim Setzen gilt'},REGEL.map(([k,t])=>h('button',{class:'btn small ns '+({zus:'gut'}[k]||k||'ohne'),'aria-pressed':String(an===k),on:{click:()=>fn(k)}},t)));
function gruppenSync(c){
  const ex=new Set(c.rels.filter(r=>!r.gr).map(r=>paarKey(r.a,r.b))),R={nie:3,schlecht:2,gut:1},m={};c.rels=c.rels.filter(r=>!r.gr);c.gruppen=(c.gruppen||[]).map(g=>({...g,m:g.m.filter(s=>stu(s,c))}));
  for(const g of c.gruppen){if(!g.t)continue;const oh=new Set(g.ohne||[]);for(let i=0;i<g.m.length;i++)for(let j=i+1;j<g.m.length;j++){const k=paarKey(g.m[i],g.m[j]);if(ex.has(k)||oh.has(k))continue;if(!m[k]||R[g.t]>R[m[k].t])m[k]={a:g.m[i],b:g.m[j],t:g.t,gr:g.id};}}
  c.rels.push(...Object.values(m));
}
function relsUndo(c,label){const a=clone(c.rels),g=clone(c.gruppen||[]);undoPush(label,()=>{c.rels=a;c.gruppen=g;});}
/* Trägt für jedes Paar die Beziehung ein. Stärkeres bleibt: gekoppelt bei „klappt gut“, „geht gar nicht“ bei „lieber nicht“ */
function jederMitJedem(c,ids,t){
  const drin=new Set(ids),bleibt=r=>r.gr||!(drin.has(r.a)&&drin.has(r.b))||t==='gut'&&r.t==='paar'||t==='schlecht'&&r.t==='nie';c.rels=c.rels.filter(bleibt);const da=new Set(c.rels.filter(r=>!r.gr).map(r=>paarKey(r.a,r.b)));
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(!da.has(paarKey(ids[i],ids[j])))c.rels.push({a:ids[i],b:ids[j],t});gruppenSync(c);save();
}
const naechsteFarbe=c=>{const z=GF.map((_,i)=>(c.gruppen||[]).filter(g=>g.f===i).length);return z.indexOf(Math.min(...z));};
function gruppeNeu(c,ids,t){
  relsUndo(c,'Gruppe angelegt');c.gruppen=c.gruppen||[];let n=1;while(c.gruppen.some(g=>g.name==='Gruppe '+n))n++;
  const f=naechsteFarbe(c),g={id:uid(),name:'Gruppe '+n,f,t,m:[...ids],ohne:[]},drin=new Set(ids);
  if(t)c.rels=c.rels.filter(r=>r.gr||t==='gut'&&r.t==='paar'||t==='schlecht'&&r.t==='nie'||!(drin.has(r.a)&&drin.has(r.b)));c.gruppen.push(g);gruppenSync(c);save();return g;
}
/* Im Sitzplan sind Gruppen erst markiert, wenn man „Gruppen“ antippt (S.gan). aus = diese eine nie zeigen, auch nicht im Netz */
const starke=c=>S.gan?(c.gruppen||[]).filter(g=>!g.aus):[];
function gruppenZeigen(){const c=cls(),an=S.gan=!starke(c).length;if(an&&c.gruppen.every(g=>g.aus)){for(const g of c.gruppen)g.aus=false;save();}render();toast(an?S.data?'Gruppen sind markiert':'Gruppen erscheinen, sobald „Daten“ an ist':'Gruppen sind ausgeblendet');}
function mGruppe(c,id){
  relsUndo(c,'Gruppe geändert');const tiefe=S.undo.length,da=()=>c.gruppen.find(g=>g.id===id),start=JSON.stringify(c.gruppen),tu=()=>{gruppenSync(c);save();neu();};
  fenster('Gruppe bearbeiten',()=>{const g=da();if(!g)return h('p',{},'Diese Gruppe gibt es nicht mehr.');
    return[feld('Name der Gruppe','text',g.name,v=>{if(v.trim()){g.name=v.trim();save();}},{ph:'z. B. Unruhe-Ecke'}),h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn small','aria-pressed':String(!g.aus),on:{click:()=>{g.aus=!g.aus;tu();}}},ic('auge',18),'Markierung zeigen'),h('span',{class:'leise'},g.aus?'Überall ausgeblendet.':'Farbiger Rahmen im Netz, beim Umsetzen und im Sitzplan.')),
      h('h3',{},'Beim Setzen gilt'),regelKnoepfe(regelVon(g),k=>{regelSetz(c,g.id,k);neu();}),h('p',{class:'leise',style:'margin:8px 0 0'},REGEL.find(r=>r[0]===regelVon(g))[2]+(regelVon(g)==='zus'&&c.id===db.set.cid&&plan()?(n=>n>2&&g.m.length>n?' Hier hat der größte Tisch nur '+n+' Plätze, die Gruppe verteilt sich dann.':'')(Math.max(0,...nummern(plan()).map(x=>x.t.length))):'')),
      (n=>n?h('div',{class:'row regelb'},ic('achtung',20),h('span',{},regelVon(g)==='zus'?'Gerade sitzen sie nicht zusammen.':mehr(n,'Paar sitzt','Paare sitzen')+' gerade zusammen.'),h('button',{class:'btn small strong',on:{click:()=>{alleZu();setMode('sitz');vorschlagen();}}},'Plätze vorschlagen')):null)(regelBruch(c,g)),
      h('h3',{},'Farbe'),h('div',{class:'row'},GF.map((f,i)=>h('button',{class:'gfarb','aria-label':'Farbe '+(i+1),'aria-pressed':String(g.f===i),style:'background:'+f,on:{click:()=>{g.f=i;tu();}}}))),
      h('h3',{},'Wer gehört dazu? '+g.m.length),h('div',{class:'row',style:'gap:7px'},sorted(c).map(s=>h('button',{class:'btn small','aria-pressed':String(g.m.includes(s.id)),on:{click:()=>{g.m=g.m.includes(s.id)?g.m.filter(x=>x!==s.id):[...g.m,s.id];tu();}}},kurz(s,c)))),
      h('div',{class:'row',style:'margin-top:22px'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'),h('button',{class:'btn warn',on:{click:()=>{const g_=c.gruppen.find(x=>x.id===id),weg_=inKorb('Gruppe',g_&&g_.name||'Gruppe',()=>{c.gruppen=c.gruppen.filter(x=>x.id!==id);gruppenSync(c);},{wo:c.name,cid:c.id});zu();korbToast(weg_);}}},ic('muell',20),'Gruppe löschen'))];
  },{w:640,zu:()=>{if(JSON.stringify(c.gruppen)===start&&S.undo.length===tiefe)S.undo.pop();neu();if(S.mode==='sitz'||S.mode==='bez')render();}});
}
/* ===== Umzug zeigen: für die Klasse am Beamer, vom alten Platz zum neuen =====
   Alle zusammen oder Tisch für Tisch. Ein angetippter Name zeigt seinen Weg als Pfeil. */
let UT=[];
const umzStopp=()=>{UT.forEach(clearTimeout);UT=[];$$('.umzt').forEach(x=>x.remove());};
/* Reihenfolge der Tische: Gruppentische nach Nummer, Einzeltische reihenweise von vorn */
function umzTische(p){
  const g=nummern(p).map(({t,n})=>({n:tischText(t,n),ids:t.map(d=>d.id)})),drin=new Set(g.flatMap(x=>x.ids)),ein=fest(p).filter(d=>!drin.has(d.id)).sort((a,b)=>b.y-a.y),R=[];
  for(const d of ein){const l=R[R.length-1];if(l&&Math.abs(l.y-d.y)<p.dh*.6)l.ids.push(d.id);else R.push({y:d.y,ids:[d.id]});}
  return[...R.map((r,i)=>({n:g.length?(r.ids.length>1?'Einzeltische':'Einzeltisch'):(i+1)+'. Reihe',ids:r.ids})),...g];
}
function umzugZeigen(){const p=plan();if(!umzugJetzt(p))return toast('Gerade zieht niemand um');p.ub.g=true;save();setMode('umzug');S.data=false;render();toast('Daten sind für den Beamer ausgeblendet');umzSpiel('alle');}
function umzSpiel(art){
  const p=plan(),c=cls(),u=umzugJetzt(p);if(!u||!S.umz)return;umzStopp();S.umz.wer=null;S.umz.art=art;S.ohneFlug=null;render();
  if(art==='alle')return flug(u.von,u.nach,u.zug,c,true);
  const T=umzTische(p).map(t=>({...t,zug:u.zug.filter(s=>t.ids.includes(u.nach[s].id))})).filter(t=>t.zug.length);let zeit=300;
  for(const t of T){const dauer=2100+t.zug.length*220;flug(u.von,u.nach,t.zug,c,true,zeit,220);
    UT.push(setTimeout(()=>{$$('.umzt').forEach(x=>x.remove());$('#stage').append(h('div',{class:'umzt'},h('b',{},t.n),' '+namenL(idSort(t.zug,c),c)));for(const id of t.ids){const e=$(`.desk[data-id="${id}"]`);if(e){e.append(h('div',{class:'ring hier umzr'}));e.classList.add('sel');}}},zeit),setTimeout(()=>{$$('.umzr').forEach(x=>x.remove());$$('.umzt').forEach(x=>x.remove());},zeit+dauer+700));zeit+=dauer+900;}
}
const umzPfeil=(a0,b0,p,f,dick)=>{const a=vp(a0),b=vp(b0),L=Math.hypot(b.x-a.x,b.y-a.y)||1,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,bg=Math.min(60,L*.14),ex=b.x-ux*p.dw*.3,ey=b.y-uy*p.dh*.3,mx=(a.x+b.x)/2-uy*bg,my=(a.y+b.y)/2+ux*bg,wx=ex-mx,wy=ey-my,W=Math.hypot(wx,wy)||1,cx=wx/W,cy=wy/W,g=dick*3.6,d=`M${a.x} ${a.y}Q${mx} ${my} ${ex} ${ey}`,s=`M${ex-cx*g-cy*g*.62} ${ey-cy*g+cx*g*.62}L${ex} ${ey}L${ex-cx*g+cy*g*.62} ${ey-cy*g-cx*g*.62}`;return`<path d="${d}${s}" stroke="#fff" stroke-width="${dick*1.9}" opacity=".8"/><path d="${d}${s}" stroke="${f}" stroke-width="${dick}"/><circle cx="${a.x}" cy="${a.y}" r="${dick*1.5}" fill="${f}" stroke="#fff" stroke-width="2.5"/>`;};
function umzMal(w,p,c){
  const u=umzugJetzt(p),z=S.umz;if(!u||!z)return;const wer=z.wer?u.zug.filter(s=>s===z.wer):z.wege?u.zug:[];if(!wer.length)return;
  const f=s=>{const x=stu(s,c);return db.set.gfarbe!==false&&x.g==='m'?'#1f6fe0':db.set.gfarbe!==false&&x.g==='w'?'#d92f86':'#44525c';};
  w.append(svg(`<svg class="zlin" width="${WW}" height="${WH}" fill="none" stroke-linecap="round" stroke-linejoin="round">${wer.map(s=>umzPfeil(u.von[s],u.nach[s],p,f(s),z.wer?11:5)).join('')}</svg>`));namenOben(w);
}
function umzTipp(sid){const u=umzugJetzt();umzStopp();if(!u)return;if(!u.zug.includes(sid)){S.umz.wer=null;render();return toast(kurz(stu(sid))+' bleibt sitzen');}S.umz.wer=S.umz.wer===sid?null:sid;render();}
function barUmzug(b,c,p){
  const u=umzugJetzt(p),z=S.umz;b.append(txt(z.wer?h('span',{},h('b',{},kurz(stu(z.wer))),': vom Punkt zum Pfeil.'):(u?mehr(u.zug.length,'Schüler zieht','Schüler ziehen')+' um. ':'')+'Tipp einen Namen an, dann leuchtet sein Weg auf.'),
    btn('Alle zusammen',()=>umzSpiel('alle'),'',{ic:'abspielen',an:z.art==='alle'}),btn('Tisch für Tisch',()=>umzSpiel('tisch'),'',{ic:'abspielen',an:z.art==='tisch'}),btn('Alle Wege',()=>{umzStopp();z.wege=!z.wege;z.wer=null;render();},'',{an:z.wege}),btn('Fertig',()=>setMode(''),'strong'));
}
/* ===== Klassentier: ein Stofftier sitzt bei jemandem, bis es weitergegeben wird. Je Klasse ein- und ausschaltbar. ===== */
const tierName=c=>c&&c.tier&&c.tier.name||'Klassentier';
const tierDa=(c=cls(),rid=db.set.rid)=>!!(c&&c.tier&&c.tier.r&&c.tier.r[rid]);
const tierNeu=()=>({name:'',wer:null,hist:[],r:{}});
/* Früher galt das Tier für die ganze Klasse. Jetzt bleibt es in normalen Räumen da und kommt in Fachräume nur auf Wunsch. */
function tierRaeume(c){const T=c.tier;if(!T||T.r)return;T.r={};if(T.an)for(const r of db.rooms)if(r.typ!=='raster')T.r[r.id]=true;delete T.an;}
function setTier(c,rid,an){c.tier=c.tier||tierNeu();c.tier.r=c.tier.r||{};if(an)c.tier.r[rid]=true;else delete c.tier.r[rid];save();}
function kaffee(){const c=cls(),an=!tierDa(c);setTier(c,db.set.rid,an);render();const n=c.tier.name||'Der Orang-Utan';toast(an?n+' ist jetzt in „'+room().name+'“ dabei':n+' macht in „'+room().name+'“ Pause');}
const tierZahl=(c,sid)=>(c.tier&&c.tier.hist||[]).filter(x=>x.s===sid).length;
function tierGeben(sid){
  const c=cls();if(!tierDa(c)||c.tier.wer===sid)return;const alt=clone(c.tier);c.tier.wer=sid||null;if(sid){c.tier.hist=c.tier.hist||[];c.tier.hist.push({s:sid,d:today(),t:+now()});if(c.tier.hist.length>400)c.tier.hist.shift();}
  undoPush(tierName(c)+' weitergegeben',()=>{c.tier=alt;});save();render();toast(sid?tierName(c)+' sitzt jetzt bei '+kurz(stu(sid)):tierName(c)+' ist wieder beim Pult',true);
}
/* Wer hätte es verdient? Plus und Daumen hoch der letzten Stunde, wer das Tier schon oft hatte, rückt nach hinten */
function tierVorschlag(c){
  const l=aktiv(c.id)||[...db.lessons].filter(x=>x.cid===c.id&&x.ev.length).sort((a,b)=>b.start-a.start)[0];if(!l)return{l:null,wer:[]};const p={};
  for(const e of l.ev){const w={'+':1,u:1,'-':-1,d:-2,H:-1}[e.k];if(w)p[e.s]=(p[e.s]||0)+w;}
  const wer=c.students.filter(s=>!wegIn(l,s.id)&&s.id!==c.tier.wer&&(p[s.id]||0)>0).map(s=>({s:s.id,p:p[s.id],n:tierZahl(c,s.id)})).sort((a,b)=>(b.p-b.n*1.5)-(a.p-a.n*1.5)||a.n-b.n);
  return{l,wer:wer.slice(0,4)};
}
function mTier(){
  const c=cls();if(!c)return;c.tier=c.tier||tierNeu();const rid=db.set.rid;
  fenster(()=>tierName(c),()=>{const T=c.tier,an=tierDa(c,rid),V=an&&S.data?tierVorschlag(c):null,H=[...(T.hist||[])].reverse().filter(x=>stu(x.s,c)),nie=sorted(c).filter(s=>!tierZahl(c,s.id));
    return[h('div',{class:'tierkopf'},orangIcon(96),h('div',{},h('p',{},'Ein Stofftier für die Klasse. Zieh es auf dem Sitzplan auf einen Platz, dann sitzt es dort, bis du es weitergibst.'),h('p',{class:'leise',style:'margin:0 0 6px'},'Wo ist es dabei? Schneller geht es mit dem Kaffeebecher auf dem Pult.'),h('div',{class:'row'},raeumeFuer(c).map(r=>h('button',{class:'btn small','aria-pressed':String(tierDa(c,r.id)),on:{click:()=>{setTier(c,r.id,!tierDa(c,r.id));neu();}}},r.name))))),
      an||Object.keys(T.r||{}).length?[feld('Wie heißt es?','text',T.name||'',v=>{T.name=v.trim();save();neu();},{ph:'z. B. Orang-Utan',style:'margin:12px 0'}),
        h('p',{},T.wer&&stu(T.wer,c)?h('span',{},'Sitzt gerade bei ',h('b',{},ganz(stu(T.wer,c))),'. '):'Sitzt gerade beim Pult. ',T.wer?h('button',{class:'btn small',on:{click:()=>{tierGeben(null);neu();}}},'Zurück zum Pult'):null),
        V?[h('h3',{},'Verdient hätte es'),V.wer.length?V.wer.map(x=>h('div',{class:'li'},h('div',{class:'g'},ganz(stu(x.s,c)),h('small',{},(x.p===1?'1 Punkt':x.p+' Punkte')+' '+(aktiv(c.id)?'in dieser Stunde':'in der letzten Stunde')+', '+(x.n?'hatte es schon '+x.n+'-mal':'hatte es noch nie'))),h('button',{class:'btn small strong',on:{click:()=>{alleZu();tierGeben(x.s);}}},'Geben'))):h('p',{class:'leise'},'Dafür braucht die App erst ein paar Plus oder Daumen hoch in einer Stunde.'),
          h('h3',{},'Bisher'),nie.length?h('p',{class:'leise'},'Noch nie hatten es: '+(nie.length===c.students.length?'alle':nie.map(s=>kurz(s,c)).join(', '))+'.'):null,H.slice(0,12).map(x=>h('div',{class:'li'},h('div',{class:'g'},ganz(stu(x.s,c)),h('small',{},dLang(x.d)))))]:null]:h('p',{class:'leise'},'Gerade in keinem Raum. Auf dem Sitzplan erscheint nichts.')];
  },{w:620,zu:render});
}
/* Auf dem Plan: beim Besitzer an der Tischecke, sonst neben dem Pult */
function malTier(w,p,c,r){
  if(!tierDa(c)||S.entwurf||S.lern||!['','umzug'].includes(S.mode))return;const d=c.tier.wer&&ortVon(c.tier.wer);let v;
  if(d){const{dw,dh}=dm(d,p),e=vp(d),a=-Math.PI/4;v={x:e.x+Math.cos(a)*dw*.52,y:e.y-Math.sin(a)*dh*.44};}else{const q=pultVon(r),e=vp(q);v={x:e.x+q.w/2+34,y:e.y};}
  w.append(h('div',{class:'tier',role:'button','aria-label':tierName(c)+(d?' bei '+kurz(stu(c.tier.wer,c),c):' beim Pult'),style:`left:${v.x}px;top:${v.y}px`},orangIcon(d?46:54)));
}
/* ===== Zufallsgruppen für eine Aufgabe: nur wer heute da ist. Der Sitzplan ändert sich nicht. =====
   Paare mit „geht gar nicht“ landen möglichst nie zusammen, „lieber nicht“ gibt zuerst nach. Das steht nicht auf dem Bildschirm, damit es am Beamer niemand liest. */
const ZF=['#1f6fe0','#d9480f','#2b8a3e','#a61e8a','#b08900','#0b7285','#7048e8','#c92a2a','#5c7a29','#495057'];
/* Wie viele Gruppen? Bei „zu viert“ sollen möglichst viele genau vier haben und niemand allein bleiben */
const zAnzahl=(n,art,k)=>{let g=art==='zahl'?k:Math.max(1,Math.round(n/k));if(art!=='zahl')while(g>1&&Math.floor(n/g)<Math.min(2,k))g--;return clamp(g,1,Math.max(1,n));};
function zLose(c,ids,art,k,vorher=[]){
  const n=ids.length,g=zAnzahl(n,art,k),gr=Array.from({length:g},(_,i)=>Math.floor(n/g)+(i<n%g?1:0)),R={},alt=new Set();for(const r of c.rels)if(!istGut(r.t))R[paarKey(r.a,r.b)]=r.t==='nie'?1000:60;
  for(const x of vorher)for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)alt.add(paarKey(x[i],x[j]));
  const paar=(a,b)=>{const q=paarKey(a,b);return(R[q]||0)+(alt.has(q)?1:0);},misch=()=>{const l=[...ids];for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]];}let i=0;return gr.map(m=>l.slice(i,i+=m));};
  const zu=(s,G,ohne)=>{let w=0;for(const x of G)if(x!==s&&x!==ohne)w+=paar(s,x);return w;};let best=null,bw=1e9;
  for(let v=0;v<12&&bw>0;v++){const G=misch();let w=0;for(const x of G)for(let i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++)w+=paar(x[i],x[j]);
    for(let t=0;t<1500&&w>0&&g>1;t++){const a=Math.random()*g|0,b=Math.random()*g|0;if(a===b)continue;const i=Math.random()*G[a].length|0,j=Math.random()*G[b].length|0,x=G[a][i],y=G[b][j],d=zu(y,G[a],x)+zu(x,G[b],y)-zu(x,G[a])-zu(y,G[b]);if(d<=0){G[a][i]=y;G[b][j]=x;w+=d;}}
    if(w<bw){bw=w;best=G;}}
  return best;
}
function mZufall(){
  const c=cls();if(!c)return;const l=aktiv(),da=raumKl(c).students.filter(s=>!(l&&l.abs.includes(s.id))).map(s=>s.id);if(da.length<4)return toast('Dafür müssen mindestens vier Schüler da sein');
  const Z_=S.zufall=S.zufall||{art:'gross',gross:4,zahl:6};let G=null;const los=()=>{Z_[Z_.art]=clamp(Z_[Z_.art],2,Math.max(2,Z_.art==='zahl'?Math.min(10,Math.floor(da.length/2)):6));G=zLose(c,da,Z_.art,Z_[Z_.art],G||[]);};los();
  fenster('Zufallsgruppen',()=>{const zahl=Z_.art==='zahl',mx=zahl?Math.min(10,Math.floor(da.length/2)):6;
    return[h('div',{class:'row zkopf'},h('div',{class:'seg',role:'group','aria-label':'Wie einteilen?'},[['gross','Schüler je Gruppe'],['zahl','Anzahl der Gruppen']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(Z_.art===k),on:{click:()=>{Z_.art=k;los();neu();}}},t))),
        h('div',{class:'row',style:'gap:6px'},Array.from({length:mx-1},(_,i)=>i+2).map(k=>h('button',{class:'btn small zz','aria-pressed':String(Z_[Z_.art]===k),'aria-label':zahl?k+' Gruppen':k+' Schüler je Gruppe',on:{click:()=>{Z_[Z_.art]=k;los();neu();}}},k))),
        h('button',{class:'btn strong',style:'margin-left:auto',on:{click:()=>{los();neu();}}},ic('wurf',20),'Neu mischen')),
      h('div',{class:'zgrup'},G.map((x,i)=>h('div',{style:'--f:'+ZF[i%ZF.length]},h('b',{},i+1),h('ul',{},idSort(x,c).map(s=>h('li',{},kurz(stu(s,c),c))))))),
      h('p',{class:'leise',style:'margin:10px 0 0'},(l&&l.abs.length?mehr(da.length,'Schüler ist','Schüler sind')+' heute da, wer fehlt, ist nicht dabei. ':mehr(da.length,'Schüler','Schüler')+' eingeteilt. ')+'Der Sitzplan bleibt, wie er ist.')];},{w:980});
}
/* ----- Schülerkarte ----- */
function fotoFeld(s,klasse='foto'){return h('button',{class:klasse,'aria-label':'Foto von '+ganz(s)+' ändern',on:{click:()=>fotoWahl(s)}},fotos[s.id]?h('img',{src:fotos[s.id],alt:''}):[kurz(s).slice(0,1),h('small',{},'Foto hinzufügen')]);}
function mSchueler(sid){
  if(!sid)return;const c=classOf(sid);let f=fachJetzt(c);
  fenster(()=>ganz(stu(sid,c)),()=>{
    const s=stu(sid,c),ep=curEpoch(),l=aktiv(c.id),st=stats(c.id,ep,f),x=st[sid],n=noten(st)[sid],weg=l&&l.abs.includes(sid);
    const wo=h('button',{class:'btn',on:{click:()=>{alleZu();if(c.id===db.set.cid)zielZeigen(sid,true);}}},ic('tausch',20),'Wo passt '+kurz(s,c)+' hin?');
    if(!S.data)return h('div',{class:'big'},fotos[sid]?h('img',{class:'foto',src:fotos[sid],alt:''}):null,h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn strong',on:{click:()=>{S.data=true;neu();}}},ic('auge',20),'Daten anzeigen'),wo));
    const q=(t,k,a)=>h('button',{class:'btn','aria-label':NAMEN[k],on:{click:()=>{addEv(sid,k);neu();}}},a||t);
    const ls=lessonsOf(c.id,ep,f).slice(-24),z=(k,t)=>h('span',{class:'z '+k},t),T={'+':['p','+'],'-':['m','−'],o:['o','○'],H:['h','H']};
    const nk=finK(ep,sid,f);
    return[h('div',{class:'karte'},
      h('div',{style:'display:flex;flex-direction:column;gap:12px;align-items:center'},fotoFeld(s),h('div',{class:'leise'},c.name+(weg?', fehlt heute':'')),fachWahl(c,f,x=>{f=x;neu();}),(q=>q>=STILL?h('div',{class:'stilltext'},ic('still',20),'Seit '+q+' Stunden nicht gemeldet'):null)(still(c,f)[sid])),
      h('div',{},
        h('div',{class:'zahl'},h('div',{},h('b',{},zahl(x.pts)),'Punkte'),h('div',{},h('b',{},kNote(n)),'Notenvorschlag'),
          h('div',{},h('input',{type:'text',value:finL(ep,sid,f),'aria-label':'Meine Note',placeholder:'–',style:'width:76px;font-size:26px;text-align:center;padding:2px;min-height:41px;font-family:var(--fh)',on:{change:e=>{db.finals[nk]=e.target.value.trim();save();}}}),'Meine Note')),
        h('div',{class:'zahl',style:'margin-top:14px'},[[x.p,'Plus'],[x.m,'Minus'],[x.o,'Kreis'],[x.h,'ohne HA'],[x.u,'Daumen hoch'],[x.d,'Daumen runter'],[x.fehl,'gefehlt']].map(([a,b])=>h('div',{},h('b',{style:'font-size:24px'},a),b))),
        h('h3',{},'Heute eintragen'),h('div',{class:'quick'},q('+','+'),q('−','-'),q('○','o'),q('H','H'),q('','u',ic('hoch',24)),q('','d',ic('runter',24)),h('button',{class:'btn',style:'font-size:calc(16px*var(--fs))','aria-pressed':String(!!weg),on:{click:()=>{toggleAbs(sid);neu();}}},weg?'Fehlt heute':'Fehlt'),c.id===db.set.cid&&plan(c.id)?h('button',{class:'btn',style:'font-size:calc(16px*var(--fs))','aria-pressed':String(amSonder(sid,l)!==undefined),on:{click:()=>{sonderplatz(sid);neu();}}},'Sonderplatz'):null))),
      c.id===db.set.cid&&room()?h('div',{class:'row',style:'margin-top:18px'},((da,wo)=>h('button',{class:'btn small','aria-pressed':String(!da),on:{click:()=>{for(const x of dabeiRaeume(c))setDabei(c,x,[sid],!da);neu();toast(kurz(s,c)+' ist in '+wo+(da?' nicht mehr dabei':' wieder dabei'));}}},ic(da?'fehlt':'zu',18),'In '+wo+' nicht dabei'))(!ohneIn(c).includes(sid),fachStatt(c)?uName(c):'„'+room().name+'“'),h('span',{class:'leise'},fachStatt(c)?'Gilt jede Stunde, nur in diesem Fach.':'Gilt jede Stunde, nur in diesem Raum.')):null,
      tSitz(s,c),
      h('h3',{},'Förderbedarf'),fbKnoepfe(s),h('p',{class:'leise',style:'margin:6px 0 0'},(s.fb&&s.fb.length?fbText(s)+'. ':'')+'Die Kopierliste für die Klasse steht unter Menü, „Schüler“, „Förderbedarf“.'),
      (c.wechsel||[]).some(e=>e.zuege.some(z=>z.s===sid))?[h('h3',{},'Umgesetzt'),[...c.wechsel].reverse().filter(e=>e.zuege.some(z=>z.s===sid)).slice(0,8).map(e=>wechselZeile(e,c,sid))]:null,
      h('h3',{},'Verlauf: '+ep.name),kurve(c,s,ep,f),
      ls.length?h('div',{class:'verlauf'},ls.map(k=>h('div',{},k.abs.includes(sid)?z('w','fehlt'):k.ohne&&k.ohne.includes(sid)?z('w','nicht dabei'):k.ev.filter(e=>e.s===sid&&e.k!=='z').map(e=>T[e.k]?z(...T[e.k]):h('span',{class:'z '+e.k},ic(e.k==='u'?'hoch':'runter',18))),h('span',{},dMini(k.d))))):h('p',{class:'leise'},'In dieser Epoche gibt es noch keine Stunde.'),
      tNachbarn(s,c),h('h3',{},'Notizen'),tNotizen(s,c),
      h('div',{class:'row',style:'margin-top:22px'},wo,h('button',{class:'btn',on:{click:()=>pdfBericht(sid,f)}},ic('teilen',20),'Bericht als PDF'),h('button',{class:'btn',on:{click:()=>mName(sid)}},ic('stift',20),'Name ändern'),h('button',{class:'btn',on:{click:()=>{alleZu();if(c.id!==db.set.cid)waehle(c.id,null,true);mNetz(sid);}}},ic('netz',20),'Im Netz zeigen'),deskOf(sid)?h('button',{class:'btn','aria-pressed':String(isFix(sid)),on:{click:()=>{schalteFix([sid]);neu();}}},ic('schloss',20),isFix(sid)?'Platz lösen':'Platz festhalten'):null)];
  },{w:880});
}
/* Schnelle Notiz: das Feld ist gleich aktiv, auf der iPad-Tastatur liegt das Mikrofon zum Diktieren */
function mNotiz(sid){
  const s=stu(sid,classOf(sid));if(!s)return;const f=h('textarea',{lang:'de',placeholder:'z. B. hat heute super erklärt','aria-label':'Notiz zu '+ganz(s),style:'min-height:110px'}),ok=()=>{const t=f.value.trim();if(!t)return f.focus();db.notes.push({id:uid(),s:sid,t:+now(),txt:t});save();zu();toast('Notiz zu '+kurz(s)+' gespeichert');};
  fenster('Notiz zu '+kurz(s),()=>[f,h('p',{class:'leise',style:'margin:8px 0 14px'},'Zum Diktieren auf der iPad-Tastatur auf das Mikrofon tippen und sprechen.'),h('div',{class:'row'},h('button',{class:'btn strong',on:{click:ok}},'Notieren'),h('button',{class:'btn',on:{click:zu}},'Abbrechen'))],{w:520});f.focus();
}
function mDran(s){
  const c=cls();fenster('Dran ist',()=>h('div',{class:'big'},fotos[s.id]?h('img',{class:'foto',src:fotos[s.id],alt:''}):null,h('strong',{},kurz(s,c)),
    S.data?h('div',{class:'quick',style:'justify-content:center'},[['+','+'],['○','o'],['−','-']].map(([t,k])=>h('button',{class:'btn',on:{click:()=>{zu();addEv(s.id,k);}}},t))):null,
    h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn',on:{click:()=>{zu();losen();}}},ic('wurf',20),'Noch einmal'),h('button',{class:'btn',on:{click:()=>{if(S.losWeg)S.losWeg();S.losWeg=null;zu();mZufall();}}},ic('wuerfeln',20),'Gruppen auslosen'),h('button',{class:'btn strong',on:{click:zu}},'Fertig'))),{w:560});
}
function mWerSitzt(d){
  const c=cls(),p=plan();
  const zu0=istZu(d,p);fenster(zu0?'Dieser Platz ist gesperrt':'Wer sitzt hier?',()=>{if(zu0)return[h('p',{},'Hier wird niemand hingesetzt, auch nicht bei Vorschlägen.'),h('button',{class:'btn strong',on:{click:()=>{alleZu();sperrePlatz(d,false);}}},ic('offen',20),'Platz freigeben')];const o=nachVor(raumKl(c)),frei=o.filter(s=>!deskOf(s.id,p)),knopf=s=>h('button',{class:'btn',on:{click:()=>{setzeAuf(s.id,d);standMerken();S.dirty=false;alleZu();}}},kurz(s,c));
    return[frei.length?[h('h3',{style:'margin-top:0'},'Noch ohne Platz'),h('div',{class:'row'},frei.map(knopf))]:null,h('h3',{},'Umsetzen'),h('div',{class:'row'},o.filter(s=>!frei.includes(s)).map(knopf)),h('div',{class:'row',style:'margin-top:20px'},h('button',{class:'btn',on:{click:()=>{alleZu();sperrePlatz(d,true);}}},ic('schloss',20),'Platz sperren, er bleibt frei'))];},{w:640});
}
function mName(sid){
  const s=stu(sid,classOf(sid));let v=s.vor,n=s.nach||'';
  fenster('Name ändern',()=>[h('div',{style:'display:grid;gap:12px;margin-bottom:16px'},feld('Vorname','text',v,x=>v=x.trim()),feld('Nachname','text',n,x=>n=x.trim())),h('button',{class:'btn strong',on:{click:()=>{if(v){if(vnKlein(v)!==vnKlein(s.vor)&&(s.ga||!s.g)){s.g=geschlecht(v)||undefined;s.ga=true;}s.vor=v;s.nach=n;save();}zu();}}},'Speichern')],{w:460});
}
/* ----- Fotos ----- */
function dateiWahl(accept,fn,capture){const i=h('input',{type:'file',accept,capture,style:'display:none'});document.body.append(i);i.addEventListener('change',()=>{const f=i.files[0];i.remove();if(f)fn(f);});i.click();}
function bildAus(datei){return new Promise((ok,no)=>{const u=URL.createObjectURL(datei),b=new Image();b.onload=()=>{ok(b);setTimeout(()=>URL.revokeObjectURL(u),60000);};b.onerror=()=>no(new Error('Bild'));b.src=u;});}
function fotoWahl(s){
  const nehmen=()=>dateiWahl('image/*',async f=>{try{zuschnitt(s,await bildAus(f));}catch(e){toast('Dieses Bild lässt sich nicht öffnen');}});
  if(!fotos[s.id])return nehmen();
  fenster('Foto von '+kurz(s),()=>h('div',{class:'row'},h('button',{class:'btn strong',on:{click:()=>{zu();nehmen();}}},'Neues Foto'),h('button',{class:'btn warn',on:{click:()=>{delete fotos[s.id];Store.del('fotos',s.id);zu();}}},'Foto entfernen')),{w:440});
}
function zuschnitt(s,b){
  const K=300,m0=Math.max(K/b.naturalWidth,K/b.naturalHeight);let z=1,x=(K-b.naturalWidth*m0)/2,y=Math.min(0,(K-b.naturalHeight*m0)*.3),fass=null;
  fenster('Ausschnitt wählen',()=>{
    const img=h('img',{src:b.src,alt:''}),box=h('div',{class:'crop'},img);
    const mal=()=>{const m=m0*z;x=clamp(x,K-b.naturalWidth*m,0);y=clamp(y,K-b.naturalHeight*m,0);img.style.transform=`translate(${x}px,${y}px) scale(${m})`;};mal();
    box.addEventListener('pointerdown',e=>{fass={x:e.clientX-x,y:e.clientY-y};box.setPointerCapture(e.pointerId);});
    box.addEventListener('pointermove',e=>{if(fass){x=e.clientX-fass.x;y=e.clientY-fass.y;mal();}});box.addEventListener('pointerup',()=>fass=null);
    const r=h('input',{type:'range',min:'1',max:'4',step:'0.02',value:String(z),'aria-label':'Größe',on:{input:e=>{const a=z;z=+e.target.value;x=K/2-(K/2-x)*z/a;y=K/2-(K/2-y)*z/a;mal();}}});
    return[box,h('p',{class:'leise',style:'text-align:center;margin:12px auto 0'},'Mit dem Finger verschieben, mit dem Regler vergrößern.'),r,h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn strong',on:{click:()=>{
      const cv=document.createElement('canvas');cv.width=cv.height=320;const m=m0*z;cv.getContext('2d').drawImage(b,-x/m,-y/m,K/m,K/m,0,0,320,320);
      fotos[s.id]=cv.toDataURL('image/jpeg',.84);Store.put('fotos',s.id,fotos[s.id]).catch(()=>toast('Das Foto konnte nicht gespeichert werden'));zu();}}},'Übernehmen'),h('button',{class:'btn',on:{click:zu}},'Abbrechen'))];
  },{w:420,fest:true});
}
/* ----- Klasse und Namen ----- */
function neueKlasse(liste,stunde){
  const std=new Set(stunde?[stunde]:[]);
  if(typeof liste!=='string')liste='';
  let n='',f='',rid=db.rooms[0]&&db.rooms[0].id;const da=db.classes.filter(c=>!c.alt&&c.students.length);fenster('Neue Klasse',()=>{
    const i=h('input',{type:'text',placeholder:'z. B. 10a','aria-label':'Name der Klasse'}),fi=h('input',{type:'text',lang:'de',value:f,placeholder:'z. B. Mathe','aria-label':'Fach'}),los=async()=>{n=i.value.trim();if(!n)return i.focus();f=fi.value.trim();
      const g=db.classes.find(c=>!c.alt&&nrm(c.name)===nrm(n));if(g&&f&&!liste&&!(g.fx||[]).some(x=>gleichF(x.f,f))&&await frage('Die '+g.name+' gibt es schon','Soll „'+f+'“ als weiteres Fach zur '+g.name+' dazu? Dann sind dieselben Schüler gleich dabei.','Fach dazu','Eigene Klasse anlegen')){g.fx=g.fx||[];g.fx.push({f,r:rid,m:1});for(const k of std)db.tt.cells[k]={c:g.id,r:rid,f};S.auto=null;save();MODS.length=0;malFenster();if(S.start)startZu();return waehle(g.id,rid,true,f);}
      const c={id:uid(),name:n,raum:rid,students:[],rels:[],wuensche:[],fx:[{f,r:rid,...(f?{m:1}:{})}]};db.classes.push(c);for(const k of std)db.tt.cells[k]={c:c.id,r:rid,...(f?{f}:{})};if(std.size)S.auto=null;MODS.length=0;malFenster();waehle(c.id,c.raum,true,f);mNamen(c.id,liste);if(!db.set.pin&&!db.set.pinFrage){db.set.pinFrage=true;save();mPin(true);}};
    for(const x of[i,fi])x.addEventListener('keydown',e=>{if(e.key==='Enter')los();});
    const raum=raumWahl(rid,v=>{rid=v;});i.value=n;i.addEventListener('input',()=>{n=i.value;});fi.addEventListener('input',()=>{f=fi.value;});
    return[da.length&&!liste?h('div',{class:'schonda'},h('b',{},'Gibt es die Klasse schon?'),h('p',{class:'leise'},'Dann leg für sie ein weiteres Fach an. Die Schüler sind gleich dabei.'),h('div',{class:'row'},da.map(c=>h('button',{class:'btn small',on:{click:()=>{zu();mFachNeu(c);}}},c.name)))):null,
      h('div',{class:'nkl'},h('div',{style:'display:grid;gap:12px;align-content:start'},h('label',{class:'f'},'Name',i),h('label',{class:'f'},'Fach (freiwillig)',fi),h('label',{class:'f'},'Raum',raum),h('div',{class:'row',style:'margin-top:6px'},h('button',{class:'btn strong',on:{click:los}},'Anlegen'))),
        h('div',{},h('h3',{style:'margin:0 0 2px'},'Wann ist der Unterricht?'),h('p',{class:'leise',style:'margin:0 0 8px'},'Tipp die Stunden an. Der Stundenplan öffnet dann gleich diese Sitzordnung.'),stdGitter(k=>std.has(k),k=>{if(std.has(k))std.delete(k);else std.add(k);neu();},()=>n||'neu')))];},{w:900});
}
/* Alles zu den Schülern an einer Stelle: eine Liste, oben wählt man, was man eintragen will */
const KT=[['alle','Alle'],['jm','Junge/Mädchen'],['foerder','Förderbedarf'],['wunsch','Wünsche und Plätze']];
const sKurz=(s,c)=>[s.g==='m'?'Junge':s.g==='w'?'Mädchen':'',s.fb&&s.fb.length?s.fb.join(' und '):'',...Object.keys(BED).filter(k=>s.bed&&s.bed[k]).map(k=>bedText(s,k)),(w=>w.length?'möchte neben '+namenL(w.map(x=>x.b),c)+' sitzen':'')((c.wuensche||[]).filter(w=>w.a===s.id))].filter(Boolean).join(', ');
function mKlasse(cid,tab='alle'){
  const c=cls(cid),W={wer:''};if(!c)return;let folge=null;
  fenster(()=>'Klasse '+c.name,()=>{const viele=c.students.length>1;if(tab!=='jm')folge=null;else if(!folge){erkenneG(c);folge=sorted(c).sort((a,b)=>!!a.g-!!b.g);}
    return[c.students.length?h('div',{class:'row ktabs'},h('div',{class:'seg',role:'group','aria-label':'Was möchtest du eintragen?'},KT.map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(tab===k),on:{click:()=>{tab=k;W.wer='';neu();}}},t)))):null,
      tab==='jm'?gTeil(c,folge.filter(s=>stu(s.id,c))):tab==='foerder'?fbTeil(c):tab==='wunsch'?(viele?wTeil(c,W):h('p',{},'Trag zuerst mindestens zwei Schüler ein.')):alleTeil(c,cid)];},{w:820});
}
function alleTeil(c,cid){return[
    h('div',{class:'row',style:'margin-bottom:8px'},h('button',{class:'btn strong',on:{click:()=>mNamen(cid)}},ic('plus',20),'Namen eintragen'),h('button',{class:'btn',on:{click:()=>mStunden(c)}},ic('uhr',20),'Stunden im Stundenplan'),c.students.length?h('button',{class:'btn',on:{click:()=>neuesJahr(cid)}},ic('hut',20),'Ins neue Schuljahr'):null),
    h('h3',{},mehr(c.students.length,'Schüler','Schüler')),
    sorted(c).map(s=>h('div',{class:'li'},h('button',{class:'x',style:'overflow:hidden;padding:0','aria-label':'Foto von '+ganz(s),on:{click:()=>fotoWahl(s)}},fotos[s.id]?h('img',{src:fotos[s.id],alt:'',style:'width:44px;height:44px;object-fit:cover'}):ic('kamera',20)),h('button',{class:'g kname',on:{click:()=>mSchueler(s.id)}},ganz(s),S.data?h('small',{},sKurz(s,c)):null),
      h('button',{class:'x','aria-label':'Name ändern',on:{click:()=>mName(s.id)}},ic('stift',20)),
      h('button',{class:'x','aria-label':ganz(s)+' löschen',on:{click:async()=>{if(!await frage(ganz(s)+' löschen?','Einträge, Notizen und Foto gehen mit. Alles bleibt 30 Tage im Papierkorb und lässt sich zurückholen.','Löschen','Abbrechen',true))return;const x=inKorb('Schüler',ganz(s),()=>loescheSchueler(c,s.id),{sids:[s.id],wo:c.name,cid:c.id});neu();render();korbToast(x);}}},ic('muell',20)))),
    (S.korb||[]).some(x=>x.cid===cid)?h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn small',on:{click:()=>mKorb(cid)}},ic('muell',18),'Papierkorb dieser Klasse ('+S.korb.filter(x=>x.cid===cid).length+')')):null,
    h('h3',{},'Name der Klasse'),h('div',{style:'max-width:320px'},feld('Name','text',c.name,v=>{if(v.trim()){c.name=v.trim();save();neu();render();}})),
    (()=>{const u=c.id===db.set.cid&&!c.alt&&reiter().find(x=>x.c===c&&gleichF(x.f,fachJetzt(c)));if(!u||reiter().length<2)return null;const R=reiter().map(x=>x.id),i=R.indexOf(u.id);return[h('h3',{},'Platz in der Leiste oben'),h('div',{class:'row'},h('button',{class:'btn small',disabled:i<1,on:{click:()=>{reiterRuecke(u.id,-1);neu();}}},ic('links',18),'Nach links'),h('button',{class:'btn small',disabled:i>R.length-2,on:{click:()=>{reiterRuecke(u.id,1);neu();}}},'Nach rechts'),h('button',{class:'btn small',on:{click:()=>{reiheSetz(reiter().sort((a,b)=>a.c.name.localeCompare(b.c.name,'de',{numeric:true})||fachZeig(a.f).localeCompare(fachZeig(b.f),'de')).map(x=>x.id),'Nach Namen sortiert');neu();}}},'Alle nach Namen')),h('p',{class:'leise',style:'margin:8px 0 0'},'Schneller geht es oben: '+uName(c)+' kurz halten und schieben. Die Übersicht übernimmt die Reihenfolge.')];})(),
    fachTeil(c),
    h('div',{class:'row',style:'margin-top:24px'},h('button',{class:'btn warn',on:{click:async()=>{if(!await frage('Klasse '+c.name+' löschen?','Alle Schüler, Stunden, Noten und Sitzpläne dieser Klasse gehen mit. Alles bleibt 30 Tage im Papierkorb und lässt sich zurückholen.','Klasse löschen','Abbrechen',true))return;
      const weg_=inKorb('Klasse',c.name,()=>{for(const s of [...c.students])loescheSchueler(c,s.id);db.classes=db.classes.filter(x=>x!==c);db.lessons=db.lessons.filter(l=>l.cid!==cid);db.termine=(db.termine||[]).filter(t=>t.c!==cid);for(const T of['plans','entwurf'])for(const k in db[T])if(k.startsWith(cid+'|'))delete db[T][k];for(const k in db.tt.cells)if(db.tt.cells[k].c===cid)delete db.tt.cells[k];},{sids:c.students.map(s=>s.id),wo:mehr(c.students.length,'Schüler','Schüler'),cid});
      const u_=S.undo.pop();S.undo=[];MODS.length=0;malFenster();{const k=db.classes.find(x=>!x.alt)||db.classes[0];if(k)waehle(k.id);else{db.set.cid=null;setMode('');}}save();if(u_)S.undo.push(u_);if(S.start)malStart();korbToast(weg_);}}},ic('muell',20),'Klasse löschen'))];
}
function loescheSchueler(c,sid){
  for(const T of[db.plans,db.entwurf||{}])for(const k in T)if(T[k]){if(T[k].tabu)delete T[k].tabu[sid];if(T[k].an)delete T[k].an[sid];}
  c.students=c.students.filter(s=>s.id!==sid);c.rels=c.rels.filter(r=>r.a!==sid&&r.b!==sid);if(c.tier){if(c.tier.wer===sid)c.tier.wer=null;c.tier.hist=(c.tier.hist||[]).filter(x=>x.s!==sid);}c.gruppen=(c.gruppen||[]).map(g=>({...g,m:g.m.filter(x=>x!==sid),ohne:(g.ohne||[]).filter(k=>!k.split('|').includes(sid))}));c.wuensche=(c.wuensche||[]).filter(r=>r.a!==sid&&r.b!==sid);c.wechsel=(c.wechsel||[]).map(e=>({...e,haupt:e.haupt.filter(x=>x!==sid),zuege:e.zuege.filter(z=>z.s!==sid).map(z=>({s:z.s,vor:z.vor.filter(x=>x!==sid),nach:z.nach.filter(x=>x!==sid)})),weg:e.haupt.length===1&&e.haupt[0]===sid})).filter(e=>e.zuege.length&&!e.weg);db.notes=db.notes.filter(n=>n.s!==sid);
  for(const l of db.lessons)if(l.cid===c.id){l.ev=l.ev.filter(e=>e.s!==sid);l.abs=l.abs.filter(a=>a!==sid);if(l.sonder)for(const d in l.sonder)if(l.sonder[d]===sid)delete l.sonder[d];}
  c.nb=(c.nb||[]).map(x=>{const o={...x.o};delete o[sid];return{...x,o,p:x.p.filter(q=>!q.split('|').includes(sid))};});for(const l of db.lessons)if(l.heute)for(const d in l.heute)if(l.heute[d]===sid)delete l.heute[d];for(const k in db.entwurf)if(k.startsWith(c.id+'|')){const e=db.entwurf[k];for(const d in e.seats)if(e.seats[d]===sid)delete e.seats[d];e.fix=(e.fix||[]).filter(s=>s!==sid);}
  for(const k in db.plans)if(k.startsWith(c.id+'|')){const aus=q=>{for(const d in q)if(q[d]===sid)delete q[d];};aus(db.plans[k].seats);db.plans[k].fix=(db.plans[k].fix||[]).filter(s=>s!==sid);for(const v in db.plans[k].merk||{})aus(db.plans[k].merk[v]);(db.plans[k].hist||[]).forEach(x=>aus(x.s.seats));}
  for(const k in db.finals)if(k.endsWith('|'+sid))delete db.finals[k];
  delete fotos[sid];Store.del('fotos',sid);S.undo=[];
}
const KOPF=/^(name|namen|vorname|nachname|nr|klasse|schüler\S*|lehrer\S*|datum|kurs|liste|klassenliste|geb\S*|geburtsdatum|unterschrift|stand|seite)$/i;
/* Komma: „Anna, Ben, Clara“ sind drei Namen, eine Liste aus „Müller, Anna“ pro Zeile bleibt Nachname, Vorname.
   Bei genau zwei Teilen entscheidet die Vornamenliste für die ganze Eingabe gemeinsam. */
function kommaArt(zeilen){
  const zwei=zeilen.map(z=>z.split(',').map(t=>t.replace(/[\d.()]+/g,' ').trim()).filter(t=>t.length>1)),z2=zwei.filter(t=>t.length===2);if(!z2.length||zwei.some(t=>t.length>2))return'liste';
  let nv=0,li=0;for(const[a,b]of z2){const A=istVorname(a),B=istVorname(b);if(B&&!A)nv++;else if(A||/\s/.test(a)&&/\s/.test(b))li++;else if(z2.length>1)nv+=.5;else li++;}
  return nv>li||nv===li&&z2.length>1?'nv':'liste';
}
function leseNamen(text,folge,komma){
  const out=[],putz=z=>z.replace(/[\t;|]+/g,' ').replace(/^[^\p{L}]+/u,'').replace(/[\d_()\[\]{}<>=+*#"“”„~^°|\\/:!?]+/g,' ').replace(/[\s.,–—-]+$/,'').replace(/\s+/g,' ').trim();
  let zeilen=text.split(/\r?\n/).map(z=>z.replace(/\b\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}\b.*$/,'')).filter(z=>z.trim())
    /* Tabellen aus Excel oder der Schulverwaltung: Spalten wie Klasse oder m/w weglassen */
    .map(z=>/[;\t]/.test(z)?z.split(/[;\t]/).map(x=>x.trim()).filter(x=>(x.match(/\p{L}/gu)||[]).length>1&&!/^(männlich|weiblich|divers)$/i.test(x)).join(', '):z);
  const mit=zeilen.filter(z=>z.includes(',')),art=komma||kommaArt(mit);out.art=mit.length?art:'';out.zwei=mit.some(z=>z.split(',').filter(t=>/\p{L}{2}/u.test(t)).length===2);
  const einer=(z,nv)=>{
    z=putz(z);if(z.replace(/[^\p{L}]/gu,'').length<2)return;
    const w=z.split(/[\s,.]+/).filter(Boolean);if(w.every(x=>KOPF.test(x))||KOPF.test(w[0]))return;
    let vor,nach;
    if(nv&&z.includes(',')){[nach,vor]=z.split(',').map(x=>x.trim());if(!vor){vor=nach;nach='';}}
    else{const t=z.split(' ');if(t.length===1){vor=t[0];nach='';}
      else if(folge==='nv'){let i=1;while(i<t.length-1&&/^(von|van|de|der|den|el|al|da|di|zu|dos|la|le)$/i.test(t[i-1]))i++;nach=t.slice(0,i).join(' ');vor=t.slice(i).join(' ');}
      else{let i=t.length-1;while(i>1&&/^(von|van|de|der|den|el|al|da|di|zu|dos|la|le)$/i.test(t[i-1]))i--;vor=t.slice(0,i).join(' ');nach=t.slice(i).join(' ');}}
    /* zweimal nur „Leon“ in einer Eingabe sind zwei Kinder, der ganze Name doppelt ist eines */
    const da=out.filter(o=>o.vor.toLowerCase()===vor.toLowerCase());if(nach&&da.some(o=>o.nach.toLowerCase()===nach.toLowerCase()))return;if(!nach&&da.some(o=>!o.nach))nach=String(da.filter(o=>!o.nach||/^\d+$/.test(o.nach)).length+1);
    out.push({vor,nach});
  };
  for(const z of zeilen){if(z.includes(',')&&art==='liste')z.split(/,|\s+und\s+/i).forEach(t=>einer(t));else einer(z,true);}
  return out;
}
function mNamen(cid,liste){
  const c=cls(cid);let text=typeof liste==='string'?liste:'',folge='vn',meld='',komma='';
  fenster('Namen für '+c.name,()=>{
    const vor=h('div',{class:'leise',style:'margin:8px 0 14px;min-height:22px'}),knopf=h('button',{class:'btn strong'}),ta=h('textarea',{style:'min-height:220px','aria-label':'Namen, einer pro Zeile',placeholder:'Mit Komma getrennt oder einer pro Zeile, z. B.\nMila, Jonas, Leon Meier, Leon Schulz\noder\nMila Berger\nJonas Klein',value:text});
    const kreihe=h('div',{class:'row',style:'margin-bottom:12px'}),kn=(k,x)=>h('button',{class:'btn small','aria-pressed':String(leseNamen(text,folge,komma).art===k),on:{click:()=>{komma=k;zeig();}}},x);
    const zeig=()=>{text=ta.value;const l=leseNamen(text,folge,komma),k={students:l.map((n,i)=>({id:'n'+i,...n}))},g=l.map(n=>geschlecht(n.vor)),m=g.filter(x=>x==='m').length,w=g.filter(x=>x==='w').length,off=l.length-m-w;
      vor.replaceChildren(...(meld?[meld]:l.length?[h('b',{},mehr(l.length,'Name','Namen')+' erkannt'),': '+mehr(m,'Junge','Jungen')+', '+w+' Mädchen'+(off?', '+off+' noch offen':'')+'.',h('div',{class:'namen'},k.students.map(s=>h('span',{},kurz(s,k)+(s.nach&&kurz(s,k)===s.vor?' '+s.nach:''))))]:[]));
      kreihe.hidden=!l.zwei;if(l.zwei)kreihe.replaceChildren(h('span',{},'Das Komma trennt'),kn('liste','einzelne Namen'),kn('nv','Nachname, Vorname'));knopf.disabled=!l.length;knopf.textContent=l.length?mehr(l.length,'Namen','Namen')+' übernehmen':'Übernehmen';};
    ta.addEventListener('input',()=>{meld='';zeig();});setTimeout(zeig);
    knopf.addEventListener('click',()=>{const l=leseNamen(text,folge,komma);let neuN=0;for(const n of l){if(c.students.some(s=>s.vor.toLowerCase()===n.vor.toLowerCase()&&(s.nach||'').toLowerCase()===n.nach.toLowerCase()))continue;c.students.push({id:uid(),...n});neuN++;}
      if(neuN)c.gok=false;erkenneG(c);save();MODS.length=0;malFenster();render();const p=plan(cid);
      if(cid!==db.set.cid)return;if(!p||!p.desks.length)mAufstellen();else{setMode('sitz');toast(mehr(neuN,'Schüler','Schüler')+' dazu. Jetzt auf Plätze ziehen oder „Alle setzen“.');}});
    return[h('p',{},'Tipp die Namen ein, füg eine Liste ein oder fotografier eine gedruckte Namensliste.'),
      h('div',{class:'row',style:'margin-bottom:12px'},h('button',{class:'btn',on:{click:()=>dateiWahl('image/*',async f=>{
        const setze=(m)=>{meld=m;vor.textContent=m;};knopf.disabled=true;
        try{setze('Die Texterkennung wird geladen …');const t=await texterkennung(f,p=>setze('Liste wird gelesen: '+Math.round(p*100)+' %'));ta.value=(ta.value.trim()?ta.value.trim()+'\n':'')+t.trim();meld='';zeig();if(!leseNamen(ta.value,folge,komma).length)setze('Auf dem Foto wurden keine Namen erkannt. Am besten gerade von oben und bei gutem Licht fotografieren.');}
        catch(e){setze('Die Texterkennung ließ sich nicht laden, dafür braucht das iPad Internet. Ohne Internet: lange ins Textfeld tippen und „Text scannen“ wählen.');zeigKnopf();}
        function zeigKnopf(){knopf.disabled=!leseNamen(ta.value,folge,komma).length;}})}},ic('kamera',20),'Liste fotografieren'),
        h('span',{class:'leise',style:'flex:1;min-width:240px'},'Das Foto bleibt auf dem Gerät. Bitte die Namen danach prüfen.')),
      ta,vor,kreihe,h('div',{class:'row',style:'margin-bottom:16px'},h('span',{},'Bei Vor- und Nachnamen steht zuerst der'),h('button',{class:'btn small','aria-pressed':String(folge==='vn'),on:{click:()=>{text=ta.value;folge='vn';neu();}}},'Vorname'),h('button',{class:'btn small','aria-pressed':String(folge==='nv'),on:{click:()=>{text=ta.value;folge='nv';neu();}}},'Nachname')),knopf];
  },{w:680,fest:true});
}
const OCR='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/';
function skript(src){return new Promise((ok,no)=>{const s=h('script',{src});s.onload=ok;s.onerror=()=>{s.remove();no(new Error('Laden'));};document.head.append(s);});}
async function texterkennung(datei,fortschritt){
  if(!window.Tesseract)await skript(OCR+'tesseract.min.js');
  const b=await bildAus(datei),m=Math.min(1,2400/Math.max(b.naturalWidth,b.naturalHeight)),cv=document.createElement('canvas');cv.width=b.naturalWidth*m;cv.height=b.naturalHeight*m;
  const x=cv.getContext('2d');x.drawImage(b,0,0,cv.width,cv.height);
  const w=await Tesseract.createWorker('deu',1,{workerPath:OCR+'worker.min.js',corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1',langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/deu@1.0.0/4.0.0_best_int',logger:e=>{if(e.status==='recognizing text')fortschritt(e.progress);}});
  try{return(await w.recognize(cv)).data.text;}finally{w.terminate();}
}
/* ----- Beziehungen als Liste ----- */
function mPaare(cid){
  const c=cls(cid);let a='',b='',t='nie';
  fenster('Wer passt zusammen?',()=>{const o=[['','Schüler wählen'],...sorted(c).map(s=>[s.id,ganz(s)])];
    if(c.students.length<2)return h('p',{},'Trag zuerst mindestens zwei Schüler ein.');
    return[h('p',{},'Paare mit „geht gar nicht“ setzt die App nie nebeneinander oder an denselben Gruppentisch. Geht es nicht auf, gibt zuerst „lieber nicht“ nach, sonst fragt sie dich. Paare mit „klappt gut“ bleiben möglichst zusammen. „Gekoppelt“ ist stärker: Diese zwei willst du nebeneinander haben, die App setzt sie bei jedem Vorschlag zusammen.'),
      h('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px'},auswahl(o,a,v=>a=v,'Erster Schüler'),auswahl(o,b,v=>b=v,'Zweiter Schüler')),
      h('div',{class:'row',style:'margin-bottom:18px'},Object.entries(PAAR).reverse().map(([k,x])=>h('button',{class:'btn small','aria-pressed':String(t===k),on:{click:()=>{t=k;neu();}}},x)),h('button',{class:'btn strong',style:'margin-left:auto',on:{click:()=>{if(!a||!b||a===b)return toast('Wähl zwei verschiedene Schüler');setPaar(c,a,b,t);a=b='';neu();}}},'Eintragen')),
      (c.gruppen||[]).length?[h('h3',{},'Gruppen'),c.gruppen.map(g=>h('button',{class:'li tap',on:{click:()=>mGruppe(c,g.id)}},h('i',{class:'gpunkt',style:'background:'+GF[g.f]}),h('div',{class:'g'},g.name,h('small',{},GART[g.t]+': '+namenL(idSort(g.m,c),c))),ic('stift',20))),h('h3',{},'Einzelne Paare')]:null,
      c.rels.some(r=>!r.gr)?['paar','gut','schlecht','nie'].map(k=>c.rels.filter(r=>r.t===k&&!r.gr).map(r=>h('div',{class:'li'},svg(`<svg aria-hidden="true" width="38" height="12" stroke="${LF[k]}" stroke-width="${k==='nie'?9:k==='paar'?3.5:4}" stroke-linecap="round" ${k==='schlecht'?'stroke-dasharray="7 8"':''}><path d="${k==='paar'?'M5 2.500H33M5 9.500H33':'M5 6H33'}"/></svg>`),h('div',{class:'g'},kurz(stu(r.a,c),c)+' und '+kurz(stu(r.b,c),c),h('small',{},PAAR[k])),h('button',{class:'x','aria-label':'Entfernen',on:{click:()=>{setPaar(c,r.a,r.b,null);neu();}}},ic('zu',20))))):h('p',{class:'leise'},'Noch nichts eingetragen.')];},{w:660});
}
function wTeil(c,W){
    const l=sorted(c),mein=s=>(c.wuensche||[]).filter(w=>w.a===s.id);
    if(W.wer){const s=stu(W.wer,c),hat=new Set(mein(s).map(w=>w.b));return[h('h3',{style:'margin-top:0'},ganz(s)+' braucht einen Platz'),bedKnoepfe(s),h('p',{class:'leise',style:'margin-top:8px'},'Solche Plätze berücksichtigt die App immer, zum Beispiel wenn jemand schlecht sieht.'),h('h3',{},'Und möchte gern neben'),
      h('div',{class:'row'},nachVor(c).filter(x=>x.id!==W.wer).map(x=>h('button',{class:'btn small','aria-pressed':String(hat.has(x.id)),on:{click:()=>{setWunsch(c,W.wer,x.id,!hat.has(x.id));neu();}}},kurz(x,c)))),h('div',{class:'row',style:'margin-top:20px'},h('button',{class:'btn strong',on:{click:()=>{W.wer='';neu();}}},'Weiter'))];}
    return[h('p',{},'Trag ein, was jemand beim Sitzen braucht und neben wem er gern säße. Wünsche zählen bei Vorschlägen nur leicht, deine roten Paare gehen immer vor.'),
      l.map(s=>h('button',{class:'li tap',on:{click:()=>{W.wer=s.id;neu();}}},h('div',{class:'g'},ganz(s),h('small',{},[Object.keys(BED).filter(k=>s.bed&&s.bed[k]).map(k=>bedText(s,k)).join(', ').replace(/^(?=.)/,'braucht einen Platz '),mein(s).length?'möchte neben '+namenL(mein(s).map(w=>w.b),c)+' sitzen':''].filter(Boolean).join('; ')||'nichts eingetragen')),ic('pfeil',20)))];
}
/* ----- Tische aufstellen, Vorlagen, echte Maße, frühere Pläne ----- */
function miniPlan(s,r=room()){
  const dr=stil(r)==='drauf',o=s.desks.map(d=>{const v=vp(d),{dw,dh}=dm(d,s);return`<g transform="translate(${v.x} ${v.y}) rotate(${v.r})"><rect x="${-dw/2+2}" y="${-dh/2+2}" width="${dw-4}" height="${dh-4}" rx="5" fill="${d.sonder?'#ffd9a8':dr?'#ecd0a0':s.seats&&s.seats[d.id]?'#a9d8ff':'#fff'}" stroke="${dr?'#8a5f2a':'#1a1a1a'}" stroke-width="${dr?3:5}"/><rect transform="rotate(${d.q||0})" x="${-dw*.2}" y="${-(quer(d)?dw:dh)/2-13}" width="${dw*.4}" height="11" rx="5" fill="${dr?'#33688f':'#7a8794'}"/></g>`;}).join(''),q0=pultVon(r),q=vp(q0);
  return svg(`<svg class="mini" aria-hidden="true" viewBox="-6 -6 ${WW+12} ${WH+12}">${o}<g transform="translate(${q.x} ${q.y}) rotate(${q.r})"><rect x="${-q0.w/2}" y="${-q0.h/2}" width="${q0.w}" height="${q0.h}" rx="8" fill="${dr?'#a87342':'#ffd84d'}" stroke="${dr?'none':'#1a1a1a'}" stroke-width="5"/></g></svg>`);
}
/* Vorlagen gehören zum Raum. Beim Wechsel rückt die Klasse nach; saß sie dort schon einmal, gilt die alte Ordnung wieder. */
function nimmVorlage(v){
  const p=plan(),c=cls();if(p&&p.desks.length){standMerken(p,true);undoPlan('Vorlage '+v.name);}
  const np=setzePlan(clone(v.s),undefined,undefined,v.id);S.sel=null;S.dirty=true;save();alleZu();
  const o=S.rallg?0:raumKl(c).students.filter(s=>!deskOf(s.id,np)).length;if(!np.hist&&!S.rallg)np.hist=[];render();toast('Aufbau „'+v.name+'“'+(o?'. '+mehr(o,'Schüler hat','Schüler haben')+' keinen Platz.':''),true);
}
/* ===== Raumvorlagen und „Alles löschen“ ===== */
/* Platzgröße und Wände, je nach Raum in echten Maßen oder gezeichnet */
function vorlMass(r){const W=wand(r),t=tm(r);return{W,dw:W.s?r.mass.tb/100*W.s:t.TW,dh:W.s?r.mass.tt/100*W.s:t.TH,unten:W.s?W.y1-1.35*W.s:BODEN-14,echt:!!W.s};}
const vorlPlan=(desks,m)=>({desks,dw:m.dw,dh:m.dh,cfg:null,raster:false,echt:m.echt,wand:{x0:m.W.x0,y0:m.W.y0,x1:m.W.x1,y1:m.W.y1}});
/* Zweiertische in Reihen, alle mit Blick zur Tafel */
function zweier(n,r){
  const m=vorlMass(r),{W,dw,dh}=m,z0=Math.ceil(n/2),sp=z0>15||(m.unten-W.y0)/Math.ceil(z0/3)<dh+30?4:3,zl=Math.ceil(z0/sp),frei=(W.x1-W.x0-sp*2*dw)/(sp+1),px=2*dw+Math.min(frei,dw*1.5),py=Math.min(dh*1.75,(m.unten-W.y0-6)/zl),D=[];
  for(let i=0;i<z0;i++){const q=Math.floor(i/sp),im=Math.min(sp,z0-q*sp),x=(W.x0+W.x1)/2+(i%sp-(im-1)/2)*px,y=m.unten-dh/2-q*py,g=uid();for(const s of[-.5,.5])D.push({id:uid(),x:x+s*dw,y,r:0,g});}
  return vorlPlan(D,m);
}
/* Hufeisen: alle sitzen außen und schauen nach innen, vorn offen zur Tafel. Reicht ein Bogen nicht, steht ein zweiter darin. */
function hufeisen(n,r){
  const m=vorlMass(r),{W,dw,dh}=m,mx=(W.x0+W.x1)/2,stuhl=dh*.42,D=[],satz=(x,y,w)=>{const id=uid();D.push({id,x,y,r:w,g:id});};let rest=n,oben=W.y0+stuhl+4,halb=(W.x1-W.x0)/2-stuhl-6;
  for(let k=0;k<3&&rest>0;k++){
    const bmax=Math.max(1,Math.floor(2*halb/dw)),amax=Math.max(0,Math.floor((m.unten-oben-dh-8)/dw)),voll=bmax+2*amax,a=rest>=voll?amax:Math.min(amax,Math.max(0,Math.round(rest*.25))),b=Math.min(bmax,rest-2*a);
    for(let i=0;i<b;i++)satz(mx+(i-(b-1)/2)*dw,oben+dh/2,0);const ax=Math.max(b,3)*dw/2-dh/2;
    for(let i=0;i<a;i++){const y=oben+dh+8+dw*(i+.5);satz(mx-ax,y,-90);satz(mx+ax,y,90);}
    rest-=b+2*a;oben+=dh+stuhl+dh*.75;halb=ax-dh/2-stuhl-dh*.65;if(halb<dw)break;
  }
  return vorlPlan(D,m);
}
const RVORL=[
  {t:'Reihen, 5 links und 5 rechts',f:(n,r)=>reihen(3,5,5,r)},
  {t:'Vierertische',f:(n,r)=>gruppen(4,Math.ceil(n/4),r)},
  {t:'Sechsertische',f:(n,r)=>gruppen(6,Math.ceil(n/6),r)},
  {t:'Zweiertische',f:zweier},
  {t:'Einzeltische',f:(n,r)=>gruppen(1,n,r)},
  {t:'Hufeisen',f:hufeisen}];
/* Bilder der Vorlagen, gleich passend zur Größe der Klasse */
function vorlKacheln(){
  const r=room(),n=raumKl().students.length,k=n||28;
  return h('div',{class:'rwahl vorlw'},RVORL.map(v=>{const q=v.f(k,r),m=q.desks.length,f=n-m;return h('button',{disabled:!!r.zu,on:{click:()=>vorlageNehmen(v,q)}},miniPlan(q,r),v.t,h('small',{},mehr(m,'Platz','Plätze')+(f>0?', '+f+(f===1?' fehlt':' fehlen'):zuEng(q,r)?', wird eng':'')));}));
}
function vorlageNehmen(v,q){
  if(room().zu)return toast('Der Raum ist abgeschlossen. Unter „Sitzordnung“, „Tische“ lässt er sich aufschließen.');alleZu();const nur=raumTrennen(),r=room(),p=plan();
  if(p){standMerken(p,true);undoPlan('Raumvorlage');}else{const k=planKey();undoPush('Raumvorlage',()=>{delete db.plans[k];});}
  const np=setzePlan(q);if(q.cfg)r.cfg={...q.cfg};if(!r.digi&&!waende(r).some(t=>t.t==='tafel'))r.wand.push({id:uid(),t:'tafel',s:2,f:.5});
  S.sel=null;S.dirty=true;save();alleZu();const o=S.rallg?0:raumKl().students.filter(s=>!deskOf(s.id,np)).length;render();
  toast('„'+v.t+'“ steht'+(S.rallg?'':o?'. '+mehr(o,'Schüler hat','Schüler haben')+' noch keinen Platz.':'. Die Schüler sind mit umgezogen.')+nur,true);
}
/* Den Raum leeren: nur die Schüler, alle Tische oder wirklich alles. Der alte Stand liegt danach im Papierkorb. */
function mRaumLeer(){
  const c=cls(),r=room(),p=plan();if(!p)return;const T='<path d="M24 20h16v12H24zM40 20h16v12H40zM66 20h16v12H66zM82 20h16v12H82zM24 42h16v12H24zM40 42h16v12H40zM66 42h16v12H66zM82 42h16v12H82z" fill="#fff" stroke="#7f8fa5" stroke-width="1.500"/>',W='<path d="M44 73h32" stroke="#1f7a55" stroke-width="5" stroke-linecap="round"/><path d="M4 18v16M4 46v16" stroke="#6bb4f0" stroke-width="5"/><path d="M116 22v18" stroke="#c08a4e" stroke-width="5"/>',P='<rect x="46" y="60" width="28" height="8" rx="2" fill="#26355f"/>',b=i=>svg(`<svg aria-hidden="true" viewBox="0 0 120 80"><rect width="120" height="80" rx="4" fill="#f4e9d8"/>${i}</svg>`);
  const s=Object.keys(p.seats).length,t=p.desks.length,E_=einr(r),w=E_.w.length+E_.d.length+(r.digi?1:0),k=(bild,n,u,was,aus)=>h('button',{disabled:aus,on:{click:()=>raumLeeren(was)}},b(bild),n,h('small',{},u));
  fenster('Was soll weg?',()=>[h('div',{class:'rwahl vorlw'},
      k(T+W+P,'Nur die Schüler','Die Tische bleiben stehen','schueler',!s),k(W+P,'Alle Tische','Tafel, Fenster, Möbel und Deko bleiben','tische',!t),k(P,'Alles im Raum','Auch Tafel, Fenster, Türen, Möbel und Deko','alles',!t&&!w)),
    h('p',{class:'leise',style:'margin-top:14px'},S.rallg?'Das ändert nur den Raum „'+r.name+'“. Die Tische in den Sitzplänen der Klassen bleiben, wie sie sind. Wände, Möbel und Deko gehören dem Raum und fehlen danach überall.':'Schüler und Tische verschwinden nur bei '+c.name+' im Raum „'+r.name+'“. Tafel, Fenster, Türen, Möbel und Deko gehören dem Raum, sie fehlen danach bei allen Klassen. Alles liegt 30 Tage im Papierkorb und lässt sich zurückholen.')],{w:700});
}
function raumLeeren(was){
  if(room().zu&&was!=='schueler')return toast('Der Raum ist abgeschlossen');alleZu();const nur=was==='schueler'?'':raumTrennen(),c=cls(),r=room(),p=plan(),k=planKey(),entw=S.entwurf&&!!db.entwurf[k];standMerken(p,true);
  const l=aktiv(),hs=l&&l.rid===r.id&&l.cid===c.id?l:null,{hist,...st}=p,x={id:uid(),t:+now(),art:'Sitzplan',name:{schueler:'Plätze der '+c.name,tische:'Tische der '+c.name,alles:'Raum der '+c.name}[was],wo:r.name,cid:c.id,leer:{k,rid:r.id,st:clone(st),...(hs&&hs.heute?{l:hs.id,heute:clone(hs.heute)}:{}),...(was==='alles'?{raum:{wand:clone(waende(r)),deko:r.deko?clone(r.deko):null,digi:r.digi?{...r.digi}:null,pult:r.pult?{...r.pult}:null}}:{})}};
  if(entw||S.rallg)undoPlan('Raum leer');else{S.korb=[x,...(S.korb||[])].slice(0,200);korbSichern();undoPush('Raum leer',()=>korbHolen(x.id,true));if(hs)delete hs.heute;}
  p.seats={};p.fix=[];
  if(was!=='schueler'){const m=vorlMass(r);Object.assign(p,vorlPlan([],m),{vid:null});for(const a of['tabu','an','zu'])delete p[a];}
  if(was==='alles'){r.wand=[];r.deko=[];r.digi=null;r.pult=null;}
  S.sel=null;S.wege=false;S.dirty=true;save();alleZu();render();toast({schueler:'Alle Plätze sind frei',tische:'Alle Tische sind weg',alles:'Der Raum ist leer'}[was]+(nur?'.'+nur:''),true);
}
/* Zurückholen: Steht inzwischen etwas anderes da, kommt dieser Stand vorher zu den früheren Plänen */
function leerZurueck(x){
  const q=x.leer,r=room(q.rid)&&db.rooms.find(y=>y.id===q.rid),c=cls(x.cid);if(!r){toast('Hol zuerst den Raum '+x.wo+' zurück');return false;}
  const p=db.plans[q.k],st=clone(q.st);if(p)standMerken(p,true);for(const d in st.seats)if(!c.students.some(s=>s.id===st.seats[d]))delete st.seats[d];
  db.plans[q.k]={...st,hist:p&&p.hist||[]};if(q.raum){r.wand=clone(q.raum.wand);if(q.raum.deko)r.deko=clone(q.raum.deko);else delete r.deko;r.digi=q.raum.digi;r.pult=q.raum.pult;}
  if(q.heute){const l=db.lessons.find(l=>l.id===q.l);if(l&&!l.heute)l.heute=clone(q.heute);}S.sel=null;return true;
}
function mVorlagen(){
  const r=room(),c=cls();if(!c)return;r.vorl=r.vorl||[];
  fenster('Raumvorlagen',()=>{const p=plan(),da=p&&p.desks.length,v=da&&r.vorl.find(x=>x.id===p.vid);
    const name=()=>{let n='';fenster('Aufbau speichern',()=>{const i=h('input',{type:'text',placeholder:'z. B. Gruppen oder Prüfung','aria-label':'Name der Vorlage'}),los=()=>{n=i.value.trim();if(!n)return i.focus();const s=standVon(p);delete s.seats;const x={id:uid(),name:n,s};r.vorl.push(x);p.vid=x.id;save();zu();render();toast('„'+n+'“ ist gespeichert');};i.addEventListener('keydown',e=>{if(e.key==='Enter')los();});return[h('label',{class:'f',style:'margin-bottom:16px'},'Name',i),h('button',{class:'btn strong',on:{click:los}},'Speichern')];},{w:440});};
    return[r.zu?null:h('p',{},'Tipp auf ein Bild, dann stehen die Tische so.'+(S.rallg?'':' Die Schüler rücken mit.')),r.zu?null:vorlKacheln(),r.zu?null:h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn',on:{click:()=>{zu();mAufstellen();}}},'Anzahl selbst wählen')),
      h('h3',{},'Eigene Vorlagen für '+r.name),h('p',{class:'leise'},'Eine eigene Vorlage merkt sich, wie die Tische stehen, wie sie heißen und welche Farbe sie haben. Alle Klassen in diesem Raum können sie nehmen.'),
      h('div',{class:'row',style:'margin-bottom:14px'},da&&!r.zu?h('button',{class:'btn strong',on:{click:name}},ic('plus',20),'Jetzigen Aufbau speichern'):null,v&&!r.zu?h('button',{class:'btn',on:{click:()=>{const s=standVon(p);delete s.seats;v.s=s;save();neu();toast('„'+v.name+'“ ist aktualisiert');}}},'In „'+v.name+'“ übernehmen'):null),
      r.zu?h('p',{class:'pru'},'Der Raum ist abgeschlossen. Unter „Sitzordnung“, „Tische“ lässt er sich aufschließen.'):null,
      r.vorl.length?r.vorl.map(x=>h('div',{class:'li'},miniPlan(x.s,r),h('div',{class:'g'},h('b',{},x.name),h('small',{},mehr(fest(x.s).length,'Platz','Plätze')+(v===x?', gerade in Gebrauch':''))),
        h('button',{class:'btn small'+(v===x?'':' strong'),disabled:!!r.zu,on:{click:()=>nimmVorlage(x)}},v===x?'Zurücksetzen':'Nehmen'),
        h('button',{class:'x','aria-label':'Vorlage löschen',on:{click:async()=>{if(await frage('Vorlage „'+x.name+'“ löschen?','Der jetzige Sitzplan bleibt, wie er ist.','Löschen','Abbrechen',true)){korbToast(inKorb('Vorlage',x.name,()=>{r.vorl=r.vorl.filter(y=>y!==x);},{wo:r.name}));neu();}}}},ic('muell',20)))):h('p',{class:'leise'},'Noch keine Vorlage gespeichert.')];},{w:680});
}
function mMasse(){
  const r=room(),m={b:9,t:7,tb:65,tt:50,...(r.mass||{})};
  fenster('Echte Maße',()=>{
    const z=(t,k,e,a,b)=>h('label',{class:'f'},t+' ('+e+')',h('input',{type:'text',inputmode:'decimal',value:String(m[k]).replace('.',','),on:{change:x=>{const v=parseFloat(x.target.value.replace(',','.'));if(v>=a&&v<=b)m[k]=v;else toast('Bitte einen Wert zwischen '+String(a).replace('.',',')+' und '+b+' eingeben');x.target.value=String(m[k]).replace('.',',');}}}));
    const los=an=>{undoPlan('Maße');const A=wand(r);r.mass={...m,an};const N=wand(r),um=o=>o&&{...o,x:N.x0+(o.x-A.x0)/(A.x1-A.x0)*(N.x1-N.x0),y:N.y0+(o.y-A.y0)/(A.y1-A.y0)*(N.y1-N.y0)};r.pult=r.pult?um(r.pult):null;r.digi=r.digi?um(r.digi):null;const p=plan();stimmig(p,r);S.dirty=true;save();alleZu();toast(!an?(zuEng(p,r)?'Ohne Maße sind die Tische größer gezeichnet, einige überlappen jetzt. Bitte zurechtschieben.':'Die Tische sind wieder groß dargestellt'):zuEng(p,r)?'In echten Maßen ist es zu eng. Verschieb die Tische oder nimm einen anderen Aufbau.':'Raum und Tische haben jetzt ihre echte Größe',true);};
    return[h('p',{},'Miss den Raum aus und trag die Werte ein. Dann haben die Tische ihre echte Größe, und beim Verschieben siehst du die Abstände in Metern. Rot heißt schmaler als 80 cm.'),
      h('div',{style:'display:grid;grid-template-columns:1fr 1fr;gap:12px'},z('Raum, Breite an der Tafelseite','b','m',3,30),z('Raum, Tiefe nach hinten','t','m',3,30),z('Tischbreite pro Platz','tb','cm',40,120),z('Tischtiefe','tt','cm',30,120)),
      h('p',{class:'leise',style:'margin-top:12px'},'Die Zahlen sind Startwerte, bitte nachmessen. Ein Zweiertisch mit 130 cm hat pro Platz 65 cm.'),
      h('div',{class:'row'},h('button',{class:'btn strong',on:{click:()=>los(true)}},'Echte Maße verwenden'),r.mass&&r.mass.an?h('button',{class:'btn',on:{click:()=>los(false)}},'Wieder ohne Maße'):null)];},{w:560});
}
/* Sitzplan an geänderte Raummaße anpassen, sobald er gebraucht wird */
function stimmig(p,r){
  if(!p||!p.desks.length)return;const W=wand(r),a=p.wand;
  if(p.cfg&&!W.s&&!p.echt){const n=rasterMass(p.cfg,r);if(Math.abs(n.dw-p.dw)>.5||Math.abs(n.dh-p.dh)>.5)rasterNeu(p,r,n);}
  if(!!p.echt!==!!W.s||W.s&&(!a||Math.abs(a.x0-W.x0)>.5||Math.abs(a.y0-W.y0)>.5||Math.abs(p.dw-r.mass.tb/100*W.s)>.5||Math.abs(p.dh-r.mass.tt/100*W.s)>.5))passeMass(p,r);
}
function mAufstellen(){
  const c=raumKl(),r=room(),p=plan(),n=Math.max(c.students.length,1),vorher=S.mode==='tische'?'tische':'';
  /* Zuerst zählt, was im Raum steht, dann die gemerkte Auswahl dieses Raums, sonst Vierertische für alle */
  const steht=p&&fest(p).length,merk=r.tische,cfg=p&&p.cfg?{...p.cfg}:r.cfg?{...r.cfg}:{rows:3,links:5,rechts:5},anz=steht&&!p.cfg?zaehleTische(p):merk?{g4:merk.g4,g6:merk.g6,g1:merk.g1}:{g4:c.students.length?Math.ceil(n/4):7,g6:0,g1:0};
  let art=steht?(p.cfg?'reihen':'gruppen'):merk?merk.art:r.typ==='raster'?'reihen':'gruppen';
  let neuP0=null;const merke=()=>{r.tische={art,...anz};if(art==='reihen')r.cfg={...cfg};save();};
  const andere=Object.keys(db.plans).filter(k=>k.endsWith('|'+r.id)&&k!==c.id+'|'+r.id&&db.plans[k].desks.length).map(k=>[k,cls(k.split('|')[0])]).filter(x=>x[1]);
  fenster('Tische im '+r.name,()=>{
    const neuP=art==='reihen'?reihen(cfg.rows,cfg.links,cfg.rechts,r):gemischt(anz,r),eng=zuEng(neuP,r),plz=neuP.desks.length,fehlt=c.students.length-plz;
    const step=(t,w,a,b,fn)=>h('div',{},h('div',{class:'leise'},t),h('div',{class:'step'},h('button',{'aria-label':t+' weniger',disabled:w<=a,on:{click:()=>{fn(w-1);merke();neu();}}},'−'),h('b',{},w),h('button',{'aria-label':t+' mehr',disabled:w>=b,on:{click:()=>{fn(w+1);merke();neu();}}},'+')));
    const bild=miniPlan(neuP);bild.style.cssText='width:100%;height:auto;max-height:44vh;margin:14px 0';
    return[h('div',{class:'row',style:'margin-bottom:14px'},[['gruppen','Vierer, Sechser, Einzeln'],['reihen','Reihen im Raster']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(art===k),on:{click:()=>{art=k;merke();neu();}}},t)),
        andere.slice(0,3).map(([k,x])=>h('button',{class:'btn small',on:{click:()=>fertig({...clone(standVon(db.plans[k])),seats:{}})}},'Wie '+x.name)),(r.vorl||[]).slice(0,4).map(v=>h('button',{class:'btn small',on:{click:()=>nimmVorlage(v)}},'„'+v.name+'“'))),
      h('div',{class:'row',style:'gap:26px'},art==='reihen'?[step('Reihen',cfg.rows,1,7,v=>cfg.rows=v),step('Plätze links',cfg.links,0,cfg.rechts?6:10,v=>{cfg.links=v;if(!v&&!cfg.rechts)cfg.rechts=1;}),step('Plätze rechts',cfg.rechts,0,6,v=>{cfg.rechts=v;if(!v&&!cfg.links)cfg.links=1;})]:[['g4','Vierertische',12],['g6','Sechsertische',9],['g1','Einzeltische',40]].map(([k,t,m])=>step(t,anz[k],anz.g4+anz.g6+anz.g1===anz[k]?1:0,m,v=>anz[k]=v))),
      bild,h('p',{class:'leise'},mehr(plz,'Platz','Plätze')+(S.rallg?'':' für '+mehr(c.students.length,'Schüler','Schüler'))+(!S.rallg&&fehlt>0?'. Es '+(fehlt===1?'fehlt':'fehlen')+' noch '+mehr(fehlt,'Platz','Plätze')+'.':'.')+(eng?' Achtung, so stehen Tische zu dicht oder ragen aus dem Raum.':'')+(art==='reihen'&&cfg.links&&cfg.rechts?' Der Gang in der Mitte bleibt frei.':'')+' Die Auswahl bleibt für diesen Raum gespeichert. Danach kannst du alles verschieben.'),
      h('div',{class:'row'},art==='gruppen'&&!S.rallg&&massstab(neuP,r)?[h('button',{class:'btn strong',on:{click:()=>{neuP0=neuP;fertig(neuP,true);}}},ic('richt',20),'Optimal verteilen'),h('button',{class:'btn',on:{click:()=>{neuP0=neuP;fertig(neuP);}}},'So aufstellen')]:h('button',{class:'btn strong',on:{click:()=>{neuP0=neuP;fertig(neuP);}}},'So aufstellen')),
      art==='gruppen'&&!S.rallg&&massstab(neuP,r)?h('p',{class:'leise',style:'margin-top:10px'},'„Optimal verteilen“ rechnet mehrere Aufstellungen aus: Seite zur Tafel frei, möglichst niemand mit dem Rücken zur Tafel, Wege und Tür frei. Du suchst dir eine aus.'):null];
    function fertig(q,gut){
      if(r.zu)return toast('Der Raum ist abgeschlossen. Unter „Sitzordnung“, „Tische“ lässt er sich aufschließen.');if(p&&p.desks.length){standMerken(p,true);undoPlan('Neu aufgestellt');}else if(gut){const k=planKey(),T=S.entwurf?'entwurf':'plans',alt=db[T][k];undoPush('Neu aufgestellt',()=>{if(alt)db[T][k]=alt;else delete db[T][k];});}
      if(q===neuP0)merke();if(q.cfg)r.cfg={...q.cfg};const np=setzePlan(q);S.dirty=true;MODS.length=0;malFenster();save();if(gut){setMode('tische');S.dirty=true;return verteilen();}
      if(!S.rallg&&c.students.some(s=>!deskOf(s.id,np))){setMode('sitz');toast('Tische stehen. Zieh jetzt die Namen auf die Plätze oder tipp auf „Alle setzen“.');}
      else{setMode(vorher);if(vorher)toast('Tische stehen. Jetzt kannst du sie verschieben oder andere dazustellen.',true);}
    }
  },{w:760});
}
function mFrueher(){
  const p=plan();if(S.dirty){standMerken();S.dirty=false;}
  fenster('Frühere Sitzpläne',()=>{const l=[...((S.entwurf?db.plans[planKey()]:p)||{}).hist||[]].reverse();
    if(!l.length)return h('p',{},'Sobald die Klasse sitzt, wird jede Sitzordnung hier mit Datum gespeichert.');
    const jetzt=JSON.stringify(standVon(p));
    return l.map(e=>{const d=new Date(e.t),da=JSON.stringify(e.s)===jetzt;return h('div',{class:'li'},miniPlan(e.s),h('div',{class:'g'},dLang(isoOf(d)),h('small',{},d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr, '+mehr(Object.keys(e.s.seats).length,'Schüler','Schüler'))),da?h('span',{class:'leise'},'So sitzen sie jetzt'):h('button',{class:'btn small',on:{click:()=>{standMerken(p,true);undoPlan('Früherer Plan');const orte=Object.fromEntries(fixListe(p).map(s=>[s,deskOf(s,p).id])),n=clone(e.s);for(const k in n.seats)if(!stu(n.seats[k]))delete n.seats[k];Object.assign(p,n);p.seats=haltFest(p.seats,p,orte);save();alleZu();setMode('');toast('Sitzplan vom '+dMittel(isoOf(d))+' ist wieder da',true);}}},'Zurückholen'));});},{w:680});
}
/* ----- Übersicht: Noten und Protokoll ----- */
function mUebersicht(reiter){
  const c=cls();if(!c)return;let ep=curEpoch(),sp='name',ab=false,nurK=false,f=fachJetzt(c);
  fenster(()=>'Klasse '+uName(c,f),()=>{
    const kopf=[h('div',{class:'row',style:'margin-bottom:6px'},[['noten','Noten'],['protokoll','Protokoll'],['plaetze','Plätze']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(reiter===k),on:{click:()=>{reiter=k;neu();}}},t)),h('div',{style:'flex:1;min-width:230px'},auswahl(eps().map(e=>[e.id,e.name+' ('+dMini(e.from)+' bis '+dMini(e.to)+new Date(e.to).getFullYear()+')']),ep.id,v=>{ep=db.epochs.find(e=>e.id===v);neu();},'Epoche')))];
    const t=today(),ant=clamp((+dOf(t)-dOf(ep.from))/(dOf(ep.to)-dOf(ep.from)),0,1),ls=lessonsOf(c.id,ep,f),lose=faecherAlle(c).length>1?lessonsOf(c.id,ep).filter(l=>l.f===undefined):[];
    if(reiter!=='plaetze'&&faecherAlle(c).length>1)kopf.push(fachWahl(c,f,x=>{f=x;neu();}));
    if(reiter!=='plaetze'&&lose.length)kopf.push(h('div',{class:'hinweis2'},h('span',{},'Bei '+mehr(lose.length,'Stunde','Stunden')+' weiß ich das Fach nicht ('+lose.slice(0,4).map(l=>dMini(l.d)).join(', ')+(lose.length>4?' …':'')+'). Sie zählen erst, wenn du sie zuordnest:'),faecherAlle(c).map(x=>h('button',{class:'btn small',on:{click:()=>{for(const l of lose)l.f=x;save();neu();}}},'alle zu '+(fachZeig(x)||'ohne Fach')))));
    kopf.push(h('div',{class:'zeit'},h('b',{style:`width:${ant*100}%`})),h('div',{style:'display:flex;justify-content:space-between',class:'leise'},h('span',{},dMittel(ep.from)),h('span',{},mehr(ls.length,'Stunde','Stunden')),h('span',{},dMittel(ep.to))));
    if(reiter==='plaetze')return[kopf[0].firstChild&&h('div',{class:'row',style:'margin-bottom:10px'},[...kopf[0].children].filter(x=>x.tagName==='BUTTON')),S.data?platzReiter(c,nurK,w=>{nurK=w;neu();}):h('div',{class:'big'},h('p',{},'Die Statistik ist ausgeblendet.'),h('button',{class:'btn strong',on:{click:()=>{S.data=true;neu();}}},ic('auge',20),'Daten anzeigen'))];
    if(reiter==='protokoll')return[...kopf,S.data&&(c.wechsel||[]).some(e=>epochAt(e.d)===ep)?[h('h3',{},'Umgesetzt'),[...c.wechsel].reverse().filter(e=>epochAt(e.d)===ep).map(e=>wechselZeile(e,c)),h('h3',{},'Stunden')]:null,ls.length?[...ls].reverse().map(l=>h('button',{class:'li tap',on:{click:()=>mStunde(l.id)}},h('div',{class:'g'},h('b',{},dKurz(l.d)+', '+lName(l)),h('small',{},kurzProtokoll(l,c))),ic('pfeil',20))):h('p',{class:'leise',style:'margin-top:16px'},'In dieser Epoche gibt es noch keine Stunde. Tipp im Sitzplan auf „Stunde starten“.')];
    if(!S.data)return[...kopf,h('div',{class:'big'},h('p',{},'Die Noten sind ausgeblendet.'),h('button',{class:'btn strong',on:{click:()=>{S.data=true;neu();}}},ic('auge',20),'Daten anzeigen'))];
    const st=stats(c.id,ep,f),no=noten(st),fin=s=>finL(ep,s.id,f);
    const SP={name:s=>sorted(c).indexOf(s),p:s=>-st[s.id].p,m:s=>-st[s.id].m,o:s=>-st[s.id].o,h:s=>-st[s.id].h,pts:s=>-st[s.id].pts,note:s=>no[s.id]||9,net:s=>-st[s.id].net,fehl:s=>-st[s.id].fehl};
    const l=sorted(c).sort((a,b)=>{const x=SP[sp](a),y=SP[sp](b),r=typeof x==='string'?coll.compare(x,y):x-y;return ab?-r:r;});
    const th=(k,t,n)=>h('th',{class:n?'n':'','aria-sort':sp===k?(ab?'descending':'ascending'):null},h('button',{on:{click:()=>{ab=sp===k?!ab:false;sp=k;neu();}}},t+(sp===k?(ab?' ▴':' ▾'):'')));
    return[...kopf,h('div',{class:'scr'},h('table',{},h('thead',{},h('tr',{},th('name','Name'),th('p','+',1),th('m','−',1),th('o','○',1),th('h','H',1),th('pts','Punkte',1),th('note','Vorschlag',1),h('th',{class:'n'},'Meine Note'),th('net','Verhalten',1),th('fehl','gefehlt',1))),
      h('tbody',{},l.map(s=>{const x=st[s.id],bg=farbe(x.net);return h('tr',{},h('td',{},h('button',{class:'nm'+(bg?' f':''),style:bg?'background:'+bg:'',on:{click:()=>mSchueler(s.id)}},ganz(s))),...[x.p,x.m,x.o,x.h].map(v=>h('td',{class:'n'},v||'')),h('td',{class:'n'},h('b',{},zahl(x.pts))),h('td',{class:'n'},kNote(no[s.id])),
        h('td',{class:'n'},h('input',{type:'text',value:fin(s),'aria-label':'Note für '+ganz(s),style:'width:62px;min-height:44px;padding:4px;text-align:center',on:{change:e=>{db.finals[finK(ep,s.id,f)]=e.target.value.trim();save();}}})),h('td',{class:'n'},x.u||x.d?'+'+x.u+' / −'+x.d:''),h('td',{class:'n'},x.fehl||''));})))),
      h('p',{class:'leise',style:'margin-top:12px'},'Der Vorschlag vergleicht nur innerhalb der Klasse und rechnet Fehlzeiten nicht heraus. Wer oft gefehlt hat, bekommt dadurch leicht eine zu schlechte Note vorgeschlagen.')];
  },{w:1000});
}
function auffaellig(l){const m={};for(const e of l.ev){const x=m[e.s]=m[e.s]||{p:0,m:0,u:0,d:0,h:0};if(e.k==='+')x.p++;if(e.k==='-')x.m++;if(e.k in x&&e.k!=='p'&&e.k!=='m')x[e.k]++;if(e.k==='H')x.h++;}
  const f=(g)=>idSort(Object.keys(m).filter(s=>g(m[s])),cls(l.cid));return{gut:f(x=>x.p>=2||x.u>0),schwer:f(x=>x.d>0||x.m>=2),ha:f(x=>x.h>0)};}
/* „nach Vornamen“: Aufzählungen im Protokoll */
function namenL(ids,c){return ids.map(i=>stu(i,c)).filter(Boolean).map(s=>kurz(s,c)).join(', ');}
function kurzProtokoll(l,c){
  if(!S.data)return room(l.rid)?room(l.rid).name:'';const a=auffaellig(l),t=[];
  if(l.abs.length)t.push('gefehlt: '+namenL(idSort(l.abs,c),c));if(a.gut.length)t.push('positiv: '+namenL(a.gut,c));if(a.ha.length)t.push('ohne Hausaufgabe: '+namenL(a.ha,c));if(a.schwer.length)t.push('schwierig: '+namenL(a.schwer,c));
  return t.join('; ')||'keine Besonderheiten';
}
function mStunde(id){
  const l=db.lessons.find(x=>x.id===id),c=cls(l.cid);
  fenster(()=>uName(c,l.f)+', '+dKurz(l.d)+', '+lName(l),()=>{
    const a=auffaellig(l),z=(t,i)=>h('div',{class:'li'},h('div',{class:'g'},h('small',{},t),i.length?namenL(idSort(i,c),c):'niemand')),T={'+':['p','+'],'-':['m','−'],o:['o','○'],H:['h','H'],u:['u'],d:['d']};
    const mit=sorted(c).filter(s=>l.ev.some(e=>e.s===s.id&&T[e.k]));
    return[h('p',{class:'leise'},dLang(l.d)+(room(l.rid)?', '+room(l.rid).name:'')+', '+(n=>(n-l.abs.length)+' von '+n+' da, ')(c.students.length-(l.ohne||[]).length)+mehr(zaehler(l,c).n,'Meldung','Meldungen')),
      !l.end&&l.d===today()?h('div',{class:'row',style:'margin-bottom:10px'},h('button',{class:'btn strong',on:{click:()=>{l.end=+now();save();neu();render();toast('Stunde beendet, das Protokoll ist gespeichert');}}},'Stunde beenden')):null,
      S.data?[z('Gefehlt',l.abs),z('Besonders positiv',a.gut),z('Ohne Hausaufgabe',a.ha),z('Schwierig',a.schwer),z('Noch nicht dran',zaehler(l,c).offen),(q=>{const w=c.students.filter(s=>q[s.id]>=STILL&&!wegIn(l,s.id)).map(s=>s.id);return w.length?z('Seit mindestens drei Stunden nicht gemeldet',w):null;})(still(c,l.f)),Object.keys(l.sonder||{}).length?z('Am Sonderplatz',Object.values(l.sonder)):null,(c.wechsel||[]).some(e=>e.d===l.d)?[h('h3',{},'Umgesetzt'),c.wechsel.filter(e=>e.d===l.d).map(e=>wechselZeile(e,c))]:null,
        faecherAlle(c).length>1?[h('h3',{},'Fach'),fachWahl(c,l.f===undefined?'\u0000':l.f,x=>{l.f=x;save();neu();render();})]:null,h('h3',{},'Notiz zur Stunde'),h('textarea',{value:l.note||'',placeholder:'Thema, Besonderes …','aria-label':'Notiz zur Stunde',on:{change:e=>{l.note=e.target.value;save();}}}),
        h('h3',{},'Alle Einträge'),mit.length?h('p',{class:'leise'},'Zum Löschen ein Zeichen antippen.'):h('p',{class:'leise'},'Noch keine Einträge.'),
        mit.map(s=>h('div',{class:'li'},h('div',{class:'g'},ganz(s)),h('div',{class:'row',style:'gap:6px'},l.ev.filter(e=>e.s===s.id&&T[e.k]).map(e=>h('button',{class:'z '+T[e.k][0],style:'border:0;width:44px;height:40px;border-radius:8px;display:grid;place-items:center;font:600 20px Barlow','aria-label':NAMEN[e.k]+' löschen',on:{click:()=>{l.ev=l.ev.filter(x=>x.id!==e.id);undoPush(NAMEN[e.k]+' gelöscht',()=>l.ev.push(e));save();neu();toast(NAMEN[e.k]+' für '+kurz(s,c)+' gelöscht');}}},T[e.k][1]||ic(e.k==='u'?'hoch':'runter',20)))))),
        h('div',{class:'row',style:'margin-top:20px'},h('button',{class:'btn warn small',on:{click:async()=>{if(await frage('Stunde löschen?','Ihre Einträge zählen dann nicht mehr für die Note. Sie bleibt 30 Tage im Papierkorb.','Stunde löschen','Abbrechen',true)){S.undo=[];const weg_=inKorb('Stunde',uName(c,l.f)+', '+dKurz(l.d)+', '+lName(l),()=>{db.lessons=db.lessons.filter(x=>x!==l);},{cid:c.id,wo:c.name});zu();render();korbToast(weg_);}}}},'Stunde löschen'))]
      :h('div',{class:'big'},h('button',{class:'btn strong',on:{click:()=>{S.data=true;neu();}}},ic('auge',20),'Daten anzeigen'))];},{w:680});
}
function mDabei(rid=db.set.rid){
  const c=cls(),r=room(rid);if(!c||!r)return;const f=fachJetzt(c),viele=faecherAlle(c).length>1,teilt=faecher(c).filter(x=>!gleichF(x,f)&&raumDabei(c,r,x)),RR=dabeiRaeume(c,rid),vor=JSON.stringify([c.ohne||{},...RR.flatMap(x=>['plans','entwurf'].map(T=>(db[T][c.id+'|'+x]||{}).seats||null))]);let gemerkt=false;
  const um=(ids,da)=>{if(!gemerkt){gemerkt=true;undoPush('Kursliste',()=>{const[o,...S_]=JSON.parse(vor);c.ohne=o;RR.forEach((x,j)=>['plans','entwurf'].forEach((T,i)=>{const p=db[T][c.id+'|'+x];if(p&&S_[j*2+i])p.seats=S_[j*2+i];}));});}for(const x of RR)setDabei(c,x,ids,da);neu();};
  fenster(viele&&raumDabei(c,r,f)?'Kursliste '+uName(c,f):'Kursliste '+c.name+', '+r.name,()=>{const o=ohneIn(c,rid),n=c.students.length;if(!n)return h('p',{},'Trag zuerst die Namen der Klasse ein.');
    return[viele&&raumDabei(c,r,f)?h('p',{},'Tipp an, wer in '+(fachZeig(f)||'diesem Fach')+' nicht dabei ist. Das gilt in jeder Stunde'+(RR.length>1?', in allen Räumen dieses Fachs':'')+'. In den anderen Fächern der '+c.name+' bleibt alles, wie es ist.'):h('p',{},'Tipp an, wer in diesem Raum nicht dabei ist. Das gilt jede Stunde, nur hier. In den anderen Räumen bleibt alles, wie es ist.'),
      teilt.length?h('div',{class:'hinweis2'},h('span',{},'Die '+c.name+' hat hier auch '+teilt.map(x=>fachZeig(x)||'ein Fach ohne Namen').join(' und ')+'. Beide teilen sich diesen Sitzplan.'),h('button',{class:'btn small strong',on:{click:()=>{alleZu();const b=eigenerPlan(c,f,rid);toast(uName(c,f)+' hat jetzt einen eigenen Sitzplan im Raum „'+b.name+'“');mDabei(b.id);}}},'Eigener Sitzplan für '+(fachZeig(f)||'dieses Fach'))):null,
      ...(()=>{const knopf=s=>{const da=!o.includes(s.id);return h('button',{class:'btn','data-sid':s.id,'aria-pressed':String(da),'aria-label':ganz(s)+(da?', dabei':', nicht dabei'),on:{click:()=>um([s.id],!da)}},ic(da?'da':'zu',18),h('span',{},kurz(s,c)));},A=sorted(c),st=s=>(s.fb||[]).join(' und '),rang=g=>{const F=fbListe(),l=g.split(' und ');return[l.length,...l.map(k=>F.indexOf(k))];},G=[...new Set(A.map(st))].filter(Boolean).sort((a,b)=>{const x=rang(a),y=rang(b);return x[0]-y[0]||x[1]-y[1]||(x[2]||0)-(y[2]||0);});
        if(!G.length)return[h('div',{class:'dabei'},A.map(knopf)),h('p',{class:'leise',style:'margin:10px 0 0'},'Hat jemand Lernen, Ganzheitlich, Autismus oder ein eigenes Kürzel, stehen diese Schüler hier in eigenen Spalten. Eintragen kannst du das unter Menü, „Schüler“, „Förderbedarf“.')];
        const nach=!db.set.dabeiName;return[h('div',{class:'row dabw'},h('div',{class:'seg',role:'group','aria-label':'Reihenfolge'},[[true,'Nach Förderbedarf'],[false,'Nach Namen']].map(([w,t])=>h('button',{class:'btn small','aria-pressed':String(nach===w),on:{click:()=>{if(nach===w)return;db.set.dabeiName=!w;save();gleiten('#mods .dabei [data-sid]',e=>e.dataset.sid,neu);}}},t))),dabGroesse()),
          ...(nach?[h('div',{class:'dabsp'},[...G,''].map(g=>{const L=A.filter(s=>st(s)===g),da=L.filter(s=>!o.includes(s.id)).length;if(!L.length)return null;return h('div',{class:'dabg'+(g?'':' ohne')},h('div',{class:'dabk'},h('b',{},g?g.split(' und ').map(k=>FBN[k]||k).join(' und '):'Ohne Förderbedarf'),h('span',{class:'leise','aria-label':da+' von '+L.length+' dabei'},da+' von '+L.length),h('button',{class:'btn small',on:{click:()=>um(L.map(s=>s.id),!da)}},da?'Alle raus':'Alle dabei')),h('div',{class:'dabei'},L.map(knopf)));}))]:[h('div',{class:'dabei'},A.map(knopf))])];})(),
      (c.gruppen||[]).length?h('div',{class:'row',style:'margin-top:14px'},h('span',{class:'leise'},'Ganze Gruppe:'),c.gruppen.filter(g=>g.m.length).map(g=>{const da=g.m.some(x=>!o.includes(x));return h('button',{class:'btn small','aria-pressed':String(da),on:{click:()=>um(g.m,!da)}},g.name);})):null,
      h('p',{style:'margin:16px 0 12px'},h('b',{},(n-o.length)+' dabei'),o.length?', '+o.length+' nicht: '+namenL(idSort(o,c),c)+'.':'. Alle sind dabei.'),
      h('div',{class:'row'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'),h('button',{class:'btn',disabled:!o.length,on:{click:()=>um(o,true)}},'Alle dabei'))];},{w:c.students.some(s=>s.fb&&s.fb.length)?1120:680});
  dabZwei();
}
/* Größe der Namen in der Kursliste: Knöpfe oder zwei Finger, gilt überall und bleibt gespeichert */
const dabK=()=>clamp(+db.set.dabeiK||.85,.7,1.3);
function dabSetz(k){db.set.dabeiK=+clamp(k,.7,1.3).toFixed(2);save();document.documentElement.style.setProperty('--dk',dabK());for(const b of $$('#mods .dabgr button'))b.disabled=b.dataset.d<0?dabK()<=.7:dabK()>=1.3;}
const dabGroesse=()=>h('div',{class:'dabgr',role:'group','aria-label':'Größe der Namen'},[[-1,'Namen kleiner'],[1,'Namen größer']].map(([d,t])=>h('button',{class:'btn small','data-d':d,'aria-label':t,disabled:d<0?dabK()<=.7:dabK()>=1.3,on:{click:()=>dabSetz(dabK()+d*.1)}},h('span',{class:d<0?'kl':'gr'},'A'))));
let dabAn=false;
function dabZwei(){
  document.documentElement.style.setProperty('--dk',dabK());if(dabAn)return;dabAn=true;const m=$('#mods');let z=null;const w=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  m.addEventListener('touchstart',e=>{if(e.touches.length===2&&$('#mods .dabgr'))z={d:w(e.touches),k:dabK()};},{passive:true});
  m.addEventListener('touchmove',e=>{if(!z||e.touches.length!==2)return;e.preventDefault();dabSetz(z.k*w(e.touches)/z.d);},{passive:false});
  for(const t of['touchend','touchcancel'])m.addEventListener(t,()=>{z=null;});
}
/* Neuer Raum: erst der Name, dann die Art */
function mRaumNeu(fertig){
  let typ=null;fenster('Neuer Raum',()=>{const i=h('input',{type:'text',placeholder:'z. B. Nawi 1 oder Raum 104','aria-label':'Name des Raums'}),art=auswahl([['frei','normaler Raum'],['raster','feste Reihen']],'frei',v=>{typ=v;},'Art');
    i.addEventListener('input',()=>{if(!typ)art.value=istFachraum(i.value)?'raster':'frei';});
    const los=()=>{const n=i.value.trim();if(!n)return i.focus();if(db.rooms.some(r=>nrm(r.name)===nrm(n)))return toast('Diesen Raum gibt es schon');const r={id:uid(),name:n,typ:art.value};db.rooms.push(r);waende(r);save();if(typeof fertig==='function')fertig(r.id);zu();render();};
    i.addEventListener('keydown',e=>{if(e.key==='Enter')los();});setTimeout(()=>i.focus(),60);
    return[h('div',{style:'display:grid;gap:12px;margin-bottom:16px'},h('label',{class:'f'},'Name',i),h('label',{class:'f'},'Art',art)),h('button',{class:'btn strong',on:{click:los}},'Anlegen')];},{w:440});
}
/* Raumauswahl, in der sich gleich ein neuer Raum anlegen lässt */
function raumWahl(wert,fn){const s=auswahl([...db.rooms.map(r=>[r.id,r.name]),['+','Neuer Raum …']],wert,v=>{if(v!=='+'){wert=v;return fn(v);}s.value=wert;mRaumNeu(fn);},'Raum');return s;}
function mRaeume(){
  fenster('Räume',()=>[h('p',{},'Tipp in ein Feld und schreib den Namen, zum Beispiel „Nawi 1“ oder „Raum 104“. Im normalen Raum stehen die Tische frei und lassen sich drehen, sonst stehen sie in festen Reihen.'),
    db.rooms.map(r=>{const K=raumKlassen(r),da=r.id===db.set.rid;return h('div',{class:'li raumz'},h('div',{class:'g'},h('div',{class:'mitstift'},ic('stift',18),h('input',{type:'text',value:r.name,'aria-label':'Name des Raums',on:{change:e=>{const n=e.target.value.trim();if(n&&db.rooms.some(x=>x!==r&&nrm(x.name)===nrm(n))){toast('Diesen Raum gibt es schon');e.target.value=r.name;return;}if(n){r.name=n;save();render();}e.target.value=r.name;}}})),K.length?h('small',{},'Stundenplan: '+K.join(', ')):null,cls()&&cls().students.length?h('button',{class:'dabeik',on:{click:()=>mDabei(r.id)}},ic('fehlt',17),(q=>q?cls().name+': '+q+' nicht dabei':cls().name+': alle dabei')(ohneIn(cls(),r.id).length)):null,
      cls()?(z=>h('button',{class:'dabeik','aria-pressed':String(z),on:{click:()=>{const c=cls();c.raeume={...c.raeume,[fk(fachJetzt(c))+'|'+r.id]:!z};save();render();neu();if(z&&r.id===db.set.rid)toast('„'+r.name+'“ ist gerade offen und verschwindet oben, sobald du den Raum wechselst');}}},ic(z?'da':'zu',17),z?'Steht oben bei '+uName(cls()):'Oben bei '+uName(cls())+' ausgeblendet'))(raumDabei(cls(),r)):null),
      auswahl([['frei','normaler Raum'],['raster','feste Reihen']],r.typ,v=>{r.typ=v;save();},'Art'),
      auswahl([['klasse','Klassenraum'],['labor','Labor']],istLabor(r)?'labor':'klasse',v=>{lookSetz(r,v==='labor');save();render();},'Aussehen'),
      cls()?h('button',{class:'btn small',disabled:da,on:{click:()=>{alleZu();waehle(cls().id,r.id,true,fachJetzt());}}},da?'Offen':'Öffnen'):null,
      h('button',{class:'x','aria-label':r.name+' löschen',disabled:db.rooms.length<2,on:{click:()=>raumLoeschen(r)}},ic('muell',20)));}),
    h('div',{class:'row',style:'margin-top:16px'},h('button',{class:'btn strong',on:{click:()=>mRaumNeu(id=>{const c=cls();if(c){c.raeume={...c.raeume,[fk(fachJetzt(c))+'|'+id]:true};save();}})}},ic('plus',20),'Raum dazu'),cls()&&room()?h('button',{class:'btn',on:{click:mVorlagen}},ic('stapel',20),'Vorlagen für '+room().name):null)],{w:900});
}
