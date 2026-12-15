/* Test del motore della città moderna. Ripresi da Anno Mille (tests/gioco.test.cjs) e adattati; aggiunti imprevisti, abitudine, sapere. */
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../gioco/economia.js'),C=require('../gioco/campagna.js');

function pick(s){
 // Strategia di riferimento: prima nessuno senza pane, poi un cantiere, poi vendere; prima opzione possibile della decisione.
 const t=C.current(s);
 const d=t.dilemma?t.dilemma.options.find(o=>C.optionAllowed(s,o)).id:null;
 const list=C.available(s,d);let best=null,bv=-Infinity;
 for(const a of list)for(const b of list){
  if(a.id>=b.id||a.key===b.key)continue;
  let r;try{r=C.preview(s,[a.id,b.id],d).result;}catch{continue;}
  const v=-r.gap*100+(a.key==='project'||b.key==='project'?10:0)+(a.id==='sell'||b.id==='sell'?2:0)+E.points(r.state)*.01+(r.state.trust<30?-20:0);
  if(v>bv){bv=v;best=[a.id,b.id];}
 }
 return [best,d];
}
function playAll(seed){let s=C.start(seed);while(C.current(s)){const [ids,d]=pick(s);s=C.advance(s,ids,d);}return s;}

test('calendario: 30 turni, 5 capitoli da 6 turni, anni crescenti dal 1450 al 1648',()=>{
 assert.equal(C.TOTAL,30);
 assert.deepEqual(C.levels.map(l=>l[1].length),[6,6,6,6,6]);
 assert.equal(C.calendar[0].year,1450);assert.equal(C.calendar.at(-1).year,1648);
 assert.deepEqual(Object.keys(C.dilemmas).map(Number),C.calendar.filter(t=>t.step%2===0).map(t=>t.index));
 for(let i=1;i<C.calendar.length;i++)assert.ok(C.calendar[i].year>C.calendar[i-1].year);
});

test('stessa partita, stessi imprevisti; il primo anno è sempre normale',()=>{
 for(let seed=1;seed<30;seed++){
  const a=C.start(seed),b=C.start(seed);
  assert.deepEqual(C.current(a),C.current(b));
  assert.equal(C.current(a).weather,'fair');
 }
 assert.deepEqual(playAll(5),playAll(5));
});

test('imprevisti simulati: solo nei turni senza decisione storica dal secondo capitolo, mai ripetuti, sempre un’opzione possibile',()=>{
 for(const seed of [1,2,3,4,5,6]){
  let s=C.start(seed);const seen=[];
  while(C.current(s)){
   const t=C.current(s);
   if(C.dilemmas[t.index])assert.equal(t.dilemma.kind,'history');
   else if(t.level===0)assert.equal(t.dilemma,null);
   else if(t.dilemma){assert.equal(t.dilemma.kind,'event');assert.ok(!seen.includes(t.dilemma.id));seen.push(t.dilemma.id);}
   if(t.dilemma)assert.ok(t.dilemma.options.some(o=>C.optionAllowed(s,o)),'seed '+seed+' turno '+t.index);
   const [ids,d]=pick(s);s=C.advance(s,ids,d);
  }
  assert.ok(seen.length>=10,'imprevisti '+seen.length);
 }
 for(const e of C.events)assert.ok(e.options.some(o=>!(o.coins<0)),'imprevisto senza opzione gratuita: '+e.id);
});

test('anteprima esatta e senza effetti sullo stato',()=>{
 let s=C.start(3);
 while(C.current(s)){
  const [ids,d]=pick(s),frozen=structuredClone(s);
  const p=C.preview(s,ids,d);
  assert.deepEqual(s,frozen);
  const next=C.advance(s,ids,d);
  assert.deepEqual(next.history.at(-1).after,C.snapshot(p.result.state));
  s=next;
 }
});

test('regole degli ordini: due, diversi, di gruppi diversi; decisione obbligatoria',()=>{
 const s=C.start(1);
 assert.throws(()=>C.preview(s,['sell'],'copyists'),/two distinct/);
 assert.throws(()=>C.preview(s,['sell','sell'],'copyists'),/two distinct/);
 assert.throws(()=>C.preview(s,['sell','buy'],'copyists'),/conflicting/);
 assert.throws(()=>C.preview(s,['sell','feast'],null),/decision required/);
 assert.throws(()=>C.preview(s,['sell','build-port'],'copyists'),/unavailable/); // il porto arriva nel secondo capitolo
 assert.throws(()=>C.preview(s,['sell','print'],'copyists'),/unavailable/); // senza stamperia non si stampa
 assert.ok(C.preview(s,['sell','feast'],'copyists'));
});

test('bilancio del grano: apertura + entrate - uscite = chiusura',()=>{
 for(const seed of [11,12]){
  let s=C.start(seed);
  while(C.current(s)){
   const t=C.current(s),[ids,d]=pick(s),p=C.preview(s,ids,d),f=p.result.flow;
   const fx=t.dilemma?.options.find(o=>o.id===d)??{};
   const start=Math.max(0,s.economy.grain+(fx.grain??0));
   assert.equal(start+f.harvest-f.tribute-f.raided+f.bought-f.eaten-f.shared-f.sold-f.spoiled,p.result.state.grain);
   assert.ok(p.result.state.grain>=0&&p.result.state.coins>=0&&p.result.state.people>=10&&p.result.state.knowledge>=0);
   s=C.advance(s,ids,d);
  }
 }
});

test('sapere: la stamperia lo fa crescere ogni turno e rende di più i commerci',()=>{
 const ctx={weather:'fair',level:0};
 const e={...E.initial(),coins:20};
 const built=E.cycle(e,{project:'press'},ctx).state;
 const a=E.cycle(built,{},ctx),b=E.cycle(e,{},ctx);
 assert.ok(a.state.knowledge>b.state.knowledge);
 const trade={...E.initial(),artisans:3,knowledge:0},wise={...trade,knowledge:50};
 assert.ok(E.cycle(wise,{},ctx).flow.income>E.cycle(trade,{},ctx).flow.income);
});

test('abitudine: feste, pane e dazi ripetuti il turno dopo rendono meno',()=>{
 const e={...E.initial(),coins:20,trust:50,grain:80};
 const ctx={weather:'fair',level:1};
 const once=E.cycle(e,{community:'feast'},ctx),twice=E.cycle(e,{community:'feast'},{...ctx,habit:['feast']});
 assert.ok(twice.state.trust<once.state.trust);
 const t1=E.cycle(e,{community:'tax'},ctx),t2=E.cycle(e,{community:'tax'},{...ctx,habit:['tax']});
 assert.ok(t2.state.trust<t1.state.trust);
 // in campagna: il flag compare solo se l'ordine è stato dato il turno prima
 let s=C.start(1);const t=C.current(s);const d=t.dilemma.options[1].id;
 s=C.advance(s,['feast','sell'],d);
 assert.equal(C.repeated(s,'feast'),true);assert.equal(C.repeated(s,'sell'),false);
});

test('bastioni contro i saccheggi; l’accordo con lo Stato abbassa le tasse; l’ospedale dimezza le perdite',()=>{
 const e=E.initial();e.grain=100;e.coins=50;
 const sacked=E.cycle(e,{},{weather:'fair',sack:true,level:2});
 const walled=E.cycle({...e,built:{bastions:true}},{},{weather:'fair',sack:true,level:2});
 assert.ok(sacked.flow.raided>0);assert.equal(walled.flow.raided,0);
 const lord=E.cycle(e,{},{weather:'fair',level:4}),cap=E.cycle({...e,capital:true},{},{weather:'fair',level:4});
 assert.ok(cap.flow.tribute<lord.flow.tribute);
 const ill=E.cycle(e,{},{level:2,effects:{people:-6}}),cared=E.cycle({...e,built:{hospital:true}},{},{level:2,effects:{people:-6}});
 assert.ok(cared.state.people>ill.state.people);
});

test('rivoluzione dei prezzi: il grano costa di più negli ultimi capitoli e in carestia',()=>{
 assert.ok(E.buyPrice(4,'fair')>E.buyPrice(0,'fair'));
 assert.ok(E.buyPrice(0,'poor')>E.buyPrice(0,'fair'));
});

test('tre turni di crisi di fila: la città crolla',()=>{
 let s=C.start(2);s={...s,economy:{...s.economy,grain:0,people:120,trust:10}};
 for(let i=0;i<3&&C.current(s);i++){const [ids,d]=pick(s);s=C.advance(s,ids,d);}
 assert.equal(s.collapsed,true);
 assert.equal(C.current(s),null);
 assert.equal(C.ending(s),'collapse');
});

test('la strategia di riferimento arriva in fondo e la mappa ha di che cambiare',()=>{
 for(const seed of [1,2,3,4,5,6,7,8]){
  const s=playAll(seed),sum=C.summary(s);
  assert.equal(sum.finished,true);
  assert.equal(s.collapsed,false,'seed '+seed);
  assert.ok(E.rank(s.economy).index>=2,'seed '+seed+' rank '+E.rank(s.economy).id);
  assert.ok(sum.facts.built.length>=5);
  assert.equal(sum.facts.chapters.length,5);
 }
});

test('ogni turno offre almeno due gruppi di ordini possibili',()=>{
 for(const seed of [1,9,17]){
  let s=C.start(seed);
  while(C.current(s)){
   const t=C.current(s),d=t.dilemma?t.dilemma.options.find(o=>C.optionAllowed(s,o)).id:null;
   const keys=new Set(C.available(s,d).filter(o=>o.id!=='corvee').map(o=>o.key));
   assert.ok(keys.size>=2,'turno '+s.index);
   const [ids,dd]=pick(s);s=C.advance(s,ids,dd);
  }
 }
 let s=C.start(4);s={...s,economy:{...s.economy,coins:0,grain:0}};
 assert.ok(new Set(C.available(s,'copyists').filter(o=>o.id!=='corvee').map(o=>o.key)).size>=2);
});

test('ogni ordine ha un luogo sulla mappa; la mappa si disegna per ogni stato',()=>{
 for(const o of C.orders)assert.ok(C.placeOf(o.id).length>=1,o.id);
 const M=require('../gioco/mappa.js');
 let s=C.start(6);
 while(C.current(s)){const [ids,d]=pick(s);const prev=s.economy;s=C.advance(s,ids,d);const svg=M.markup(s.economy,s.history.at(-1),s.history.at(-1).year,'t',{e:prev,entry:null,year:s.history.at(-1).year-1});assert.ok(svg.startsWith('<svg')&&svg.endsWith('</svg>'));assert.ok(!/undefined|NaN/.test(svg));}
 for(const id of Object.keys(E.catalogue))if(id!=='reclaim')assert.ok(M.markup({...s.economy,built:{[id]:true}},null,1600).includes('data-project="'+id+'"'),id);
});

test('testi: ogni chiave usata dal gioco esiste',()=>{
 const T=require('../gioco/testi.js'),has=k=>Object.hasOwn(T.it,k),miss=[];
 const need=k=>{if(!has(k))miss.push(k);};
 for(const o of C.orders){need('action.'+o.id);need('action.desc.'+o.id);for(const p of C.placeOf(o.id))need('place.'+p);need('group.'+o.key);}
 for(const id of Object.keys(E.catalogue))need('project.'+id);need('project.capital');
 for(const d of [...Object.values(C.dilemmas),...C.events]){need('dilemma.'+d.id);for(const o of d.options){need('dilemma.'+d.id+'.'+o.id);need('dilemma.'+d.id+'.'+o.id+'.desc');}}
 for(const [id] of C.levels){need('level.'+id);need('chapter.'+id+'.body');need('objective.'+id);}
 for(let i=0;i<C.TOTAL;i++)need('news.'+i);
 for(const [id] of E.ranks)need('rank.'+id);
 for(const w of ['good','fair','poor'])need('weather.'+w);
 for(const e of ['collapse','capital','subject','unjust','mercantile','medieval']){need('ending.'+e+'.title');need('ending.'+e+'.body');}
 for(const w of ['cost','requires','needManufacture','needPort','needSchool','needPress','full','nobody','notPoor','capital'])need('why.'+w);
 for(const k of ['hunger','press','trust','crowded','capital','save','invest'])need('advice.'+k);
 for(const k of ['built','rank','sack','abandoned','houses','ships','drought','capital'])need('mapnews.'+k);
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../gioco/app.js'),'utf8');
 for(const m of src.matchAll(/\bt\('([a-zA-Z.]+)'/g))if(!m[1].endsWith('.'))need(m[1]);
 assert.deepEqual([...new Set(miss)],[]);
 assert.equal(T.t('turn',{n:3,total:30}),'Turno 3 di 30');
});

test('punteggio di classe: solo a fine partita, tra 0 e 100, coerente con capitoli, livello e concordia',()=>{
 assert.equal(C.score(C.start(5)),null);
 for(const seed of [1,2,3,7,11]){
  const s=playAll(seed),r=C.score(s);
  assert.ok(r.total>=0&&r.total<=C.SCORE_MAX);
  assert.equal(r.chapters,12*s.history.filter(x=>x.chapter?.met).length);
  if(s.collapsed)assert.equal(r.total,r.chapters);
  else assert.equal(r.total,r.chapters+r.rank+r.trust);
 }
});

test('classifica: chiave di gioco separata «modernita» su 100',()=>{
 const F=require('../gioco/classifica.js');
 const A=F.make({game:'modernita',max:100,storage:'moderna:classe:v1'});
 assert.equal(A.game,'modernita');assert.equal(A.max,100);
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../gioco/classe.js'),'utf8');
 assert.match(src,/game:'modernita'/);assert.doesNotMatch(src,/game:'anno-mille'/);
});

test('barra della missione: avanzamento coerente con l’obiettivo del capitolo, senza mutare lo stato',()=>{
 const T=require('../gioco/testi.js');
 for(const seed of [1,2,3]){
  let s=C.start(seed);
  while(C.current(s)){
   const before=JSON.stringify(s),p=C.progress(s),t=C.current(s);
   assert.equal(JSON.stringify(s),before);
   assert.equal(p.id,t.id);assert.equal(p.turns,6);assert.equal(p.step,t.step);assert.equal(p.left,6-t.step);
   for(const it of p.items){
    assert.equal(typeof it.done,'boolean');
    assert.ok(Object.hasOwn(T.it,'progress.'+it.id),'testo progress.'+it.id);
    if('value' in it)assert.ok(Number.isFinite(it.value)&&Number.isFinite(it.target));
   }
   assert.equal(p.met,p.items.every(x=>x.done&&!x.failed),'seed '+seed+' turno '+s.index);
   const [ids,d]=pick(s);s=C.advance(s,ids,d);
  }
 }
 let s=C.start(4);s={...s,economy:{...s.economy,grain:0,people:60}};
 s=C.advance(s,['feast','sell'],'copyists');
 const fed=C.progress(s).items.find(x=>x.id==='fed');
 assert.equal(fed.failed,true);assert.equal(fed.done,false);
});

test('fine capitolo: una domanda per capitolo, opzioni ben formate e ordine mostrato stabile e vario',()=>{
 const R=require('../gioco/ripasso.js');
 assert.deepEqual(Object.keys(R.chapters).sort(),C.levels.map(l=>l[0]).sort());
 const shown=[0,0,0];
 for(const [id,q] of Object.entries(R.chapters)){
  assert.equal(q.options.length,3,id);
  assert.ok(q.options.some(o=>o.id===q.answer));
  assert.equal(q.recap.length,3);
  for(const o of q.options){assert.ok(o.feedback.length>20,id+' '+o.id);if(o.id!==q.answer)assert.ok(o.error,id+' '+o.id+' senza errore tipico');}
  const right=q.options.find(o=>o.id===q.answer).text.length,longest=Math.max(...q.options.filter(o=>o.id!==q.answer).map(o=>o.text.length));
  assert.ok(right/longest>=.85&&right/longest<=1.15,id+' '+(right/longest).toFixed(2));
  assert.ok(!q.recap.some(r=>r.includes(q.options.find(o=>o.id===q.answer).text.replace(/\.$/,''))));
  for(let seed=1;seed<=300;seed++){const o=R.order(seed,id);assert.deepEqual([...o].sort(),['a','b','c']);assert.deepEqual(R.order(seed,id),o);shown[o.indexOf(q.answer)]++;}
 }
 const total=shown.reduce((a,b)=>a+b);
 for(const n of shown)assert.ok(n/total>.25&&n/total<.42,'posizioni mostrate '+shown.join('/'));
 const longestRight=Object.values(R.chapters).filter(q=>{const r=q.options.find(o=>o.id===q.answer).text.length;return q.options.every(o=>o.id===q.answer||o.text.length<r);});
 assert.ok(longestRight.length<=2,'la giusta è la più lunga in '+longestRight.length+' domande su 5');
});
