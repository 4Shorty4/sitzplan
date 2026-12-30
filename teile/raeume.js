'use strict';
/* Räume: jeden Raum für sich gestalten, unabhängig von der Klasse. S.rallg ist der Raum, der hier gerade offen ist.
   Danach ordnet man die Klasse, die oben gewählt ist, einem Raum zu. */
const istRaumTab=()=>S.mode==='tische'&&(!!S.rallg||!!S.rtab&&S.rtab!=='tische');
/* Die Tische eines Raums ohne Klasse (r.grund). Solange dort nichts Eigenes steht, zeigt die App die Tische der offenen oder einer anderen Klasse, ohne Namen. */
function grundVon(id){
  const r=db.rooms.find(x=>x.id===id);if(!r)return;if(r.grund)return r.grund;const Z_=S.grundZ=S.grundZ||{};if(Z_[id])return Z_[id];
  const k=[db.set.cid+'|'+id,...Object.keys(db.plans).filter(x=>x.endsWith('|'+id))].find(x=>db.plans[x]&&(db.plans[x].desks||[]).length),g=k?standVon(db.plans[k]):{...vorlPlan([],vorlMass(r)),raster:false};
  g.seats={};delete g.zu;g.desks=g.desks.filter(d=>!d.sonder);return Z_[id]=g;
}
function grundFest(){const r=room();if(S.rallg&&r&&!r.grund){r.grund=grundVon(r.id);save();}}
function grundSetz(neu_,vid){const r=room(),g=clone(neu_);g.seats={};delete g.hist;g.vid=vid||null;r.grund=g;return g;}
/* Wechselt in „Tische“ oder „Räume“ und bleibt dabei auf der richtigen Seite */
function modus(m,tab,allg){
  if(m!=='tische')return setMode(m);
  if(S.mode!=='tische')setMode('tische');const g=allg||!!tab&&tab!=='tische';S.grundZ=null;S.rallg=g?S.rallg||db.set.rid:null;S.rtab=tab||'tische';S.sel=null;S.auf=S.wege=S.form=false;S.aus=null;zoomWeg(true);if(g&&S.rtab==='tische')grundFest();render();
}
function raumTabs(b,p,fertig){
  const teilt=raumTeilt();
  return h('div',{class:'zeile rtabz'},S.rallg?[S.rtab!=='raum'?h('b',{class:'bart'},room().name):null,h('div',{class:'seg',role:'group','aria-label':'Was möchtest du ändern?'},[['raum','Raum','haus'],['tische','Tische','tisch'],['wand','Wände','bild'],['moebel','Möbel und Deko','deko']].map(([k,t,i])=>h('button',{class:'btn small','aria-pressed':String(S.rtab===k),on:{click:()=>{if(S.rtab!==k)uebergang(()=>modus('tische',k,true),k==='tische'?{flach:true}:{});}}},ic(i,18),t)))]:h('b',{class:'bart'},'Tische der '+cls().name+' in „'+room().name+'“'),
    teilt.length?h('span',{class:'teiltz'},'Gilt auch für '+teilt.map(x=>uName(cls(),x)).join(' und ')+'.',h('button',{class:'btn small',on:{click:()=>{const t=raumTrennen();render();toast('„'+room().name+'“ ist jetzt ein eigener Raum.'+t,true);}}},'Trennen')):null,h('i',{class:'luecke'}),fertig());
}
/* Raum antippen: er öffnet sich hier zum Gestalten, ganz ohne Frage nach der Klasse */
function raumTipp(r){if(r===room())return;uebergang(()=>{S.rallg=r.id;S.grundZ=null;S.sel=null;S.undo=[];zoomWeg(true);if(S.rtab==='tische')grundFest();render();});}
/* ----- Klasse einem Raum zuordnen ----- */
function zuordnen(id){
  const c=cls(),f=fachJetzt(c),a=room(db.set.rid),r=room(id),los=statt=>{alleZu();setMode('');raumNehmen(id,statt);if(!statt&&planVoll())mStunden(c,f,id);};
  if(!a||a===r||!planDrin(c,a)||!raumDabei(c,a))return uebergang(()=>los(true));
  fenster(uName(c,f)+' in „'+r.name+'“',()=>h('div',{class:'wahlz'},
    h('button',{class:'li tap',on:{click:()=>los(true)}},h('div',{class:'g'},h('b',{},'Statt „'+a.name+'“'),h('small',{},'Der Stundenplan wird angepasst, „'+a.name+'“ verschwindet oben.')),ic('pfeil',20)),
    h('button',{class:'li tap',on:{click:()=>los(false)}},h('div',{class:'g'},h('b',{},'Zusätzlich zu „'+a.name+'“'),h('small',{},'Beide Räume stehen dann oben zur Auswahl.')),ic('pfeil',20))),{w:560});
}
/* Die Tische des Raums für die Klasse übernehmen, die Schüler rücken mit */
function grundAnKlasse(){
  const c=cls(),r=room(),k=c.id+'|'+r.id,{seats:_,...g}=standVon(plan()),alt=db.plans[k]&&JSON.stringify(db.plans[k]);if(db.plans[k])standMerken(db.plans[k],true);setzePlan(g,c.id,r.id);S.dirty=true;undoPush('Tische übernommen',()=>{if(alt)db.plans[k]=JSON.parse(alt);else delete db.plans[k];});save();
  const o=raumKl(c,r.id).students.filter(s=>!deskOf(s.id,db.plans[k])).length;toast(c.name+' hat jetzt diese Tische.'+(o?' '+mehr(o,'Schüler hat','Schüler haben')+' noch keinen Platz.':' Die Schüler sind mitgerückt.'),true);
}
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
  const u_=S.undo.pop();if(db.set.rid===r.id)db.set.rid=db.rooms[0].id;S.undo=u_?[u_]:[];save();const war=!!S.rallg;setMode('');if(war)modus('tische','raum');neu();korbToast(weg_);return true;
}
/* Leiste unten: der Raum selbst */
function barRaum(b,p,r,fertig){
  const c=cls(),f=fachJetzt(c),lab=istLabor(),BL=lab?[BOEDEN[BOEDEN.length-1],...BOEDEN.slice(0,-1)]:BOEDEN,da=bodenArt(),hier=raumDabei(c,r)&&planDrin(c,r),n=uName(c,f);
  b.className='stellen raumb'+(barNeben(p)?' neben':'');
  const feld=h('input',{type:'text',value:r.name,'aria-label':'Name des Raums',maxlength:40,autocomplete:'off',on:{change:e=>raumName(r,e.target),keydown:e=>{if(e.key==='Enter')e.target.blur();}}});
  b.append(raumTabs(b,p,fertig),
    h('div',{class:'zeile raeuz',role:'group','aria-label':'Räume'},db.rooms.map(x=>h('button',{class:'btn small','aria-pressed':String(x===r),on:{click:()=>raumTipp(x)}},x.name)),h('button',{class:'btn small neur',on:{click:()=>mRaumNeu(id=>setTimeout(()=>raumTipp(room(id))))}},ic('plus',17),'Neuer Raum')),
    h('div',{class:'zeile raumz'},h('label',{class:'rname'},ic('stift',19),feld),h('div',{class:'seg',role:'group','aria-label':'Aussehen'},[[false,'Klassenraum'],[true,'Labor']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(lab===k),on:{click:()=>{if(lab!==k)uebergang(()=>eigenSagen(aussehenSetz(k)));}}},t))),
      h('div',{class:'bodz',role:'group','aria-label':'Boden'},BL.map(([k,t])=>h('button',{'aria-label':t,title:t,'aria-pressed':String(da===k),on:{click:()=>eigenSagen(bodenSetz(k))}},h('i',{class:'bodm','data-b':k}))))),
    h('div',{class:'zeile zuord'},hier?h('button',{class:'btn small',on:{click:()=>{const id=r.id;uebergang(()=>{setMode('');waehle(c.id,id,true,f);});}}},ic('da',18),'Sitzplan der '+n+' öffnen'):h('button',{class:'btn small strong',on:{click:()=>zuordnen(r.id)}},ic('hut',18),n+' diesem Raum zuordnen'),h('i',{class:'luecke'}),
      btn('Stunden',()=>mStunden(c,f,r.id),'',{ic:'uhr',label:'Stunden der '+n+' in diesem Raum'}),btn(r.zu?'Aufschließen':'Abschließen',()=>{if(!r.zu)return abschliessen();r.zu=false;save();render();},'',{ic:r.zu?'offen':'schloss'}),btn('Ansicht',mRaumbild,'',{ic:'auge',label:'Von oben, vom Pult aus oder flach'}),btn('Alle Räume',mRaeume,'',{ic:'liste'}),btn('Raum löschen',()=>raumLoeschen(r),'',{ic:'muell',aus:db.rooms.length<2})));
}
