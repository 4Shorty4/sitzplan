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
/* Derselbe Kreis wie beim Schüler, nur für alle am Tisch. In der Mitte steht der Tisch, der blaue Knopf ändert Nummer, Name und Farbe. */
const TRADW=[['+','p','Plus'],['wurf','','Auslosen'],['hoch','up','gut'],['gruppe','','Gruppe'],['-','m','Minus'],['H','h','ohne HA'],['runter','dn','nicht gut'],['ampel','','Zeit']];
function tischAuf(g){
  const p=plan(),c=cls(),t=p.desks.filter(d=>d.g===g);if(!t.length)return;zuPop();const ids=t.map(d=>sitzt(d)).filter(Boolean),n=(nummern(p).find(q=>q.t[0].g===g)||{}).n,name=tischText(t,n||''),l=aktiv(),b=$('#stage').getBoundingClientRect(),m=toStage(mitte(t)),o=$('#bar').hidden?0:$('#bar').offsetHeight+10,R=Math.max(92,Math.min(116,(Math.min(b.width,b.height-o)-90)/2)),x=clamp(m.x,R+42,b.width-R-42),y=clamp(m.y,R+42,Math.max(R+42,b.height-R-42-o));
  const fu=fn=>()=>{zuPop();fn();},ein=k=>fu(()=>tischEv(ids,k,name)),tun=[ein('+'),fu(()=>{const da=ids.filter(s=>!(l&&l.abs.includes(s)));if(da.length)mDran(stu(da[Math.random()*da.length|0]));}),ein('u'),fu(()=>uebergang(()=>{S.data=true;mehrStart(ids);})),ein('-'),ein('H'),ein('d'),fu(()=>{if(!S.tafel)tafelUm();})];
  const e=h('div',{class:'pop rad trad',role:'group','aria-label':name+': für alle',style:`left:${x}px;top:${y}px;--r:${R}px`},h('div',{class:'radm'},h('b',{},name),h('span',{class:'trn'},ids.length?namenL(idSort(ids,c),c):'niemand sitzt hier'),h('button',{class:'radub','aria-label':name+' bearbeiten',on:{click:fu(()=>mTischNamen(g))}},'Bearbeiten')));
  TRADW.forEach(([z,k,tt],i)=>{const w=i*Math.PI/4-Math.PI/2;e.append(h('button',{class:'rk '+k,style:`left:${Math.cos(w)*R}px;top:${Math.sin(w)*R}px`,'aria-label':tt+' für '+name,disabled:!ids.length&&i<7,on:{click:tun[i]}},z.length>1?ic(z,26):h('b',{},z==='-'?'−':z),h('span',{},tt)));});
  $('#stage').append(e);if(!ruhig.matches)e.animate([{scale:'.6',opacity:0},{scale:'1',opacity:1}],{duration:190,easing:'cubic-bezier(.2,.9,.3,1.15)'});
}
/* Die Nummer steht in der Mitte des Tischs. Bei einer einzelnen Reihe rückt sie etwas nach vorn, damit sie keinen Namen verdeckt. */
function nrOrt(t,p){
  const m=mitte(t),d=t.reduce((a,q)=>Math.hypot(q.x-m.x,q.y-m.y)<Math.hypot(a.x-m.x,a.y-m.y)?q:a),h_=quer(d)?p.dw:p.dh,[ax,ay]=rotp(0,1,d.r||0),reihe=t.every(q=>Math.abs((q.x-m.x)*ax+(q.y-m.y)*ay)<h_*.3),nah=Math.hypot(d.x-m.x,d.y-m.y)<Math.min(p.dw,p.dh)*.36,k=reihe?h_*.36:nah?h_/2:0;return vp({x:m.x+ax*k,y:m.y+ay*k});
}
