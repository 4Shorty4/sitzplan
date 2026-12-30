'use strict';
/* Lärmampel: Lautstärke, Arbeitsphase, Uhr und Arbeitsauftrag im Vollbild. */
/* ===== Ampel im Vollbild für den Beamer =====
   Das Mikrofon misst nur, wie laut es ist. Es wird nichts aufgenommen, nichts gespeichert und nichts verschickt. */
const TA={an:false,pegel:0,mittel:0,farbe:'',seit:0,ctx:null,strom:null,mess:null,uhr:null,ende:0,rest:0,laeuft:false,wach:null,fehler:'',
  ruheSeit:0,block:0,letzt:0,sterne:0,verl:[],vz:0,rotSeit:0,gongZ:0,stumm:0,probe:null,meld:''};
/* immer dasselbe Objekt zurückgeben, sonst gehen Eingaben in eine alte Kopie */
const tafelSet=()=>{const d=db.set.tafel=db.set.tafel||{},V={text:'',g:45,r:62,min:10,thema:'ampel',schritt:60,grund:12,gong:false,rueck:0,rueckS:7};for(const k in V)if(d[k]===undefined)d[k]=V[k];return d;};
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
/* Arbeitsphasen: wie weit über der Grundlautstärke des Raums Gelb und Rot beginnen */
const PHASEN=[['still','Stille',12,26,'Niemand spricht.'],['leise','Flüstern',22,38,'Nur dein Nachbar hört dich.'],['partner','Zu zweit',33,50,'Nur ihr beide hört euch.'],['gruppe','Gruppe',46,63,'Nur euer Tisch hört euch.']];
const PHB={still:'<circle cx="24" cy="15" r="8"/><path d="M9 40c0-9 6-14 15-14s15 5 15 14"/>',leise:'<circle cx="17" cy="16" r="7.500"/><path d="M4 40c0-9 5-13 13-13s13 4 13 13"/><path d="M33 12c2.500 2.500 2.500 6.500 0 9"/>',partner:'<circle cx="14" cy="17" r="7"/><circle cx="34" cy="17" r="7"/><path d="M3 40c0-8 4-12 11-12 4 0 7 1.500 9 4M25 32c2-2.500 5-4 9-4 7 0 11 4 11 12"/>',gruppe:'<circle cx="24" cy="12" r="6"/><circle cx="9.500" cy="20" r="5"/><circle cx="38.500" cy="20" r="5"/><path d="M12 40c0-10 4-16 12-16s12 6 12 16M2 38c0-6 2-9 7.500-9M46 38c0-6-2-9-7.500-9"/>'};
function phaseSetz(k){const t=tafelSet(),p=PHASEN.find(x=>x[0]===k);if(!p)return;t.phase=k;t.g=clamp(t.grund+p[2],8,84);t.r=clamp(t.grund+p[3],t.g+8,97);save();malTafel();}
function tafelAuf(){
  S.tafelT=!!S.start;S.plano=false;startZu();
  const im=!S.tafelT&&$('#stage').clientWidth>=600&&$('#stage').clientHeight>=520;
  if(S.entwurf)entwurfZu();setMode('');zuPop();const t=tafelSet();if(!TA.laeuft&&!TA.rest)TA.rest=t.min*6e4;Object.assign(TA,{ruheSeit:0,block:0,sterne:0,verl:[],vz:0,probe:null,meld:''});$('#tafel').hidden=false;S.tafel=true;S.tafelIn=im;S.tafelEin=false;TA.rz=0;malTafel();
  if(navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>{if(S.tafel)TA.wach=w;else w.release();}).catch(()=>{});
}
/* Vom Sitzplan aus gleitet die Ampel wie der Stundenplan über den Raum. Kopf und Leiste bleiben stehen. */
function tafelLage(){const e=$('#tafel');if(!S.tafel)return;if(!S.tafelIn){e.style.cssText='';return;}const r=$('#stage').getBoundingClientRect();e.style.cssText=`top:${r.top}px;left:${r.left}px;right:${innerWidth-r.right}px;bottom:${innerHeight-r.bottom}px`;}
const TGL=[{transform:'translateY(-100%)',clipPath:'inset(100% 0 0 0)'},{transform:'none',clipPath:'inset(0 0 0 0)'}];
function tafelUm(dann){
  const e=$('#tafel');if(S.tafelZu)return;if(!S.tafel){if(S.fak)kreisZu();tafelAuf();if(S.tafelIn&&!ruhig.matches&&!document.hidden)e.animate(TGL,{duration:380,easing:'cubic-bezier(.2,.85,.25,1)'});return;}
  const fertig=()=>{S.tafelZu=false;if(S.tafel)tafelZu();if(typeof dann==='function')dann();};if(!S.tafelIn||ruhig.matches||document.hidden)return fertig();
  S.tafelZu=true;const a=e.animate([...TGL].reverse(),{duration:260,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'});a.onfinish=()=>{fertig();a.cancel();};a.oncancel=()=>{S.tafelZu=false;};
}
function tafelRuhe(){mikroAus();cancelAnimationFrame(THS.raf);if(TA.wach){TA.wach.release().catch(()=>{});TA.wach=null;}S.tafel=S.tafelIn=false;const e=$('#tafel');e.hidden=true;e.style.cssText='';e.replaceChildren();}
function tafelZu(){tafelRuhe();render();renderBann();if(S.tafelT){S.tafelT=false;startAuf();}}
async function mikroAn(){
  TA.fehler='';const K=window.AudioContext||window.webkitAudioContext;if(!K||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){TA.fehler='Auf diesem Gerät ist kein Mikrofon erreichbar.';return malTafel();}
  tonBereit();let ctx;try{ctx=new K();const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(!S.tafel){st.getTracks().forEach(x=>x.stop());ctx.close();return;}
    if(ctx.state!=='running')await ctx.resume();const a=ctx.createAnalyser();a.fftSize=2048;ctx.createMediaStreamSource(st).connect(a);const buf=new Float32Array(a.fftSize);
    Object.assign(TA,{an:true,ctx,strom:st,pegel:0,mittel:0,farbe:'g',seit:Date.now(),ruheSeit:Date.now(),letzt:Date.now()});TA.mess=setInterval(()=>{a.getFloatTimeDomainData(buf);let q=0;for(const x of buf)q+=x*x;messen(Math.sqrt(q/buf.length));},70);
  }catch(e){if(ctx)ctx.close().catch(()=>{});TA.fehler=e&&e.name==='NotAllowedError'?'Die App darf das Mikrofon nicht benutzen. Tipp noch einmal auf die Ampel und dann auf „Erlauben“.':'Das Mikrofon lässt sich gerade nicht öffnen.';}
  malTafel();
}
function mikroAus(){clearInterval(TA.mess);if(TA.strom)TA.strom.getTracks().forEach(x=>x.stop());if(TA.ctx)TA.ctx.close().catch(()=>{});Object.assign(TA,{an:false,mess:null,strom:null,ctx:null,farbe:'',pegel:0,ruheSeit:0,block:0,probe:null});}
/* Lautstärke auf 0 bis 100. Laut wird schnell erkannt, leiser werden dauert etwas, damit die Ampel nicht flackert */
function messen(rms){
  const j=Date.now();if(j<TA.stumm)return; // der eigene Gong zählt nicht mit
  const t=tafelSet(),v=clamp((20*Math.log10(Math.max(rms,1e-6))+62)/52*100,0,100);TA.pegel+=(v-TA.pegel)*(v>TA.pegel?.3:.07);TA.mittel+=(TA.pegel-TA.mittel)*.02;
  if(TA.probe){TA.probe.w.push(v);if(j-TA.probe.t>3000){const w=TA.probe.w.sort((a,b)=>a-b);TA.probe=null;t.grund=clamp(Math.round(w[Math.floor(w.length*.7)]),4,48);TA.meld='Angepasst. So leise wie eben ist jetzt der Ausgangspunkt für alle Phasen.';TA.farbe='g';TA.pegel=t.grund;return phaseSetz(t.phase||'leise');}return zeigPegel();}
  const soll=TA.pegel>=t.r?'r':TA.pegel>=t.g?'y':'g',R={g:0,y:1,r:2};
  if(soll===TA.farbe)TA.seit=j;else if(j-TA.seit>(R[soll]>R[TA.farbe]?700:1800)){TA.farbe=soll==='g'&&TA.farbe==='r'?'y':soll;TA.seit=j;}
  taBilanz(j);themaTick();zeigPegel();
}
/* Ruhezeit, Sterne, Bestzeit und die letzten fünf Minuten. Sterne werden nie wieder weggenommen. */
const STERNZ=12e4,bestVon=()=>((tafelSet().best||{})[db.set.cid]||0);
function taBilanz(j){
  const t=tafelSet(),dt=Math.min(1000,j-(TA.letzt||j));TA.letzt=j;
  if(TA.farbe==='r'){TA.ruheSeit=0;TA.block=0;TA.rotSeit=TA.rotSeit||j;if(t.gong&&j-TA.rotSeit>4000&&j-TA.gongZ>2e4){TA.gongZ=j;TA.stumm=j+1700;gong(true);}
    if(t.rueck&&TA.laeuft){TA.rz=TA.rz||j;if(j-TA.rz>=t.rueck*1000){TA.rz=j;zeitVorn();}}else TA.rz=0;}
  else{TA.rz=0;TA.rotSeit=0;TA.ruheSeit=TA.ruheSeit||j;TA.block+=dt;if(TA.block>=STERNZ&&TA.sterne<5){TA.block-=STERNZ;TA.sterne++;TA.neu=j;}
    const s=Math.floor((j-TA.ruheSeit)/1000);if(s>bestVon()&&db.set.cid){(t.best=t.best||{})[db.set.cid]=s;if(s%15===0)save();}}
  if(j-TA.vz>=2000){TA.vz=j;TA.verl.push({v:TA.pegel,f:TA.farbe});if(TA.verl.length>150)TA.verl.shift();}
}
/* Zu lange zu laut: Die Zeit springt auf den Anfang zurück */
function zeitVorn(){const t=tafelSet();TA.rest=t.min*6e4;TA.ende=Date.now()+TA.rest;TA.vorn=Date.now();uhrTick();const z=$('#tafel .zeitz');if(z&&!ruhig.matches)z.animate([{transform:'none',color:'#c02a14'},{transform:'scale(1.16) rotate(-2deg)',color:'#c02a14',offset:.3},{transform:'none'}],{duration:900,easing:'cubic-bezier(.3,.8,.3,1)'});if(t.gong){TA.stumm=Date.now()+1700;gong(true);}}
function rueckUm(){const t=tafelSet();t.rueck=t.rueck?0:t.rueckS;TA.rz=0;save();malTafel();if(t.rueck&&!TA.an)mikroAn();}
const rueckText=()=>{const t=tafelSet(),n=TA.rz?Math.max(1,Math.ceil(t.rueck-(Date.now()-TA.rz)/1000)):0;return!t.rueck?'':TA.vorn&&Date.now()-TA.vorn<3500?'Zu lange zu laut. Die Zeit beginnt von vorn.':n&&TA.farbe==='r'?'Zu laut! Noch '+n+(n===1?' Sekunde':' Sekunden')+', dann beginnt die Zeit von vorn.':TA.an?'Ist es '+t.rueck+' Sekunden zu laut, beginnt die Zeit von vorn.':'Tipp die Ampel an, damit sie zuhört.';};
function rueckZeig(){const e=$('#tafel .trueckt');if(!e)return;const x=rueckText();if(e.textContent!==x)e.textContent=x;e.classList.toggle('rot',!!TA.rz&&TA.farbe==='r'||!!TA.vorn&&Date.now()-TA.vorn<3500);}
const STERNB=an=>`<path d="M12 2.600l2.900 5.900 6.500.9-4.700 4.600 1.100 6.500L12 17.400l-5.800 3.100 1.100-6.500L2.600 9.400l6.500-.9z" class="${an?'an':''}"/>`;
function taBilanzZeig(e){
  const r=$('.truhe',e);if(!r)return;const s=TA.an&&TA.ruheSeit?Math.floor((Date.now()-TA.ruheSeit)/1000):0,z=x=>Math.floor(x/60)+':'+pad(x%60),k=s+'|'+TA.sterne+'|'+TA.verl.length+'|'+TA.vz;if(r.dataset.k===k)return;r.dataset.k=k;
  r.textContent=z(s);$('.tbest',e).textContent=z(bestVon());$$('.tstern path',e).forEach((p,i)=>p.classList.toggle('an',i<TA.sterne));$('.tstern',e).setAttribute('aria-label',TA.sterne+' von 5 Sternen');
  const n=TA.verl.length,v=$('.tverl path',e.parentNode?e:document),L=TA.verl,A=k=>L.map((q,i)=>q.f===k?`M${(150-n+i)*2+1} 40V${(40-Math.max(3,q.v*.38)).toFixed(1)}`:'').join('');if(v)['g','y','r'].forEach(k=>$('.tverl .v'+k,e).setAttribute('d',A(k)||'M0 0'));
  $('.tanteil',e).textContent=n>14?Math.round(L.filter(q=>q.f==='g').length/n*100)+' % leise':'';
}
function zeigPegel(){
  const e=$('#tafel');for(const k of['r','y','g']){const l=$('.lampe.'+k,e);if(l){const an=TA.an&&!TA.probe&&TA.farbe===k;l.classList.toggle('an',an);const g=l.closest('.lg_');if(g)g.classList.toggle('an',an);}}
  const b=$('.pegel b',e);if(b)b.style.width=TA.pegel+'%';const w=$('.awort',e),x=TA.probe?'Bitte ganz leise … '+Math.max(1,Math.ceil((3000-Date.now()+TA.probe.t)/1000)):TA.an?{g:'Gut so',y:'Etwas leiser',r:'Zu laut'}[TA.farbe]:'';if(w&&w.textContent!==x)w.textContent=x;taBilanzZeig(e);rueckZeig();
}
/* ----- Zeit ----- */
function uhrAn(){if(TA.rest<=0)TA.rest=tafelSet().min*6e4;TA.laeuft=true;TA.ende=Date.now()+TA.rest;TA.um=false;clearInterval(TA.uhr);TA.uhr=setInterval(uhrTick,200);tonBereit();malTafel();}
function uhrAus(){TA.rest=Math.max(0,TA.ende-Date.now());TA.laeuft=false;clearInterval(TA.uhr);malTafel();}
function uhrNeu(min){const t=tafelSet();if(min!==undefined){t.min=clamp(min,1,120);save();}TA.laeuft=false;TA.um=false;clearInterval(TA.uhr);TA.rest=t.min*6e4;malTafel();}
function uhrPlus(d){const t=tafelSet();if(TA.laeuft){TA.ende=Math.max(Date.now()+1000,TA.ende+d*6e4);return uhrTick();}t.min=clamp(t.min+d,1,120);save();TA.um=false;TA.rest=t.min*6e4;malTafel();}
function uhrTick(){
  const r=TA.ende-Date.now(),e=$('#tafel .zeitz'),b=$('#tafel .zbalken b');if(e){e.textContent=mmss(r);e.classList.toggle('knapp',r<61e3);}if(b)b.style.width=clamp(r/(tafelSet().min*6e4)*100,0,100)+'%';
  if(r<=0){clearInterval(TA.uhr);Object.assign(TA,{laeuft:false,rest:0,um:true});gong();if(S.tafel)malTafel();else toast('Die Zeit ist um');}
}
let tonC=null;
function tonBereit(){try{const K=window.AudioContext||window.webkitAudioContext;tonC=tonC||new K();if(tonC.state!=='running')tonC.resume();}catch(e){}}
/* sanft: ein einzelner, leiser Ton für „zu laut“, sonst der Dreiklang am Ende der Zeit */
function gong(sanft){if(!tonC)return;try{for(const[t0,f]of sanft?[[0,523],[.02,784]]:[[0,659],[.5,523],[1,392]]){const o=tonC.createOscillator(),g=tonC.createGain(),t=tonC.currentTime+t0;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(sanft?.16:.5,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);o.connect(g).connect(tonC.destination);o.start(t);o.stop(t+1.7);}}catch(e){}}
/* ----- Bild ----- */
/* Die Ampel mit Gesichtern: lächelt, schaut, staunt */
const LGES={g:'<path d="M-20 6Q0 28 20 6"/>',y:'<path d="M-15 14H15"/>',r:'<ellipse cx="0" cy="15" rx="9" ry="11"/>'};
const ampelBild=()=>`<svg viewBox="0 0 220 440" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><defs><linearGradient id="ag" x1="0" x2="1"><stop offset="0" stop-color="#4a566e"/><stop offset=".18" stop-color="#2d374c"/><stop offset=".85" stop-color="#1f2738"/><stop offset="1" stop-color="#141a28"/></linearGradient></defs><rect x="24" y="8" width="172" height="424" rx="76" fill="url(#ag)"/><rect x="30" y="14" width="160" height="412" rx="70" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>${[['r',88],['y',220],['g',352]].map(([k,y])=>`<g class="lg_ ${k}${TA.an&&TA.farbe===k?' an':''}" transform="translate(110 ${y})"><circle r="63" fill="#0d1220" opacity=".55"/><circle class="lampe ${k}${TA.an&&TA.farbe===k?' an':''}" r="56"/><g class="lges" stroke-width="7"><circle cx="-18" cy="-10" r="5.500"/><circle cx="18" cy="-10" r="5.500"/>${LGES[k]}</g><path d="M-36 -22Q-26 -42 -4 -45" stroke="#fff" stroke-width="7" opacity=".4"/></g>`).join('')}</svg>`;
function malTafel(){
  const e=$('#tafel');if(!S.tafel)return;const t=tafelSet(),th=thema(),B=hatBild()?themaBild(th):null,klick=()=>{TA.meld='';if(TA.an){mikroAus();malTafel();}else{THS.z=Date.now();mikroAn();}},wort=TA.an?'Ampel ausschalten':'Ampel einschalten';
  const feld=h('textarea',{class:'auftrag',placeholder:'Arbeitsauftrag hier antippen und schreiben','aria-label':'Arbeitsauftrag',lang:'de',value:t.text,style:'font-size:'+auftragGr(t.text),on:{input:x=>{t.text=x.target.value;x.target.style.fontSize=auftragGr(t.text);save();}}});
  const kn=(x,fn,k='',o={})=>h('button',{class:'btn '+k,'aria-label':o.label,'aria-pressed':o.an===undefined?null:String(o.an),on:{click:fn}},x);
  e.className=(B?'thema '+th:th==='baelle'?'baelle':'')+(S.tafelIn?' insitz':'');tafelLage();e.dataset.z=TA.an?TA.farbe:'';if(B&&th==='verkehr')B.buehne.addEventListener('click',x=>{if(x.target.closest('.figur'))klick();});
  const pegel=()=>TA.an||S.tafelEin?h('div',{class:'pegel',style:`--g:${t.g}%;--r:${t.r}%`},h('b',{}),h('i',{class:'y',style:`left:${t.g}%`}),h('i',{class:'r',style:`left:${t.r}%`})):null;
  const hin=x=>TA.fehler?h('p',{class:'tfehl'},TA.fehler):TA.meld?h('p',{class:'tinfo'},TA.meld):TA.an?null:h('p',{class:'tinfo'},x);
  /* bei Urwald, Weltraum und Bällen: kleine liegende Ampel unter dem Bild */
  const klein=th!=='ampel'&&th!=='verkehr'?h('button',{class:'ampelk','aria-label':wort,on:{click:klick}},svg(`<svg viewBox="0 0 330 120" aria-hidden="true"><rect x="4" y="4" width="322" height="112" rx="56" fill="#232c3f"/>${[['r',62],['y',165],['g',268]].map(([k,x])=>`<circle class="lampe ${k}${TA.an&&TA.farbe===k?' an':''}" cx="${x}" cy="60" r="38"/>`).join('')}</svg>`)):null;
  const links=th==='ampel'?h('div',{class:'tlinks'},h('button',{class:'ampel','aria-label':wort,on:{click:klick}},svg(ampelBild())),h('div',{class:'awort'},''),pegel(),hin('Ampel antippen, dann misst sie die Lautstärke. Aufgenommen wird nichts.'))
    :h('div',{class:'tlinks'},B?B.buehne:h('canvas',{class:'balf',role:'img','aria-label':'Bälle, die tanzen, solange es leise ist'}),th==='verkehr'?h('div',{class:'thhinten fahrbahn','aria-hidden':'true'},svg('<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMid slice"><g class="strasse"></g></svg>')):null,h('div',{class:'fakt',role:'status'}),
      h('div',{class:'thfuss'},klein,h('div',{class:'thstand'},h('div',{class:'awort'},''),B?h('div',{class:'thzahl'},document.createTextNode('')):h('div',{class:'thz_'},'Ist es leise, tanzen die Bälle.'),B?h('div',{class:'thbalken'},h('b',{})):null),hin('Ampel antippen, dann geht es los. Aufgenommen wird nichts.'),pegel()));
  const phase=PHASEN.find(p=>p[0]===t.phase&&t.g===clamp(t.grund+p[2],8,84));
  const ph=h('div',{class:'tph',role:'group','aria-label':'Wie arbeitet ihr gerade?'},PHASEN.map(([k,n])=>h('button',{'aria-pressed':String(!!phase&&phase[0]===k),on:{click:()=>phaseSetz(k)}},svg(`<svg viewBox="0 0 48 44" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PHB[k]}</svg>`),h('span',{},n))));
  const bil=h('div',{class:'tbil'},h('div',{},h('small',{},'Ruhig seit'),h('b',{class:'truhe'},'0:00')),h('div',{},h('small',{},'Bestzeit'),h('b',{class:'tbest'},'0:00')),h('div',{class:'tst_'},h('small',{},'Je 2 ruhige Minuten'),svg(`<svg class="tstern" viewBox="0 0 132 24" role="img">${[0,1,2,3,4].map(i=>`<g transform="translate(${i*27} 0)">${STERNB(false)}</g>`).join('')}</svg>`)),
    h('div',{class:'tverl'},h('small',{},'Letzte 5 Minuten ',h('span',{class:'tanteil'})),svg('<svg viewBox="0 0 300 40" preserveAspectRatio="none" fill="none" stroke-width="1.700" aria-hidden="true"><path class="vg"/><path class="vy"/><path class="vr"/></svg>')));
  e.replaceChildren(...(B?[B.hinten]:[]),h('div',{class:'tkopf'},S.tafelIn?null:hausKn(()=>uebergang(tafelZu,{von:'#tafel',nach:S.tafelT?'[data-tk=ampel]':'#obent'}),S.tafelT?'Übersicht':'Sitzplan',S.tafelT?'haus':'tisch'),h('div',{class:'seg thwahl',role:'group','aria-label':'Aussehen der Ampel'},Object.entries(THEMEN).map(([k,x])=>kn(x.n,()=>{if(th===k)return;uebergang(()=>{t.thema=k;save();THS.fakt=null;Object.assign(THS,{n:0,max:0});malTafel();});},'',{an:th===k}))),h('i',{style:'flex:1'}),kn('Einstellen',()=>{S.tafelEin=!S.tafelEin;TA.meld='';malTafel();},'',{an:!!S.tafelEin})),
    ...(S.tafelIn?[h('div',{class:'obent2'},h('button',{class:'otab',on:{click:()=>tafelUm(planUm)}},ic('uhr',19),'Stundenplan'),h('button',{class:'otab','aria-expanded':'true',on:{click:()=>tafelUm()}},ic('ampel',19),'Ampel',svg('<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>')))]:[]),
    links,
    h('div',{class:'trechts'},S.tafelEin?tafelGrenzen(t):[h('div',{class:'tpz'},ph,h('p',{class:'tphx'},phase?phase[4]:'Tipp an, wie ihr gerade arbeitet.')),feld,
      h('div',{class:'tzeit'+(TA.um?' um':'')},h('div',{class:'zeitz'},TA.um?'Zeit ist um':mmss(TA.laeuft?TA.ende-Date.now():TA.rest)),h('div',{class:'row zkn zgross'},kn('− 1',()=>uhrPlus(-1),'',{label:'Eine Minute weniger'}),TA.laeuft?kn('Pause',uhrAus,'strong zstart'):kn(TA.um?'Noch einmal':'Start',uhrAn,'strong zstart'),kn('+ 1',()=>uhrPlus(1),'',{label:'Eine Minute mehr'})),h('div',{class:'zbalken'},h('b',{style:`width:${TA.um?0:clamp((TA.laeuft?TA.ende-Date.now():TA.rest)/(t.min*6e4)*100,0,100)}%`})),
        h('div',{class:'row zkn'},TA.laeuft?null:[5,10,15,20].map(m=>kn(m+' min',()=>uhrNeu(m),'',{an:t.min===m&&!TA.um})),kn('Zurücksetzen',()=>uhrNeu()),kn([ic('neu',18),'Zurück bei Lärm'],rueckUm,'trueckk',{an:!!t.rueck,label:'Zeit von vorn, wenn es zu laut ist'})),t.rueck?h('p',{class:'trueckt',role:'status'},rueckText()):null),bil]));
  zeigPegel();if(B){themaZeig();if(th==='verkehr')verkehrStart();}else if(th==='baelle')baelleStart();if(TA.laeuft)uhrTick();
}
const auftragGr=x=>{const n=Math.max(x.length,x.split('\n').length*22);return`clamp(26px,${n<30?5:n<70?4:n<150?3.2:2.4}vw,80px)`;};
function tafelGrenzen(t){
  const schieb=(k,txt)=>h('label',{class:'grenze '+k},h('span',{},txt),h('input',{type:'range',min:5,max:98,value:t[k],'aria-label':txt,on:{input:x=>{t[k]=+x.target.value;if(t.g>t.r-6){if(k==='g')t.r=Math.min(98,t.g+6);else t.g=Math.max(5,t.r-6);}save();const q=$('.pegel');q.style.setProperty('--g',t.g+'%');q.style.setProperty('--r',t.r+'%');$('.pegel i.y').style.left=t.g+'%';$('.pegel i.r').style.left=t.r+'%';const a=$$('#tafel .grenze input');a[0].value=t.g;a[1].value=t.r;}}}));
  return h('div',{class:'grenzen'},h('h2',{},'An den Raum anpassen'),h('div',{class:'row'},h('button',{class:'btn strong',disabled:!!TA.probe,on:{click:()=>{const los=()=>{if(!TA.an)return;TA.meld='';TA.probe={t:Date.now(),w:[]};malTafel();};if(TA.an)los();else mikroAn().then(los);}}},TA.probe?'Ich höre zu …':'3 Sekunden zuhören')),h('p',{class:'leise'},'Am besten, wenn alle leise sitzen. Lüfter und Straße zählen dann nicht mehr mit, und alle vier Phasen passen zu diesem Raum.'),
    h('h2',{},'Von Hand'),schieb('g','Ab hier Gelb'),schieb('r','Ab hier Rot'),
    h('h2',{},'Gong'),h('div',{class:'row'},[[false,'Aus'],[true,'Leiser Ton, wenn es länger zu laut ist']].map(([k,x])=>h('button',{class:'btn','aria-pressed':String(!!t.gong===k),on:{click:()=>{t.gong=k;save();tonBereit();if(k)gong(true);malTafel();}}},x))),
    h('h2',{},'Zeit von vorn, wenn es zu laut ist'),h('div',{class:'row'},[[0,'Aus'],[5,'nach 5 Sekunden'],[7,'nach 7 Sekunden'],[10,'nach 10 Sekunden']].map(([k,x])=>h('button',{class:'btn','aria-pressed':String((t.rueck||0)===k),on:{click:()=>{t.rueck=k;if(k)t.rueckS=k;TA.rz=0;save();malTafel();}}},x))),
    hatBild()?[h('h2',{},'Wie schnell kommt etwas dazu?'),h('div',{class:'row'},[[30,'alle 30 Sekunden'],[60,'jede Minute'],[120,'alle 2 Minuten'],[180,'alle 3 Minuten']].map(([s,x])=>h('button',{class:'btn','aria-pressed':String(t.schritt===s),on:{click:()=>{t.schritt=s;save();malTafel();}}},x)),h('button',{class:'btn',on:{click:()=>{S.tafelEin=false;themaNeu();}}},'Von vorn beginnen'))]:null,
    h('div',{class:'row'},h('button',{class:'btn strong',on:{click:()=>{S.tafelEin=false;malTafel();}}},'Fertig')));
}
/* ----- Bälle: Ist es leise, tanzen sie. Wird es laut, bleiben sie liegen und schauen traurig. Lärm löst auch hier nichts Lustiges aus. ----- */
const BAL={L:[],b:0,a:0};
function baelleStart(){
  const cv=$('#tafel .balf');if(!cv)return;cancelAnimationFrame(THS.raf);const F=['#ff9db8','#8cc4ff','#ffd84d','#93d8a4','#c9a8f0','#ffb27a','#7fd8d4'],x=cv.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1);let z0=0,p=0;
  const mass=()=>{const b=cv.clientWidth,a=cv.clientHeight;if(b===BAL.b&&a===BAL.a&&cv.width)return;cv.width=b*dpr;cv.height=a*dpr;const n=26,g=Math.sqrt(b*a);if(BAL.L.length!==n||BAL.b!==b)BAL.L=Array.from({length:n},(_,i)=>{const r=g*(.036+((i*7)%5)*.0075);return{r,x:r+Math.random()*(b-2*r),y:a-r-Math.random()*a*.4,vx:0,vy:0,f:F[i%7],l:0};});BAL.b=b;BAL.a=a;};
  const mal=t=>{if(!S.tafel||thema()!=='baelle'||!cv.isConnected)return;mass();const dt=Math.min(.033,z0?(t-z0)/1000:.016);z0=t;const wach=TA.an&&!TA.probe,rot=wach&&TA.farbe==='r';p+=((wach?{g:.62,y:.22,r:0}[TA.farbe]||0:0)-p)*.05;const{L,b,a}=BAL,G=a*2.6;
    for(const q of L){q.vy+=G*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.995;if(q.x<q.r){q.x=q.r;q.vx=Math.abs(q.vx)*.7;}if(q.x>b-q.r){q.x=b-q.r;q.vx=-Math.abs(q.vx)*.7;}if(q.y<q.r){q.y=q.r;q.vy=Math.abs(q.vy)*.4;}
      if(q.y>a-q.r){q.y=a-q.r;q.vy=q.vy>40?-q.vy*.42:0;q.vx*=.9;}
      if(!ruhig.matches&&p>.08&&Math.abs(q.vy)<60&&Math.random()<p*dt*1.6){q.vy=-Math.sqrt(2*G*a*.62*p)*(.5+Math.random()*.5);q.vx+=(Math.random()-.5)*b*.3*p;}q.l+=((wach?1:0)-q.l)*.1;}
    for(let k=0;k<3;k++)for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const A=L[i],B=L[j],dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||1,o=A.r+B.r-d;if(o<=0)continue;const nx=dx/d,ny=dy/d;A.x-=nx*o/2;A.y-=ny*o/2;B.x+=nx*o/2;B.y+=ny*o/2;const v=(B.vx-A.vx)*nx+(B.vy-A.vy)*ny;if(v<0){A.vx+=v*nx*.6;A.vy+=v*ny*.6;B.vx-=v*nx*.6;B.vy-=v*ny*.6;}}
    for(const q of L){q.x=clamp(q.x,q.r,b-q.r);q.y=clamp(q.y,q.r,a-q.r);}
    x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,b,a);
    for(const q of L){const g=x.createRadialGradient(q.x-q.r*.35,q.y-q.r*.4,q.r*.1,q.x,q.y,q.r);g.addColorStop(0,'#fff');g.addColorStop(.35,q.f);g.addColorStop(1,q.f);x.fillStyle=g;x.beginPath();x.arc(q.x,q.y,q.r,0,7);x.fill();
      x.strokeStyle=x.fillStyle='#1d2640';x.lineWidth=Math.max(1.6,q.r*.07);x.lineCap='round';const ax=q.r*.3,ay=q.y-q.r*.05;for(const n of[-1,1]){x.beginPath();if(q.l>.5){x.arc(q.x+n*ax,ay,q.r*.1,0,7);x.fill();}else{x.arc(q.x+n*ax,ay-q.r*.06,q.r*.13,.35,2.8);x.stroke();}}
      x.beginPath();if(rot)x.arc(q.x,q.y+q.r*.5,q.r*.19,3.6,5.8);else x.arc(q.x,q.y+q.r*.18,q.r*.2,.5,2.64);x.stroke();}
    THS.raf=requestAnimationFrame(mal);};THS.raf=requestAnimationFrame(mal);
}
/* ===== Themen für die Ampel: Verkehr, Urwald, Weltraum =====
   Ist es ruhig, wächst etwas: ein Tier, ein Haus, ein Planet mehr. Bei Gelb steht es still. Erst wenn es lange zu laut ist,
   geht langsam wieder etwas verloren, aber nie mehr als die Hälfte. Laut sein löst absichtlich nichts Lustiges aus. */
const THN=8;
const THEMEN={ampel:{n:'Klassisch'},baelle:{n:'Bälle'},verkehr:{n:'Verkehr',was:n=>'Eure Stadt wächst: '+n+' von 8',ziel:'Die Stadt ist fertig!'},urwald:{n:'Urwald',was:n=>n+' von 8 Tieren sind da',ziel:'Alle Tiere sind da!'},all:{n:'Weltraum',was:n=>n?'Station '+n+' von 8 erreicht':'Unterwegs zum Mond',ziel:'Ihr seid am Ziel!'}};
const RAND=760,TL='stroke="#1a1a1a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"';
/* ----- Orang-Utan: schläft bei Grün, mahnt bei Gelb, hält sich bei Rot die Ohren zu. Zugleich das Klassentier. ----- */
function orangKopf(z){
  const F='#dd7a2f',H='#f6cfa6',auge=z==='g'?'<path d="M-40 -6q14 12 27 0M13 -6q14 12 27 0" fill="none"/>':z==='r'?'<path d="M-40 -16l22 10-22 10M40 -16l-22 10 22 10" fill="none"/>':'<circle cx="-26" cy="-6" r="11" fill="#fff"/><circle cx="26" cy="-6" r="11" fill="#fff"/><circle cx="-24" cy="-4" r="5" fill="#1a1a1a" stroke="none"/><circle cx="28" cy="-4" r="5" fill="#1a1a1a" stroke="none"/>';
  const mund=z==='g'?'<path d="M-20 44q20 13 40 0" fill="none"/>':z==='r'?'<path d="M-20 52q10-14 20 0t20 0" fill="none"/>':z==='y'?'<ellipse cx="0" cy="48" rx="9" ry="8" fill="#8a3b22"/>':'<path d="M-26 38q26 30 52 0z" fill="#8a3b22"/>';
  return`<circle cx="-88" cy="6" r="19" fill="${H}"/><circle cx="88" cy="6" r="19" fill="${H}"/><path d="M-90 20C-104 -60 -58 -98 -22 -96C-26 -112 -10 -122 -6 -106C4 -124 22 -116 16 -100C70 -98 104 -54 90 20C84 74 44 92 0 92S-84 74 -90 20Z" fill="${F}"/><path d="M0 -34C-28 -58 -66 -34 -60 4C-58 18 -52 24 -48 30C-52 66 -24 80 0 80S52 66 48 30C52 24 58 18 60 4C66 -34 28 -58 0 -34Z" fill="${H}"/>${auge}<path d="M-7 22h1M6 22h1" stroke-width="7"/>${mund}`;
}
function orang(z){
  const F='#dd7a2f',H='#f6cfa6',arm=(d,x,y)=>`<path d="${d}" fill="none" stroke="#1a1a1a" stroke-width="47"/><path d="${d}" fill="none" stroke="${F}" stroke-width="38"/><circle cx="${x}" cy="${y}" r="21" fill="${H}"/>`;
  const arme=z==='r'?arm('M-86 170C-150 130 -150 40 -104 8',-96,4)+arm('M86 170C150 130 150 40 104 8',96,4):z==='y'?arm('M-86 170C-140 190 -120 240 -78 246',-70,246)+`<path d="M86 170C150 170 130 86 40 74" fill="none" stroke="#1a1a1a" stroke-width="47"/><path d="M86 170C150 170 130 86 40 74" fill="none" stroke="${F}" stroke-width="38"/><path d="M34 88C10 92 -10 86 -8 74L-8 36C-8 26 8 26 8 36L10 60C30 58 44 62 44 74Z" fill="${H}"/>`:arm('M-86 170C-140 200 -110 236 -34 222',-26,220)+arm('M86 170C140 200 110 236 34 222',26,220);
  return`<g class="orang ${z}" ${TL}><ellipse cx="-62" cy="286" rx="46" ry="26" fill="${H}"/><ellipse cx="62" cy="286" rx="46" ry="26" fill="${H}"/><path class="bauch" d="M-96 120C-128 210 -116 290 0 290S128 210 96 120Z" fill="${F}"/><ellipse cx="0" cy="214" rx="58" ry="56" fill="#eda063" stroke="none"/>${z==='g'?arme:''}<g class="kopf_">${orangKopf(z)}</g>${z==='g'?'':arme}${z==='g'?'<g class="zzz" fill="none" stroke="#fff" stroke-width="7"><path d="M104 -70h24l-24 26h24"/><path d="M140 -122h32l-32 34h32"/></g>':''}</g>`;
}
const orangIcon=(g=44)=>svg(`<svg class="tierb" aria-hidden="true" width="${g}" height="${g}" viewBox="-116 -130 232 232" ${TL.replace('width="5"','width="8"')}>${orangKopf('')}</svg>`);
/* ----- Urwald ----- */
const TIERE=[
  ['Tukan','Südamerika','Sein Schnabel ist riesig, aber federleicht.',650,176,'<path d="M-6 66C-52 60 -58 -4 -18 -26C24 -44 56 -10 46 34C42 56 24 70 -6 66Z" fill="#23272e"/><path d="M-34 -8C-20 -34 22 -36 24 -4C24 18 -14 26 -34 10Z" fill="#fff"/><path d="M-26 -20C-86 -46 -128 -14 -120 14C-92 6 -58 14 -30 8Z" fill="#ff9d2e"/><path d="M-120 14C-124 0 -118 -10 -108 -16L-100 8Z" fill="#23272e"/><circle cx="-12" cy="-10" r="11" fill="#58c4ea"/><circle cx="-12" cy="-10" r="3" fill="#1a1a1a"/><path d="M30 50L56 104L18 70Z" fill="#23272e"/><path d="M-10 66v16M8 66v16" stroke="#3b6ea5"/>'],
  ['Blauer Morphofalter','Mittel- und Südamerika','Schmetterlinge schmecken mit den Füßen.',150,232,'<g class="flatter"><path d="M0 0C-30 -70 -104 -66 -92 -14C-88 8 -40 12 0 6Z" fill="#2f8fe8"/><path d="M0 4C-50 8 -76 34 -56 58C-36 74 -8 40 0 8Z" fill="#56b2f5"/><path d="M0 0C30 -70 104 -66 92 -14C88 8 40 12 0 6Z" fill="#2f8fe8"/><path d="M0 4C50 8 76 34 56 58C36 74 8 40 0 8Z" fill="#56b2f5"/></g><path d="M0 -20V44" stroke-width="11"/><path d="M0 -20C-6 -40 -18 -44 -24 -46M0 -20C6 -40 18 -44 24 -46" fill="none" stroke-width="4"/>'],
  ['Rotaugenlaubfrosch','Mittelamerika','Mit den roten Augen erschreckt er seine Feinde.',128,884,'<path d="M-58 40C-96 48 -92 78 -62 74M58 40C96 48 92 78 62 74" fill="#ff8a3c"/><path d="M-66 44C-70 -4 -40 -22 0 -22S70 -4 66 44C62 74 -62 74 -66 44Z" fill="#57c14b"/><path d="M-40 60C-20 72 20 72 40 60C34 40 -34 40 -40 60Z" fill="#f2f7dc" stroke="none"/><circle cx="-36" cy="-24" r="21" fill="#e5342b"/><circle cx="36" cy="-24" r="21" fill="#e5342b"/><path d="M-36 -36v24M36 -36v24" stroke-width="7"/><path d="M-26 16q26 16 52 0" fill="none"/>'],
  ['Chamäleon','Madagaskar','Es kann mit jedem Auge woandershin schauen.',178,470,'<path d="M70 12C118 0 126 58 88 58C64 58 66 30 84 34" fill="none" stroke="#1a1a1a" stroke-width="25"/><path d="M70 12C118 0 126 58 88 58C64 58 66 30 84 34" fill="none" stroke="#3fb58b" stroke-width="15"/><path d="M-60 18C-40 -44 50 -46 76 4C78 30 40 38 0 38S-50 40 -60 18Z" fill="#3fb58b"/><path d="M-40 20C-70 -46 -104 -30 -118 6C-112 30 -76 40 -46 32Z" fill="#54cf9f"/><circle cx="-82" cy="0" r="17" fill="#f5d34f"/><circle cx="-85" cy="-1" r="5" fill="#1a1a1a"/><path d="M-116 12C-100 20 -88 22 -74 22" fill="none"/><path d="M-30 36v24M34 36v24" stroke-width="13"/><path d="M-20 -18l8 34M12 -26l6 44M42 -16l0 32" stroke="#2a8f6b" stroke-width="7"/>'],
  ['Dreifinger-Faultier','Südamerika','Nur etwa einmal pro Woche klettert es auf den Boden.',648,470,'<path d="M-66 -56C-62 -4 -40 22 -20 26M66 -56C62 -4 40 22 20 26" fill="none" stroke="#1a1a1a" stroke-width="37"/><path d="M-66 -56C-62 -4 -40 22 -20 26M66 -56C62 -4 40 22 20 26" fill="none" stroke="#a8875f" stroke-width="27"/><path d="M-76 -68l-6 -14M-64 -70v-15M-53 -68l5 -14M76 -68l6 -14M64 -70v-15M53 -68l-5 -14" stroke-width="6"/><ellipse cx="0" cy="34" rx="62" ry="52" fill="#a8875f"/><ellipse cx="0" cy="26" rx="42" ry="36" fill="#f1dfc0"/><path d="M-36 18C-20 8 -10 16 -8 28C-20 34 -34 32 -36 18ZM36 18C20 8 10 16 8 28C20 34 34 32 36 18Z" fill="#6b4c2e" stroke="none"/><path d="M-24 23h8M16 23h8" stroke="#fff"/><ellipse cx="0" cy="36" rx="7" ry="5" fill="#1a1a1a"/><path d="M-14 46q14 11 28 0" fill="none"/>'],
  ['Grüner Baumpython','Neuguinea','Schlangen riechen mit der Zunge.',142,664,'<path d="M-90 -42C-30 -70 40 -64 76 -36C96 -10 40 -4 0 -8C-52 -12 -84 6 -58 30C-30 50 40 26 62 50C70 72 30 92 8 84" fill="none" stroke="#1a1a1a" stroke-width="37"/><path d="M-90 -42C-30 -70 40 -64 76 -36C96 -10 40 -4 0 -8C-52 -12 -84 6 -58 30C-30 50 40 26 62 50C70 72 30 92 8 84" fill="none" stroke="#7ccf3a" stroke-width="27"/><path d="M-60 -52l4 8M-20 -60l2 9M20 -58l-1 9M56 -44l-6 8M-30 -12l0 -9M-50 24l8 -6M10 36l-2 9M50 44l-8 5" stroke="#fff" stroke-width="6"/><path d="M12 66C-22 60 -40 76 -34 92C-24 106 8 104 20 94Z" fill="#7ccf3a"/><circle cx="-10" cy="80" r="5" fill="#1a1a1a"/><path d="M-34 90l-22 6M-56 96l-10 -5M-56 96l-9 8" stroke="#d12c2c" stroke-width="4"/>'],
  ['Hellroter Ara','Süd- und Mittelamerika','Papageien greifen fast immer mit demselben Fuß.',318,150,'<path d="M8 50L30 150L-4 120L-22 148L-20 56Z" fill="#2f62c9"/><path d="M-42 0C-46 -56 28 -70 42 -14C52 36 24 74 -8 70C-34 64 -40 30 -42 0Z" fill="#e23b30"/><path d="M4 4C44 -6 60 40 30 82C8 74 -8 34 4 4Z" fill="#f7c531"/><path d="M14 40C40 36 48 58 30 82C16 76 8 58 14 40Z" fill="#2f62c9"/><path d="M-38 -26C-34 -48 0 -48 0 -22C-2 -4 -34 -4 -38 -26Z" fill="#fff"/><circle cx="-16" cy="-28" r="5" fill="#1a1a1a"/><path d="M-40 -34C-76 -38 -80 -4 -58 12C-56 -4 -48 -10 -36 -10Z" fill="#f4e7cf"/><path d="M-12 70v14M8 68v14" stroke="#555"/>'],
  ['Jaguar','Südamerika','Sein Fleckenmuster gibt es nur ein einziges Mal, wie einen Fingerabdruck.',610,890,'<path d="M116 30C168 30 172 -30 140 -40" fill="none" stroke="#1a1a1a" stroke-width="25"/><path d="M116 30C168 30 172 -30 140 -40" fill="none" stroke="#f2b13c" stroke-width="15"/><path d="M-60 60C-60 -14 60 -32 116 4C142 36 128 64 100 64Z" fill="#f2b13c"/><path d="M-84 -40l-8 -28 28 10M-10 -52l14 -24 12 28" fill="#f2b13c"/><path d="M-104 6C-104 -44 -66 -58 -40 -58S20 -44 20 4C18 44 -14 56 -42 56S-102 44 -104 6Z" fill="#f2b13c"/><path d="M-72 20C-70 0 -14 0 -12 20C-12 42 -28 46 -42 46S-72 42 -72 20Z" fill="#fff3d6"/><path d="M-52 10h20l-10 11z" fill="#1a1a1a"/><path d="M-42 21v8q-10 10 -18 3M-42 29q10 10 18 3" fill="none" stroke-width="4"/><circle cx="-68" cy="-10" r="9" fill="#8fd14f"/><circle cx="-16" cy="-10" r="9" fill="#8fd14f"/><circle cx="-68" cy="-10" r="3" fill="#1a1a1a"/><circle cx="-16" cy="-10" r="3" fill="#1a1a1a"/><g fill="none" stroke="#7a4a16" stroke-width="6"><path d="M36 4q10 -10 18 0M70 0q10 -8 18 2M48 34q10 -8 18 0M86 32q10 -8 18 2M-58 -38q8 -6 14 0M-36 -40q8 -6 14 0"/></g><path d="M-80 64C-90 40 -44 42 -48 64ZM0 64C-6 42 40 42 34 64Z" fill="#f7c566"/>'],
];
/* ----- Weltraum ----- */
const PLANETEN=[
  ['Mond','Dort wiegst du nur ein Sechstel.','<circle r="100" fill="#d9d9d2"/><circle cx="-34" cy="-30" r="22" fill="#bdbdb4"/><circle cx="38" cy="10" r="28" fill="#bdbdb4"/><circle cx="-22" cy="46" r="15" fill="#bdbdb4"/><circle cx="30" cy="-54" r="11" fill="#bdbdb4"/>'],
  ['Mars','Ein Tag ist dort rund 40 Minuten länger als bei uns.','<circle r="100" fill="#d9603a"/><path d="M-84 -30C-40 -10 10 -50 88 -34M-96 26C-40 50 20 8 92 34" stroke="#b34424" stroke-width="13" fill="none"/><path d="M-44 -86C-20 -74 20 -74 44 -86C20 -104 -20 -104 -44 -86Z" fill="#fff"/><circle cx="24" cy="66" r="12" fill="#b34424"/>'],
  ['Jupiter','Die Erde würde mehr als 1300-mal hineinpassen.','<circle r="100" fill="#efc99a"/><path d="M-92 -38C-40 -28 40 -48 92 -38M-99 -6C-40 6 40 -14 99 -6M-93 34C-40 46 40 24 93 34" stroke="#c8844f" stroke-width="15" fill="none"/><ellipse cx="38" cy="14" rx="26" ry="15" fill="#d6502f"/>'],
  ['Saturn','Er ist im Schnitt leichter als Wasser und würde schwimmen.','<path d="M-150 38A152 40 -14 0 1 146 -38" fill="none" stroke="#c9a878" stroke-width="20"/><circle r="84" fill="#f1d38c"/><path d="M-78 -26C-30 -14 30 -34 78 -26M-82 10C-30 22 30 2 82 10" stroke="#d3a95c" stroke-width="11" fill="none"/><path d="M-150 38A152 40 -14 0 0 146 -38" fill="none" stroke="#1a1a1a" stroke-width="27"/><path d="M-150 38A152 40 -14 0 0 146 -38" fill="none" stroke="#e6cb9c" stroke-width="17"/>'],
  ['Uranus','Er liegt auf der Seite und rollt um die Sonne.','<path d="M-20 -136A30 138 6 0 1 20 136" fill="none" stroke="#9adbe0" stroke-width="7"/><circle r="92" fill="#8fdfe3"/><path d="M-40 -60C-20 -76 20 -76 40 -60" stroke="#fff" stroke-width="9" fill="none"/><path d="M-20 -136A30 138 6 0 0 20 136" fill="none" stroke="#5fb3ba" stroke-width="8"/>'],
  ['Neptun','Dort weht der Wind mit rund 2000 Kilometern pro Stunde.','<circle r="96" fill="#3f6fe0"/><path d="M-82 -30C-40 -44 -10 -14 40 -30M-60 34C-20 20 30 50 84 28" stroke="#8fb0f7" stroke-width="10" fill="none"/><ellipse cx="22" cy="2" rx="24" ry="12" fill="#274bb0"/>'],
  ['Pluto','Für eine Runde um die Sonne braucht er 248 Jahre.','<circle r="78" fill="#d9bfa0"/><path d="M6 46C-40 14 -34 -20 -10 -18C0 -18 6 -8 8 -2C14 -12 24 -18 34 -14C56 -4 46 24 6 46Z" fill="#f8efe2"/><circle cx="-42" cy="30" r="10" fill="#b3946f"/>'],
  ['Andere Galaxie','Dort leuchten Milliarden Sterne.','<g fill="none" stroke-width="17"><path d="M0 0C40 -50 110 -20 96 50" stroke="#c79bff"/><path d="M0 0C-40 50 -110 20 -96 -50" stroke="#c79bff"/><path d="M0 0C60 20 50 90 -14 98" stroke="#8fb8ff"/><path d="M0 0C-60 -20 -50 -90 14 -98" stroke="#8fb8ff"/></g><circle r="28" fill="#fff3c4"/>'],
];
function rakete(z){
  const G=z==='r'?'<path d="M-15 -8l11 8-11 8M19 -8l-11 8 11 8" fill="none" stroke-width="4"/><path d="M-8 17q5 -6 10 0t10 0" fill="none" stroke-width="4"/>':`<circle cx="-9" cy="-3" r="3.500" fill="#1a1a1a" stroke="none"/><circle cx="13" cy="-3" r="3.500" fill="#1a1a1a" stroke="none"/><path d="${z==='y'?'M-3 13h11':'M-9 9q11 13 22 0'}" fill="none" stroke-width="4"/>`;
  return`<g class="rakete ${z||'aus'}"><g class="schub"><path d="M-170 -34C-250 -40 -290 0 -330 6C-290 14 -250 48 -170 40Z" fill="#ff9d2e" ${TL}/><path d="M-170 -18C-216 -20 -238 2 -262 5C-238 10 -216 26 -170 22Z" fill="#ffe26a"/></g><g ${TL}><path d="M-110 -56L-186 -122L-150 -40Z" fill="#e23b30"/><path d="M-110 60L-186 126L-150 44Z" fill="#e23b30"/><path d="M-176 -40L-150 -52L-150 56L-176 44Z" fill="#7c8a96"/><path d="M-150 -56C-40 -92 100 -84 196 2C100 90 -40 98 -150 60Z" fill="#f4f6f8"/><path d="M112 -58C146 -42 172 -20 196 2C172 26 146 46 112 62C126 24 126 -20 112 -58Z" fill="#e23b30"/><circle cx="24" cy="2" r="44" fill="#a9d8ff"/><circle cx="26" cy="4" r="30" fill="#f6cfa6"/><g transform="translate(24 2)">${G}</g><path d="M-96 -44C-88 -14 -88 18 -96 48" fill="none" stroke="#e23b30" stroke-width="11"/></g><g class="rauch" fill="#aeb8c2" stroke="#1a1a1a" stroke-width="4"><circle cx="-206" cy="0" r="17"/><circle cx="-238" cy="-22" r="13"/><circle cx="-262" cy="10" r="10"/></g></g>`;
}
/* ----- Verkehr ----- */
const STADT=[
  ['Wohnhaus',86,760,'<path d="M-60 0V-120H60V0Z" fill="#ffd27a"/><path d="M-76 -116L0 -186L76 -116Z" fill="#d9573c"/><path d="M-16 0V-52H16V0Z" fill="#8a5a30"/><path d="M-44 -98h26v26h-26zM18 -98h26v26h-26z" fill="#d6f0ff"/>'],
  ['Baum',188,762,'<path d="M-10 0V-60H10V0Z" fill="#8a5a30"/><path d="M0 -160C-52 -164 -66 -112 -44 -92C-62 -64 -26 -44 0 -52C26 -44 62 -64 44 -92C66 -112 52 -164 0 -160Z" fill="#59b35a"/>'],
  ['Hochhaus',270,760,'<path d="M-52 0V-290H52V0Z" fill="#9fc4e8"/><path d="M-32 -266h22v26h-22zM10 -266h22v26h-22zM-32 -218h22v26h-22zM10 -218h22v26h-22zM-32 -170h22v26h-22zM10 -170h22v26h-22zM-32 -122h22v26h-22zM10 -122h22v26h-22zM-32 -74h22v26h-22zM10 -74h22v26h-22z" fill="#fff3b0"/><path d="M0 -290v-34" /><circle cx="0" cy="-328" r="6" fill="#e23b30"/>'],
  ['Eisdiele',592,760,'<path d="M-62 0V-92H62V0Z" fill="#fff"/><path d="M-72 -92H72L58 -52C48 -40 34 -40 24 -52C14 -40 -4 -40 -14 -52C-24 -40 -42 -40 -52 -52Z" fill="#ff8fb8"/><path d="M-20 0V-36H20V0Z" fill="#8fd3ef"/><path d="M-14 -96L0 -132L14 -96Z" fill="#e0a45a" transform="rotate(180 0 -114)"/><circle cx="0" cy="-142" r="18" fill="#ffc9dd"/>'],
  ['Schule',696,760,'<path d="M-76 0V-132H76V0Z" fill="#f2a65a"/><path d="M-26 -132V-176L0 -200L26 -176V-132Z" fill="#f2a65a"/><circle cx="0" cy="-160" r="13" fill="#fff"/><path d="M0 -168v8h6" fill="none" stroke-width="3"/><path d="M-18 0V-48H18V0Z" fill="#7a4a2b"/><path d="M-62 -106h28v28h-28zM34 -106h28v28h-28zM-62 -52h28v26h-28zM34 -52h28v26h-28z" fill="#d6f0ff"/>'],
  ['Riesenrad',168,470,'<g class="riesen"><circle r="104" fill="none" stroke-width="7"/><path d="M-104 0H104M0 -104V104M-74 -74L74 74M-74 74L74 -74" stroke-width="4"/><g stroke-width="4"><circle cx="104" r="15" fill="#e23b30"/><circle cx="-104" r="15" fill="#2f8fe8"/><circle cy="104" r="15" fill="#f7c531"/><circle cy="-104" r="15" fill="#59b35a"/><circle cx="74" cy="74" r="15" fill="#c77be0"/><circle cx="-74" cy="-74" r="15" fill="#ff9d2e"/><circle cx="74" cy="-74" r="15" fill="#58c4ea"/><circle cx="-74" cy="74" r="15" fill="#ff8fb8"/></g></g><path d="M0 0L-52 160M0 0L52 160" stroke-width="8"/>'],
  ['Heißluftballon',640,250,'<g class="ballon"><path d="M0 -100C-78 -100 -96 -16 -30 44H30C96 -16 78 -100 0 -100Z" fill="#e23b30"/><path d="M0 -100C-34 -100 -40 -16 -12 44H12C40 -16 34 -100 0 -100Z" fill="#ffe26a"/><path d="M-24 46L-18 78M24 46L18 78" stroke-width="3"/><path d="M-22 78H22L16 108H-16Z" fill="#a8743f"/></g>'],
  ['Regenbogen',400,330,'<g fill="none" stroke-width="17"><path d="M-300 200A300 300 0 0 1 300 200" stroke="#e8584a"/><path d="M-283 200A283 283 0 0 1 283 200" stroke="#ffa83c"/><path d="M-266 200A266 266 0 0 1 266 200" stroke="#ffe26a"/><path d="M-249 200A249 249 0 0 1 249 200" stroke="#6cc56c"/><path d="M-232 200A232 232 0 0 1 232 200" stroke="#5a9df0"/></g>'],
];
const rad_=(x,r=19)=>`<g transform="translate(${x} 0)"><g class="rd"><circle r="${r}" fill="#2b3036"/><circle r="${r*.45}" fill="#cfd6dc"/><path d="M0 ${-r*.8}V${r*.8}" stroke="#cfd6dc" stroke-width="3"/></g></g>`;
const WAGEN=[
  [150,f=>`<path d="M-72 -14V-44C-60 -52 -46 -54 -38 -56L-20 -86H28L48 -54C62 -52 72 -46 74 -34V-14Z" fill="${f}"/><path d="M-26 -56L-12 -78H4V-56ZM12 -56V-78H24L36 -56Z" fill="#d6f0ff" stroke-width="4"/>${rad_(-42)}${rad_(44)}`],
  [150,f=>`<path d="M-74 -14V-46C-50 -56 40 -56 76 -40V-14Z" fill="${f}"/><path d="M-34 -52C-26 -80 20 -80 34 -50Z" fill="#d6f0ff"/>${rad_(-44)}${rad_(46)}`],
  [260,()=>`<path d="M-124 -14V-112C-124 -120 -118 -124 -110 -124H112C122 -124 126 -118 126 -110V-14Z" fill="#f7c531"/><path d="M-108 -106h34v34h-34zM-64 -106h34v34h-34zM-20 -106h34v34h-34zM24 -106h34v34h-34zM70 -106h48v46h-48z" fill="#d6f0ff" stroke-width="4"/>${rad_(-76,21)}${rad_(76,21)}`],
  [240,f=>`<path d="M-116 -14V-120H36V-14Z" fill="#fff"/><path d="M42 -14V-92H82L112 -52V-14Z" fill="${f}"/><path d="M56 -80H78L96 -54H56Z" fill="#d6f0ff" stroke-width="4"/>${rad_(-78,21)}${rad_(-28,21)}${rad_(80,21)}`],
  [120,()=>`<path d="M-40 -18L-10 -60H30L44 -18M-10 -60L6 -18H-40M6 -18L30 -60M-18 -72H0M26 -76H42" fill="none" stroke="#d9402f" stroke-width="6"/><circle cx="8" cy="-126" r="17" fill="#f6cfa6"/><path d="M-10 -130C-8 -152 26 -152 28 -128Z" fill="#2f8fe8"/><path d="M4 -108L-6 -76M4 -106L34 -82" stroke="#2f62c9" stroke-width="11"/>${rad_(-40,22)}${rad_(46,22)}`],
];
/* seltene Gäste: kommen nur ab und zu und nur, wenn es ruhig ist */
const GAESTE=[
  [230,()=>`<path d="M-108 -14V-96H50V-14Z" fill="#ffd9e8"/><path d="M50 -14V-76H84L108 -46V-14Z" fill="#fff"/><path d="M62 -66H80L94 -46H62Z" fill="#d6f0ff" stroke-width="4"/><path d="M-84 -80H-6V-44H-84Z" fill="#8fd3ef"/><path d="M-96 -84H6L-2 -64H-88Z" fill="#ff8fb8"/><path d="M-40 -100L-26 -136L-12 -100Z" transform="rotate(180 -26 -118)" fill="#e0a45a"/><circle cx="-26" cy="-146" r="18" fill="#fff3c4"/>${rad_(-66,20)}${rad_(66,20)}`],
  [270,()=>`<path d="M-128 -14V-84H40V-14Z" fill="#e23b30"/><path d="M46 -14V-104H92C104 -104 116 -76 118 -52V-14Z" fill="#e23b30"/><path d="M58 -92H88L100 -56H58Z" fill="#d6f0ff" stroke-width="4"/><path d="M-120 -98H30M-120 -112H30M-100 -112v14M-70 -112v14M-40 -112v14M-10 -112v14" stroke="#cfd6dc"/><path d="M62 -106h20v-12h-20z" fill="#5a9df0"/><path d="M-110 -52H20" stroke="#fff" stroke-width="8"/>${rad_(-86,21)}${rad_(76,21)}`],
  [210,()=>`<path d="M-70 -30V-70H-10V-100H44V-30Z" fill="#59b35a"/><path d="M-2 -92H36V-62H-2Z" fill="#d6f0ff" stroke-width="4"/><path d="M-54 -70v-34" stroke-width="8"/>${rad_(28,38)}${rad_(-52,24)}`],
];
const FARBEN=['#e8584a','#3f8ef0','#59b35a','#c77be0','#ff9d2e','#48b8b0'];
function szene(th){
  if(th==='urwald'){
    const blatt=(x,y,r,f)=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C34 -44 118 -50 168 0C118 40 34 44 0 0ZM4 0H150" fill="${f}" ${TL}/>`;
    return{hinten:`<rect width="1600" height="1000" fill="#d8f0c0"/><path d="M1100 0L700 1000H1000L1240 0ZM1400 0L1240 1000H1600V0Z" fill="#e8f8d2"/><path d="M0 330C120 250 200 330 320 280C460 220 560 320 700 270C860 210 980 310 1120 260C1280 210 1420 300 1600 240V1000H0Z" fill="#a9d88f"/><path d="M0 520C160 440 260 540 420 480C600 420 720 540 900 480C1100 420 1260 540 1600 450V1000H0Z" fill="#7dbf6d"/><path d="M0 800C200 740 420 820 640 780C900 730 1200 830 1600 760V1000H0Z" fill="#4f9a53"/><path d="M0 930C300 880 700 950 1000 920C1250 890 1450 940 1600 910V1000H0Z" fill="#377a41"/><g fill="#2f6e3a"><path d="M1600 0C1500 40 1480 160 1400 170C1470 70 1430 40 1380 0ZM0 0C90 40 130 130 210 130C150 60 180 40 220 0Z"/></g>`,
      vorn:`<g ${TL}><path d="M330 1010C356 880 350 640 356 470C360 330 350 250 340 170H470C462 280 462 420 470 560C478 760 470 900 520 1010Z" fill="#9a6a3c"/><path d="M356 520C280 540 160 520 40 548L36 520C160 496 270 508 352 470Z" fill="#9a6a3c"/><path d="M352 746C260 744 150 726 40 748V716C150 698 260 706 352 700Z" fill="#9a6a3c"/><path d="M462 300C560 290 660 262 780 276V246C660 232 560 252 464 252Z" fill="#9a6a3c"/><path d="M464 430C560 432 680 392 780 402V370C680 362 560 392 466 384Z" fill="#9a6a3c"/><path d="M130 936C260 916 560 916 700 942L696 976C560 958 260 958 134 972Z" fill="#8a5c31"/></g><g class="krone">${[[330,150,196,'#4fa94f'],[440,120,-24,'#5cbb58'],[400,130,-78,'#6ccb62'],[370,140,-128,'#4fa94f'],[470,170,14,'#6ccb62'],[330,190,158,'#5cbb58'],[430,100,-52,'#4fa94f'],[350,110,-158,'#6ccb62']].map(([x,y,r,f],i)=>`<g class="wuchs" data-i="${i}">${blatt(x,y,r,f)}</g>`).join('')}</g><g fill="none" stroke="#3f7d45" stroke-width="9"><path d="M560 262C566 420 540 470 552 560"/><path d="M86 540C80 600 96 640 84 690"/></g>`,
      figur:z=>`<g transform="translate(404 636) scale(.98)">${orang(z||'g')}</g>`,
      ding:i=>{const t=TIERE[i];return`<g transform="translate(${t[3]} ${t[4]})"><g class="tierg" ${TL}>${t[5]}</g></g>`;}};
  }
  if(th==='all'){
    let z=5;const R=()=>(z=z*16807%2147483647)/2147483647,S_=(n,r,o)=>{let q='';for(let i=0;i<n;i++){const x=R()*1600,y=R()*1000,g=r*(.6+R());q+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${g.toFixed(1)}"/><circle cx="${(x+1600).toFixed(0)}" cy="${y.toFixed(0)}" r="${g.toFixed(1)}"/>`;}return`<g opacity="${o}" fill="#fff">${q}</g>`;};
    return{hinten:`<rect width="1600" height="1000" fill="#141b3c"/><path d="M0 700C300 560 620 760 900 640C1200 520 1400 640 1600 560V1000H0Z" fill="#1b2450"/><path d="M0 860C300 760 700 900 1000 810C1250 740 1450 830 1600 780V1000H0Z" fill="#222d62"/><g class="sterne langsam">${S_(70,1.7,.7)}</g><g class="sterne schnell">${S_(34,3.2,.95)}</g><g class="schnuppe"><path d="M0 0L-150 60" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle r="7" fill="#fff3c4"/></g>`,
      vorn:'',figur:z=>`<g transform="translate(370 600) rotate(-9)">${rakete(z)}</g>`,
      ding:i=>`<g class="weltk" data-p="${i}"><g ${TL}>${PLANETEN[i][2]}</g></g>`};
  }
  return{hinten:`<rect width="1600" height="1000" fill="#c9ecff"/><circle cx="1380" cy="150" r="70" fill="#ffe26a"/><g class="wolken" fill="#fff"><path d="M200 170C200 130 260 120 280 146C300 116 360 130 354 170Z"/><path d="M900 110C900 70 960 60 980 86C1000 56 1060 70 1054 110Z"/><path d="M1250 300C1250 260 1310 250 1330 276C1350 246 1410 260 1404 300Z"/></g><path d="M0 640C260 520 520 640 800 560C1080 490 1320 600 1600 530V1000H0Z" fill="#bfe3a3"/><path d="M0 646H1600V1000H0Z" fill="#8fcf7a"/><path d="M0 652H1600V666H0Z" fill="#e9e4d8"/><path d="M0 666H1600V840H0Z" fill="#5b6570"/><path d="M0 840H1600V854H0Z" fill="#e9e4d8"/><path d="M20 752H1600" stroke="#fff" stroke-width="7" stroke-dasharray="62 48"/><path d="M322 756V836M1280 670V748" stroke="#fff" stroke-width="10"/><g fill="#fff"><circle cx="90" cy="905" r="7"/><circle cx="130" cy="935" r="7"/><circle cx="700" cy="900" r="7"/><circle cx="1100" cy="920" r="7"/><circle cx="1420" cy="900" r="7"/></g>`,
    vorn:'',figur:z=>`<g ${TL}><path d="M424 ${RAND}V560" stroke-width="22"/><path d="M424 ${RAND}V560" stroke="#7c8a96" stroke-width="12"/><path d="M392 ${RAND+3}V${RAND-10}H456V${RAND+3}Z" fill="#7c8a96"/><path class="kasten" d="${skizze(352,262,144,310,'vampel')}" fill="#2b3036" stroke-width="7"/></g><circle class="lampe r${z==='r'?' an':''}" cx="424" cy="322" r="42"/><circle class="lampe y${z==='y'?' an':''}" cx="424" cy="418" r="42"/><circle class="lampe g${z==='g'?' an':''}" cx="424" cy="514" r="42"/>`,
    ding:i=>{const t=STADT[i];return`<g transform="translate(${t[1]} ${t[2]})"><g class="tierg" ${TL}>${t[3]}</g></g>`;}};
}
/* ----- Ablauf ----- */
const THS={n:0,max:0,z:0,rotSeit:0,gast:0,fakt:null,raf:0,wagen:[]};
const thema=()=>{const t=tafelSet().thema;return THEMEN[t]?t:'ampel';},hatBild=()=>!['ampel','baelle'].includes(thema());
function themaNeu(){Object.assign(THS,{n:0,max:0,z:Date.now(),rotSeit:0,fakt:null,voll:false});if(S.tafel)malTafel();}
/* läuft bei jeder Messung mit: grün wächst, gelb wartet, langes Rot nimmt langsam wieder weg */
function themaTick(){
  if(!hatBild())return;const j=Date.now(),dt=Math.min(1,(j-(THS.z||j))/1000);THS.z=j;const s=(tafelSet().schritt||60),alt=Math.floor(THS.n);
  if(TA.farbe==='g'){THS.rotSeit=0;THS.n=Math.min(THN,THS.n+dt/s);THS.max=Math.max(THS.max,THS.n);}
  else if(TA.farbe==='r'){THS.rotSeit=THS.rotSeit||j;if(j-THS.rotSeit>5000)THS.n=Math.max(Math.floor(THS.max/2),THS.n-dt/s*1.5);}else THS.rotSeit=0;
  const neu=Math.floor(THS.n);if(neu>alt)themaDa(neu-1);
  if(TA.farbe==='g'&&j>THS.gast){if(THS.gast)themaGast();THS.gast=j+14000+Math.random()*16000;}
  themaZeig();
}
function themaDa(i){const th=thema(),q=th==='urwald'?TIERE[i]:th==='all'?PLANETEN[i]:STADT[i];THS.fakt={t:Date.now(),kopf:th==='urwald'?q[0]+' ('+q[1]+')':q[0],text:th==='urwald'?q[2]:th==='all'?q[1]:'Neu in eurer Stadt'};if(i===THN-1)setTimeout(()=>{if(S.tafel&&THS.n>=THN){THS.fakt={t:Date.now(),kopf:THEMEN[th].ziel,text:'Stark, das habt ihr zusammen geschafft.'};themaZeig();}},6500);}
/* ab und zu etwas Besonderes */
function themaGast(){
  const e=$('#tafel'),th=thema();if(th==='verkehr')THS.gastKommt=true;
  else if(th==='all'){const s=$('.schnuppe',e);if(s&&!ruhig.matches){s.setAttribute('transform',`translate(${900+Math.random()*500} ${60+Math.random()*200})`);s.animate([{opacity:0,translate:'0 0'},{opacity:1,offset:.2},{opacity:0,translate:'-620px 250px'}],{duration:1500,easing:'ease-in'});}}
  else{const l=$$('.ding.da .tierg',e);if(l.length&&!ruhig.matches)l[Math.random()*l.length|0].animate([{transform:'none'},{transform:'translateY(-22px) rotate(-5deg)'},{transform:'none'},{transform:'translateY(-12px) rotate(4deg)'},{transform:'none'}],{duration:1100,easing:'ease-in-out'});}
}
function themaZeig(){
  const e=$('#tafel'),th=thema();if(!S.tafel||!hatBild())return;const zst=TA.an?TA.farbe:'',n=Math.floor(THS.n+1e-6),q=$('.szene',e);if(!q)return;
  if(q.dataset.z!==zst){q.dataset.z=zst;e.dataset.z=zst;$('.figur',e).innerHTML=szene(th).figur(zst);}
  $$('.ding',e).forEach((d,i)=>{const da=i<n;if(d.classList.contains('da')!==da)d.classList.toggle('da',da);});$$('.wuchs',e).forEach((d,i)=>d.classList.toggle('da',i<Math.ceil(THS.n+1)));
  if(th==='all')allZeig(e,n);
  const w=$('.thzahl',e);if(w){const r=THS.n-n,t=n>=THN?THEMEN[th].ziel:THEMEN[th].was(n);if(w.firstChild.textContent!==t)w.firstChild.textContent=t;$('.thbalken b',e).style.width=(n>=THN?100:r*100)+'%';}
  const f=$('.fakt',e),an=THS.fakt&&Date.now()-THS.fakt.t<9000;if(f){f.classList.toggle('an',!!an);if(an&&f.dataset.k!==THS.fakt.kopf){f.dataset.k=THS.fakt.kopf;f.replaceChildren(h('b',{},THS.fakt.kopf),h('span',{},THS.fakt.text));}}
}
/* Der nächste Planet kommt näher, je länger es ruhig ist */
function allZeig(e,n){
  const r=THS.n-n,ziel=Math.min(n,THN-1);$$('.weltk',e).forEach((g,i)=>{const an=i===ziel||i===n-1&&r<.16;g.style.opacity=an?1:0;const f=i===ziel&&n<THN?r:1,weg=i===n-1&&n<THN?r/.16:0,k=.2+.95*f;g.setAttribute('transform',`translate(${700-130*f-520*weg} ${170+70*f+30*weg}) scale(${(k*(1-weg*.3)).toFixed(3)})`);});
  const m=$('.spur .ich',e);if(m)m.setAttribute('transform',`translate(${70+THS.n/THN*660} 0)`);
}
const spur=()=>`<g class="spur" transform="translate(0 905)"><path d="M70 0H730" stroke="#fff" stroke-width="5" stroke-dasharray="3 15" stroke-linecap="round" opacity=".75"/>${PLANETEN.map((p,i)=>`<g transform="translate(${70+(i+1)/THN*660} 0) scale(.2)" ${TL}>${p[2]}</g>`).join('')}<circle cx="70" r="15" fill="#4a90e2" stroke="#fff" stroke-width="3"/><path d="M58 -4q10 -9 14 2t12 0" stroke="#59b35a" stroke-width="6" fill="none"/><g class="ich"><path d="M-17 -34h34l-17 22z" fill="#ffe26a" stroke="#1a1a1a" stroke-width="4" stroke-linejoin="round"/></g></g>`;
/* RAND: Höhe im Bild, auf der Häuser und Mast stehen. Das Bild wird so verschoben, dass sie auf jedem Gerät genau am hinteren Straßenrand stehen (Höhe 662 im Hintergrund). */
function buehneRichten(){
  const b=$('#tafel .szene'),B=$('#tafel .thhinten svg');if(!b||!B)return;const alt=+b.dataset.dy||0,m=b.getScreenCTM(),h_=B.getScreenCTM();if(!m||!h_)return;
  const dy=Math.round(662*h_.d+h_.f-(RAND*m.d+m.f-alt));if(Math.abs(dy-alt)<2)return;b.dataset.dy=dy;b.style.transform=`translateY(${dy}px)`;
}
/* Autos: halten bei Rot an der Haltelinie, bei Gelb fahren sie langsam */
function verkehrStart(){
  cancelAnimationFrame(THS.raf);const G=$('#tafel .strasse');if(!G)return;G.replaceChildren();let nr=0;
  const neuW=(spurN,x,gast)=>{const T=gast?GAESTE[Math.random()*GAESTE.length|0]:WAGEN[Math.random()*WAGEN.length|0],g=svg(`<svg><g class="wagen"><g ${spurN?'transform="scale(-1 1)"':''} ${TL}>${T[1](FARBEN[nr++%FARBEN.length])}</g></g></svg>`).firstElementChild;G.append(g);if(spurN)G.prepend(g);return{g,l:T[0],s:spurN,x,v:0};};
  let bild_=0;buehneRichten();
  THS.wagen=[neuW(0,120),neuW(0,760),neuW(0,1320),neuW(1,300),neuW(1,900),neuW(1,1480)];let alt=performance.now();
  const lauf=t=>{if(!S.tafel||thema()!=='verkehr'||!G.isConnected)return;if(bild_++%20===0)buehneRichten();const dt=Math.min(.05,(t-alt)/1000);alt=t;const z=TA.an?TA.farbe:'g',vm=z==='g'?170:z==='y'?80:150;
    for(const s of[0,1]){const L=THS.wagen.filter(w=>w.s===s).sort((a,b)=>b.x-a.x);
      L.forEach((w,i)=>{const vor=L[i?i-1:L.length-1],wrap=i?0:1900,frei=vor===w?9999:vor.x+wrap-w.x-(vor.l+w.l)/2-34,halt=z==='r'?[(s?1600-1290:312)].map(h=>h-w.x-w.l/2-12).filter(d=>d>-6)[0]:undefined;let ziel=vm;if(halt!==undefined&&halt<170)ziel=Math.max(0,Math.min(vm,halt*1.3));ziel=Math.min(ziel,Math.max(0,frei*1.6));w.v+=clamp(ziel-w.v,-420*dt,120*dt);w.x+=w.v*dt;
        if(w.x>1600+w.l){const minX=Math.min(...L.map(q=>q.x-q.l/2)),n=neuW(s,Math.min(-220,minX-240),THS.gastKommt);THS.gastKommt=false;w.g.remove();THS.wagen[THS.wagen.indexOf(w)]=n;}
        w.g.setAttribute('transform',`translate(${(s?1600-w.x:w.x).toFixed(1)} ${s?738:822})${s?' scale(.86)':' scale(.94)'}`);w.g.classList.toggle('steht',w.v<6);});}
    THS.raf=requestAnimationFrame(lauf);};THS.raf=requestAnimationFrame(lauf);
}
/* Bühne und Hintergrund für die Tafel */
function themaBild(th){
  const s=szene(th),hinten=h('div',{class:'thhinten','aria-hidden':'true'},svg(`<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMid slice">${s.hinten}</svg>`));
  const dinge=Array.from({length:THN},(_,i)=>`<g class="ding" data-i="${i}">${s.ding(i)}</g>`),hint=th==='verkehr'?[7,5,6]:[],rest=[...Array(THN).keys()].filter(i=>!hint.includes(i));
  const buehne=svg(`<svg class="szene" data-z="?" viewBox="0 0 800 1000" role="img" aria-label="Thema ${THEMEN[th].n}">${hint.map(i=>dinge[i]).join('')}${s.vorn}${rest.map(i=>dinge[i]).join('')}<g class="figur"></g>${th==='all'?spur():''}</svg>`);
  buehne.addEventListener('click',e=>{const d=e.target.closest('.ding.da');if(!d||th==='all')return;const i=+d.dataset.i,q=$('.tierg',d);themaDa(i);if(i===THN-1&&THS.fakt)THS.fakt.t=Date.now();themaZeig();if(!ruhig.matches)q.animate([{transform:'none'},{transform:'scale(1.14) rotate(-6deg)'},{transform:'scale(1.1) rotate(6deg)'},{transform:'none'}],{duration:700});});
  return{hinten,buehne};
}
