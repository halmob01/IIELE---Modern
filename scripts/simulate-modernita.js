// Simulazione sul motore reale (games/modernita/campaign.js): nessun modello parallelo.
// Uso: node scripts/simulate-modernita.js [seed per strategia] [--json]    (oppure: npm run simulate -- 100)
// Le strategie sono bot: misurano la struttura del bilanciamento, non il divertimento.
import {start,current,available,preview,advance,ending,profile} from '../games/modernita/campaign.js';
import {catalogue} from '../games/modernita/economy.js';

export const strategies=['agrarian','artisan','mercantile','balanced','opportunist','random','idle'];
// 'builder' non fa parte di `strategies` (la tabella a 7 righe resta confrontabile): e' 'balanced' piu' un piano di costruzione scelto
// (la catena che porta al fondaco portuale: mercato, magazzino, scuola per le conoscenze) e le compagnie a distanza appena il porto e' attivo.
export const builderPlan=[{project:'market',from:0},{project:'warehouse',from:3},{project:'school',from:3},{project:'port',from:10},{project:'hospital',from:3}];
const hash=(a,b)=>(Math.imul(a+1,2654435761)^Math.imul(b+7,40503))>>>0;

const plan_bonus=12; // preferenza coerente per il proprio piano di lavoro (botteghe-prime, commercio-primo)
function score(strategy,r,seed,ids,turnIndex,decision){
 const x=r.state,g=r.gaps;
 switch(strategy){
  case 'agrarian':return x.stocks.food*.3-g.food*4-g.goods*3+x.consent*.3-x.tension*.3-x.debt*.1+x.workforce*.2;
  case 'artisan':return (ids.includes('workshop-first')?plan_bonus:0)+Math.min(x.stocks.food,60)*.3+x.stocks.goods*.5+x.stocks.cash*.1+r.trade.sold*.5+x.knowledge*.5-g.food*3-g.goods*2-x.tension*.4-x.debt*.2+x.workforce*.2;
  case 'mercantile':return (ids.includes('trade-first')?plan_bonus:0)+Math.min(x.stocks.food,60)*.3+r.trade.sold*1.5+x.stocks.cash*.15-x.debt*.3-g.food*4-g.goods*3-x.tension*.8+x.consent*.3+x.workforce*.2;
  case 'balanced':case 'builder':return x.consent-x.tension-g.food*3-g.goods*2-x.debt*.3+x.stocks.cash*.1+Math.min(x.stocks.food,60)*.3+x.workforce*.2;
  case 'opportunist':return x.stocks.cash*.5+x.consent-x.debt*.1; // massimizza il breve periodo, ignora tensione e carenze
  default:return hash(seed*31+turnIndex,ids.join('').length*17+(decision?.length??0)+ids[0].charCodeAt(0)*13+ids[1].charCodeAt(0))%997;
 }
}

// Citta' con scuola e tipografia gia' costruite: serve a misurare le scelte che passano per la stampa.
export const withPress=e=>{e.projects.built={school:3,press:3};e.press="free";e.knowledge=0;};

// Sceglie la mossa del bot per il turno corrente. `forced`: {indice del turno: id dell'opzione del dilemma}.
export function choose(s,strategy,seed,forced={},plan=null){
 const turn=current(s),opts=forced[s.index]?[forced[s.index]]:turn.dilemma?.options.map(o=>o.id)??[null],a=available(s),e=s.economy,cash=e.stocks.cash;
 let chosen=null;
 // `plan`: [{project, from}] (un solo oggetto vale come lista di uno). Dal turno `from` il bot include l'ordine di costruzione del primo
 // progetto ancora da fare, se disponibile e se il cantiere e' libero; l'altro ordine della coppia lo sceglie la strategia.
 // Isola l'effetto di un edificio dal resto del comportamento. Se la tesoreria non basta il bot si indebita (prestito di 20 nello stesso turno).
 const queue=plan?[].concat(plan):strategy==='builder'?builderPlan:strategy==='mercantile'?[{project:'market',from:0}]:strategy==='artisan'?[{project:'market',from:0},{project:'school',from:3}]:[]; // chi commercia costruisce il mercato; l'artigiano anche la scuola
 const next=!e.projects.site?queue.find(q=>!Object.hasOwn(e.projects.built,q.project)&&s.index>=q.from&&a.some(x=>x.id==='build-'+q.project)):null;
 const needLoan=next&&cash<catalogue[next.project].cost,loanOk=a.some(x=>x.id==='loan')&&cash+20>=(next?catalogue[next.project].cost:0);
 const buildId=next&&(!needLoan||loanOk)?'build-'+next.project:null;
 // Le compagnie a distanza: appena il fondaco e' attivo il bot le avvia ogni turno in cui la tesoreria lo permette (l'esito e' incerto).
 const ventureId=strategy==='builder'&&!buildId&&a.some(x=>x.id==='venture')?'venture':null;
 if(strategy==='idle'){
  // Inattivo: prima combinazione legale, mai ottimizzata.
  for(let i=0;i<a.length&&!chosen;i++)for(let j=i+1;j<a.length&&!chosen;j++)for(const d of opts){try{preview(s,[a[i].id,a[j].id],d);chosen={ids:[a[i].id,a[j].id],decision:d};break;}catch{}}
 }else{
  let best=-Infinity;
  const keys=a.map(x=>Object.keys(x.policy)[0]);
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(const decision of opts){
   if(keys[i]===keys[j])continue; // ordini in conflitto: nessuna anteprima (evita l'eccezione)
   if(buildId&&a[i].id!==buildId&&a[j].id!==buildId)continue;
   if(buildId&&needLoan&&a[i].id!=='loan'&&a[j].id!=='loan')continue;
   if(ventureId&&a[i].id!==ventureId&&a[j].id!==ventureId)continue;
   const ids=[a[i].id,a[j].id];
   try{const p=preview(s,ids,decision),v=score(strategy,p.result,seed,ids,s.index,decision);if(v>best){best=v;chosen={ids,decision};}}catch{}
  }
 }
 if(!chosen)throw Error('deadlock seed '+seed+' turn '+s.index);
 return chosen;
}
// `setup(economy)`: modifica lo stato iniziale per misurare scenari (ad esempio una citta' con scuola e tipografia).
export function simulate(seed,strategy,forced={},setup=null,plan=null){
 let s=start(seed);if(setup)setup(s.economy);
 while(current(s)){const c=choose(s,strategy,seed,forced,plan);s=advance(s,c.ids,c.decision);}
 const gaps=k=>s.history.reduce((t,h)=>t+h.gaps[k],0),e=s.economy,late=s.history.filter(h=>h.index>=14),lateMean=k=>late.reduce((t,h)=>t+h.after[k],0)/Math.max(1,late.length);
 return {seed,strategy,turns:s.index,collapsed:s.collapsed,ending:ending(s),profile:profile(s),consent:e.consent,tension:e.tension,debt:e.debt,cash:e.stocks.cash,workforce:e.workforce,knowledge:e.knowledge,workforceLate:lateMean('workforce'),knowledgeLate:lateMean('knowledge'),gapFood:gaps('food'),gapGoods:gaps('goods'),orders:new Set(s.history.flatMap(h=>h.ids)).size,built:Object.keys(e.projects.built),ventures:s.history.filter(h=>h.ids.includes('venture')).length,negotiateTurns:s.history.filter(h=>h.ids.includes('negotiate')).length,final:JSON.stringify([e.consent,e.tension,e.debt,e.stocks.food])};
}

const mean=v=>v.reduce((a,b)=>a+b,0)/v.length;
// Misura del ritorno di un edificio: stesso bot, stessi semi, con e senza il progetto (A/B). `outcome` e' un indice sintetico di fine partita
// (consenso, tensione, debito, carenze, tesoreria): non e' un punteggio del gioco, serve solo a confrontare due bracci.
export const outcome=r=>r.consent-r.tension-r.debt*.3-(r.gapFood+r.gapGoods)*.3+r.cash*.1;
// Prerequisiti gia' costruiti in entrambi i bracci, cosi' l'A/B isola l'effetto del solo edificio; `from`: primo turno in cui il progetto e' disponibile.
export const projectArms={
 market:{from:0},warehouse:{from:3},hospital:{from:3},school:{from:3},offices:{from:10},
 bank:{from:6,built:{market:3}},press:{from:6,built:{school:3}},port:{from:10,built:{market:3,warehouse:3,school:3},knowledge:20}
};
const armKey=p=>JSON.stringify([projectArms[p].built??{},projectArms[p].knowledge??null]);
const armSetup=p=>e=>{e.projects.built={...(projectArms[p].built??{})};if(projectArms[p].knowledge!==undefined)e.knowledge=projectArms[p].knowledge;};
// Guadagno medio (outcome con progetto meno senza) per ogni progetto; `late`: anche costruendo dal turno `lateFrom` (troppo tardi per ripagare).
export function projectGains(projects,bots,count,{late=[],lateFrom=15}={}){
 const base={},out={};
 for(const p of projects){
  const gains=[],lates=[];
  for(const bot of bots){
   const run=(plan,key)=>{const k=bot+key;return base[k]??=mean(Array.from({length:count},(_,i)=>outcome(simulate(i+1,bot,{},armSetup(p),plan))));};
   const no=run([],armKey(p)),yes=mean(Array.from({length:count},(_,i)=>outcome(simulate(i+1,bot,{},armSetup(p),{project:p,from:projectArms[p].from}))));
   gains.push(yes-no);
   if(late.includes(p))lates.push(mean(Array.from({length:count},(_,i)=>outcome(simulate(i+1,bot,{},armSetup(p),{project:p,from:lateFrom}))))-no);
  }
  out[p]={gain:mean(gains),late:lates.length?mean(lates):null,byBot:gains};
 }
 return out;
}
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
