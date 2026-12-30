'use strict';
/* Start: lädt die Daten und öffnet die App. Diese Datei muss zuletzt geladen werden. */
/* ===== Start ===== */
/* Daten aus Version 1 übernehmen */
function pflege(){
  delete db.set.startLeer;delete db.set.tagKlein;delete db.set.tagAus;
  if(db.set.look==='comic')db.set.dunkel='';delete db.set.look;for(const r of db.rooms)delete r.stil;
  if(!db.set.hell318){db.set.hell318=true;db.set.dunkel='';}
  delete db.set.style;db.set.direkt=false;for(const r of db.rooms)waende(r);for(const c of db.classes){c.wuensche=c.wuensche||[];c.wechsel=c.wechsel||[];c.gruppen=c.gruppen||[];for(const g of c.gruppen)delete g.stark;if(c.jm)c.jm=false;gruppenSync(c);erkenneG(c);tierRaeume(c);}
  fachAbgleich();fachStunden();
}
function los(){entwurfPruefen();zoomWeg();render();renderBann();if(S.startNeu){S.startNeu=false;if(db.set.start!==false&&!aktiv()){startAuf();if(db.set.start==='dash'&&unterrichte().length){S.dash=true;malStart();}}}else if(S.start&&!MODS.length)malStart();automatisch();}
async function start(){
  const st=$('#stage');
  st.addEventListener('pointerdown',runter);st.addEventListener('pointermove',zieh);st.addEventListener('pointerup',hoch);st.addEventListener('pointercancel',hoch);
  st.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('gesturestart',e=>e.preventDefault());
  document.addEventListener('touchmove',e=>{if(e.target.closest&&e.target.closest('#stage')&&!e.target.closest('#bar'))e.preventDefault();},{passive:false});
  $('#bar').addEventListener('pointerdown',e=>{const c=e.target.closest('.chip,.pal[data-neu]');if(!c||P.size||e.pointerType==='mouse'&&e.button>0)return;e.preventDefault();e.stopPropagation();P.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.pointerType});
    Z=c.dataset.neu?{art:'neu',k:c.dataset.neu,x:e.clientX,y:e.clientY}:{art:'chip',sid:c.dataset.sid,x:e.clientX,y:e.clientY,weg:false};fange(e);});
  st.addEventListener('wheel',rad,{passive:false});$('#blick').addEventListener('click',()=>blickSetz(neigung()>20?'oben':'schraeg'));$('#wdreh').append(ic('frei',24));$('#wdreh').addEventListener('click',()=>freiUm());$('#tdel').append(ic('muell',24));$('#tdel').addEventListener('click',()=>loeschMarkiert());$('#ganz').addEventListener('click',()=>{db.set.z=null;zoomWeg();save();render();});
  addEventListener('keydown',e=>{if(e.key==='Escape'){if(S.zeigen)zeigenZu();else if(MODS.length)zu();else if(S.anord&&!KZ)anordnen(false);else if(S.mode||S.lern||S.sug)setMode('');}if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();undo();}});
  new ResizeObserver(()=>{tafelLage();if(!Z&&!Zwei&&!G.cur)render();}).observe(st);
  const ct=$('#ctabs');ct.addEventListener('pointerdown',reiterRunter);ct.addEventListener('pointermove',reiterBewegt);ct.addEventListener('pointerup',reiterHoch);ct.addEventListener('pointercancel',reiterHoch);ct.addEventListener('touchmove',e=>{if(TZ&&TZ.an&&e.cancelable)e.preventDefault();},{passive:false});ct.addEventListener('contextmenu',e=>e.preventDefault());
  ct.addEventListener('click',e=>{if(S.keinKlick&&Date.now()-S.keinKlick<400){e.stopPropagation();e.preventDefault();}S.keinKlick=0;},true);
  const sb=$('#start');sb.addEventListener('pointerdown',kachRunter);sb.addEventListener('pointermove',kachBewegt);sb.addEventListener('pointerup',kachHoch);sb.addEventListener('pointercancel',kachHoch);sb.addEventListener('touchmove',e=>{if((KZ||sb.classList.contains('fest')&&!e.target.closest('.kr.rollt'))&&e.cancelable)e.preventDefault();},{passive:false});sb.addEventListener('contextmenu',e=>{if(e.target.closest('.kach'))e.preventDefault();});
  new ResizeObserver(()=>{const f=$('#start .kfeld');if(!S.start||KZ||MODS.length)return;if(f&&f.clientWidth&&S.k&&(f.clientWidth!==S.k.b||S.k.fest&&f.clientHeight!==S.k.a||istFest()!==!!S.k.fest))malStart();}).observe(sb);
  if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{if(S.start&&!S.anord&&!KZ&&!MODS.length)malStart();});sucheStart();dunkelMq.addEventListener&&dunkelMq.addEventListener('change',()=>{if(db.set.dunkel==='auto')render();});const ok=await Store.open();
  if(ok){try{const d=await Store.get('kv','db');if(d&&d.classes)db=Object.assign(leereDaten(),d,{set:Object.assign(leereDaten().set,d.set)});pflege();fotos=await Store.all('fotos')||{};S.sf=await Store.get('kv','startfotos')||[];S.mal=await Store.get('kv','startmalen')||[];S.korb=(await Store.get('kv','korb')||[]).filter(x=>+now()-x.t<KORB_TAGE*864e5);if(db.classes.length)S.kopie=(await Store.get('kv','kopie:'+today()))?'kopie:'+today():null;}catch(e){S.ohneSpeicher=true;}
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}
  else S.ohneSpeicher=true;
  if(db.set.cid&&!cls())db.set.cid=(db.classes[0]||{}).id||null;if(!room())db.set.rid=(db.rooms[0]||{}).id;
  if(S.kopie===null&&db.classes.length)await flush();
  S.odZeit=odLs.get('zeit')||0;await odRueck();
  S.startNeu=true;if(db.set.pin)sperre();else los();odStart();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{render();if(S.start&&!MODS.length)malStart();});
  setInterval(()=>{if(!S.gesperrt)stoppTick();},1000);
  setInterval(()=>{if(!document.hidden&&!S.gesperrt){if(!MODS.length&&!S.mode&&!Z&&!G.cur&&entwurfPruefen()){render();}automatisch();if(S.start&&!MODS.length&&!S.anord)malStart();if(!Z&&!Zwei&&!G.cur&&!MODS.length){renderHead();renderBann();malOben();}}},30000);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(S.tafel&&TA.an){mikroAus();malTafel();}flush();S.wegSeit=Date.now();if(db.set.pin)decke(true);}
    else{if(db.set.pin&&(S.gesperrt||Date.now()-S.wegSeit>120e3))sperre();else{decke(false);los();}}});
  try{if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='127.0.0.1')){/* Neue Version da? Auf der Titelseite gleich neu laden, mitten in der Arbeit erst beim nächsten Öffnen */const W=navigator.serviceWorker,alt=!!W.controller;let neu_=false;W.addEventListener('controllerchange',()=>{if(!alt||neu_||!S.start||S.dash||MODS.length)return;neu_=true;flush().catch(()=>{}).then(()=>location.reload());});W.register('sw.js').catch(()=>{});}}catch(e){}
}
/* ===== PIN-Schutz: verdeckt die App beim Öffnen und nach zwei Minuten im Hintergrund ===== */
async function pinHash(pin,salz){
  const te=new TextEncoder();
  try{const k=await crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveBits']),b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode(salz),iterations:80000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
  catch(e){let a=5381,c=52711;for(let r=0;r<20000;r++)for(const z of salz+pin){a=(a*33^z.charCodeAt(0))>>>0;c=(c*31^z.charCodeAt(0)*7)>>>0;}return'e'+a.toString(16)+c.toString(16);}
}
/* Ziffernfeld; fn bekommt die vier Ziffern und gibt eine Meldung zurück oder nichts */
function zifferfeld(text,fn){
  let p='';const pkt=h('div',{class:'punkte','aria-hidden':'true'}),mel=h('p',{class:'meld',role:'status'},text),mal=()=>pkt.replaceChildren(...[0,1,2,3].map(i=>h('i',{class:i<p.length?'voll':''})));mal();
  let dicht=false;const tipp=async z=>{if(dicht)return;if(z==='weg')p=p.slice(0,-1);else if(p.length<4)p+=z;mal();if(p.length===4){dicht=true;const m=await fn(p);p='';dicht=false;mal();if(m)mel.textContent=m;}};
  const e=h('div',{class:'pin'},mel,pkt,h('div',{class:'tasten'},['1','2','3','4','5','6','7','8','9','','0','weg'].map(z=>z?h('button',{'aria-label':z==='weg'?'Löschen':z,on:{click:()=>tipp(z)}},z==='weg'?ic('zurueck',26):z):h('span'))));
  e.taste=k=>{if(/^\d$/.test(k))tipp(k);else if(k==='Backspace')tipp('weg');};return e;
}
function mPin(erst){
  let eins=null;const hat=!!db.set.pin;
  fenster(hat?'PIN ändern':'PIN einrichten',()=>{
    const f=zifferfeld(eins?'Zur Sicherheit noch einmal dieselbe PIN':'Neue PIN mit vier Ziffern',async p=>{
      if(!eins){eins=p;setTimeout(neu);return;}
      if(p!==eins){eins=null;setTimeout(()=>{neu();toast('Die beiden PINs waren verschieden. Bitte noch einmal.');});return;}
      const s=uid();db.set.pin={s,h:await pinHash(p,s)};save();zu();toast('Die PIN gilt ab jetzt bei jedem Öffnen');});
    return[h('p',{},'Beim Öffnen fragt die App nach der PIN, bevor sie Namen und Noten zeigt. Das hält neugierige Blicke ab. Die Daten auf dem iPad werden dadurch nicht verschlüsselt, darum sollte auch das iPad selbst einen Code haben.'),f,
      h('div',{class:'row',style:'justify-content:center;margin-top:14px'},erst===true?h('button',{class:'btn',on:{click:zu}},'Später'):null,hat?h('button',{class:'btn warn',on:{click:()=>{db.set.pin=null;save();zu();toast('Die App fragt nicht mehr nach einer PIN');}}},'PIN abschalten'):null)];},{w:500,fest:true});
}
function decke(an){const s=$('#sperre');if(an){if(!S.gesperrt)s.replaceChildren(h('div',{class:'deck'},leerBild()));s.hidden=false;}else if(!S.gesperrt)s.hidden=true;}
function sperre(){
  if(S.tafel){mikroAus();S.tafel=false;$('#tafel').hidden=true;$('#tafel').replaceChildren();}zeigenZu();S.gesperrt=true;S.data=false;MODS.length=0;$('#mods').replaceChildren();$('#world').replaceChildren();$('#head').style.visibility='hidden';$('#toast').hidden=true;zuPop();
  const s=$('#sperre');s.hidden=false;let fehl=0,bis=0;
  const f=zifferfeld('PIN eingeben',async p=>{
    if(Date.now()<bis)return'Bitte noch '+Math.ceil((bis-Date.now())/1000)+' Sekunden warten';
    if(await pinHash(p,db.set.pin.s)===db.set.pin.h){S.gesperrt=false;S.data=true;s.hidden=true;S.tasten=null;$('#head').style.visibility='';los();return;}
    fehl++;if(fehl>=5){fehl=0;bis=Date.now()+30000;return'Fünfmal falsch. Bitte 30 Sekunden warten';}return'Das war nicht die richtige PIN';});
  S.tasten=f.taste;
  s.replaceChildren(h('div',{class:'schloss'},h('h1',{},'Sitzplan'),f,h('button',{class:'link',on:{click:vergessen}},'PIN vergessen?')));
}
function vergessen(){
  const s=$('#sperre'),i=h('input',{type:'text','aria-label':'Zum Bestätigen LÖSCHEN eintippen',placeholder:'LÖSCHEN',autocapitalize:'characters'});S.tasten=null;
  s.replaceChildren(h('div',{class:'schloss'},h('h1',{},'PIN vergessen'),h('p',{},'Ohne PIN lässt sich die App nur leeren. Alle Daten auf diesem Gerät werden dann gelöscht. Danach kannst du deine Sicherung aus OneDrive einlesen. Wenn du das möchtest, tipp das Wort LÖSCHEN ein.'),i,
    h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn',on:{click:sperre}},'Zurück'),h('button',{class:'btn warn',on:{click:async()=>{if(i.value.trim().toUpperCase()!=='LÖSCHEN')return i.focus();try{await Store.req('kv','readwrite',o=>o.clear());await Store.req('fotos','readwrite',o=>o.clear());await odVergiss();}catch(e){}db=leereDaten();fotos={};S.sf=[];S.korb=[];S.mal=[];pflege();db.set.rid=db.rooms[0].id;S.gesperrt=false;S.undo=[];s.hidden=true;$('#head').style.visibility='';await flush();setMode('');}}},'Alles löschen'))));
}
addEventListener('keydown',e=>{if(S.gesperrt&&S.tasten)S.tasten(e.key);});
start();
