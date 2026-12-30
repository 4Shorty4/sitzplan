'use strict';
/* ===== Aussehen der Tische, je Raum wählbar (r.tisch). Alle bis auf „Mit Schrank“ stehen auf Füßen, man sieht darunter durch. ===== */
const TLOOK=[['metall','Metallgestell'],['beine','Weiß'],['holz','Holz'],['buche','Helle Buche'],['blau','Blau'],['gruen','Grün'],['schrank','Mit Unterschrank']];
const tischLook=(r=room())=>r&&TLOOK.some(q=>q[0]===r.tisch)?r.tisch:r&&istLabor(r)?'metall':'beine',tischOffen=r=>tischLook(r)!=='schrank';
function tischSetz(k){const t=raumTeilt().length?raumTrennen():'';undoPlan('Tische');room().tisch=k;save();render();return t;}
const tischLookWahl=()=>h('div',{class:'tlook',role:'group','aria-label':'Aussehen der Tische'},TLOOK.map(([k,t])=>h('button',{'aria-label':t,title:t,'data-tl':k,'aria-pressed':String(tischLook()===k),on:{click:()=>eigenSagen(tischSetz(k))}},svg(`<svg viewBox="0 0 46 32" aria-hidden="true">${k==='schrank'?'<path class="tk1" d="M6 13h34v15H6z"/><path d="M23 13v15" class="tk2"/>':'<path class="tk2" d="M9 12v16M37 12v16M14 10v10M32 10v10"/>'}<path class="tk0" d="M8 4h30l5 8H3z"/><path class="tk3" d="M3 12h40v3H3z"/></svg>`))));
/* ===== Tischnummer antippen: etwas für alle an diesem Tisch ===== */
function tischEv(ids,k,name){
  if(imEntwurf())return;const l=aktiv();if(!l)return ohneStunde(()=>tischEv(ids,k,name));const c=cls(),da=ids.filter(s=>!l.abs.includes(s)&&!(k==='H'&&hatH(s,l)));if(!da.length)return toast('An diesem Tisch ist heute niemand da');
  const N=da.map(s=>({id:uid(),s,k,t:+now()}));l.ev.push(...N);undoPush(NAMEN[k]+' für '+name,()=>{l.ev=l.ev.filter(e=>!N.includes(e)&&!N.some(n=>n.id===e.id));});save();render();
  toast(markenAn()?NAMEN[k]+' für '+name+': '+namenL(idSort(da,c),c):'Eingetragen',true);
}
function tischAuf(g,x,y){
  const p=plan(),c=cls(),t=p.desks.filter(d=>d.g===g);if(!t.length)return;const ids=t.map(d=>sitzt(d)).filter(Boolean),n=(nummern(p).find(q=>q.t[0].g===g)||{}).n,name=tischName(t)||'Tisch '+(n||''),b=$('#stage').getBoundingClientRect(),l=aktiv(),fu=fn=>()=>{zuPop();fn();};
  pop({x:x-b.left,y:y-b.top-6},h('div',{class:'tpop'},h('div',{class:'tpopk'},h('b',{},name),h('span',{},namenL(idSort(ids,c),c)||'frei')),
    ids.length?h('div',{class:'tpopz',role:'group','aria-label':'Für alle am Tisch'},[['+','plus','Plus','+'],['-','minus','Minus','−'],['u','gut','gut',null,'hoch'],['d','ngut','nicht gut',null,'runter'],['H','ha','ohne HA','H']].map(([k,kl,tt,z,i])=>h('button',{class:'tpk '+kl,'aria-label':tt+' für alle an '+name,on:{click:fu(()=>tischEv(ids,k,name))}},i?ic(i,24):h('b',{},z),h('span',{},tt)))):null,
    h('div',{class:'tpopb'},ids.length>1?h('button',{class:'btn small',on:{click:fu(()=>{const da=ids.filter(s=>!(l&&l.abs.includes(s)));if(da.length)mDran(stu(da[Math.random()*da.length|0]));})}},ic('wurf',18),'Einen auslosen'):null,h('button',{class:'btn small',on:{click:fu(()=>mTischNamen(g))}},ic('stift',18),'Nummer und Farbe'),ids.length>1?h('button',{class:'btn small',on:{click:fu(()=>uebergang(()=>{S.data=true;mehrStart(ids);}))}},ic('gruppe',18),'Als Gruppe'):null,h('button',{class:'btn small',on:{click:fu(()=>{if(!S.tafel)tafelUm();})}},ic('ampel',18),'Zeit geben'))));
}
