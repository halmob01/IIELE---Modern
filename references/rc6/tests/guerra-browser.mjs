import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const server=spawn('python3',['-m','http.server','4173'],{stdio:'ignore'});
const URL='http://127.0.0.1:4173/games/guerra-totale/';
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
async function chooseOrders(page){
 if(await page.locator('.decision-panel').count())await page.locator('.decision-panel button').first().click();
 let n=await page.locator('.orders .explained-order[aria-pressed=true]').count();
 while(n<2){await page.locator('.orders .explained-order:not(:disabled):not([aria-pressed=true])').first().click();n=await page.locator('.orders .explained-order[aria-pressed=true]').count();}
}
try {
 await new Promise(r=>setTimeout(r,1500));
 // GUERRA_ENGINES=chromium consente di provare un solo motore dove WebKit non è installato; in CI girano entrambi.
 for(const engine of ({chromium,webkit}[process.env.GUERRA_ENGINES]?[{chromium,webkit}[process.env.GUERRA_ENGINES]]:[chromium,webkit])){
 const browser=await engine.launch({headless:true});
 try {
 for(const [w,h] of [[390,844],[360,800]]){
 const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto(URL);
 // Introduzione in quattro schermate (con indicatori spiegati) e capitolo, poi il primo turno con tutorial guidato.
 await page.locator('.narrative-page .primary').click();
 assert.match(await page.locator('.narrative-kicker').innerText(),/1 \/ 4/);
 for(let i=0;i<3;i++)await page.locator('.narrative-page .primary').click();
 assert.equal(await page.locator('.indicator-help dt').count(),5,'indicatori non spiegati');
 await page.locator('.narrative-page .primary').click();
 await page.locator('.narrative-page .primary').click();
 assert.equal(await page.locator('.coach-tip').count(),1,'tutorial del primo turno assente');
 assert.equal(await page.locator('.coach').count(),1,'elemento evidenziato assente');
 // scena composta con la Bottega e barra di conferma sempre dentro lo schermo
 await page.locator('.panorama svg').waitFor();
 assert.equal(await page.locator('.panorama[data-error=true]').count(),0,'scena non caricata');
 const bar=await page.locator('.confirm-bar .primary').boundingBox();
 assert.ok(bar&&bar.y+bar.height<=h+1,'conferma fuori dallo schermo');
 await chooseOrders(page);
 assert.ok(await page.locator('.effect').count()>0,'effetti per ordine mancanti');
 assert.ok(await page.locator('.metrics-grid.is-preview').count()===1,'anteprima negli indicatori mancante');
 await page.locator('.confirm-bar .primary').click();
 await page.locator('#brand').click();
 await page.locator('.narrative-page .primary').click();
 assert.match(await page.locator('.turn-kicker').first().innerText(),/2/);
 await page.reload();
 await page.locator('.narrative-page .primary').click();
 assert.match(await page.locator('.turn-kicker').first().innerText(),/2/);
 await page.locator('#ar').click();
 assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
 assert.ok(await overflow(page)<=2,'RTL overflow');
 assert.match(await page.locator('.year').innerText(),/^\d{4}$/,'anno senza separatore');
 await page.locator('#it').click();
 assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
 assert.ok(await overflow(page)<=2,'LTR overflow');
 assert.deepEqual(errors,[]);
 await context.close();
 }
 // Partita completa fino al finale (desktop), con controllo di overflow a ogni turno.
 const desk=await browser.newContext({viewport:{width:1280,height:800}});
 const page=await desk.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(URL);
 let turns=0;
 while(turns<25&&!(await page.locator('.final-page').count())){
  if(await page.locator('.narrative-page').count()){await page.locator('.narrative-page .primary').click();continue;}
  await chooseOrders(page);
  assert.ok(await overflow(page)<=2,'overflow al turno '+turns);
  await page.locator('.confirm-bar .primary').click();turns++;
 }
 await page.locator('.final-page').waitFor();
 assert.ok(turns>=3&&turns<=20);
 assert.ok(await page.locator('.final-page h1').innerText());
 assert.deepEqual(errors,[]);
 await desk.close();
 }finally{await browser.close();}
 }
}finally{server.kill();}
