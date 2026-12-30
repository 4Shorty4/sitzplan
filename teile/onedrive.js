'use strict';
/* OneDrive: Alle Geräte teilen sich einen Stand. Er liegt im eigenen OneDrive im Ordner der App, sonst nirgends.
   Jedes Gerät behält eine vollständige Kopie und arbeitet ohne Internet weiter. Beim Abgleich zählen die Änderungen beider Seiten:
   Verglichen wird mit dem letzten gemeinsamen Stand, darum gehen Einträge von zwei Geräten nicht verloren. */
/* Kennung der App im Schulkonto. Beides ist kein Geheimnis: Ohne Anmeldung bei Microsoft lässt sich damit nichts öffnen. */
const ODK={app:'',mieter:''};
const ODF=1,ODG='https://graph.microsoft.com/v1.0/me/drive/special/approot',ODS='Files.ReadWrite.AppFolder offline_access openid profile';
const OD={laeuft:false,noch:false,t:0,basen:[],fehler:'',ich:null,zuletzt:0,frage:false,wart:0};
const odLs={get(k){try{return JSON.parse(localStorage.getItem('od:'+k));}catch(e){return null;}},set(k,v){try{v===null?localStorage.removeItem('od:'+k):localStorage.setItem('od:'+k,JSON.stringify(v));}catch(e){}}};
const odApp=()=>ODK.app||(odLs.get('app')||{}).app||'',odMieter=()=>ODK.mieter||(odLs.get('app')||{}).mieter||'organizations',odZiel=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const odAn=()=>!!odLs.get('an'),odToken=()=>odLs.get('token'),odAbgelaufen=()=>{const t=odToken();return odAn()&&(!t||!t.r||Date.now()>t.rb);};
/* ----- Zusammenführen: b ist der letzte gemeinsame Stand, m dieses Gerät, f das andere ----- */
const kanon=x=>x===undefined?'':JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(q=>[q,v[q]])):v);
const odO=x=>!!x&&typeof x==='object'&&!Array.isArray(x),odKenn=x=>odO(x)?x.id!==undefined?'#'+x.id:x.a!==undefined&&x.b!==undefined?'p'+[x.a,x.b].join('|')+(x.gr||''):x.t!==undefined&&x.s!==undefined&&typeof x.t==='number'?'t'+x.t+kanon(x.s).slice(0,60):kanon(x):'='+x;
/* Eine Sitzordnung ist nur als Ganzes richtig: Zwei halbe ergeben doppelt besetzte Plätze */
const OD_GANZ=/^(plans|entwurf)\.[^.]+$|^lessons\.#[^.]+\.(heute|sonder)$|^classes\.#[^.]+\.nb\.|^tt\.per$|^rooms\.#[^.]+\.grund$|^set\.(dseite|kach|fix|bau|reihe|start)$|^classes\.#[^.]+\.(tier|tafel\.[^.]+|buecher\.[^.]+)$/;
function mische(b,m,f,neu,pfad='',hin=null){
  if(kanon(m)===kanon(f))return m;if(kanon(b)===kanon(m))return f;if(kanon(b)===kanon(f))return m;
  if(m===undefined)return f;if(f===undefined)return m; // geändert schlägt gelöscht
  if(OD_GANZ.test(pfad)){if(hin)hin(pfad,m,f);return neu==='m'?m:f;}
  if(odO(m)&&odO(f)){const r={},B=odO(b)?b:{};for(const k of new Set([...Object.keys(m),...Object.keys(f)])){const x=mische(B[k],m[k],f[k],neu,pfad?pfad+'.'+k:k,hin);if(x!==undefined)r[k]=x;}return r;}
  if(Array.isArray(m)&&Array.isArray(f)){
    const M=new Map(m.map(x=>[odKenn(x),x])),F=new Map(f.map(x=>[odKenn(x),x])),B=new Map((Array.isArray(b)?b:[]).map(x=>[odKenn(x),x])),r=[],da=new Set();
    /* Reihenfolge: hat nur eine Seite umsortiert, gilt ihre */
    const gem=l=>l.map(odKenn).filter(k=>M.has(k)&&F.has(k)&&B.has(k)).join(),vorn=B.size&&gem([...B.values()])===gem(m)?[F,M]:[M,F];
    for(const Q of vorn)for(const k of Q.keys()){if(da.has(k))continue;da.add(k);const x=mische(B.get(k),M.get(k),F.get(k),neu,pfad+'.'+k,hin);if(x!==undefined)r.push(x);}
    return r;}
  return neu==='m'?m:f;
}
/* Was gemeinsam gilt. Offene Klasse, PIN, Zoom und Aussehen bleiben Sache des einzelnen Geräts. */
const OD_SET=['reihe','fbEigen','fbKopie','dabeiName','buendel','gfarbe','wetter','boden','bodenL','raster','bau','dseite','kach','fix','nameLos','planRaster','tafel','marken','pfeile','start'];
function odTeil(d=db){const{set,...r}=d,s={};for(const k of OD_SET)if(set[k]!==undefined)s[k]=set[k];return clone({...r,set:s});}
/* Wurde dieselbe Stunde auf zwei Geräten gestartet, wird daraus eine */
function odStunden(d){
  const M=new Map(),weg=new Set();for(const l of [...d.lessons].sort((a,b)=>a.start-b.start||(a.id<b.id?-1:1))){if(!(l.p>=0))continue;const k=[l.cid,l.d,l.p,l.rid,l.f===undefined?'':fk(l.f)].join('|'),a=M.get(k);if(!a){M.set(k,l);continue;}
    const da=new Set(a.ev.map(e=>e.id));a.ev=[...a.ev,...l.ev.filter(e=>!da.has(e.id))].sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1));a.abs=[...new Set([...a.abs,...l.abs])];if(a.end&&l.end)a.end=Math.max(a.end,l.end);else if(!l.end)delete a.end;weg.add(l);}
  if(weg.size)d.lessons=d.lessons.filter(l=>!weg.has(l));return d;
}
function odMische(b,m,f,neu){
  const doppelt=[],r=odStunden(clone(mische(b,m,f,neu,'',(pfad,x,y)=>{if(/^plans\./.test(pfad))doppelt.push([pfad.slice(6),neu==='m'?y:x]);})));/* clone: sonst ändert das Zusammenlegen auch den gemerkten Basisstand */
  /* Die unterlegene Sitzordnung liegt danach unter „Frühere Pläne“ */
  for(const[k,alt]of doppelt){const p=r.plans[k];if(!p||!alt||!alt.desks||!Object.keys(alt.seats||{}).length)continue;const s=standVon(alt),h_=new Map([...(p.hist||[]),...(alt.hist||[])].map(e=>[e.t+kanon(e.s),e]));const jetzt=kanon(standVon(p));if(kanon(s)!==jetzt&&![...h_.values()].some(e=>kanon(e.s)===kanon(s)))h_.set('x',{t:Math.max(0,...[...h_.values()].map(e=>e.t))+1,s,fest:true});p.hist=[...h_.values()].sort((a,c)=>a.t-c.t).slice(-40);}
  return{db:r,doppelt:doppelt.map(d=>d[0])};
}
/* ----- Anmelden bei Microsoft ----- */
const odB64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function odAnmelden(){
  if(!odApp())return mOneDrive();if(!navigator.onLine)return toast('Zum Anmelden braucht es Internet');
  const v=odB64(crypto.getRandomValues(new Uint8Array(48))),s=odB64(crypto.getRandomValues(new Uint8Array(12))),c=odB64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));await flush();odLs.set('pkce',{v,s,t:Date.now()});
  const q=new URLSearchParams({client_id:odApp(),response_type:'code',redirect_uri:odZiel(),response_mode:'fragment',scope:ODS,state:s,code_challenge:c,code_challenge_method:'S256'}),ich=odLs.get('ich');if(ich&&ich.konto)q.set('login_hint',ich.konto);
  location.assign(`https://login.microsoftonline.com/${encodeURIComponent(odMieter())}/oauth2/v2.0/authorize?${q}`);
}
async function odTausch(felder){
  const r=await fetch(`https://login.microsoftonline.com/${encodeURIComponent(odMieter())}/oauth2/v2.0/token`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:odApp(),scope:ODS,...felder})}),d=await r.json().catch(()=>({}));
  if(!r.ok||!d.access_token)throw Object.assign(Error(d.error_description||d.error||'Anmeldung '+r.status),{anmelden:r.status<500,art:d.error});
  const alt=odToken();odLs.set('token',{a:d.access_token,ab:Date.now()+(d.expires_in-120)*1e3,r:d.refresh_token||alt&&alt.r,rb:felder.grant_type==='authorization_code'?Date.now()+23.5*36e5:alt?alt.rb:0});
  if(d.id_token)try{const x=JSON.parse(decodeURIComponent(escape(atob(d.id_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))));odLs.set('ich',{name:x.name||'',konto:x.preferred_username||''});}catch(e){}
  return d.access_token;
}
/* Kommt man von der Anmeldung zurück, stehen Code oder Fehler hinter dem # in der Adresse */
async function odRueck(){
  if(!/[#&](code|error)=/.test(location.hash))return;const q=new URLSearchParams(location.hash.slice(1)),p=odLs.get('pkce');history.replaceState(null,'',location.pathname);odLs.set('pkce',null);if(!p||q.get('state')!==p.s||Date.now()-p.t>9e5)return;
  if(q.get('error')){OD.fehler=/consent|AADSTS(65001|90094|90095)/i.test(q.get('error')+q.get('error_description'))?'Eure Schul-IT muss die App zuerst freigeben.':q.get('error')==='access_denied'?'Die Anmeldung wurde abgebrochen.':'Microsoft hat die Anmeldung abgelehnt: '+(q.get('error_description')||q.get('error')).split(/[.\r\n]/)[0]+'.';return;}
  try{await odTausch({grant_type:'authorization_code',code:q.get('code'),redirect_uri:odZiel(),code_verifier:p.v});odLs.set('an',true);OD.fehler='';OD.frisch=true;}catch(e){OD.fehler=e.anmelden?'Die Anmeldung hat nicht geklappt. Bitte noch einmal versuchen.':'Keine Verbindung zu Microsoft. Bitte noch einmal versuchen.';}
}
async function odSchluessel(){const t=odToken();if(!t)throw Object.assign(Error('abgelaufen'),{anmelden:true});if(Date.now()<t.ab)return t.a;if(!t.r||Date.now()>t.rb)throw Object.assign(Error('abgelaufen'),{anmelden:true});return odTausch({grant_type:'refresh_token',refresh_token:t.r});}
async function odRuf(weg,o={}){
  for(let n=0;;n++){const r=await fetch(weg.startsWith('https:')?weg:ODG+weg,{...o,headers:{Authorization:'Bearer '+await odSchluessel(),...(o.headers||{})}});
    if(r.status===401&&!n){const t=odToken();if(t)odLs.set('token',{...t,ab:0});continue;}
    if((r.status===429||r.status>=500)&&n<3){await new Promise(k=>setTimeout(k,Math.min(20,+(r.headers.get('Retry-After')||0)||2**n)*1e3*(window.__odSchnell||1)));continue;}
    if(r.status===404)return null;if(r.status===412||r.status===409)throw Object.assign(Error('überholt'),{ueberholt:true});if(r.status===401)throw Object.assign(Error('abgelaufen'),{anmelden:true});if(r.status===403)throw Object.assign(Error('verboten'),{verboten:true});if(!r.ok)throw Error('OneDrive '+r.status);return r.status===204?{}:r.json();}
}
/* ----- Abgleich ----- */
const odFrei=()=>!P.size&&!Z&&!Zwei&&!Drei&&!G.cur&&!G.strokes.length&&(!MODS.length||MODS.length===1&&MODS[0].od)&&!S.tafel&&!S.mode&&!S.entwurf&&!S.anord&&!KZ&&!S.lern&&!S.vers&&!S.gesperrt&&!(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
function odBald(ms=4000){if(!odAn()||S.ohneSpeicher)return;clearTimeout(OD.t);OD.t=setTimeout(odAbgleich,ms);}
const odNeueRev=()=>uid()+Math.random().toString(36).slice(2,8);
async function odHolen(kopf){
  const url=kopf['@microsoft.graph.downloadUrl']||kopf['@content.downloadUrl'];if(!url)throw Error('OneDrive gibt die Datei nicht heraus');const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('OneDrive '+r.status);let d;try{d=await r.json();}catch(e){throw Object.assign(Error('kaputt'),{kaputt:true});}
  if(!d||d.app!=='sitzplan'||!d.db||!Array.isArray(d.db.classes)||!Array.isArray(d.db.lessons))throw Object.assign(Error('kaputt'),{kaputt:true});if(d.f>ODF)throw Object.assign(Error('neuer'),{neuer:true});return d;
}
function odEinsetzen(neu,sagen){
  const set=db.set;db=Object.assign(leereDaten(),clone(neu));db.set={...set,...neu.set};if(!cls())db.set.cid=(db.classes[0]||{}).id||null;if(!room())db.set.rid=(db.rooms[0]||{}).id;S.undo=[];S.sel=null;S.auto=null;
  Store.put('kv','db',clone(db)).catch(()=>{});render();renderBann();if(S.start&&!MODS.length)malStart();if(sagen)toast(sagen);
}
async function odBasisMerken(e){OD.basen=[e,...OD.basen.filter(x=>x.rev!==e.rev)].slice(0,3);await Store.put('kv','od:basen',OD.basen);}
async function odAbgleich(){
  clearTimeout(OD.t);if(OD.laeuft){OD.noch=true;return;}if(!odAn()||S.ohneSpeicher||S.gesperrt||OD.frage)return;if(!navigator.onLine){OD.fehler='';return odZeig();}
  OD.laeuft=true;OD.noch=false;odZeig();let wieder=0;
  try{
    if(!OD.geladen){OD.basen=await Store.get('kv','od:basen')||[];OD.fotoZ=await Store.get('kv','od:fotos')||{};OD.geladen=true;}
    for(let n=0;;n++){
      const kopf=await odRuf(':/stand.json'),B=OD.basen[0]||null;let etag=kopf&&kopf.eTag,fern=null;
      if(kopf&&!(B&&B.etag===etag)){fern=await odHolen(kopf);if(!odFrei()){wieder=3000;break;}}
      if(fern){
        const leer=!db.classes.length,bas=OD.basen.find(x=>x.rev===fern.rev)||OD.basen.find(x=>(fern.kette||[]).includes(x.rev));
        if(!bas&&!leer&&!OD.wahl){OD.laeuft=false;return odFrage(fern);}
        await Store.put('kv','abgleich-vorher',{t:Date.now(),db:clone(db)});if(!odFrei()){wieder=3000;break;}
        const m=odTeil(),neu=(S.odZeit||0)>(Date.parse(fern.am)||0)?'m':'f';
        const x=!bas&&(leer||OD.wahl==='fern')?{db:fern.db,doppelt:[]}:!bas&&OD.wahl==='hier'?{db:m,doppelt:[]}:odMische(bas&&bas.db,m,fern.db,neu);OD.wahl=null;
        if(kanon(x.db)!==kanon(odTeil())){const nam=x.doppelt.map(k=>{const c=x.db.classes.find(q=>q.id===k.split('|')[0]);return c&&c.name;}).filter(Boolean);odEinsetzen(x.db,nam.length?'Der Sitzplan der '+nam[0]+' war auf zwei Geräten geändert. Der andere liegt unter „Frühere Pläne“.':bas?'':'Die Daten aus OneDrive sind da');}
        await odBasisMerken({rev:fern.rev,etag,db:fern.db,kette:fern.kette||[]});
      }
      const jetzt=odTeil(),B2=OD.basen[0]||null;if(kopf&&B2&&kanon(jetzt)===kanon(B2.db))break;
      if(!db.classes.length&&(!B2||B2.db.classes.length)){if(!B2)break;OD.fehler='Auf diesem Gerät sind keine Klassen mehr. Zur Sicherheit bleibt OneDrive, wie es ist.';break;}
      const rev=odNeueRev(),blatt={app:'sitzplan',f:ODF,version:VERSION,rev,kette:[...(B2?[B2.rev,...(B2.kette||[])]:[])].slice(0,30),am:new Date().toISOString(),db:jetzt};
      try{const a=await odRuf(':/stand.json:/content'+(kopf?'':'?@microsoft.graph.conflictBehavior=fail'),{method:'PUT',headers:{'Content-Type':'application/json',...(kopf?{'If-Match':etag}:{})},body:JSON.stringify(blatt)});await odBasisMerken({rev,etag:a.eTag,db:jetzt,kette:blatt.kette});break;}
      catch(e){if(!e.ueberholt||n>=5)throw e;}
    }
    if(!wieder)await odFotos();
    if(!wieder){OD.zuletzt=Date.now();odLs.set('zuletzt',OD.zuletzt);if(!OD.fehler.startsWith('Auf diesem'))OD.fehler='';db.set.backup=+now();Store.put('kv','db',clone(db)).catch(()=>{});}
  }catch(e){
    OD.fehler=e.anmelden?'anmelden':e.verboten?'Eure Schul-IT erlaubt der App den Zugriff auf OneDrive noch nicht.':e.kaputt?'Die Datei in OneDrive lässt sich nicht lesen. Deine Daten auf diesem Gerät sind in Ordnung.':e.neuer?'Auf einem anderen Gerät läuft eine neuere Version. Öffne die App hier einmal neu.':e instanceof TypeError?'netz':'OneDrive antwortet gerade nicht. Die App versucht es weiter.';if(!e.anmelden&&!e.kaputt&&!e.neuer)wieder=Math.min(3e5,(OD.wart=Math.min(6,OD.wart+1),2**OD.wart*5e3));
  }finally{OD.laeuft=false;if(!OD.fehler)OD.wart=0;odZeig();if(wieder)odBald(wieder*(window.__odSchnell||1));else if(OD.noch){OD.noch=false;odBald(300);}}
}
/* Fotos: je Schüler eine Datei. Der Name der Datei ist nur eine Kennung, kein Schülername. */
const odHash=x=>{let a=0;for(let i=0;i<x.length;i+=7)a=(a*31+x.charCodeAt(i))|0;return x.length+':'+a;};
async function odFotos(){
  const F={};let u=':/fotos:/children?$top=200&$select=id,name,eTag,@microsoft.graph.downloadUrl';for(let n=0;u&&n<30;n++){const r=await odRuf(u);if(!r)break;for(const x of r.value||[])if(x.name.endsWith('.txt'))F[x.name.slice(0,-4)]=x;u=r['@odata.nextLink'];}
  const Z_=OD.fotoZ,alle=new Set([...Object.keys(F),...Object.keys(fotos),...Object.keys(Z_)]),schueler=new Set(db.classes.flatMap(c=>c.students.map(s=>s.id)));let neuHier=false;
  for(const k of alle){const h_=fotos[k]?odHash(fotos[k]):'',z=Z_[k],r=F[k],hierNeu=h_&&(!z||z.h!==h_),fernNeu=r&&(!z||z.e!==r.eTag);
    if(hierNeu&&!(fernNeu&&z)||h_&&!z&&!r){if(!schueler.has(k))continue;const a=await odRuf(':/fotos/'+encodeURIComponent(k)+'.txt:/content',{method:'PUT',headers:{'Content-Type':'text/plain'},body:fotos[k]});Z_[k]={h:h_,e:a.eTag};}
    else if(fernNeu&&schueler.has(k)){const a=await fetch(r['@microsoft.graph.downloadUrl'],{cache:'no-store'});if(!a.ok)continue;const x=await a.text();if(!/^data:image\//.test(x))continue;fotos[k]=x;await Store.put('fotos',k,x);Z_[k]={h:odHash(x),e:r.eTag};neuHier=true;}
    else if(z&&!r&&h_){delete fotos[k];await Store.del('fotos',k);delete Z_[k];neuHier=true;}
    else if(z&&r&&!h_){await odRuf('https://graph.microsoft.com/v1.0/me/drive/items/'+r.id,{method:'DELETE'});delete Z_[k];}
    else if(!r&&!h_)delete Z_[k];}
  await Store.put('kv','od:fotos',Z_);if(neuHier&&odFrei())render();
}
/* Beim ersten Mal liegt auf beiden Seiten schon etwas: Dann entscheidet der Mensch */
function odFrage(fern){
  OD.frage=true;OD.laeuft=false;const N=d=>d.classes.filter(c=>!c.alt).map(c=>c.name),t=l=>l.length?l.slice(0,8).join(', ')+(l.length>8?' …':''):'keine Klassen',nimm=w=>()=>{OD.wahl=w;OD.frage=false;alleZu();odAbgleich();};alleZu();
  fenster('Welcher Stand soll gelten?',()=>[h('p',{},'In OneDrive liegt schon ein Stand, und auf diesem Gerät auch. Danach sind alle Geräte gleich.'),h('div',{class:'wahlz'},
    h('button',{class:'li tap',on:{click:nimm('fern')}},h('div',{class:'g'},h('b',{},'Der aus OneDrive'),h('small',{},t(N(fern.db))+'. Zuletzt geändert '+dLang(fern.am.slice(0,10))+'. Was nur auf diesem Gerät steht, wird ersetzt.')),ic('pfeil',20)),
    h('button',{class:'li tap',on:{click:nimm('beide')}},h('div',{class:'g'},h('b',{},'Beide zusammenführen'),h('small',{},'Richtig, wenn dieses Gerät mit einer Sicherung eingerichtet wurde.')),ic('pfeil',20)),
    h('button',{class:'li tap',on:{click:nimm('hier')}},h('div',{class:'g'},h('b',{},'Der von diesem Gerät'),h('small',{},t(N(db))+'. Der Stand in OneDrive wird ersetzt.')),ic('pfeil',20)))],{w:620,zu:()=>{if(!OD.wahl){OD.frage=false;OD.fehler='Es ist noch nicht entschieden, welcher Stand gilt.';odZeig();}}});
}
/* ----- Anzeige ----- */
const ODWOLKE='<path d="M7 18.500h10.500a4 4 0 0 0 .7-7.940A6 6 0 0 0 6.700 9.600 4.500 4.500 0 0 0 7 18.500Z"/>';
const odStand=()=>!odAn()?'aus':OD.laeuft?'laeuft':OD.fehler==='anmelden'||odAbgelaufen()?'anmelden':!navigator.onLine||OD.fehler==='netz'?'netz':OD.fehler?'fehler':'ok';
const odWolke=(s,g=24)=>svg(`<svg aria-hidden="true" width="${g}" height="${g}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ODWOLKE}${{ok:'<path d="M9.300 13.800l2 2 3.600-4"/>',laeuft:'<path class="odreh" d="M12 11v5M9.800 13.200L12 11l2.200 2.200"/>',netz:'<path d="M4 4l16 16"/>',anmelden:'<path d="M12 11v3M12 16.300v.1"/>',fehler:'<path d="M12 11v3M12 16.300v.1"/>'}[s]||''}</svg>`);
const odText=()=>{const z=OD.zuletzt||odLs.get('zuletzt')||0,d=z&&new Date(z),wann=!z?'':Date.now()-z<9e4?'gerade eben':(isoOf(d)===isoOf(new Date())?'heute':'am '+dMini(isoOf(d)))+' um '+d.getHours()+':'+pad(d.getMinutes())+' Uhr';return{aus:'Nicht verbunden',laeuft:'Gleicht gerade ab …',anmelden:'Bitte einmal neu anmelden'+(wann?', zuletzt abgeglichen '+wann:''),netz:'Kein Internet. Abgeglichen wird, sobald es wieder da ist'+(wann?', zuletzt '+wann:'')+'.',fehler:OD.fehler,ok:wann?'Abgeglichen, '+wann:'Verbunden'}[odStand()];};
function odKnopf(){const s=odStand();return h('button',{class:'odk '+s,'aria-label':'OneDrive: '+odText(),on:{click:s==='anmelden'?odAnmelden:mOneDrive}},odWolke(s,24),s==='anmelden'?h('span',{},'Anmelden'):null);}
function odZeig(){const k=$('#start .odk');if(k)k.replaceWith(odKnopf());if(MODS.length&&MODS[MODS.length-1].od)neu();}
function mOneDrive(){
  const m=fenster('OneDrive',()=>{const s=odStand(),ich=odLs.get('ich')||{};
    if(!odApp()){const a=odLs.get('app')||{};let x=a.app||'',y=a.mieter||'';const f=(t,w,fn)=>h('label',{class:'f'},t,h('input',{type:'text',value:w,autocapitalize:'off',autocomplete:'off',spellcheck:'false',on:{input:e=>fn(e.target.value.trim())}}));return[h('p',{},'Damit die App in deinem OneDrive speichern darf, muss sie einmal in eurem Schulkonto angemeldet sein. Dabei entstehen zwei Kennungen, die hier hineinkommen.'),h('div',{style:'display:grid;gap:12px;margin-bottom:16px'},f('Anwendungs-ID',x,v=>x=v),f('Verzeichnis-ID',y,v=>y=v)),h('button',{class:'btn strong',on:{click:()=>{if(!/^[0-9a-f-]{36}$/i.test(x)||!/^[0-9a-f-]{36}$/i.test(y))return toast('Eine Kennung hat 36 Zeichen, bitte noch einmal vergleichen');odLs.set('app',{app:x,mieter:y});neu();}}},'Weiter')];}
    if(s==='aus')return[h('div',{class:'odgr'},odWolke('ok',54),h('p',{},'Alle deine Geräte zeigen denselben Stand: Klassen, Sitzpläne, Zeichen, Noten, Notizen und Fotos.')),h('ul',{class:'odl'},h('li',{},'Abgeglichen wird von selbst, beim Öffnen und nach jeder Änderung.'),h('li',{},'Ohne Internet arbeitest du normal weiter.'),h('li',{},'Die Daten liegen nur in deinem dienstlichen OneDrive, im Ordner „Apps“. Die App sieht dort nur ihren eigenen Ordner.'),h('li',{},'Microsoft fragt etwa einmal am Tag nach der Anmeldung, meist reicht ein Tipp.')),OD.fehler?h('p',{class:'pru'},OD.fehler):null,h('button',{class:'btn strong',on:{click:odAnmelden}},odWolke('',20),'Mit OneDrive verbinden')];
    return[h('div',{class:'odgr '+s},odWolke(s,54),h('div',{},h('b',{},odText()),ich.konto?h('small',{},'Angemeldet als '+ich.konto):null)),h('div',{class:'row',style:'margin-top:16px'},s==='anmelden'?h('button',{class:'btn strong',on:{click:odAnmelden}},'Neu anmelden'):h('button',{class:'btn strong',disabled:s==='laeuft',on:{click:()=>{OD.fehler='';odAbgleich();}}},ic('dreh',20),'Jetzt abgleichen'),h('button',{class:'btn',on:{click:async()=>{if(await frage('Verbindung trennen?','Dieses Gerät behält seine Daten, gleicht sich aber nicht mehr ab. In OneDrive bleibt alles liegen.','Trennen')){await odVergiss();neu();}}}},'Verbindung trennen')),
      h('p',{class:'leise',style:'margin-top:16px'},'Offene Klasse, Zoom, Aussehen und PIN bleiben auf jedem Gerät eigen. Wird derselbe Sitzplan auf zwei Geräten geändert, gilt der neuere, der andere liegt unter „Frühere Pläne“.')];
  },{w:560});m.od=true;
}
async function odVergiss(){clearTimeout(OD.t);for(const k of['an','token','ich','pkce','zuletzt'])odLs.set(k,null);Object.assign(OD,{basen:[],fotoZ:{},fehler:'',zuletzt:0,wahl:null,frage:false});try{await Store.del('kv','od:basen');await Store.del('kv','od:fotos');}catch(e){}odZeig();}
/* Beim Öffnen, beim Zurückkehren, wenn das Netz wieder da ist und sonst jede Minute */
function odStart(){
  addEventListener('online',()=>odBald(500));addEventListener('offline',odZeig);document.addEventListener('visibilitychange',()=>{if(!document.hidden)odBald(400);else if(odAn()&&OD.basen[0]&&kanon(odTeil())!==kanon(OD.basen[0].db))odAbgleich();});
  setInterval(()=>{if(!document.hidden&&odAn()&&!odAbgelaufen())odAbgleich();},60000);if(OD.frisch){OD.frisch=false;setTimeout(mOneDrive,200);}else if(OD.fehler)setTimeout(mOneDrive,300);odBald(300);
}
