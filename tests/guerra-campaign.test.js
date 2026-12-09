import test from 'node:test';import assert from 'node:assert/strict';
import {start,calendar,current,available,advance,preview,previewOrder,summary,ending,outlook,objectives,chapterReward} from '../games/guerra-totale/campaign.js';
import {simulate} from '../scripts/simulate-guerra.js';

test('20 turns, six levels, finale e confronto 1914/1919',()=>{
 assert.equal(calendar.length,20);assert.equal(new Set(calendar.map(t=>t.id)).size,6);
 // La strategia equilibrata del simulatore completa tutte le tappe sul motore reale.
 const r=simulate(7,'balanced');assert.equal(r.turns,20);assert.equal(r.collapsed,false);
 let s=start(7);
 for(let i=0;i<20;i++){const ids=['balanced','tax'],decision=current(s).dilemma?.options[0].id??null;assert.deepEqual(preview(s,ids,decision),preview(s,ids,decision));s=advance(s,ids,decision);if(s.collapsed)break;}
 const sum=summary(s);assert.equal(sum.finished,true);assert.equal(current(s),null);
 assert.ok(['collapse','conflict','debt','strained','resilient'].includes(sum.ending));
 assert.equal(sum.facts.series.length,s.history.length);
});

test('two orders and unlocks',()=>{
 assert.throws(()=>preview(start(),['school-hospital','loan']));
 assert.throws(()=>preview(start(),['balanced','farm-first']));
 assert.throws(()=>preview(start(),['industry-first','balanced']));
});

test('preview and previewOrder do not mutate the state',()=>{
 const s=start(3),before=structuredClone(s);
 const decision=current(s).dilemma.options[0].id;
 preview(s,['farm-first','loan'],decision);
 const effect=previewOrder(s,'loan',decision);
 assert.deepEqual(s,before);
 assert.ok(effect.cash>0,'il prestito aumenta la tesoreria');
 assert.equal(previewOrder(s,'rail',decision),null,'ordine non ancora disponibile');
});

test('single-order effects tell different orders apart',()=>{
 const s=start(3),d=current(s).dilemma.options[0].id;
 const farm=previewOrder(s,'farm-first',d),industry=previewOrder(s,'industry-first',d);
 assert.ok(farm.food>industry.food,'priorità ai campi: più cibo');
 assert.ok(industry.supplies>farm.supplies,'priorità alla produzione: più rifornimenti');
});

test('replay of the command log reproduces the same state',()=>{
 let s=start(11);const commands=[];
 for(let i=0;i<6;i++){const a=available(s),ids=[a.find(x=>x.id==='balanced').id,a.find(x=>x.id==='tax'||x.id==='maintenance').id],decision=current(s).dilemma?.options[0].id??null;commands.push({ids,decision});s=advance(s,ids,decision);}
 let r=start(11);for(const c of commands)r=advance(r,c.ids,c.decision);
 assert.deepEqual(r,s);
});

test('seed changes harvest and front demand',()=>{
 const demand=seed=>calendar.map((_,i)=>current({...start(seed),index:i}).frontDemand).join();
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
 assert.deepEqual(s,before);assert.equal(o.frontDemand,current(s).frontDemand);assert.ok(['poor','fair','good'].includes(o.harvest));
 assert.equal(outlook({...s,collapsed:true}),null);
 assert.ok(new Set(Array.from({length:30},(_,i)=>outlook(start(i+1)).harvest)).size>=2,'il raccolto varia con il seed');
});
test('preview reports needs so the interface can show coverage',()=>{
 const s=start(2),r=preview(s,['farm-first','maintenance'],current(s).dilemma.options[0].id).result;
 assert.equal(r.needs.front,current(s).frontDemand);assert.equal(r.needs.food,35);
});
test('chapter objectives are checked on the last turn of each level and reward trust',()=>{
 let s=start(1);const results=[];
 for(let i=0;i<20&&current(s);i++){const before=s.economy.consent;s=advance(s,['balanced','tax'],current(s).dilemma?.options[0].id??null);const h=s.history.at(-1);if(h.chapter)results.push({...h.chapter,i});}
 assert.deepEqual(results.map(r=>r.id),['mobilization','conversion','industry','crisis','exhaustion','peace'].slice(0,results.length));
 assert.deepEqual(results.map(r=>r.i).slice(0,3),[2,5,9]);
 assert.equal(Object.keys(objectives).length,6);assert.equal(chapterReward,3);
 const probe={consent:70,school:'school',tension:0},reward=start(1);
 assert.equal(objectives.mobilization({consent:70},[]),true);assert.equal(objectives.mobilization({consent:69},[]),false);
 assert.equal(objectives.industry({},[{gaps:{front:0}},{gaps:{front:0}},{gaps:{front:5}}]),true);
 assert.equal(objectives.peace({school:'hospital'},[]),false);
});
