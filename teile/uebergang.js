'use strict';
/* Weiche Übergänge: Was gleich bleibt, gleitet an seinen neuen Platz, eine Kachel wächst zur ganzen Ansicht, der Raum kippt und rückt sichtbar.
   Alles wird mit den echten Elementen bewegt, nicht mit Standbildern: So bleibt der Raum auch unterwegs räumlich und es läuft auf jedem iPad gleich.
   Ist „Bewegung reduzieren“ an, wechselt die Ansicht sofort. */
const UE={vor:null},GL='cubic-bezier(.3,.05,.15,1)';
const kannGleiten=()=>!ruhig.matches&&!document.hidden;
const ueRect=e=>{const b=e&&e.getBoundingClientRect();return b&&b.width&&b.height?{x:b.left,y:b.top,b:b.width,h:b.height}:null;};
const ueFind=w=>typeof w==='string'?$$(w).find(e=>e.getClientRects().length):w;
/* Was gerade ausgewählt ist: Werkzeug, Klasse, Raum. Die Markierung gleitet vom alten zum neuen. */
const UEAN=['#rail .rb[aria-pressed=true]:not(.data):not(.kursl)','#ctabs .tab[aria-pressed=true]','#rtabs .tab[aria-pressed=true]'];
/* Wo liegt die Mitte des Raums gerade auf dem Bildschirm, und wie groß ist er? */
function ueLage(){const p=plan();if(S.start||S.tafel||!p||!p.desks.length||!room())return null;const m=toStage({x:WW/2,y:WH/2,r:0});return{x:m.x,y:m.y,k:V.k,r:planKey(),d3:!!V.d&&!V.d.flach};}
/* Eine Kopie bleibt kurz liegen und blendet aus, während darunter schon die neue Ansicht steht */
function ueKopie(e){if(!e)return;const k=e.cloneNode(true);k.setAttribute('aria-hidden','true');k.inert=true;k.classList.add('uek');e.after(k);k.scrollTop=e.scrollTop;return{e:k,los(bilder,ms){const a=k.animate(bilder,{duration:ms,easing:'ease-out',fill:'both'});a.onfinish=a.oncancel=()=>k.remove();setTimeout(()=>k.remove(),ms+400);},weg(){k.remove();}};}
/* von, nach: Element, das vom alten ins neue wächst, zum Beispiel eine Kachel zur ganzen Ansicht. flach: Das Ziel zeigt den Raum flach von oben. */
function uebergang(fn,o={}){
  if(UE.vor){cancelAnimationFrame(S.kf);UE.vor=null;}
  if(!kannGleiten()){S.kipp=null;return void fn();}
  const w=V.d&&!V.d.flach&&!S.start&&!S.tafel?V.d.w:0;
  /* In „Tische“ liegt der Raum flach: Er kippt erst sanft in die Draufsicht */
  if(o.flach&&w>1){UE.vor=fn;return ueKipp(w,0,240,()=>{UE.vor=null;ueLos(fn,o);});}
  ueLos(fn,o);
}
function ueKipp(von,nach,ms,dann){
  cancelAnimationFrame(S.kf);const t0=performance.now(),lauf=t=>{const f=clamp((t-t0)/ms,0,1),e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2;S.kipp=von+(nach-von)*e;if(f>=1&&!dann)S.kipp=null;document.body.toggleAttribute('data-kippt',S.kipp!=null&&S.kipp<24);zoom();if(f<1)S.kf=requestAnimationFrame(lauf);else if(dann)dann();};S.kipp=von;S.kf=requestAnimationFrame(lauf);
}
function ueLos(fn,o){
  const karte=!!(o.von||o.nach),war3=blick3(),a=ueLage(),alt=UEAN.map(w=>{const e=ueFind(w);return{w,r:ueRect(e),t:e&&e.textContent};}),A=ueRect(ueFind(o.von)),warS=S.start,warT=S.tafel;
  const bar=$('#bar'),barR=!bar.hidden&&!karte?ueRect(bar):null,barK=barR&&!bar.classList.contains('neben')?ueKopie(bar):null;
  const seite=warT?$('#tafel'):warS?$('#start'):null,vonE=ueFind(o.von);if(karte&&vonE&&vonE.dataset)vonE.dataset.uev='1';const kopie=karte&&seite?ueKopie(seite):null;if(vonE&&vonE.dataset)delete vonE.dataset.uev;
  if(!karte&&!warS&&!warT&&(o.flach||!war3))S.kipp=0;
  try{fn();}catch(e){S.kipp=null;if(kopie)kopie.weg();if(barK)barK.weg();throw e;}
  document.body.removeAttribute('data-kippt');
  const w=blick3(),k=S.kipp,auf=!karte&&k!=null&&w>0&&Math.abs(w-k)>.5&&!S.start&&!S.tafel;if(!auf)S.kipp=null;
  if(karte)return ueKarte(o,A,kopie,warS&&S.start?'seite':S.start?'auf':'zu');
  /* Gleicher Raum: Tische rücken von der alten an die neue Stelle, statt zu springen */
  const b=ueLage(),s=$('#sicht');if(a&&b&&a.r===b.r){const f=a.k/b.k,wechsel=a.d3!==b.d3;if(Math.abs(f-1)>.004||Math.hypot(a.x-b.x,a.y-b.y)>2)s.animate([{transform:`translate(${a.x-b.x*f}px,${a.y-b.y*f}px) scale(${f})`},{transform:'none'}],{duration:420,easing:GL});if(wechsel&&!b.d3)s.animate([{opacity:.3},{opacity:1}],{duration:240,easing:'ease-out'});}
  else if(b)s.animate([{transform:`translate(${s.clientWidth*.05}px,${s.clientHeight*.03}px) scale(.94)`},{transform:'none'}],{duration:340,easing:GL});
  if(auf)ueKipp(k,w,460);
  ueLeiste(barR,barK);for(const q of alt)ueMarke(q);
}
/* Die Leiste unten wächst oder schrumpft auf ihre neue Höhe, der Inhalt blendet über */
function ueLeiste(R,K){
  const b=$('#bar'),da=!b.hidden,N=da?ueRect(b):null;
  if(K){const h=N&&N.h<R.h?R.h-N.h:0;K.los(N?[{opacity:1,clipPath:'inset(0 0 0 0 round 24px)'},{opacity:0,clipPath:`inset(${h}px 0 0 0 round 24px)`}]:[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(40%)'}],N?200:240);}
  if(!N||b.classList.contains('neben'))return;const d=R?Math.max(0,N.h-R.h):0;
  if(!R)return void b.animate([{opacity:0,transform:'translateY(45%)'},{opacity:1,transform:'none'}],{duration:320,easing:GL});
  b.animate([{opacity:.2,clipPath:`inset(${d}px 0 0 0 round 24px)`},{opacity:1,offset:.45},{opacity:1,clipPath:'inset(0 0 0 0 round 24px)'}],{duration:360,easing:GL});
}
/* Die blaue Markierung gleitet vom alten zum neuen Knopf */
function ueMarke({w,r,t}){
  const e=ueFind(w),n=ueRect(e);if(!r||!n||Math.hypot(r.x-n.x,r.y-n.y)<3||e.textContent===t&&Math.hypot(r.x-n.x,r.y-n.y)<40)return;
  const k=e.cloneNode(true);k.classList.add('uem');k.setAttribute('aria-hidden','true');k.inert=true;k.style.cssText+=`;left:${n.x}px;top:${n.y}px;width:${n.b}px;height:${n.h}px`;const st=getComputedStyle(e);for(const q of['backgroundColor','color','borderRadius','font','boxShadow','padding','border','display','flexDirection','alignItems','justifyContent','gap'])k.style[q]=st[q];
  document.body.append(k);const T=340;e.animate([{opacity:0},{opacity:0,offset:.98},{opacity:1}],{duration:T});const a=k.animate([{transform:`translate(${r.x-n.x}px,${r.y-n.y}px) scale(${r.b/n.b},${r.h/n.h})`},{transform:'none'}],{duration:T,easing:GL,fill:'both'});a.onfinish=a.oncancel=()=>k.remove();setTimeout(()=>k.remove(),T+400);
}
/* Kachel wird zur Ansicht und umgekehrt. Der Raum selbst bleibt dabei unberührt, sonst verliert Safari unterwegs seine Tiefe:
   Beim Öffnen wächst die Kachel in der Kopie der alten Seite und löst sich auf, beim Schließen schrumpft die neue Kachel aus der ganzen Fläche an ihren Platz. */
function ueKarte(o,A,kopie,art){
  const z=ueFind(o.nach),B=ueRect(z),frei=e=>{const t=e.closest('.tk');e.style.position='relative';e.style.zIndex=6;e.style.transformOrigin='0 0';if(t){t.style.overflow='visible';t.style.zIndex=6;}return()=>{for(const q of[e,t])if(q)for(const k of['position','zIndex','transformOrigin','overflow'])q.style[k]='';};};
  if(art==='auf')$('#start').animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});
  const v=kopie&&kopie.e.querySelector('[data-uev]')||kopie&&kopie.e.matches('[data-uev]')&&kopie.e;
  if(kopie)kopie.los([{opacity:1},{opacity:.9,offset:.25},{opacity:0}],art==='auf'?300:380);
  if(!A||!B)return;
  if(art==='auf'||art==='seite'&&A.b>B.b){const f=Math.min(A.b/B.b,A.h/B.h),weg=frei(z),an=z.animate([{transform:`translate(${A.x-B.x}px,${A.y-B.y}px) scale(${f})`},{transform:'none'}],{duration:440,easing:GL});an.onfinish=an.oncancel=weg;}
  else if(v&&v!==kopie.e){frei(v);const f=Math.max(B.b/A.b,Math.min(B.h/A.h,B.b/A.b*1.6));v.animate([{transform:'none'},{transform:`translate(${B.x-A.x}px,${B.y-A.y}px) scale(${f})`}],{duration:400,easing:GL,fill:'both'});}
}
/* ----- Beziehungsnetz: Die Namen fliegen von ihren Plätzen in das Netz und beim Schließen zurück ----- */
function platzOrte(){const o={};if(S.start||S.tafel||!plan())return o;for(const d of plan().desks){const s=!d.sonder&&sitzt(d);if(!s)continue;const e=$(`.schild3[data-s="${d.id}"] span`)||$(`.desk[data-id="${d.id}"] .tag`);if(!e)continue;const b=e.getBoundingClientRect();if(b.width)o[s]={x:b.left+b.width/2,y:b.top+b.height/2};}return o;}
const netzOrte=()=>Object.fromEntries($$('.netz .nk').map(e=>{const b=(e.firstElementChild||e).getBoundingClientRect();return[e.dataset.sid,{x:b.left+b.width/2,y:b.top+b.height/2}];}));
function namenFlug(von,nach,hin){
  const L=Object.keys(nach).filter(s=>von[s]);if(!L.length||ruhig.matches||document.hidden)return;
  const c=cls(),e=h('div',{class:'nflug','aria-hidden':'true'}),ms=hin?640:460,stufe=Math.min(14,220/L.length);let letzt=null;document.body.append(e);
  L.forEach((s,i)=>{const x=stu(s,c);if(!x)return;const a=von[s],b=nach[s],k=h('span',{class:db.set.gfarbe!==false&&x.g?'g'+x.g:'gx',style:`left:${b.x}px;top:${b.y}px`},h('i',{},kurz(x,c).slice(0,2)),h('b',{},kurz(x,c)));e.append(k);
    const T=[hin?'.94':'1',hin?'1':'.94'],bg=Math.min(60,Math.hypot(a.x-b.x,a.y-b.y)*.12),mx=(a.x-b.x)/2,my=(a.y-b.y)/2-bg;
    letzt=k.animate([{transform:`translate(-50%,-50%) translate(${a.x-b.x}px,${a.y-b.y}px) scale(${T[0]})`,opacity:hin?.2:1},{transform:`translate(-50%,-50%) translate(${mx}px,${my}px) scale(1.08)`,opacity:1,offset:.5},{transform:`translate(-50%,-50%) scale(${T[1]})`,opacity:hin?1:.2}],{duration:ms,delay:i*stufe,easing:'cubic-bezier(.45,.05,.25,1)',fill:'both'});});
  const G=ms+L.length*stufe;if(hin){const n=$('.netz');if(n){for(const k of n.querySelectorAll('.nk'))k.animate([{opacity:0},{opacity:0,offset:.97},{opacity:1}],{duration:G});n.querySelectorAll('svg').forEach(q=>q.animate([{opacity:0},{opacity:0,offset:.45},{opacity:1}],{duration:G+260}));}}
  if(letzt)letzt.finished.catch(()=>{}).then(()=>e.remove());else e.remove();
}
/* Fenster wachsen aus der Stelle, die angetippt wurde */
const TIPPT={x:0,y:0,t:0};
addEventListener('pointerdown',e=>{TIPPT.x=e.clientX;TIPPT.y=e.clientY;TIPPT.t=Date.now();},{capture:true,passive:true});
function fensterAuf(){
  const m=$('#mods .mod');if(!m||ruhig.matches||document.hidden)return;const b=m.getBoundingClientRect(),da=Date.now()-TIPPT.t<1200;
  m.style.transformOrigin=da?`${clamp(TIPPT.x-b.left,-200,b.width+200)}px ${clamp(TIPPT.y-b.top,-200,b.height+200)}px`:'50% 50%';m.animate([{transform:'scale(.86)',opacity:0},{opacity:1,offset:.5},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.8,.25,1)'});
  const v=$('#mods .veil');if(v&&MODS.length<2)v.animate([{backgroundColor:'transparent'},{}],{duration:220});
}
/* Listen umsortieren: Jeder Eintrag gleitet von seiner alten an die neue Stelle */
function gleiten(wahl,kenn,fn){
  const alt=new Map($$(wahl).map(e=>[kenn(e),e.getBoundingClientRect()]));fn();if(ruhig.matches||document.hidden)return;
  $$(wahl).forEach((e,i)=>{const a=alt.get(kenn(e)),b=e.getBoundingClientRect();if(!a)return;const x=a.left-b.left,y=a.top-b.top;if(Math.hypot(x,y)<2)return;const o=y>4;e.style.position='relative';e.style.zIndex=o?2:1;
    const n=e.animate([{transform:`translate(${x}px,${y}px)`},{transform:`translate(${x*.5}px,${y*.5}px) scale(${o?1.1:1.02})`,offset:.5},{transform:'none'}],{duration:620,delay:Math.min(160,i*6),easing:'cubic-bezier(.35,.05,.2,1)',fill:'backwards'});n.onfinish=n.oncancel=()=>{e.style.position=e.style.zIndex='';};});
  $$('#mods .dabk').forEach(e=>e.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],{duration:620}));
}
