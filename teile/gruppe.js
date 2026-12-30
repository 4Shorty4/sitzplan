/* ===== Eine Gruppe beim Umsetzen: antippen, Regel wählen, neue Plätze sofort sehen =====
   S.mehr = wer gerade gewählt ist, S.mehrG = die gespeicherte Gruppe dazu (oder null, solange sie neu ist). Eine Regel gilt fest, bis man sie ändert. */
const grpJetzt=(c=cls())=>S.mehrG&&c&&(c.gruppen||[]).find(g=>g.id===S.mehrG)||null;
const GKURZ={zus:'zusammen',schlecht:'lieber getrennt',nie:'getrennt'};
function grpStimmt(c){
  if(!S.mehrG||!S.mehr)return;const g=grpJetzt(c);if(!g){S.mehrG=null;S.mehr=[];S.mehrV=null;S.mehrOrt=null;return;}
  S.mehr=g.m.filter(s=>deskOf(s));if(S.mehrV&&(S.mehrV.ids.length!==S.mehr.length||!S.mehrV.ids.every(s=>S.mehr.includes(s))))S.mehrV=null;
}
function gruppeAuf(id){
  const c=cls(),g=c&&(c.gruppen||[]).find(x=>x.id===id);if(!g)return;S.data=true;
  uebergang(()=>{mehrStart(g.m);S.mehrG=id;render();grpZeig();});
}
/* Vorschau nur, wenn die Gruppe gerade gegen ihre Regel sitzt */
function grpZeig(immer){
  const c=cls(),g=grpJetzt(c),k=g?regelVon(g):'';S.mehrOrt=null;S.mehrV=null;S.mehrArt=k==='zus'?'nah':'weit';if(!k||!immer&&!regelBruch(c,g))return render();mehrRechne();
}
function grpRegel(k){
  const c=cls();let g=grpJetzt(c);if(!g){if(S.mehr.length<2)return toast('Tipp zuerst mindestens zwei an');g=gruppeNeu(c,[...S.mehr],'');S.mehrG=g.id;}else relsUndo(c,'Regel geändert');
  regelSetz(c,g.id,k);render();grpZeig();
}
function grpTipp(sid){
  const c=cls(),g=grpJetzt(c);relsUndo(c,'Gruppe geändert');g.m=g.m.includes(sid)?g.m.filter(x=>x!==sid):[...g.m,sid];gruppenSync(c);save();S.mehrV=null;S.mehrOrt=null;render();grpZeig();
}
function grpFertig(){
  const c=cls(),g=grpJetzt(c),l=S.mehr;S.mehr=null;S.mehrV=null;S.mehrG=null;
  if(g&&!g.m.length){relsUndo(c,'Leere Gruppe entfernt');c.gruppen=c.gruppen.filter(x=>x.id!==g.id);gruppenSync(c);save();}
  else if(!g&&l.length>1){const n=gruppeNeu(c,l,'');toastKnopf(n.name+' ist gespeichert: '+namenL(idSort(l,c),c)+'.','Name geben',()=>mGruppe(c,n.id));}
  render();
}
/* Große Knöpfe in der Farbe der Gruppe, mit ihrer Regel */
function gruppenLeiste(c,neu=true){
  const G=c.gruppen||[];if(!G.length&&!neu)return'';
  return h('div',{class:'grpz',role:'group','aria-label':'Gruppen',...(S.data||!G.length?{}:{style:'visibility:hidden','aria-hidden':'true'})},G.map(g=>{const k=regelVon(g);return h('button',{class:'gknopf',style:'--gf:'+GF[g.f],'aria-label':g.name+(k?', '+GKURZ[k]:'')+', öffnen',on:{click:()=>gruppeAuf(g.id)}},h('i'),h('span',{},g.name,k?h('small',{},GKURZ[k]):null));}),
    neu?btn('Neue Gruppe',()=>uebergang(()=>{S.data=true;mehrStart([]);}),'',{ic:'gruppe'}):null);
}
function barMehr(b,c){
  const g=grpJetzt(c),k=g?regelVon(g):null,l=S.mehr,n=l.length,p=plan(),v=S.mehrV,zug=v?Object.entries(v.nach).map(([d,s])=>kurz(stu(s))+(p.seats[d]?' auf den Platz von '+kurz(stu(p.seats[d])):' auf den freien Platz')):[],br=g&&k?regelBruch(c,g):0,wer=g?g.m:l;
  const lage=!wer.length?(g?'Noch niemand dabei. Tipp alle an, die dazugehören.':'Tipp alle an, die zusammengehören. Noch ein Tipp nimmt jemanden wieder heraus.'):n<2&&!v?'Tipp noch mindestens einen an.':v?(zug.length?(v.hand?'Du setzt: ':'So kämen sie hin: ')+zug.join(', ')+'.'+(v.alle?' Alle anderen passen sich an, '+mehr(wechsel(p,v.seats),'Wechsel','Wechsel')+' insgesamt.':''):'Besser als jetzt geht es nicht.'):!g?'Wähl jetzt, was für sie gilt.':!k?'Beim Setzen zählt die Gruppe nicht, sie ist nur gespeichert.':br?'Ich rechne …':'Das passt gerade schon. Die Regel gilt bei allen Vorschlägen.';
  b.append(h('div',{class:'txt breit'},g?h('button',{class:'gtitel',style:'--gf:'+GF[g.f],'aria-label':g.name+': Name und Farbe',on:{click:()=>mGruppe(c,g.id)}},h('i'),g.name,ic('stift',16)):h('b',{},n?n+' gewählt:':'Neue Gruppe:'),' ',wer.length?h('b',{},namenL(idSort(wer,c),c)+'. '):null,lage),
    block_('Beim Setzen gilt fest',regelKnoepfe(k,grpRegel)),v&&zug.length?btn('Übernehmen',()=>{const x=S.mehrV;S.mehr=null;S.mehrV=null;S.mehrG=null;uebernehmen(x.seats,x.ids,x.alle?'klasse':'einzeln','');},'strong',{aus:!wechsel(p,v.seats)}):'',mehrKnopf(),h('i',{class:'luecke'}),
    !g?btn('Abbrechen',()=>{S.mehr=null;S.mehrV=null;render();}):'',g||n>1?btn('Fertig',grpFertig,v&&zug.length?'':'strong'):'');
  if(S.auf)b.append(h('div',{class:'mehrz'},block_('Plätze',btn('Neue Plätze zeigen',()=>g&&k?grpZeig(true):mehrRechne('neu'),'',{aus:n<1}),btn('Alle anderen drumherum',()=>{S.mehrAlle=!S.mehrAlle;S.mehrV=null;render();mehrRechne();},'',{aus:n<1,an:!!S.mehrAlle}),v?btn('Vorschau ansehen',()=>rechneFokus(v.art,v)):'',v&&zug.length?btn('Pfeile',()=>{db.set.pfeile=db.set.pfeile===false;save();render();},'',{ic:'weg',an:db.set.pfeile!==false,label:db.set.pfeile===false?'Pfeile zeigen':'Pfeile ausblenden'}):'',btn(n&&l.every(s=>isFix(s))?'Plätze lösen':'Plätze festhalten',()=>{const x=[...S.mehr];S.mehr=null;S.mehrV=null;S.mehrG=null;schalteFix(x);},'',{aus:n<1,ic:'schloss'})),
    g?block_('Gruppe',btn('Name, Farbe, Löschen',()=>mGruppe(c,g.id),'',{ic:'stift'}),btn('Nächste Gruppe',()=>{grpFertig();mehrStart([]);},'',{ic:'gruppe'})):''));
}
