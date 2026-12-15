/* Collaudo nel browser (Chromium, telefono 390×844): partita completa di 30 turni giocata dall'interfaccia, ripasso a fine
 * capitolo, ripresa dopo il ricaricamento, nessun errore in console. Uso: node scripts/build.cjs && node tests/browser.cjs [cartella-schermate] */
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const dist=path.resolve(__dirname,'..','dist'),out=process.argv[2]??null;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.txt':'text/plain'};
const server=http.createServer((q,r)=>{const f=path.join(dist,decodeURIComponent(q.url.split(/[?#]/)[0])==='/'?'index.html':decodeURIComponent(q.url.split(/[?#]/)[0]));if(!f.startsWith(dist)||!fs.existsSync(f)){r.writeHead(404);r.end();return;}r.writeHead(200,{'content-type':types[path.extname(f)]??'application/octet-stream'});fs.createReadStream(f).pipe(r);});
const assert=(c,m)=>{if(!c)throw Error(m);};
(async()=>{
 await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text());});
 page.on('requestfailed',q=>{if(!/^https:\/\/fonts\./.test(q.url()))errors.push('rete: '+q.url());});
 await page.route(/^https:\/\/fonts\./,r=>r.abort());
 if(out)fs.mkdirSync(out,{recursive:true});
 const shot=async n=>{if(out)await page.screenshot({path:path.join(out,n+'.png'),fullPage:true});};
 await page.goto(base);await shot('01-home');
 await page.getByRole('button',{name:'Inizia a giocare'}).click();
 await page.getByRole('button',{name:'Continua'}).click();await shot('02-prologo');
 await page.getByRole('button',{name:'Salta l’introduzione'}).click();
 await page.getByRole('button',{name:'Continua'}).click();
 let turns=0,reviews=0;
 for(let guard=0;guard<200;guard++){
  if(await page.locator('.final').count())break;
  if(await page.locator('.review').count()){
   await page.locator('.review-options .option').first().click();reviews++;
   await page.locator('.review-feedback').waitFor();
   await page.locator('.review button.primary').click();continue;
  }
  if(await page.locator('.report').count()){if(turns===1)await shot('04-resoconto');await page.locator('.report button.primary').click();continue;}
  if(await page.locator('.narrative').count()){await page.locator('.narrative button.primary').click();continue;}
  // Turno
  if(turns===0)await shot('03-turno');
  // Stessa strategia di riferimento dei test del motore, calcolata nella pagina: decisione e due ordini.
  const plan=await page.evaluate(()=>{const C=window.ModernaCampagna,E=window.ModernaEconomia,T=window.ModernaTesti,s=window.ModernaApp.state();
   const t=C.current(s),d=t.dilemma?t.dilemma.options.find(o=>C.optionAllowed(s,o)).id:null,list=C.available(s,d);let best=null,bv=-Infinity;
   for(const a of list)for(const b of list){if(a.id>=b.id||a.key===b.key)continue;let r;try{r=C.preview(s,[a.id,b.id],d).result;}catch{continue;}
    const v=-r.gap*100+(a.key==='project'||b.key==='project'?10:0)+(a.id==='sell'||b.id==='sell'?2:0)+E.points(r.state)*.01+(r.state.trust<30?-20:0);if(v>bv){bv=v;best=[a.id,b.id];}}
   return {decision:d?T.t('dilemma.'+t.dilemma.id+'.'+d):null,orders:best.map(id=>T.t('action.'+id))};});
  if(plan.decision&&await page.locator('.step.is-active .options').count()){await page.locator('.step.is-active .options .option',{hasText:plan.decision}).first().click();}
  for(const name of plan.orders)await page.locator('#orders .order').filter({has:page.locator('.order-title',{hasText:new RegExp('^'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')})}).first().click();
  const go=page.getByRole('button',{name:'Conferma il turno'});
  await go.click();turns++;
  if(turns===3){await page.reload();await page.getByRole('button',{name:'Continua la partita'}).click();}
 }
 await shot('05-finale');
 const title=await page.locator('.final h1').textContent();
 const state=await page.evaluate(()=>window.ModernaApp.state());
 console.log(JSON.stringify({turns,reviews,title,index:state.index,collapsed:state.collapsed,errors}));
 assert(state.index===30||state.collapsed,'partita non finita');
 assert(reviews===(state.collapsed?reviews:5),'ripassi mancanti: '+reviews);
 assert(!errors.length,'errori: '+errors.join(' | '));
 // Pagina docente: si apre senza errori
 await page.goto(base+'docente.html');await page.waitForTimeout(300);assert(!errors.length,'errori docente: '+errors.join(' | '));
 await browser.close();server.close();console.log('OK');
})().catch(e=>{console.error(e);process.exit(1);});
