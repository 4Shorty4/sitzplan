'use strict';
/* Ein Schüler im Mittelpunkt: Kurz antippen zoomt heran und stellt seine Fakten als Kreis um ihn herum, Halten öffnet den Kreis zum Eintragen.
   Dazu die Zeichen, die für diese Stunde am Platz stehen bleiben. */
const MARKZ=90*6e4,ZEI={'+':['p','+'],'-':['m','−'],o:['o','○'],H:['h','H']};
/* Auch wenn „Daten“ aus ist, bleiben Plus und Minus am Platz sichtbar, außer man stellt es in den Einstellungen ab */
const markenAn=()=>S.data||db.set.marken!==false;
/* Alles aus der laufenden Stunde, sonst mindestens anderthalb Stunden lang */
function markenVon(sid,c=cls()){
  if(!c)return[];const l=aktiv(),j=+now(),t=today(),A=[];
  for(const q of db.lessons)if(q.cid===c.id&&q.d===t)for(const e of q.ev)if(e.s===sid&&ZEI[e.k]&&(q===l||j-e.t<MARKZ))A.push({l:q,e});
  return A.sort((a,b)=>a.e.t-b.e.t);
}
function markeWeg({l,e}){
  if(imEntwurf()||!l.ev.includes(e))return;const s=stu(e.s,cls(l.cid)),n=NAMEN[e.k]+(s?' für '+kurz(s,cls(l.cid)):'');
  l.ev=l.ev.filter(x=>x!==e);undoPush(n+' entfernt',()=>{l.ev=[...l.ev,e];});save();render();toast(n+' ist wieder weg',true);
}
/* Die Zeichen von heute zum Antippen: Jeder Tipp nimmt eines zurück. Sind es viele, steht je Art eine Zahl. */
function heuteChips(sid,vor){
  const M=markenVon(sid);if(!M.length||!markenAn())return null;const viele=M.length>4,L=viele?Object.keys(ZEI).map(k=>M.filter(q=>q.e.k===k)).filter(q=>q.length).map(q=>[q[q.length-1],q.length]):M.map(q=>[q,1]);
  return h('div',{class:'fheut',role:'group','aria-label':'Heute eingetragen, antippen nimmt es zurück'},L.map(([q,n])=>h('button',{class:'fz '+ZEI[q.e.k][0],'aria-label':NAMEN[q.e.k]+' zurücknehmen',on:{click:()=>{if(vor)vor();markeWeg(q);}}},h('b',{},(viele&&n>1?n+' ':'')+ZEI[q.e.k][1]),ic('zu',14))));
}
/* ----- Antippen ----- */
function tippSchueler(sid){
  if(S.fak&&S.fak.sid===sid){if(Date.now()-S.fak.t>420)kreisZu();return;}
  const d=ortVon(sid);if(!d||S.mode)return mSchueler(sid);
  zuPop();const war=S.fak&&S.fak.U0;S.fak={sid,d:d.id,zeig:false,t:Date.now(),neu:true,U0:war||{...U,g:U.g}};S.frei=true;malKreis();zoomSchueler(d);
}
function kreisZu(){
  if(!S.fak)return;const F=S.fak,d=plan()&&plan().desks.find(q=>q.id===F.d);S.fak=null;const e=$('#fkreis');if(e){if(ruhig.matches)e.remove();else{e.id='';e.className='fkalt';e.animate([{opacity:1,scale:'1'},{opacity:0,scale:'.8'}],{duration:180,fill:'both'}).onfinish=()=>e.remove();}}
  if(!d||!F.U0)return zoomZurueck();
  /* zurück in die Lage von vorher */
  const jetzt={...U},v0=lageJetzt();S.frei=!!S.frd;Object.assign(U,F.U0);zoom();const k=V.k,m=toStage(d),w=U.w||0,g=neigung();S.frei=true;Object.assign(U,jetzt);S.halt=v0;zoom();S.halt=null;
  fahrt(d,{w,g,k,x:m.x,y:m.y,U:F.U0},340,()=>{if(!S.fak){S.frei=!!S.frd;zoom();}});
}
/* So weit heran, dass der Kreis ganz auf den Bildschirm passt. Auch wer am Rand sitzt, rückt in die Mitte. */
function zoomSchueler(d){
  const p=plan(),b=$('#stage').getBoundingClientRect(),bar=$('#bar'),unten=bar.hidden||bar.classList.contains('neben')?6:bar.offsetHeight+14,v0=lageJetzt(),U0={...U},w=norm(v0.w-nameSchief(d)),K=huelle([d],p),H=b.height-unten,ob=H<460?38:0;
  U.w=w;S.halt=v0;zoom();S.halt=null;const fit=V.k/U.z,E=[[K.x0,K.y0],[K.x1,K.y0],[K.x1,K.y1],[K.x0,K.y1]].map(([x,y])=>{const v=vp({x,y});return V.d?pro(v.x,v.y,V.d.h):v;}),br=Math.max(...E.map(q=>q.x))-Math.min(...E.map(q=>q.x));Object.assign(U,U0);zoom();
  fahrt(d,{w,g:Math.min(v0.g,46),k:clamp(clamp(Math.min(b.width,H-ob)*.27,96,200)/br,fit*1.05,fit*ZMAX),x:b.width/2,y:(H+ob)/2+(ob?0:8)},380);
}
/* Der Kreis: acht runde Felder um den Platz, leicht durchsichtig wie Glas */
function malKreis(){
  const f=S.fak,st=$('#stage');let e=$('#fkreis');if(!f){if(e)e.remove();return;}
  const c=cls(),s=stu(f.sid,c),d=s&&ortVon(f.sid);
  if(!d||S.mode||S.lern||S.zeigen||S.sug||S.vers||S.start){S.fak=null;if(e)e.remove();return;}
  if(d.id!==f.d)return kreisZu();
  const st_=stats(c.id,curEpoch(),fachJetzt(c)),x=st_[s.id]||{},n=noten(st_)[s.id],offen=S.data||f.zeig,b=st.getBoundingClientRect(),bar=$('#bar'),H=b.height-(bar.hidden||bar.classList.contains('neben')?6:bar.offsetHeight+14),ob=H<460?38:0,g=Math.min(b.width,H)<460?(ob?56:64):84,R=Math.min(196,(Math.min(b.width,H-ob)-g)/2-(ob?3:8));
  const zu_=h('i',{class:'fpunkte'},'•••'),W=[[zahl(x.pts||0),'Punkte','gr'],[kNote(n),'Note','gr'],[x.p||0,'Plus','p'],[x.m||0,'Minus','m'],null,[x.h||0,'ohne HA','h'],[x.fehl||0,'gefehlt',''],[[ic('hoch',17),x.u||0,ic('runter',17),x.d||0],'Verhalten','v']];
  const neu_=h('div',{id:'fkreis',class:g<84?'klein':null,role:'group','aria-label':'Fakten zu '+kurz(s,c),style:`--r:${R}px;--g:${g}px`},h('i',{class:'fring'}),
    W.map((q,i)=>{const w=i*Math.PI/4-Math.PI/2,ort=`left:${(Math.cos(w)*R).toFixed(1)}px;top:${(Math.sin(w)*R).toFixed(1)}px;--i:${i}`;
      if(!q)return h('button',{class:'fk ueb',style:ort,'aria-label':'Ganze Übersicht zu '+kurz(s,c),on:{click:()=>karte(s.id)}},ic('liste',24),h('span',{},'Übersicht'));
      if(!i&&!offen)return h('button',{class:'fk ueb',style:ort,'aria-label':'Fakten zu '+kurz(s,c)+' zeigen',on:{click:()=>{f.zeig=true;malKreis();}}},ic('auge',24),h('span',{},'Zeigen'));
      return h('div',{class:'fk '+(offen?q[2]:'zu'),style:ort},h('b',{},offen?q[0]:zu_.cloneNode(true)),h('span',{},q[1]));}),
    h('div',{class:'fmit'},heuteChips(s.id)||(markenAn()?h('span',{class:'fnix'},'heute noch nichts'):null)));
  if(e)e.replaceWith(neu_);else st.insertBefore(neu_,$('#ganz'));
  if(f.neu){f.neu=false;if(!ruhig.matches)neu_.classList.add('auf');}
  fakOrt();
}
function fakOrt(){const e=$('#fkreis'),p=plan(),d=S.fak&&p&&p.desks.find(q=>q.id===S.fak.d);if(!e||!d)return;const m=toStage(d);e.style.left=m.x.toFixed(1)+'px';e.style.top=m.y.toFixed(1)+'px';}
/* ----- Halten: in der Mitte die Übersicht, außen herum alles zum Eintragen ----- */
const RADW=[['+','p','Plus'],['tausch','','Versetzen'],['hoch','up','gut'],['mikro','','Notiz'],['-','m','Minus'],['H','h','ohne HA'],['runter','dn','nicht gut'],['fehlt','','fehlt']];
function radAuf(d,cx,cy){
  const sid=sitzt(d);if(!sid){Z=null;return;}zuPop();const c=cls(),l=aktiv(),weg=l&&l.abs.includes(sid),b=$('#stage').getBoundingClientRect(),m=toStage(d),o=$('#bar').hidden?0:$('#bar').offsetHeight+10,R=Math.max(92,Math.min(116,(Math.min(b.width,b.height-o)-90)/2)),st_=stats(c.id,curEpoch(),fachJetzt(c)),q_=st_[sid]||{},n=noten(st_)[sid];
  const x=clamp(m.x,R+42,b.width-R-42),y=clamp(m.y,R+42,Math.max(R+42,b.height-R-42-o)),chips=heuteChips(sid,zuPop),unter=y+R+92<b.height-o;
  const e=h('div',{class:'pop rad',style:`left:${x}px;top:${y}px;--r:${R}px`},h('div',{class:'radm'},h('b',{},kurz(stu(sid))),
    S.data?[h('span',{class:'radz'},h('i',{},h('u',{},zahl(q_.pts||0)),'Punkte'),h('i',{},h('u',{},kNote(n)),'Note')),h('span',{class:'radk'},h('i',{class:'p'},'+ '+(q_.p||0)),h('i',{class:'m'},'− '+(q_.m||0)),h('i',{},'H '+(q_.h||0)))]:null,h('button',{class:'radub','aria-label':'Übersicht zu '+kurz(stu(sid)),on:{click:()=>karte(sid)}},'Übersicht')));
  const ein=k=>()=>{zuPop();addEv(sid,k);const q=ortVon(sid);if(q)blitz(toStage(q),markenAn()?{'+':'+','-':'−',H:'H'}[k]||'✓':'✓','#1a1a1a');},tun=[ein('+'),()=>versetzStart(sid),ein('u'),()=>{zuPop();mNotiz(sid);},ein('-'),ein('H'),ein('d'),()=>{zuPop();toggleAbs(sid);}];
  RADW.forEach(([z,k,t],i)=>{const w=i*Math.PI/4-Math.PI/2;e.append(h('button',{class:'rk '+k,'data-i':i,style:`left:${Math.cos(w)*R}px;top:${Math.sin(w)*R}px`,on:{click:tun[i]}},z.length>1?ic(z,26):h('b',{},z==='-'?'−':z),h('span',{},i===7&&weg?'ist da':t)));});
  if(chips&&(unter||y-R-92>30)){chips.style.top=(unter?1:-1)*(R+62)+'px';e.append(chips);}
  $('#stage').append(e);if(!ruhig.matches)e.animate([{scale:'.6',opacity:0},{scale:'1',opacity:1}],{duration:190,easing:'cubic-bezier(.2,.9,.3,1.15)'});Z={art:'rad',x:cx,y:cy,tun,wahl:-1};
}
