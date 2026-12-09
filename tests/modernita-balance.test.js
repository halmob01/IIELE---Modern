// Regressioni strutturali di bilanciamento sul motore reale. Soglie e misure: docs/BILANCIAMENTO-MODERNITA.md.
// I bot non misurano il divertimento: verificano che la struttura non degeneri.
import test from 'node:test';import assert from 'node:assert/strict';
import {simulate,strategies,withPress} from '../scripts/simulate-modernita.js';
import {playPlanner} from '../scripts/planner-modernita.js';
const N=30;
const runs=Object.fromEntries(strategies.map(k=>[k,Array.from({length:N},(_,i)=>simulate(i+1,k))]));
const share=(k,f)=>runs[k].filter(f).length/N;
const mean=(k,f)=>runs[k].reduce((a,r)=>a+f(r),0)/N;
const meanOf=(rs,f)=>rs.reduce((a,r)=>a+f(r),0)/rs.length;
const gaps=r=>r.gapFood+r.gapGoods;

test('every strategy finishes or collapses without deadlock',()=>{
 for(const k of strategies)for(const r of runs[k]){assert.ok(r.turns>=3&&r.turns<=20);assert.ok(r.collapsed?r.turns<=20:r.turns===20);}
});
test('foresighted play is sustainable and never collapses; one-step heuristics struggle more',()=>{
 for(const seed of [1,2]){const r=playPlanner(seed,3);assert.notEqual(r.ending,'collapse');assert.ok(['resilient','strained','debt'].includes(r.ending),seed+' '+r.ending);}
 assert.ok(share('balanced',r=>r.collapsed)<share('random',r=>r.collapsed));
 assert.ok(mean('balanced',r=>r.consent)>mean('random',r=>r.consent));
});
test('random play is clearly worse and sometimes collapses',()=>{
 assert.ok(share('random',r=>r.collapsed)>0);
 assert.ok(mean('random',gaps)>mean('balanced',gaps)*1.3);
 assert.ok(share('random',r=>r.ending==='resilient')<.1);
});
test('inactive play is worse than informed play on consent and tension',()=>{
 assert.ok(mean('idle',r=>r.consent)<mean('balanced',r=>r.consent));
 assert.ok(mean('idle',r=>r.tension)>mean('balanced',r=>r.tension));
});
test('strategies lead to different qualitative endings and none dominates every dimension',()=>{
 const endings=new Set(strategies.flatMap(k=>runs[k].map(r=>r.ending)));assert.ok(endings.size>=3);
 const dominant=(a,b)=>mean(a,r=>r.gapFood)<=mean(b,r=>r.gapFood)&&mean(a,r=>r.gapGoods)<=mean(b,r=>r.gapGoods)&&mean(a,r=>r.tension)<=mean(b,r=>r.tension)&&mean(a,r=>r.debt)<=mean(b,r=>r.debt)&&mean(a,r=>r.consent)>=mean(b,r=>r.consent);
 const four=['agrarian','artisan','mercantile','balanced'];
 for(const a of four)for(const b of four)if(a!==b)assert.equal(dominant(a,b),false,a+' domina '+b);
});
test('the agrarian city is not a failure',()=>{
 assert.ok(share('agrarian',r=>r.profile==='agrarian')>=.5);
 assert.ok(share('agrarian',r=>r.collapsed)<=.1);
 assert.ok(runs.agrarian.some(r=>['resilient','strained'].includes(r.ending)));
});
test('the long-distance venture is not rewarded over the regional market',()=>{
 const forced=id=>Array.from({length:N},(_,i)=>simulate(i+1,'balanced',{11:id}));
 const invest=forced('invest'),regional=forced('regional');
 assert.ok(Math.abs(meanOf(invest,r=>r.consent)-meanOf(regional,r=>r.consent))<=5);
 assert.ok(meanOf(invest,r=>r.tension)>=meanOf(regional,r=>r.tension));
});
test('uniformity does not pay compared with mediation',()=>{
 // Citta' con scuola e tipografia (senza stampa l'effetto dura un solo turno). La conoscenza satura a 100:
 // forza lavoro e conoscenze sono misurate come media dei turni dal dilemma (14) alla fine.
 for(const bot of ['balanced','artisan']){
  const forced=id=>Array.from({length:N},(_,i)=>simulate(i+1,bot,{14:id},withPress));
  const uni=forced('uniformity'),med=forced('mediate');
  assert.ok(meanOf(uni,r=>r.consent)<=meanOf(med,r=>r.consent),bot+' consenso');
  assert.ok(meanOf(uni,r=>r.workforceLate)<meanOf(med,r=>r.workforceLate),bot+' forza lavoro');
  assert.ok(meanOf(uni,r=>r.knowledgeLate)<meanOf(med,r=>r.knowledgeLate),bot+' conoscenze');
 }
});
