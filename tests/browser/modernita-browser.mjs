// Test browser di Modernità (Playwright). Non fa parte di `npm test`: richiede Chromium (WebKit se installato).
// Uso: npm run test:browser   (MODERNITA_SHOTS=cartella per gli screenshot; predefinita: cartella temporanea del sistema)
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium,webkit}=require('playwright');
const root=join(dirname(fileURLToPath(import.meta.url)),'..','..');
const shots=process.env.MODERNITA_SHOTS??tmpdir();

const freePort=()=>new Promise((res,rej)=>{const s=createServer();s.listen(0,'127.0.0.1',()=>{const {port}=s.address();s.close(()=>res(port));});s.on('error',rej);});
const port=await freePort();
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
const URL=`http://127.0.0.1:${port}/games/modernita/`;
for(let i=0;i<50;i++){try{if((await fetch(URL)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}

const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
const watch=page=>{
 const log={errors:[],external:[]};
 page.on('pageerror',e=>log.errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')log.errors.push(m.text());});
 page.on('request',r=>{const u=new globalThis.URL(r.url());if(!['127.0.0.1','localhost'].includes(u.hostname)&&!['data:','blob:'].includes(u.protocol))log.external.push(r.url());});
 return log;
};

// Controlli di accessibilita' eseguiti dentro la pagina.
const contrastFailures=page=>page.evaluate(()=>{
 const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return[0,0,0,0];const p=m[1].split(/[ ,/]+/).filter(Boolean).map(Number);return[p[0],p[1],p[2],p.length>3?p[3]:1];};
 const blend=(f,b)=>[0,1,2].map(i=>f[i]*f[3]+b[i]*(1-f[3])).concat([1]);
 const lum=c=>{const l=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});return .2126*l[0]+.7152*l[1]+.0722*l[2];};
 const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const bgOf=e=>{const layers=[];for(let n=e;n;n=n.parentElement){const c=parse(getComputedStyle(n).backgroundColor);if(c[3]>0)layers.push(c);if(c[3]===1)break;}let base=[255,255,255,1];for(const l of layers.reverse())base=blend(l,base);return base;};
 const opac=e=>{let o=1;for(let n=e;n;n=n.parentElement)o*=+getComputedStyle(n).opacity;return o;};
 const out=[];
 document.querySelectorAll('details').forEach(d=>{d.open=true;});
 for(const e of document.querySelectorAll('body *')){
  if(!e.checkVisibility())continue;
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
  const cs=getComputedStyle(e),bg=bgOf(e);let fg=parse(cs.color);fg=blend([fg[0],fg[1],fg[2],fg[3]*opac(e)],bg);
  const size=parseFloat(cs.fontSize),large=size>=24||(size>=18.66&&+cs.fontWeight>=700);
  const r=ratio(fg,bg);if(r<(large?3:4.5))out.push(r.toFixed(2)+' '+(e.className||e.tagName)+' '+e.textContent.trim().slice(0,24));
 }
 return out;
});
const smallTargets=page=>page.evaluate(()=>[...document.querySelectorAll('button,summary,a[href],input,select')].filter(e=>e.checkVisibility()&&(e.getBoundingClientRect().width<43.5||e.getBoundingClientRect().height<43.5)).map(e=>(e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)));
const h1Count=page=>page.locator('h1').count();
// Etichette dei settori non troncate: nessun testo dentro la mappa supera la larghezza del proprio pulsante.
const clippedMap=page=>page.evaluate(()=>[...document.querySelectorAll('.zone')].flatMap(z=>{const zr=z.getBoundingClientRect();return [...z.querySelectorAll('span')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&(r.right>zr.right+1||r.left<zr.left-1||x.scrollWidth>x.clientWidth+1);}).map(x=>x.textContent);}));

// Scene illustrate (parte G): pronta, descritta, composta in meno di 150 ms, senza errore.
const sceneTimes=[];
async function sceneOk(page,sel,label){
 await page.waitForSelector(sel+'[data-ms]',{timeout:8000});
 const f=page.locator(sel).first();
 assert.equal(await f.getAttribute('data-error'),null,label+': scena in errore');
 const ms=Number(await f.getAttribute('data-ms'));sceneTimes.push([label,ms]);
 assert.ok(ms<150,label+': composizione '+ms+' ms (limite 150)');
 const svgLabel=await f.locator('svg[role=img]').first().getAttribute('aria-label');
 assert.ok(svgLabel&&svgLabel.length>20,label+': aria-label della scena');
 assert.equal(await f.locator('svg').count()>0,true);
 return {ms,label:svgLabel};
}
// Attende che il backend simulato abbia ricevuto una chiamata (la sincronizzazione parte senza aspettare la risposta).
const expectCall=async(state,pred,ms)=>{const t0=Date.now();while(!state.calls.some(pred)){if(Date.now()-t0>ms)throw Error('chiamata attesa non arrivata');await new Promise(r=>setTimeout(r,50));}};
const next=page=>page.locator('.narrative-page .primary').click();
// Avanza home, prologo e capitolo fino al primo turno.
const toGame=async page=>{for(let i=0;i<12&&await page.locator('.narrative-page').count();i++)await next(page);};
const afterReport=async page=>{await page.locator('.report-page').waitFor();await page.locator('.report-page .primary').click();};
// Sceglie la decisione (se c'e') e due ordini che producano un'anteprima valida. Con due ordini il passo degli ordini si chiude:
// per ritentare si riapre con "Cambia".
async function chooseOrders(page){
 const primary=page.locator('.confirm-bar .primary');
 if(await primary.isEnabled())return;
 if(await page.locator('.decision-panel').count())await page.locator('.decision-panel button').first().click();
 if(!(await page.locator('.step-card.is-active[data-step=orders]').count()))await page.locator('[data-fid=change-orders]').click();
 const cards=page.locator('.orders .explained-order');
 const total=await cards.count();
 for(let i=0;i<total;i++){
  for(let j=i+1;j<total;j++){
   const a=cards.nth(i),b=cards.nth(j);
   if(!(await a.isEnabled()))continue;
   await a.click();
   if(await b.isEnabled()){
    await b.click();
    if(await primary.isEnabled())return;
    await page.locator('[data-fid=change-orders]').click();
    await cards.nth(j).click();
   }
   await cards.nth(i).click();
  }
 }
 throw Error('nessuna coppia di ordini valida');
}
async function playToFinal(page,label,height){
 let turns=0,reportDone=false;
 while(turns<25&&!(await page.locator('.final-page').count())){
  if(await page.locator('.narrative-page').count()){await next(page);continue;}
  if(await page.locator('.report-page').count()){assert.ok(await overflow(page)<=2,label+': overflow nel resoconto');if(!reportDone){await sceneOk(page,'.report-page .scene',label+' resoconto');reportDone=true;}await page.locator('.report-page .primary').click();continue;}
  await chooseOrders(page);
  assert.ok(await overflow(page)<=2,label+': overflow al turno '+turns);
  const bar=await page.locator('.confirm-bar .primary').boundingBox();
  assert.ok(bar&&bar.y>=0&&bar.y+bar.height<=height+1,label+': conferma fuori dallo schermo al turno '+turns);
  await page.locator('.confirm-bar .primary').click();turns++;
 }
 await page.locator('.final-page').waitFor();
 assert.ok(turns>=3&&turns<=20,label+': turni '+turns);
 assert.ok(await page.locator('.final-page h1').innerText());
 await sceneOk(page,'.final-page .scene',label+' finale');
 if(shots)await page.screenshot({path:join(shots,'scena-finale-'+label.replace(/[^a-zA-Z0-9]+/g,'-')+'.png')});
 assert.ok(await overflow(page)<=2,label+': overflow nel finale');
 return turns;
}

try{
 const engines=[['chromium',chromium]];
 try{const b=await webkit.launch();await b.close();engines.push(['webkit',webkit]);}catch{console.log('WebKit non disponibile: solo Chromium');}
 for(const [name,engine] of engines){
  const browser=await engine.launch({headless:true});
  try{
   for(const [w,h] of [[390,844],[360,800]]){
    const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
    const page=await context.newPage();const log=watch(page);
    await page.goto(URL);
    // Home
    assert.equal(await page.locator('.how-to li').count(),3,'come si gioca');
    assert.match(await page.locator('.narrative-kicker').innerText(),/^1355.1590$/,'anni della home senza separatore');
    // Introduzione in quattro schermate con indicatori spiegati
    await next(page);
    assert.match(await page.locator('.narrative-kicker').innerText(),/1 \/ 4/);
    await next(page);await next(page);
    assert.equal(await page.locator('.indicator-help dt').count(),5,'cinque indicatori principali spiegati');
    assert.ok(await page.locator('.quiet',{hasText:/Salta/}).count()===1,'pulsante Salta assente');
    await next(page);await next(page);
    // Capitolo, poi primo turno con tutorial
    assert.ok(await page.locator('.narrative-page h1').innerText(),'capitolo');
    await next(page);
    assert.equal(await page.locator('.step-tip').count(),1,'tutorial del primo turno assente');
    assert.equal(await page.locator('.step-card.is-active').count(),1,'un solo passo aperto');
    assert.equal(await page.locator('.sector-map button.zone').count(),5,'mappa dei settori');
    assert.equal(await page.locator('.metrics-grid.main-grid > div').count(),5,'cinque indicatori principali');
    const bar=await page.locator('.confirm-bar .primary').boundingBox();
    assert.ok(bar&&bar.y>=0&&bar.y+bar.height<=h+1,'barra di conferma fuori dallo schermo');
    // Gli ordini sono bloccati finche' non si sceglie la decisione
    assert.ok(await page.locator('.orders .explained-order:not(:disabled)').count()===0,'ordini non bloccati dal dilemma');
    // Decisione: si apre il passo degli ordini; la mappa filtra e la spiegazione si apre senza ridisegnare
    await page.locator('.decision-panel button').first().click();
    // La mappa filtra gli ordini
    const all=await page.locator('.orders .explained-order').count();
    await page.locator('.zone[data-zone=city]').click();
    assert.ok(await page.locator('.orders .explained-order').count()<=all,'filtro del settore');
    assert.equal(await page.locator('.zone[data-zone=city]').getAttribute('aria-pressed'),'true');
    await page.locator('.map-all').click();
    // Spiegazione di un ordine senza ridisegnare
    await page.locator('.info-toggle').first().click();
    assert.equal(await page.locator('.info-toggle').first().getAttribute('aria-expanded'),'true');
    await chooseOrders(page);
    assert.ok(await page.locator('.effect').count()>0,'effetti per ordine mancanti');
    assert.equal(await page.locator('.main-grid.is-preview').count(),1,'anteprima negli indicatori mancante');
    assert.equal(await page.locator('.cover-row').count(),2,'copertura dei fabbisogni');
    assert.equal(await page.locator('.cover-note').count(),1,'riga neutra della vendita esterna');
    assert.ok(await page.locator('.preview-reasons li').count()<=4,'al massimo 4 voci causali');
    if(w===390){
     // Screenshot dell'intero turno con anteprima, in italiano e in arabo (stato identico)
     await page.screenshot({path:join(shots,'modernita-mobile-it.png'),fullPage:true});
     await page.locator('#ar').click();
     assert.ok(await overflow(page)<=2,'RTL overflow con anteprima');
     await page.screenshot({path:join(shots,'modernita-mobile-ar.png'),fullPage:true});
     await page.locator('#it').click();
    }
    await page.locator('.confirm-bar .primary').click();
    await page.locator('.report-page').waitFor();
    assert.equal(await page.locator('.report-row').count(),5,'resoconto con cinque righe');
    await afterReport(page);
    assert.match(await page.locator('.turn-kicker').first().innerText(),/2/);
    // Ricarica: ripresa dal turno 2
    await page.reload();
    await next(page);
    assert.match(await page.locator('.turn-kicker').first().innerText(),/2/,'ripresa dal turno 2');
    // IT/AR: direzione, overflow, anno senza separatore
    await page.locator('#ar').click();
    assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
    assert.ok(await overflow(page)<=2,'RTL overflow');
    assert.match(await page.locator('.year').innerText(),/^\d{4}$/,'anno senza separatore');
    await page.locator('#it').click();
    assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
    assert.ok(await overflow(page)<=2,'LTR overflow');
    // Partita completa da mobile in italiano
    const turns=await playToFinal(page,name+' mobile '+w+' IT',h);
    assert.ok(turns>=2);
    assert.deepEqual(log.errors,[],'errori di console');assert.deepEqual(log.external,[],'richieste di rete esterne');
    await context.close();
   }
   // Partita completa da mobile in arabo
   {
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const page=await context.newPage();const log=watch(page);
    await page.goto(URL);await page.locator('#ar').click();
    await toGame(page);
    await playToFinal(page,name+' mobile AR',844);
    assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
    assert.equal(await page.locator('.final-page table tr').count()>2,true);
    if(name==='chromium')await page.screenshot({path:join(shots,'modernita-final-ar.png'),fullPage:true});
    assert.deepEqual(log.errors,[]);assert.deepEqual(log.external,[]);
    await context.close();
   }
   // Partita completa su desktop, con controllo di overflow a ogni turno e colonne affiancate
   {
    const desk=await browser.newContext({viewport:{width:1280,height:800}});
    const page=await desk.newPage();const log=watch(page);
    await page.goto(URL);
    await toGame(page);
    const l=await page.locator('.col-left').boundingBox(),r=await page.locator('.col-right').boundingBox();
    assert.ok(l&&r&&Math.abs(l.y-r.y)<4&&l.x!==r.x,'due colonne su desktop');
    if(name==='chromium')await page.screenshot({path:join(shots,'modernita-desktop-it.png')});
    await playToFinal(page,name+' desktop',800);
    assert.deepEqual(log.errors,[]);assert.deepEqual(log.external,[]);
    await desk.close();
   }
   // Accessibilita': contrasti, bersagli, titoli, regione live persistente, ingombro della barra, zoom e testo ingrandito
   for(const lang of ['it','ar']){
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const page=await context.newPage();const log=watch(page);
    await page.goto(URL);await page.locator('.narrative-page').waitFor();if(lang==='ar')await page.locator('#ar').click();
    const check=async label=>{
     assert.deepEqual(await contrastFailures(page),[],label+' '+lang+': contrasto AA');
     assert.deepEqual(await smallTargets(page),[],label+' '+lang+': bersagli sotto 44 px');
     assert.equal(await h1Count(page),1,label+' '+lang+': un solo h1');
     assert.ok(await overflow(page)<=2,label+' '+lang+': overflow');
    };
    await check('home');
    const liveHandle=await page.evaluateHandle(()=>document.querySelector('#live'));
    assert.equal(await page.locator('#live[aria-live=polite][role=status]').count(),1,'regione live persistente');
    await next(page);await check('introduzione');await next(page);await check('introduzione 2');await next(page);await check('introduzione 3');await next(page);await check('introduzione 4');await next(page);await check('capitolo');await next(page);
    await check('turno 1');
    assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('h1')),true,'focus sul titolo dopo il cambio di schermata');
    assert.deepEqual(await clippedMap(page),[],lang+': etichette della mappa troncate');
    // Con il tutorial attivo la barra fissa e' bassa e non copre il contenuto
    for(const [w,h] of [[390,844],[360,800]]){
     await page.setViewportSize({width:w,height:h});
     const bar=await page.locator('.confirm-bar').boundingBox();
     assert.ok(bar.height<=92,lang+' '+w+': barra di conferma alta '+bar.height);
     const tip=await page.locator('.step-tip').boundingBox(),barBox=bar;
     assert.ok(tip&&await page.locator('.confirm-bar .step-tip').count()===0,'il suggerimento sta fuori dalla barra');
     assert.ok(await page.evaluate(()=>getComputedStyle(document.querySelector('main')).paddingBottom)!=='0px','spazio sotto il contenuto');
     assert.ok(barBox.y+barBox.height<=h+1);
     assert.deepEqual(await clippedMap(page),[],lang+' '+w+': etichette della mappa troncate');
    }
    await page.setViewportSize({width:390,height:844});
    // Focus visibile e tabulazione senza trappole
    await page.keyboard.press('Tab');
    const ring=await page.evaluate(()=>{const e=document.activeElement,c=getComputedStyle(e);return {w:parseFloat(c.outlineWidth),style:c.outlineStyle,shadow:c.boxShadow};});
    assert.ok(ring.style!=='none'&&ring.w>=2&&ring.shadow!=='none','focus-visible ben visibile');
    const visited=new Set();
    for(let i=0;i<80;i++){await page.keyboard.press('Tab');visited.add(await page.evaluate(()=>{const e=document.activeElement;return e.dataset?.fid||e.id||e.tagName+e.textContent.slice(0,12);}));}
    assert.ok(visited.size>12,lang+': la tabulazione scorre su piu di 12 elementi');
    await chooseOrders(page);await check('anteprima');
    const marker=await page.evaluate(()=>{document.querySelector('#live').dataset.keep='1';return document.querySelector('#live').dataset.keep;});
    await page.locator('.confirm-bar .primary').click();
    await page.waitForFunction(()=>document.querySelector('#live').textContent.length>10);
    assert.equal(await page.evaluate(()=>document.querySelector('#live').dataset.keep),marker,'la regione live non e stata ridisegnata');
    assert.ok(await liveHandle.evaluate(n=>n.isConnected),'regione live ancora nel documento');
    assert.equal(await page.locator('#game [aria-live]').count(),0);
    await check('resoconto');
    await afterReport(page);
    // Ingrandimento 200% (finestra di 195 px) e testo al 200%, anche in arabo
    for(const [w,h,extra] of [[195,422,''],[320,640,'html{font-size:32px!important}']]){
     await page.setViewportSize({width:w,height:h});
     const st=extra?await page.addStyleTag({content:extra}):null;
     await page.evaluate(()=>window.scrollTo(0,0));
     assert.ok(await overflow(page)<=2,lang+' '+w+(extra?' testo 200%':' zoom 200%')+': overflow orizzontale');
     await chooseOrders(page);
     assert.ok(await overflow(page)<=2,lang+' '+w+': overflow con anteprima');
     const bar=await page.locator('.confirm-bar').boundingBox();
     assert.ok(bar.height<h*.45,lang+' '+w+': la barra non deve occupare oltre il 45% dello schermo ('+bar.height+')');
     if(st)await st.evaluate(n=>n.remove());
    }
    await page.setViewportSize({width:390,height:844});
    // Prefers-reduced-motion: nessuna transizione o animazione attiva
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.evaluate(()=>[...document.querySelectorAll('*')].every(e=>{const c=getComputedStyle(e);return parseFloat(c.transitionDuration)<=0.001&&parseFloat(c.animationDuration)<=0.001;})),true,'reduced-motion');
    assert.deepEqual(log.errors,[]);assert.deepEqual(log.external,[]);
    await context.close();
   }
   // Finale: titoli, contrasto e bersagli (italiano e arabo, 4 larghezze)
   for(const [w,h] of [[390,844],[360,800],[768,1024],[1280,800]]){
    const context=await browser.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});
    const page=await context.newPage();
    await page.addInitScript(()=>localStorage.setItem('modernita.v1:lang','ar'));
    await page.goto(URL);
    await toGame(page);
    assert.deepEqual(await contrastFailures(page),[],w+' AR turno: contrasto');
    assert.deepEqual(await smallTargets(page),[],w+' AR turno: bersagli');
    assert.deepEqual(await clippedMap(page),[],w+' AR: mappa');
    await playToFinal(page,'a11y '+w,h);
    assert.deepEqual(await contrastFailures(page),[],w+' AR finale: contrasto');
    assert.equal(await h1Count(page),1,'h1 del finale');
    assert.equal(await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3')].map(h=>+h.tagName[1]).every((l,i,a)=>i===0||l-a[i-1]<=1)),true,'gerarchia dei titoli senza salti');
    await context.close();
   }
   // Regole di Guerra totale riformulate: passi, etichetta del pulsante, stima e anteprima, resoconto, prologo; nessun overflow
   for(const lang of ['it','ar'])for(const [w,h] of [[360,800],[390,844],[768,1024],[1280,800]]){
    const context=await browser.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});
    const page=await context.newPage();const log=watch(page);
    const L=lang==='it';
    await page.addInitScript(l=>localStorage.setItem('modernita.v1:lang',l),lang);
    await page.goto(URL);
    const tag=lang+' '+w;
    assert.ok(await overflow(page)<=2,tag+': overflow home');
    await next(page);await next(page);
    // Prologo: un esempio concreto di ordine, con effetti e numeri prima e dopo
    assert.ok(await page.locator('.demo .effect').count()>=2,tag+': esempio di ordine nel prologo');
    assert.ok((await page.locator('.demo-result').innerText()).match(/\d/),tag+': risultato dell esempio');
    assert.ok(await overflow(page)<=2,tag+': overflow prologo');
    await next(page);await next(page);await next(page);await next(page);
    // Un solo passo aperto; ordine dei passi decisione, ordini, conferma
    const active=()=>page.locator('.step-card.is-active').evaluateAll(n=>n.map(x=>x.dataset.step));
    const label=()=>page.locator('.confirm-bar .primary').innerText();
    assert.deepEqual(await active(),['decide'],tag+': primo passo');
    assert.equal(await page.locator('.step-card').count(),3);
    assert.deepEqual(await page.locator('.step-n').allInnerTexts(),[1,2,3].map(n=>new Intl.NumberFormat(lang).format(n)),tag+': passi numerati');
    if(L)assert.equal(await label(),'Prima rispondi alla decisione');
    assert.ok(await page.locator('.confirm-bar .primary').isDisabled());
    await page.locator('.decision-panel button').first().click();
    assert.deepEqual(await active(),['orders'],tag+': dopo la decisione');
    assert.equal(await page.locator('.metrics-state').count(),0,tag+': nessuna etichetta prima degli ordini');
    if(L)assert.equal(await label(),'Scegli 2 ordini');
    const cards=page.locator('.orders .explained-order:not(:disabled)');
    const before=await page.locator('.metrics-grid [data-indicator=cash] strong').innerText();
    await cards.nth(0).click();
    // Stima con un ordine
    assert.equal(await page.locator('.metrics-state').count(),1,tag+': etichetta della stima');
    if(L){assert.match(await page.locator('.metrics-state').innerText(),/^Stima/);assert.equal(await label(),'Scegli ancora 1 ordine');}
    assert.ok(await page.locator('.metrics-grid.is-preview .delta').count()>0,tag+': variazioni nella stima');
    assert.ok((await page.locator('.confirm-bar .bar-status').innerText()).includes(new Intl.NumberFormat(lang).format(1)),tag+': conto degli ordini');
    // Ordini incompatibili spiegati
    assert.ok(await page.locator('.order-reason').count()>0,tag+': motivo dell ordine non combinabile');
    if(L)assert.match(await page.locator('.order-reason').first().innerText(),/Non combinabile con: .+/);
    // Due ordini: anteprima esatta
    await cards.nth(1).click();
    if(!(await page.locator('.confirm-bar .primary').isEnabled())){await page.locator('[data-fid=change-orders]').click();await cards.nth(1).click();await chooseOrders(page);}
    assert.deepEqual(await active(),['confirm'],tag+': passo di conferma');
    if(L){assert.match(await page.locator('.metrics-state').innerText(),/^Anteprima/);assert.equal(await label(),'Conferma ordini');}
    assert.ok(await overflow(page)<=2,tag+': overflow con anteprima');
    // Il pulsante e il conto restano dentro lo schermo
    const bar=await page.locator('.confirm-bar .primary').boundingBox();
    assert.ok(bar&&bar.y>=0&&bar.y+bar.height<=h+1,tag+': conferma fuori schermo');
    await page.locator('.confirm-bar .primary').click();
    // Resoconto: cinque righe, fabbisogni, vendita esterna neutra, cause (al massimo 5), pulsante per il turno successivo
    await page.locator('.report-page').waitFor();
    assert.equal(await page.locator('.report-row').count(),5,tag+': cinque righe del resoconto');
    assert.equal(await page.locator('.report-row .report-delta').count(),5);
    assert.equal(await page.locator('.report-page .cover-row').count(),2);assert.equal(await page.locator('.report-page .cover-note').count(),1);
    const causes=await page.locator('.report-page .feedback-list li').count();
    assert.ok(causes>=1&&causes<=5,tag+': cause '+causes);
    assert.equal(await page.locator('.chapter-result').count(),0,tag+': esito dell obiettivo solo a fine capitolo');
    assert.ok(await page.locator('.report-page .sector-map').count()===1,tag+': scena nel resoconto');
    assert.ok(await overflow(page)<=2,tag+': overflow resoconto');
    assert.equal(await h1Count(page),1);
    await page.waitForFunction(()=>document.querySelector('#live').textContent.length>10);
    await page.locator('.report-page .primary').click();
    assert.deepEqual(await active(),['orders'],tag+': turno 2 senza dilemma, il passo della decisione non c e');
    assert.equal(await page.locator('.step-card').count(),2,tag+': due passi senza dilemma');
    assert.equal(await page.locator('.prev-outcome').count(),1,tag+': esito del turno precedente');
    assert.ok(await overflow(page)<=2,tag+': overflow turno 2');
    // Dettagli: indicatori secondari, regimi, piano del lavoro
    await page.locator('.more-detail summary').first().click();
    assert.equal(await page.locator('.more-detail [data-indicator]').count(),5,tag+': indicatori secondari nei Dettagli');
    assert.ok(await overflow(page)<=2,tag+': overflow con Dettagli aperti');
    assert.deepEqual(log.errors,[]);assert.deepEqual(log.external,[]);
    await context.close();
   }
   // Piastre del prologo e del capitolo, desktop
   {
    const context=await browser.newContext({viewport:{width:1280,height:800}});
    const page=await context.newPage();const log=watch(page);
    await page.goto(URL);let i=0;
    while(await page.locator('.narrative-page').count()&&i<8){
     await sceneOk(page,'.narrative-page .scene','piastra '+i);
     if(name==='chromium')await page.screenshot({path:join(shots,'piastra-'+i+'.png')});
     await next(page);i++;
    }
    assert.ok(i>=6,'home, quattro schermate di prologo e capitolo');
    assert.deepEqual(log.errors,[]);await context.close();
   }
   // Scene illustrate: home, turno, cambio di stato e di settore, resoconto, in italiano e arabo a quattro larghezze
   {
    const shotDir=process.env.MODERNITA_SHOTS??tmpdir();
    for(const lang of ['it','ar'])for(const [w,h] of [[360,800],[390,844],[768,1024],[1280,800]]){
     const tag=name+' scene '+lang+' '+w;
     const context=await browser.newContext({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700});
     const page=await context.newPage();const log=watch(page);
     await page.goto(URL);if(lang==='ar')await page.locator('#ar').click();
     await sceneOk(page,'.narrative-page .scene',tag+' home');
     assert.ok(await overflow(page)<=2,tag+': overflow home');
     if(name==='chromium')await page.screenshot({path:join(shotDir,`scena-home-${lang}-${w}.png`)});
     await toGame(page);
     await sceneOk(page,'.sector-map .scene',tag+' turno');
     assert.ok(await overflow(page)<=2,tag+': overflow turno');
     assert.equal(await page.locator('.sector-map button.zone').count(),5,tag+': pulsanti dei settori ancora pulsanti');
     const before=await page.locator('.sector-map .scene').getAttribute('data-scene');
     const labelBefore=await page.locator('.sector-map .scene svg').getAttribute('aria-label');
     // Cambio di settore: la scena cambia
     await page.locator('.zone[data-zone=city]').click();
     await page.waitForFunction(b=>document.querySelector('.sector-map .scene')?.dataset.scene!==b&&document.querySelector('.sector-map .scene[data-ms]'),before);
     assert.equal(await page.locator('.sector-map .scene').getAttribute('data-scene'),'scena-city',tag+': scena della citta');
     assert.notEqual(await page.locator('.sector-map .scene svg').getAttribute('aria-label'),labelBefore);
     await page.locator('.zone[data-zone=trade]').click();
     await page.waitForFunction(()=>document.querySelector('.sector-map .scene')?.dataset.scene==='scena-trade');
     // Una nuova resa dell'app con la stessa scena non rimonta ne' riavvia la scena
     const gen=await page.locator('.sector-map .scene svg').evaluate(n=>(n.__t=1));
     if(await page.locator('.decision-panel button').count())await page.locator('.decision-panel button').first().click();
     await page.locator('.info-toggle').first().click();
     assert.equal(await page.locator('.sector-map .scene svg').evaluate(n=>n.__t),1,tag+': scena rimontata senza motivo');
     await page.locator('.map-all').click();
     assert.ok(await overflow(page)<=2,tag+': overflow dopo il cambio di settore');
     // Controlli di movimento: bersagli da 44 px, pausa e ripresa
     const pause=page.locator('.sector-map .scene-pause');
     if(await pause.isVisible()){
      const box=await pause.boundingBox();assert.ok(box.width>=43.5&&box.height>=43.5,tag+': pausa sotto 44 px');
      await pause.click();
     }
     if(name==='chromium')await page.screenshot({path:join(shotDir,`scena-turno-${lang}-${w}.png`),fullPage:w<700});
     // Resoconto dopo un turno
     await chooseOrders(page);await page.locator('.confirm-bar .primary').click();
     await sceneOk(page,'.report-page .scene',tag+' resoconto');
     assert.ok(await overflow(page)<=2,tag+': overflow resoconto');
     if(name==='chromium'&&w!==768)await page.screenshot({path:join(shotDir,`scena-resoconto-${lang}-${w}.png`),fullPage:w<700});
     assert.deepEqual(log.errors,[],tag+': errori di console');assert.deepEqual(log.external,[],tag+': richieste esterne');
     await context.close();
    }
    // Movimento ridotto: nessuna animazione, nessun pulsante di pausa
    {
     const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
     const page=await context.newPage();const log=watch(page);
     await page.goto(URL);await sceneOk(page,'.narrative-page .scene','movimento ridotto');
     assert.notEqual(await page.locator('.narrative-page .scene-stage').getAttribute('data-motion'),'playing');
     assert.equal(await page.locator('.narrative-page .scene-controls').isVisible(),false,'controlli nascosti con movimento ridotto');
     assert.deepEqual(log.errors,[]);await context.close();
    }
    // Caricamento fallito: resta la didascalia testuale e il gioco funziona
    {
     const context=await browser.newContext({viewport:{width:390,height:844}});
     const page=await context.newPage();const log=watch(page);
     await page.route('**/bottega/generati/studi.json',r=>r.abort());
     await page.goto(URL);
     await page.waitForSelector('.narrative-page .scene[data-error]');
     assert.ok((await page.locator('.narrative-page .scene-caption').innerText()).length>20,'didascalia di riserva');
     assert.equal(await page.locator('.narrative-page .scene-stage svg').count(),0);
     await toGame(page);await page.waitForSelector('.sector-map .scene[data-error]');
     assert.equal(await page.locator('.sector-map button.zone').count(),5,'mappa utilizzabile senza scena');
     assert.ok(await overflow(page)<=2);
     await context.close();
    }
    // Caricamento lento: il gioco resta usabile mentre la scena arriva
    {
     const context=await browser.newContext({viewport:{width:390,height:844}});
     const page=await context.newPage();
     await page.route('**/bottega/generati/studi.json',async r=>{await new Promise(x=>setTimeout(x,1500));await r.continue();});
     await page.goto(URL);
     assert.ok((await page.locator('.narrative-page .scene-caption').innerText()).length>20,'didascalia mentre la scena carica');
     await page.locator('.narrative-page .primary').click();
     await sceneOk(page,'.narrative-page .scene','caricamento lento');
     await context.close();
    }
   }
   // ---- Parte H: area docenti e classi. Backend SIMULATO: nessuna richiesta raggiunge un database vero. ----
   // Modalita' locale (config.js vuoto): link docenti, nessuna richiesta di rete, ingresso in classe che spiega il problema.
   {
    const context=await browser.newContext({viewport:{width:360,height:800}});
    const page=await context.newPage();const log=watch(page);const requests=[];
    page.on('request',r=>requests.push(r.url()));
    await page.goto(URL);
    assert.ok(await page.locator('#teacher').isVisible(),'link Area docenti nella testata');
    assert.equal(await page.locator('.teacher-box a[href="docente.html"]').count(),1,'riquadro docenti nella home');
    assert.ok(await overflow(page)<=2,'overflow home con link docenti');
    assert.deepEqual(await contrastFailures(page),[],'home con riquadro docenti: contrasto');assert.deepEqual(await smallTargets(page),[],'home con riquadro docenti: bersagli');
    await page.locator('#ar').click();
    assert.ok(await overflow(page)<=2,'overflow home in arabo con link docenti');
    assert.match(await page.locator('#teacher').innerText(),/[؀-ۿ]/,'link docenti tradotto');
    assert.match(await page.locator('.teacher-box').innerText(),/[؀-ۿ]/);
    assert.deepEqual(await contrastFailures(page),[],'home AR con riquadro docenti: contrasto');
    await page.locator('#it').click();
    // Area docenti senza configurazione: spiega, non chiede accesso, non fa richieste.
    await page.locator('#teacher').click();
    await page.locator('#no-db').waitFor();
    assert.ok(await page.locator('#login').isHidden(),'modulo di accesso visibile senza database');
    assert.match(await page.locator('#no-db').innerText(),/Database non configurato/);
    assert.ok(await overflow(page)<=2,'overflow area docenti');
    assert.deepEqual(await contrastFailures(page),[],'area docenti senza database: contrasto');assert.deepEqual(await smallTargets(page),[],'area docenti senza database: bersagli');
    assert.equal(await h1Count(page),1);
    await page.locator('#back').click();await page.locator('#teacher').waitFor();
    // Con ?classe= il link sparisce e l'ingresso spiega che il database non e' configurato, senza nessuna richiesta.
    await page.goto(URL+'?classe=0123456789ABCDEF');
    await page.locator('.join-form input').waitFor();
    assert.ok(await page.locator('#teacher').isHidden(),'link docenti visibile agli studenti');
    assert.equal(await page.locator('.teacher-box').count(),0);
    assert.match(await page.locator('.join-page [role=status]').innerText(),/non è configurato/);
    assert.ok(await page.locator('.join-form .primary').isDisabled());
    assert.equal(await h1Count(page),1);assert.ok(await overflow(page)<=2);
    assert.deepEqual(await contrastFailures(page),[],'ingresso in classe: contrasto');assert.deepEqual(await smallTargets(page),[],'ingresso in classe: bersagli');
    assert.deepEqual(requests.filter(u=>!u.startsWith('http://127.0.0.1')||/\/rest\/v1\/|\/auth\/v1\//.test(u)),[],'richieste di rete in modalita locale');
    assert.deepEqual(log.errors,[]);assert.deepEqual(log.external,[]);
    await context.close();
   }
   // Backend simulato: stesso formato di supabase/modernita-classroom*.sql. Configurazione fittizia iniettata al volo (config.js non cambia).
   {
    const FAKE='https://progetto-di-prova.invalid';
    const future=new Date(Date.now()+864e5).toISOString();
    const uuid=i=>'00000000-0000-4000-8000-'+String(i).padStart(12,'0');
    const CODE='0123456789ABCDEF';
    const state={sessions:[],players:{},calls:[],oldDatabase:false,joinError:null,failUpdates:0,failRestart:0,seed:7,unexpected:[]};
    const allPlayers=()=>Object.values(state.players).flat();
    const backend=async ctx=>{
     await ctx.route('**/games/modernita/config.js',r=>r.fulfill({contentType:'text/javascript',body:`export const config={supabaseUrl:'${FAKE}',supabaseKey:'chiave-di-prova-non-reale'};`}));
     await ctx.route(u=>u.hostname==='progetto-di-prova.invalid',async r=>{
      const req=r.request(),path=new globalThis.URL(req.url()).pathname,cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
      if(req.method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
      const body=req.postDataJSON()??{},ok=json=>r.fulfill({headers:cors,json});
      state.calls.push({path,apikey:req.headers().apikey,auth:req.headers().authorization,body});
      if(path==='/auth/v1/token')return ok({access_token:'tok',refresh_token:'ref'});
      if(path==='/rest/v1/rpc/modernita_teacher'){
       const {p_op,p_data}=body;
       if(p_op==='list')return ok({ok:true,sessions:state.sessions});
       if(p_op==='add-players'&&state.oldDatabase)return ok({ok:false,error:'invalid-operation'});
       if(p_op==='create'){const id='s'+(state.sessions.length+1);state.sessions.unshift({id,label:p_data.label,code:p_data.code,expires:future,closed:null,enrollmentOpen:true});state.players[id]=[];return ok({ok:true,id});}
       if(p_op==='add-players'){const list=state.players[p_data.id];let added=0;for(const alias of p_data.aliases)if(!list.some(x=>x.alias===alias)){list.push({player:'p'+list.length,alias,revision:0,cycle:0,consent:null,tension:null,status:'joined',ticket:uuid(list.length+1)});added++;}return ok({ok:true,added,rows:list});}
       // Come modernita_rows (migrazione restart): ripartenze, turno massimo e partite finite, con la partita in corso inclusa.
       if(p_op==='board')return ok({ok:true,rows:(state.players[p_data.id]??[]).map(p=>({...p,restarts:p.restarts??0,bestCycle:Math.max(p.bestCycle??0,p.cycle),finished:(p.finished??0)+(p.status==='ended'?1:0)}))});
       return ok({ok:true});
      }
      if(path==='/rest/v1/rpc/modernita_student'){
       const {p_op,p_data}=body;
       if(p_op==='join'){
        if(state.joinError)return ok({ok:false,error:state.joinError});
        const me=allPlayers().find(x=>x.ticket===p_data.secret);if(me)me.joined=true;
        return ok({ok:true,player:'p0',session:'s1',seed:state.seed,revision:me?.revision??0});
       }
       if(p_op==='update'){
        if(state.failUpdates>0){state.failUpdates--;return r.fulfill({status:500,headers:cors,json:{message:'errore di prova'}});}
        const me=allPlayers().find(x=>x.ticket===p_data.secret);
        // Come il server: una revisione che non cresce e' un salvataggio vecchio.
        if(me&&p_data.revision<=me.revision)return ok({ok:false,error:'stale-progress'});
        if(me)Object.assign(me,{revision:p_data.revision,cycle:p_data.cycle,consent:p_data.consent??me.consent,tension:p_data.tension??me.tension,status:p_data.status});
        return ok({ok:true});
       }
       if(p_op==='restart'){
        if(state.failRestart>0){state.failRestart--;return r.fulfill({status:500,headers:cors,json:{message:'errore di prova'}});}
        const me=allPlayers().find(x=>x.ticket===p_data.secret);
        if(!me)return ok({ok:false,error:'not-joined'});
        Object.assign(me,{bestCycle:Math.max(me.bestCycle??0,me.cycle),finished:(me.finished??0)+(me.status==='ended'?1:0),restarts:(me.restarts??0)+1,revision:me.revision+1,cycle:0,consent:null,tension:null,status:'playing'});
        return ok({ok:true,revision:me.revision,restarts:me.restarts});
       }
      }
      state.unexpected.push(path);return r.fulfill({status:404,headers:cors,json:{message:'non previsto'}});
     });
    };
    const netWatch=page=>{const log=watch(page);page.removeAllListeners('request');page.on('request',r=>{const u=new globalThis.URL(r.url());if(!['127.0.0.1','localhost',FAKE.slice(8)].includes(u.hostname)&&!['data:','blob:'].includes(u.protocol))log.external.push(r.url());});return log;};
    // Docente: accesso, classe con 12 studenti, schede, link, aggiunta, ricarica, database vecchio.
    {
     const ctx=await browser.newContext({viewport:{width:360,height:800}});const d=await ctx.newPage();const log=netWatch(d);
     await backend(ctx);
     await d.goto(URL+'docente.html');
     assert.ok(await d.locator('#login input[name=email]').isVisible());assert.equal(await d.locator('#no-db').count()>0&&await d.locator('#no-db').isVisible(),false,'avviso di database non configurato con configurazione presente');
     assert.ok(await overflow(d)<=2,'overflow area docenti (accesso)');
     await d.fill('#login input[name=email]','docente@example.invalid');await d.fill('#login input[name=password]','password-di-prova');
     await d.locator('#login .primary').click();
     await d.locator('#create').waitFor();
     assert.ok(await d.locator('#login').isHidden(),'modulo di accesso ancora visibile');
     assert.equal(state.calls.some(c=>/activate/.test(c.path)),false,'nessuna funzione di attivazione chiamata dal client');
     await d.fill('#create input[name=label]','2E');await d.fill('#create input[name=count]','12');
     await d.locator('#generate').click();
     assert.match(await d.locator('#create textarea').inputValue(),/^2E-01\n/);
     assert.equal((await d.locator('#create textarea').inputValue()).split('\n').length,12,'dodici codici generati');
     await d.locator('#create .primary').click();
     const first=d.locator('.session').first();
     await first.locator('.students tbody tr').nth(11).waitFor();
     assert.equal(await first.locator('.students tbody tr').count(),12,'studenti non salvati');
     assert.deepEqual(await first.locator('.students thead th').allInnerTexts(),['Codice','Turno','Consenso','Tensione','Stato','Azioni']);
     assert.match(await first.locator('.session-state').first().innerText(),/Attiva/);
     await first.locator('.actions button',{hasText:'Schede con QR'}).click();
     assert.equal(await first.locator('.cards .card').count(),12,'schede QR non create');
     assert.equal(await first.locator('.cards .card svg[role=img]').count(),12,'un QR per scheda');
     assert.match(await first.locator('.cards .card-link').first().innerText(),/classe=.*codice=2E-01.*chiave=/);
     assert.ok(await overflow(d)<=2,'overflow con le schede a 360 px');
     assert.deepEqual(await contrastFailures(d),[],'area docenti con classe: contrasto');
     assert.deepEqual(await smallTargets(d),[],'area docenti con classe: bersagli');
     assert.equal(await h1Count(d),1);
     // Lettura degli appunti solo in Chromium: WebKit di Playwright non conosce i permessi clipboard.
     if(name==='chromium'){
      await ctx.grantPermissions(['clipboard-read','clipboard-write'],{origin:new globalThis.URL(URL).origin});
      await first.locator('.students tbody tr').first().locator('button',{hasText:'Link'}).click();
      assert.match(await d.evaluate(()=>navigator.clipboard.readText()),/codice=2E-01&chiave=/,'link personale non copiato');
      await first.locator('.actions button',{hasText:'Copia tutti i link'}).click();
      assert.equal((await d.evaluate(()=>navigator.clipboard.readText())).split('\n').length,12,'elenco dei link incompleto');
     }
     // Stampa: in stampa restano solo le schede.
     await first.locator('.actions button',{hasText:'Stampa schede'}).evaluate(()=>{});
     await d.evaluate(()=>{document.body.classList.add('printing');document.querySelector('.session').classList.add('print-target');});
     await d.emulateMedia({media:'print'});
     assert.equal(await d.evaluate(()=>getComputedStyle(document.querySelector('header')).display),'none','intestazione in stampa');
     assert.equal(await d.evaluate(()=>getComputedStyle(document.querySelector('.cards')).display),'grid','schede in stampa');
     assert.equal(await d.evaluate(()=>getComputedStyle(document.querySelector('.students')).display),'none','tabella in stampa');
     await d.emulateMedia({media:'screen'});await d.evaluate(()=>document.body.classList.remove('printing'));
     // Aggiunta successiva dalla scheda della classe.
     if(!(await first.locator('details.roster').first().evaluate(n=>n.open)))await first.locator('.roster summary',{hasText:'Aggiungi studenti'}).click();
     await first.locator('.roster textarea').fill('2E-13');
     await first.locator('.roster button',{hasText:'Salva studenti'}).click();
     await first.locator('.students tbody tr').nth(12).waitFor();
     // Un progresso arrivato dallo studente compare nella tabella con turno, consenso e tensione.
     Object.assign(state.players[state.sessions[0].id][0],{revision:3,cycle:3,consent:62,tension:14,status:'playing'});
     await first.locator('.students .actions button',{hasText:'Aggiorna'}).click();
     const row=first.locator('.students tbody tr').first();
     await d.waitForFunction(()=>document.querySelector('.students tbody tr td')?.textContent.startsWith('3/20'));
     assert.deepEqual(await row.locator('td').allInnerTexts().then(a=>a.slice(0,4)),['3/20','62','14','in gioco'],'turno, consenso e tensione nella riga');
     assert.ok(await overflow(d)<=2,'overflow pannello docente');
     // Ricaricando la pagina l'accesso resta e la classe con gli studenti e' ancora li'.
     await d.reload();
     await d.locator('.session .students tbody tr').nth(12).waitFor();
     assert.ok(await d.locator('#login').isHidden(),'accesso non ricordato');
     // Database senza la migrazione roster: avviso e elenco conservato nel modulo.
     state.oldDatabase=true;
     await d.fill('#create input[name=label]','3A');await d.fill('#create textarea','3A-01\n3A-02');
     await d.locator('#create .primary').click();
     await d.locator('#status[data-kind=error]').waitFor();
     assert.match(await d.locator('#status').innerText(),/NON sono stati salvati/);
     assert.equal(await d.locator('#create textarea').inputValue(),'3A-01\n3A-02','elenco studenti perso');
     await d.reload();await d.locator('#db-warning').waitFor();
     assert.ok(await overflow(d)<=2,'overflow con l avviso del database');
     state.oldDatabase=false;
     // Esci: il token ricordato sparisce.
     await d.locator('#logout').click();
     assert.equal(await d.evaluate(()=>localStorage.getItem('modernita:teacher-auth')),null);
     // Tutte le chiamate: solo l'indirizzo fittizio, chiave di prova, percorsi modernita_ o auth; mai Guerra.
     for(const c of state.calls){assert.ok(/^\/(auth\/v1\/|rest\/v1\/rpc\/modernita_(student|teacher)$)/.test(c.path),'percorso '+c.path);assert.equal(c.apikey,'chiave-di-prova-non-reale');assert.ok(!/guerra/i.test(JSON.stringify(c)));}
     assert.ok(state.calls.filter(c=>c.path.endsWith('modernita_teacher')).every(c=>c.auth==='Bearer tok'&&c.body.p_game==='modernita'));
     assert.deepEqual(state.unexpected,[]);
     assert.deepEqual(log.errors.filter(e=>!/status of 4\d\d|Failed to load resource/.test(e)),[]);assert.deepEqual(log.external,[]);
     await ctx.close();
    }
    // Studente con il QR personale: ingresso senza digitare, chiave fuori dall'indirizzo, sync dopo il turno, errore di rete non bloccante, ricarica.
    {
     const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await ctx.newPage();const log=netWatch(page);
     await backend(ctx);
     state.calls.length=0;
     Object.assign(state.players[state.sessions.find(s=>s.label==='2E').id][0],{revision:0,cycle:0,consent:null,tension:null,status:'joined'});
     await page.goto(URL+'?classe='+CODE+'&codice=2E-01&chiave='+uuid(1));
     await page.locator('.join-form input').waitFor();
     assert.equal(await page.locator('.join-form input').inputValue(),'2E-01','codice non precompilato');
     assert.ok(await page.locator('.join-form input').evaluate(n=>n.readOnly),'codice modificabile con la chiave');
     assert.ok(await page.locator('#teacher').isHidden());assert.equal(await h1Count(page),1);
     assert.deepEqual(await contrastFailures(page),[],'ingresso con QR: contrasto');assert.deepEqual(await smallTargets(page),[],'ingresso con QR: bersagli');
     assert.equal(state.calls.length,0,'nessuna chiamata prima di premere Entra');
     await page.locator('.join-form .primary').click();
     await page.locator('.narrative-page').waitFor();
     const join=state.calls.find(c=>c.body.p_op==='join');
     assert.equal(join.body.p_data.secret,uuid(1),'lo studente non usa la chiave del QR');assert.equal(join.body.p_game,'modernita');assert.equal(join.auth,undefined);
     assert.ok(!page.url().includes('chiave'),'la chiave resta nell indirizzo');assert.ok(page.url().includes('classe='+CODE));
     assert.equal(await page.locator('.teacher-box').count(),0,'riquadro docenti in modalita classe');
     assert.equal(await page.locator('.narrative-page .quiet',{hasText:'Ricomincia'}).count(),0);
     assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('h1')),true,'focus sul titolo dopo l ingresso');
     // La partita usa il seme della classe e una chiave di salvataggio propria.
     await toGame(page);
     await chooseOrders(page);
     await page.locator('.confirm-bar .primary').click();await page.locator('.report-page').waitFor();
     await page.waitForFunction(()=>true);
     await expectCall(state,c=>c.body.p_op==='update',2000);
     const up=state.calls.filter(c=>c.body.p_op==='update').at(-1).body.p_data;
     assert.equal(up.revision,1);assert.equal(up.cycle,1);assert.equal(up.status,'playing');assert.equal(up.secret,uuid(1));assert.equal(up.code,CODE);
     assert.ok(Number.isInteger(up.consent)&&up.consent>=0&&up.consent<=100&&Number.isInteger(up.tension)&&up.tension>=0&&up.tension<=100,'indicatori interi 0-100');
     assert.equal(await page.locator('.sync-warning').count(),0);
     assert.deepEqual(await page.evaluate(code=>[localStorage.getItem('modernita.v1'),!!localStorage.getItem('modernita.v1:classe:'+code),!!localStorage.getItem('modernita:identity:'+code)],CODE),[null,true,true],'chiavi di salvataggio della classe');
     assert.equal(await page.locator('.report-page .quiet').count(),0);
     // Un errore di rete non ferma la partita: avviso visibile, rimosso al turno successivo.
     await afterReport(page);
     state.failUpdates=1;
     await chooseOrders(page);await page.locator('.confirm-bar .primary').click();await page.locator('.report-page').waitFor();
     await page.locator('.sync-warning').waitFor();
     assert.equal(await page.locator('.sync-warning').getAttribute('role'),'status');
     assert.ok(await overflow(page)<=2,'overflow con l avviso di rete');
     await afterReport(page);
     await chooseOrders(page);await page.locator('.confirm-bar .primary').click();await page.locator('.report-page').waitFor();
     await page.waitForFunction(()=>!document.querySelector('.sync-warning'));
     assert.equal(state.calls.filter(c=>c.body.p_op==='update').at(-1).body.p_data.cycle,3,'il turno successivo ripristina la sincronizzazione');
     await afterReport(page);
     // Ricarica: l'ingresso ricorda il codice, la partita riprende dal turno 4.
     await page.reload();
     await page.locator('.join-form input').waitFor();
     assert.equal(await page.locator('.join-form input').inputValue(),'2E-01');
     assert.equal(await page.locator('.join-form input').evaluate(n=>n.readOnly),false);
     await page.locator('.join-form .primary').click();await page.locator('.narrative-page').waitFor();
     await next(page);
     assert.match(await page.locator('.turn-kicker').first().innerText(),/4/,'ripresa dal turno 4');
     // Ricomincia in classe: con la rete che non risponde la partita resta e compare l'errore leggibile; poi il server registra la nuova partita.
     const sid=state.sessions.find(s=>s.label==='2E').id,me=()=>state.players[sid][0];
     assert.equal(await page.locator('.quiet',{hasText:'Ricomincia'}).count(),1,'Ricomincia assente in modalita classe');
     const dialogs=[];page.on('dialog',async x=>{dialogs.push({type:x.type(),message:x.message()});await x.accept();});
     state.failRestart=1;
     await page.locator('.quiet',{hasText:'Ricomincia'}).click();
     for(let i=0;i<100&&dialogs.length<2;i++)await page.waitForTimeout(50);
     assert.equal(dialogs[0].type,'confirm');assert.equal(dialogs[1].type,'alert');assert.match(dialogs[1].message,/Non è stato possibile ricominciare/);
     assert.match(await page.locator('.turn-kicker').first().innerText(),/4/,'la partita e stata cancellata nonostante l errore');
     assert.equal(me().restarts,undefined,'restart registrato nonostante l errore');
     await page.locator('.quiet',{hasText:'Ricomincia'}).click();
     await page.locator('.narrative-page').waitFor();
     await expectCall(state,c=>c.body.p_op==='restart'&&c.body.p_data.secret===uuid(1),2000);
     assert.equal(me().restarts,1);assert.equal(me().bestCycle,3,'turno massimo della partita lasciata');assert.equal(me().cycle,0);
     assert.equal((await page.evaluate(code=>JSON.parse(localStorage.getItem('modernita.v1:classe:'+code)),CODE)).base,4,'revisione della nuova partita non salvata');
     await toGame(page);
     assert.match(await page.locator('.turn-kicker').first().innerText(),/\b1\b/,'la nuova partita non riparte dal turno 1');
     await chooseOrders(page);await page.locator('.confirm-bar .primary').click();await page.locator('.report-page').waitFor();
     await expectCall(state,c=>c.body.p_op==='update'&&c.body.p_data.cycle===1&&c.body.p_data.revision===5,2000);
     assert.equal(await page.locator('.sync-warning').count(),0,'il progresso dopo Ricomincia e stato rifiutato');
     assert.equal(me().cycle,1);assert.equal(me().revision,5);
     assert.ok(!state.calls.some(c=>/guerra/i.test(JSON.stringify(c))));
     assert.deepEqual(state.unexpected,[]);
     assert.deepEqual(log.errors.filter(e=>!/status of 500|Failed to load resource/.test(e)),[]);assert.deepEqual(log.external,[]);
     await ctx.close();
    }
    // Risincronizzazione: un altro dispositivo (memoria vuota) entra con lo stesso QR dopo il Ricomincia, riparte dalla revisione del server e i suoi progressi sono accettati.
    {
     const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await ctx.newPage();const log=netWatch(page);
     await backend(ctx);
     const sid=state.sessions.find(s=>s.label==='2E').id,serverRevision=state.players[sid][0].revision;
     assert.equal(serverRevision,5);
     await page.goto(URL+'?classe='+CODE+'&codice=2E-01&chiave='+uuid(1));
     await page.locator('.join-form .primary').click();await page.locator('.narrative-page').waitFor();
     assert.equal((await page.evaluate(code=>JSON.parse(localStorage.getItem('modernita.v1:classe:'+code)),CODE)).base,serverRevision,'base non risincronizzata con il server');
     await toGame(page);
     await chooseOrders(page);await page.locator('.confirm-bar .primary').click();await page.locator('.report-page').waitFor();
     await expectCall(state,c=>c.body.p_op==='update'&&c.body.p_data.cycle===1&&c.body.p_data.revision===serverRevision+1,2000);
     assert.equal(await page.locator('.sync-warning').count(),0);
     assert.equal(state.players[sid][0].revision,serverRevision+1);
     assert.deepEqual(state.unexpected,[]);assert.deepEqual(log.errors.filter(e=>!/Failed to load resource/.test(e)),[]);assert.deepEqual(log.external,[]);
     await ctx.close();
    }
    // Il docente vede la partita precedente: ripartenze, turno massimo, partite finite, e le stesse colonne nel CSV.
    {
     const ctx=await browser.newContext({viewport:{width:360,height:800},acceptDownloads:true});const d=await ctx.newPage();const log=netWatch(d);
     await backend(ctx);
     const sid=state.sessions.find(s=>s.label==='2E').id;
     Object.assign(state.players[sid][1],{revision:30,cycle:0,consent:null,tension:null,status:'playing',restarts:2,bestCycle:20,finished:1});
     await d.goto(URL+'docente.html');
     await d.fill('#login input[name=email]','docente@example.invalid');await d.fill('#login input[name=password]','password-di-prova');
     await d.locator('#login .primary').click();
     const first=d.locator('.session',{hasText:'2E'}).first();
     await first.locator('.students tbody tr').nth(12).waitFor();
     assert.match(await first.locator('.students tbody tr').nth(0).locator('td').nth(3).innerText(),/in gioco\s+Ricominciata 1 volta · turno massimo 3\/20$/);
     assert.match(await first.locator('.students tbody tr').nth(1).locator('td').nth(3).innerText(),/Ricominciata 2 volte · turno massimo 20\/20 · partite finite: 1/);
     assert.equal(await first.locator('.students .previous').count(),2,'solo chi ha ricominciato mostra la partita precedente');
     assert.match(await first.locator('.session-state').nth(1).innerText(),/13 studenti · 1 hanno finito la partita/,'conteggio dei finiti');
     assert.ok(await overflow(d)<=2,'overflow con le partite precedenti');
     assert.deepEqual(await contrastFailures(d),[],'partite precedenti: contrasto');assert.deepEqual(await smallTargets(d),[],'partite precedenti: bersagli');
     const [dl]=await Promise.all([d.waitForEvent('download'),first.locator('.actions button',{hasText:'Scarica CSV'}).click()]);
     const csv=(await import('node:fs')).readFileSync(await dl.path(),'utf8').split('\n');
     assert.equal(csv[0],'codice,turno,stato,consenso,tensione,ripartenze,turno massimo,partite finite,link');
     assert.match(csv[1],/^"2E-01",1,playing,\d*,\d*,1,3,0,/);
     assert.match(csv[2],/^"2E-02",0,playing,,,2,20,1,/);
     assert.match(csv[3],/^"2E-03",0,joined,,,0,0,0,/);
     assert.deepEqual(state.unexpected,[]);assert.deepEqual(log.errors.filter(e=>!/Failed to load resource/.test(e)),[]);assert.deepEqual(log.external,[]);
     await ctx.close();
    }
    // Errori di ingresso leggibili, in italiano e in arabo; il pulsante si riabilita.
    for(const lang of ['it','ar']){
     const ctx=await browser.newContext({viewport:{width:360,height:800}});const page=await ctx.newPage();const log=netWatch(page);
     await backend(ctx);
     await page.addInitScript(l=>localStorage.setItem('modernita.v1:lang',l),lang);
     await page.goto(URL+'?classe='+CODE);
     await page.locator('.join-form input').waitFor();
     assert.equal(await page.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
     assert.ok(await overflow(page)<=2,lang+': overflow ingresso');
     const expected={'class-full':/60|٦٠/,'session-closed':/./,'session-expired':/./,'enrollment-paused':/./,'alias-taken':/./,'identity-conflict':/./,'invalid-request':/./,'surprise':/./};
     const seen=new Set();
     for(const [err,re] of Object.entries(expected)){
      state.joinError=err;
      await page.fill('.join-form input','X-01');
      await page.locator('.join-form .primary').click();
      await page.waitForFunction(()=>document.querySelector('.join-page [role=status]')?.textContent.length>10&&!document.querySelector('.join-form .primary').disabled);
      const msg=await page.locator('.join-page [role=status]').innerText();
      assert.match(msg,re);if(lang==='ar')assert.match(msg,/[؀-ۿ]/);else assert.doesNotMatch(msg,/undefined|Error/);
      seen.add(msg);
      assert.ok(await overflow(page)<=2,lang+' '+err+': overflow');
     }
     assert.ok(seen.size>=7,lang+': messaggi distinti per codici di errore diversi ('+seen.size+')');
     assert.deepEqual(await contrastFailures(page),[],lang+': errore di ingresso: contrasto');
     state.joinError=null;
     assert.deepEqual(log.errors.filter(e=>!/Failed to load resource/.test(e)),[]);assert.deepEqual(log.external,[]);
     await ctx.close();
    }
   }
   // Salvataggio non valido: ignorato con avviso
   {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    const page=await context.newPage();const log=watch(page);
    await page.addInitScript(()=>localStorage.setItem('modernita.v1',JSON.stringify({version:9,game:'modernita',seed:1,commands:[]})));
    await page.goto(URL);
    assert.equal(await page.locator('#game > p[role=status]').count(),1,'avviso del salvataggio non valido');
    assert.deepEqual(log.errors,[]);
    await context.close();
   }
  }finally{await browser.close();}
  console.log('ok: '+name);
  const ms=sceneTimes.map(x=>x[1]);console.log('scene: '+ms.length+' composizioni, massimo '+Math.max(...ms)+' ms, mediana '+ms.sort((a,b)=>a-b)[ms.length>>1]+' ms');
 }
}finally{server.kill();}
