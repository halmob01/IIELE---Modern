// Campagna 1914-1919: calendario, ordini, dilemmi, crisi, collasso e finali.
import {initial,cycle,catalogue,params} from './economy.js';
import {canStart} from '../../src/economy/projects.js';
import {pick} from '../../src/economy/event-deck.js';

// [id, anno, turni, richiesta del fronte, mobilitati]
export const levels=[["mobilization",1914,3,15,18],["conversion",1915,3,19,23],["industry",1916,4,24,28],["crisis",1917,4,27,32],["exhaustion",1918,4,29,35],["peace",1919,2,4,8]];
export const calendar=levels.flatMap(([id,year,count,frontDemand,mobilized],level)=>Array.from({length:count},(_,i)=>({id,year,level,frontDemand,mobilized,season:i+1}))).map((t,i)=>({...t,index:i,news:'news.'+i}));

const work=(farm,industry,transport,construction)=>({work:{farm,industry,transport,construction}});
export const actions=[
 {id:'farm-first',min:0,policy:work(38,12,18,6)},
 {id:'transport-first',min:0,policy:work(26,14,22,6)},
 {id:'industry-first',min:0,policy:work(24,26,18,6)},
 {id:'balanced',min:0,policy:work(28,16,20,6)},
 {id:'loan',min:0,policy:{borrow:20}},
 {id:'school-hospital',min:1,policy:{school:'hospital'}},
 {id:'build-hospital',min:1,policy:{project:'hospital'}},
 {id:'keep-school',min:1,policy:{school:'school'}},
 {id:'rail',min:1,policy:{project:'rail'}},
 {id:'factory',min:2,policy:{project:'factory'}},
 {id:'military',min:1,policy:{militaryShare:80}},
 {id:'civil',min:1,policy:{militaryShare:25}},
 {id:'imports',min:2,policy:{importFood:true}},
 {id:'wages',min:3,policy:{wageRelief:10}},
 {id:'negotiate',min:3,policy:{negotiate:true}},
 {id:'restore-school',min:5,policy:{school:'school'}},
 {id:'peace-production',min:5,policy:{militaryShare:0}},
 {id:'maintenance',min:0,policy:{maintenance:true}},
 {id:'tax',min:0,policy:{tax:8}},
 {id:'ration',min:0,policy:{ration:true}}
];
export const dilemmas=[{"index":0,"id":"mobilize","options":[{"id":"reserve","mobilized":-5},{"id":"full","mobilized":5}]},{"index":3,"id":"school","options":[{"id":"convert","school":"hospital"},{"id":"preserve","school":"school"}]},{"index":7,"id":"materials","options":[{"id":"civil","militaryShare":35},{"id":"army","militaryShare":80}]},{"index":12,"id":"workers","options":[{"id":"talk","negotiate":true},{"id":"output","militaryShare":80}]},{"index":16,"id":"exhaustion","options":[{"id":"relief","militaryShare":30},{"id":"front","militaryShare":75}]},{"index":18,"id":"peace","options":[{"id":"return","mobilized":-4,"militaryShare":0},{"id":"gradual","mobilized":4,"militaryShare":25}]}];

export const startPolicy=()=>({work:{farm:28,industry:16,transport:20,construction:6},militaryShare:60});
export function start(seed=1){
 if(!Number.isSafeInteger(seed))throw Error('invalid seed');
 return {version:2,seed,index:0,economy:initial(),history:[],policy:startPolicy(),alarm:0,collapsed:false};
}

const crises=[{id:'food',when:s=>s.stocks.food<20},{id:'strike',when:s=>s.tension>=55},{id:'debt',when:s=>s.debt>=80}];
// Hash a 32 bit (finalizzatore tipo murmur): semi consecutivi danno valori ben distribuiti.
function draw(seed,index){let x=(seed^Math.imul(index+1,2654435761))>>>0;x=Math.imul(x^x>>>16,2246822507);x=Math.imul(x^x>>>13,3266489909);x^=x>>>16;return (x>>>0)/4294967296;}
const over=s=>s.collapsed||s.index>=calendar.length;

export function current(s){
 if(over(s))return null;
 const t=calendar[s.index];
 return {...t,frontDemand:Math.round(t.frontDemand*(0.8+0.4*draw(s.seed^0xf00d,s.index))),dilemma:dilemmas.find(d=>d.index===s.index)??null,crisis:pick(crises,s.economy,draw(s.seed,s.index))?.id??null};
}
export function available(s){
 const t=current(s);if(!t)return [];
 return actions.filter(a=>a.min<=t.level&&(!a.policy.project||canStart(catalogue,s.economy.projects,a.policy.project))&&(!a.policy.borrow||s.economy.debt<100)&&(!a.policy.school||a.policy.school!==s.economy.school)&&!(a.id==='keep-school'&&t.level!==1)&&!(a.id==='school-hospital'&&t.level===5)&&!(a.id==='military'&&t.level===5)&&!(a.id==='maintenance'&&s.economy.stocks.cash<6));
}

function resolveDecision(t,decision){
 const option=t.dilemma?.options.find(o=>o.id===decision);
 if(t.dilemma&&!option)throw Error('dilemma decision required');
 if(!t.dilemma&&decision!==null)throw Error('unexpected dilemma');
 const {id:ignored,mobilized:delta=0,...effects}=option??{};
 return {delta,effects};
}
const harvestFor=(s,t)=>Math.round((65+Math.floor(draw(s.seed^0x51f15e,s.index)*61))*(t.crisis==='food'?.9:1));
function contextFor(s,t,delta){
 return {frontDemand:t.frontDemand,mobilized:Math.max(0,t.mobilized+delta),harvestPercent:harvestFor(s,t),level:t.level,strike:t.crisis==='strike',creditCrisis:t.crisis==='debt',peace:t.level===5,returning:t.level===5?Math.max(0,30-t.mobilized-delta):0};
}

// Ciò che il giocatore può sapere prima di decidere: richieste del turno e un'indicazione qualitativa del raccolto.
export function outlook(s){
 const t=current(s);if(!t)return null;
 const h=harvestFor(s,t);
 return {frontDemand:t.frontDemand,foodNeed:s.policy.ration?params.rationFoodNeed:params.foodNeed,civilNeed:t.level===5?params.peaceCivilNeed:params.civilNeed,harvest:h<80?'poor':h<105?'fair':'good'};
}

export function preview(s,ids,decision=null){
 const t=current(s);
 if(!t||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2)throw Error('two distinct orders required');
 const choices=ids.map(id=>available(s).find(a=>a.id===id));
 if(choices.some(a=>!a))throw Error('unavailable order');
 const keys=choices.map(a=>Object.keys(a.policy)[0]);
 if(keys[0]===keys[1])throw Error('conflicting orders');
 const {delta,effects}=resolveDecision(t,decision);
 const policy={...s.policy,...choices[0].policy,...choices[1].policy,...effects};
 const result=cycle(s.economy,policy,contextFor(s,t,delta));
 return {result,policy:{work:policy.work,militaryShare:policy.militaryShare},turn:t,ids:[...ids],decision};
}

// Effetto di un solo ordine rispetto a non darlo: serve a mostrare i costi prima della scelta.
export function previewOrder(s,id,decision=null){
 const t=current(s),a=available(s).find(x=>x.id===id);
 if(!t||!a)return null;
 try{
  const {delta,effects}=resolveDecision(t,t.dilemma?decision??t.dilemma.options[0].id:null);
  const ctx=contextFor(s,t,t.dilemma&&decision===null?0:delta);
  const base=cycle(s.economy,{...s.policy,...(decision===null?{}:effects)},ctx);
  const next=cycle(s.economy,{...s.policy,...(decision===null?{}:effects),...a.policy},ctx);
  const pick=r=>({food:r.state.stocks.food,supplies:r.state.stocks.supplies,cash:r.state.stocks.cash,consent:r.state.consent,tension:r.state.tension});
  const b=pick(base),n=pick(next);
  return Object.fromEntries(Object.keys(b).map(k=>[k,n[k]-b[k]]));
 }catch{return null;}
}

// Obiettivi di capitolo: misurabili, verificati all'ultimo turno di ogni livello. Chi li raggiunge guadagna fiducia (+3 consenso).
export const objectives={
 mobilization:(e)=>e.consent>=70,
 conversion:(e,h)=>h.every(x=>x.gaps.food===0),
 industry:(e,h)=>h.filter(x=>x.gaps.front===0).length>=2,
 crisis:(e)=>e.tension<50,
 exhaustion:(e)=>e.tension<60&&e.consent>=40,
 peace:(e)=>e.school==='school'
};
export const chapterReward=3;
const stress=(economy,gaps)=>economy.tension>=85||economy.consent<=10||(economy.stocks.food===0&&gaps.food>=15);
export function advance(s,ids,decision=null){
 const p=preview(s,ids,decision),e=p.result.state;
 const stressed=stress(e,p.result.gaps),alarm=stressed?s.alarm+1:Math.max(0,s.alarm-1);
 const entry={index:s.index,ids:p.ids,decision:p.decision,crisis:p.turn.crisis,gaps:p.result.gaps,ledger:p.result.ledger,after:{consent:e.consent,tension:e.tension,debt:e.debt,food:e.stocks.food,supplies:e.stocks.supplies,cash:e.stocks.cash},unpaid:p.result.unpaid,consentChange:p.result.consentChange};
 const level=p.turn.level,last=!calendar[s.index+1]||calendar[s.index+1].level!==level;
 let economy=e;
 if(last){
  const inLevel=[...s.history,entry].filter(x=>calendar[x.index].level===level);
  const met=objectives[p.turn.id](e,inLevel);
  entry.chapter={id:p.turn.id,met};
  if(met)economy={...e,consent:Math.min(100,e.consent+chapterReward)};
 }
 return {...s,index:s.index+1,economy,policy:p.policy,alarm,collapsed:alarm>=3,history:[...s.history,entry]};
}

// Finali qualitativi: descrivono la traiettoria della società, non un voto morale.
export function ending(s){
 const e=s.economy;
 if(s.collapsed)return 'collapse';
 if(e.tension>=65||e.organization>=70)return 'conflict';
 if(e.debt>=70)return 'debt';
 if(e.consent>=55&&e.tension<40)return 'resilient';
 return 'strained';
}
export function facts(s){
 const h=s.history,count=f=>h.filter(f).length;
 const used={};for(const x of h)for(const id of x.ids)used[id]=(used[id]??0)+1;
 return {
  foodShortTurns:count(x=>x.gaps.food>0),frontShortTurns:count(x=>x.gaps.front>0),civilShortTurns:count(x=>x.gaps.civil>0),
  peakTension:Math.max(0,...h.map(x=>x.after.tension)),lowestConsent:Math.min(100,...h.map(x=>x.after.consent)),
  finalDebt:s.economy.debt,school:s.economy.school,built:Object.keys(s.economy.projects.built),
  topOrders:Object.entries(used).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3).map(([id])=>id),
  chapters:h.filter(x=>x.chapter).map(x=>x.chapter),
  series:h.map(x=>({consent:x.after.consent,tension:x.after.tension,food:x.after.food}))
 };
}
export function summary(s){return {finished:over(s),collapsed:s.collapsed,ending:ending(s),turns:s.index,initial:initial(),final:s.economy,history:s.history,facts:facts(s)};}
