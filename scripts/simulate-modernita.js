// Simulazione sul motore reale (games/modernita/campaign.js): nessun modello parallelo.
// Uso: node scripts/simulate-modernita.js [seed per strategia] [--json]    (oppure: npm run simulate -- 100)
// Le strategie sono bot: misurano la struttura del bilanciamento, non il divertimento.
import {start,current,available,preview,advance,ending,profile} from '../games/modernita/campaign.js';

export const strategies=['agrarian','artisan','mercantile','balanced','opportunist','random','idle'];
const hash=(a,b)=>(Math.imul(a+1,2654435761)^Math.imul(b+7,40503))>>>0;

function score(strategy,r,seed,ids,turnIndex,decision){
 const x=r.state,g=r.gaps;
 switch(strategy){
  case 'agrarian':return x.stocks.food*.3-g.food*4-g.goods*3+x.consent*.3-x.tension*.3-x.debt*.1+x.workforce*.2;
  case 'artisan':return Math.min(x.stocks.food,60)*.3+x.stocks.goods*.5+x.knowledge*.5-g.food*3-g.goods*2-x.tension*.2-x.debt*.2+x.workforce*.2;
  case 'mercantile':return Math.min(x.stocks.food,60)*.3+r.trade.sold*1.5+x.stocks.cash*.3-x.debt*.3-g.food*4-g.goods*2-x.tension*.8+x.consent*.3+x.workforce*.2;
  case 'balanced':return x.consent-x.tension-g.food*3-g.goods*2-x.debt*.3+x.stocks.cash*.1+Math.min(x.stocks.food,60)*.3+x.workforce*.2;
  case 'opportunist':return x.stocks.cash*.5+x.consent-x.debt*.1; // massimizza il breve periodo, ignora tensione e carenze
  default:return hash(seed*31+turnIndex,ids.join('').length*17+(decision?.length??0)+ids[0].charCodeAt(0)*13+ids[1].charCodeAt(0))%997;
 }
}

// Citta' con scuola e tipografia gia' costruite: serve a misurare le scelte che passano per la stampa.
export const withPress=e=>{e.projects.built={school:3,press:3};e.press="free";e.knowledge=0;};

// Sceglie la mossa del bot per il turno corrente. `forced`: {indice del turno: id dell'opzione del dilemma}.
export function choose(s,strategy,seed,forced={}){
 const turn=current(s),opts=forced[s.index]?[forced[s.index]]:turn.dilemma?.options.map(o=>o.id)??[null],a=available(s);
 let chosen=null;
 if(strategy==='idle'){
  // Inattivo: prima combinazione legale, mai ottimizzata.
  for(let i=0;i<a.length&&!chosen;i++)for(let j=i+1;j<a.length&&!chosen;j++)for(const d of opts){try{preview(s,[a[i].id,a[j].id],d);chosen={ids:[a[i].id,a[j].id],decision:d};break;}catch{}}
 }else{
  let best=-Infinity;
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(const decision of opts){
   const ids=[a[i].id,a[j].id];
   try{const p=preview(s,ids,decision),v=score(strategy,p.result,seed,ids,s.index,decision);if(v>best){best=v;chosen={ids,decision};}}catch{}
  }
 }
 if(!chosen)throw Error('deadlock seed '+seed+' turn '+s.index);
 return chosen;
}
// `setup(economy)`: modifica lo stato iniziale per misurare scenari (ad esempio una citta' con scuola e tipografia).
export function simulate(seed,strategy,forced={},setup=null){
 let s=start(seed);if(setup)setup(s.economy);
 while(current(s)){const c=choose(s,strategy,seed,forced);s=advance(s,c.ids,c.decision);}
 const gaps=k=>s.history.reduce((t,h)=>t+h.gaps[k],0),e=s.economy,late=s.history.filter(h=>h.index>=14),lateMean=k=>late.reduce((t,h)=>t+h.after[k],0)/Math.max(1,late.length);
 return {seed,strategy,turns:s.index,collapsed:s.collapsed,ending:ending(s),profile:profile(s),consent:e.consent,tension:e.tension,debt:e.debt,cash:e.stocks.cash,workforce:e.workforce,knowledge:e.knowledge,workforceLate:lateMean('workforce'),knowledgeLate:lateMean('knowledge'),gapFood:gaps('food'),gapGoods:gaps('goods'),orders:new Set(s.history.flatMap(h=>h.ids)).size,final:JSON.stringify([e.consent,e.tension,e.debt,e.stocks.food])};
}

const mean=v=>v.reduce((a,b)=>a+b,0)/v.length;
const sd=v=>{const m=mean(v);return Math.sqrt(mean(v.map(x=>(x-m)**2)));};
const tally=(runs,k)=>{const o={};for(const r of runs)o[r[k]]=(o[r[k]]??0)+1;return o;};
export function report(count=200){
 const out=[];
 for(const strategy of strategies){
  const runs=Array.from({length:count},(_,i)=>simulate(i+1,strategy));
  const m=k=>+mean(runs.map(r=>r[k])).toFixed(1);
  out.push({strategy,count,collapseRate:runs.filter(r=>r.collapsed).length/count,meanTurns:+mean(runs.map(r=>r.turns)).toFixed(2),endings:tally(runs,'ending'),profiles:tally(runs,'profile'),
   mean:{consent:m('consent'),tension:m('tension'),debt:m('debt'),cash:m('cash'),workforce:m('workforce'),knowledge:m('knowledge'),gapFood:m('gapFood'),gapGoods:m('gapGoods'),ordersUsed:m('orders')},
   sdByCause:{consent:+sd(runs.map(r=>r.consent)).toFixed(2),tension:+sd(runs.map(r=>r.tension)).toFixed(2)},
   distinctFinalStates:new Set(runs.map(r=>r.final)).size});
 }
 return out;
}
if(process.argv[1]?.endsWith('simulate-modernita.js')){
 const count=Number(process.argv.find(a=>/^\d+$/.test(a))??200);
 for(const row of report(count))console.log(JSON.stringify(row));
}
