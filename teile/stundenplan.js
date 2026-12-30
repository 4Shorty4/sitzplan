'use strict';
/* Stundenplan: Stunden, Woche, Themen, Tests und der Reiter über dem Sitzplan. Ein Tipp auf eine Stunde öffnet ihre Sitzordnung. */
/* ===== Startbildschirm: Übersicht der Klassen mit Raum, Unterrichtszeit und Verlauf ===== */
/* Wann hat die Klasse das nächste Mal Unterricht? Laut Stundenplan, Ferien zählen nicht mit. */
function naechsteStunde(cid,f){
  const n=now(),jetzt=n.getHours()*60+n.getMinutes();
  for(let d=0;d<45;d++){const t=now();t.setDate(t.getDate()+d);const iso=isoOf(t);if(db.epochs.length&&!inEpoche(iso)||feiertag(iso))continue;
    for(let p=0;p<db.tt.per.length;p++){const z=db.tt.cells[t.getDay()+'-'+p],q=db.tt.per[p];if(!z||z.c!==cid||f!==undefined&&!gleichF(fachVon(z),f)||!q||!q.from||!q.to||!d&&jetzt>=min(q.to))continue;return{d,iso,p,von:q.from,bis:q.to,r:z.r,jetzt:!d&&jetzt>=min(q.from)-5,z:d*1440+min(q.from)};}}
  return null;
}
const uhrz=x=>x.replace(/^0/,'')+' Uhr',wannText=x=>(x.jetzt?'Jetzt':x.d===0?'Heute':x.d===1?'Morgen':x.d<7?TAGL[dOf(x.iso).getDay()]:dKurz(x.iso))+', '+(x.p+1)+'. Stunde';
/* Feiertage in Rheinland-Pfalz, die beweglichen aus dem Osterdatum gerechnet */
const FTC={};
function feiertag(iso){
  const j=+iso.slice(0,4);if(!FTC[j]){const a=j%19,b=j/100|0,c=j%100,d=b>>2,e=b%4,g=(8*b+13)/25|0,h_=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h_-k)%7,m=(a+11*h_+22*l)/451|0,z=h_+l-7*m+114,O=new Date(j,(z/31|0)-1,z%31+1,12),o={};
    for(const[t,n]of[['01-01','Neujahr'],['05-01','Tag der Arbeit'],['10-03','Tag der Deutschen Einheit'],['11-01','Allerheiligen'],['12-25','Weihnachten'],['12-26','Weihnachten']])o[j+'-'+t]=n;
    for(const[n,t]of[[-2,'Karfreitag'],[0,'Ostersonntag'],[1,'Ostermontag'],[39,'Christi Himmelfahrt'],[50,'Pfingstmontag'],[60,'Fronleichnam']]){const x=new Date(O);x.setDate(x.getDate()+n);o[isoOf(x)]=t;}FTC[j]=o;}
  return FTC[j][iso]||'';
}
const jahreszeit=()=>['winter','winter','fruehling','fruehling','fruehling','sommer','sommer','sommer','herbst','herbst','herbst','winter'][now().getMonth()];
/* Ferien ist, was zwischen zwei Epochen liegt. Sind die Epochen abgelaufen und keine neuen eingetragen, gilt das nur noch sieben Wochen lang. */
function inFerien(iso){if(!db.epochs.length||inEpoche(iso))return false;if(db.epochs.some(e=>e.from>iso))return db.epochs.some(e=>e.to<iso);const l=db.epochs.map(e=>e.to).sort().pop();return(dOf(iso)-dOf(l))/864e5<50;}
/* Was für ein Tag ist heute? Danach richten sich Begrüßung und Spruch. */
function tagesArt(){
  const t=today(),d=now().getDay(),m=now().getHours()*60+now().getMinutes();if(inFerien(t))return'ferien';if(feiertag(t))return'feiertag';if(d===0||d===6)return'wochenende';
  const l=db.tt.per.filter((q,p)=>db.tt.cells[d+'-'+p]&&q.to).map(q=>min(q.to));if(l.length)return m>=Math.max(...l)?'feierabend':'schule';if(Object.keys(db.tt.cells).length)return'ohne';return m>=17*60?'feierabend':'schule';
}
const SPRUCH={
  schule:['Kaffee da? Dann kann es losgehen.','Die Kreide ist bereit. Du auch?','Neuer Tag, neue Ausreden.','Heute lernen alle etwas. Auch wir.','Ruhe bewahren und Sitzplan öffnen.','Da vorn melden sich schon zwei.','Alle Plätze besetzt, alle Augen fast offen.','Einmal durchatmen, dann Tür auf.','Der Hund war es diesmal nicht.','Wer hat Tafeldienst? Keiner? Überraschung.'],
  montag:['Montag. Der Kaffee weiß Bescheid.','Neue Woche, alte Plätze?'],freitag:['Freitag! Das Wochenende winkt schon.','Noch einmal hinsetzen, dann ist Wochenende.'],
  letzter:['Letzter Tag vor den Ferien. Durchhalten!','Heute zählt jede Minute. Rückwärts.'],erster:['Da sind sie wieder, ausgeruht und laut.','Erster Tag nach den Ferien. Wer saß noch mal wo?'],
  feierabend:['Stühle hoch, Füße hoch.','Für heute ist die Tafel gewischt.','Der Rotstift hat auch Feierabend.','Alle weg, nur der Orang-Utan schläft hier.','Geschafft! Aufs Pult passt schon jemand auf.'],
  ohne:['Heute steht nichts in deinem Stundenplan.','Kein Unterricht heute. Psst, hier schläft jemand.'],
  wochenende:['Dein Platz heute: Sofa, Mitte.','Heute ist freie Platzwahl.','Psst, hier schläft noch jemand.','Kein Klingeln, nur die Kaffeemaschine.','Die Stühle bleiben oben.','Korrigieren kann der Orang-Utan. Theoretisch.'],
  feiertag:['Die Stühle bleiben heute oben.','Heute hat sogar die Klingel frei.','Dein Platz heute: Sofa, Mitte.','Psst, hier schläft noch jemand.'],
  ferien:['Dein Platz heute: Sofa, Mitte.','Koffer gepackt, Stühle oben.','Heute meldet sich hier niemand.','Der Wecker hat auch Ferien.','Klassenzimmer zu, Laune auf.','Freie Platzwahl, den ganzen Tag.'],
  winter:['Kakao statt Klassenarbeit.','Der Schneemann hat die Aufsicht.','Mütze auf, Schule aus.'],fruehling:['Eier suchen statt Fehler suchen.','Sonnenbrille auf, Schule aus.'],sommer:['Eis statt Einmaleins.','Sonnenbrille auf, Schule aus.'],herbst:['Die Blätter fallen, die Noten nicht.','Sonnenbrille auf, Schule aus.']};
/* Welche Sprüche passen heute? Erster und letzter Schultag haben eigene, in den Ferien kommen die zur Jahreszeit dazu. */
function sprueche(art){
  const t=today(),d=now().getDay();if(art==='ferien')return[...SPRUCH.ferien,...SPRUCH[jahreszeit()]];if(art!=='schule')return SPRUCH[art];
  if(db.epochs.some(e=>e.to===t))return SPRUCH.letzter;if(db.epochs.some(e=>e.from===t))return SPRUCH.erster;return[...SPRUCH.schule,...(d===1?[...SPRUCH.montag,...SPRUCH.montag]:d===5?[...SPRUCH.freitag,...SPRUCH.freitag]:[])];
}
function neuerSpruch(){const art=tagesArt(),alt=S.spruch&&S.spruch.t,L=sprueche(art).filter(x=>x!==alt);S.spruch={art,d:today(),t:L[Math.random()*L.length|0]};}
function gruss(art){const t=today().slice(5),h_=now().getHours();if(t>='12-24'&&t<='12-26')return'Frohe Weihnachten!';if(t==='12-31')return'Guten Rutsch!';if(t==='01-01')return'Frohes neues Jahr!';
  return art==='ferien'?'Schöne Ferien!':art==='feiertag'?'Feiertag!':art==='wochenende'?'Wochenende!':art==='feierabend'?'Feierabend!':h_<11?'Guten Morgen!':h_<18?'Guten Tag!':'Guten Abend!';}
/* Nächster Schultag, wenn heute keiner (mehr) ist */
function weiterText(){for(let d=1;d<70;d++){const t=now();t.setDate(t.getDate()+d);const iso=isoOf(t);if(t.getDay()%6===0||feiertag(iso)||db.epochs.length&&!inEpoche(iso))continue;return'Weiter geht es '+(d===1?'morgen':'am '+TAGL[t.getDay()]+(d>6?', '+t.getDate()+'. '+MON[t.getMonth()]:''));}return'';}
/* ===== Stundenplan als Reiter über dem Sitzplan: durchsichtig, der Raum bleibt dahinter zu sehen ===== */
function planUm(){
  const w=$('#plano'),ende=()=>{S.plano=!S.plano;S.planE=false;S.wmo=null;zuPop();malOben();};if(S.fak)kreisZu();if(ruhig.matches||document.hidden)return ende();
  if(S.plano){const k=ueKopie(w);ende();return k.los([{transform:'none',opacity:1},{transform:'translateY(-103%)',opacity:.6}],220);}
  ende();w.animate([{transform:'translateY(-103%)',opacity:.6},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.85,.25,1)'});
}
function malOben(){
  const da=!!cls()&&!S.zeigen&&!S.lern&&!S.gesperrt&&S.mode!=='tische',o=$('#obent'),w=$('#plano'),v=$('#planv');if(!da)S.plano=false;o.hidden=!da;w.hidden=v.hidden=!S.plano;document.body.toggleAttribute('data-plano',!!S.plano);
  if(!da)return w.replaceChildren();
  o.replaceChildren(h('button',{class:'otab','aria-expanded':String(!!S.plano),on:{click:planUm}},ic('uhr',19),'Stundenplan',svg(`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${S.plano?'M6 15l6-6 6 6':'M6 9l6 6 6-6'}"/></svg>`)),S.plano?'':h('button',{class:'otab',on:{click:()=>uebergang(tafelAuf,{von:'.otab:last-child',nach:'#tafel'})}},ic('ampel',19),'Ampel'));
  if(!S.plano)return w.replaceChildren();
  if(!planVoll())return w.replaceChildren(h('div',{class:'big'},h('p',{},'Hier steht noch nichts. Lies deinen Stundenplan ein oder trag ihn selbst ein.'),h('div',{class:'row',style:'justify-content:center'},h('button',{class:'btn strong',on:{click:mImport}},'Stundenplan importieren'),h('button',{class:'btn',on:{click:()=>mStundenplan()}},'Selbst eintragen'))));
  const n=planReihen()+(S.planE?1:0),H=$('#stage').clientHeight,z=Math.floor(clamp((H-212)/n-6,26,84));
  w.replaceChildren(h('div',{class:'gross_'+(db.set.planRaster===false?' ohner':''),style:'--zh:'+z+'px'},wochenBlatt({neu:malOben,ein:!!S.planE,auf:(l,iso)=>S.planE?mEintrag(iso,l):stundeAuf(l),frei:S.planE?(d,p)=>mZelle(d,p):null})),
    h('div',{class:'row planf'},h('span',{},S.planE?'Tipp auf ein Plus für neuen Unterricht oder auf eine Stunde für Test und Hausaufgabe.':'Ein Tipp auf eine Stunde öffnet ihre Sitzordnung.'),h('button',{class:'btn small','aria-pressed':String(!!S.planE),on:{click:()=>{S.planE=!S.planE;malOben();}}},ic('stift',17),S.planE?'Fertig':'Eintragen')));
}
/* ===== Unterricht und Stundenplan gehören zusammen: beim Anlegen gleich die Stunden antippen ===== */
function stdGitter(eigen,tipp,text){
  const n=Math.min(db.tt.per.length,Math.max(6,planReihen()+1));
  return h('div',{class:'stdg',role:'group','aria-label':'Stunden im Stundenplan'},h('i',{}),[1,2,3,4,5].map(d=>h('i',{},TAGL[d].slice(0,2))),Array.from({length:n},(_,p)=>[h('i',{},p+1),[1,2,3,4,5].map(d=>{const k=d+'-'+p,z=db.tt.cells[k],c=z&&cls(z.c),me=eigen(k,z);return h('button',{class:me?'me':c?'be':'','aria-pressed':String(!!me),disabled:!me&&!!c,'aria-label':TAGL[d]+', '+(p+1)+'. Stunde'+(!me&&c?', belegt mit '+c.name:''),on:{click:()=>tipp(k,z)}},me?text(k,z):c?c.name:'');})]));
}
function mStunden(c,f=fachJetzt(c),rid){
  let r=rid||(hauptRaum(c,f)||room()||db.rooms[0]).id;const mein=z=>z&&z.c===c.id&&gleichF(fachVon(z),f);
  fenster('Stunden für '+uName(c,f),()=>[h('p',{},'Tipp an, wann '+uName(c,f)+' Unterricht hat. Im Stundenplan öffnet ein Tipp dann genau diese Sitzordnung.'),
    h('label',{class:'f',style:'margin-bottom:12px'},'Raum für die Stunden, die du antippst',raumWahl(r,v=>{r=v;})),
    stdGitter((k,z)=>mein(z),(k,z)=>{if(mein(z)&&z.r===r)delete db.tt.cells[k];else db.tt.cells[k]={c:c.id,r,...(nrm(f)?{f}:{})};S.auto=null;save();neu();},(k,z)=>[c.name,h('small',{},(room(z.r)||{}).name||'')]),
    h('div',{class:'row',style:'margin-top:16px'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'))],{w:640,zu:()=>{renderHead();malOben();}});
}
/* Nächste Stunde über alle Klassen, Doppelstunden zählen als eine */
function naechsteAlle(){
  const n=now(),jetzt=n.getHours()*60+n.getMinutes();for(let d=0;d<60;d++){const t=now();t.setDate(t.getDate()+d);const iso=isoOf(t);if(db.epochs.length&&!inEpoche(iso)||feiertag(iso))continue;const l=tagStunden(t.getDay()).find(x=>d||min(x.von)>jetzt);if(l)return{...l,d,iso};}return null;
}
/* Alle Stunden eines Wochentags, gleiche hintereinander zusammengefasst */
function tagStunden(tag){
  const L=[];db.tt.per.forEach((q,p)=>{const z=db.tt.cells[tag+'-'+p];if(!z||!cls(z.c)||!q.from||!q.to)return;const v=L[L.length-1];if(v&&v.c===z.c&&v.r===z.r&&(v.f||'')===(z.f||'')&&v.p1===p-1){v.p1=p;v.bis=q.to;}else L.push({c:z.c,r:z.r,f:z.f,p,p1:p,von:q.from,bis:q.to});});return L;
}
const stdNr=x=>x.p===x.p1?(x.p+1)+'. Stunde':(x.p+1)+'. und '+(x.p1+1)+'. Stunde';
/* ----- Wochenplan mit Tests und Hausaufgaben: auf dem Startbildschirm als Zettel, im Unterricht hinter „Stundenplan“ ----- */
const TART={test:['Test','Test','z. B. Brüche addieren'],ha:['HA','Hausaufgabe','z. B. Buch S. 45, Nr. 3'],notiz:['Notiz','Notiz','z. B. Taschenrechner mitbringen'],thema:['Thema','Thema','z. B. Schriftlich dividieren']},STF=['#ffb3d1','#a9d1ff','#ffd84d','#a8e0b0','#d3bcf5','#ffc39a'];
/* Jede Klasse hat ihre Farbe, ein weiteres Fach derselben Klasse bekommt eine eigene */
function klFarbe(id,f){
  const c=cls(id);if(!c)return STF[0];const A=faecherAlle(c),i=f===undefined?0:Math.max(0,A.findIndex(x=>gleichF(x,f))),e=(c.fbs||{})[fk(A[i])]||(!i&&c.fb);if(e)return e;const K=db.classes.filter(q=>!q.alt),n=K.indexOf(c);if(!i)return STF[Math.max(0,n)%STF.length];
  let v=0;for(const q of K.slice(0,Math.max(0,n)))v+=faecherAlle(q).length-1;const W=['#8fdcd6','#ff9c8a','#c9d96b',...STF];return W[(v+i-1)%W.length];
}
const tagPlus=(iso,n)=>{const d=dOf(iso);d.setDate(d.getDate()+n);return isoOf(d);},montag=iso=>tagPlus(iso,-((dOf(iso).getDay()+6)%7)),schulfrei=iso=>feiertag(iso)||(inFerien(iso)?'Ferien':'');
/* Alles, was für diese Stunde eingetragen ist. Passt eine alte Stundennummer nicht mehr zum Plan, zählt es zur ersten Stunde der Klasse an dem Tag. */
function termineVon(iso,l){const A=(db.termine||[]).filter(t=>t.d===iso&&t.c===l.c),M=A.length?tagStunden(dOf(iso).getDay()).filter(q=>q.c===l.c):[],in_=(q,t)=>t.p>=q.p&&t.p<=q.p1;return A.filter(t=>in_(l,t)||M.length&&M[0].p===l.p&&!M.some(q=>in_(q,t)));}
const themaVon=(iso,l)=>termineVon(iso,l).filter(t=>t.art==='thema').map(t=>t.t).join(' / '),ohneThema=t=>t.art!=='thema';
/* Themen einer Woche als Liste, im Unterricht unter dem Plan und auf dem Startbildschirm */
function themenListe(mo){return[0,1,2,3,4].flatMap(i=>{const iso=tagPlus(mo,i);return schulfrei(iso)?[]:tagStunden(i+1).map(l=>({l,iso,t:themaVon(iso,l)})).filter(x=>x.t);}).map(({l,iso,t})=>h('button',{class:iso<today()?'alt':'',on:{click:()=>mEintrag(iso,l)}},h('b',{},TAGL[dOf(iso).getDay()].slice(0,2)+' '+cls(l.c).name),h('span',{},t)));}
const hatThemen=()=>(db.termine||[]).some(t=>t.art==='thema'&&cls(t.c));
/* Welche Woche zeigen? Die laufende, solange heute oder später in dieser Woche noch Unterricht ist, sonst die nächste mit Unterricht */
function planWoche(){const n=now(),t=today(),x=naechsteAlle(),lauf=!schulfrei(t)&&tagStunden(n.getDay()).some(q=>min(q.bis)>n.getHours()*60+n.getMinutes());return montag(lauf||!x?t:x.iso);}
function wochenBlatt({neu,auf,ein,frei:neuS}){
  const plus=neuS&&((d,p)=>!db.tt.cells[d+'-'+p]&&p<db.tt.per.length);
  const mo=S.wmo||planWoche(),T=[0,1,2,3,4].map(i=>tagPlus(mo,i)),frei=T.map(schulfrei),L=T.map((iso,i)=>frei[i]?[]:tagStunden(i+1)),voll=Object.keys(db.tt.cells).filter(k=>cls(db.tt.cells[k].c)).map(k=>+k.split('-')[1]),n=Math.min(db.tt.per.length,Math.max(-1,...voll)+(neuS?2:1)),x=naechsteAlle(),jetzt=now().getHours()*60+now().getMinutes(),geh=w=>()=>{S.wmo=tagPlus(mo,7*w);neu();};
  const kopf=h('div',{class:'bkopf'},h('button',{'aria-label':'Woche davor',on:{click:geh(-1)}},'‹'),h('b',{},dOf(T[0]).getDate()+'.'+(T[0].slice(5,7)===T[4].slice(5,7)?'':' '+MON[dOf(T[0]).getMonth()])+' bis '+dOf(T[4]).getDate()+'. '+MON[dOf(T[4]).getMonth()]),h('button',{'aria-label':'Woche danach',on:{click:geh(1)}},'›'));
  const zelle=(l,i)=>{const iso=T[i],ist=iso===today()&&min(l.von)<=jetzt&&jetzt<min(l.bis),nae=x&&x.iso===iso&&x.p===l.p,E=termineVon(iso,l).filter(ohneThema),T_=themaVon(iso,l);
    return h('td',{rowspan:String(l.p1-l.p+1)},h('button',{class:(ist?'ist ':'')+(nae?'nae':''),style:'--b:'+klFarbe(l.c,fachVon(l))+';--l:'+Math.max(4,cls(l.c).name.length),'aria-label':dKurz(iso)+' '+stdNr(l)+', '+cls(l.c).name+(E.length?', '+E.map(t=>TART[t.art][1]).join(', '):'')+(T_?', Thema: '+T_:'')+(ein?', eintragen':', öffnen'),on:{click:()=>auf(l,iso)}},h('b',{},cls(l.c).name),h('small',{},[fachKurz(l),(room(l.r)||{}).name].filter(Boolean).join(', ')),E.length?h('span',{class:'marken'},E.map(t=>h('i',{class:'m'+t.art},TART[t.art][0]))):null));};
  return[kopf,h('table',{class:'woche'},h('thead',{},h('tr',{},h('th',{}),T.map((iso,i)=>h('th',{class:iso===today()?'heute':''},TAGL[i+1].slice(0,2)+' ',h('small',{},dMini(iso)))))),
      h('tbody',{},Array.from({length:n},(_,p)=>h('tr',{},h('td',{class:'wz'},h('b',{},p+1),h('small',{},(db.tt.per[p].from||'').replace(/^0/,''))),T.map((iso,i)=>{if(frei[i])return p?null:h('td',{class:'wfrei',rowspan:String(n)},h('span',{},frei[i]));const l=L[i].find(q=>q.p<=p&&p<=q.p1);return!l?h('td',{class:iso===today()?'heute':''},plus&&plus(i+1,p)?h('button',{class:'pneu','aria-label':TAGL[i+1]+', '+(p+1)+'. Stunde, Unterricht eintragen',on:{click:()=>neuS(i+1,p)}},'+'):null):l.p===p?zelle(l,i):null;})))))];
}
const terminStunde=t=>tagStunden(dOf(t.d).getDay()).find(q=>q.c===t.c&&q.p<=t.p&&t.p<=q.p1)||{c:t.c,r:null,p:t.p,p1:t.p,von:'',bis:''};
const terminListe=L=>h('div',{class:'bliste'},L.map(t=>h('button',{on:{click:()=>mEintrag(t.d,terminStunde(t))}},h('i',{class:'m'+t.art},TART[t.art][0]),h('span',{},h('b',{},(t.d===today()?'Heute':t.d===tagPlus(today(),1)?'Morgen':dKurz(t.d))+', '+cls(t.c).name),t.t?': '+t.t:''))));
/* Etwas für genau diese Stunde eintragen: Test, Hausaufgabe oder Notiz */
function mEintrag(iso,l){
  const c=cls(l.c);let art='test',text='';if(!c)return;
  fenster(c.name+', '+dKurz(iso),()=>{const E=termineVon(iso,l).sort((a,b)=>(b.art==='thema')-(a.art==='thema')),i=h('input',{type:'text',lang:'de',value:text,placeholder:TART[art][2],'aria-label':TART[art][1]}),rein=()=>{if(art==='thema'){if(!i.value.trim())return i.focus();db.termine=(db.termine||[]).filter(t=>t.art!=='thema'||!E.includes(t));}(db.termine=db.termine||[]).push({id:uid(),c:l.c,d:iso,p:l.p,art,t:i.value.trim()});text='';save();neu();};
    i.addEventListener('input',()=>{text=i.value;});i.addEventListener('keydown',e=>{if(e.key==='Enter')rein();});
    return[h('p',{class:'leise',style:'margin-top:0'},[stdNr(l),l.von?l.von.replace(/^0/,'')+' bis '+uhrz(l.bis):'',(room(l.r)||{}).name].filter(Boolean).join(', ')),
      E.map(t=>h('div',{class:'li blattli'},h('i',{class:'m'+t.art},TART[t.art][0]),h('div',{class:'g'},t.t||TART[t.art][1]),h('button',{class:'x','aria-label':TART[t.art][1]+' löschen',on:{click:()=>{korbToast(inKorb('Termin',(t.t||TART[t.art][1]),()=>{db.termine=db.termine.filter(q=>q!==t);},{wo:c.name+', '+dKurz(iso),cid:c.id}));neu();}}},ic('muell',20)))),
      h('h3',{},'Eintragen'),h('div',{class:'row',style:'margin-bottom:10px'},Object.entries(TART).map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(art===k),on:{click:()=>{art=k;neu();}}},t[1]))),
      i,h('div',{class:'row',style:'margin-top:12px'},h('button',{class:'btn strong',on:{click:rein}},TART[art][1]+' eintragen'),h('button',{class:'btn',on:{click:()=>{alleZu();if(S.start)startZu();waehle(l.c,room(l.r)?l.r:null,true,fachVon(l));}}},c.name+' öffnen'))];},{w:520,zu:()=>{if(S.start)malStart();}});
}
/* ----- Stundenthemen einlesen: Tabelle mit Datum, Klasse, Thema, dazu freiwillig Fach und Block (die wievielte Stunde des Fachs an dem Tag) oder Stunde (Nummer im Plan) ----- */
const datumIso=x=>{if(/^4\d{4}(\.\d+)?$/.test((x||'').trim())){const d=new Date(Date.UTC(1899,11,30+Math.floor(+x)));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());}/* Excel zählt Tage */let m=/^\s*(\d{4})-(\d\d)-(\d\d)/.exec(x||'');if(m)return m.slice(1).join('-');m=/(\d{1,2})\.(\d{1,2})\.(\d{4}|\d\d)(?!\d)/.exec(x||'');return m?(m[3].length<3?'20':'')+m[3]+'-'+pad(+m[2])+'-'+pad(+m[1]):'';};
function themenAusTabelle(R){
  const sp=(r,x)=>r.findIndex(c=>x.test(nrm(c)));
  for(let i=0;i<Math.min(R.length,8);i++){const r=R[i],d=sp(r,/^(datum|date)$/),t=sp(r,/^(stunden)?(thema|themen|inhalt)$/),k=sp(r,/^(klassen?|kurs|lerngruppe|gruppe)$/);if(d<0||t<0)continue;
    const f=sp(r,/^(fach|unterricht)$/),b=sp(r,/^block$/),n=sp(r,/^(stunde|std|stdnr|unterrichtsstunde)$/),L=R.slice(i+1).map(q=>({d:datumIso(q[d]),k:(q[k]||'').trim(),f:(q[f]||'').trim(),b:parseInt(q[b],10)||0,n:parseInt(q[n],10)||0,t:(q[t]||'').trim()})).filter(x=>x.d&&x.t);if(L.length)return L;}
  return null;
}
/* In welche Stunde des Plans gehört das Thema? */
function themenPlatz(x,c){const T=schulfrei(x.d)?[]:tagStunden(dOf(x.d).getDay()).filter(q=>q.c===c),a=x.f?fachArt({c:'',f:x.f,p:0}):'',M=a&&a!=='alles'&&T.some(q=>fachArt(q)===a)?T.filter(q=>fachArt(q)===a):T;return x.n?M.find(q=>q.p<x.n&&x.n-1<=q.p1):M[(x.b||1)-1];}
const istArbeit=t=>/^(klassenarbeit|kursarbeit|klausur|test|hü|hausaufgabenüberprüfung)(?=[\s:,]|$)/i.test(t);
function mThemenImport(L){
  const G={};for(const x of L)(G[x.k+'|'+x.f]=G[x.k+'|'+x.f]||[]).push(x);
  const N=Object.values(G).map(l=>({k:l[0].k,f:l[0].f,l:l.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)})),Z=N.map(x=>x.k?klPasst({name:x.k,kl:[x.k],fach:x.f,einzeln:true}):(cls()||{}).id||'');
  if(!Object.values(db.tt.cells).some(z=>cls(z.c)))return hinweis('Erst den Stundenplan','Damit die App weiß, zu welcher Stunde ein Thema gehört, braucht sie zuerst deinen Stundenplan. Den kannst du an derselben Stelle importieren.');
  fenster('Themen importieren',()=>{const K=db.classes.filter(c=>!c.alt),P=N.map((x,i)=>Z[i]?x.l.filter(q=>themenPlatz(q,Z[i])).length:0),n=P.reduce((a,b)=>a+b,0);return[
    h('p',{},h('b',{},mehr(L.length,'Thema','Themen')+' gefunden. '),'Sie erscheinen bei der passenden Stunde: auf dem Startbildschirm und im Unterricht hinter „Stundenplan“.'),
    N.map((x,i)=>h('div',{class:'li imp'},h('div',{class:'g'},h('b',{},[x.k,x.f].filter(Boolean).join(', ')||'Themen'),h('small',{},dKurz(x.l[0].d)+' bis '+dKurz(x.l[x.l.length-1].d)+', '+(Z[i]&&P[i]<x.l.length?P[i]+' von '+x.l.length+' passen in deinen Stundenplan':mehr(x.l.length,'Thema','Themen')))),auswahl([['','Weglassen'],...K.map(c=>[c.id,c.name])],Z[i],v=>{Z[i]=v;neu();},'Klasse für '+(x.k||'die Themen')))),
    h('p',{class:'leise',style:'margin-top:14px'},'Früher importierte Themen dieser Klassen werden ab dem ersten Datum ersetzt. Klassenarbeiten stehen danach auch bei „Tests und Hausaufgaben“.'),
    h('div',{class:'row',style:'margin-top:14px'},h('button',{class:'btn strong',disabled:!n,on:{click:()=>themenRein(N,Z)}},'Übernehmen'),h('button',{class:'btn',on:{click:zu}},'Abbrechen'))];},{w:620,fest:true});
}
function themenRein(N,Z){
  const alt=db.termine||[];let T=alt.slice(),n=0;const neu_=[];
  N.forEach((x,i)=>{const c=Z[i];if(!c)return;const a=x.f?fachArt({c:'',f:x.f,p:0}):'',ab=x.l[0].d;T=T.filter(t=>!(t.th&&t.c===c&&t.d>=ab&&(!a||!t.fa||t.fa===a)));
    for(const q of x.l){const l=themenPlatz(q,c);if(!l)continue;n++;const da=neu_.find(t=>t.art==='thema'&&t.c===c&&t.d===q.d&&t.p===l.p);if(da)da.t+=' / '+q.t;else neu_.push({id:uid(),c,d:q.d,p:l.p,art:'thema',t:q.t,th:1,...(a?{fa:a}:{})});
      if(istArbeit(q.t)&&![...T,...neu_].some(t=>t.art==='test'&&t.c===c&&(t.d===q.d||t.t===q.t&&t.d<q.d&&t.d>=tagPlus(q.d,-10))))neu_.push({id:uid(),c,d:q.d,p:l.p,art:'test',t:q.t,th:1,...(a?{fa:a}:{})});}});
  T=T.filter(t=>t.art!=='thema'||!neu_.some(q=>q.art==='thema'&&q.c===t.c&&q.d===t.d&&q.p===t.p));
  db.termine=[...T,...neu_];save();MODS.length=0;malFenster();if(S.start)malStart();else render();
  toastKnopf(mehr(n,'Thema','Themen')+' übernommen','Rückgängig',()=>{db.termine=alt;save();if(S.start)malStart();else render();});
}
/* Mit einem Tipp einfügen, was zuletzt kopiert wurde */
async function ausAblage(ta){let t='';try{t=await navigator.clipboard.readText();}catch(e){}if(t.trim())importText(t);else{ta.focus();toast('Tipp lange in das Feld und wähl „Einsetzen“.');}}
/* Stundenplan zum Nachschauen: oben, was als Nächstes kommt, darunter der Tag und die Woche. Antippen öffnet Klasse und Raum. */
function mWoche(){
  S.wEin=false;S.wmo=null;
  fenster('Stundenplan',()=>{
    if(!Object.values(db.tt.cells).some(z=>cls(z.c)))return[h('p',{},'Hier steht noch nichts. Lies deinen Stundenplan ein oder trag ihn selbst ein.'),h('div',{class:'row'},h('button',{class:'btn strong',on:{click:mImport}},ic('ablage',20),'Stundenplan importieren'),h('button',{class:'btn',on:{click:()=>mStundenplan()}},'Selbst eintragen'))];
    const auf=l=>()=>stundeAuf(l),x=naechsteAlle(),lauf=jetztLauf();
    const karte=(t,q,art)=>h('button',{class:'wjetzt '+art,on:{click:auf(q)}},h('small',{},t),h('b',{},uName(cls(q.c),fachVon(q))),h('span',{},[(room(q.r)||{}).name,q.von.replace(/^0/,'')+' bis '+uhrz(q.bis)].filter(Boolean).join(', ')),themaVon(q.iso||today(),q)?h('i',{},themaVon(q.iso||today(),q)):null);
    const TL=themenListe(S.wmo||planWoche()),TE=(db.termine||[]).filter(t=>t.d>=today()&&t.d<=tagPlus(today(),14)&&ohneThema(t)&&cls(t.c)).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.p-b.p).slice(0,6);
    const n_=Math.max(4,...Object.keys(db.tt.cells).filter(k=>cls(db.tt.cells[k].c)).map(k=>+k.split('-')[1]+1)),breit_=innerWidth>=900,hoch=Math.floor(clamp((innerHeight-(breit_?416:326))/n_,38,92)),tests=TE.length?breit_?h('div',{class:'wtests'},h('small',{},'Tests und Hausaufgaben'),terminListe(TE)):terminListe(TE):null;
    return[h('div',{class:'wkopf'},lauf?karte('Jetzt',lauf,'lauf'):null,x?karte('Als Nächstes, '+wannTag(x)+(x.d<7?', '+stdNr(x):''),x,'nae'):h('p',{},'In der nächsten Zeit steht nichts mehr an.'),breit_?tests:null),
      h('div',{class:'blatt gross_'+(db.set.planRaster===false?' ohner':''),style:'--zh:'+hoch+'px'},wochenBlatt({neu,ein:!!S.wEin,auf:(l,iso)=>S.wEin?mEintrag(iso,l):auf(l)()}),breit_?null:tests),
      h('div',{class:'row',style:'margin-top:14px'},h('button',{class:'btn','aria-pressed':String(!!S.wEin),on:{click:()=>{S.wEin=!S.wEin;neu();}}},ic('stift',18),'Eintragen'),h('button',{class:'btn',on:{click:()=>mStundenplan()}},'Plan bearbeiten'),!hatThemen()?h('button',{class:'btn',on:{click:mImport}},'Themen importieren'):null),
      TL.length?[h('h3',{},'Themen der Woche'),h('div',{class:'blatt thl'},TL)]:null,
      ];},{w:1500});
}
/* ----- Räume, Epochen, Stundenplan ----- */
const raumKlassen=r=>[...new Set(Object.values(db.tt.cells).filter(z=>z.r===r.id&&cls(z.c)).map(z=>uName(cls(z.c),fachVon(z))))].sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));
/* Der Kopf zeigt nur die Räume des offenen Fachs: laut Stundenplan, von Hand gewählt oder mit einem Sitzplan, solange dort kein anderes Fach dieser Klasse stattfindet. Im Fenster „Räume“ lässt sich das ändern (c.raeume). Der gerade offene Raum steht immer dabei. */
const planDrin=(c,r)=>!!((db.plans[c.id+'|'+r.id]||{}).desks||[]).length;
function raumDabei(c,r,f=fachJetzt(c)){
  const q=c.raeume||{},w=q[fk(f)+'|'+r.id],alt=faecherAlle(c).length<2?q[r.id]:undefined;if(w!==undefined)return w;if(alt!==undefined)return alt;
  const T=ttVon(c).filter(z=>room(z.r)),hier=T.filter(z=>gleichF(fachVon(z),f)),X=c.fx||[],x=X.find(y=>gleichF(y.f,f))||{};if(hier.some(z=>z.r===r.id)||x.r===r.id)return true;
  if(T.some(z=>z.r===r.id)||X.some(y=>y!==x&&y.r===r.id))return false;if(planDrin(c,r))return true;return!hier.length&&!x.r&&r.id===c.raum;
}
const raeumeEigen=(c,f)=>db.rooms.filter(r=>raumDabei(c,r,f)),raeumeFuer=c=>db.rooms.filter(r=>r.id===db.set.rid||raumDabei(c,r));
/* Wer ist in diesem Raum dabei? Antippen nimmt jemanden heraus oder holt ihn zurück, auf seinen alten Platz, wenn der noch frei ist. */
function setDabei(c,rid,ids,da){
  c.ohne=c.ohne||{};const w=new Set(ohneIn(c,rid));for(const s of ids)da?w.delete(s):w.add(s);if(w.size)c.ohne[rid]=[...w];else delete c.ohne[rid];
  const k=c.id+'|'+rid,M=S.ohneM=S.ohneM||{};
  for(const T of['plans','entwurf']){const p=db[T][k];if(!p||!p.seats)continue;for(const s of ids){const m=T+k+s,d=Object.keys(p.seats).find(x=>p.seats[x]===s);if(!da&&d){M[m]=d;delete p.seats[d];}else if(da&&!d&&M[m]&&!p.seats[M[m]]&&p.desks.some(x=>x.id===M[m])){p.seats[M[m]]=s;delete M[m];}}}
  const l=aktiv(c.id);if(l&&l.rid===rid){const o=ohneIn(c,rid);if(o.length)l.ohne=o;else delete l.ohne;l.abs=l.abs.filter(s=>!o.includes(s));if(l.heute)for(const d in l.heute)if(o.includes(l.heute[d]))delete l.heute[d];}
  S.ziel=null;S.sug=null;S.grund=null;S.mehr=null;S.tausch=null;S.schritte=null;save();
}
const zeitTabs=(an,wahl)=>h('div',{class:'row',style:'margin-bottom:12px'},h('div',{class:'seg',role:'group'},[['plan','Stundenplan'],['epochen','Epochen und Ferien']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String(an===k),on:{click:()=>wahl(k)}},t))));
function epochenTeil(){return[h('p',{},'Eine Epoche geht vom Ende der Ferien bis zum Beginn der nächsten. Eingetragen sind die Schulferien in Rheinland-Pfalz. Bewegliche Ferientage deiner Schule kannst du hier anpassen. Alte Epochen bleiben gespeichert.'),
    eps().map(e=>h('div',{class:'li'},h('div',{style:'flex:2'},h('input',{type:'text',value:e.name,'aria-label':'Name',on:{change:x=>{e.name=x.target.value.trim()||e.name;save();}}})),...['from','to'].map(k=>h('div',{style:'flex:1.2'},h('input',{type:'date',value:e[k],'aria-label':k==='from'?'Beginn':'Ende',on:{change:x=>{if(x.target.value){e[k]=x.target.value;save();render();}}}}))),
      h('button',{class:'x','aria-label':'Epoche löschen',disabled:db.epochs.length<2,on:{click:async()=>{if(await frage('Epoche löschen?',e.name+': Die Stunden bleiben erhalten und zählen dann zur Epoche davor.','Löschen','Abbrechen',true)){korbToast(inKorb('Epoche',e.name,()=>{db.epochs=db.epochs.filter(x=>x!==e);}));neu();}}}},ic('muell',20)))),
    h('div',{class:'row',style:'margin-top:16px'},h('button',{class:'btn strong',on:{click:()=>{const l=eps().pop();const f=dOf(l.to);f.setDate(f.getDate()+14);const t=new Date(f);t.setDate(t.getDate()+63);db.epochs.push({id:uid(),name:'Neue Epoche',from:isoOf(f),to:isoOf(t)});save();neu();}}},ic('plus',20),'Epoche dazu'))];}
function mStundenplan(tab='plan'){
  fenster('Stundenplan und Epochen',()=>[zeitTabs(tab,k=>{tab=k;neu();}),...(tab==='plan'?planTeil():epochenTeil())],{w:960});
}
function planTeil(){return[h('p',{},'Tipp auf eine Stunde und wähl Klasse und Raum. Zur Unterrichtszeit öffnet die App die richtige Klasse und fragt, ob du die Stunde starten willst. Von selbst startet sie nie. ',db.tt.echt?null:h('b',{},'Die Uhrzeiten links sind Beispiele, bitte an deine Schule anpassen.')),
    h('div',{class:'row',style:'margin-bottom:12px'},h('button',{class:'btn',on:{click:mImport}},ic('ablage',20),'Stundenplan importieren'),S.ttAlt?h('button',{class:'btn',on:{click:planZurueck}},ic('zurueck',20),'Vorigen Plan zurückholen'):null),
    h('div',{class:'scr'},h('table',{class:'tt'},h('thead',{},h('tr',{},h('th',{},''),h('th',{},'Zeit'),...[1,2,3,4,5].map(d=>h('th',{},TAGL[d])))),
      h('tbody',{},db.tt.per.map((p,i)=>h('tr',{},h('td',{},h('b',{},i+1)),h('td',{style:'white-space:nowrap'},['from','to'].map(k=>h('input',{type:'text',inputmode:'numeric',maxlength:5,value:p[k],'aria-label':(i+1)+'. Stunde '+(k==='from'?'Beginn':'Ende'),on:{change:e=>{const m=/^(\d{1,2})\D?(\d{2})$/.exec(e.target.value.trim());if(m&&m[1]<24&&m[2]<60){p[k]=pad(+m[1])+':'+m[2];S.auto=null;save();}else toast('Bitte so schreiben: 9:50');e.target.value=p[k];}}}))),
        ...[1,2,3,4,5].map(d=>{const z=db.tt.cells[d+'-'+i],c=z&&cls(z.c);return h('td',{},h('button',{class:c?'':'leer','aria-label':TAGL[d]+', '+(i+1)+'. Stunde',on:{click:()=>mZelle(d,i)}},c?[c.name,h('small',{},[fachDazu(c,fachVon(z)),(room(z.r)||{}).name].filter(Boolean).join(', '))]:'frei'));}))))))];
}
function mZelle(d,i){
  const k=d+'-'+i,z=db.tt.cells[k]||{};let c=z.c||'',r=z.r||'',f=z.f||'';
  fenster(TAGL[d]+', '+(i+1)+'. Stunde',()=>{
    if(!db.classes.length)return h('p',{},'Leg zuerst eine Klasse an.');
    return[h('h3',{style:'margin-top:0'},'Klasse'),h('div',{class:'row'},db.classes.filter(x=>!x.alt||x.id===c).map(x=>h('button',{class:'btn','aria-pressed':String(c===x.id),on:{click:()=>{c=x.id;r=r||x.raum||db.rooms[0].id;neu();}}},x.name)),h('button',{class:'btn',on:{click:()=>{zu();neueKlasse('',k);}}},ic('plus',18),'Neue Klasse')),
      h('h3',{},'Raum'),h('div',{class:'row'},db.rooms.map(x=>h('button',{class:'btn','aria-pressed':String(r===x.id),on:{click:()=>{r=x.id;neu();}}},x.name)),h('button',{class:'btn',on:{click:()=>mRaumNeu(id=>{r=id;})}},ic('plus',18),'Neuer Raum')),
      h('h3',{},'Fach'),(F=>F.length?h('div',{class:'row',style:'margin-bottom:8px'},F.map(x=>h('button',{class:'btn small','aria-pressed':String(gleichF(x,f)),on:{click:()=>{f=x;neu();}}},fachZeig(x)))):null)(c&&cls(c)?faecherAlle(cls(c)).filter(x=>nrm(x)):[]),h('label',{class:'f'},'Fach eingeben',h('input',{type:'text',value:f,placeholder:c&&cls(c)&&cls(c).fach||'z. B. Mathe',on:{input:e=>{f=e.target.value;}}})),
      h('div',{class:'row',style:'margin-top:22px'},h('button',{class:'btn strong',disabled:!c,on:{click:()=>{db.tt.cells[k]={c,r:r||db.rooms[0].id,...(f.trim()?{f:f.trim()}:{})};S.auto=null;save();zu();malOben();}}},'Eintragen'),h('button',{class:'btn',on:{click:()=>{delete db.tt.cells[k];save();zu();malOben();}}},'Frei lassen'))];},{w:520});
}
