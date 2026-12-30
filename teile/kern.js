'use strict';
/* Gemeinsame Grundlage: Daten, Speichern, Fenster, Import, Sicherung, Drucken. Alle Bereiche greifen hierauf zu. */
/* ===== Helfer ===== */
const VERSION='3.26';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
function h(tag,props,...kids){
  const e=document.createElement(tag);
  for(const k in props||{}){
    const v=props[k];
    if(v===undefined||v===null||v===false)continue;
    if(k==='on')for(const n in v)e.addEventListener(n,v[n]);
    else if(k==='value')e.value=v;
    else if(k==='checked')e.checked=v;
    else e.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat(9))if(c!==null&&c!==undefined&&c!==false)e.append(c);
  return e;
}
function svg(markup){const t=document.createElement('template');t.innerHTML=markup;return t.content.firstElementChild;}
 // nur mit festem Markup aus diesem Programm
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const clone=o=>JSON.parse(JSON.stringify(o));
const pad=n=>String(n).padStart(2,'0');
const isoOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const now=()=>new Date(Date.now()+(window.__zeit||0));
const today=()=>isoOf(now());
const dOf=iso=>new Date(iso+'T12:00:00');
const TAGE=['So','Mo','Di','Mi','Do','Fr','Sa'],TAGL=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const dKurz=iso=>{const d=dOf(iso);return TAGE[d.getDay()]+' '+d.getDate()+'.'+(d.getMonth()+1)+'.';};
const dMini=iso=>{const d=dOf(iso);return d.getDate()+'.'+(d.getMonth()+1)+'.';};
const dLang=iso=>{const d=dOf(iso);return TAGL[d.getDay()]+', '+d.getDate()+'. '+MON[d.getMonth()]+' '+d.getFullYear();};
const dMittel=iso=>{const d=dOf(iso);return d.getDate()+'. '+MON[d.getMonth()]+' '+d.getFullYear();};
const zahl=n=>(n<0?'−':'')+Math.abs(n);
const mehr=(n,a,b)=>n+' '+(n===1?a:b);
const coll=new Intl.Collator('de',{sensitivity:'base'});
const IC={achtung:'<path d="M12 4l9 16H3zM12 10v5M12 17.500v.1"/>',neu:'<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.300v4.200h-4.200"/>',frei:'<path d="M12 8.800l4.600 2.300v4.800L12 18.200l-4.600-2.300v-4.800zM7.400 11.100L12 13.400l4.600-2.300M12 13.400v4.800"/><path d="M3.600 13.800a8.900 8.900 0 0 1 16-6.200M20.200 3.600v4.300h-4.300"/>',wolke:'<path d="M7 18.500h10.500a4 4 0 0 0 .7-7.940A6 6 0 0 0 6.700 9.600 4.500 4.500 0 0 0 7 18.500Z"/>',kurs:'<path d="M4 6l1.500 1.500L8.500 4.500M4 12.500L5.500 14l3-3M4 19l1.500 1.500 3-3M12 6.500h8M12 13h8M12 19.500h8"/>',ablage:'<path d="M12 3.500V14M8 10.500l4 4 4-4M6 11H5v9h14v-9h-1"/>',schirm:'<rect x="3" y="4.500" width="18" height="12" rx="1.500"/><path d="M8.500 20.500h7M12 16.500v4"/>',haus:'<path d="M3.500 11.500L12 4l8.500 7.500M6 10v9.500h12V10M10 19.500v-5h4v5"/>',links:'<path d="M15 5l-7 7 7 7"/>',gruppe:'<circle cx="8.500" cy="8" r="3.300"/><circle cx="16.500" cy="9" r="2.600"/><path d="M2.500 19.500c0-3.600 2.500-5.500 6-5.500s6 1.900 6 5.500M16.500 14.500c2.900 0 5 1.600 5 4.600"/>',
  auge:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  link:'<circle cx="5.5" cy="12" r="3.2"/><circle cx="18.5" cy="12" r="3.2"/><path d="M8.7 12h6.6"/>',
  tausch:'<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  bild:'<rect x="3.500" y="4.500" width="17" height="13" rx="1.500"/><path d="M4 15l5-5 4 4 3-3 4 4M12 17.500V21"/>',deko:'<path d="M8 15h8l-1.200 6H9.200zM12 15V8M12 11C7 11 5 8 5.500 4.500 9.500 5 12 7 12 11zM12 9c4 0 6-2 6-5.500-4 0-6 2-6 5.500z"/>',tisch:'<rect x="3.5" y="5" width="8" height="6.4" rx="1"/><rect x="12.5" y="5" width="8" height="6.4" rx="1"/><rect x="3.5" y="12.6" width="8" height="6.4" rx="1"/><rect x="12.5" y="12.6" width="8" height="6.4" rx="1"/>',
  fehlt:'<circle cx="10" cy="8" r="3.8"/><path d="M3 20c.4-4.4 3-6.6 7-6.6 1.4 0 2.6.3 3.6.8M16 15l5 5M21 15l-5 5"/>',
  wurf:'<rect x="4" y="4" width="16" height="16" rx="3.4"/><path d="M8.7 8.7v.1M15.3 8.7v.1M12 12v.1M8.7 15.3v.1M15.3 15.3v.1" stroke-width="3"/>',
  zurueck:'<path d="M9 5 4 10l5 5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>',
  dreh:'<path d="M8 20V4L4 8M16 4v16l4-4"/>',
  mehr:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  wuerfeln:'<circle cx="7" cy="7" r="2.600"/><circle cx="17" cy="7" r="2.600"/><circle cx="7" cy="17" r="2.600"/><circle cx="17" cy="17" r="2.600"/><path d="M12 3v18" stroke-dasharray="2.500 3"/>',
  liste:'<path d="M4 19V11M10 19V5M16 19v-6M21 19H3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  schloss:'<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
  offen:'<rect x="5" y="10.500" width="14" height="9.500" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 7.700-1.500"/>',
  form:'<path d="M5 7h14v10H5ZM2.500 9.500 1 12l1.500 2.500M21.500 9.500 23 12l-1.500 2.500"/>',
  ampel:'<rect x="7.500" y="2.500" width="9" height="19" rx="3"/><circle cx="12" cy="7" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="12" cy="17" r="1.700"/>',
  mikro:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  netz:'<circle cx="5" cy="6" r="2.300"/><circle cx="19" cy="8" r="2.300"/><circle cx="8" cy="18" r="2.300"/><circle cx="18" cy="18.500" r="2.300"/><path d="M7.200 6.400 16.800 7.700M5.600 8.300 7.400 15.800M10.300 18.100h5.400M9.500 16.300 17.300 9.500"/>',
  mass:'<path d="M3 15.500 15.500 3 21 8.500 8.500 21ZM7 11.500l2 2M10 8.500l3 3M13 5.500l2 2"/>',
  stapel:'<path d="M12 4 3.500 8.500 12 13l8.500-4.500ZM4 12.500l8 4.300 8-4.300M4 16.300l8 4.200 8-4.200"/>',
  foerder:'<circle cx="9" cy="7.500" r="3.500"/><path d="M2.500 20c.3-4 2.800-6.500 6.500-6.500 1.500 0 2.800.4 3.800 1.100"/><rect x="14" y="12.500" width="7.500" height="8.500" rx="1.500"/><path d="M16.500 15.200v3.200h2.700" stroke-width="1.800"/>',
  abspielen:'<path d="M7 4.500v15L19.500 12Z"/>',
  linien:'<circle cx="5" cy="18" r="2.300"/><circle cx="19" cy="6" r="2.300"/><path d="M7 16.500 17 7.500"/>',
  herz:'<path d="M12 19.500C5 15 3.500 11.500 3.500 9A4.300 4.300 0 0 1 12 7.800 4.300 4.300 0 0 1 20.500 9c0 2.500-1.500 6-8.500 10.500Z"/>',
  ecke:'<rect x="4" y="9" width="10" height="8" rx="1"/><path d="M16 6h4v4M20 6l-5 5"/>',
  lupe:'<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>',
  still:'<path d="M4 5.500h16v10.500H11l-4 3.500V16H4Z"/><path d="M8.500 10.800h.01M12 10.800h.01M15.500 10.800h.01"/>',
  weg:'<path d="M7 20c-1-3 1-4.500 5-5.500s6-3 5-5.500-4-2.500-7-3"/><circle cx="7" cy="5" r="1.800"/><path d="M15.500 17.500 18 20l-2.500 2" opacity="0"/>',
  richt:'<path d="M4 20h16" stroke-width="3"/><rect x="9" y="10" width="6" height="4.500" rx="1"/><path d="M3.500 11.500 6 5.500l3 1.300M20.500 11.500 18 5.500l-3 1.300"/>',
  jm:'<circle cx="7.500" cy="7" r="3"/><circle cx="16.500" cy="7" r="3"/><path d="M4.500 20v-7.500h6V20M13.500 17l1.500-4.500h3l1.500 4.500ZM16.500 17v3"/>',
  tipp:'<circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="8.6" stroke-dasharray="3.4 3.35"/>',
  hoch:'<path d="M7 11v9H4v-9h3ZM7 11l4-7.5c1.6 0 2.4 1 2.2 2.4L12.7 9.6h5.1c1.4 0 2.3 1.2 2 2.5l-1.4 6.1c-.2 1.1-1.1 1.8-2.2 1.8H7"/>',
  runter:'<path d="M7 13V4H4v9h3ZM7 13l4 7.5c1.6 0 2.4-1 2.2-2.4l-.5-3.7h5.1c1.4 0 2.3-1.2 2-2.5l-1.4-6.1C18.2 4.7 17.300 4 16.200 4H7"/>',
  zu:'<path d="M6 6l12 12M18 6 6 18"/>',
  da:'<path d="M5 12.500l4.500 4.500L19 7"/>',
  muell:'<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.300 10.500v5.500M13.700 10.500v5.500"/>',
  kamera:'<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4Z"/><circle cx="12" cy="13.200" r="3.400"/>',
  rot:'<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4h-4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  teilen:'<path d="M12 15V4M8 7.500 12 3.500l4 4M6 11H5v9h14v-9h-1"/>',
  stift:'<path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19Z"/>',
  uhr:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  pfeil:'<path d="M9 5l7 7-7 7"/>',
  hut:'<path d="M2.500 9.500 12 5l9.500 4.500L12 14ZM6.500 11.500V16c3.300 2.300 7.700 2.300 11 0v-4.500"/>'
};
const ic=(n,s=22)=>svg(`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`);
/* ===== Daten ===== */
const EPOCHEN=[
  ['Sommer bis Herbst','2026-08-10','2026-10-02'],['Herbst bis Weihnachten','2026-10-19','2026-12-22'],
  ['Weihnachten bis Ostern','2027-01-11','2027-03-19'],['Ostern bis Sommer','2027-04-05','2027-06-25'],
  ['Sommer bis Herbst','2027-08-09','2027-10-01'],['Herbst bis Weihnachten','2027-10-18','2027-12-22'],
  ['Weihnachten bis Ostern','2028-01-10','2028-04-07'],['Ostern bis Sommer','2028-04-24','2028-06-30']];
const ZEITEN=[['08:00','08:45'],['08:45','09:30'],['09:50','10:35'],['10:35','11:20'],['11:35','12:20'],['12:20','13:05'],['13:05','13:50'],['13:50','14:35'],['14:35','15:20'],['15:20','16:05']];
function leereDaten(){return{v:1,classes:[],termine:[],
  rooms:[{id:'r1',name:'Fachraum',typ:'raster'},{id:'r2',name:'Klassenraum',typ:'frei'}],
  plans:{},entwurf:{},lessons:[],notes:[],epochs:EPOCHEN.map((e,i)=>({id:'e'+(i+1),name:e[0],from:e[1],to:e[2]})),finals:{},
  tt:{per:ZEITEN.map(z=>({from:z[0],to:z[1]})),cells:{}},
  set:{flip:false,backup:0,snooze:0,cid:null,rid:null,stift:false,pin:null}};}
let db=leereDaten(),fotos={};
/* Helles oder dunkles Aussehen, zum Beispiel wenn der Raum für den Beamer abgedunkelt ist */
const dunkelMq=matchMedia('(prefers-color-scheme: dark)');
/* Es gibt nur noch den iPad-Stil: durchscheinende Tische und Kacheln auf ruhigem Verlauf, hell oder dunkel */
const GLAS=()=>true,istDunkel=()=>db.set.dunkel==='an'||db.set.dunkel==='auto'&&dunkelMq.matches;
function dunkelSetzen(){const an=istDunkel(),B=document.body,e=$('#start');B.toggleAttribute('data-glas',GLAS());B.toggleAttribute('data-dunkel',an);B.toggleAttribute('data-raster',bodenArt()==='karo');B.dataset.boden=bodenArt();e.dataset.stil='glas';e.dataset.ton=an?'':'hell';const m=document.querySelector('meta[name=theme-color]');if(m)m.content=an?'#1b2c55':'#d9e8f7';}
const S={data:true,mode:'',sel:null,undo:[],sug:null,ziel:null,dirty:false,fest:true};
const Store={idb:null,t:0,
  open(){return new Promise(ok=>{
    let r;const zeit=setTimeout(()=>ok(false),4000),fin=v=>{clearTimeout(zeit);ok(v);};
    try{r=indexedDB.open('sitzplan',1);}catch(e){return fin(false);}
    r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('fotos');};
    r.onsuccess=()=>{Store.idb=r.result;fin(true);};
    r.onerror=()=>fin(false);
  });},
  req(store,mode,fn){return new Promise((ok,no)=>{
    if(!Store.idb)return ok(undefined);
    let q;const t=Store.idb.transaction(store,mode);
    try{q=fn(t.objectStore(store));}catch(e){return no(e);}
    t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error);
  });},
  get:(s,k)=>Store.req(s,'readonly',o=>o.get(k)),
  put:(s,k,v)=>Store.req(s,'readwrite',o=>o.put(v,k)),
  del:(s,k)=>Store.req(s,'readwrite',o=>o.delete(k)),
  async all(s){const k=await Store.req(s,'readonly',o=>o.getAllKeys())||[],v=await Store.req(s,'readonly',o=>o.getAll())||[];return Object.fromEntries(k.map((x,i)=>[x,v[i]]));}
};
function save(){fachAbgleich();{const l=aktiv();if(l&&l.rid===db.set.rid)nbMerken(l);}clearTimeout(Store.t);Store.t=setTimeout(flush,60);S.odZeit=Date.now();odBald();}
async function flush(){
  clearTimeout(Store.t);
  if(S.odZeit&&odAn())odLs.set('zeit',S.odZeit);
  try{await Store.put('kv','db',clone(db));
    const k='kopie:'+today();
    if(S.kopie!==k&&db.classes.length){S.kopie=k;await Store.put('kv',k,clone(db));
      const alle=(await Store.req('kv','readonly',o=>o.getAllKeys())||[]).filter(x=>String(x).startsWith('kopie:')).sort();
      for(const alt of alle.slice(0,-7))await Store.del('kv',alt);}
    S.speicherFehler=false;
  }catch(e){if(!S.speicherFehler){S.speicherFehler=true;toast('Speichern hat nicht geklappt. Bitte jetzt eine Sicherung machen.');}}
}
addEventListener('pagehide',flush);
/* ===== Zugriff ===== */
const cls=(id=db.set.cid)=>db.classes.find(c=>c.id===id);
const room=(id=S.rallg||db.set.rid)=>db.rooms.find(r=>r.id===id);
const stu=(sid,c=cls())=>c&&c.students.find(s=>s.id===sid);
const classOf=sid=>db.classes.find(c=>c.students.some(s=>s.id===sid));
/* Unter „Räume“ ist es der Raum ohne Klasse, sonst der Sitzplan der Klasse in diesem Raum */
const plan=(cid,rid)=>{if(S.rallg&&cid===undefined&&rid===undefined)return grundVon(S.rallg);const k=(cid===undefined?db.set.cid:cid)+'|'+(rid===undefined?db.set.rid:rid);return S.entwurf&&db.entwurf[k]||db.plans[k];};
const deskOf=(sid,p=plan())=>p&&p.desks.find(d=>!d.sonder&&p.seats[d.id]===sid);
const ortVon=sid=>{const s=amSonder(sid),p=plan();if(s!==undefined)return p.desks.find(d=>d.id===s);const w=p&&heuteSitz(p);return p&&w!==p.seats&&p.desks.find(d=>w[d.id]===sid)||deskOf(sid);};
/* Alle Listen gehen nach dem Vornamen, bei gleichen Vornamen entscheidet der Nachname */
const vorSort=(a,b)=>coll.compare(a.vor||a.nach||'',b.vor||b.nach||'')||coll.compare(a.nach||'',b.nach||'');
const sorted=c=>[...c.students].sort(vorSort),nachVor=sorted,idSort=(ids,c=cls())=>{const o=new Map(sorted(c).map((s,i)=>[s.id,i]));return[...ids].sort((a,b)=>(o.get(a)??999)-(o.get(b)??999));};
const ganz=s=>(s.vor+' '+(s.nach||'')).trim();
function kurz(s,c){
  c=c||classOf(s.id)||{students:[]};
  const f=x=>{let q=(x.vor||x.nach||'').trim();if(q.length>12)q=q.split(/\s+/)[0];if(q.length>13&&q.includes('-')){const t=q.split('-');q=t[0]+'-'+t[1].slice(0,1)+'.';}return q;};
  const v=f(s)||'?';
  const gl=c.students.filter(x=>x.id!==s.id&&f(x).toLowerCase()===v.toLowerCase());
  if(gl.length&&s.nach){let n=1;while(n<4&&gl.some(x=>(x.nach||'').slice(0,n).toLowerCase()===s.nach.slice(0,n).toLowerCase()))n++;return v+' '+(/^\d+$/.test(s.nach)?s.nach:s.nach.slice(0,n)+'.');}
  return v;
}
/* ===== Unterricht: Klasse und Fach. Eine Klasse kann mehrere Fächer haben, jedes mit eigenen Räumen, eigenem Feld auf der Startseite, eigenen Stunden und eigener Note.
   Schüler, Fotos, Beziehungen und Notizen gehören zur Klasse und gelten in jedem Fach. c.fx ist die Liste der Fächer {f, r: üblicher Raum, m: von Hand angelegt}, db.set.fach das gerade offene Fach. ===== */
const FKU=Object.entries({Mathe:'m ma mat mathe mathematik',Physik:'ph phy physik',Nawi:'nw naw nawi naturwissenschaft naturwissenschaften',Bio:'bi bio biologie',Chemie:'ch che chemie',Informatik:'if inf info informatik',Deutsch:'d de deu deutsch',Englisch:'e en eng englisch',Französisch:'f fr franz franzoesisch',Geschichte:'ge ges geschichte',GL:'gl gesellschaftslehre',Erdkunde:'ek geo erdkunde geografie geographie',Sport:'s sp spo sport',Musik:'mu mus musik',Kunst:'ku kun bk kunst'}).map(([n,w])=>[n,w.split(' ')]);
const fkArt=f=>{const w=nrm(f);return w&&FKU.find(x=>x[1].includes(w));};
/* „MA“, „Mathe“ und „Mathematik“ sind dasselbe Fach */
const fk=f=>{const a=fkArt(f);return a?nrm(a[0]):nrm(f);},gleichF=(a,b)=>fk(a)===fk(b),fachZeig=f=>{const a=fkArt(f);return a?a[0]:(f||'').trim();};
/* Einträge des Stundenplans in fester Reihenfolge */
const ttVon=c=>{const o=[];for(let d=1;d<7;d++)for(let p=0;p<db.tt.per.length;p++){const z=db.tt.cells[d+'-'+p];if(z&&z.c===c.id)o.push(z);}return o;};
const zFach=(z,c)=>(z.f||c&&c.fach||'').trim();
/* Alle Fächer der Klasse, auch solche von früher, zu denen es noch Stunden gibt */
const faecherAlle=c=>c&&c.fx&&c.fx.length?c.fx.map(x=>x.f):[c&&c.fach||''];
/* Fächer, die gerade unterrichtet werden: laut Stundenplan oder von Hand angelegt. Ohne Stundenplan alle. */
function faecher(c){
  if(!c)return[''];const X=c.fx||[];if(X.length<2)return faecherAlle(c);const T=ttVon(c);if(!T.length)return faecherAlle(c);
  const L=X.filter(x=>x.m||T.some(z=>gleichF(zFach(z,c),x.f))).map(x=>x.f);return L.length?L:faecherAlle(c);
}
const fachVon=z=>{const c=cls(z.c),f=zFach(z,c),F=faecherAlle(c);const g=F.find(x=>gleichF(x,f));return g!==undefined?g:F.length===1?F[0]:f;};
const fachJetzt=(c=cls())=>{const F=faecherAlle(c),g=c&&c.id===db.set.cid?F.find(x=>gleichF(x,db.set.fach)):undefined;return g!==undefined?g:faecher(c)[0];};
/* Gehört die Stunde zu diesem Fach? Solange eine Klasse nur ein Fach hat, gehören alle dazu. */
const stdFach=(l,c,f)=>faecherAlle(c).length<2||l.f!==undefined&&gleichF(l.f,f);
const uName=(c,f=fachJetzt(c))=>c.name+(faecherAlle(c).length>1&&f?' '+fachZeig(f):'');
/* Steht das Fach schon im Namen der Klasse („Nawi 6“), braucht es nicht noch einmal dazustehen */
const fachDazu=(c,f)=>{const t=fachZeig(f);return t&&!nrm(c.name).includes(nrm(t))&&!nrm(c.name).includes(nrm(f))?t:'';};
/* Jedes Fach jeder Klasse ist ein Feld auf der Startseite. Das erste behält den Schlüssel der Klasse, damit es an seinem Platz bleibt. */
const unterrichte=()=>uReihe(unterrichteRoh());
/* Eigene Reihenfolge in db.set.reihe. Was noch nicht drinsteht, kommt ans Ende, ein neues Fach gleich hinter seine Klasse. Farben und Symbole hängen nicht daran. */
function uReihe(L){const R=db.set.reihe||[];if(!R.length)return L;const K=id=>id.split('|')[0],wo=u=>{const n=R.indexOf(u.id);if(n>=0)return n;let m=-1;R.forEach((x,i)=>{if(K(x)===K(u.id))m=i;});return m<0?1e6:m+.5;};return L.map((u,i)=>[wo(u),i,u]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);}
const unterrichteRoh=()=>db.classes.filter(c=>!c.alt).flatMap(c=>{const A=faecherAlle(c);return faecher(c).map(f=>({c,f,id:c.id+(A.findIndex(x=>gleichF(x,f))>0?'|'+fk(f):'')}));});
const uVon=k=>{const[id,g]=k.replace(/^k:/,'').split('|'),c=cls(id);return c&&{c,f:g?faecherAlle(c).find(f=>fk(f)===g)||'':faecherAlle(c)[0]};};
/* Welche Fächer gibt es? Neue kommen aus dem Stundenplan dazu, verschwundene bleiben, solange es Stunden oder Noten dazu gibt. Gerufen beim Öffnen und beim Speichern. */
function fachAbgleich(){
  for(const c of db.classes){
    const T=[];for(const z of ttVon(c)){const f=zFach(z,c);if(!T.some(t=>gleichF(t,f)))T.push(f);}if(!T.length&&!(c.fx||[]).length)T.push((c.fach||'').trim());
    const X=c.fx=c.fx||[];if(!T.length)continue;
    /* bisher ohne Fach oder nur umbenannt */
    const weg=X.filter(x=>!x.m&&!T.some(t=>gleichF(t,x.f))),neu_=T.filter(t=>!X.some(x=>gleichF(x.f,t)));
    if(weg.length===1&&neu_.length===1&&X.length===1&&(!nrm(weg[0].f)||!nrm(neu_[0])||!fkArt(weg[0].f)||!fkArt(neu_[0]))){fachUm(c,weg[0].f,neu_[0]);continue;}
    const da=x=>db.lessons.some(l=>l.cid===c.id&&l.f!==undefined&&gleichF(l.f,x.f))||c.students.some(s=>Object.keys(db.finals).some(k=>k.endsWith('@'+fk(x.f)+'|'+s.id)));
    for(const f of neu_)X.push({f});
    /* Stunden aus der Zeit ohne Fach neu zuordnen */
    if(neu_.length&&weg.some(x=>!nrm(x.f))){for(const l of db.lessons)if(l.cid===c.id&&l.f!==undefined&&!nrm(l.f))delete l.f;c.fx=c.fx.filter(x=>nrm(x.f));fachStunden();}
    for(const x of weg)if(c.fx.includes(x)&&!da(x))c.fx.splice(c.fx.indexOf(x),1);
  }
}
/* Alte Stunden bekommen ihr Fach: bei einem Fach dieses, sonst nach Wochentag und Stunde, sonst nach dem Raum. Was unklar bleibt, fragt die Übersicht. */
function fachStunden(){for(const l of db.lessons){if(l.f!==undefined)continue;const c=cls(l.cid);if(!c||!c.fx||!c.fx.length)continue;if(c.fx.length===1){l.f=c.fx[0].f;continue;}
  const z=l.p>=0&&db.tt.cells[dOf(l.d).getDay()+'-'+l.p];if(z&&z.c===c.id){l.f=fachVon(z);continue;}const R=new Set(ttVon(c).filter(z=>z.r===l.rid).map(z=>fk(fachVon(z))));if(R.size===1)l.f=faecherAlle(c).find(f=>fk(f)===[...R][0]);}}
/* Fach umbenennen oder mit einem anderen zusammenlegen: Stunden, Noten, Räume, Stundenplan und Aussehen gehen mit */
function fachUm(c,alt,neu_){
  const a=fk(alt),n=fk(neu_),x=c.fx.find(q=>fk(q.f)===a),y=c.fx.find(q=>q!==x&&fk(q.f)===n);
  for(const l of db.lessons)if(l.cid===c.id&&(l.f===undefined?c.fx.length===1:fk(l.f)===a))l.f=neu_;
  if(a!==n){for(const s of c.students)for(const k of Object.keys(db.finals))if(k.endsWith('@'+a+'|'+s.id)){const m=k.replace('@'+a+'|','@'+n+'|');if(!db.finals[m])db.finals[m]=db.finals[k];delete db.finals[k];}
    for(const t of['syms','fbs'])if(c[t]&&c[t][a]){c[t][n]=c[t][n]||c[t][a];delete c[t][a];}
    for(const k of Object.keys(c.raeume||{}))if(k.startsWith(a+'|')){c.raeume[n+k.slice(a.length)]=c.raeume[k];delete c.raeume[k];}}
  for(const k in db.tt.cells){const z=db.tt.cells[k];if(z.c===c.id&&fk(zFach(z,c))===a)z.f=neu_;}
  if(c.fach&&fk(c.fach)===a)c.fach=neu_;if(y){if(x.m)y.m=1;y.r=y.r||x.r;c.fx.splice(c.fx.indexOf(x),1);}else if(x)x.f=neu_;if(c.id===db.set.cid&&gleichF(db.set.fach,alt))db.set.fach=neu_;
}
/* „Meine Note“ je Fach. Alte Einträge ohne Fach gelten weiter, bis für das Fach etwas Eigenes eingetragen wird. */
const finK=(ep,sid,f)=>ep.id+(nrm(f)?'@'+fk(f):'')+'|'+sid,finL=(ep,sid,f)=>{const v=db.finals[finK(ep,sid,f)];return v!==undefined?v:db.finals[ep.id+'|'+sid]||'';};
/* Umschalter für Fenster, die Noten zeigen */
const fachWahl=(c,f,fn)=>{const A=faecherAlle(c);return A.length<2?null:h('div',{class:'seg fachw',role:'group','aria-label':'Fach'},A.map(x=>h('button',{class:'btn small','aria-pressed':String(gleichF(x,f)),on:{click:()=>fn(x)}},fachZeig(x)||'ohne Fach')));};
/* ----- Fächer und Räume einer Klasse ----- */
function fachTeil(c){
  const X=c.fx||[],T=ttVon(c),um=async(x,v)=>{v=v.trim();if(!v||v===x.f)return neu();const y=X.find(q=>q!==x&&gleichF(q.f,v));if(y&&!await frage('Mit „'+fachZeig(y.f)+'“ zusammenlegen?','Alle Stunden und Noten von „'+(fachZeig(x.f)||'ohne Fach')+'“ zählen dann zu „'+fachZeig(y.f)+'“. Das lässt sich nicht rückgängig machen.','Zusammenlegen','Abbrechen'))return neu();fachUm(c,x.f,v);save();neu();render();};
  return[h('h3',{},'Fächer und Räume'),h('p',{class:'leise',style:'margin:-4px 0 8px'},'Jedes Fach hat ein eigenes Feld in der Übersicht, eigene Stunden und eine eigene Note. Die Schüler sind in allen Fächern dieselben.'),
    X.map(x=>{const imPlan=T.filter(z=>gleichF(zFach(z,c),x.f)),R=[...new Set(imPlan.map(z=>(room(z.r)||{}).name).filter(Boolean))],n=db.lessons.filter(l=>l.cid===c.id&&stdFach(l,c,x.f)).length;return h('div',{class:'li fachz'},h('button',{class:'x fsym','aria-label':'Symbol und Farbe von '+(fachZeig(x.f)||c.name),style:'background:'+klFarbe(c.id,x.f),on:{click:()=>mKlKachel(c,x.f)}},symBild(klSym(c,x.f))),
      h('div',{class:'g'},h('input',{type:'text',lang:'de',value:x.f,placeholder:'Fach, z. B. Mathe','aria-label':'Fach',on:{change:e=>um(x,e.target.value)}}),h('small',{},[imPlan.length?'Stundenplan: '+mehr(imPlan.length,'Stunde','Stunden')+' pro Woche'+(R.length?' in '+R.join(' und '):''):'nicht im Stundenplan',n?n+' gehalten':''].filter(Boolean).join(', '))),
      imPlan.length&&R.length?null:h('label',{class:'f'},'Raum',raumWahl(x.r||c.raum||db.rooms[0].id,v=>{x.r=v;save();render();neu();})),
      h('button',{class:'btn small',on:{click:()=>{alleZu();if(S.start)startZu();waehle(c.id,null,true,x.f);}}},'Öffnen'),
      X.length>1&&!imPlan.length?h('button',{class:'x','aria-label':'Fach '+fachZeig(x.f)+' entfernen',on:{click:async()=>{if(n&&!await frage('Fach „'+fachZeig(x.f)+'“ entfernen?',mehr(n,'Stunde','Stunden')+' mit allen Zeichen gehen mit. Alles bleibt 30 Tage im Papierkorb. Soll es zu einem anderen Fach zählen, gib ihm oben dessen Namen.','Löschen','Abbrechen',true))return;const weg_=inKorb('Fach',c.name+' '+(fachZeig(x.f)||'ohne Fach'),()=>{db.lessons=db.lessons.filter(l=>l.cid!==c.id||!(l.f!==undefined&&gleichF(l.f,x.f)));for(const s of c.students)for(const k of Object.keys(db.finals))if(k.endsWith('@'+fk(x.f)+'|'+s.id))delete db.finals[k];c.fx=X.filter(q=>q!==x);},{wo:c.name,cid:c.id});if(c.id===db.set.cid)db.set.fach=faecher(c)[0];save();neu();render();korbToast(weg_);}}},ic('muell',20)):null);}),
    h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'btn',on:{click:()=>mFachNeu(c)}},ic('plus',20),'Fach dazu'))];
}
function mFachNeu(c){
  let f='',r=c.raum&&room(c.raum)?c.raum:db.rooms[0].id;const std=new Set();fenster(c.name+': neues Fach',()=>{const i=h('input',{type:'text',lang:'de',value:f,placeholder:'Zum Beispiel: Nawi','aria-label':'Fach'}),los=()=>{f=i.value.trim();if(!f)return i.focus();if((c.fx||[]).some(x=>gleichF(x.f,f)))return toast('Dieses Fach hat die '+c.name+' schon');
      /* Bisher ohne Fach? Dann erst fragen, wie das bisherige heißt */
      c.fx=c.fx||[];c.fx.push({f,r,m:1});for(const k of std)db.tt.cells[k]={c:c.id,r,f};S.auto=null;fachStunden();save();MODS.length=0;malFenster();const ohne=c.fx.find(x=>!nrm(x.f));if(S.start)startZu();waehle(c.id,r,true,f);toast(uName(c,f)+' hat jetzt ein eigenes Feld in der Übersicht'+(ohne?'. Gib dem bisherigen Fach unter Menü, „Schüler“ noch einen Namen':''));};
    i.addEventListener('input',()=>{f=i.value;});i.addEventListener('keydown',e=>{if(e.key==='Enter')los();});
    return[h('p',{},'Die Schüler der '+c.name+' sind gleich dabei, mit Fotos und Beziehungen. Plus, Minus und Noten fangen für das neue Fach bei null an.'),h('div',{style:'display:grid;gap:12px;margin-bottom:16px'},h('label',{class:'f'},'Fach',i),h('label',{class:'f'},'Raum',raumWahl(r,v=>{r=v;}))),h('h3',{},'Wann ist der Unterricht?'),stdGitter(k=>std.has(k),k=>{if(std.has(k))std.delete(k);else std.add(k);neu();},()=>f||'neu'),h('div',{class:'row',style:'margin-top:16px'},h('button',{class:'btn strong',on:{click:los}},'Anlegen'),h('button',{class:'btn',on:{click:zu}},'Abbrechen'))];},{w:600});
}
/* Zwei Fächer der Klasse im selben Raum teilen sich den Sitzplan. Ein eigener Plan heißt: der Raum wird für dieses Fach kopiert. */
function eigenerPlan(c,f,rid){
  const a=room(rid),b={...clone(a),id:uid(),name:a.name+' '+fachZeig(f)};db.rooms.splice(db.rooms.indexOf(a)+1,0,b);const p=db.plans[c.id+'|'+rid];if(p)db.plans[c.id+'|'+b.id]=clone(p);if(ohneIn(c,rid).length)c.ohne[b.id]=[...ohneIn(c,rid)];
  for(const k in db.tt.cells){const z=db.tt.cells[k];if(z.c===c.id&&z.r===rid&&gleichF(fachVon(z),f))z.r=b.id;}for(const x of c.fx)if(x.r===rid&&gleichF(x.f,f))x.r=b.id;
  c.raeume={...c.raeume,[fk(f)+'|'+b.id]:true,[fk(f)+'|'+rid]:false};for(const x of c.fx)if(!gleichF(x.f,f))c.raeume[fk(x.f)+'|'+b.id]=false;save();waehle(c.id,b.id,true,f);return b;
}
/* Wer ein Fach nicht mitmacht, fehlt in allen Räumen dieses Fachs. Räume, die sich zwei Fächer teilen, bleiben außen vor, außer man steht gerade darin. */
const fachStatt=(c,rid=db.set.rid)=>faecherAlle(c).length>1&&raumDabei(c,room(rid));
const dabeiRaeume=(c,rid=db.set.rid)=>{const f=fachJetzt(c);return[rid,...(fachStatt(c,rid)?raeumeEigen(c,f).filter(x=>x.id!==rid&&!faecher(c).some(g=>!gleichF(g,f)&&raumDabei(c,x,g))).map(x=>x.id):[])];};
/* Epochen: die Ferien nach einer Epoche zählen noch zu ihr */
const eps=()=>[...db.epochs].sort((a,b)=>a.from<b.from?-1:1);
function epochAt(iso){const l=eps();let e=l[0];for(const x of l)if(x.from<=iso)e=x;return e;}
const curEpoch=()=>epochAt(today());
/* Wer in einem Raum nie dabei ist, steht je Klasse und Raum in c.ohne. raumKl(c) ist die Klasse so, wie sie in diesem Raum sitzt: für Vorschläge, Zählungen und „noch ohne Platz“. Noten, Beziehungen und die anderen Räume bleiben davon unberührt. */
const ohneIn=(c,rid=db.set.rid)=>{const l=c&&c.ohne&&c.ohne[rid];return l&&l.length?l.filter(s=>c.students.some(x=>x.id===s)):[];};
function raumKl(c=cls(),rid=db.set.rid){
  const o=c?ohneIn(c,rid):[];if(!o.length)return c;const w=new Set(o),ok=s=>!w.has(s),zwei=r=>ok(r.a)&&ok(r.b);
  return{...c,students:c.students.filter(s=>ok(s.id)),rels:(c.rels||[]).filter(zwei),wuensche:(c.wuensche||[]).filter(zwei),gruppen:(c.gruppen||[]).map(g=>({...g,m:g.m.filter(ok)})).filter(g=>g.m.length)};
}
/* In dieser Stunde nicht da: gefehlt oder in diesem Raum gar nicht dabei */
const wegIn=(l,sid)=>l.abs.includes(sid)||!!l.ohne&&l.ohne.includes(sid);
/* Niemand sitzt, wo er nicht dabei ist, auch nicht nach „Zurück“ oder einem früheren Plan */
function ohneRaus(){const o=ohneIn(cls()),p=plan();if(!o.length||!p)return;for(const d in p.seats)if(o.includes(p.seats[d]))delete p.seats[d];}
const lessonsOf=(cid,ep,f)=>db.lessons.filter(l=>l.cid===cid&&(f===undefined||stdFach(l,cls(cid),f))&&(!ep||(epochAt(l.d)||{}).id===ep.id)).sort((a,b)=>a.start-b.start);
/* Mitarbeit: Plus zählt +1, Minus und fehlende Hausaufgabe je −1, Kreis 0. Verhalten läuft getrennt. */
function stats(cid,ep,f){
  const c=cls(cid),m={};if(f===undefined)f=fachJetzt(c);
  for(const s of c.students)m[s.id]={p:0,m:0,o:0,h:0,u:0,d:0,z:0,fehl:0,pts:0,net:0};
  const ls=lessonsOf(cid,ep,f);
  for(const l of ls){
    for(const e of l.ev){const x=m[e.s];if(x)x[{'+':'p','-':'m','o':'o','H':'h'}[e.k]||e.k]++;}
    for(const a of l.abs)if(m[a])m[a].fehl++;
  }
  for(const k in m){const x=m[k];x.pts=x.p-x.m-x.h;x.net=x.u-x.d;x.std=ls.length;}
  return m;
}
/* Notenvorschlag: beste Punktzahl der Klasse = 1, der tiefste Stand (höchstens 0) = 6, dazwischen gleichmäßig */
function noten(st){
  const v=Object.values(st).map(x=>x.pts),hi=Math.max(0,...v),lo=Math.min(0,...v),out={};
  for(const k in st)out[k]=hi>0?6-5*(st[k].pts-lo)/(hi-lo):null;
  return out;
}
const kNote=n=>n===null||n===undefined?'–':n.toFixed(1).replace('.',',');
const GRUEN=['#d9f5df','#bdecc8','#98e0ab','#71d48c','#4fc571'],ROT=['#ffe6c4','#ffcb8a','#ffab66','#ff8c6a','#ff7461'];
const GRUENG=['#b4ecc3','#8be0a2','#62d481','#3cc664','#1fb14c'],ROTG=['#ffdca6','#ffbf70','#ff9f4a','#ff7f58','#ff6152'];
const farbe=net=>GLAS()?net>0?GRUENG[clamp(net,1,5)-1]:net<0?ROTG[clamp(-net,1,5)-1]:'':net>0?GRUEN[clamp(net,1,5)-1]:net<0?ROT[clamp(-net,1,5)-1]:'';
/* ===== Stunden ===== */
/* Eine Stunde läuft bis zum Ende laut Stundenplan (Doppelstunden zählen als eine), sonst höchstens 110 Minuten */
function bis(l){
  const t=dOf(l.d).getDay(),da=p=>{const z=db.tt.cells[t+'-'+p];return z&&z.c===l.cid&&(l.f===undefined||gleichF(fachVon(z),l.f));};
  if(!(l.p>=0&&da(l.p)))return l.start+110*6e4;
  let p=l.p;while(da(p+1))p++;const d=dOf(l.d);d.setHours(0,min(db.tt.per[p].to)+10,0,0);return+d;
}
/* Läuft gerade eine Stunde? Bei der offenen Klasse nur im offenen Fach, f=null fragt nach irgendeinem */
const aktiv=(cid=db.set.cid,f=cid===db.set.cid&&cls(cid)?fachJetzt():null)=>db.lessons.find(l=>l.cid===cid&&!l.end&&l.d===today()&&(f===null||stdFach(l,cls(cid),f))&&+now()<bis(l));
const min=t=>{const[a,b]=t.split(':');return a*60+ +b;};
function jetztStunde(vor=0){const d=now(),m=d.getHours()*60+d.getMinutes()+vor;return db.tt.per.findIndex(p=>p.from&&p.to&&m>=min(p.from)&&m<min(p.to));}
function startLesson(){
  const t=+now(),neuE=entwurfStunde();if(neuE)S.neuSagen=true;
  /* Saß die Klasse schon einmal so, ist der alte Platz für „Umzug zeigen“ nicht mehr interessant */
  {const p=db.plans[db.set.cid+'|'+db.set.rid];if(p&&p.ub&&db.lessons.some(l=>l.cid===db.set.cid&&l.rid===db.set.rid&&l.start>p.ub.z))delete p.ub;}
  for(const l of db.lessons)if(!l.end)l.end=l.ev.length?Math.max(...l.ev.map(e=>e.t)):l.start;
  const l={id:uid(),cid:db.set.cid,rid:db.set.rid,f:fachJetzt(),d:today(),p:jetztStunde(5),start:t,end:null,ev:[],abs:[],note:''};{const o=ohneIn(cls());if(o.length)l.ohne=o;}
  db.lessons.push(l);standMerken();nbMerken(l);save();return l;
}
const lName=l=>l.p>=0?(l.p+1)+'. Stunde':new Date(l.start).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr';
/* ===== Rückgängig ===== */
function undoPush(label,fn){S.undo.push({label,fn});if(S.undo.length>60)S.undo.shift();}
/* merkt sich Sitzplan und Raum (Pult, Wände, Maße) */
/* Wo saß wer, bevor umgebaut wurde? Bleibt über alle Zwischenschritte und Entwürfe stehen, bis der Umzug gezeigt oder eine Stunde so gehalten wurde */
const sitzOrte=p=>{const o={};for(const d of fest(p))if(p.seats[d.id])o[p.seats[d.id]]={x:Math.round(d.x),y:Math.round(d.y),id:d.id};return o;};
function umzugBasis(p){if(!p||istEntwurf(p))return;const t=+now();if(!p.ub||p.ub.g){const o=sitzOrte(p);if(!Object.keys(o).length)return;p.ub={o,t};}p.ub.z=t;}
function undoPlan(label,p=plan()){
  if(S.rallg){grundFest();const r=room(),ra=JSON.stringify(r);return undoPush(label,()=>{const q=JSON.parse(ra);for(const x in r)delete r[x];Object.assign(r,q);});}
  umzugBasis(p);const T=Object.values(db.entwurf).includes(p)?'entwurf':'plans',k=Object.keys(db[T]).find(x=>db[T][x]===p),alt=JSON.stringify({...p,hist:undefined}),r=room(k.split('|')[1]),ra=JSON.stringify(r);
  undoPush(label,()=>{const v=db[T][k]||{},ab=v.ab;db[T][k]=JSON.parse(alt);db[T][k].hist=v.hist||[];if(T==='entwurf'&&ab!==undefined)db[T][k].ab=ab;const q=JSON.parse(ra);for(const x in r)delete r[x];Object.assign(r,q);});}
function undo(){
  /* Im offenen Vorschlag nimmt „Zurück“ erst die eigenen Änderungen daran zurück */
  if(S.sug&&S.sug.weg&&S.sug.weg.length){Object.assign(S.sug,S.sug.weg.pop(),{wer:null,setz:false});render();return toast('Rückgängig gemacht');}
  const u=S.undo.pop();if(!u)return;u.fn();S.ziel=null;S.sug=null;S.aus=null;S.grund=null;if(S.mehrG&&S.mehr){S.mehrV=null;S.mehrOrt=null;}else S.mehr=null;if(S.umz&&!umzugJetzt())S.mode='',S.umz=null;save();render();toast(S.data?'Rückgängig: '+u.label:'Rückgängig gemacht');}
const NAMEN={'+':'Plus','-':'Minus','o':'Kreis','H':'Hausaufgabe fehlt','u':'Daumen hoch','d':'Daumen runter'};
/* Eine Stunde beginnt nur, wenn sie ausdrücklich gestartet wird. Wer vorher etwas einträgt, wird gefragt. */
function ohneStunde(dann){toastKnopf('Es läuft noch keine Stunde.','Stunde starten',()=>{stundeStarten();dann();});}
function stundeStarten(cid,rid,f){
  if(cid&&(cid!==db.set.cid||rid&&rid!==db.set.rid||f!==undefined&&!gleichF(f,fachJetzt()))){waehle(cid,rid&&room(rid)?rid:null,false,f);S.auto=autoKey();}
  S.neuSagen=false;if(imPlanen()&&!S.entwurf)setMode('');startLesson();render();renderBann();toast('Stunde gestartet, '+dKurz(today())+(S.neuSagen?' Ab jetzt gilt die neue Sitzordnung.':''));
}
/* Was steht laut Stundenplan gerade an? Nur, wenn diese Stunde noch nicht gestartet wurde */
function planStunde(){
  const p=jetztStunde(5);if(p<0)return null;const z=db.tt.cells[now().getDay()+'-'+p];if(!z||!cls(z.c)||aktiv(z.c,fachVon(z))||db.lessons.some(l=>l.cid===z.c&&l.d===today()&&l.p===p))return null;
  return{...z,p,f:fachVon(z)};
}
const imEntwurf=()=>S.entwurf&&(toast('Im Entwurf wird nichts eingetragen. Tipp oben auf „Schließen“.'),true);
function addEv(sid,k){
  if(imEntwurf())return;
  const l=aktiv();if(!l)return ohneStunde(()=>addEv(sid,k));
  const s=stu(sid);
  if(k==='H'&&l.ev.some(e=>e.s===sid&&e.k==='H')){toast(S.data?'Bei '+kurz(s)+' steht heute schon ein H':'Schon eingetragen');return;}
  const e={id:uid(),s:sid,k,t:+now()},war=l.abs.includes(sid);
  l.ev.push(e);if(war)l.abs=l.abs.filter(x=>x!==sid);
  undoPush(NAMEN[k]+' für '+kurz(s),()=>{l.ev=l.ev.filter(x=>x.id!==e.id);if(war)l.abs.push(sid);});
  save();render();
  toast((markenAn()?NAMEN[k]+' für '+kurz(s)+(war?', ist also doch da':''):'Eingetragen'),true);
}
/* Liste „Ohne Hausaufgabe“: ein Tipp trägt das H ein, noch ein Tipp nimmt es zurück */
const hatH=(sid,l=aktiv())=>!!l&&l.ev.some(e=>e.s===sid&&e.k==='H');
function toggleHA(sid){
  if(imEntwurf())return;const l=aktiv();if(!l)return ohneStunde(()=>toggleHA(sid));const s=stu(sid);if(l.abs.includes(sid))return toast(kurz(s)+' fehlt heute');
  const da=l.ev.filter(e=>e.s===sid&&e.k==='H');
  if(da.length){l.ev=l.ev.filter(e=>!da.includes(e));undoPush('H für '+kurz(s)+' entfernt',()=>{l.ev=[...l.ev,...da];});}
  else{const e={id:uid(),s:sid,k:'H',t:+now()};l.ev.push(e);undoPush('H für '+kurz(s),()=>{l.ev=l.ev.filter(x=>x.id!==e.id);});}
  save();render();if(!S.data)toast(da.length?'Zurückgenommen':'Eingetragen');
}
function toggleAbs(sid,leise){
  if(imEntwurf())return;
  const l=aktiv();if(!l)return ohneStunde(()=>toggleAbs(sid,leise));
  const da=l.abs.includes(sid),s=stu(sid);
  l.abs=da?l.abs.filter(x=>x!==sid):[...l.abs,sid];
  if(da&&l.heute&&!Object.values(l.heute).includes(sid)){const d=deskOf(sid);if(d&&!l.heute[d.id])l.heute[d.id]=sid;else{const p=plan(),f=p&&p.desks.find(x=>!x.sonder&&!l.heute[x.id]&&!istZu(x,p));if(f)l.heute[f.id]=sid;}}
  undoPush(kurz(s)+(da?' wieder da':' fehlt'),()=>{l.abs=da?[...l.abs,sid]:l.abs.filter(x=>x!==sid);});
  save();render();if(!leise)toast(kurz(s)+(da?' ist da':' fehlt heute'),true);
}
let toastT=0;
function toast(text,mitUndo){
  const t=$('#toast');(S.start?document.body:$('#stage')).append(t);t.replaceChildren(h('span',{},text));
  if(mitUndo)t.append(h('button',{on:{click:()=>undo()}},'Rückgängig'));
  t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,mitUndo?3200:3600);
}
/* ===== Fenster ===== */
const MODS=[];
function fenster(titel,bau,o={}){
  const m={titel,bau,o};MODS.push(m);malFenster();if(!o.still)fensterAuf();return m;
}
/* Zurück zur Übersicht steht überall oben links */
const hausKn=(fn,t='Übersicht',i='haus')=>h('button',{class:'hausb','aria-label':t==='Übersicht'?'Zurück zur Übersicht':t,on:{click:fn}},ic(i,22),h('span',{},t));
function malFenster(){
  const r=$('#mods'),alt=r.querySelector('.bd'),oben=MODS[MODS.length-1],y=alt&&S.fTop===oben?alt.scrollTop:0;r.replaceChildren();
  if(!oben){if(S.start&&alt)malStart();return;}S.fTop=oben;
  const bd=h('div',{class:'bd'},oben.bau()),titel=typeof oben.titel==='function'?oben.titel():oben.titel;
  const box=h('div',{class:'mod'+(oben.o.voll?' voll':'')+(oben.o.karte?' ukarte':''),role:'dialog','aria-modal':'true','aria-label':titel,style:'--w:'+(oben.o.w||820)+'px'},
    h('header',{class:oben.o.haus?'mithaus':null},oben.o.haus?hausKn(zu):null,oben.o.kopf?oben.o.kopf():h('h2',{},titel),oben.o.haus?h('i',{}):h('button',{class:'x','aria-label':'Schließen',on:{click:zu}},ic('zu',22))),bd);
  r.append(h('div',{class:'veil'+(oben.o.karte?' klar':''),on:{pointerdown:e=>{if(e.target.classList.contains('veil')&&!oben.o.fest)zu();}}},box));if(oben.o.ort)oben.o.ort(box);bd.scrollTop=y;
}
function zu(){const m=MODS.pop();if(m&&m.o.vor)m.o.vor();malFenster();if(m&&m.o.zu)m.o.zu();if(!MODS.length)render();}
function alleZu(){gZurueck(true);MODS.length=0;S.karte=null;malFenster();render();}
function neu(){if(MODS.length)malFenster();}
function frage(titel,text,ja,nein='Abbrechen',warn){
  return new Promise(ok=>{let a=null;fenster(titel,()=>[h('p',{},text),h('div',{class:'row'},h('button',{class:'btn '+(warn?'warn':'strong'),on:{click:()=>{a=true;zu();}}},ja),h('button',{class:'btn',on:{click:()=>{a=false;zu();}}},nein))],{w:520,zu:()=>ok(a)});});
}
const hinweis=(t,x)=>fenster(t,()=>[h('p',{},x),h('button',{class:'btn strong',on:{click:zu}},'Gut')],{w:460});
const feld=(label,typ,wert,fn,o={})=>h('label',{class:'f',style:o.style},label,h('input',{type:typ,value:wert,placeholder:o.ph,on:{change:e=>fn(e.target.value)}}));
const auswahl=(liste,wert,fn,label)=>{const s=h('select',{'aria-label':label,on:{change:e=>fn(e.target.value)}},liste.map(([v,t])=>h('option',{value:v},t)));s.value=wert;return s;};
const bigBtn=(icon,t,fn,k='')=>h('button',{class:'btn '+k,on:{click:fn}},ic(icon,22),h('span',{},t));
function zeigenZu(){if(!S.zeigen)return;S.data=S.zeigen.data;S.zeigen=null;delete document.body.dataset.zeigen;const e=$('#zeig');if(e)e.remove();zoomWeg();render();}
/* ===== Papierkorb: Was gelöscht wird, bleibt 30 Tage zurückholbar. Gemerkt wird nur, was dabei verschwunden ist. Er liegt auf diesem Gerät und kommt nicht in die Sicherung. ===== */
const KORB_TAGE=30,istO=x=>!!x&&typeof x==='object',korbId=x=>istO(x)?x.id!==undefined?'#'+x.id:typeof x.t==='number'?'t'+x.t+(x.s&&!istO(x.s)?x.s:''):x.s!==undefined&&!istO(x.s)&&x.a===undefined?'s'+x.s:JSON.stringify(x):'='+x;
/* Was hatte a, das b nicht mehr hat? f: fehlende Listeneinträge, n: fehlende Felder, w: geänderte Werte, r: weiter innen */
function korbDiff(a,b){
  if(a===b||!istO(a)||!istO(b)||Array.isArray(a)!==Array.isArray(b))return;const r={};
  if(Array.isArray(a)){const B=new Map(),f=[];for(const x of b){const k=korbId(x);B.set(k,[...(B.get(k)||[]),x]);}a.forEach((x,i)=>{const k=korbId(x),q=B.get(k);if(q&&q.length){const y=q.shift();if(istO(x)){const d=korbDiff(x,y);if(d)r[k]=d;}}else f.push([i,x]);});return f.length||Object.keys(r).length?{f,r}:undefined;}
  const n={},w={};for(const k in a){if(a[k]===undefined)continue;if(!(k in b)||b[k]===undefined)n[k]=a[k];else if(istO(a[k])&&istO(b[k])){const d=korbDiff(a[k],b[k]);if(d)r[k]=d;}else if(a[k]!==b[k])w[k]=[a[k],b[k]];}
  return Object.keys(n).length||Object.keys(w).length||Object.keys(r).length?{n,w,r}:undefined;
}
/* Wieder einsetzen, ohne Neueres zu überschreiben. Ein Platz, auf dem inzwischen jemand sitzt, bleibt so. */
function korbRein(b,d,name){
  if(!d||!istO(b))return;
  if(Array.isArray(b)){for(const k in d.r||{}){const x=b.find(q=>korbId(q)===k);if(x)korbRein(x,d.r[k]);}for(const[i,x]of d.f||[])if(!b.some(q=>korbId(q)===korbId(x)))b.splice(Math.min(i,b.length),0,clone(x));return;}
  for(const k in d.w||{})if(b[k]===d.w[k][1])b[k]=istO(d.w[k][0])?clone(d.w[k][0]):d.w[k][0];
  for(const k in d.n||{})if(!(k in b)||b[k]===undefined){if((name==='seats'||name==='heute')&&Object.values(b).includes(d.n[k]))continue;b[k]=istO(d.n[k])?clone(d.n[k]):d.n[k];}
  for(const k in d.r||{})if(istO(b[k]))korbRein(b[k],d.r[k],k);
}
const korbSichern=()=>Store.put('kv','korb',S.korb||[]).catch(()=>toast('Der Papierkorb konnte nicht gespeichert werden.'));
/* tu() löscht, danach liegt es im Papierkorb. sids: Schüler, deren Fotos mitgehen */
function inKorb(art,name,tu,{sids=[],wo='',cid}={}){
  const{set,...rest}=db,vor=clone(rest),bilder={};for(const s of sids)if(fotos[s])bilder[s]=fotos[s];tu();const{set:_,...nach}=db,d=korbDiff(vor,nach);if(!d){save();return null;}
  const x={id:uid(),t:+now(),art,name,wo,cid,d,...(Object.keys(bilder).length?{bilder}:{})};S.korb=[x,...(S.korb||[])].slice(0,200);korbSichern();undoPush('Löschen',()=>korbHolen(x.id,true));save();return x;
}
const korbToast=x=>{if(x)toast('„'+x.name+'“ liegt im Papierkorb',true);};
function korbHolen(id,leise){
  const x=(S.korb||[]).find(q=>q.id===id);if(!x)return false;
  /* Gehört es zu etwas, das selbst im Papierkorb liegt? */
  if(x.cid&&x.art!=='Klasse'&&!cls(x.cid)){toast('Hol zuerst die Klasse'+(x.wo?' '+x.wo:'')+' zurück');return false;}
  if(x.leer){if(!leerZurueck(x))return false;}else if(x.bild){S.sf=[...(S.sf||[]),x.bild];fotosMerken();}else korbRein(db,x.d);for(const s in x.bilder||{}){fotos[s]=x.bilder[s];Store.put('fotos',s,x.bilder[s]);}
  S.korb=S.korb.filter(q=>q!==x);korbSichern();for(const c of db.classes)gruppenSync(c);save();if(S.start&&!MODS.length)malStart();if(!leise){render();toast('„'+x.name+'“ ist wieder da');}return true;
}
function mKorb(cid){
  let nur=cid&&(S.korb||[]).some(x=>x.cid===cid)?cid:null;const BILD={Klasse:'jm',Schüler:'gruppe',Raum:'tisch',Fach:'hut',Stunde:'uhr',Notiz:'stift',Aufgabe:'da',Termin:'liste',Foto:'kamera',Vorlage:'stapel',Epoche:'uhr',Gruppe:'gruppe',Kürzel:'foerder',Sitzplan:'tisch'};
  fenster('Papierkorb',()=>{const A=S.korb||[],L=A.filter(x=>!nur||x.cid===nur),tage=x=>Math.max(1,KORB_TAGE-Math.floor((+now()-x.t)/864e5));return[
    h('p',{},A.length?'Hier liegt, was du gelöscht hast. Nach '+KORB_TAGE+' Tagen verschwindet es endgültig.':'Der Papierkorb ist leer. Was du löschst, bleibt hier '+KORB_TAGE+' Tage lang zurückholbar.'),
    cid&&cls(cid)&&A.some(x=>x.cid===cid)&&A.some(x=>x.cid!==cid)?h('div',{class:'seg',role:'group','aria-label':'Auswahl',style:'margin-bottom:10px'},[[cid,'Nur '+cls(cid).name],[null,'Alles']].map(([w,t])=>h('button',{class:'btn small','aria-pressed':String(nur===w),on:{click:()=>{nur=w;neu();}}},t))):null,
    L.map(x=>h('div',{class:'li'},ic(BILD[x.art]||'muell',22),h('div',{class:'g'},h('b',{},x.name),h('small',{},[x.art,x.wo,'gelöscht '+(isoOf(new Date(x.t))===today()?'heute':'am '+dKurz(isoOf(new Date(x.t)))),'noch '+mehr(tage(x),'Tag','Tage')].filter(Boolean).join(', '))),
      h('button',{class:'btn small strong',on:{click:()=>{if(korbHolen(x.id))neu();}}},ic('zurueck',18),'Zurückholen'),h('button',{class:'x','aria-label':x.name+' endgültig löschen',on:{click:async()=>{if(!await frage('„'+x.name+'“ endgültig löschen?','Danach lässt es sich nicht mehr zurückholen.','Endgültig löschen','Abbrechen',true))return;S.korb=S.korb.filter(q=>q!==x);korbSichern();neu();}}},ic('muell',20)))),
    h('div',{class:'row',style:'margin-top:16px'},h('button',{class:'btn strong',on:{click:zu}},'Fertig'),A.length?h('button',{class:'btn warn',on:{click:async()=>{if(!await frage('Papierkorb leeren?',mehr(A.length,'Eintrag wird','Einträge werden')+' endgültig gelöscht.','Leeren','Abbrechen',true))return;S.korb=[];korbSichern();neu();}}},'Papierkorb leeren'):null),
    A.length?h('p',{class:'leise',style:'margin-top:14px'},'Der Papierkorb liegt nur auf diesem Gerät und kommt nicht in die Sicherung. Müssen Daten eines Schülers wirklich weg, lösch sie auch hier endgültig.'):null];},{w:680,zu:()=>{if(S.start&&!MODS.length)malStart();}});
}
/* ----- Menü, Info ----- */
function mMenue(){
  fenster('Menü',()=>{const c=cls(),teil=(t,...k)=>[h('h3',{},t),h('div',{class:'menue'},k)];return[
    c?teil('Klasse '+uName(c),bigBtn('jm','Schüler',()=>mKlasse(c.id)),bigBtn('liste','Noten und Protokoll',()=>mUebersicht('noten')),bigBtn('teilen','Drucken',mDrucken)):h('div',{class:'menue'},bigBtn('plus','Klasse anlegen',neueKlasse,'strong')),
    teil('Zeiten',bigBtn('uhr','Stundenplan und Epochen',()=>mStundenplan()),db.classes.some(k=>k.alt)?bigBtn('stapel','Frühere Klassen',mAlte):null),
    teil('App',bigBtn('ablage','Importieren',mImport),bigBtn('wolke','OneDrive',mOneDrive),bigBtn('teilen','Sicherung',mSicherung),bigBtn('muell','Papierkorb'+((S.korb||[]).length?' ('+S.korb.length+')':''),()=>mKorb()),bigBtn('auge','Einstellungen',mAussehen),bigBtn('info','So geht’s',mInfo)),
    h('p',{class:'leise',style:'margin-top:22px'},db.set.backup?'Letzte Sicherung: '+dLang(isoOf(new Date(db.set.backup)))+'. ':'Noch keine Sicherung gemacht. ','Version '+VERSION)];},{w:760});
}
function mAussehen(){
  fenster('Einstellungen',()=>{const r=room();return[h('h3',{style:'margin-top:0'},'Hell oder dunkel'),h('div',{class:'row'},[['','Hell'],['an','Dunkel'],['auto','Wie das iPad']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String((db.set.dunkel||'')===k),on:{click:()=>{db.set.dunkel=k;save();render();neu();}}},t))),
    h('h3',{},'Womit wird gezeichnet?'),h('div',{class:'row'},h('button',{class:'btn small','aria-pressed':String(!db.set.stift),on:{click:()=>{db.set.stift=false;save();neu();}}},'Finger und Stift'),h('button',{class:'btn small','aria-pressed':String(!!db.set.stift),on:{click:()=>{db.set.stift=true;save();neu();}}},'Nur mit dem Stift')),
    h('p',{class:'leise',style:'margin-top:8px'},db.set.stift?'Der Finger tippt, schiebt und zoomt nur noch.':'Zum Zoomen zwei Finger nehmen.'),
    h('h3',{},'Beim Öffnen der App'),h('div',{class:'row'},[[true,'Übersicht'],['dash','Dashboard'],[false,'Sitzplan']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String((db.set.start===undefined||db.set.start===null?true:db.set.start)===k),on:{click:()=>{db.set.start=k;save();neu();}}},t))),h('p',{class:'leise',style:'margin-top:8px'},'Läuft gerade eine Stunde, öffnet sich immer gleich ihr Sitzplan.'),
    h('h3',{},'Plus und Minus am Platz'),h('div',{class:'row'},[[true,'Immer zeigen'],[false,'Nur, wenn „Daten“ an ist']].map(([k,t])=>h('button',{class:'btn small','aria-pressed':String((db.set.marken!==false)===k),on:{click:()=>{db.set.marken=k;save();render();neu();}}},t))),h('p',{class:'leise',style:'margin-top:8px'},'Die Zeichen bleiben die ganze Stunde stehen, mindestens anderthalb Stunden.'),
    h('h3',{},'Klassen in der Übersicht'),h('div',{class:'row'},h('button',{class:'btn small',on:{click:mBuendel}},{fach:'Nach Fach gebündelt',stufe:'Nach Stufe gebündelt',eigen:'Eigene Bündel'}[db.set.buendel]||'Einzeln',', ändern')),
    h('h3',{},'Weiteres'),h('div',{class:'row'},h('button',{class:'btn',on:{click:()=>mPin()}},ic('schloss',20),db.set.pin?'PIN ändern':'PIN einrichten'),cls()?h('button',{class:'btn',on:{click:mTier}},orangIcon(24),h('span',{},'Klassentier')):null)];},{w:640});
}
function mDrucken(){
  const z=(icon,t,x,art)=>h('button',{class:'li tap druckz',on:{click:()=>pdfPlan(art)}},ic(icon,26),h('div',{class:'g'},h('b',{},t),h('small',{},x)),ic('pfeil',20));
  fenster('Drucken',()=>[z('teilen','Sitzplan als PDF','Namen und Plätze, mit Fotos, falls du welche hast.'),z('stift','Für die Vertretung (PDF)','Nur Namen und Plätze, dazu Zeilen für „Es fehlen“ und „Bemerkungen“.','vertretung'),z('kamera','Aushang mit Fotos (PDF)','DIN A3 für die Wand, große Fotos und nur Vornamen.','aushang'),
    h('p',{class:'leise',style:'margin-top:14px'},'Den Bericht zu einem einzelnen Schüler findest du auf seiner Karte.')],{w:560});
}
function mInfo(){
  const z=(p,o='')=>svg(`<svg aria-hidden="true" width="56" height="48" viewBox="0 0 56 48" fill="none" stroke="var(--pen)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" ${o}>${p}</svg>`);
  const r=(b,t,x)=>[h('div',{class:'bild'},b),h('div',{},h('b',{},t),' ',x)];
  fenster('So geht’s',()=>[
    h('h3',{style:'margin-top:4px'},'Auf einen Platz zeichnen'),
    h('div',{class:'gest'},r(z('<path d="M28 9V39M13 24H43"/>'),'Plus','für gute Mitarbeit, zählt +1. Zwei Plus hintereinander zählen doppelt.'),r(z('<path d="M13 24H43"/>'),'Minus','für schwache Mitarbeit, zählt −1.'),r(z('<circle cx="28" cy="24" r="14"/>'),'Kreis','heißt neutral, zählt 0.'),r(z('<path d="M17 9V39M39 9V39M17 24H39"/>'),'H','heißt Hausaufgabe fehlt, zählt wie ein Minus. Pro Stunde nur einmal.')),
    h('p',{class:'leise',style:'margin-top:10px'},'Es zählt, auf welchem Tisch du anfängst. Über den Rand hinaus ist in Ordnung. Das erkannte Zeichen bleibt am Platz stehen, die ganze Stunde und mindestens anderthalb Stunden lang.'),
    h('h3',{},'Berühren'),
    h('div',{class:'gest'},r(ic('tipp',36),'Kurz tippen','zoomt an den Schüler heran und stellt seine Fakten als Kreis um ihn herum. Der Raum dreht sich dabei so, dass der Name gerade steht. „Übersicht“ öffnet die Karte neben dem Platz. Die Zeichen von heute stehen in der Mitte, ein Tipp nimmt eines zurück. Tipp daneben führt zurück zum ganzen Raum.'),r(h('span',{style:'display:flex'},ic('hoch',30),ic('runter',30)),'Halten und wischen','Finger auf dem Platz halten, dann erscheint ein Kreis: in der Mitte der blaue Knopf „Übersicht“, außen Plus, Minus, H, Daumen, „fehlt“, „Versetzen“ und „Notiz“. In die Richtung wischen und loslassen, oder loslassen und dann antippen. Die Daumen färben den Namen: grün bei gutem Verhalten, orange bis rot bei schlechtem. In die Note gehen sie nicht ein.'),
      r(z('<circle cx="16" cy="34" r="6"/><circle cx="40" cy="14" r="6"/><path d="M22 28l12-9" stroke-width="3" stroke-dasharray="3 6"/>'),'Zwei Finger','auseinanderziehen macht den Plan größer, zusammenziehen macht ihn kleiner. Vergrößert lässt er sich an einer freien Stelle verschieben. „Alles zeigen“ führt zurück.'),r(ic('frei',34),'Frei bewegen','Der runde Knopf links oben schaltet es ein: Ein Finger dreht und neigt den Raum, zwei Finger zoomen und schieben. Noch ein Tipp darauf beendet es.')),
    h('h3',{},'Was die Farben bedeuten'),h('p',{},'Die Stuhllehne zeigt Blau für Jungen und Rosa für Mädchen, Grau heißt noch offen. Ändern oder ausschalten geht unter Menü, „Schüler“, „Junge/Mädchen“. Der Name wird grün bei gutem Verhalten und orange bis rot bei schlechtem. Plus und Minus färben nichts.'),
    h('h3',{},'Stunde starten'),h('p',{},'Eine Stunde beginnt nur, wenn du oben auf „Stunde starten“ tippst. Steht im Stundenplan gerade diese Klasse, fragt die App, ob du starten willst.'),
    h('h3',{},'Vier Bereiche'),h('p',{},'Die Übersicht erscheint beim Öffnen und über das Haus oben links. Dort stehen Sitzplan, Stundenplan, Lärmampel und Dashboard, jeder für sich. Womit die App startet, stellst du unter Menü, „Einstellungen“ ein. Alle nutzen dieselben Daten: Was du im Stundenplan änderst, gilt sofort auch im Sitzplan. Läuft gerade eine Stunde, öffnet sich gleich der Sitzplan.'),
    h('h3',{},'Stundenplan'),h('p',{},'Ein Tipp auf eine Stunde öffnet immer ihre Sitzordnung, mit Klasse, Fach und Raum. Im Sitzplan liegt der Stundenplan als Reiter oben in der Mitte und gleitet wie eine Glasscheibe über den Raum. „Eintragen“ zeigt dort freie Stunden mit einem Plus und trägt Tests und Hausaufgaben ein. Legst du eine Klasse, ein Fach oder einen Raum neu an, tippst du gleich die Stunden dazu an. Später geht das unter Menü, „Schüler“, „Stunden im Stundenplan“. Themen liest die App unter Menü, „Importieren“ ein: eine Tabelle mit Datum, Klasse und Thema.'),
    h('h3',{},'Dashboard'),h('p',{},'Hier stehen deine Kacheln, zum Beispiel Uhr, Zeit bis zur Pause, Tests, Wetter, Kalender und Aufgaben. Halte eine Kachel lange gedrückt oder tipp auf den Stift oben rechts: Dann ziehst du sie an eine andere Stelle und am blauen Punkt größer oder kleiner. Das Schloss hält sie fest, „Selbst ausrichten“ ordnet alles andere darum herum. „Kacheln“ schaltet jede einzeln an oder aus. Nur für das Wetter geht die App ins Internet.'),
    h('h3',{},'Leiste an der Seite'),h('p',{},'Oben steht, was zum Unterricht gehört: Daten, Fehlt, Wer?, Gruppen und Kursliste. „Sitzordnung“ zeigt die Werkzeuge Umsetzen, Beziehung, Tische und Räume, „Unterricht“ an derselben Stelle führt zurück. Was man selten braucht, liegt in den Leisten unten hinter „Mehr“.'),
    h('h3',{},'Übersicht anpassen'),h('p',{},'Der Stift oben rechts macht die vier Felder größer oder kleiner und tauscht ihre Plätze. Ein großes Feld zeigt mehr, zum Beispiel beim Dashboard die nächsten Tests.'),
    h('h3',{},'Der Raum lebt'),h('p',{},'Tipp im Raum etwas an: Die Weltkarte zeigt alle Länder mit Hauptstadt und fragt sie auch ab. Auf der Tafel steht etwas zum Fach, und du malst selbst mit Kreide. Die Uhr startet die Arbeitszeit, das Fenster zeigt das Wetter, das Bücherregal die Bücherliste, die Tür führt zur Übersicht. Auch Pflanze, Globus, Periodensystem, Pinnwand und Laborschrank lassen sich öffnen.'),
    h('h3',{},'Tischnummer'),h('p',{},'Ein Tipp auf die Nummer gilt für den ganzen Tisch: Plus, Minus, Verhalten oder ohne Hausaufgabe für alle, einen auslosen, Nummer und Farbe ändern. Wie die Tische aussehen, wählst du unter „Sitzordnung“, „Tische“.'),
    h('h3',{},'Gruppen'),h('p',{},'Unter „Umsetzen“ hat jede Gruppe einen eigenen Knopf. Tipp ihn an, dann siehst du, wer dazugehört, wählst die Regel und siehst gleich die neuen Plätze. Die Regel bleibt gespeichert. Im Sitzplan sind Gruppen erst markiert, wenn du rechts „Gruppen“ antippst.'),
    h('h3',{},'Räume'),h('p',{},'Unter „Sitzordnung“, „Räume“ gestaltest du jeden Raum für sich, ganz unabhängig von der Klasse: Name, Aussehen, Boden, Tische, Wände, Möbel und Deko. Tipp einfach den Raum an. Steht er, ordnest du ihm mit einem Tipp die Klasse zu, die oben gewählt ist.'),
    h('h3',{},'Lärmampel'),h('p',{},'Tipp an, wie ihr gerade arbeitet: Stille, Flüstern, Zu zweit oder Gruppe. Danach richtet sich, ab wann Gelb und Rot kommen. „Einstellen“, „3 Sekunden zuhören“ passt die Ampel an den Raum an. Für je zwei ruhige Minuten gibt es einen Stern, und die Bestzeit merkt sich die App für jede Klasse. Mit „Zurück bei Lärm“ beginnt die Zeit von vorn, wenn es zu lange zu laut ist. Aufgenommen wird nichts.'),
    h('h3',{},'Zeichnen'),h('p',{},'Was du auf einen Tisch zeichnest, verschwindet nach kurzer Zeit von selbst. Ein erkanntes Zeichen ist dann gezählt.'),
    h('h3',{},'Kursliste'),h('p',{},'Hier legst du unter „Fehlt“, beim Umsetzen unter „Mehr“ oder in der Leiste rechts fest, wer in einem Raum nie dabei ist, zum Beispiel nur im Fachraum. Vorschläge, „Wer?“ und „Fehlt“ lassen ihn dort weg. In den anderen Räumen bleibt alles, wie es ist. Schüler mit G, L oder einem eigenen Kürzel stehen dort in eigenen Gruppen und lassen sich zusammen herausnehmen.'),h('h3',{},'Klasse, Fach und Raum'),h('p',{},'Eine Klasse kann mehrere Fächer haben, und jedes Fach mehrere Räume. Jedes Fach hat ein eigenes Feld in der Übersicht, eigene Stunden, eigene Zeichen und eine eigene Note. Schüler, Fotos, Beziehungen und Notizen gelten für die ganze Klasse. Fächer kommen aus dem Stundenplan, weitere legst du unter Menü, „Schüler“ mit „Fach dazu“ an. Die Reihenfolge der Klassen oben änderst du, indem du eine kurz hältst und zur Seite schiebst. Oben stehen nur die Räume des offenen Fachs. Einen anderen Raum bekommt eine Klasse unter „Sitzordnung“, „Räume“.'),
    h('h3',{},'Förderbedarf'),h('p',{},'Auf der Schülerkarte oder unter Menü, „Schüler“, „Förderbedarf“ trägst du Kürzel wie L oder G ein. Dort steht auch, wie viele Kopien du von welcher Fassung brauchst. Auf dem Sitzplan stehen die Kürzel nur, wenn „Daten“ an ist.'),
    h('h3',{},'Klassentier'),h('p',{},'Tipp auf den Kaffeebecher auf dem Pult, dann kommt der Orang-Utan in diesen Raum. Noch ein Tipp, und er macht Pause. Zieh ihn auf einen Platz, dort bleibt er, bis du ihn weitergibst. Antippen zeigt, wer ihn schon hatte und wer ihn nach der letzten Stunde verdient hätte.'),
    h('h3',{},'Sonderplatz'),h('p',{},'Ein Einzeltisch, an den du jemanden für den Rest der Stunde setzt. Der feste Platz bleibt erhalten, in der nächsten Stunde gilt wieder der normale Plan.'),
    h('h3',{},'Lupe oben'),h('p',{},'Namen eintippen, dann leuchtet der Platz auf. Findet die App den Namen in einer anderen Klasse, zeigt sie das unter dem Suchfeld.'),
    h('h3',{},'Junge/Mädchen'),h('p',{},'Beim Umsetzen unter „Mehr“ wählst du „Abwechselnd“, „Getrennt“ oder „Zwei Seiten“. Beim Öffnen der App ist alles aus. „Zwei Seiten“ setzt die Mädchen auf die eine Seite des Raums und die Jungen auf die andere, mit „Seiten tauschen“ geht es andersherum. „Getrennt“ setzt Jungen zu Jungen und Mädchen zu Mädchen, die Beziehungen untereinander zählen dabei weiter. „Abwechselnd“ setzt bei Vorschlägen streng im Wechsel. Verbindungen zählen dann nicht. Nur Spannungen zwischen einem Jungen und einem Mädchen (rote Linien) gehen vor. Geht es nicht auf, zeigt eine rote Klammer, wo zwei nebeneinander sitzen.'),
    h('h3',{},'Laufwege'),h('p',{},'Die Prüfung hilft beim Stellen der Tische. Sie ersetzt nicht die Vorgaben deiner Schule zu Fluchtwegen und Brandschutz.'),
    h('h3',{},'Notenvorschlag'),h('p',{},'Punkte = Plus minus Minus minus fehlende Hausaufgaben. Wer in der Klasse die meisten Punkte hat, bekommt die 1. Die 6 liegt bei 0 Punkten oder beim tiefsten Stand, falls jemand im Minus ist. Dazwischen wird gleichmäßig verteilt. Es bleibt ein Vorschlag.'),
    h('h3',{},'Mehrere Geräte'),h('p',{},'Unter Menü, „OneDrive“ verbindest du die App mit deinem dienstlichen OneDrive. Danach zeigen iPad, Handy und Computer denselben Stand. Trägst du auf zwei Geräten etwas ein, bleibt beides erhalten. Die kleine Wolke in der Übersicht zeigt, ob alles abgeglichen ist.'),
    h('h3',{},'Daten sicher halten'),h('p',{},'Alles liegt auf diesem Gerät und wird sofort gespeichert. Wird die App vom Home-Bildschirm gelöscht, sind die Daten weg. Deshalb einmal pro Woche unter Menü, Sicherung eine Kopie nach OneDrive legen.')],{w:720});
}
/* ===== Importieren: ein Eingang für Stundenplan, Namenslisten und Sicherungen. Die App erkennt selbst, was es ist. ===== */
const IMP_ART='.ics,.csv,.tsv,.txt,.xlsx,.json,text/calendar,text/csv,text/plain,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const nrm=x=>String(x==null?'':x).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
const hm=m=>pad(m/60|0)+':'+pad(m%60);
function mImport(){
  const z=(icon,t,x)=>h('div',{class:'li'},ic(icon,24),h('div',{class:'g'},h('b',{},t),h('small',{},x)));
  fenster('Importieren',()=>{const ta=h('textarea',{'aria-label':'Text oder Tabelle einfügen',placeholder:'Zum Beispiel eine Tabelle aus Excel oder eine Namensliste',style:'min-height:96px'});return[
    h('p',{},'Wähl eine Datei, die App erkennt selbst, was drin ist. Bevor etwas übernommen wird, siehst du eine Übersicht. Alles bleibt auf diesem Gerät.'),
    z('uhr','Stundenplan','Kalenderdatei (.ics), zum Beispiel aus WebUntis, Google oder Outlook, oder eine Tabelle'),
    z('jm','Namensliste','Tabelle oder Text, auch mehrere Klassen auf einmal'),z('hut','Themen der Stunden','Tabelle mit Datum, Klasse und Thema, zum Beispiel aus deiner Jahresplanung'),z('teilen','Sicherung','Datei aus dieser App'),
    h('div',{class:'row',style:'margin:16px 0 4px'},h('button',{class:'btn strong',on:{click:()=>dateiWahl(IMP_ART,importDatei)}},ic('plus',20),'Datei wählen')),
    h('h3',{},'Oder hier einfügen'),ta,h('div',{class:'row',style:'margin-top:10px'},h('button',{class:'btn',on:{click:()=>ta.value.trim()?importText(ta.value):ta.focus()}},'Weiter'),navigator.clipboard&&navigator.clipboard.readText?h('button',{class:'btn',on:{click:()=>ausAblage(ta)}},ic('ablage',18),'Kopiertes einfügen'):null)];},{w:620,fest:true});
}
const impNein=x=>hinweis('Das hat nicht geklappt',x);
async function importDatei(f){
  const b=new Uint8Array(await f.arrayBuffer());if(!b.length)return impNein('Die Datei ist leer.');
  if(b[0]===0x50&&b[1]===0x4b){let T;try{T=await xlsxLesen(b);}catch(e){T=[];}
    for(const R of T)if(importTabelle(R))return;return impNein('In dieser Datei habe ich weder einen Stundenplan noch eine Namensliste gefunden. Du kannst die Tabelle auch in Excel kopieren und beim Importieren einfügen.');}
  if(b[0]===0x25&&b[1]===0x50||b[0]===0xd0&&b[1]===0xcf)return impNein('PDF und alte Excel-Dateien kann die App nicht lesen. Nimm eine Kalenderdatei (.ics), eine Tabelle (.xlsx oder .csv), oder kopier den Text und füg ihn ein.');
  let t;if(b[0]===0xff&&b[1]===0xfe)t=new TextDecoder('utf-16le').decode(b);else try{t=new TextDecoder('utf-8',{fatal:true}).decode(b);}catch(e){t=new TextDecoder('windows-1252').decode(b);}
  importText(t);
}
function importText(t){
  t=t.replace(/^\ufeff/,'');if(/^\s*\{/.test(t))return einlesen({text:async()=>t});
  if(/BEGIN:VEVENT/i.test(t)){const D=planBauen(icsPlan(t));return D?mPlanImport(D):impNein('In diesem Kalender habe ich keinen Unterricht gefunden. Die App sucht nach Klassen wie 7b oder 10a.');}
  if(/BEGIN:VCALENDAR/i.test(t))return impNein('Dieser Kalender enthält keine Termine.');
  if(importTabelle(tabelle(t)))return;
  if(!leseNamen(t,'vn','').length)return impNein('Darin habe ich weder einen Stundenplan noch Namen gefunden.');
  const K=db.classes.filter(c=>!c.alt);if(!K.length)return neueKlasse(t);
  fenster('Zu welcher Klasse gehören die Namen?',()=>h('div',{class:'row'},K.map(c=>h('button',{class:'btn',on:{click:()=>mNamen(c.id,t)}},c.name)),h('button',{class:'btn',on:{click:()=>neueKlasse(t)}},ic('plus',18),'Neue Klasse')),{w:520});
}
function importTabelle(R){
  const TH=themenAusTabelle(R);if(TH){mThemenImport(TH);return true;}
  const P=planAusTabelle(R),D=P&&planBauen(P);if(D){mPlanImport(D);return true;}
  const N=namenAusTabelle(R);if(N){mNamenImport(N);return true;}return false;
}
/* ----- Dateiarten ----- */
function tabelle(t){
  t=t.replace(/\r\n?/g,'\n');const k=t.slice(0,3000),n=c=>k.split(c).length,tr=n('\t')>1?'\t':n(';')>=n(',')?';':',',R=[[]];let z='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){z+='"';i++;}else q=false;}else z+=c;}else if(c==='"'&&!z.trim()){q=true;z='';}else if(c===tr){R[R.length-1].push(z.trim());z='';}else if(c==='\n'){R[R.length-1].push(z.trim());z='';R.push([]);}else z+=c;}
  R[R.length-1].push(z.trim());return R.filter(r=>r.some(x=>x));
}
/* Excel-Datei: ein ZIP mit XML darin. Verbundene Zellen (Doppelstunden) zählen für jede Zeile. */
async function xlsxLesen(b){
  const D=new DataView(b.buffer,b.byteOffset,b.byteLength),TX=new TextDecoder(),F={};let e=b.length-22;while(e>=0&&D.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('kein ZIP');
  let o=D.getUint32(e+16,true);for(let i=D.getUint16(e+10,true);i--;){const n=D.getUint16(o+28,true);F[TX.decode(b.subarray(o+46,o+46+n))]={art:D.getUint16(o+10,true),gr:D.getUint32(o+20,true),p:D.getUint32(o+42,true)};o+=46+n+D.getUint16(o+30,true)+D.getUint16(o+32,true);}
  const lies=async n=>{const q=F[n];if(!q)return null;const a=q.p+30+D.getUint16(q.p+26,true)+D.getUint16(q.p+28,true),r=b.slice(a,a+q.gr);return new DOMParser().parseFromString(q.art?await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():TX.decode(r),'application/xml');};
  const al=(x,n)=>x?[...x.getElementsByTagNameNS('*',n)]:[],txt_=x=>al(x,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join(''),G=al(await lies('xl/sharedStrings.xml'),'si').map(txt_);
  const ort=r=>{const m=/^([A-Z]+)(\d+)$/.exec(r);let s=0;for(const c of m[1])s=s*26+c.charCodeAt(0)-64;return[+m[2]-1,s-1];},T=[];
  for(const n of Object.keys(F).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a,c)=>parseInt(a.slice(19),10)-parseInt(c.slice(19),10))){
    const X=await lies(n),R=[];for(const c of al(X,'c')){const r=c.getAttribute('r');if(!r)continue;const[y,x]=ort(r),v=al(c,'v')[0],t=c.getAttribute('t');if(y>3000||x>200)continue;let w=t==='s'?G[+(v||{}).textContent]||'':t==='inlineStr'?txt_(c):v?v.textContent:'';
      if(!t||t==='n'){const f=+w;if(w!==''&&f>0&&f<1)w=hm(Math.round(f*1440));}(R[y]=R[y]||[])[x]=w.trim();}
    for(const m of al(X,'mergeCell')){const[a,c]=m.getAttribute('ref').split(':').map(ort);if(!c||(c[0]-a[0])*(c[1]-a[1])>400)continue;const w=(R[a[0]]||[])[a[1]];if(w)for(let y=a[0];y<=c[0];y++)for(let x=a[1];x<=c[1];x++)(R[y]=R[y]||[])[x]=w;}
    T.push(Array.from(R,r=>Array.from(r||[],x=>x||'')).filter(r=>r.some(x=>x)));}
  return T;
}
/* ----- Stundenplan finden ----- */
/* Klassen wie 7b oder 10 GK. Ein Jahrgang ohne Buchstaben zählt nur dort, wo Klassen stehen, nicht in Titeln wie „Kurs 2“. */
const klTeile=x=>String(x||'').split(/[\s;,/|()]+/).filter(Boolean),istKl=(x,frei)=>{const m=/^(\d{1,2})([a-zA-Z]{0,2}\d?)$/.exec(x);return!!m&&+m[1]>0&&+m[1]<14&&(frei||!!m[2]&&/[a-z]/i.test(m[2])||+m[1]>10)||frei&&/^(EF|Q[1-4]|J[12]|K[12]|MSS\s?1[1-3])$/i.test(x);};
function icsPlan(t){
  const E=[];let e=null,innen=0;const w=v=>v.replace(/\\n/gi,'\n').replace(/\\([,;\\])/g,'$1').trim(),zeit=v=>{const m=/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)\d{0,2}(Z)?/.exec(v);return m?m[6]?new Date(Date.UTC(m[1],m[2]-1,m[3],m[4],m[5])):new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]):null;};
  for(const z of t.replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n')){const m=/^([A-Za-z-]+)((?:;[^:"]*(?:"[^"]*"[^:"]*)?)*):(.*)$/.exec(z);if(!m)continue;const k=m[1].toUpperCase(),v=m[3];
    if(k==='BEGIN'){if(v.toUpperCase()==='VEVENT'){e={ex:[]};innen=0;}else if(e)innen++;continue;}
    if(k==='END'){if(e&&!innen){if(e.von&&e.bis&&e.bis>e.von&&!e.weg)E.push(e);e=null;}else if(e)innen--;continue;}
    if(!e||innen)continue;if(k==='DTSTART')e.von=zeit(v);else if(k==='DTEND')e.bis=zeit(v);else if(k==='SUMMARY')e.t=w(v);else if(k==='DESCRIPTION')e.b=w(v);else if(k==='LOCATION')e.o=w(v);else if(k==='STATUS')e.weg=/CANCEL/i.test(v);else if(k==='RRULE')e.rr=v;else if(k==='EXDATE')e.ex.push(...v.split(',').map(x=>+zeit(x)));}
  /* Wöchentliche Serien ausrollen */
  const A=[];for(const q of E){const r=q.rr&&Object.fromEntries(q.rr.toUpperCase().split(';').map(x=>x.split('=')));if(!r||r.FREQ!=='WEEKLY'){A.push(q);continue;}
    const tage=(r.BYDAY||'').split(',').map(x=>['SU','MO','TU','WE','TH','FR','SA'].indexOf(x)).filter(x=>x>=0),b=r.UNTIL?zeit(r.UNTIL)||new Date(+r.UNTIL.slice(0,4),r.UNTIL.slice(4,6)-1,+r.UNTIL.slice(6,8),23,59):null,d=q.bis-q.von;let n=+r.COUNT||1e4;
    if(!tage.length)tage.push(q.von.getDay());tage.sort((x,y)=>(x+6)%7-(y+6)%7);
    for(let i=0;i<120&&n>0;i++)for(const g of tage){const v=new Date(q.von);v.setDate(v.getDate()+i*7*(+r.INTERVAL||1)+(g+6)%7-(q.von.getDay()+6)%7);if(v<q.von)continue;if(b&&v>b||--n<0){n=0;break;}if(!q.ex.includes(+v))A.push({...q,von:v,bis:new Date(+v+d)});}}
  /* Vier Schulwochen ab heute, sonst die letzten vier. So zählt der gültige Plan und nicht eine einzelne Vertretung. */
  const mo=d=>{const x=new Date(d);x.setDate(x.getDate()-(x.getDay()+6)%7);return isoOf(x);},P=A.map(q=>{let k=klTeile(q.b).filter(x=>istKl(x,true)),f=q.t||'';if(!k.length){k=klTeile(f).filter(x=>istKl(x));if(k.length)f=klTeile(f).filter(x=>!k.includes(x)).join(' ');}
    return{wd:q.von.getDay(),w:mo(q.von),von:q.von.getHours()*60+q.von.getMinutes(),bis:q.bis.getHours()*60+q.bis.getMinutes(),k:[...new Set(k)],fach:f.replace(/_/g,' ').trim(),raum:q.o||''};}).filter(q=>q.wd>0&&q.wd<6&&q.bis>q.von);
  const W=[...new Set(P.filter(q=>q.k.length).map(q=>q.w))].sort(),ab=W.filter(x=>x>=mo(now())),nimm=ab.length?ab.slice(0,4):W.slice(-4);return P.filter(q=>nimm.includes(q.w));
}
const WTAG={mo:1,mon:1,montag:1,monday:1,di:2,die:2,dienstag:2,tue:2,tuesday:2,mi:3,mit:3,mittwoch:3,wed:3,wednesday:3,do:4,don:4,donnerstag:4,thu:4,thursday:4,fr:5,fre:5,freitag:5,fri:5,friday:5},wtag=x=>WTAG[nrm(String(x||'').trim().split(/[\s,.]/)[0])]||0;
const zeitIn=x=>[...String(x||'').matchAll(/(?:^|[^\d:.])(\d{1,2})[:.](\d{2})(?!\d)/g)].map(m=>m[1]*60+ +m[2]).filter(m=>m>=360&&m<1320);
/* Eine Zelle wie „7b Mathe R104“ oder untereinander „Mathe / 7b / R104“ */
function zelleLesen(x){
  const L=String(x||'').replace(/\b(raum|r)\.?[ \t]+(?=\d)/gi,'$1').split(/\n|\s*[|/;]\s*/).map(q=>q.trim()).filter(Boolean),k=[],rest=[],mitB=L.some(q=>q.split(/[\s,]+/).some(y=>istKl(y)&&/[a-z]/i.test(y)));for(const q of L){const T=q.split(/[\s,]+/),a=T.filter(y=>istKl(y)&&(!mitB||/[a-z]/i.test(y)));k.push(...a);const r=T.filter(y=>!a.includes(y)).join(' ');if(r)rest.push(r);}
  let raum='';const alle=rest.join(' '),bek=db.rooms.map(r=>r.name).filter(n=>nrm(n)&&nrm(alle).includes(nrm(n))&&rest.length+alle.split(' ').length>2)[0];
  if(rest.length>1)raum=rest.pop();else if(rest[0]){const m=bek&&rest[0].toLowerCase().endsWith(bek.toLowerCase())?[0,rest[0].slice(-bek.length)]:/(?:^|\s)\(?((?:raum\s*)?[a-zäöü]{0,2}\.?\s?\d{2,4}[a-z]?|(?:raum|nawi|physik|chemie|bio|pc|halle|saal|aula|labor|musik|kunst)\w*\s?-?\d*)\)?$/i.exec(rest[0]);if(m&&m[1].length<rest[0].length){raum=m[1];rest[0]=rest[0].slice(0,rest[0].lastIndexOf(raum)).replace(/[\s(,-]+$/,'');}}
  return{k:[...new Set(k)],fach:rest.join(' '),raum};
}
function planAusTabelle(R){
  const spalte=(r,x)=>r.findIndex(c=>x.test(nrm(c)));
  /* eine Zeile je Stunde */
  for(let i=0;i<Math.min(R.length,8);i++){const r=R[i],t=spalte(r,/^(wochen)?tag$|^day$/),k=spalte(r,/^(klassen?|kurs|lerngruppe|gruppe)$/),f=spalte(r,/^(fach|unterricht|titel)/);if(t<0||k<0&&f<0)continue;
    const s=spalte(r,/^(stunde|std|stdnr|unterrichtsstunde)$/),v=spalte(r,/^(von|beginn|start|anfang|startzeit)$/),b=spalte(r,/^(bis|ende|endzeit)$/),z=spalte(r,/^(uhr)?zeit$/),o=spalte(r,/^raum/);
    return R.slice(i+1).map(q=>{const Z=[...zeitIn(q[z]),...zeitIn(q[v]),...zeitIn(q[b])],kl=klTeile(q[k]).filter(x=>istKl(x,true)),fr=!kl.length&&(q[k]||'').trim();return{wd:wtag(q[t])||+q[t]||0,p:parseInt(q[s],10)||0,von:Z[0],bis:Z[1]||Z[0]+45,k:kl.length?kl:fr?[fr]:[],fach:(q[f]||'').replace(/_/g,' '),raum:q[o]||''};}).filter(q=>q.wd>0&&q.wd<6&&(q.p||q.von));}
  /* Raster mit den Wochentagen oben, notfalls gedreht */
  const raster=R=>{for(let i=0;i<Math.min(R.length,15);i++){const tag=R[i].map(wtag);if(new Set(tag.filter(Boolean)).size<3)continue;const erst=tag.findIndex(Boolean),Z=[];
      for(const q of R.slice(i+1)){const l=q.slice(0,erst).join(' '),T=zeitIn(l),n=/(?:^|\s)(\d{1,2})(?=\.?(?:\s|$|std|stunde))/i.exec(l.replace(/\d{1,2}[:.]\d{2}/g,' '));if(!T.length&&!n&&(erst>0&&Z.length)){tag.forEach((d,x)=>{if(d&&q[x])Z[Z.length-1].c[x]=(Z[Z.length-1].c[x]||'')+'\n'+q[x];});continue;}
        if(!T.length&&!n&&erst>0)continue;Z.push({p:n?+n[1]:T.length?0:Z.length+1,von:T[0],bis:T[1]||T[0]+45,c:tag.map((d,x)=>d&&q[x]||'')});}
      return Z.flatMap(z=>z.c.flatMap((c,x)=>c?[{wd:tag[x],p:z.p,von:z.von,bis:z.bis,...zelleLesen(c)}]:z.von?[{wd:tag[x],p:z.p,von:z.von,bis:z.bis,k:[],fach:'',raum:''}]:[]));}return null;};
  const b=Math.max(0,...R.map(r=>r.length));return raster(R)||(b<30&&R.length<12?raster(Array.from({length:b},(_,x)=>R.map(r=>r[x]||''))):null);
}
/* Aus den Einträgen Stundenzeiten, Kurse und Räume machen */
function planBauen(E){
  if(!E||!E.some(q=>q.k.length))return null;const alt=db.tt.per.map(q=>({...q})),U=E.filter(q=>q.k.length);let per;
  if(E.some(q=>q.p)){per=alt.slice();for(const q of E)if(q.p&&q.p<16){while(per.length<q.p)per.push({from:'',to:''});if(q.von)per[q.p-1]={from:hm(q.von),to:hm(q.bis),neu:1};}
    /* Zeiten, zu denen nichts in der Tabelle steht, rücken hinter die Stunde davor */
    per=per.map(q=>({...q}));per.forEach((q,i)=>{const v=per[i-1];if(!q.neu&&v&&v.to&&(!q.from||min(q.from)<min(v.to))){q.from=v.to;q.to=hm(Math.min(1439,min(v.to)+45));}});for(const q of per)delete q.neu;for(const q of U)q.i=q.p&&q.p<16?[q.p-1]:[];}
  else{
    /* Einzelstunden geben das Raster vor, Doppelstunden werden an ihnen geteilt */
    const zz={};for(const q of U)zz[q.bis-q.von]=(zz[q.bis-q.von]||0)+1;const L=+(Object.entries(zz).filter(([d])=>d>=30&&d<=70).sort((a,b)=>b[1]-a[1])[0]||[45])[0],N={},dazu=(v,b)=>{const k=v+'-'+b;N[k]=(N[k]||0)+1;},lang=[];
    for(const q of E){const d=q.bis-q.von;if(Math.abs(d-L)<=5)dazu(q.von,q.bis);else if(d>L+5&&q.k.length)lang.push(q);}
    const St=Object.keys(N).map(k=>k.split('-').map(Number));
    for(const q of lang){let t=q.von;while(t+L-5<=q.bis){const f=St.find(s=>s[0]===t),b=f?f[1]:t+L;dazu(t,Math.min(b,q.bis));t=Math.min(q.bis,...St.map(s=>s[0]).filter(s=>s>=b&&s-b<=30));if(t>=q.bis)t=b;}}
    const H=[];for(const[k]of Object.entries(N).sort((a,b)=>b[1]-a[1])){const[v,b]=k.split('-').map(Number);if(!H.some(x=>v<x[1]&&b>x[0]))H.push([v,b]);}H.sort((a,b)=>a[0]-b[0]);
    /* Freistunden dazwischen und davor mitzählen, damit die Nummern stimmen */
    const F=[];let vor=0;for(const x of [...H,[1440,1440]]){const A=alt.filter(q=>q.from&&q.to&&min(q.from)>=vor&&min(q.to)<=x[0]).map(q=>[min(q.from),min(q.to)]);if(vor===0||x[0]===1440)F.push(...(x[0]===1440?A.slice(0,Math.max(0,10-F.length)):A));else if(x[0]-vor>=L)F.push(...(A.length?A:[[x[0]-L,x[0]]]));if(x[0]<1440)F.push(x);vor=x[1];}
    per=F.map(([v,b])=>({from:hm(v),to:hm(b)}));for(const q of U)q.i=F.map((x,i)=>Math.min(q.bis,x[1])-Math.max(q.von,x[0])>=(x[1]-x[0])/2?i:-1).filter(i=>i>=0);}
  /* Je Feld der häufigste Eintrag; was nur ab und zu vorkommt, bleibt weg */
  const Fe={},Wo={};for(const q of U){(Wo[q.wd]=Wo[q.wd]||new Set()).add(q.w||'');const s=q.k.join('/')+'|'+q.fach;for(const i of q.i){const f=Fe[q.wd+'-'+i]=Fe[q.wd+'-'+i]||{},g=f[s]=f[s]||{n:0,r:{},s};g.n++;g.r[q.raum]=(g.r[q.raum]||0)+1;}}
  const cells={},K={},Ra={};let selten=false;
  for(const k in Fe){const G=Object.values(Fe[k]).sort((a,b)=>b.n-a.n),g=G[0];if(G.length>1)selten=true;if(g.n*2<Wo[k[0]].size){selten=true;continue;}const raum=Object.entries(g.r).sort((a,b)=>b[1]-a[1])[0][0];cells[k]={s:g.s,raum};const[kl,fach]=g.s.split('|'),x=K[g.s]=K[g.s]||{s:g.s,kl:kl.split('/'),fach,n:0,r:{}};x.n++;x.r[raum]=(x.r[raum]||0)+1;if(raum)(Ra[raum]=Ra[raum]||new Set()).add(g.s);}
  const M=Object.values(K);if(!M.length)return null;for(const x of M){const j=[...new Set(x.kl.map(q=>(/^\d+/.exec(q)||[q])[0]))];x.einzeln=x.kl.length===1&&!/^\d+$/.test(x.kl[0]);x.name=x.einzeln?x.kl[0]:(j.join('/')+' '+x.fach).trim();}
  M.sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true})||b.n-a.n);
  return{per,cells,fach:Object.fromEntries(M.map(x=>[x.s,x.fach])),K:M,R:Object.keys(Ra).sort((a,b)=>a.localeCompare(b,'de',{numeric:true})).map(n=>({n,k:[...Ra[n]].map(s=>K[s].name),st:Object.values(cells).filter(z=>z.raum===n).length})),selten,weg:[...new Set(E.filter(q=>!q.k.length&&q.fach).map(q=>q.fach))],zeiten:E.some(q=>q.von)};
}
/* Passt eine vorhandene Klasse? Erst der gleiche Name, sonst eine, in deren Namen die Klasse vorkommt, am liebsten mit demselben Fach. */
function klPasst(x){
  const K=db.classes.filter(c=>!c.alt),g=K.find(c=>nrm(c.name)===nrm(x.name));if(g)return g.id;if(x.kl.length>1)return'';
  const T=K.filter(c=>c.name.split(/[\s,_/-]+/).some(w=>nrm(w)===nrm(x.kl[0]))||x.einzeln&&nrm(c.name).endsWith('klasse'+nrm(x.kl[0]))),f=nrm(x.fach).replace(/\d.*/,'').slice(0,2),A={m:['ma'],nw:['nw','naw','natur'],d:['de'],e:['en'],f:['fr'],g:['ge'],l:['la']}[f]||[f],q=T.find(c=>f&&c.name.split(/[\s,_/-]+/).some(w=>nrm(w)!==nrm(x.kl[0])&&A.some(a=>nrm(w).startsWith(a))));
  return(q||(T.length===1||x.einzeln?T[0]:null)||{id:''}).id;
}
const istFachraum=n=>/naw|phys|chem|bio|labor|fach/i.test(n)||/^ph\b/i.test(n);
/* „Fachraum“ und „Klassenraum“ sind nur Platzhalter. Der am häufigsten genutzte Raum seiner Art bekommt den Platz (samt Sitzplänen), die anderen werden eigene Räume. */
const RALLG=/^(fach|klassen|mathe|nawi|normaler|neuer)?[ -]?raum$/i,raumAllg=n=>db.rooms.find(r=>RALLG.test(r.name)&&(r.typ==='raster')===istFachraum(n));
function raeumeZuordnen(L){const o={},weg={};for(const x of L.slice().sort((a,b)=>b.st-a.st)){const g=db.rooms.find(r=>nrm(r.name)===nrm(x.n)),a=raumAllg(x.n);if(g)o[x.n]=g.id;else if(a&&!weg[a.id]){weg[a.id]=1;o[x.n]='um:'+a.id;}else o[x.n]='neu';}return o;}
function mPlanImport(D){
  const Kz={},Rz=raeumeZuordnen(D.R),Rn={};for(const x of D.K)Kz[x.s]=klPasst(x)||'neu:'+x.name;for(const r of D.R)Rn[r.n]=r.n;const hatte=Object.keys(db.tt.cells).length;
  fenster('Stundenplan importieren',()=>{const K=db.classes.filter(c=>!c.alt),n=Object.values(D.cells).filter(z=>Kz[z.s]).length,P=D.per.filter((_,i)=>[1,2,3,4,5].some(d=>D.cells[d+'-'+i]));return[
    h('p',{},h('b',{},mehr(n,'Stunde','Stunden')+' pro Woche gefunden'),D.zeiten&&P.length?', von '+uhrz(P[0].from).replace(' Uhr','')+' bis '+uhrz(P[P.length-1].to)+'. ':'. ','Schau kurz, ob alles richtig zugeordnet ist.'),
    h('h3',{},'Klassen'),D.K.map(x=>h('div',{class:'li imp'},h('div',{class:'g'},h('b',{},x.name),h('small',{},[x.einzeln?x.fach:x.kl.length>1?x.kl.join(', '):'',mehr(x.n,'Stunde','Stunden')].filter(Boolean).join(', '))),
      auswahl([...K.map(c=>[c.id,c.name]),['neu:'+x.name,'Neu: '+x.name],...(x.einzeln&&x.fach&&D.K.some(y=>y!==x&&y.name===x.name)?[['neu:'+x.name+' '+x.fach,'Neu: '+x.name+' '+x.fach]]:[]),['','Weglassen']],Kz[x.s],v=>{Kz[x.s]=v;neu();},'Klasse für '+x.name+' '+x.fach))),
    D.R.length?[h('h3',{},'Räume'),h('p',{class:'leise',style:'margin:-4px 0 6px'},'Tipp in ein Feld, um einen Raum anders zu nennen.'),D.R.map(r=>{const v=Rz[r.n],alt=v.startsWith('um:')?room(v.slice(3)):null;return h('div',{class:'li imp'},h('div',{class:'g'},v==='neu'||alt?h('input',{type:'text',value:Rn[r.n],'aria-label':'Name für '+r.n,on:{change:e=>{Rn[r.n]=e.target.value.trim()||r.n;e.target.value=Rn[r.n];}}}):h('b',{},r.n),h('small',{},[...new Set(r.k)].join(', '))),
      auswahl([['neu','Neuer Raum'],...db.rooms.flatMap(q=>[...(RALLG.test(q.name)?[['um:'+q.id,'statt '+q.name]]:[]),[q.id,q.name]])],v,w=>{if(w.startsWith('um:'))for(const k in Rz)if(Rz[k]===w)Rz[k]='neu';Rz[r.n]=w;neu();},'Raum für '+r.n));})]:null,
    D.weg.length||D.selten?h('p',{class:'leise',style:'margin-top:14px'},D.weg.length?'Ohne Klasse und deshalb nicht dabei: '+D.weg.slice(0,6).join(', ')+'. ':'',D.selten?'Einige Stunden sind nicht jede Woche gleich. Es zählt, was am häufigsten vorkommt.':''):null,
    h('div',{class:'row',style:'margin-top:18px'},h('button',{class:'btn strong',disabled:!n,on:{click:()=>planUebernehmen(D,Kz,Rz,Rn)}},'Übernehmen'),h('button',{class:'btn',on:{click:zu}},'Abbrechen')),hatte?h('p',{class:'leise',style:'margin-top:8px'},'Der bisherige Stundenplan wird ersetzt. Sitzpläne und Noten bleiben, wie sie sind.'):null];},{w:640,fest:true});
}
function planUebernehmen(D,Kz,Rz,Rn){
  const alt={tt:clone(db.tt),k:[],r:[],um:[],p:{}},K={},cells={},je={},vonR={};
  /* erst umbenennen, dann neue Räume im selben Aufbau anlegen */
  const R={};for(const x of D.R){const v=Rz[x.n];if(v.startsWith('um:')){const r=room(v.slice(3));alt.um.push([r.id,r.name]);vonR[istFachraum(x.n)]=r;R[x.n]=r.id;}else if(v!=='neu')R[x.n]=v;}
  for(const x of D.R)if(!R[x.n]){const q=vonR[istFachraum(x.n)]||raumAllg(x.n);x.q=q&&q.id;}
  for(const[id]of alt.um){const x=D.R.find(q=>Rz[q.n]==='um:'+id);room(id).name=Rn[x.n];}
  for(const x of D.R)if(!R[x.n]){let r=db.rooms.find(q=>nrm(q.name)===nrm(Rn[x.n]));if(!r){r={...(x.q?clone(room(x.q)):{}),id:uid(),name:Rn[x.n],typ:istFachraum(x.n)?'raster':'frei'};db.rooms.push(r);alt.r.push(r.id);if(x.q)alt.p[r.id]=x.q;}R[x.n]=r.id;}
  const hol=n=>R[n]||db.rooms[0].id;
  for(const x of D.K){const v=Kz[x.s];if(v&&v.startsWith('neu:')&&!K[v]){const q={id:uid(),name:v.slice(4),raum:null,students:[],rels:[],wuensche:[]};db.classes.push(q);alt.k.push(q.id);K[v]=q.id;}}
  for(const k in D.cells){const z=D.cells[k],v=Kz[z.s];if(!v)continue;const c=K[v]||v;const r=z.raum?hol(z.raum):(room(cls(c).raum)||db.rooms[0]).id;cells[k]={c,r,...(D.fach&&D.fach[z.s]?{f:D.fach[z.s]}:{})};(je[c]=je[c]||{})[r]=((je[c]||{})[r]||0)+1;}
  /* Wer schon einen Sitzplan im allgemeinen Raum hat, findet ihn auch im neuen Raum wieder */
  const kop={};for(const c in je)for(const r in je[c]){const q=alt.p[r]&&db.plans[c+'|'+alt.p[r]];if(q&&q.desks.length&&!db.plans[c+'|'+r]){const p=clone(q);p.hist=[];db.plans[c+'|'+r]=p;{const o=ohneIn(cls(c),alt.p[r]);if(o.length)cls(c).ohne[r]=[...o];}kop[c+'|'+r]=JSON.stringify(p);}}alt.p=kop;
  for(const id of alt.k)cls(id).raum=Object.entries(je[id]).sort((a,b)=>b[1]-a[1])[0][0];
  db.tt.per=D.per;db.tt.cells=cells;db.tt.echt=!!D.zeiten||!!db.tt.echt;S.ttAlt=alt;S.auto=null;if(!cls()){const e=Object.keys(je)[0];db.set.cid=e;db.set.rid=cls(e).raum||db.rooms[0].id;}
  save();MODS.length=0;malFenster();render();mStundenplan();toast('Stundenplan importiert'+(alt.k.length?', '+mehr(alt.k.length,'Klasse','Klassen')+' neu angelegt':''));
}
function planZurueck(){const a=S.ttAlt;if(!a)return;S.ttAlt=null;db.tt=a.tt;for(const k in a.p)if(JSON.stringify(db.plans[k])===a.p[k])delete db.plans[k];for(const[id,n]of a.um){const r=room(id);if(r)r.name=n;}db.classes=db.classes.filter(c=>!a.k.includes(c.id)||c.students.length);db.rooms=db.rooms.filter(r=>!a.r.includes(r.id)||Object.keys(db.plans).some(k=>k.endsWith('|'+r.id)));
  if(!cls()){db.set.cid=(db.classes[0]||{}).id||null;}if(!room())db.set.rid=db.rooms[0].id;S.auto=null;save();render();neu();toast('Der vorige Stundenplan ist wieder da');}
/* ----- Namenslisten ----- */
function namenAusTabelle(R){
  for(let i=0;i<Math.min(R.length,8);i++){const r=R[i].map(nrm),f=x=>r.findIndex(c=>x.test(c)),v=f(/^(vor|ruf)namen?$|^firstname$/),n=f(/^(nach|familien)?namen?$|^lastname$|^schueler(in|innen)?(name)?$/),k=f(/^(klassen?|lerngruppe|kurs|klassenname)$/),g=f(/^(geschlecht|gender|mw|wm|sex)$/);if(v<0&&(n<0||R[i].length>1&&k<0&&g<0&&!/nachname|schueler/.test(r[n])))continue;
    const G={};for(const q of R.slice(i+1)){let a=(q[v]||'').trim(),b=(q[n]||'').trim();if(v<0){const m=/^([^,]+),\s*(.+)$/.exec(b);if(m){b=m[1];a=m[2];}else{const T=b.split(/\s+/);a=T.shift();b=T.join(' ');}}if(!a)continue;const s=nrm(q[g]),kl=(q[k]||'').trim();(G[kl]=G[kl]||[]).push({vor:a,nach:b,...(/^(m|j|maennlich|junge)$/.test(s)?{g:'m'}:/^(w|f|weiblich|maedchen)$/.test(s)?{g:'w'}:{})});}
    const N=Object.entries(G).map(([kl,l])=>({kl,l}));if(N.length)return N.sort((a,b)=>a.kl.localeCompare(b.kl,'de',{numeric:true}));}
  return null;
}
function mNamenImport(N){
  const Z=N.map(x=>x.kl?klPasst({name:x.kl,kl:[x.kl],fach:'',einzeln:true})||'neu:'+x.kl:(cls()||{}).id||'neu:Neue Klasse');
  fenster('Namen importieren',()=>{const K=db.classes.filter(c=>!c.alt);return[h('p',{},h('b',{},mehr(N.reduce((a,x)=>a+x.l.length,0),'Name','Namen')+' gefunden. '),'Schau kurz, ob die Klassen stimmen. Wer schon in der Klasse ist, kommt nicht doppelt.'),
    N.map((x,i)=>h('div',{class:'li imp'},h('div',{class:'g'},h('b',{},x.kl||'Namensliste'),h('small',{},mehr(x.l.length,'Name','Namen')+': '+x.l.slice(0,3).map(s=>s.vor).join(', ')+(x.l.length>3?' …':''))),auswahl([...K.map(c=>[c.id,c.name]),['neu:'+(x.kl||'Neue Klasse'),'Neu: '+(x.kl||'Neue Klasse')],['','Weglassen']],Z[i],v=>{Z[i]=v;neu();},'Klasse für '+(x.kl||'die Liste')))),
    h('div',{class:'row',style:'margin-top:18px'},h('button',{class:'btn strong',disabled:!Z.some(Boolean),on:{click:()=>{let n=0,erst=null;N.forEach((x,i)=>{if(!Z[i])return;let c=cls(Z[i]);if(Z[i].startsWith('neu:')){c=db.classes.find(q=>q.neuImp===Z[i]);if(!c){c={id:uid(),name:Z[i].slice(4),raum:db.rooms[0].id,students:[],rels:[],wuensche:[],neuImp:Z[i]};db.classes.push(c);}}erst=erst||c;let m=0;
        for(const s of x.l){if(c.students.some(q=>q.vor.toLowerCase()===s.vor.toLowerCase()&&(q.nach||'').toLowerCase()===s.nach.toLowerCase()))continue;c.students.push({id:uid(),...s});m++;}if(m)c.gok=false;erkenneG(c);n+=m;});for(const c of db.classes)delete c.neuImp;MODS.length=0;malFenster();if(erst&&(!S.start||!cls()))waehle(erst.id,null,true);save();render();toast(mehr(n,'Name','Namen')+' importiert');if(!db.set.pin&&!db.set.pinFrage){db.set.pinFrage=true;save();mPin(true);}}}},'Übernehmen'),h('button',{class:'btn',on:{click:zu}},'Abbrechen'))];},{w:620,fest:true});
}
/* ----- Sicherung ----- */
const druck=typeof File==='function';
async function teile(blob,name){
  try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare&&navigator.canShare({files:[f]})&&matchMedia('(pointer: coarse)').matches){await navigator.share({files:[f]});return true;}}
  catch(e){if(e&&e.name==='AbortError')return false;}
  const u=URL.createObjectURL(blob),a=h('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return true;
}
async function sichern(){
  const blob=new Blob([JSON.stringify({app:'sitzplan',v:3,am:now().toISOString(),db:{...db,set:{...db.set,pin:null}},fotos})],{type:'application/json'});
  if(await teile(blob,'Sitzplan-Sicherung '+today()+'.json')){db.set.backup=+now();save();toast('Sicherung erstellt');renderBann();neu();}
}
function mSicherung(){
  fenster('Sicherung',()=>[
    h('p',{},(odAn()?'Der gemeinsame Stand liegt in OneDrive. Zusätzlich kannst du ihn als Datei sichern. ':'Die Daten liegen nur auf diesem Gerät. ')+'Die Sicherung ist eine Datei mit allen Klassen, Noten, Notizen und Fotos. Auf dem iPad im Teilen-Menü OneDrive wählen.'),
    h('p',{class:'pru'},'Die Datei enthält Schülerdaten. Bitte nur in deinem dienstlichen OneDrive ablegen und nie bei GitHub hochladen.'),
    h('div',{class:'row'},db.classes.length?h('button',{class:'btn strong',on:{click:sichern}},ic('teilen',20),'Jetzt sichern'):null,h('button',{class:'btn',on:{click:()=>dateiWahl('.json,application/json,text/plain',einlesen)}},'Sicherung einlesen')),
    h('p',{class:'leise',style:'margin-top:14px'},db.set.backup?'Letzte Sicherung: '+dLang(isoOf(new Date(db.set.backup))):'Bisher gibt es keine Sicherung.'),
    h('h3',{},'Automatische Kopien auf diesem Gerät'),h('p',{class:'leise'},'Zusätzlich merkt sich die App den Stand der letzten sieben Tage, an denen du sie benutzt hast, ohne Fotos. Das hilft nach einem Versehen, ersetzt aber nicht die Sicherung.'),
    h('button',{class:'btn',on:{click:mKopien}},'Kopien ansehen')],{w:640});
}
async function mKopien(){
  const l=(await Store.req('kv','readonly',o=>o.getAllKeys())||[]).filter(k=>String(k).startsWith('kopie:')).sort().reverse();
  fenster('Automatische Kopien',()=>l.length?l.map(k=>h('div',{class:'li'},h('div',{class:'g'},'Stand vom '+dLang(k.slice(6))),h('button',{class:'btn small',on:{click:async()=>{const d=await Store.get('kv',k);if(await frage('Diesen Stand zurückholen?','Alles, was danach eingetragen wurde, geht verloren.','Zurückholen','Abbrechen',true))uebernimm(d,null);}}},'Zurückholen'))):h('p',{},'Noch keine Kopien vorhanden.'),{w:560});
}
async function einlesen(f){
  let d;try{d=JSON.parse(await f.text());}catch(e){return hinweis('Das hat nicht geklappt','Die Datei lässt sich nicht lesen. Wähl eine Datei, die mit „Sitzplan-Sicherung“ beginnt.');}
  if(!d||d.app!=='sitzplan'||!d.db||!Array.isArray(d.db.classes))return hinweis('Das hat nicht geklappt','Das ist keine Sicherung aus dieser App. Wähl eine Datei, die mit „Sitzplan-Sicherung“ beginnt.');
  if(db.classes.length&&!await frage('Sicherung einlesen?','Die Sicherung vom '+dLang(d.am.slice(0,10))+(odAn()?' ersetzt alles, was jetzt gespeichert ist, über OneDrive auch auf deinen anderen Geräten.':' ersetzt alles, was jetzt auf diesem Gerät gespeichert ist.'),'Ersetzen','Abbrechen',true))return;
  uebernimm(d.db,d.fotos||{});
}
async function uebernimm(neuDb,neuFotos){
  const pin=db.set.pin;db=Object.assign(leereDaten(),neuDb);db.set=Object.assign(leereDaten().set,db.set,{pin});pflege();
  if(neuFotos){fotos={};try{await Store.req('fotos','readwrite',o=>o.clear());for(const k in neuFotos)if(String(neuFotos[k]).startsWith('data:image/')){fotos[k]=neuFotos[k];await Store.put('fotos',k,neuFotos[k]);}}catch(e){toast('Die Fotos konnten nicht alle gespeichert werden');}}
  S.undo=[];if(!cls())db.set.cid=(db.classes[0]||{}).id||null;if(!room())db.set.rid=db.rooms[0].id;MODS.length=0;malFenster();save();setMode('');toast('Die Daten sind wieder da');
}
function renderBann(){
  const b=$('#ban');b.hidden=true;b.replaceChildren();
  if(S.ohneSpeicher){b.append(h('span',{},'Nur zum Ausprobieren: Hier wird nichts dauerhaft gespeichert.'),btn('Verstanden',()=>{S.ohneSpeicher=false;renderBann();}));b.hidden=false;return;}
  if(S.entwurf)return;
  {const p=plan();if(p&&p.neu&&!S.mode){b.append(h('span',{},'Die neue Sitzordnung aus deinem Entwurf gilt jetzt.'),btn('Gut',()=>{delete p.neu;save();renderBann();},'strong'),btn('Umzug zeigen',umzugZeigen),btn('Alte zurückholen',alteZurueck));b.hidden=false;return;}}
  const ps=S.startNein===autoKey()||S.lern||S.mode?null:planStunde();
  if(ps){b.append(h('span',{},'Laut Stundenplan: '+uName(cls(ps.c),ps.f)+(room(ps.r)?' im '+room(ps.r).name:'')+', '+(ps.p+1)+'. Stunde. Jetzt starten?'),btn('Stunde starten',()=>stundeStarten(ps.c,ps.r,ps.f),'strong'),btn('Nicht jetzt',()=>{S.startNein=autoKey();renderBann();}));b.hidden=false;return;}
    if(!db.lessons.some(l=>l.start>db.set.backup))return;
  const t=now(),tage=(+t-(db.set.backup||Math.min(...db.lessons.map(l=>l.start))))/864e5;
  if(!(tage>=7||t.getDay()===5&&tage>=1)||db.set.snooze>+t)return;
  b.append(h('span',{},'Zeit für die Sicherung nach OneDrive'),btn('Jetzt sichern',sichern,'strong'),btn('Morgen',()=>{db.set.snooze=+t+20*3600e3;save();renderBann();}));b.hidden=false;
}
/* ===== PDF: Seiten werden gezeichnet und als Bild eingebettet ===== */
function pdfAus(seiten,gross=1){
  const enc=new TextEncoder(),teile=[],off=[];let n=0;const w=x=>{const b=typeof x==='string'?enc.encode(x):x;teile.push(b);n+=b.length;};
  const obj=(i,f)=>{off[i]=n;w(i+' 0 obj\n');f();w('\nendobj\n');};
  w('%PDF-1.4\n%');w(new Uint8Array([226,227,207,211,10]));
  const N=seiten.length;obj(1,()=>w('<</Type/Catalog/Pages 2 0 R>>'));obj(2,()=>w(`<</Type/Pages/Count ${N}/Kids[${seiten.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`));
  seiten.forEach((cv,i)=>{
    const quer=cv.width>cv.height,W=(quer?841.89:595.28)*gross,H=(quer?595.28:841.89)*gross,bin=atob(cv.toDataURL('image/jpeg',.9).split(',')[1]),b=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)b[k]=bin.charCodeAt(k);
    const c=`q ${W} 0 0 ${H} 0 0 cm /B Do Q`;
    obj(3+i*3,()=>w(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents ${4+i*3} 0 R/Resources<</XObject<</B ${5+i*3} 0 R>>>>>>`));
    obj(4+i*3,()=>w(`<</Length ${c.length}>>stream\n${c}\nendstream`));
    obj(5+i*3,()=>{w(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`);w(b);w('\nendstream');});
  });
  const x=n,M=3+N*3;w(`xref\n0 ${M}\n0000000000 65535 f \n`);for(let i=1;i<M;i++)w(String(off[i]).padStart(10,'0')+' 00000 n \n');w(`trailer<</Size ${M}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(teile,{type:'application/pdf'});
}
function seite(quer,f=1){const c=document.createElement('canvas');c.width=(quer?2106:1488)*f;c.height=(quer?1488:2106)*f;const x=c.getContext('2d');x.scale(f,f);x.fillStyle='#fff';x.fillRect(0,0,2106,2106);x.fillStyle='#1a1a1a';x.textBaseline='alphabetic';return{c,x};}
const dateiName=t=>t.replace(/[^\p{L}\d ._-]/gu,'');
const bild=src=>new Promise(ok=>{if(!src)return ok(null);const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src;});
async function schriften(){try{await Promise.all(['500 28px Barlow','600 28px Barlow'].map(f=>document.fonts.load(f,'Aäğş')));}catch(e){}}
/* art 'vertretung': nur Namen und Plätze, keine Fotos, Zeichen, Noten, Beziehungen und kein Sonderplatz.
   art 'aushang': DIN A3 für die Wand, große Fotos, nur Vornamen, kein Sonderplatz. */
async function pdfPlan(art){
  const ver=art==='vertretung',aus=art==='aushang',c=cls(),r=room(),p0=plan();if(!p0||!Object.keys(p0.seats).length)return toast('Hier sitzt noch niemand');const p=art?ohneS(p0):p0,unten=ver?210:0;
  await schriften();const{c:cv,x}=seite(true,aus?1.5:1),bilder={};for(const d of p.desks){const s=p.seats[d.id];if(!ver&&fotos[s])bilder[s]=await bild(fotos[s]);}
  x.font='600 '+(aus?84:64)+'px Barlow';x.fillText(ver?'Sitzplan für die Vertretung, '+uName(c):'Sitzplan '+uName(c),90,120);x.font='500 30px Barlow';x.fillStyle='#55585c';x.fillText(aus?r.name:r.name+', Stand '+dMittel(today())+', '+mehr(Object.keys(p.seats).length,'Schüler','Schüler')+(db.set.flip?', Blick von hinten':', Blick vom Pult'),90,166);
  const pq=pultVon(r),dq=r.digi&&digiVon(r),bx=[huelle(p.desks,p),huelle([pq],{dw:pq.w,dh:pq.h}),...(dq?[huelle([dq],{dw:dq.w,dh:dq.h})]:[])],ea=bx.flatMap(b=>[vp({x:b.x0,y:b.y0}),vp({x:b.x1,y:b.y1})]),x0=Math.min(...ea.map(e=>e.x))-22,x1=Math.max(...ea.map(e=>e.x))+22,y0=Math.min(...ea.map(e=>e.y))-24,y1=Math.max(...ea.map(e=>e.y))+44;
  const k=Math.min((2106-180)/(x1-x0),(1488-290-unten)/(y1-y0),aus?2.4:1.75),ox=(2106-(x1-x0)*k)/2-x0*k,oy=215+(1488-275-unten-(y1-y0)*k)/2-y0*k;
  const T=(v,f)=>{x.save();x.translate(v.x*k+ox,v.y*k+oy);x.scale(k,k);x.rotate((v.r||0)*PI/180);f();x.restore();};
  x.lineWidth=2.5;x.strokeStyle='#1a1a1a';x.lineJoin='round';
  T(vp(pq),()=>{if(Math.abs(vp(pq).r)>95)x.rotate(PI);x.fillStyle='#fff3bf';const q=new Path2D(skizze(-pq.w/2,-pq.h/2,pq.w,pq.h,'pdfpult'));x.fill(q);x.stroke(q);x.fillStyle='#1a1a1a';x.font='600 26px Barlow';x.textAlign='center';x.fillText('Pult',0,9);});
  if(dq)T(vp(dq),()=>{if(Math.abs(vp(dq).r)>95)x.rotate(PI);const q=new Path2D(skizze(-dq.w/2,-dq.h/2,dq.w,dq.h,'pdfdigi'));x.fillStyle='#dbe4f5';x.fill(q);x.stroke(q);x.fillStyle='#1a1a1a';x.font='600 20px Barlow';x.textAlign='center';x.fillText('Digitaltafel',0,7);});
  for(const d of p.desks){const v=vp(d),s=!d.sonder&&stu(p.seats[d.id],c),{dw:W,dh:H}=dm(d,p),q=Math.round(v.r/90);
    T(v,()=>{x.globalAlpha=s?1:.4;const w2=quer(d)?H:W,h2=quer(d)?W:H,st=new Path2D();st.addPath(new Path2D(skizze(-w2*.23,-h2/2-14,w2*.46,20,d.id+'s')),new DOMMatrix().rotate(d.q||0));const t=new Path2D(skizze(-W/2+1.5,-H/2+1.5,W-3,H-3,d.id));x.fillStyle='#dceefb';x.fill(st);x.stroke(st);x.fillStyle='#fff';x.fill(t);if(!d.sonder&&TFA[d.tf]){const ga=x.globalAlpha;x.globalAlpha=ga*.3;x.fillStyle=TFA[d.tf][1];x.fill(t);x.globalAlpha=ga;}x.stroke(t);
      if(!s){if(d.sonder){x.globalAlpha=1;if(Math.abs(v.r)>95)x.rotate(PI);x.fillStyle='#55585c';x.textAlign='center';x.font='500 17px Barlow';x.fillText('Sonderplatz',0,6);}return;}x.rotate(-q*PI/2);const iw=Math.abs(q)%2?H:W,ih=Math.abs(q)%2?W:H,b=bilder[s.id],n=kurz(s,c);x.fillStyle='#1a1a1a';x.textAlign='center';let f=aus&&!b?34:26;do{x.font=f+'px Barlow';f--;}while(x.measureText(n).width>iw-12&&f>10);
      if(aus){if(b){const g=Math.min(ih-38,iw-14),o=-(g+26)/2;x.save();x.beginPath();x.arc(0,o+g/2,g/2,0,2*PI);x.stroke();x.clip();x.drawImage(b,-g/2,o,g,g);x.restore();x.fillText(n,0,o+g+24);}else x.fillText(n,0,10);return;}
      if(b){const g=Math.min(ih-46,iw*.6);x.fillText(n,0,-ih/2+30);x.save();x.beginPath();x.arc(0,-ih/2+40+g/2,g/2,0,2*PI);x.stroke();x.clip();x.drawImage(b,-g/2,-ih/2+40,g,g);x.restore();}
      else{x.fillText(n,0,4);if(s.nach){x.fillStyle='#55585c';let g=17;do{x.font='500 '+g+'px Barlow';g--;}while(x.measureText(s.nach).width>iw-12&&g>8);x.fillText(s.nach,0,28);}}});}
  schilder(p).forEach(({t,text,eigen})=>{const b=eckeLO(t,p),f=tischFarbe(t);T({x:b.x,y:b.y},()=>{x.textAlign='center';x.font='600 18px Barlow';const w=eigen?Math.max(30,x.measureText(text).width+20):30,m=w/2-15;x.fillStyle=f===null?'#1a1a1a':TFA[f][1];x.beginPath();x.arc(0,eigen?-10:0,15,PI/2,PI*1.5);x.arc(2*m,eigen?-10:0,15,-PI/2,PI/2);x.closePath();x.fill();x.fillStyle=f===2||f===1?'#1a1a1a':'#fff';x.fillText(text,m,eigen?-3.5:6.5);});});
  if(waende(r).some(w=>w.t==='tafel'&&w.s===2)){x.fillStyle='#55585c';x.textAlign='center';x.font='500 26px Barlow';x.fillText('Tafel',1053,db.set.flip?205:ver?Math.min(1262,y1*k+oy+8):1462);}
  if(ver){x.textAlign='left';x.fillStyle='#1a1a1a';x.strokeStyle='#8a969e';x.lineWidth=2;x.font='500 30px Barlow';for(const[t,y]of[['Es fehlen:',1330],['Bemerkungen:',1400]]){x.fillText(t,90,y);x.beginPath();x.moveTo(300,y+6);x.lineTo(2016,y+6);x.stroke();}}
  x.textAlign='left';await teile(pdfAus([cv],aus?1.41422:1),dateiName((ver?'Vertretung ':aus?'Aushang ':'Sitzplan ')+c.name+' '+r.name)+'.pdf');
}
async function pdfBericht(sid,fa=fachJetzt(classOf(sid))){
  const c=classOf(sid),s=stu(sid,c),ep=curEpoch(),st=stats(c.id,ep,fa),a=st[sid],ls=lessonsOf(c.id,ep,fa),fin=finL(ep,sid,fa);await schriften();
  const S1=[];let P,x,y;const neuS=()=>{P=seite(false);x=P.x;S1.push(P.c);y=130;},platz=n=>{if(y+n>2010)neuS();},M=100,B=1488-2*M;neuS();
  const text=(t,f,farb='#1a1a1a',zh=40,ein=0)=>{x.font=f;x.fillStyle=farb;let z='';const aus=()=>{platz(zh);x.font=f;x.fillStyle=farb;x.fillText(z,M+ein,y);y+=zh;};for(const w of String(t).split(/\s+/)){const q=z?z+' '+w:w;if(x.measureText(q).width>B-ein&&z){aus();z=w;}else z=q;}if(z)aus();};
  const titel=t=>{y+=26;platz(110);text(t,'600 42px Barlow','#1a1a1a',52);};
  const f=await bild(fotos[sid]);if(f){x.save();x.beginPath();x.arc(1488-M-105,180,105,0,2*PI);x.clip();x.drawImage(f,1488-M-210,75,210,210);x.restore();}
  text(ganz(s),'600 72px Barlow','#1a1a1a',62);text('Klasse '+c.name+', '+(faecherAlle(c).length>1&&fa?fachZeig(fa)+', ':'')+ep.name,'500 30px Barlow','#55585c',40);text(dMittel(ep.from)+' bis '+dMittel(ep.to)+', Stand '+dMittel(today()),'500 30px Barlow','#55585c',58);
  y=Math.max(y,310);const kach=[[zahl(a.pts),'Punkte Mitarbeit'],[fin||kNote(noten(st)[sid]),fin?'Note':'Notenvorschlag'],[a.fehl+' von '+ls.length,'Stunden gefehlt']];
  x.fillStyle='#f1f6fb';x.fillRect(M,y-10,B,150);kach.forEach(([p,q],i)=>{const X=M+40+i*(B/3);x.fillStyle='#1a1a1a';x.font='600 66px Barlow';x.fillText(p,X,y+64);x.font='500 28px Barlow';x.fillStyle='#55585c';x.fillText(q,X,y+108);});y+=200;
  const zeile=(l,w)=>{platz(50);x.font='500 31px Barlow';x.fillStyle='#1a1a1a';x.fillText(l,M,y);x.font='600 31px Barlow';x.textAlign='right';x.fillText(String(w),1488-M,y);x.textAlign='left';x.fillStyle='#d5dce5';x.fillRect(M,y+14,B,2);y+=52;};
  titel('Mitarbeit und Hausaufgaben');zeile('Plus',a.p);zeile('Minus',a.m);zeile('Neutral (Kreis)',a.o);zeile('Hausaufgabe fehlte',a.h);
  titel('Verhalten');zeile('Positiv aufgefallen (Daumen hoch)',a.u);zeile('Negativ aufgefallen (Daumen runter)',a.d);
  titel('Notizen');const no=db.notes.filter(n=>n.s===sid&&(epochAt(isoOf(new Date(n.t)))||{}).id===ep.id).sort((p,q)=>p.t-q.t);
  if(!no.length)text('Keine Notizen in dieser Epoche.','500 30px Barlow','#55585c',44);for(const n of no){platz(90);text(dKurz(isoOf(new Date(n.t))),'600 27px Barlow','#55585c',38);text(n.txt,'500 31px Barlow','#1a1a1a',42);y+=14;}
  const um=(c.wechsel||[]).filter(e=>epochAt(e.d)===ep&&e.zuege.some(z=>z.s===sid));if(um.length){titel('Sitzplatz');/* ohne Namen der Nachbarn, der Bericht geht ins Elterngespräch */for(const e of um){text(dKurz(e.d)+' umgesetzt.'+(e.grund?' Grund: '+e.grund+'.':'')+(e.erg?' Ergebnis: '+ERG[e.erg]+'.':''),'500 30px Barlow','#1a1a1a',42);}}
  titel('Stunde für Stunde');const W={'+':'Plus','-':'Minus',o:'Kreis',H:'Hausaufgabe fehlt',u:'Verhalten positiv',d:'Verhalten negativ'};let etwas=false;
  for(const l of ls){const z={};l.ev.filter(e=>e.s===sid&&W[e.k]).forEach(e=>z[e.k]=(z[e.k]||0)+1);const t=l.abs.includes(sid)?'gefehlt':Object.entries(z).map(([k,n])=>(n>1?n+' × ':'')+W[k]).join(', ');if(!t)continue;etwas=true;platz(44);x.font='600 28px Barlow';x.fillStyle='#1a1a1a';x.fillText(dKurz(l.d),M,y);const y0=y;text(t,'500 28px Barlow','#1a1a1a',42,170);if(y<y0)y=y0+42;}
  if(!etwas)text('Keine Einträge.','500 30px Barlow','#55585c',44);
  await teile(pdfAus(S1),dateiName('Bericht '+ganz(s)+' '+c.name)+'.pdf');
}
/* ===== Beispielklasse (alle Namen erfunden) ===== */
function beispiel(){
  const N='Mila Berger,Jonas Klein,Amira Haddad,Finn Wolf,Lea Schmitt,Emir Kaya,Paula Neumann,Noah Fuchs,Sofia Romano,Luis Vogel,Ben Hartmann,Hanna Lorenz,Can Yıldız,Marie Dietz,Tom Seidel,Elif Şahin,Paul Winter,Nele Brandt,David Kowalski,Zoe Arnold,Lina Peters,Oskar Busch,Aylin Doğan,Max Engel,Ida Roth,Leon Kuhn,Clara Simon,Yusuf Demir,Emma Voigt,Felix Graf'.split(',').map(n=>{const i=n.indexOf(' ');return{id:uid(),vor:n.slice(0,i),nach:n.slice(i+1)};});
  const c={id:uid(),name:'Beispiel',raum:db.rooms[0].id,students:N,rels:[],wuensche:[]},id=v=>N.find(s=>s.vor===v).id;db.classes.push(c);
  c.rels=[['Jonas','Finn','schlecht'],['Sofia','David','nie'],['Tom','Max','schlecht'],['Hanna','Can','gut'],['Elif','Clara','gut'],['Mila','Lea','gut'],['Ben','Tom','nie'],['Paula','Nele','gut'],['Marie','Paul','paar'],['Luis','Lina','paar']].map(([a,b,t])=>({a:id(a),b:id(b),t}));
  const maedchen='Mila,Amira,Lea,Paula,Sofia,Hanna,Marie,Elif,Nele,Zoe,Lina,Aylin,Ida,Clara,Emma'.split(',');for(const s of N)s.g=maedchen.includes(s.vor)?'w':'m';
  stu(id('Emma'),c).bed={vorn:true};stu(id('Oskar'),c).bed={tafel:true};
  c.gok=true;c.wechsel=[];c.wuensche=[['Mila','Amira'],['Noah','Emir'],['Zoe','Elif'],['Oskar','Leon'],['Ida','Aylin']].map(([a,b])=>({a:id(a),b:id(b)}));
  db.set.cid=c.id;db.set.rid=c.raum;
  const p=setzePlan(reihen(3,5,5,room(c.raum))),ord=[...p.desks].sort((a,b)=>a.y-b.y||a.x-b.x);ord.forEach((d,i)=>p.seats[d.id]=N[i].id);
  const zwei=db.rooms.find(r=>r.typ==='frei');if(zwei){const D=[];const st=(n,x,y,w=0)=>{const b=block(n,x,y);D.push(...drehGruppe(b,w,{x,y}).map((e,i)=>({id:e.id,x:e.x,y:e.y,r:e.r,g:b[i].g})));};
    st(6,206,186,-8);st(4,556,176);st(4,816,176);st(6,1140,186,8);st(4,236,520,45);for(const y of[478,648])for(const x of[560,730,900])st(1,x,y);const so=uid();D.push({id:so,x:1150,y:560,r:0,g:so,sonder:true});
    const q=setzePlan({desks:D,dw:TW,dh:TH,cfg:null,raster:false,echt:false},c.id,zwei.id);N.forEach((s,i)=>q.seats[D[i].id]=s.id);stimmig(q,zwei);standMerken(q);}
  let z=11;const R=()=>(z=z*16807%2147483647)/2147483647,fleiss=Object.fromEntries(N.map(s=>[s.id,R()])),art=Object.fromEntries(N.map(s=>[s.id,R()]));
  const tage=[];for(let g=1;tage.length<9;g++){const d=new Date(+now()-g*864e5);if([1,3,5].includes(d.getDay()))tage.unshift(+d);}
  for(const t of tage){const l={id:uid(),cid:c.id,rid:c.raum,d:isoOf(new Date(t)),p:2,start:t,end:t+27e5,ev:[],abs:[],note:''};
    for(const s of N){if(R()<.05){l.abs.push(s.id);continue;}const f=fleiss[s.id],dazu=k=>l.ev.push({id:uid(),s:s.id,k,t});if(R()<f)dazu('+');if(R()<f-.35)dazu('+');if(R()<.12*(1.3-f))dazu('-');if(R()<.1)dazu('o');if(R()<.13*(1.2-f))dazu('H');if(R()<(art[s.id]-.6)*.9)dazu('u');if(R()<(.3-art[s.id])*1.3)dazu('d');}
    db.lessons.push(l);nbMerken(l);}
  db.set.backup=+now();save();MODS.length=0;malFenster();waehle(c.id,c.raum,true);standMerken();save();toast('Beispielklasse mit erfundenen Namen. Löschen geht unter Menü, „Schüler“.');
}
