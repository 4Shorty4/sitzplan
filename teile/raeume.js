'use strict';
/* Räume: eigener Knopf in der Leiste. Raum wechseln, umbenennen, Aussehen, Boden, Wände und Möbel an einer Stelle. */
const istRaumTab=()=>S.mode==='tische'&&!!S.rtab&&S.rtab!=='tische';
/* Wechselt in „Tische“ oder „Räume“ und bleibt dabei auf der richtigen Seite */
function modus(m,tab){
  if(m!=='tische')return setMode(m);
  if(S.mode!=='tische')setMode('tische');S.rtab=tab||'tische';S.sel=null;S.auf=S.wege=S.form=false;S.aus=null;zoomWeg(true);render();
}
function raumTabs(b,p,fertig){
  const teilt=raumTeilt(),raum=S.rtab!=='tische';
  return h('div',{class:'zeile rtabz'},raum?h('div',{class:'seg',role:'group','aria-label':'Was möchtest du ändern?'},[['raum','Raum','haus'],['wand','Wände','bild'],['moebel','Möbel und Deko','deko']].map(([k,t,i])=>h('button',{class:'btn small','aria-pressed':String(S.rtab===k),on:{click:()=>{if(S.rtab!==k)uebergang(()=>modus('tische',k));}}},ic(i,18),t))):h('b',{class:'bart'},'Tische in „'+room().name+'“'),
    teilt.length?h('span',{class:'teiltz'},'Gilt auch für '+teilt.map(x=>uName(cls(),x)).join(' und ')+'.',h('button',{class:'btn small',on:{click:()=>{const t=raumTrennen();render();toast('„'+room().name+'“ ist jetzt ein eigener Raum.'+t,true);}}},'Trennen')):null,h('i',{class:'luecke'}),fertig());
}
/* Raum antippen: gehört er schon dazu, öffnet er sich. Sonst fragt die App, ob er den jetzigen ersetzt oder dazukommt. */
function raumTipp(r){const c=cls();if(r===room())return;if(raumDabei(c,r))return uebergang(()=>raumNehmen(r.id));mRaumAendern(r.id);}
function raumName(r,feld){
  const n=feld.value.trim();if(!n||n===r.name){feld.value=r.name;return;}
  if(db.rooms.some(x=>x!==r&&nrm(x.name)===nrm(n))){toast('Diesen Raum gibt es schon');feld.value=r.name;return;}
  const alt=r.name,lab=istLabor(r);r.name=n;if(r.labor===undefined&&istLabor(r)!==lab)r.labor=lab;undoPush('Raum umbenannt',()=>{r.name=alt;});save();render();toast('Der Raum heißt jetzt „'+n+'“',true);
}
function aussehenSetz(lab){if(istLabor()===lab)return'';const t=raumTrennen(lab);undoPlan('Aussehen');lookSetz(room(),lab);save();render();return t;}
function bodenSetz(k){const t=raumTeilt().length?raumTrennen():'';undoPlan('Boden');if(room())room().boden=k;else db.set.boden=k;save();render();return t;}
const eigenSagen=t=>{if(t)toast('„'+room().name+'“ ist jetzt ein eigener Raum.'+t,true);};
async function raumLoeschen(r){
  if(db.rooms.length<2){toast('Ein Raum muss bleiben');return false;}
  if(!await frage(r.name+' löschen?','Die Sitzpläne aller Klassen in diesem Raum gehen mit. Alles bleibt 30 Tage im Papierkorb und lässt sich zurückholen.','Raum löschen','Abbrechen',true))return false;
  const weg_=inKorb('Raum',r.name,()=>{db.rooms=db.rooms.filter(x=>x!==r);for(const T of['plans','entwurf'])for(const k in db[T])if(k.endsWith('|'+r.id))delete db[T][k];for(const c of db.classes){if(c.raum===r.id)c.raum=null;if(c.ohne)delete c.ohne[r.id];for(const k of Object.keys(c.raeume||{}))if(k===r.id||k.endsWith('|'+r.id))delete c.raeume[k];for(const x of c.fx||[])if(x.r===r.id)delete x.r;}for(const k in db.tt.cells)if(db.tt.cells[k].r===r.id)db.tt.cells[k].r=(cls(db.tt.cells[k].c)||{}).raum||db.rooms[0].id;});
  const u_=S.undo.pop();if(db.set.rid===r.id)db.set.rid=db.rooms[0].id;S.undo=u_?[u_]:[];save();setMode('');neu();korbToast(weg_);return true;
}
/* Leiste unten: der Raum selbst */
function barRaum(b,p,r,fertig){
  const c=cls(),eig=x=>raumDabei(c,x)||x===r,L=[...db.rooms.filter(eig),...db.rooms.filter(x=>!eig(x))],lab=istLabor(),BL=lab?[BOEDEN[BOEDEN.length-1],...BOEDEN.slice(0,-1)]:BOEDEN,da=bodenArt();
  b.className='stellen raumb'+(barNeben(p)?' neben':'');
  const feld=h('input',{type:'text',value:r.name,'aria-label':'Name des Raums',maxlength:40,autocomplete:'off',on:{change:e=>raumName(r,e.target),keydown:e=>{if(e.key==='Enter')e.target.blur();}}});
  b.append(raumTabs(b,p,fertig),
    h('div',{class:'zeile raeuz',role:'group','aria-label':'Räume'},L.map(x=>h('button',{class:'btn small'+(eig(x)?'':' fremd'),'aria-pressed':String(x===r),on:{click:()=>raumTipp(x)}},x.name)),h('button',{class:'btn small neur',on:{click:()=>mRaumNeu(id=>setTimeout(()=>mRaumAendern(id)))}},ic('plus',17),'Neuer Raum')),
    h('div',{class:'zeile raumz'},h('label',{class:'rname'},ic('stift',19),feld),h('div',{class:'seg',role:'group','aria-label':'Aussehen'},[[false,'Klassenraum'],[true,'Labor']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(lab===k),on:{click:()=>{if(lab!==k)uebergang(()=>eigenSagen(aussehenSetz(k)));}}},t))),
      h('div',{class:'bodz',role:'group','aria-label':'Boden'},BL.map(([k,t])=>h('button',{'aria-label':t,title:t,'aria-pressed':String(da===k),on:{click:()=>eigenSagen(bodenSetz(k))}},h('i',{class:'bodm','data-b':k}))))),
    h('div',{class:'zeile'},btn('Stunden',()=>mStunden(c,fachJetzt(c),r.id),'',{ic:'uhr',label:'Stunden in diesem Raum'}),c.students.length?btn('Kursliste',()=>mDabei(r.id),'',{ic:'kurs',an:!!ohneIn(c,r.id).length}):'',btn(r.zu?'Aufschließen':'Abschließen',()=>{if(!r.zu)return abschliessen();r.zu=false;save();render();},'',{ic:r.zu?'offen':'schloss'}),btn('Ansicht',mRaumbild,'',{ic:'auge',label:'Von oben, vom Pult aus oder flach'}),btn('Alle Räume',mRaeume,'',{ic:'liste'}),btn('Raum löschen',()=>raumLoeschen(r),'',{ic:'muell',aus:db.rooms.length<2})));
}
