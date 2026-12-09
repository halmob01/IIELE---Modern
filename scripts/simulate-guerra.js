// Simulazione sul motore reale (campaign.js): nessun modello parallelo.
// Uso: node scripts/simulate-guerra.js [seed per strategia] [--json]
// Le strategie sono bot: misurano la struttura del bilanciamento, non il divertimento.
import {start,current,available,preview,advance,ending} from '../games/guerra-totale/campaign.js';

export const strategies=['civil','industry','balanced','opportunist','random','idle'];
const hash=(a,b)=>(Math.imul(a+1,2654435761)^Math.imul(b+7,40503))>>>0;

function score(strategy,x,g,seed,ids,turnIndex,decision){
 switch(strategy){
  case 'civil':return x.consent-x.tension-g.food*4-g.civil*3;
  case 'industry':return -g.front*5+x.stocks.supplies*.3+x.stocks.materials*.2-x.tension*.1;
  case 'balanced':return x.consent-x.tension-g.food*3-g.front*2-g.civil-x.debt*.3+x.stocks.cash*.1;
  case 'opportunist':return x.stocks.cash*.5+x.consent-x.debt*.1; // massimizza il breve periodo, ignora tensione e carenze
  default:return hash(seed*31+turnIndex,ids.join('').length*17+(decision?.length??0)+ids[0].charCodeAt(0)*13+ids[1].charCodeAt(0))%997;
 }
}

export function simulate(seed,strategy){
 let s=start(seed);
 while(current(s)){
  const turn=current(s),opts=turn.dilemma?.options.map(o=>o.id)??[null],a=available(s);
  let chosen=null;
  if(strategy==='idle'){
   // Inattivo: prima combinazione legale, mai ottimizzata.
   outer:for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){try{preview(s,[a[i].id,a[j].id],opts[0]);chosen={ids:[a[i].id,a[j].id],decision:opts[0]};break outer;}catch{}}
  }else{
   let best=-Infinity;
   for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(const decision of opts){
    const ids=[a[i].id,a[j].id];
    try{const p=preview(s,ids,decision),v=score(strategy,p.result.state,p.result.gaps,seed,ids,s.index,decision);if(v>best){best=v;chosen={ids,decision};}}catch{}
   }
  }
  if(!chosen)throw Error('deadlock seed '+seed+' turn '+s.index);
  s=advance(s,chosen.ids,chosen.decision);
 }
 const gaps=k=>s.history.reduce((t,h)=>t+h.gaps[k],0);
 return {seed,strategy,turns:s.index,collapsed:s.collapsed,ending:ending(s),consent:s.economy.consent,tension:s.economy.tension,debt:s.economy.debt,cash:s.economy.stocks.cash,gapFood:gaps('food'),gapFront:gaps('front'),gapCivil:gaps('civil'),orders:new Set(s.history.flatMap(h=>h.ids)).size,final:JSON.stringify([s.economy.consent,s.economy.tension,s.economy.debt,s.economy.stocks.food])};
}

const mean=v=>v.reduce((a,b)=>a+b,0)/v.length;
const sd=v=>{const m=mean(v);return Math.sqrt(mean(v.map(x=>(x-m)**2)));};
export function report(count=200){
 const out=[];
 for(const strategy of strategies){
  const runs=Array.from({length:count},(_,i)=>simulate(i+1,strategy));
  const endings={};for(const r of runs)endings[r.ending]=(endings[r.ending]??0)+1;
  out.push({strategy,count,collapseRate:runs.filter(r=>r.collapsed).length/count,meanTurns:+mean(runs.map(r=>r.turns)).toFixed(2),endings,
   mean:{consent:+mean(runs.map(r=>r.consent)).toFixed(1),tension:+mean(runs.map(r=>r.tension)).toFixed(1),debt:+mean(runs.map(r=>r.debt)).toFixed(1),cash:+mean(runs.map(r=>r.cash)).toFixed(1),gapFood:+mean(runs.map(r=>r.gapFood)).toFixed(1),gapFront:+mean(runs.map(r=>r.gapFront)).toFixed(1),ordersUsed:+mean(runs.map(r=>r.orders)).toFixed(1)},
   sdByCause:{consent:+sd(runs.map(r=>r.consent)).toFixed(2),tension:+sd(runs.map(r=>r.tension)).toFixed(2)},
   distinctFinalStates:new Set(runs.map(r=>r.final)).size});
 }
 return out;
}
if(process.argv[1]?.endsWith('simulate-guerra.js')){
 const count=Number(process.argv.find(a=>/^\d+$/.test(a))??200);
 for(const row of report(count))console.log(JSON.stringify(row));
}
