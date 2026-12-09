import test from 'node:test';import assert from 'node:assert/strict';
import {initial,cycle,catalogue,visibleGroups,groupsByLevel} from '../games/modernita/economy.js';
import * as projects from '../src/economy/projects.js';
const built=(s,b)=>({...s,projects:{built:b,site:null}});
const ctx=(o={})=>({externalDemand:6,harvestPercent:100,level:0,epidemic:false,famine:false,revolt:false,creditCrisis:false,ventureReturn:100,...o});

test('the catalogue is valid and the initial state is consistent',()=>{
 assert.doesNotThrow(()=>projects.start(catalogue,projects.initial(),'market',100)); // start() valida l'intero catalogo
 assert.equal(Object.keys(catalogue).length,8);
 assert.deepEqual(visibleGroups(0),groupsByLevel[0]);assert.equal(visibleGroups(5).length,7);
});
test('conservation, determinism, no mutation and allocation sums to workforce',()=>{
 const s=initial(),before=structuredClone(s),r=cycle(s);
 assert.deepEqual(s,before);assert.deepEqual(r,cycle(s));
 for(const row of Object.values(r.ledger)){assert.equal(row.opening+row.in-row.out,row.closing);assert.ok(row.closing>=0);}
 assert.equal(Object.values(r.allocation).reduce((a,b)=>a+b,0),s.workforce);
 const c=structuredClone(ctx()),pol={work:{farm:10}};cycle(s,pol,c);assert.deepEqual(c,ctx());assert.deepEqual(pol,{work:{farm:10}});
});
test('unknown policy keys and invalid regimes throw',()=>{
 assert.throws(()=>cycle(initial(),{conquest:true}),/unknown policy: conquest/);
 for(const bad of [{labor:'free'},{guild:'x'},{press:'x'},{fiscal:'x'},{borrow:31},{tax:3},{relief:11},{exportShare:101},{work:{farm:-1}},{negotiate:1}])assert.throws(()=>cycle(initial(),bad),/invalid/);
 assert.throws(()=>cycle(initial(),{press:'free'}),/press unavailable/);
 assert.throws(()=>cycle(initial(),{},{externalDemand:-1}),/invalid context/);
 assert.throws(()=>cycle(initial(),{},{level:6}),/invalid context/);
 assert.throws(()=>cycle(initial(),{borrow:35}));
 assert.doesNotThrow(()=>cycle(built(initial(),{bank:3,market:3}),{borrow:40}));
});
test('regimes persist across cycles',()=>{
 const r=cycle(initial(),{labor:'mobile',guild:'protect',fiscal:'reform'});
 const n=cycle(r.state);
 assert.equal(n.state.labor,'mobile');assert.equal(n.state.guild,'protect');assert.equal(n.state.fiscal,'reform');
 const poor=initial();poor.stocks.cash=0;assert.throws(()=>cycle(poor,{guild:'open'}),/unaffordable/);
});
test('population: mobility grows the workforce more than bound labour; epidemics and hospitals',()=>{
 const run=labor=>{let s=initial();for(let i=0;i<5;i++)s=cycle(s,{labor},ctx({harvestPercent:120})).state;return s.workforce;};
 assert.ok(run('mobile')>run('bound'));
 const base=cycle(initial(),{},ctx());const epi=cycle(initial(),{},ctx({epidemic:true}));
 assert.ok(epi.state.workforce<base.state.workforce);assert.equal(epi.population.deaths-base.population.deaths,8);
 const h=cycle(built(initial(),{hospital:3}),{},ctx({epidemic:true}));
 assert.equal(h.population.deaths-base.population.deaths,4);
});
test('knowledge grows with school and press and falls without them',()=>{
 const s=built(initial(),{school:3,press:3});s.press='free';s.knowledge=20;
 assert.equal(cycle(s).state.knowledge,26);
 const r=built(s,{school:3,press:3});r.press='regulate';assert.equal(cycle(r).state.knowledge,24);
 assert.equal(cycle(initial()).state.knowledge,4);
 assert.equal(cycle(s,{uniformity:true}).state.knowledge,20);
});
test('confessional tension appears only from level IV and mediation reduces it',()=>{
 const s=initial();s.knowledge=60;s.press='free';s.projects={built:{school:3,press:3},site:null};
 assert.equal(cycle(s,{},ctx({level:3})).confessional,0);
 const c=cycle(s,{},ctx({level:4})).confessional;assert.ok(c>0);
 assert.ok(cycle(s,{mediate:true},ctx({level:4})).confessional<c);
});
test('external trade never creates a shortage',()=>{
 const s=initial();s.stocks.trade=0;
 const r=cycle(s,{exportShare:0},ctx({externalDemand:50}));
 assert.deepEqual(Object.keys(r.gaps).sort(),['food','goods']);
 assert.equal(r.trade.unsold,50-r.trade.sold);
 const quiet=cycle(s,{exportShare:0},ctx({externalDemand:0}));
 assert.equal(r.state.tension,quiet.state.tension);assert.equal(r.gaps.food,quiet.gaps.food);
});
test('the warehouse stops spoilage',()=>{
 const s=initial();s.stocks.food=100;
 assert.ok(cycle(s).spoiled>0);
 assert.equal(cycle(built(s,{warehouse:3})).spoiled,0);
});
test('unpaid bills become debt; consent has diminishing returns',()=>{
 const poor=initial();poor.stocks.cash=0;poor.stocks.goods=0;
 const r=cycle(poor,{work:{workshops:0}},ctx({externalDemand:0}));
 assert.ok(r.unpaid>0);assert.ok(r.state.debt>=r.unpaid);
 const low=initial();low.consent=40;const high=initial();high.consent=95;
 const a=cycle(low,{negotiate:true},ctx()).consentChange,b=cycle(high,{negotiate:true},ctx()).consentChange;
 assert.ok(a>b);assert.ok(a>0);
});
test('hidden groups do not move at level 0',()=>{
 const s=initial(),r=cycle(s,{venture:true,annona:true},ctx({externalDemand:30}));
 assert.equal(r.state.relations.merchants,s.relations.merchants);assert.equal(r.state.relations.technicians,s.relations.technicians);
 const r1=cycle(s,{annona:true},ctx({level:1}));assert.ok(r1.state.relations.merchants!==s.relations.merchants);
});
test('projects: the press building enables the press regime, the venture pays back next turn',()=>{
 const s=built(initial(),{school:3});s.projects.site={id:'press',remaining:1};
 const r=cycle(s,{},ctx());assert.equal(r.completed,'press');assert.equal(r.state.press,'free');
 const v=built(initial(),{market:3,warehouse:3,port:3});
 const a=cycle(v,{venture:true},ctx({ventureReturn:150}));assert.equal(a.state.venture,22);
 const b=cycle(a.state,{},ctx());assert.equal(b.state.venture,0);assert.ok(b.ledger.cash.in>=22);
});
