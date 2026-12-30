'use strict';
/* Freies Bewegen: Der runde Knopf links oben schaltet es ein. Ein Finger dreht und neigt den Raum, zwei Finger zoomen, schieben und drehen.
   Dazu dreht sich der Raum beim Antippen eines Schülers so, dass sein Name waagerecht steht. U.w: Drehung, U.g: Neigung (leer heißt: die Neigung der gewählten Ansicht). */
const NEIG=66,neigung=()=>U.g!=null?U.g:BLICKE[raumArt()]||0,freiDa=()=>!!S.frd&&blick3()!==null&&!S.zeigen&&!S.lern;
function freiUm(an=!S.frd){
  if(Drei||Zwei||!!S.frd===an)return;S.frd=an;if(an){S.frei=true;if(S.fak)kreisZu();toast('Ein Finger dreht und neigt den Raum. Zwei Finger zoomen und schieben.');}else $('#toast').hidden=true;malBlick();
}
const lageJetzt=()=>({k:V.k,ox:V.ox,oy:V.oy,w:U.w||0,g:neigung()});
/* Raum in eine neue Lage bringen. Der Maßstab bleibt gleich, die Mitte des Raums steht fest. */
function freiLage(w,g,hl){U.w=norm(w);if(blick3()!==null)U.g=clamp(g,0,NEIG);S.halt=hl;zoom();S.halt=null;kippTab();}
const kippTab=()=>document.body.toggleAttribute('data-kippt',S.kipp!=null?S.kipp<24:U.g!=null&&document.body.dataset.blick==='schraeg'&&U.g<22);
/* Während der Bewegung sind alle Seiten gezeichnet. Aus der reinen Draufsicht wird dafür erst der stehende Raum aufgebaut. */
function freiAuf(){cancelAnimationFrame(S.wf);cancelAnimationFrame(S.zf);cancelAnimationFrame(S.kf);S.kipp=null;S.frei=true;if(blick3()!==null&&neigung()<1){const hl=lageJetzt();U.g=1;S.halt=hl;render();S.halt=null;}allesSeiten(true);}
function freiFertig(){
  S.dreh3=false;const q=Math.round((U.w||0)/90)*90,hl=lageJetzt();if(Math.abs(norm((U.w||0)-q))<3.5)U.w=norm(q);if(U.g!=null&&U.g<7)U.g=0;S.halt=hl;render();S.halt=null;kippTab();
}
function freiZieh(e){
  const z=Z;if(!z.weg){if(Math.hypot(e.clientX-z.x,e.clientY-z.y)<8)return;z.weg=true;clearTimeout(z.lang);z.x=e.clientX;z.y=e.clientY;freiAuf();z.v=lageJetzt();}
  freiLage(z.v.w-(e.clientX-z.x)*.32,z.v.g-(e.clientY-z.y)*.24,z.v);
}
function freiZwei(){abbruch();Z=null;freiAuf();Zwei={art:'frei',l:zweiLage(),v:lageJetzt(),fit:V.k/U.z,t0:0};}
function freiZweiZieh(){
  const l=zweiLage(),q=Zwei,a=norm(l.a-q.l.a);if(!q.t0&&Math.abs(a)>8)q.t0=a>0?8:-8;const t=q.t0?a-q.t0:0,k=clamp(q.v.k*l.d/q.l.d,q.fit*.35,q.fit*ZMAX),r=k/q.v.k,[x,y]=rotp(q.v.ox-q.l.x,q.v.oy-q.l.y,t);
  freiLage(q.v.w+t,q.v.g,{k,ox:l.x+x*r,oy:l.y+y*r});
}
/* Ein Tipp ohne Ziehen gilt wie sonst auch */
function freiTipp(z,e){S.frd=false;try{runter(z.e);hoch(e);}finally{S.frd=true;malBlick();}}
/* ----- Fahrt zu einem Platz: drehen, neigen und heranrücken in einem Zug ----- */
function fahrt(d,ziel,ms,dann){
  const a=lageJetzt(),p0=toStage(d),v=vp(d),dw=norm(ziel.w-a.w),raum=Math.abs(dw)>.05||Math.abs(ziel.g-a.g)>.05,ende=()=>{S.halt=null;S.dreh3=false;U.w=norm(ziel.w);if(Math.abs(U.w)<.01)U.w=0;if(ziel.U)Object.assign(U,ziel.U);else{S.halt=halt(1);zoom();S.halt=null;}if(raum)render();else zoom();if(dann)dann();},
    halt=f=>()=>{const k=a.k*Math.pow(ziel.k/a.k,f),q=V.d?pro(v.x,v.y,V.d.h):v;return{k,ox:p0.x+(ziel.x-p0.x)*f-q.x*k,oy:p0.y+(ziel.y-p0.y)*f-q.y*k};};
  cancelAnimationFrame(S.zf);cancelAnimationFrame(S.wf);if(ruhig.matches||document.hidden)return ende();if(raum)allesSeiten(true);
  const t0=performance.now(),lauf=t=>{const f=clamp((t-t0)/ms,0,1),e=f<.5?4*f*f*f:1-Math.pow(-2*f+2,3)/2;if(f>=1)return ende();U.w=norm(a.w+dw*e);if(ziel.g!==a.g)U.g=a.g+(ziel.g-a.g)*e;S.halt=halt(e);zoom();S.halt=null;S.zf=requestAnimationFrame(lauf);};S.zf=requestAnimationFrame(lauf);
}
/* So schief steht der Name an diesem Platz gerade auf dem Bildschirm, höchstens 45 Grad */
const nameSchief=d=>{const a=vp(d).r+(U.w||0);return a-Math.round(a/90)*90;};
