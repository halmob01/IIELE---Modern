/* Collaudo nel browser del test finale «La catena della modernità». Ripreso da Anno Mille
 * (halmob01/sito-anno-mille, tests/browser_anno_mille_test_finale.py), riscritto in Node.
 * Uno studente in classe svolge le quattro tappe (errori, aiuti, soluzione vista, risposte aperte); le risposte arrivano al
 * server; da un altro dispositivo ritrova risposte e commento del docente; il docente carica le risposte, mette voto e
 * commento, scarica i due CSV, stampa il PDF e cancella. Supabase è simulato: nessuna richiesta esce dal computer.
 * Uso: node scripts/build.cjs && node tests/browser-test-finale.cjs [cartella-schermate] */
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const E=require('../gioco/economia.js'),C=require('../gioco/campagna.js');
const dist=path.resolve(__dirname,'..','dist'),out=process.argv[2]??null;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.txt':'text/plain'};
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split(/[?#]/)[0]),f=path.join(dist,u==='/'?'index.html':u);if(!f.startsWith(dist)||!fs.existsSync(f)){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':types[path.extname(f)]??'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const assert=(c,m)=>{if(!c)throw Error(m);};

const CODE='0F1E2D3C4B5A6978',SEED=(parseInt(CODE.slice(0,8),16)%2147483000)+1,SID='11111111-1111-4111-8111-111111111111';
// Partita finita con la strategia di riferimento dei test del motore, sullo stesso seme della classe.
const commands=[];{let s=C.start(SEED);
 while(C.current(s)){const t=C.current(s),d=t.dilemma?t.dilemma.options.find(o=>C.optionAllowed(s,o)).id:null,list=C.available(s,d);let best=null,bv=-Infinity;
  for(const a of list)for(const b of list){if(a.id>=b.id||a.key===b.key)continue;let r;try{r=C.preview(s,[a.id,b.id],d).result;}catch{continue;}
   const v=-r.gap*100+(a.key==='project'||b.key==='project'?10:0)+(a.id==='sell'||b.id==='sell'?2:0)+E.points(r.state)*.01+(r.state.trust<30?-20:0);if(v>bv){bv=v;best=[a.id,b.id];}}
  commands.push({ids:best,decision:d});s=C.advance(s,best,d);}
 assert(!s.collapsed,'la partita di prova crolla');}
const save=JSON.stringify({version:1,seed:SEED,commands});

const answers={},grades={},comments={};const errors=[];
const pickFields=v=>({answer:v.answer,correct:v.correct,attempts:v.attempts,solutionSeen:v.solutionSeen});
async function supabase(route){
 const q=route.request(),p=q.url().split('.supabase.co')[1],body=JSON.parse(q.postData()||'null');
 const reply=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
 if(/^\/rest\/v1\/rpc\/classroom_(check|submit|save_game)/.test(p))return reply(true);
 if(/^\/rest\/v1\/rpc\/classroom_(standing|load_game)/.test(p))return reply(null);
 if(p.startsWith('/auth/v1/token'))return reply({access_token:'tok'});
 if(p.startsWith('/rest/v1/classroom_teachers'))return reply([{user_id:'u'}]);
 if(p.startsWith('/rest/v1/classroom_sessions'))return reply([{id:SID,label:'3C — Modernità',created_at:'2026-01-01T00:00:00Z',expires_at:'2100-01-01T00:00:00+00:00',closed_at:null}]);
 if(p.startsWith('/rest/v1/classroom_session_codes'))return reply([{session_id:SID,code:CODE}]);
 if(/^\/rest\/v1\/classroom_(classes|class_sessions|class_students|results)/.test(p))return reply([]);
 if(p.startsWith('/rest/v1/rpc/modernita_test_teacher')){
  if(q.headers().authorization!=='Bearer tok'||body.p_data.id!==SID)return reply({ok:false,error:'unauthorized'});
  if(body.p_op==='answers')return reply({ok:true,rows:Object.entries(answers).map(([player,m])=>({player,alias:'Lupo',answers:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,{...pickFields(v),at:'2026-12-15T10:00:00Z'}])),grades:grades[player]??{}}))});
  if(body.p_op==='grade'){(grades[body.p_data.player]??={})[body.p_data.item]={grade:body.p_data.grade,comment:body.p_data.comment};return reply({ok:true});}
  if(body.p_op==='clear'){for(const k of Object.keys(answers))delete answers[k];for(const k of Object.keys(grades))delete grades[k];return reply({ok:true});}
 }
 if(p.startsWith('/rest/v1/rpc/modernita_test')){
  if(body.p_code!==CODE)return reply({ok:false,error:'session-unavailable'});
  const mine=answers[body.p_player]??={};
  if(body.p_op==='load')return reply({ok:true,answers:Object.fromEntries(Object.entries(mine).map(([k,v])=>[k,pickFields(v)])),comments});
  const d=body.p_data,old=mine[d.item]??{};if(d.alias!=='Lupo')errors.push('alias '+d.alias);
  mine[d.item]={...d,attempts:Math.max(d.attempts,old.attempts??0),solutionSeen:d.solutionSeen||Boolean(old.solutionSeen)};return reply({ok:true});
 }
 errors.push('richiesta inattesa '+p);return reply({error:'unexpected '+p},500);
}

(async()=>{
 await new Promise(r=>server.listen(0,r));const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch();
 if(out)fs.mkdirSync(out,{recursive:true});
 async function device(){
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
  await ctx.route(/https:\/\/[a-z]+\.supabase\.co\/.*/,supabase);await ctx.route(/^https:\/\/fonts\./,r=>r.abort());
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});
  return page;
 }
 const shot=async(page,n)=>{if(out)await page.screenshot({path:path.join(out,n+'.png'),fullPage:true});};
 const item=(page,id)=>page.locator(`[data-item="${id}"]`);
 const has=async(loc,text,what)=>{await loc.filter({hasText:text}).first().waitFor({timeout:5000}).catch(()=>{throw Error(what+': manca «'+text+'»');});};
 async function login(page){
  await page.goto(url+'#classe='+CODE);
  await page.getByLabel('Pseudonimo (il tuo login)').fill('Lupo');await page.getByLabel('PIN (da 4 a 6 cifre)').fill('4821');
  await page.getByRole('button',{name:'Entra in classe'}).click();
  await has(page.locator('.class-box'),'In classe come Lupo','login');
 }
 async function openTest(page){
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),['moderna:gioco:v1',save]);
  await page.reload();
  await page.getByRole('button',{name:/Continua|Riprendi|Inizia/}).first().click();
  await page.getByRole('button',{name:'Inizia il test finale'}).click();
 }
 async function sort(page,id,list){
  const box=item(page,id);
  for(const [text,group] of list){await box.locator('.sort-card',{hasText:text}).click();await box.getByRole('button',{name:'Metti in: '+group}).click();}
  await box.getByRole('button',{name:'Controlla'}).click();
 }
 async function chain(box,list){for(const text of list)await box.locator('.chain-pool .chain-card',{hasText:text}).click();await box.getByRole('button',{name:'Controlla'}).click();}

 // Studente
 const a=await device();await login(a);
 await a.evaluate(([k,v])=>localStorage.setItem(k,v),['moderna:gioco:v1',save]);await a.reload();
 await a.getByRole('button',{name:/Continua|Riprendi|Inizia/}).first().click();
 await has(a.locator('.test-box'),'arrivano al docente','riquadro del test');
 await a.getByRole('button',{name:'Inizia il test finale'}).click();
 // Tappa 1: diario e domanda personale (prima sbagliata, poi giusta)
 assert(await a.locator('.test-final h1').textContent()==='La tua partita','titolo tappa 1');
 assert(await item(a,'T1.0').locator('tr').count()===7,'righe del diario');
 assert(await item(a,'T1.0').locator('th').nth(4).textContent()==='Rango','colonne del diario');
 const tw=await a.evaluate(()=>{const w=document.querySelector('.test-diary');return [w.scrollWidth,w.clientWidth];});
 assert(tw[0]<=tw[1],'il diario esce dallo schermo del telefono: '+tw);
 assert(await item(a,'R1').count()===0,'la domanda aperta arriva dopo');
 const right=await a.evaluate(()=>{const F=window.ModernaTestFinale,s=window.ModernaApp.state(),E=window.ModernaEconomia;
  const p=window.ModernaClasse.player();const g=F.growth(F.diary(s.history,E.initial(),e=>E.rank(e).id),p.player+':T1.1');return F.CHAPTER_NAMES[g.answer];});
 const opts=item(a,'T1.1').locator('.option');assert(await opts.count()===3,'tre capitoli');
 const wrong=(await opts.allInnerTexts()).map(x=>x.trim()).find(x=>x!==right);
 await item(a,'T1.1').getByRole('button',{name:wrong,exact:true}).click();await has(item(a,'T1.1'),'Non ancora.','T1.1 aiuto');
 await item(a,'T1.1').getByRole('button',{name:right,exact:true}).click();await has(item(a,'T1.1'),'il sapere è passato da','T1.1 spiegazione');
 await shot(a,'t1');
 await item(a,'R1').locator('textarea').fill('Ho aperto la stamperia: il sapere è cresciuto e i mercanti hanno guadagnato di più.');
 await item(a,'R1').getByRole('button',{name:'Salva la risposta'}).click();
 await a.getByRole('button',{name:'Vai alla tappa 2: La catena della modernità'}).click();
 // Tappa 2: catena (prima con una tessera in più), previsione con soluzione vista, errore nella frase
 const T=item(a,'T2.1');
 await chain(T,['Con i caratteri mobili','I libri costano meno','Le critiche di Lutero','La Chiesa approva','Nessuna Chiesa','Politica e scienza']);
 await has(T,'Non ancora.','catena sbagliata');await shot(a,'t2-catena');
 await T.getByRole('button',{name:'Ricomincia'}).click();
 await chain(T,['Con i caratteri mobili','I libri costano meno','Le critiche di Lutero','I cristiani d’Europa','Nessuna Chiesa','Politica e scienza']);
 await has(T,'Giusto.','catena giusta');
 await item(a,'T2.2').getByRole('button',{name:/libri della stamperia/}).click();
 await has(item(a,'T2.2'),'con i libri o con le monete','aiuto legato all’errore');
 await item(a,'T2.2').getByRole('button',{name:'Mostra la soluzione'}).click();await has(item(a,'T2.2'),'Ecco la soluzione.','soluzione vista');
 const E3=item(a,'T2.3');
 await E3.getByRole('button',{name:'Dopo il 1492'}).click();await E3.getByRole('button',{name:'i mercanti investono i guadagni in navi e merci'}).click();
 await has(E3,'un’altra','parte sbagliata');
 await E3.getByRole('button',{name:'i mercanti comprano terre e smettono di commerciare'}).click();await E3.getByRole('button',{name:'i mercanti investono i guadagni in navi e merci'}).click();
 await has(E3,'Giusto.','errore trovato');
 await item(a,'R2').locator('textarea').fill('La stampa fa costare meno i libri, le idee di Lutero girano, i cristiani si dividono e la Chiesa non decide più tutto.');
 await item(a,'R2').getByRole('button',{name:'Salva la risposta'}).click();
 await a.getByRole('button',{name:'Vai alla tappa 3: Dare un nome'}).click();
 // Tappa 3: la parola arriva dopo la risposta; le parole degli storici dopo lo smistamento
 assert(!/secolarizzazion/i.test(await item(a,'T3.1').textContent()),'la parola compare prima della risposta');
 await item(a,'T3.1').getByRole('button',{name:/regole proprie/}).click();await has(item(a,'T3.1'),'secolarizzazione','T3.1 spiegazione');
 assert(await item(a,'T3.3').count()===0,'le parole compaiono solo dopo lo smistamento');
 const M='Medioevo (prima del 1450)',N='Età moderna (1450–1650)';
 await sort(a,'T3.2',[['copiano a mano',M],['esercito sempre pronto',N],['castello',M],['oceano',N],['una sola Chiesa',M],['si osserva',M],['mura alte',M]]);
 await has(item(a,'T3.2'),'Una frase è nel gruppo sbagliato.','smistamento sbagliato');await shot(a,'t3-smista');
 await sort(a,'T3.2',[['si osserva',N]]);await has(item(a,'T3.2'),'Giusto.','smistamento giusto');
 await has(item(a,'T3.3'),'Secolarizzazione','parole degli storici');
 await a.getByRole('button',{name:'Vai alla tappa 4: Un caso nuovo'}).click();
 await item(a,'T4.1').getByRole('button',{name:/Circolano più piano/}).click();await has(item(a,'T4.1'),'Giusto.','T4.1');
 const G='Solo nel gioco',H='Anche nella storia';
 await sort(a,'T4.2',[['punti esatti',G],['banchieri',H],['sei turni',G],['Galileo',H],['eserciti permanenti',H],['turni dispari',G]]);
 await has(item(a,'T4.2'),'Giusto.','T4.2');
 await item(a,'R3').locator('textarea').fill('Prima la stampa, poi la Riforma; le scoperte portano commercio e banchi; con le tasse nasce lo Stato. Nella mia partita il porto ha pagato i bastioni.');
 await item(a,'R3').getByRole('button',{name:'Salva la risposta'}).click();
 await has(item(a,'T4.3'),'secolarizzazione','sintesi finale');
 await has(a.locator('.test-foot'),'Hai finito il test','fine del test');await shot(a,'fine-studente');
 await a.waitForTimeout(300);
 const mine=Object.values(answers)[0];
 assert(JSON.stringify(Object.keys(mine).sort())===JSON.stringify(['R1','R2','R3','T1.1','T2.1','T2.2','T2.3','T3.1','T3.2','T4.1','T4.2']),'risposte inviate: '+Object.keys(mine));
 assert(mine['T1.1'].attempts===2&&mine['T1.1'].correct===true&&!mine['T1.1'].solutionSeen,'T1.1 registrata');
 assert(mine['T2.2'].solutionSeen===true&&mine['T2.1'].attempts===2&&mine['T3.2'].attempts===2,'tentativi e soluzione vista');
 assert(mine.R1.answer.startsWith('Ho aperto')&&mine.R1.correct===null,'R1 registrata');
 // Altro dispositivo: risposte ritrovate dal server e commento del docente visibile
 comments.R1='Bene la stamperia: spiega anche perché i mercanti guadagnano.';
 const b=await device();await login(b);await openTest(b);
 await has(item(b,'R1').locator('.teacher-comment'),'spiega anche perché','commento del docente');
 assert(/Ho aperto/.test(await item(b,'R1').locator('textarea').inputValue()),'risposta ritrovata');
 assert(await b.locator('.test-stages .is-done').count()===4,'tappe completate sull’altro dispositivo');
 // Docente
 const t=await device();await t.addInitScript(()=>{window.print=()=>{window.__printed=(window.__printed||0)+1;};});
 await t.goto(url+'docente.html');
 await t.getByLabel('Email').fill('prof@example.org');await t.getByLabel('Password',{exact:true}).fill('password123');
 await t.getByRole('button',{name:'Accedi'}).click();
 await t.locator('#sessions option').first().waitFor({state:'attached'});
 await t.getByRole('button',{name:'Carica le risposte'}).click();
 await has(t.locator('#test-status'),'1 studente ha risposto','risposte caricate');
 const row=t.locator('#test-rows tr').first();await has(row,'Lupo','riga studente');await has(row,'3/3','tappe');
 const d=t.locator('#test-students details').first();await d.locator('summary').click();
 await has(d,'T2.2 · Il principe senza commercio: soluzione vista','esito T2.2');
 await has(d,'T1.1 · Capitolo con più sapere: giusta al 2° tentativo','esito T1.1');
 await has(d,'Ho aperto la stamperia','risposta aperta');
 await d.getByLabel('Voto R1 Lupo').fill('7');await d.getByLabel('Commento R1 Lupo').fill('Bene; collega meglio i passi.');
 await d.locator('.open-answer').first().getByRole('button',{name:'Salva'}).click();
 await has(t.locator('#test-status'),'Salvato R1 di Lupo','voto salvato');await shot(t,'docente');
 const g=Object.values(grades)[0].R1;assert(g.grade==='7'&&g.comment==='Bene; collega meglio i passi.','voto registrato');
 let [dl]=await Promise.all([t.waitForEvent('download'),t.getByRole('button',{name:'CSV per studente'}).click()]);
 let text=fs.readFileSync(await dl.path(),'utf8').replace(/^﻿/,'');
 assert(text.split('\n')[0].startsWith('"Studente";"Tappa 1"')&&text.includes('"Lupo"')&&text.includes('"7"')&&text.includes('Ho aperto la stamperia'),'CSV per studente: '+text.slice(0,300));
 [dl]=await Promise.all([t.waitForEvent('download'),t.getByRole('button',{name:'CSV per risposta'}).click()]);
 const lines=fs.readFileSync(await dl.path(),'utf8').replace(/^﻿/,'').split('\n');
 assert(lines.length===12&&lines.some(l=>l.includes('"T2.2"')&&l.includes('"soluzione vista"')),'CSV per risposta: '+lines.slice(0,3).join(' | '));
 await t.getByRole('button',{name:'PDF per studente'}).click();await t.waitForFunction(()=>window.__printed===1);
 assert(await t.locator('#cards .report-student').count()===1,'una pagina per studente');
 const pdf=await t.locator('#cards .report-student').textContent();// visibile solo in stampa
 assert(pdf.includes('Voto: 7')&&pdf.includes('La catena della modernità')&&pdf.includes('Ho aperto la stamperia'),'PDF: '+pdf.slice(0,200));
 await t.getByRole('button',{name:'Cancella le risposte di questa sessione'}).click();
 await t.getByRole('button',{name:'Tocca di nuovo per cancellare tutte le risposte'}).click();
 await has(t.locator('#test-status'),'cancellate','cancellazione');
 assert(!Object.keys(answers).length,'risposte non cancellate');
 assert(!errors.length,'errori: '+errors.join(' | '));
 await browser.close();server.close();console.log('TEST-FINALE-OK');
})().catch(e=>{console.error(e);process.exit(1);});
