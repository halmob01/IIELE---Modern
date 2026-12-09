import test from 'node:test';import assert from 'node:assert/strict';
import {start,calendar,levels,current,available,advance,preview,previewOrder,summary,ending,outlook,objectives,chapterReward,actions,dilemmas,profile,sectors} from '../games/modernita/campaign.js';
import {simulate,choose} from '../scripts/simulate-modernita.js';

test('20 turns, six levels, strictly increasing years',()=>{
 assert.equal(calendar.length,20);assert.equal(levels.length,6);assert.equal(new Set(calendar.map(t=>t.id)).size,6);
 for(let i=1;i<calendar.length;i++)assert.ok(calendar[i].year>calendar[i-1].year);
 assert.equal(calendar[0].year,1355);assert.ok(calendar.at(-1).year<=1600);
 assert.deepEqual(calendar.map(t=>t.index),calendar.map((_,i)=>i));assert.equal(calendar[5].news,'news.5');
 assert.equal(calendar.filter(t=>t.epidemic).length,2);
});
test('the balanced bot completes all stages on the real engine and the summary is consistent',()=>{
 const r=simulate(7,'balanced');assert.equal(r.turns,20);assert.equal(r.collapsed,false);
 let s=start(7);
 for(let i=0;i<20;i++){const ids=['balanced','tax'],decision=current(s).dilemma?.options[0].id??null;assert.deepEqual(preview(s,ids,decision),preview(s,ids,decision));s=advance(s,ids,decision);if(s.collapsed)break;}
 const sum=summary(s);assert.equal(sum.finished,true);assert.equal(current(s),null);
 assert.ok(['collapse','conflict','debt','strained','resilient'].includes(sum.ending));
 assert.ok(['agrarian','artisan','mercantile','mixed'].includes(sum.profile));
 assert.equal(sum.facts.series.length,s.history.length);
 assert.equal(sum.facts.workforce.final,s.economy.workforce);
});
test('state shape of start',()=>{
 const s=start(4);assert.equal(s.version,1);assert.equal(s.game,'modernita');assert.equal(s.index,0);assert.equal(s.collapsed,false);
 assert.throws(()=>start(1.5));
});
test('two orders and unlocks',()=>{
 assert.throws(()=>preview(start(),['build-warehouse','loan']),/unavailable/);
 assert.throws(()=>preview(start(),['balanced','farm-first']),/conflicting/);
 assert.throws(()=>preview(start(),['workshop-first','balanced']),/conflicting/);
 assert.throws(()=>preview(start(),['balanced','balanced']));
 assert.throws(()=>preview(start(),['balanced']));
});
test('preview and previewOrder do not mutate the state',()=>{
 const s=start(3),before=structuredClone(s);
 const decision=current(s).dilemma.options[0].id;
 preview(s,['farm-first','loan'],decision);
 const effect=previewOrder(s,'loan',decision);
 assert.deepEqual(s,before);
 assert.ok(effect.cash>0,'il prestito aumenta la tesoreria');
 assert.equal(previewOrder(s,'build-warehouse',decision),null,'ordine non ancora disponibile');
});
test('single-order effects tell different orders apart',()=>{
 const s=start(3),d=current(s).dilemma.options[0].id;
 const farm=previewOrder(s,'farm-first',d),shop=previewOrder(s,'workshop-first',d);
 assert.ok(farm.food>shop.food,'priorita ai campi: piu cibo');
 assert.ok(shop.goods+shop.trade>farm.goods+farm.trade,'priorita alle botteghe: piu merci');
});
test('replay of the command log reproduces the same state',()=>{
 let s=start(11);const commands=[];
 for(let i=0;i<6;i++){const a=available(s),ids=[a.find(x=>x.id==='balanced').id,a.find(x=>x.id==='tax'||x.id==='maintenance').id],decision=current(s).dilemma?.options[0].id??null;commands.push({ids,decision});s=advance(s,ids,decision);}
 let r=start(11);for(const c of commands)r=advance(r,c.ids,c.decision);
 assert.deepEqual(r,s);
});
test('seed changes harvest and external demand',()=>{
 const demand=seed=>calendar.map((_,i)=>current({...start(seed),index:i}).externalDemand).join();
 assert.notEqual(demand(1),demand(2));
});
test('collapse is reachable, takes three stressed turns and is explained by the ending',()=>{
 const runs=Array.from({length:40},(_,i)=>simulate(i+1,'random'));
 const collapsed=runs.find(r=>r.collapsed);
 assert.ok(collapsed,'almeno una partita casuale su 40 deve poter crollare');
 assert.ok(collapsed.turns<=20&&collapsed.turns>=3);assert.equal(collapsed.ending,'collapse');
 assert.equal(current({...start(),collapsed:true}),null);
 assert.equal(ending({...start(),collapsed:true}),'collapse');
});
test('outlook shows the turn demands and a qualitative harvest without mutating the state',()=>{
 const s=start(5),before=structuredClone(s),o=outlook(s);
 assert.deepEqual(s,before);assert.equal(o.externalDemand,current(s).externalDemand);assert.ok(['poor','fair','good'].includes(o.harvest));
 assert.equal(o.foodNeed,28);assert.equal(o.goodsNeed,12);assert.equal(o.ventureRisk,'high');
 assert.equal(outlook({...s,collapsed:true}),null);
 assert.ok(new Set(Array.from({length:30},(_,i)=>outlook(start(i+1)).harvest)).size>=2,'il raccolto varia con il seed');
});
test('preview reports needs so the interface can show coverage',()=>{
 const s=start(2),r=preview(s,['farm-first','maintenance'],current(s).dilemma.options[0].id).result;
 assert.equal(r.needs.external,current(s).externalDemand);assert.equal(r.needs.food,28);assert.equal(r.needs.goods,12);
});
test('chapter objectives are checked on the last turn of each level and reward trust',()=>{
 let s=start(1);const results=[];
 for(let i=0;i<20&&current(s);i++){s=advance(s,['balanced','tax'],current(s).dilemma?.options[0].id??null);const h=s.history.at(-1);if(h.chapter)results.push({...h.chapter,i});}
 assert.deepEqual(results.map(r=>r.id),levels.map(l=>l[0]).slice(0,results.length));
 assert.deepEqual(results.map(r=>r.i).slice(0,3),[2,5,9]);
 // con il bot equilibrato (che non collassa) gli obiettivi stanno agli indici 2, 5, 9, 13, 17, 19
 let t=start(7);const idx=[];while(current(t)){const c=t.index,m=choose(t,'balanced',7);t=advance(t,m.ids,m.decision);if(t.history.at(-1).chapter)idx.push(c);}
 assert.equal(t.collapsed,false);assert.deepEqual(idx,[2,5,9,13,17,19]);
 assert.equal(Object.keys(objectives).length,6);assert.equal(chapterReward,3);
 assert.equal(objectives.recovery({workforce:80}),true);assert.equal(objectives.recovery({workforce:79}),false);
 assert.equal(objectives.towns({},[{gaps:{goods:0}},{gaps:{goods:0}},{gaps:{goods:5}}]),true);
 assert.equal(objectives.towns({},[{gaps:{goods:0}},{gaps:{goods:3}},{gaps:{goods:5}}]),false);
 assert.equal(objectives.credit({debt:49,knowledge:15}),true);assert.equal(objectives.credit({debt:49,knowledge:14}),false);
 assert.equal(objectives.oceans({tension:54}),true);assert.equal(objectives.reform({tension:59,consent:40}),true);assert.equal(objectives.state({debt:59,consent:44}),false);
});
test('dilemma 0 has three options and every dilemma option is accepted by preview',()=>{
 assert.equal(dilemmas.find(d=>d.index===0).options.length,3);
 assert.deepEqual(dilemmas.map(d=>d.index),[0,3,7,11,14,18]);
 for(const d of dilemmas)for(const o of d.options){
  const s={...start(2),index:d.index};
  assert.doesNotThrow(()=>preview(s,['balanced','tax'],o.id),d.id+'/'+o.id);
 }
 assert.throws(()=>preview(start(),['balanced','tax'],null),/dilemma/);
 assert.throws(()=>preview(start(),['balanced','tax'],'nonsense'),/dilemma/);
 assert.throws(()=>preview({...start(),index:1},['balanced','tax'],'bound'),/unexpected/);
});
test('the oceans dilemma falls back to the regional market without a port',()=>{
 const s={...start(2),index:11},p=preview(s,['balanced','tax'],'invest');
 assert.equal(p.policy.exportShare,60);assert.equal(p.result.state.venture,0);
});
test('no order, dilemma or option encodes conquest, forced labour or persecution',()=>{
 const ids=[...actions.map(a=>a.id),...dilemmas.flatMap(d=>[d.id,...d.options.map(o=>o.id)])];
 for(const id of ids)assert.doesNotMatch(id,/conquest|slave|persecut|colon/);
 assert.equal(new Set(actions.map(a=>a.id)).size,actions.length);
 for(const list of Object.values(sectors))for(const id of list)assert.ok(actions.some(a=>a.id===id),id);
});
test('availability by level and conditions',()=>{
 const ids=s=>available(s).map(a=>a.id);
 const s0=start(1);assert.ok(!ids(s0).includes('build-warehouse'));assert.ok(ids(s0).includes('build-market'));
 const l3={...start(1),index:10};
 assert.ok(!ids(l3).includes('venture'),'venture senza porto');
 assert.ok(!ids(l3).includes('press-free')&&!ids(l3).includes('press-regulate'),'press-* senza tipografia (e livello)');
 assert.ok(!ids(l3).includes('build-port'),'build-port con conoscenze<15');
 const knows={...l3,economy:{...l3.economy,knowledge:20,projects:{built:{market:3,warehouse:3},site:null}}};
 assert.ok(ids(knows).includes('build-port'));
 const withPort={...knows,economy:{...knows.economy,projects:{built:{market:3,warehouse:3,port:3},site:null}}};
 assert.ok(ids(withPort).includes('venture'));
 const l4={...start(1),index:14,economy:{...start(1).economy,press:'free',projects:{built:{school:3,press:3},site:null}}};
 assert.ok(ids(l4).includes('press-regulate'));assert.ok(!ids(l4).includes('press-free'));
 assert.ok(!ids({...start(1),index:14}).includes('press-regulate'));
 assert.ok(!ids({...s0,economy:{...s0.economy,debt:100}}).includes('loan'));
 assert.ok(!ids({...s0,economy:{...s0.economy,stocks:{...s0.economy.stocks,cash:5}}}).includes('maintenance'));
 const lowCash={...l3,economy:{...l3.economy,stocks:{...l3.economy.stocks,cash:5}}};assert.ok(!ids(lowCash).includes('patronage'));
});
test('profile is independent of the ending and returns one of four values',()=>{
 const mk=(farm,workshops,trade)=>({history:[{allocation:{farm,workshops,trade}}]});
 assert.equal(profile(mk(60,20,20)),'agrarian');assert.equal(profile(mk(20,60,20)),'artisan');assert.equal(profile(mk(20,20,60)),'mercantile');assert.equal(profile(mk(34,33,33)),'mixed');
 assert.equal(profile({history:[]}),'mixed');
 const s=simulate(3,'agrarian');assert.ok(['agrarian','artisan','mercantile','mixed'].includes(s.profile));
});
test('ending covers all branches',()=>{
 const e=(o)=>ending({collapsed:false,economy:{consent:60,tension:30,debt:0,...o}});
 assert.equal(e({}),'resilient');assert.equal(e({tension:65}),'conflict');assert.equal(e({debt:70}),'debt');assert.equal(e({consent:50}),'strained');
});
test('new orders and unlock levels: repay needs debt and cash, negotiate needs cash, school from level II, offices from level IV, outlook warns about food',()=>{
 const ids=s=>available(s).map(a=>a.id),s0=start(1);
 assert.ok(!ids(s0).includes('repay'),'repay non ancora disponibile al livello I');
 const l1={...start(1),index:3};
 assert.ok(!ids(l1).includes('repay'),'senza debito');
 const debt={...l1,economy:{...l1.economy,debt:30}};assert.ok(ids(debt).includes('repay'));
 assert.ok(!ids({...debt,economy:{...debt.economy,stocks:{...debt.economy.stocks,cash:7}}}).includes('repay'));
 assert.ok(ids(l1).includes('build-school')&&!ids(s0).includes('build-school'));
 assert.ok(ids({...start(1),index:10}).includes('build-offices'),'uffici dal livello IV');
 assert.ok(!ids({...start(1),index:9}).includes('build-offices'));
 const worn={...s0,economy:{...s0.economy,negotiated:60}};assert.ok(!ids(worn).includes('negotiate'),'con la fiducia logora trattare costa troppo');
 assert.equal(outlook(start(1)).foodWarning,null);
 assert.equal(outlook({...s0,economy:{...s0.economy,stocks:{...s0.economy.stocks,food:25}}}).foodWarning,'low');
 assert.equal(outlook({...s0,economy:{...s0.economy,stocks:{...s0.economy.stocks,food:5}}}).foodWarning,'critical');
 assert.ok(sectors.city.includes('repay'));
});
