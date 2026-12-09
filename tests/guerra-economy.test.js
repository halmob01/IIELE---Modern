import test from 'node:test';import assert from 'node:assert/strict';import {initial,cycle} from '../games/guerra-totale/economy.js';
test('conservation, determinism and no mutation',()=>{const s=initial(),before=structuredClone(s),r=cycle(s);assert.deepEqual(s,before);assert.deepEqual(r,cycle(s));for(const row of Object.values(r.ledger)){assert.equal(row.opening+row.in-row.out,row.closing);assert.ok(row.closing>=0);}assert.equal(Object.values(r.allocation).reduce((a,b)=>a+b,0),100);});
test('school conversion and project persist',()=>{const r=cycle(initial(),{school:'hospital',project:'rail'});assert.equal(r.state.school,'hospital');assert.equal(r.health,5);const n=cycle(r.state);assert.equal(n.completed,'rail');assert.equal(n.state.school,'hospital');});
test('debt and shortage have consequences',()=>{const r=cycle(initial(),{borrow:20,work:{farm:0,transport:0}});assert.ok(r.state.debt>=20);assert.equal(r.gaps.food,35);assert.ok(r.state.tension>15);});
test('the front can be supplied when industry is prioritised, at a cost in food',()=>{
 const ctx={frontDemand:15,mobilized:18,harvestPercent:100};
 const industry=cycle(initial(),{work:{farm:24,industry:26,transport:18,construction:6}},ctx);
 const farm=cycle(initial(),{work:{farm:38,industry:12,transport:18,construction:6}},ctx);
 assert.equal(industry.gaps.front,0);assert.ok(farm.state.stocks.food>industry.state.stocks.food);
});
test('the state pays for deliveries; unpaid bills become debt',()=>{
 const poor=initial();poor.stocks.cash=0;poor.stocks.civil=0;
 const r=cycle(poor,{work:{farm:28,industry:16,transport:22,construction:6}},{frontDemand:30,mobilized:18});
 assert.ok(r.unpaid>0);assert.ok(r.state.debt>=r.unpaid);
});
test('consent recovers slowly after calm turns and has diminishing returns',()=>{
 const low=initial();low.consent=40;const high=initial();high.consent=95;
 const ctx={frontDemand:5,mobilized:10,harvestPercent:110};
 const a=cycle(low,{negotiate:true},ctx).consentChange,b=cycle(high,{negotiate:true},ctx).consentChange;
 assert.ok(a>b);assert.ok(a>0);
});
