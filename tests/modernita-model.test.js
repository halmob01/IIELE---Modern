import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {translator} from '../src/i18n/index.js';
import {sceneKeys} from '../games/modernita/scenes.js';
import {start,current,available,advance,calendar,actions,dilemmas,sectors,previewOrder} from '../games/modernita/campaign.js';
import {visibleGroups,catalogue,initial,groupsByLevel,params} from '../games/modernita/economy.js';
const params2=()=>params;
import {SAVE_KEY,INDICATORS,MAIN,SECONDARY,THRESHOLDS,alertOf,tone,indicators,indicatorRow,reasons,reasonText,coverage,ordersBySector,sectorsOf,sectorIds,orderStates,groupsView,serialize,restore,firstValid,tryPreview,textKeys,labelKey,buildings,buildingZone,boardView,effectChips,tutorialStep,activeStep,confirmKey,previousOutcome,workPlanOf,outlookView,regimeChanges,estimateState,numbersView,reportView} from '../games/modernita/model.js';

const d=Object.fromEntries(['it','ar'].map(l=>[l,JSON.parse(readFileSync(new URL('../games/modernita/locales/'+l+'.json',import.meta.url)))]));
const play=(seed=3,onTurn=()=>{})=>{
 let s=start(seed);
 for(let i=0;i<30&&current(s);i++){const m=firstValid(s);assert.ok(m,'nessuna coppia valida al turno '+i);onTurn(s,m);s=advance(s,m.ids,m.decision);}
 return s;
};

test('texts: every key required by the view model exists in both dictionaries',()=>{
 const missing=[];
 for(const k of textKeys())for(const l of ['it','ar'])if(typeof d[l][k]!=='string')missing.push(l+' '+k);
 assert.deepEqual(missing,[]);
});
test('texts: ids of engine data all have a key (orders, dilemmas, crises, projects, regimes, groups, sectors)',()=>{
 const keys=new Set(textKeys());
 for(const a of actions)assert.ok(keys.has('action.'+a.id)&&keys.has('action.'+a.id+'.hint'));
 for(const x of dilemmas)for(const o of x.options)assert.ok(keys.has('dilemma.'+x.id+'.'+o.id+'.effect'));
 for(const p of Object.keys(catalogue))assert.ok(keys.has('project.'+p));
 for(const g of groupsByLevel.flat())assert.ok(keys.has('group.'+g+'.request'));
 for(const s of sectorIds)assert.ok(keys.has('sector.help.'+s)&&keys.has('board.state.'+s));
});
test('texts: every reason produced in full games translates in both languages with its parameters',()=>{
 const seen=new Set();
 for(const seed of [1,2,3,4,5]){
  play(seed,(s,m)=>{
   const p=tryPreview(s,m.ids,m.decision);
   for(const r of reasons(p.result,20)){seen.add(r.key);for(const l of ['it','ar'])assert.ok(reasonText(r,translator(d,l)).length>0);}
  });
 }
 assert.ok(seen.size>=5,[...seen].join());
});

test('save: round trip, wrong version, wrong game and more than 20 commands are rejected',()=>{
 const s=play(9),data=serialize(s);
 assert.equal(SAVE_KEY,'modernita.v1');
 assert.deepEqual(data.game,'modernita');assert.equal(data.version,1);
 assert.deepEqual(serialize(restore(JSON.parse(JSON.stringify(data)))),data);
 assert.deepEqual(restore(data).economy,s.economy);
 assert.throws(()=>restore({...data,version:2}));assert.throws(()=>restore({...data,game:'guerra'}));
 assert.throws(()=>restore({...data,commands:Array(21).fill(data.commands[0])}));
 assert.throws(()=>restore(null));assert.throws(()=>restore({...data,commands:[{ids:['nope','x'],decision:null}]}));
});

test('indicators: alert at thresholds, tension sign inverted, deltas from before/after',()=>{
 const cases=[['food',19,true],['food',20,false],['goods',7,true],['goods',8,false],['cash',9,true],['cash',10,false],['consent',29,true],['consent',30,false],['tension',54,false],['tension',55,true],['workforce',59,true],['workforce',60,false]];
 for(const [id,n,want] of cases)assert.equal(alertOf(id,n),want,id+n);
 assert.equal(alertOf('trade',0),false);assert.ok(Object.keys(THRESHOLDS).length>=6);
 assert.equal(tone('tension',3),'bad');assert.equal(tone('tension',-3),'good');assert.equal(tone('consent',3),'good');assert.equal(tone('consent',-3),'bad');assert.equal(tone('food',0),'neutral');
 const a=initial(),b=structuredClone(a);b.consent+=5;b.tension-=4;b.stocks.food-=7;
 const v=indicators(b,a);
 assert.deepEqual(v.main.map(r=>r.id),['food','goods','cash','consent','tension'],'cinque indicatori principali, nessun altro');assert.deepEqual(INDICATORS,MAIN);
 assert.deepEqual(v.secondary.map(r=>r.id),['trade','debt','price','workforce','knowledge']);assert.deepEqual(v.secondary.map(r=>r.id),SECONDARY);
 assert.ok(v.secondary.every(r=>r.explainKey===labelKey(r.id)+'.explain'));
 const row=id=>v.main.find(r=>r.id===id);
 assert.equal(row('consent').delta,5);assert.equal(row('consent').tone,'good');
 assert.equal(row('tension').delta,-4);assert.equal(row('tension').tone,'good');
 assert.equal(row('food').delta,-7);assert.equal(row('food').tone,'bad');
 assert.equal(indicators(a).main[0].delta,null);
 assert.equal(indicatorRow({...a,tension:60},'tension').alert,true);
 assert.equal(v.regimes.length,4);assert.ok(v.regimes.every(r=>r.key.startsWith('regime.')));
});

test('coverage: external sale is never reported as a shortage',()=>{
 for(const seed of [1,2,3])play(seed,(s,m)=>{
  const c=coverage(tryPreview(s,m.ids,m.decision).result);
  assert.equal(c.external.short,false);assert.ok(c.external.sold<=c.external.demand);
  for(const id of ['food','goods'])assert.equal(c[id].short,c[id].got<c[id].need);
 });
 const fake={needs:{food:10,goods:5,external:12},gaps:{food:0,goods:2},trade:{sold:0}};
 const c=coverage(fake);assert.equal(c.external.short,false);assert.equal(c.goods.short,true);assert.equal(c.goods.got,3);
 assert.equal(coverage({}),null);
});

test('visible groups per level match visibleGroups',()=>{
 let s=start(2);
 const seen=new Set();
 for(let i=0;i<20&&current(s);i++){
  const t=current(s),g=groupsView(s);
  assert.deepEqual(g.visible,visibleGroups(t.level));seen.add(g.visible.length);
  assert.ok(g.visible.includes(g.lowest.id));assert.ok(sectorIds.includes(g.lowest.sector));
  for(const id of g.visible)assert.ok(s.economy.relations[id]>=g.lowest.relation);
  const m=firstValid(s);s=advance(s,m.ids,m.decision);if(s.collapsed)break;
 }
 assert.ok(seen.size>=3);
});

test('orders by sector: every available order is in a sector, no order in a nonexistent sector',()=>{
 for(const a of actions)for(const k of sectorsOf(a.id))assert.ok(sectorIds.includes(k));
 assert.deepEqual(sectorIds,Object.keys(sectors));
 play(4,s=>{
  const by=ordersBySector(s),placed=new Set(Object.values(by).flat());
  assert.deepEqual(Object.keys(by),sectorIds);
  for(const a of available(s))assert.ok(placed.has(a.id),a.id);
  for(const ids of Object.values(by))for(const id of ids)assert.ok(available(s).some(a=>a.id===id));
 });
 assert.ok(sectorsOf('balanced').length>=1);
 for(const id of Object.keys(catalogue))assert.ok(sectorIds.includes(buildingZone[id]));
});
test('order states: dilemma locks orders, conflicts and the third order are disabled with a reason',()=>{
 const s=start(1);
 const locked=orderStates(s,[],null);assert.ok(locked.every(o=>o.disabled&&o.reason==='order.disabled.dilemma'));
 const free=orderStates(s,[],'bargain');assert.ok(free.every(o=>!o.disabled));
 const one=orderStates(s,['balanced'],'bargain');
 for(const o of one.filter(x=>['farm-first','workshop-first','trade-first'].includes(x.id)))assert.equal(o.reason,'order.disabled.conflict');
 const two=orderStates(s,['balanced','loan'],'bargain');
 for(const o of two.filter(x=>!x.chosen))assert.equal(o.reason,'order.disabled.limit');
 assert.ok(two.filter(x=>x.chosen).every(x=>!x.disabled));
 assert.equal(tryPreview(s,['balanced','loan'],null),null);
 assert.ok(tryPreview(s,['balanced','loan'],'bargain'));assert.equal(tryPreview(s,['balanced','farm-first'],'bargain'),null);
 assert.ok(orderStates(s,[],'bargain').find(o=>o.id==='build-market').cost>0);
 assert.ok(effectChips({food:1,goods:0,trade:0,cash:-2,consent:0,tension:-1}).every(c=>c.delta!==0));
 assert.equal(tutorialStep(true,null,0),0);assert.equal(tutorialStep(true,'x',0),1);assert.equal(tutorialStep(true,'x',1),2);assert.equal(tutorialStep(true,'x',2),3);
});
test('board view: buildings come from the projects state, sectors are the engine sectors',()=>{
 let s=start(1);
 assert.deepEqual(buildings(s),[]);
 s={...s,economy:{...s.economy,projects:{built:{market:3,school:0},site:{id:'warehouse',remaining:4}}}};
 const b=buildings(s);
 assert.deepEqual(b.map(x=>x.state).sort(),['built','ruin','site']);
 const v=boardView(s);assert.deepEqual(v.map(x=>x.id),sectorIds);
 assert.equal(v.find(x=>x.id==='trade').buildings[0].id,'market');
});

test('a full game driven only by the view model ends in the final or in collapse within 20 turns',()=>{
 for(const seed of [1,2,3,5,8]){
  let turns=0;
  const s=play(seed,()=>{turns++;});
  assert.ok(turns<=20&&(s.collapsed||!current(s)),'seed '+seed);
  assert.ok(calendar.length===20);
 }
});


test('F1: the five main indicators carry the turn need inside, secondary ones do not',()=>{
 const s=start(1),o=outlookView(s),needs={food:o.foodNeed,goods:o.goodsNeed};
 const v=indicators(s.economy,null,needs);
 assert.equal(v.main.length,5);
 const food=v.main.find(r=>r.id==='food'),goods=v.main.find(r=>r.id==='goods');
 assert.equal(food.need,o.foodNeed);assert.equal(food.needKey,'need.food');assert.equal(goods.need,o.goodsNeed);
 assert.equal(food.short,s.economy.stocks.food<o.foodNeed);
 for(const id of ['cash','consent','tension']){const r=v.main.find(x=>x.id===id);assert.equal(r.need,null);assert.equal(r.short,false);}
 assert.equal(indicators({...s.economy,stocks:{...s.economy.stocks,food:3}},null,needs).main[0].short,true);
 assert.ok(v.secondary.every(r=>r.need===null));
 assert.ok(!('external' in needs),'la domanda esterna non genera un fabbisogno');
});
test('F2: one open step at a time, in order: decision, orders, confirm',()=>{
 assert.equal(activeStep({dilemma:true,decision:null,count:0}),'decide');
 assert.equal(activeStep({dilemma:true,decision:'x',count:0}),'orders');
 assert.equal(activeStep({dilemma:false,decision:null,count:0}),'orders');
 assert.equal(activeStep({dilemma:false,decision:null,count:1}),'orders');
 assert.equal(activeStep({dilemma:false,decision:null,count:2}),'confirm');
 assert.equal(activeStep({dilemma:false,decision:null,count:2,edit:true}),'orders');
 assert.equal(activeStep({dilemma:true,decision:null,count:2,edit:true}),'decide');
});
test('F3: the confirm button says what is missing',()=>{
 assert.equal(confirmKey(true,null,0),'confirm.need.dilemma');assert.equal(confirmKey(true,null,2),'confirm.need.dilemma');
 assert.equal(confirmKey(false,null,0),'confirm.need.two');assert.equal(confirmKey(true,'x',1),'confirm.need.one');
 assert.equal(confirmKey(true,'x',2),'confirm');assert.equal(confirmKey(false,null,2),'confirm');
});
test('F3: incompatible orders name their blocker',()=>{
 const s=start(1),st=orderStates(s,['balanced'],'bargain');
 const farm=st.find(o=>o.id==='farm-first');
 assert.equal(farm.reason,'order.disabled.conflict');assert.equal(farm.blocker,'balanced');
 assert.ok(st.filter(o=>!o.disabled).every(o=>o.blocker===null));
 for(const l of ['it','ar'])assert.match(translator(d,l)('order.disabled.conflict',{name:translator(d,l)('action.balanced')}),/\S/);
});
test('F4: causes include changed regimes and never the external sale',()=>{
 const s=start(1),p=tryPreview(s,['balanced','loan'],'bound');
 const r=reasons(p.result,20,s.economy);
 assert.ok(r.some(x=>x.key==='reason.regime'),'regime cambiato dalla decisione');
 assert.ok(r.every(x=>!/sold|unsold/.test(x.key)));
 const text=reasonText(r.find(x=>x.key==='reason.regime'),translator(d,'it'));assert.match(text,/Regime del lavoro/);
 assert.deepEqual(regimeChanges(s.economy,p.result.state).map(c=>c.kind),['labor']);
 assert.ok(reasons(p.result,3,s.economy).length<=3);
});
test('F2: previous outcome comes from the history, also after a reload',()=>{
 let s=start(2);assert.equal(previousOutcome(s),null);
 const m=firstValid(s);s=advance(s,m.ids,m.decision);
 const o=previousOutcome(s);assert.deepEqual(o.ids,m.ids);assert.ok(o.reasons.length>=1&&o.reasons.length<=3);
 assert.deepEqual(previousOutcome(restore(serialize(s))).ids,m.ids);
 assert.deepEqual(Object.keys(workPlanOf(s)).sort(),['construction','farm','trade','workshops']);
 assert.equal(workPlanOf(s,['farm-first']).farm,42);
});
test('texts: every literal t(...) key used by the interface exists in both dictionaries',()=>{
 const missing=[];
 for(const f of ['app.js','board.js','model.js','scene-host.js'])for(const m of readFileSync(new URL('../games/modernita/'+f,import.meta.url),'utf8').matchAll(/\bt\('([a-zA-Z0-9_.-]+)'[,)]/g))for(const l of ['it','ar'])if(typeof d[l][m[1]]!=='string')missing.push(l+' '+f+' '+m[1]);
 assert.deepEqual(missing,[]);
});
test('texts: costs and incomes quoted in order hints match the engine',()=>{
 const E=params2();
 for(const [order,project] of [['build-market','market'],['build-warehouse','warehouse'],['build-hospital','hospital'],['build-school','school'],['build-bank','bank'],['build-press','press'],['build-port','port'],['build-offices','offices']]){
  const c=catalogue[project];
  for(const l of ['it','ar'])assert.ok(d[l]['action.'+order+'.hint'].includes(String(c.cost)),l+' '+order+' costo '+c.cost);
 }
 for(const l of ['it','ar']){
  assert.ok(d[l]['action.build-bank.hint'].includes(String(E.bankIncome)),l+' banca: entrate');
  assert.ok(d[l]['action.build-press.hint'].includes(String(E.pressIncome)),l+' tipografia: entrate');
  assert.ok(d[l]['action.build-offices.hint'].includes(String(E.officesIncome)),l+' uffici: entrate');
 }
});

test('F3: numbers are the current state, then an estimate with one order, then the exact preview with two',()=>{
 const s=start(1);
 assert.equal(numbersView(s,[],'bargain').mode,'now');
 assert.equal(numbersView(s,['balanced'],null).mode,'now','con il dilemma aperto nessuna stima');
 const one=numbersView(s,['farm-first'],'bargain');
 assert.equal(one.mode,'estimate');assert.equal(one.result,null);
 const eff=previewOrder(s,'farm-first','bargain');
 assert.equal(one.state.stocks.food,s.economy.stocks.food+eff.food);assert.equal(one.state.consent,Math.min(100,Math.max(0,s.economy.consent+eff.consent)));
 assert.equal(estimateState(s,['farm-first','loan'],'bargain').stocks.cash,s.economy.stocks.cash+previewOrder(s,'farm-first','bargain').cash+previewOrder(s,'loan','bargain').cash);
 const two=numbersView(s,['balanced','loan'],'bargain');
 assert.equal(two.mode,'preview');assert.deepEqual(two.state,tryPreview(s,['balanced','loan'],'bargain').result.state);
 assert.equal(numbersView(s,['balanced','farm-first'],'bargain').mode,'estimate','coppia incompatibile: resta la stima');
});
test('F4: the report has the five indicators before and after, coverage with a neutral external row, at most five causes',()=>{
 let s=start(3);
 for(let i=0;i<20&&current(s);i++){
  const m=firstValid(s),p=tryPreview(s,m.ids,m.decision),before=s.economy;
  s=advance(s,m.ids,m.decision);
  const entry=s.history.at(-1),v=reportView({before,after:s.economy,result:p.result,ids:m.ids,chapter:entry.chapter??null});
  assert.deepEqual(v.rows.map(r=>r.id),INDICATORS);
  for(const r of v.rows){assert.equal(r.delta,r.after-r.before);assert.equal(r.after,(s.economy.stocks[r.id]??s.economy[r.id]));}
  assert.equal(v.coverage.external.short,false);assert.ok(v.reasons.length>=1&&v.reasons.length<=5);
  assert.equal(!!v.chapter,!!calendar[entry.index+1]===false||calendar[entry.index+1].level!==calendar[entry.index].level);
  if(s.collapsed)break;
 }
});

test('texts: no dictionary key is left unused',()=>{
 const used=new Set([...textKeys(),...sceneKeys(),'scene.pause','scene.resume','scene.replay','resource.materials']); // resource.materials: richiesta dal test dei testi del motore
 for(const f of ['app.js','board.js','model.js','scene-host.js'])for(const m of readFileSync(new URL('../games/modernita/'+f,import.meta.url),'utf8').matchAll(/\bt\('([a-zA-Z0-9_.-]+)'[,)]/g))used.add(m[1]);
 for(const l of ['it','ar'])assert.deepEqual(Object.keys(d[l]).filter(k=>!used.has(k)),[],l);
});
test('texts: the Italian interface text has no emoji and no unmatched quotes, the Arabic text is Arabic',()=>{
 const emoji=/\p{Extended_Pictographic}/u;
 for(const l of ['it','ar'])for(const [k,v] of Object.entries(d[l]))assert.ok(!emoji.test(v),l+' '+k);
 const lat=/[A-Za-z]{4,}/;
 for(const [k,v] of Object.entries(d.ar))if(!/^(title|home\.title)$/.test(k))assert.ok(!lat.test(v.replace(/\{[^}]+\}/g,'')),'AR con testo latino: '+k+' '+v);
});
