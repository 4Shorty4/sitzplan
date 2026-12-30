'use strict';
/* Schülerkarte: die Übersicht zu einem Schüler. Sie steht neben seinem Platz, der Raum bleibt zu sehen. „Alles anzeigen“ öffnet das große Fenster. */
/* ----- Bausteine, die Karte und großes Fenster gemeinsam nutzen ----- */
const tSitz=(s,c)=>{const hier=c.id===db.set.cid&&plan();return[h('h3',{},'Soll sitzen'),bedKnoepfe(s),hier&&tischWahl(plan()).length?h('div',{class:'row',style:'gap:8px;margin-top:10px'},h('span',{class:'leise'},'In „'+room().name+'“ an:'),tischKnoepfe(s.id,neu,' small')):null,hier?(n=>h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'btn small','aria-pressed':n?'true':null,on:{click:()=>{alleZu();zielSperren(s.id);}}},ic('schloss',18),'Plätze sperren'),h('span',{class:'leise'},n?mehr(n,'Platz ist','Plätze sind')+' in „'+room().name+'“ für '+kurz(s,c)+' gesperrt.':'Hier legst du fest, wo '+kurz(s,c)+' nicht sitzen soll.')))(tabuVon(plan(),s.id).length):null];};
const tNachbarn=(s,c)=>(l=>l.length?[h('h3',{},'Nachbarn bisher'),h('div',{class:'nbl'},l.slice(0,12).map(q=>{const f=q.n>=3&&q.u-q.d>=2?'gut':q.n>=3&&q.d-q.u>=2?'schlecht':'';return h('div',{class:'nbz '+f},h('b',{},kurz(stu(q.s,c),c)),h('span',{},mehr(q.n,'Stunde','Stunden')),q.u?h('span',{class:'dafuer'},ic('hoch',18),q.u):'',q.d?h('span',{class:'dagegen'},ic('runter',18),q.d):'',f?h('span',{},f==='gut'?'lief gut':'lief schlecht'):'');})),h('p',{class:'leise'},'Gezählt werden die Daumen, die '+kurz(s,c)+' in diesen Stunden bekommen hat.')]:null)(nbListe(c,s.id));
function tNotizen(s,c){
  const notiz=h('textarea',{lang:'de',placeholder:'Neue Beobachtung, z. B. für das Elterngespräch. Diktieren geht mit dem Mikrofon auf der Tastatur.','aria-label':'Neue Notiz'});
  return[db.notes.filter(k=>k.s===s.id).sort((a,b)=>b.t-a.t).map(k=>h('div',{class:'li'},h('div',{class:'g'},k.txt,h('small',{},dLang(isoOf(new Date(k.t))))),h('button',{class:'x','aria-label':'Notiz löschen',on:{click:async()=>{if(await frage('Notiz löschen?',k.txt,'Löschen','Abbrechen',true)){korbToast(inKorb('Notiz',k.txt.slice(0,60),()=>{db.notes=db.notes.filter(y=>y.id!==k.id);},{wo:ganz(s),cid:c.id}));neu();}}}},ic('muell',20)))),
    h('div',{class:'notn'},notiz,h('button',{class:'btn strong',on:{click:()=>{const t=notiz.value.trim();if(!t)return notiz.focus();db.notes.push({id:uid(),s:s.id,t:+now(),txt:t});save();neu();}}},'Notieren'))];
}
/* ----- Die Karte ----- */
function karte(sid){
  const c=classOf(sid);if(!c)return;if(!S.data||S.start)return mSchueler(sid);
  zuPop();const d=c.id===db.set.cid&&!S.tafel?ortVon(sid):null;S.karte=d?sid:null;if(d)render();
  let auf='';const f=fachJetzt(c),m=fenster(()=>ganz(stu(sid,c)),()=>{
    const s=stu(sid,c),ep=curEpoch(),st=stats(c.id,ep,f),x=st[sid]||{},n=noten(st)[sid],eig=finL(ep,sid,f),ls=lessonsOf(c.id,ep,f).slice(-14),Z=(a,b,u)=>h('div',{},h('b',{},a),h('span',{},b),h('small',{},u));
    const wert=l=>l.ev.reduce((a,e)=>a+(e.s!==sid?0:{'+':1,'-':-1,H:-1,u:.5,d:-.5}[e.k]||0),0),da=l=>l.ev.some(e=>e.s===sid&&e.k!=='z'),mx=Math.max(2,...ls.map(l=>Math.abs(wert(l)))),nz=db.notes.filter(k=>k.s===sid).length,wo=d?wunschText(sid):'';
    const zeile=(k,t,r,inh)=>[h('button',{class:'ukz','aria-expanded':String(auf===k),on:{click:()=>{auf=auf===k?'':k;neu();}}},h('b',{},t),h('span',{},r),ic('pfeil',18)),auf===k?h('div',{class:'ukauf'},inh()):null];
    return[h('div',{class:'uk3'},eig?Z(eig,'Note','von dir'):Z(kNote(n),'Note','Vorschlag'),Z(x.fehl||0,'Fehlzeiten',x.fehl===1?'Stunde':'Stunden'),Z(x.h||0,'Hausaufgabe','nicht gemacht')),
      h('div',{class:'ukt'},'In dieser Epoche'),h('div',{class:'ukr'},h('i',{class:'p'},'+ '+(x.p||0)),h('i',{class:'m'},'− '+(x.m||0)),h('i',{},'○ '+(x.o||0)),h('i',{'aria-label':'Verhalten gut '+(x.u||0)},ic('hoch',18),x.u||0),h('i',{'aria-label':'Verhalten nicht gut '+(x.d||0)},ic('runter',18),x.d||0)),
      ls.length>1?[h('div',{class:'ukt'},'Verlauf'),h('div',{class:'ukv',role:'img','aria-label':'Verlauf der letzten '+ls.length+' Stunden'},ls.map(l=>{const w=wert(l),weg=l.abs.includes(sid)||l.ohne&&l.ohne.includes(sid);return h('u',{class:weg?'weg':w>0?'p':w<0?'m':da(l)?'o':'',style:weg||!w?null:`height:${Math.round(12+34*Math.abs(w)/mx)}px`,title:dMini(l.d)});}))]:null,
      h('div',{class:'ukl'},zeile('n','Notizen',nz||'keine',()=>tNotizen(s,c)),zeile('s','Sitzplatz und Nachbarn',wo,()=>[tSitz(s,c),tNachbarn(s,c)]),zeile('f','Förderbedarf',s.fb&&s.fb.length?s.fb.join(', '):'keiner',()=>fbKnoepfe(s)),
        h('button',{class:'ukz',on:{click:()=>{alleZu();mSchueler(sid);}}},h('b',{},'Alles anzeigen'),h('span',{}),ic('pfeil',18)))];
  },{karte:true,still:true,zu:()=>{S.karte=null;},kopf:()=>{const s=stu(sid,c),g=fachZeig(f);return[fotos[sid]?h('img',{class:'ukf',src:fotos[sid],alt:''}):h('i',{class:'ukf '+(db.set.gfarbe!==false&&s.g?'g'+s.g:'gx')},kurz(s,c).slice(0,2)),h('div',{class:'ukn'},h('h2',{},ganz(s)),h('small',{},c.name+(g?', '+g:'')))];},
    ort:b=>karteOrt(b,d)});
  const b=$('#mods .ukarte');if(b&&!ruhig.matches&&!document.hidden)b.animate([{opacity:0,scale:'.9'},{opacity:1,scale:'1'}],{duration:240,easing:'cubic-bezier(.2,.85,.25,1.1)'});return m;
}
/* Neben den Platz: auf die Seite, auf der mehr frei ist. Auf dem Handy liegt sie unten. */
function karteOrt(b,d){
  if(handy()==='hoch'){b.classList.add('unten');return;}
  const st=$('#stage').getBoundingClientRect(),p=plan(),w=b.offsetWidth,H=b.offsetHeight;let x=st.left+(st.width-w)/2,y=st.top+(st.height-H)/2;
  if(d&&p){const m=toStage(d),{dw}=dm(d,p),g=dw*V.k*.62+20,re=st.left+m.x+g,li=st.left+m.x-g-w,passt=v=>v>=st.left+8&&v+w<=st.right-8;x=m.x<st.width/2?(passt(re)?re:li):(passt(li)?li:re);y=st.top+m.y-H*.42;b.style.transformOrigin=(x>st.left+m.x?0:w)+'px '+clamp(st.top+m.y-y,20,H-20)+'px';}
  b.style.left=Math.round(clamp(x,st.left+8,st.right-w-8))+'px';b.style.top=Math.round(clamp(y,Math.min(st.top+48,st.bottom-H-8),st.bottom-H-8))+'px';
}
