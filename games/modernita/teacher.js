import {configured,request,rpc as call,MAX_CYCLE,csvCell} from './classroom.js?v=m3';

// Pannello docente di Modernità: classi, studenti salvati nel database con QR personale, progressi (turno, consenso, tensione).
// Operazioni add-players ed extend: supabase/modernita-classroom-roster.sql.
// Il backend (supabase/modernita-classroom.sql) restituisce le sessioni con i campi id, label, code, expires, closed, enrollmentOpen.
// L'area docenti resta in italiano. Con config.js vuoto non parte nessuna richiesta di rete: la pagina spiega che il database non è configurato.
let token,openAdd=null;
const $=id=>document.getElementById(id);
const status=$('status');
const ERRORS={
 'not-configured':'Database non configurato: questa copia del gioco non ha un progetto Supabase collegato (vedi docs/BACKEND-MODERNITA.md).',
 'unauthorized':'Account non abilitato come docente, oppure accesso scaduto: esci e rientra.',
 'invalid-session':'Dati della classe non validi: controlla il nome.',
 'session-unavailable':'Classe chiusa o scaduta.',
 'close-first':'Chiudi la classe prima di eliminarla.',
 'invalid-alias':'Codice studente non valido: da 1 a 24 caratteri.',
 'invalid-players':'Elenco studenti non valido: da 1 a 60 codici.',
 'class-full':'La classe ha già 60 studenti.',
 'too-many-sessions':'Hai già 100 classi: elimina quelle vecchie prima di crearne una nuova.',
 'invalid-operation':'Il database non è aggiornato: va applicata la migrazione supabase/modernita-classroom-roster.sql.',
 'Invalid login credentials':'Email o password non corrette.',
 'Email not confirmed':'Email non ancora confermata: apri il messaggio ricevuto e poi accedi.'
};
const say=(msg,kind='info')=>{status.textContent=ERRORS[msg]??msg;status.dataset.kind=msg?kind:'';};
const fail=err=>say(err.message,'error');
// Accesso ricordato su questo dispositivo: si conserva il refresh token di Supabase, non la password.
const AUTH='modernita:teacher-auth';
let refreshToken=null;
function keep(auth){token=auth.access_token;refreshToken=auth.refresh_token??refreshToken;try{localStorage.setItem(AUTH,JSON.stringify({refresh_token:refreshToken}));}catch{/* ignorato */}}
async function renew(){if(!refreshToken)return false;try{keep(await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:refreshToken}));return true;}catch{return false;}}
async function rpc(role,op,data){
 try{return await call(role,op,data,token);}
 catch(err){if(/JWT|expired|unauthorized|401/i.test(err.message)&&await renew())return call(role,op,data,token);throw err;}
}
function el(tag,txt,parent){const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;parent?.append(e);return e;}
function btn(txt,fn,parent,cls){const b=el('button',txt,parent);b.type='button';if(cls)b.className=cls;b.onclick=()=>Promise.resolve(fn()).catch(fail);return b;}
function qr(link,label,parent,cell=4){
 const q=globalThis.qrcode(0,'M');q.addData(link);q.make();
 const box=el('div',null,parent);box.className='qr';box.innerHTML=q.createSvgTag(cell,8);
 const svg=box.querySelector('svg');svg.setAttribute('role','img');svg.setAttribute('aria-label',label);svg.removeAttribute('width');svg.removeAttribute('height');
 return box;
}
const fields=s=>({closed:s.closed??s.closed_at??null,expires:s.expires??s.expires_at,open:s.enrollmentOpen??s.enrollment_open??true});
const isLive=s=>{const f=fields(s);return !f.closed&&Date.parse(f.expires)>Date.now();};
// Link della classe; per uno studente creato dal docente aggiunge codice e chiave personale (entra senza digitare nulla).
const classLink=(code,p)=>{const u=new URL('./',location.href);u.searchParams.set('classe',code);if(p){u.searchParams.set('codice',p.alias);if(p.ticket)u.searchParams.set('chiave',p.ticket);}return u.href;};
const date=v=>new Date(v).toLocaleString('it-IT',{day:'numeric',month:'long',year:'numeric'});
const STATUS={joined:'non ha ancora giocato',playing:'in gioco',interrupted:'interrotto',ended:'finito'};
const indicator=v=>v===null||v===undefined?'–':String(v);
function parseCodes(text){
 const codes=[...new Set(String(text).split('\n').map(x=>x.trim()).filter(Boolean))];
 const bad=codes.filter(c=>c.length>24||/[\u0000-\u001f]/.test(c));
 if(bad.length)throw Error('Codici troppo lunghi (massimo 24 caratteri): '+bad.join(', '));
 if(codes.length>60)throw Error('Al massimo 60 studenti per classe.');
 return codes;
}
const prefixOf=label=>String(label).trim().split(/\s+/)[0].replace(/[^\p{L}\p{N}]/gu,'').slice(0,6).toUpperCase();
const series=(prefix,n,from=1)=>Array.from({length:Math.max(1,Math.min(60,Number(n)||1))},(_,i)=>(prefix.trim()||'S')+'-'+String(i+from).padStart(2,'0')).join('\n');

async function refresh(){
 const {sessions}=await rpc('teacher','list',{});
 const box=$('sessions');box.replaceChildren();
 if(!sessions.length)el('p','Nessuna classe: creane una qui sopra.',box).className='empty';
 for(const s of sessions)await session(s,box);
}

async function session(s,parent){
 const f=fields(s),live=isLive(s),row=el('section',null,parent);row.className='session'+(live?'':' is-closed');row.dataset.id=s.id;row.dataset.code=s.code;
 el('h3',s.label,row);
 el('p',live?(f.open?'Attiva':'Attiva, nuove iscrizioni libere sospese')+' · fino al '+date(f.expires):f.closed?'Chiusa':'Scaduta il '+date(f.expires),row).className='session-state';
 const students=el('div',null,row);students.className='students';
 if(live){
  const add=el('details',null,row);add.className='roster';add.open=s.code===openAdd;
  el('summary','Aggiungi studenti',add);
  el('p','Uno studente per riga: nome e iniziale del cognome oppure un codice (massimo 24 caratteri). Ogni studente viene salvato nella classe con un QR personale: lo inquadra ed entra, senza digitare nulla.',add).className='hint';
  const area=el('textarea',null,add);area.rows=5;area.setAttribute('aria-label','Codici studente, uno per riga');
  const tools=el('div',null,add);tools.className='actions';
  const count=el('input',null,tools);count.type='number';count.min=1;count.max=60;count.value=5;count.setAttribute('aria-label','Quanti codici generare');
  btn('Genera codici',()=>{const n=students.querySelectorAll('tbody tr').length;area.value=series(prefixOf(s.label),count.value,n+1);},tools);
  btn('Salva studenti',async()=>{
   const codes=parseCodes(area.value);if(!codes.length)throw Error('Scrivi almeno un codice.');
   const r=await rpc('teacher','add-players',{id:s.id,aliases:codes});
   area.value='';say(r.added+' studenti aggiunti a '+s.label+'.');await roster(s,students,r.rows);
  },tools,'primary-action');
  const share=el('details',null,row);share.className='roster';
  el('summary','QR unico della classe (ingresso libero)',share);
  const link=classLink(s.code);
  const wrap=el('div',null,share);wrap.className='share';
  qr(link,'QR di accesso alla classe '+s.label,wrap);
  const side=el('div',null,wrap);
  el('p','In alternativa ai QR personali: chi inquadra questo QR scrive da sé un codice ed entra nella classe.',side).className='hint';
  const a=el('a',link,side);a.href=link;a.className='link';
  const actions=el('div',null,side);actions.className='actions';
  btn('Copia link',async()=>{await navigator.clipboard.writeText(link);say('Link copiato.');},actions);
  btn('QR a schermo intero',()=>wrap.querySelector('.qr').requestFullscreen(),actions);
  btn(f.open?'Sospendi l’ingresso libero':'Riapri l’ingresso libero',async()=>{await rpc('teacher',f.open?'pause-enrollment':'resume-enrollment',{id:s.id});await refresh();},actions);
 }
 const tools=el('div',null,row);tools.className='actions';
 if(live){
  btn('Proroga di 30 giorni',async()=>{await rpc('teacher','extend',{id:s.id});await refresh();say('Classe prorogata.');},tools);
  btn('Chiudi classe',async()=>{if(confirm('Chiudere la classe? Gli studenti non potranno più entrare né salvare i progressi.')){await rpc('teacher','close',{id:s.id});await refresh();}},tools);
 }else btn('Elimina classe',async()=>{if(confirm('Eliminare la classe, gli studenti e i progressi registrati?')){await rpc('teacher','delete',{id:s.id});await refresh();}},tools);
 await roster(s,students);
}

// Elenco studenti dal database: codice, turno, consenso, tensione, scheda con QR personale, rimozione; stampa e CSV.
async function roster(s,box,rows){
 rows??=(await rpc('teacher','board',{id:s.id})).rows;
 rows=[...rows].sort((a,b)=>String(a.alias).localeCompare(String(b.alias),'it',{numeric:true}));
 box.replaceChildren();
 const live=isLive(s);
 if(!rows.length){el('p',live?'Nessuno studente: aggiungili qui sotto.':'Nessuno studente.',box).className='empty';return;}
 const ended=rows.filter(p=>p.status==='ended'||p.finished>0).length;
 el('p',rows.length+' studenti · '+ended+' hanno finito la partita',box).className='session-state';
 const wrap=el('div',null,box);wrap.className='table-wrap';
 const table=el('table',null,wrap);table.setAttribute('aria-label','Studenti di '+s.label);const head=el('tr',null,el('thead',null,table));
 for(const h of ['Codice','Turno','Consenso','Tensione','Stato','Azioni']){const th=el('th',h,head);th.scope='col';}
 const body=el('tbody',null,table);
 for(const p of rows){
  const tr=el('tr',null,body);const name=el('th',p.alias,tr);name.scope='row';
  const turn=el('td',null,tr);el('span',p.cycle+'/'+MAX_CYCLE,turn);const bar=el('progress',null,turn);bar.max=MAX_CYCLE;bar.value=p.cycle;bar.setAttribute('aria-label','Turno di '+p.alias);
  el('td',indicator(p.consent),tr);el('td',indicator(p.tension),tr);
  const state=el('td',STATUS[p.status]??p.status,tr);
  // Partite precedenti (dopo Ricomincia): restano visibili, il turno attuale riparte da 0. Dati dalla migrazione modernita-classroom-restart.sql.
  if(p.restarts>0){const prev=el('small',null,state);prev.className='previous';prev.textContent='Ricominciata '+p.restarts+(p.restarts===1?' volta':' volte')+' · turno massimo '+(p.bestCycle??p.cycle)+'/'+MAX_CYCLE+(p.finished?' · partite finite: '+p.finished:'');}
  const cell=el('td',null,tr);cell.className='row-actions';
  if(live&&p.ticket)btn('Link',()=>copy(classLink(s.code,p),'Link di '+p.alias+' copiato.'),cell,'small').setAttribute('aria-label','Copia il link di '+p.alias);
  if(live&&p.ticket)btn('QR',()=>{const big=cell.querySelector('.qr');if(big)big.remove();else qr(classLink(s.code,p),'QR di '+p.alias,cell,3);},cell,'small').setAttribute('aria-label','Mostra il QR di '+p.alias);
  btn('Rimuovi',async()=>{if(confirm('Rimuovere '+p.alias+' e i suoi progressi?')){await rpc('teacher','remove-player',{id:s.id,player:p.player});await roster(s,box);}},cell,'small').setAttribute('aria-label','Rimuovi '+p.alias);
 }
 const cards=el('div',null,box);cards.className='cards';cards.hidden=true;
 const tools=el('div',null,box);tools.className='actions';
 btn('Aggiorna',()=>roster(s,box),tools);
 const withKey=rows.filter(p=>p.ticket);
 if(live&&withKey.length){
  btn('Schede con QR ('+withKey.length+')',()=>{
   if(!cards.hidden){cards.hidden=true;return;}
   cards.replaceChildren();
   for(const p of withKey)card(s,p,cards);
   cards.hidden=false;
  },tools);
  btn('Stampa schede',()=>{
   cards.replaceChildren();
   for(const p of withKey)card(s,p,cards);
   cards.hidden=false;document.body.classList.add('printing');box.closest('.session').classList.add('print-target');print();
  },tools);
 }
 if(live&&withKey.length)btn('Copia tutti i link',()=>copy(withKey.map(p=>p.alias+': '+classLink(s.code,p)).join('\n'),withKey.length+' link copiati: incollali nel registro o in un messaggio.'),tools);
 btn('Scarica CSV',()=>{
  const csv=['codice,turno,stato,consenso,tensione,ripartenze,turno massimo,partite finite,link',...rows.map(p=>[csvCell(p.alias),p.cycle,p.status,p.consent??'',p.tension??'',p.restarts??0,p.bestCycle??p.cycle,p.finished??(p.status==='ended'?1:0),p.ticket&&live?csvCell(classLink(s.code,p)):''].join(','))].join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='progressi-'+s.label.replace(/\W+/g,'-')+'.csv';a.click();URL.revokeObjectURL(a.href);
 },tools);
}
// Scheda studente: QR, nome, classe e link scritto (se la fotocamera non legge il QR).
function card(s,p,parent){
 const link=classLink(s.code,p),c=el('figure',null,parent);c.className='card';
 qr(link,'QR di '+p.alias,c,3);el('figcaption',p.alias,c);el('small',s.label,c);
 const a=el('a',link,c);a.href=link;a.className='card-link';
 btn('Copia link',()=>copy(link,'Link di '+p.alias+' copiato.'),c,'small no-print');
}
async function copy(text,done){
 try{await navigator.clipboard.writeText(text);say(done,'ok');}
 catch{prompt('Copia il link:',text);}
}
addEventListener('afterprint',()=>{document.body.classList.remove('printing');document.querySelectorAll('.print-target').forEach(n=>n.classList.remove('print-target'));});

// Dopo l'accesso: elenco delle classi e controllo del database. L'abilitazione come docente avviene nel database
// (vedi supabase/modernita-owner-activation.sql): qui non si chiama nessuna funzione di attivazione.
async function enter(){
 await refresh();
 $('panel').hidden=false;$('login').hidden=true;$('intro').hidden=true;
 await checkDatabase();
}
// La migrazione roster c'è se add-players risponde con un errore di validazione invece di "invalid-operation".
async function checkDatabase(){
 const box=$('db-warning');box.hidden=true;
 const live=[...document.querySelectorAll('.session')].find(n=>!n.classList.contains('is-closed'));
 if(!live)return;
 try{await rpc('teacher','add-players',{id:live.dataset.id,aliases:[]});}
 catch(err){if(err.message==='invalid-operation')box.hidden=false;}
}
$('login').onsubmit=async e=>{
 e.preventDefault();
 try{
  const data=Object.fromEntries(new FormData(e.target));
  say('Accesso in corso…');
  keep(await request('/auth/v1/token?grant_type=password',data));
  await enter();say('');
 }catch(err){fail(err);}
};
$('create').onsubmit=async e=>{
 e.preventDefault();
 const submit=e.submitter;if(submit)submit.disabled=true;
 try{
  const form=new FormData(e.target),label=String(form.get('label')).trim(),codes=parseCodes(form.get('students')??'');
  const code=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  say('Salvataggio della classe…');
  // Il seme della partita è un intero a 31 bit: uguale per tutta la classe, scelto qui e non dal motore.
  const created=await rpc('teacher','create',{label,code,days:30,seed:crypto.getRandomValues(new Uint32Array(1))[0]%2**31});
  let added=0;
  if(codes.length){
   try{added=(await rpc('teacher','add-players',{id:created.id,aliases:codes})).added;}
   catch(err){
    // La classe è salvata ma gli studenti no: l'elenco resta nel modulo per riprovare.
    e.target.label.value='';await refresh();
    throw Error('Classe «'+label+'» salvata, ma gli studenti NON sono stati salvati: '+(ERRORS[err.message]??err.message)+' L’elenco è rimasto nel modulo.');
   }
  }
  openAdd=added?null:code;e.target.reset();await refresh();
  // Verifica: rilegge dal database ciò che è stato salvato.
  const saved=document.querySelector('.session[data-code="'+code+'"]');
  if(!saved)throw Error('La classe non risulta salvata: riprova o controlla l’accesso.');
  say(added?'Classe «'+label+'» salvata con '+added+' studenti. Puoi ritrovarla anche da un altro computer.':'Classe «'+label+'» salvata. Aggiungi gli studenti dalla sua scheda.','ok');
 }catch(err){fail(err);}
 finally{if(submit)submit.disabled=false;}
};
$('generate').onclick=()=>{const f=$('create');f.students.value=series(prefixOf(f.label.value),f.count.value);};
$('refresh').onclick=()=>refresh().catch(fail);
$('logout').onclick=()=>{token=null;refreshToken=null;try{localStorage.removeItem(AUTH);}catch{/* ignorato */}$('panel').hidden=true;$('login').hidden=false;$('intro').hidden=false;$('sessions').replaceChildren();say('');};
$('signup').onclick=async()=>{
 const form=$('login');if(!form.reportValidity())return;
 try{const data=Object.fromEntries(new FormData(form));if(data.password.length<12)throw Error('Usa almeno 12 caratteri per la password.');await request('/auth/v1/signup',data);say('Controlla la posta e conferma il tuo indirizzo, poi accedi da questa pagina. Per usare l’area docenti il tuo account deve essere abilitato dal titolare del progetto.','ok');}catch(err){fail(err);}
};
// Database non configurato (config.js vuoto): modalità locale. Niente accesso, niente richieste di rete.
if(!configured){
 $('login').hidden=true;$('intro').hidden=true;$('no-db').hidden=false;
}else{
 // Accesso ricordato: alla riapertura della pagina si rientra senza password.
 (async()=>{
  try{refreshToken=JSON.parse(localStorage.getItem(AUTH)||'null')?.refresh_token??null;}catch{refreshToken=null;}
  if(!refreshToken)return;
  say('Accesso in corso…');
  if(await renew()){try{await enter();say('');}catch(err){fail(err);}}
  else{try{localStorage.removeItem(AUTH);}catch{/* ignorato */}say('');}
 })();
}
