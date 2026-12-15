/* La città moderna — area docente: classi, studenti, sessioni, QR e classifica. Copiata da Anno Mille (gioco/docente.js)
 * con la chiave di gioco 'modernita'; pannello del test finale «La catena della modernità» (contenuti in test-finale.js). */
(function(){
'use strict';
const C=FeudoClassroom.make({game:'modernita',max:100,storage:'moderna:classe:docente'}),$=id=>document.getElementById(id);
let token=null,rows=[],timer=null,closeArmed=false,classes=[],linkOf=new Map(),students=[],expected=new Map(),removeArmed=null,sessionList=[],creating=null;
const links=new Map(),select=$('sessions'),board=$('rank');
const status=t=>{$('teacher-status').textContent=t;};
function stop(){if(typeof resetTest==='function')resetTest();students=[];expected=new Map();$('roster').replaceChildren();$('roster-class').replaceChildren();$('cards').hidden=true;classes=[];linkOf=new Map();$('class-list').replaceChildren();$('class-select').replaceChildren();links.clear();$('qr-panel').hidden=true;$('qr-missing').hidden=true;$('class-access').hidden=true;$('class-activate-box').hidden=true;$('class-qr').replaceChildren();sessionList=[];$('session-qr').replaceChildren();token=null;clearInterval(timer);timer=null;$('teacher-area').hidden=true;$('teacher-login').hidden=false;board.replaceChildren();select.replaceChildren();rows=[];}
const gameLink=(code,student)=>{const u=new URL('index.html',location.href);const p=new URLSearchParams({classe:code});if(student){p.set('codice',student.alias);p.set('chiave',student.ticket);}u.hash=p.toString();return u.href;};
function showQR(){
 const l=links.get(select.value);
 $('qr-panel').hidden=!l;$('qr-missing').hidden=!!l||!select.value;$('session-qr').replaceChildren();
 if(!l)return;
 const qr=qrcode(0,'M');qr.addData(l.url);qr.make();
 $('session-qr').innerHTML=qr.createSvgTag(6,16);
 $('session-qr').querySelector('svg').setAttribute('aria-label','QR per entrare nella sessione');
 $('session-code').textContent='Codice: '+l.code.match(/.{4}/g).join('-');
 $('session-link').href=l.url;
}
async function refresh(){
 if(!token||!select.value)return;
 try{
  const id=select.value,data=await C.results(token,id);
  if(!token||id!==select.value)return;
  rows=data;board.replaceChildren();updateRoster();
  let rank=0,previous=null;
  rows.forEach((r,i)=>{if(r.score!==previous){rank=i+1;previous=r.score;}const tr=document.createElement('tr');for(const v of [rank,r.pseudonym,r.score]){const td=document.createElement('td');td.textContent=v;tr.append(td);}board.append(tr);});
  status(rows.length?rows.length+(rows.length===1?' risultato.':' risultati.'):'Ancora nessun risultato: arrivano quando gli studenti finiscono la partita.');
 }catch(e){status(e.message);}
}
async function loadClasses(){
 [classes,linkOf,students]=await Promise.all([C.classes(token),C.classLinks(token).then(l=>new Map(l.map(x=>[x.session_id,x.class_id]))),C.students(token).catch(()=>[])]);
 renderClasses();renderRoster();
}
function renderClasses(){
 const showAll=$('show-archived').checked,list=$('class-list'),pick=$('class-select'),keep=pick.value;
 list.replaceChildren();pick.replaceChildren();
 const none=document.createElement('option');none.value='';none.textContent='Nessuna classe';
 for(const c of classes){
  const count=[...linkOf.values()].filter(x=>x===c.id).length;
  if(!c.archived_at){const o=document.createElement('option');o.value=c.id;o.textContent=c.name;pick.append(o);}
  if(c.archived_at&&!showAll)continue;
  const li=document.createElement('li');
  const span=document.createElement('span');span.textContent=c.name+' — '+count+(count===1?' sessione':' sessioni')+(c.archived_at?' (archiviata)':'');li.append(span);
  const b=document.createElement('button');b.type='button';b.className='quiet';b.textContent=c.archived_at?'Ripristina':'Archivia';
  b.onclick=async()=>{try{await C.archiveClass(token,c.id,!c.archived_at);await sessions();}catch(e){status(e.message);}};
  li.append(b);list.append(li);
 }
 pick.append(none);
 if([...pick.options].some(o=>o.value===keep))pick.value=keep;
 if(!classes.length)list.append(Object.assign(document.createElement('li'),{textContent:'Nessuna classe: aggiungine una qui sopra.'}));
}
$('show-archived').onchange=renderClasses;

// Studenti della classe: elenco creato dal docente, scheda con QR personale, chi ha già giocato nella sessione scelta.
const rosterClass=()=>$('roster-class').value;
// Sessione della classe: quella scelta nella classifica se è di questa classe, altrimenti la più recente ancora aperta.
// È permanente (supabase/modernita-classe.sql): QR della classe e link degli studenti restano sempre gli stessi.
function sessionOfRoster(){
 const cid=rosterClass();if(!cid)return null;
 const id=select.value;
 if(id&&linkOf.get(id)===cid&&links.has(id))return {id,...links.get(id)};
 const s=sessionList.find(x=>linkOf.get(x.id)===cid&&links.has(x.id));
 return s?{id:s.id,...links.get(s.id)}:null;
}
// Se la classe non ha ancora una sessione la crea al volo; poi l'azione richiesta prosegue senza ripremere.
async function ensureSession(){
 const sess=sessionOfRoster();if(sess)return sess;
 const cid=rosterClass();if(!token||!cid){status('Scegli una classe.');return null;}
 creating??=createSession(cid,'').finally(()=>{creating=null;});
 await creating;
 return sessionOfRoster();
}
const withSession=fn=>async()=>{try{const sess=await ensureSession();if(sess)await fn(sess);}catch(e){status(e.message);}};
async function copyText(text,done){try{await navigator.clipboard.writeText(text);status(done);}catch{window.prompt('Copia il testo:',text);}}
function showClassAccess(){
 const sess=sessionOfRoster(),cid=rosterClass();
 $('class-access').hidden=!sess;$('class-activate-box').hidden=Boolean(sess)||!cid;$('class-qr').replaceChildren();
 if(!sess)return;
 const q=qrcode(0,'M');q.addData(sess.url);q.make();
 $('class-qr').innerHTML=q.createSvgTag(6,16);
 $('class-qr').querySelector('svg').setAttribute('aria-label','QR per entrare nella classe');
 $('class-code').textContent='Codice: '+sess.code.match(/.{4}/g).join('-');
}
const parseAliases=text=>{const seen=new Set(),list=[];for(const raw of String(text).split(/[\n,;]+/)){const a=raw.trim();if(a&&!seen.has(a.toLowerCase())){seen.add(a.toLowerCase());list.push(a);}}return list;};
function renderRoster(){
 const pick=$('roster-class'),keep=pick.value;
 pick.replaceChildren();
 for(const c of classes.filter(c=>!c.archived_at)){const o=document.createElement('option');o.value=c.id;o.textContent=c.name;pick.append(o);}
 const cid=linkOf.get(select.value);
 if([...pick.options].some(o=>o.value===keep))pick.value=keep;else if(cid&&[...pick.options].some(o=>o.value===cid))pick.value=cid;
 pick.onchange=()=>{renderRoster();updateRoster();};
 const list=$('roster');list.replaceChildren();
 const mine=students.filter(s=>s.class_id===pick.value),sess=sessionOfRoster();
 showClassAccess();
 for(const id of ['print-cards','print-links','copy-links'])$(id).disabled=!mine.length;
 $('roster-state').textContent=!classes.length?'Aggiungi prima una classe.':!mine.length?'Nessuno studente in questa classe: aggiungili qui sotto, ognuno avrà il suo link.':mine.length+(mine.length===1?' studente. ':' studenti. ')+(sess?'Ognuno ha il suo link personale (pulsante Link) e la sua scheda con QR.':'Premi Link, QR o Stampa: QR e link della classe si attivano da soli.');
 for(const s of mine){
  const li=document.createElement('li');
  const name=document.createElement('span');name.className='roster-name';name.textContent=s.alias;li.append(name);
  const st=document.createElement('span');st.className='roster-status';st.dataset.student=s.id;li.append(st);
  const btn=(label,fn,always)=>{const b=document.createElement('button');b.type='button';b.className='quiet small';b.textContent=label;b.onclick=always?fn:withSession(fn);li.append(b);return b;};
  btn('Link',sess=>copyText(gameLink(sess.code,s),'Link di '+s.alias+' copiato.'));
  btn('Stampa',sess=>printCards([s],sess));
  btn('QR',sess=>{const node=[...$('roster').children].find(x=>x.querySelector('.roster-status')?.dataset.student===s.id)||li;const old=node.querySelector('.roster-qr');if(old){old.remove();return;}const q=qrcode(0,'M');q.addData(gameLink(sess.code,s));q.make();const d=document.createElement('div');d.className='roster-qr';d.innerHTML=q.createSvgTag(4,8);node.append(d);});
  const rm=btn('Rimuovi',async()=>{
   if(removeArmed!==s.id){removeArmed=s.id;rm.textContent='Tocca di nuovo';rm.classList.add('armed');setTimeout(()=>{if(removeArmed===s.id){removeArmed=null;rm.textContent='Rimuovi';rm.classList.remove('armed');}},5000);return;}
   removeArmed=null;try{await C.removeStudent(token,s.id);students=students.filter(x=>x.id!==s.id);renderRoster();updateRoster();}catch(e){status(e.message);}
  },true);
  list.append(li);
 }
 updateRoster();
}
// Chi ha già inviato un punteggio nella sessione scelta: si ricalcola l'identità di ogni studente (stesso calcolo del gioco).
async function updateRoster(){
 const sess=sessionOfRoster();if(!sess)return;
 const mine=students.filter(s=>s.class_id===rosterClass()),done=new Map(rows.map(r=>[r.player_id,r]));
 for(const s of mine){
  const key=sess.code+'|'+s.id;
  if(!expected.has(key))expected.set(key,await C.playerId(sess.code,s.alias,s.ticket));
  const node=document.querySelector('.roster-status[data-student="'+s.id+'"]');if(!node)continue;
  const r=done.get(expected.get(key));
  node.textContent=r?'ha finito: '+r.score+' punti':'non ancora';node.classList.toggle('done',Boolean(r));
 }
}
$('student-add').onsubmit=async e=>{
 e.preventDefault();if(!token)return;
 const classId=rosterClass();if(!classId){status('Scegli una classe.');return;}
 const typed=parseAliases(new FormData(e.target).get('aliases')),have=new Set(students.filter(s=>s.class_id===classId).map(s=>s.alias.trim().toLowerCase()));
 const fresh=typed.filter(a=>!have.has(a.toLowerCase())),bad=fresh.filter(a=>a.length>24||/[\x00-\x1f\x7f]/.test(a));
 if(!fresh.length){status(typed.length?'Sono già tutti nella classe.':'Scrivi almeno uno pseudonimo.');return;}
 if(bad.length){status('Troppo lunghi (massimo 24 caratteri): '+bad.slice(0,3).join(', ')+(bad.length>3?'…':''));return;}
 if(have.size+fresh.length>60){status('Una classe può avere al massimo 60 studenti.');return;}
 const b=e.target.querySelector('button');b.disabled=true;
 try{await C.addStudents(token,classId,fresh);e.target.reset();students=await C.students(token);renderRoster();status(fresh.length+(fresh.length===1?' studente aggiunto.':' studenti aggiunti.'));}
 catch(err){status('Studenti non aggiunti: '+err.message);}
 finally{b.disabled=false;}
};
// Schede da stampare: una per studente, con QR personale. Solo nella pagina di stampa (CSS @media print).
function printCards(list,sess){
 const box=$('cards');box.replaceChildren();
 const cls=classes.find(c=>c.id===rosterClass());
 for(const s of list){
  const href=gameLink(sess.code,s);
  const card=document.createElement('article');card.className='card';
  const t=document.createElement('strong');t.textContent='La città moderna';card.append(t);
  const who=document.createElement('span');who.className='card-name';who.textContent=s.alias;card.append(who);
  const q=qrcode(0,'M');q.addData(href);q.make();
  const d=document.createElement('div');d.className='card-qr';d.innerHTML=q.createSvgTag(4,6);card.append(d);
  const f=document.createElement('small');f.textContent=(cls?cls.name+' · ':'')+'Inquadra il QR con il telefono. Non darlo a nessuno.';card.append(f);
  const l=document.createElement('small');l.className='card-link';l.textContent=href;card.append(l);
  box.append(card);
 }
 box.hidden=false;document.body.classList.add('printing');
 const done=()=>{document.body.classList.remove('printing');box.hidden=true;removeEventListener('afterprint',done);};
 addEventListener('afterprint',done);
 setTimeout(()=>print(),50);
}
// Elenco unico: una riga per studente con pseudonimo e link personale, da stampare o salvare in PDF.
$('print-links').onclick=withSession(sess=>{
 const box=$('cards');box.replaceChildren();box.classList.add('as-list');
 const cls=classes.find(c=>c.id===rosterClass());
 const h=document.createElement('h2');h.textContent='La città moderna'+(cls?' · '+cls.name:'')+' · link degli studenti';box.append(h);
 const note=document.createElement('p');note.textContent='Ogni link è personale: consegnalo solo allo studente indicato.';box.append(note);
 const ol=document.createElement('ol');
 for(const s of students.filter(x=>x.class_id===rosterClass())){
  const li=document.createElement('li');
  const n=document.createElement('strong');n.textContent=s.alias;li.append(n);
  const a=document.createElement('span');a.className='card-link';a.textContent=gameLink(sess.code,s);li.append(a);
  ol.append(li);
 }
 box.append(ol);box.hidden=false;document.body.classList.add('printing');
 const done=()=>{document.body.classList.remove('printing');box.hidden=true;box.classList.remove('as-list');removeEventListener('afterprint',done);};
 addEventListener('afterprint',done);
 setTimeout(()=>print(),50);
});
$('print-cards').onclick=withSession(sess=>printCards(students.filter(x=>x.class_id===rosterClass()),sess));
// Tutti i link insieme: una riga per studente, da incollare nel registro, in Classroom o in un documento.
$('copy-links').onclick=withSession(async sess=>{
 const mine=students.filter(x=>x.class_id===rosterClass()),cls=classes.find(c=>c.id===rosterClass());
 if(!mine.length){status('Nessuno studente in questa classe.');return;}
 const text=['La città moderna'+(cls?' · '+cls.name:'')+' · link personali (ognuno apre solo il suo)',...mine.map(s=>s.alias+': '+gameLink(sess.code,s))].join('\n');
 await copyText(text,mine.length+(mine.length===1?' link copiato.':' link copiati: incollali nel registro, in Classroom o in un documento.'));
});
$('class-activate').onclick=withSession(()=>status('QR e link della classe attivi.'));
$('class-qr-full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('class-access').requestFullscreen();}catch(_){status('Ingrandimento non disponibile.');}};
$('class-copy-link').onclick=()=>{const sess=sessionOfRoster();if(sess)copyText(sess.url,'Link della classe copiato.');};

$('class-create').onsubmit=async e=>{
 e.preventDefault();if(!token)return;
 const b=e.target.querySelector('button');b.disabled=true;
 try{
  const name=new FormData(e.target).get('name').trim(),made=await C.createClass(token,name);e.target.reset();
  // La classe nasce già con QR e link permanenti: subito pronta per aggiungere gli studenti.
  const id=made?.[0]?.id;
  if(id){await loadClasses();$('roster-class').value=id;renderRoster();await createSession(id,'');}else await sessions();
  status('Classe '+name+' aggiunta, con il suo QR. Ora scrivi gli studenti: ognuno avrà un link personale.');
 }
 catch(err){status(/409|23505/.test(err.message)?'Esiste già una classe con questo nome.':'Classe non aggiunta: '+err.message);}
 finally{b.disabled=false;}
};
async function sessions(preferred){
 const selected=preferred||select.value,data=await C.sessions(token);sessionList=data;
 await loadClasses();
 for(const c of await C.sessionCodes(token).catch(()=>[]))if(!links.has(c.session_id))links.set(c.session_id,{code:c.code,url:gameLink(c.code)});
 select.replaceChildren();
 const groups=new Map();
 const group=(id,name)=>{if(!groups.has(id)){const g=document.createElement('optgroup');g.label=name;groups.set(id,g);}return groups.get(id);};
 for(const c of classes)group(c.id,c.name+(c.archived_at?' (archiviata)':''));
 for(const s of data){const o=document.createElement('option');o.value=s.id;o.textContent=s.label+(s.closed_at||Date.parse(s.expires_at)<Date.now()?' (chiusa)':'');const cid=linkOf.get(s.id);group(cid&&classes.some(c=>c.id===cid)?cid:'none','Senza classe').append(o);}
 for(const g of groups.values())if(g.children.length)select.append(g);
 for(const s of data)if(s.closed_at||Date.parse(s.expires_at)<=Date.now())links.delete(s.id);
 if(data.some(s=>s.id===selected))select.value=selected;
 showQR();
 if(select.value)await refresh();else{board.replaceChildren();rows=[];status('Crea la prima sessione.');}
}
$('teacher-register').onclick=async()=>{
 const f=$('teacher-login');if(!f.reportValidity())return;
 if(f.elements.password.value.length<8){status('Per creare l\u2019account la password deve avere almeno 8 caratteri.');f.elements.password.focus();return;}
 try{await C.signup(f.elements.email.value.trim(),f.elements.password.value);status('Account richiesto. Controlla la posta (anche lo spam) e conferma la mail; poi accedi qui con il codice di attivazione personale.');}
 catch(e){status(/\(422\)/.test(e.message)?'Registrazione rifiutata: password troppo semplice o email non valida. Prova una password più lunga (almeno 8 caratteri).':/\(429\)/.test(e.message)?'Troppi tentativi ravvicinati: aspetta un minuto e riprova.':e.message);}
};
$('teacher-login').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);
 try{
  const auth=await C.login(f.get('email'),f.get('password'));
  if(!(await C.teacher(auth.access_token)).length){const code=String(f.get('activation')||'').trim();if(!code||!await C.activate(auth.access_token,code))throw Error('Account non autorizzato: conferma la mail e inserisci il codice personale.');}
  token=auth.access_token;e.target.reset();e.target.hidden=true;$('teacher-area').hidden=false;
  await sessions();timer=setInterval(refresh,5000);
 }catch(err){stop();status(err.message);}
};
// Sessione senza scadenza: il database la porta al 2100 (supabase/modernita-classe.sql). Se la migrazione manca,
// il database applica il suo valore predefinito (8 ore) e lo si segnala al docente.
async function createSession(classId,typed){
 const code=C.randomCode(),cls=classes.find(c=>c.id===classId);
 const label=(cls?cls.name+' — '+(typed||'La città moderna'):typed).slice(0,60);
 if(!label)throw Error('Scrivi il nome della sessione o scegli una classe.');
 status(cls?'Attivo QR e link della classe '+cls.name+'…':'Creo la sessione…');
 const data=await C.create(token,label,code);
 let msg=cls?'QR e link della classe '+cls.name+' attivi.':'Sessione creata.';
 if(cls){try{await C.linkSession(token,data[0].id,cls.id);}catch(err){msg='Sessione creata, ma non collegata alla classe: '+err.message;}}
 links.set(data[0].id,{code,url:gameLink(code)});
 await C.saveSessionCode(token,data[0].id,code).catch(()=>{msg='Sessione creata. Il codice non è stato salvato nel database: il QR resta visibile solo finché non chiudi la pagina.';});
 if(new Date(data[0].expires_at).getUTCFullYear()<2100)msg+=' Attenzione: il database non è aggiornato e la sessione scade tra 8 ore. Va applicata la migrazione supabase/modernita-classe.sql.';
 await sessions(data[0].id);
 status(msg);
 return data[0].id;
}
$('session-create').onsubmit=async e=>{
 e.preventDefault();if(!token)return;
 const b=e.target.querySelector('button');b.disabled=true;
 try{
  const form=new FormData(e.target);
  await createSession(String(form.get('class')||''),form.get('label').trim());
  e.target.reset();
 }catch(err){status('Sessione non creata: '+err.message);}
 finally{b.disabled=false;}
};
$('qr-full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('qr-panel').requestFullscreen();}catch(_){status('Ingrandimento non disponibile.');}};
$('copy-link').onclick=async()=>{try{await navigator.clipboard.writeText($('session-link').href);status('Link copiato.');}catch(_){status('Copia il link manualmente.');}};
$('logout').onclick=async()=>{const t=token;stop();try{if(t)await C.logout(t);}catch(_){}status('Disconnesso.');};
select.onchange=()=>{resetTest();const cid=linkOf.get(select.value);if(cid&&[...$('roster-class').options].some(o=>o.value===cid))$('roster-class').value=cid;showQR();renderRoster();refresh();};
$('refresh').onclick=()=>sessions().catch(e=>status(e.message));
// Chiusura con doppio tocco: nessun dialogo del browser.
$('close-session').onclick=async()=>{
 const b=$('close-session');
 if(!token||!select.value)return;
 if(!closeArmed){closeArmed=true;b.textContent='Tocca di nuovo per chiudere';b.classList.add('armed');setTimeout(()=>{closeArmed=false;b.textContent='Chiudi sessione';b.classList.remove('armed');},5000);return;}
 closeArmed=false;b.textContent='Chiudi sessione';b.classList.remove('armed');
 try{await C.close(token,select.value);links.delete(select.value);await sessions();}catch(e){status(e.message);}
};
$('export').onclick=()=>{
 if(!rows.length)return;
 const cell=x=>'"'+String(x).replace(/^[\s]*[=+@\-]/,"'$&").replace(/"/g,'""')+'"';
 const csv=['Pseudonimo;Punti su 100',...rows.map(r=>cell(r.pseudonym)+';'+r.score)].join('\n');
 const u=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=u;a.download='classifica-citta-moderna.csv';a.click();URL.revokeObjectURL(u);
};
// Test finale «La catena della modernità»: risposte della sessione scelta, voto e commento sulle aperte, CSV e PDF.
// Il voto lo scrive il docente: nessun calcolo automatico (docs/TEST-FINALE.md).
const TF=window.ModernaTestFinale;let testRows=null,testSession=null,clearArmed=false;
const testApi=(op,data)=>C.request('/rest/v1/rpc/modernita_test_teacher',{method:'POST',token,body:{p_op:op,p_data:data}});
const testStatus=t=>{$('test-status').textContent=t;};
const tfItems=TF?TF.items().filter(i=>TF.isClosed(i)||TF.isOpen(i)):[];
function outcome(item,a){
 if(!a)return '';
 if(TF.isOpen(item))return '';
 if(a.solutionSeen)return 'soluzione vista';
 if(a.correct)return a.attempts<=1?'giusta al 1° tentativo':'giusta al '+a.attempts+'° tentativo';
 return 'non ancora risolta';
}
function stageCount(r,st){const list=st.items.filter(i=>TF.isClosed(i)||TF.isOpen(i));const n=list.filter(i=>{const a=r.answers[i.id];return a&&(TF.isOpen(i)||a.correct||a.solutionSeen);}).length;return n+'/'+list.length;}
const firstTry=r=>tfItems.filter(i=>TF.isClosed(i)&&r.answers[i.id]?.correct&&!r.answers[i.id].solutionSeen&&r.answers[i.id].attempts<=1).length;
const closedTotal=r=>tfItems.filter(i=>TF.isClosed(i)&&r.answers[i.id]).length;
const seen=r=>Object.values(r.answers).filter(a=>a.solutionSeen).length;
const openWritten=r=>TF.OPEN.filter(id=>String(r.answers[id]?.answer??'').trim()).length;
const graded=r=>TF.OPEN.filter(id=>r.grades[id]?.grade).length;
const sessionLabel=()=>select.selectedOptions[0]?.textContent??'';
function mk(tag,text,parent,cls){const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;if(cls)e.className=cls;if(parent)parent.append(e);return e;}
function resetTest(){testRows=null;testSession=null;$('test-summary').hidden=true;$('test-grid').hidden=true;$('test-rows').replaceChildren();$('test-students').replaceChildren();for(const id of ['test-pdf','test-csv-students','test-csv-answers','test-clear'])$(id).disabled=true;testStatus('');}
function drawTest(){
 const tb=$('test-rows');tb.replaceChildren();$('test-students').replaceChildren();
 const has=testRows.length>0;$('test-summary').hidden=!has;$('test-grid').hidden=!has;
 for(const id of ['test-pdf','test-csv-students','test-csv-answers','test-clear'])$(id).disabled=!has;
 for(const r of testRows){
  const tr=mk('tr',null,tb);mk('th',r.alias,tr);
  mk('td',TF.stages.map(st=>stageCount(r,st)).join(' · '),tr);
  mk('td',firstTry(r)+' su '+closedTotal(r),tr);mk('td',String(seen(r)),tr);mk('td',openWritten(r)+'/3',tr);mk('td',graded(r)+'/3',tr);
 }
 for(const r of testRows){
  const d=mk('details',null,$('test-students'),'student-answers');mk('summary',r.alias+' · risposte',d);
  const ul=mk('ul',null,d,'lines');
  for(const i of tfItems.filter(TF.isClosed)){const a=r.answers[i.id];mk('li',i.id+' · '+i.short+': '+(a?outcome(i,a)+' — '+TF.describe(i,a.answer):'non risposta'),ul);}
  for(const id of TF.OPEN){
   const item=TF.find(id),sec=mk('section',null,d,'open-answer');
   mk('h4',id+' · '+item.short,sec);mk('p',item.prompt,sec,'note');
   const text=String(r.answers[id]?.answer??'').trim();
   mk('p',text||'(nessuna risposta)',sec,text?'answer-text':'note');
   const f=mk('div',null,sec,'grade-form');
   const g=mk('input',null,f);g.value=r.grades[id]?.grade??'';g.maxLength=12;g.placeholder='Voto';g.setAttribute('aria-label','Voto '+id+' '+r.alias);
   const c=mk('textarea',null,f);c.value=r.grades[id]?.comment??'';c.maxLength=1500;c.rows=2;c.placeholder='Commento (lo studente lo vede)';c.setAttribute('aria-label','Commento '+id+' '+r.alias);
   const b=mk('button','Salva',f,'quiet');b.type='button';
   b.onclick=async()=>{b.disabled=true;try{const res=await testApi('grade',{id:testSession,player:r.player,item:id,grade:g.value,comment:c.value});if(!res?.ok)throw Error(res?.error||'rifiutato');r.grades[id]={grade:g.value.trim(),comment:c.value.trim()};testStatus('Salvato '+id+' di '+r.alias+'.');drawSummaryOnly();}catch(e){testStatus('Non salvato: '+e.message);}finally{b.disabled=false;}};
  }
 }
}
function drawSummaryOnly(){const open=[...$('test-students').querySelectorAll('details')].map(d=>d.open);drawTest();[...$('test-students').querySelectorAll('details')].forEach((d,i)=>{d.open=Boolean(open[i]);});}
$('test-load').onclick=async()=>{
 if(!token||!select.value){testStatus('Scegli prima una sessione.');return;}
 if(!TF){testStatus('Contenuti del test non caricati.');return;}
 testStatus('Carico…');
 try{
  const id=select.value,r=await testApi('answers',{id});
  if(!r?.ok)throw Error(r?.error==='unauthorized'?'sessione non tua o non trovata':'risposta non valida');
  testSession=id;testRows=r.rows;drawTest();
  testStatus(testRows.length?testRows.length+(testRows.length===1?' studente ha':' studenti hanno')+' risposto al test.':'Ancora nessuna risposta al test in questa sessione.');
 }catch(e){testStatus(/\(404\)/.test(e.message)?'Il test finale non è ancora attivo nel database (migrazione modernita-test-finale.sql).':'Risposte non caricate: '+e.message);}
};
if(TF){const gl=$('test-grid-list');for(const [k,v] of TF.GRID)mk('li',k+': '+v,gl);}
const cell=x=>'"'+String(x??'').replace(/^[\s]*[=+@\-]/,"'$&").replace(/"/g,'""')+'"';
function downloadCsv(name,lines){const u=URL.createObjectURL(new Blob(['﻿'+lines.join('\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
const fileTag=()=>sessionLabel().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,40)||'sessione';
$('test-csv-students').onclick=()=>{
 if(!testRows?.length)return;
 const head=['Studente',...TF.stages.map(st=>'Tappa '+st.id),'Chiuse giuste al 1° tentativo','Chiuse risposte','Soluzioni viste',...TF.OPEN.flatMap(id=>[id+' risposta',id+' voto',id+' commento'])];
 downloadCsv('test-finale-studenti-'+fileTag()+'.csv',[head.map(cell).join(';'),...testRows.map(r=>[r.alias,...TF.stages.map(st=>stageCount(r,st)),firstTry(r),closedTotal(r),seen(r),...TF.OPEN.flatMap(id=>[r.answers[id]?.answer??'',r.grades[id]?.grade??'',r.grades[id]?.comment??''])].map(cell).join(';'))]);
};
$('test-csv-answers').onclick=()=>{
 if(!testRows?.length)return;
 const head=['Studente','Tappa','Domanda','Tipo','Testo della domanda','Risposta','Esito','Tentativi','Soluzione vista','Voto','Commento','Salvata il'];
 const lines=[head.map(cell).join(';')];
 for(const r of testRows)for(const i of tfItems){const a=r.answers[i.id];if(!a)continue;
  lines.push([r.alias,i.stage,i.id,i.pattern??i.type,i.prompt,TF.describe(i,a.answer),outcome(i,a),TF.isOpen(i)?'':a.attempts,a.solutionSeen?'sì':'no',r.grades[i.id]?.grade??'',r.grades[i.id]?.comment??'',a.at?new Date(a.at).toLocaleString('it-IT'):''].map(cell).join(';'));}
 downloadCsv('test-finale-risposte-'+fileTag()+'.csv',lines);
};
// PDF: una pagina per studente, dalla stampa del browser («Salva come PDF»). Nessun servizio esterno.
$('test-pdf').onclick=()=>{
 if(!testRows?.length)return;
 const box=$('cards');box.replaceChildren();box.classList.add('as-report');
 const when=new Date().toLocaleDateString('it-IT');
 for(const r of testRows){
  const page=mk('article',null,box,'report-student');
  mk('h2','La città moderna · Test finale «La catena della modernità»',page);
  mk('p',r.alias+' · '+sessionLabel()+' · stampato il '+when,page);
  mk('p','Tappe: '+TF.stages.map(st=>st.id+'. '+st.title+' '+stageCount(r,st)).join(' · ')+'. Domande chiuse giuste al 1° tentativo: '+firstTry(r)+' su '+closedTotal(r)+'; soluzioni viste: '+seen(r)+'.',page);
  for(const id of TF.OPEN){
   const item=TF.find(id);mk('h3',id+'. '+item.prompt,page);
   mk('p',String(r.answers[id]?.answer??'').trim()||'(nessuna risposta)',page,'report-answer');
   const g=r.grades[id];mk('p','Voto: '+(g?.grade||'______')+(g?.comment?' · Commento: '+g.comment:''),page);
  }
  mk('h3','Domande chiuse (esercizi, non voto)',page);
  const table=mk('table',null,page);const h=mk('tr',null,table);for(const x of ['Domanda','Esito'])mk('th',x,h);
  for(const i of tfItems.filter(TF.isClosed)){const a=r.answers[i.id],tr=mk('tr',null,table);mk('td',i.id+' · '+i.short,tr);mk('td',a?outcome(i,a):'non risposta',tr);}
 }
 box.hidden=false;document.body.classList.add('printing');
 const done=()=>{document.body.classList.remove('printing');box.hidden=true;box.classList.remove('as-report');box.replaceChildren();removeEventListener('afterprint',done);};
 addEventListener('afterprint',done);
 setTimeout(()=>print(),50);
};
$('test-clear').onclick=async()=>{
 const b=$('test-clear');if(!testSession)return;
 if(!clearArmed){clearArmed=true;b.textContent='Tocca di nuovo per cancellare tutte le risposte';b.classList.add('armed');setTimeout(()=>{clearArmed=false;b.textContent='Cancella le risposte di questa sessione';b.classList.remove('armed');},5000);return;}
 clearArmed=false;b.textContent='Cancella le risposte di questa sessione';b.classList.remove('armed');
 try{const r=await testApi('clear',{id:testSession});if(!r?.ok)throw Error(r?.error||'rifiutato');testRows=[];drawTest();testStatus('Risposte del test cancellate.');}catch(e){testStatus('Non cancellate: '+e.message);}
};
})();
