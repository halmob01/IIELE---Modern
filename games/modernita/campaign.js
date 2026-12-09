// Campagna 1355-1590: calendario, ordini, dilemmi, crisi, collasso, finali e profilo.
// Coefficienti ipotetici di simulazione, non dati storici. Stesso contratto di games/guerra-totale/campaign.js.
import {initial,cycle,catalogue,params} from './economy.js';
import {canStart} from '../../src/economy/projects.js';
import {pick} from '../../src/economy/event-deck.js';

// [id, anni dei turni, domanda esterna di base, turni con epidemia (indice locale)]
// Le epidemie sono ricorrenze della peste e restano didascaliche: non hanno date esatte per tutte le citta'.
export const levels=[
 ['recovery',[1355,1365,1385],6,[1]],
 ['towns',[1400,1420,1440],10,[0]],
 ['credit',[1455,1465,1475,1485],14,[]],
 ['oceans',[1495,1505,1512,1518],18,[]],
 ['reform',[1522,1530,1540,1547],16,[]],
 ['state',[1560,1590],14,[]]
];
export const calendar=levels.flatMap(([id,years,externalDemand,epidemics],level)=>years.map((year,i)=>({id,year,level,externalDemand,epidemic:epidemics.includes(i),season:i+1}))).map((t,i)=>({...t,index:i,news:'news.'+i}));

const work=(farm,workshops,trade,construction)=>({work:{farm,workshops,trade,construction}});
// `needs` e' una condizione aggiuntiva su (economia, livello); canStart e' gestito a parte per gli ordini `project`.
const built=(e,id)=>(e.projects.built[id]??0)>0;
export const actions=[
 {id:'farm-first',min:0,policy:work(42,12,12,6)},
 {id:'workshop-first',min:0,policy:work(26,24,12,6)},
 {id:'trade-first',min:0,policy:work(28,12,24,6)},
 {id:'balanced',min:0,policy:work(30,16,14,6)},
 {id:'loan',min:0,policy:{borrow:20},when:e=>e.debt<100},
 {id:'tax',min:0,policy:{tax:8}},
 {id:'relief',min:0,policy:{relief:8},when:e=>e.stocks.cash>=8},
 {id:'negotiate',min:0,policy:{negotiate:true},when:e=>e.stocks.cash>=4+(e.negotiated??0)},
 {id:'repay',min:1,policy:{repay:true},when:e=>e.debt>0&&e.stocks.cash>=8},
 {id:'maintenance',min:0,policy:{maintenance:true},when:e=>e.stocks.cash>=6},
 {id:'build-market',min:0,policy:{project:'market'}},
 {id:'build-warehouse',min:1,policy:{project:'warehouse'}},
 {id:'build-hospital',min:1,policy:{project:'hospital'}},
 {id:'annona',min:1,policy:{annona:true},when:e=>e.stocks.cash>=9},
 {id:'import-food',min:1,policy:{importFood:true},when:e=>built(e,'market')},
 {id:'home-market',min:1,policy:{exportShare:15}},
 {id:'export',min:1,policy:{exportShare:60}},
 {id:'build-school',min:1,policy:{project:'school'}},
 {id:'build-bank',min:2,policy:{project:'bank'}},
 {id:'build-press',min:2,policy:{project:'press'}},
 {id:'guild-protect',min:2,policy:{guild:'protect'},when:e=>e.guild!=='protect'},
 {id:'guild-open',min:2,policy:{guild:'open'},when:e=>e.guild!=='open'},
 {id:'patronage',min:2,policy:{patronage:true},when:e=>e.stocks.cash>=10},
 {id:'build-port',min:3,policy:{project:'port'},when:e=>e.knowledge>=15}, // cartografia
 {id:'venture',min:3,policy:{venture:true},when:e=>built(e,'port')&&e.stocks.cash>=15},
 {id:'mediate',min:4,policy:{mediate:true}},
 {id:'press-free',min:4,policy:{press:'free'},when:e=>e.press!=='none'&&e.press!=='free'},
 {id:'press-regulate',min:4,policy:{press:'regulate'},when:e=>e.press!=='none'&&e.press!=='regulate'},
 {id:'build-offices',min:3,policy:{project:'offices'}},
 {id:'services',min:5,policy:{services:true},when:e=>e.stocks.cash>=6}
];
// Raggruppamento per l'interfaccia (fase D). Un ordine puo' comparire in piu' settori.
export const sectors={
 farm:['farm-first','annona','import-food','build-warehouse'],
 workshops:['workshop-first','guild-protect','guild-open','home-market','export'],
 trade:['trade-first','build-market','build-port','venture','maintenance'],
 knowledge:['build-school','build-press','press-free','press-regulate','patronage'],
 city:['loan','tax','relief','negotiate','build-hospital','build-bank','build-offices','services','mediate','repay']
};

// Un'opzione puo' sovrascrivere un ordine dello stesso turno (ad esempio `workshops` sostituisce il piano di lavoro): e' voluto.
// `portless`: effetti alternativi se il porto non e' attivo.
export const dilemmas=[
 {index:0,id:'labor',options:[{id:'bound',labor:'bound'},{id:'bargain',labor:'bargain'},{id:'mobile',labor:'mobile'}]},
 {index:3,id:'guilds',options:[{id:'protect',guild:'protect'},{id:'open',guild:'open'}]},
 {index:7,id:'credit',options:[{id:'patronage',patronage:true},{id:'workshops',...work(22,26,12,6)}]},
 {index:11,id:'oceans',options:[{id:'invest',venture:true,portless:{regional:true,exportShare:60}},{id:'regional',regional:true}]},
 {index:14,id:'confessions',options:[{id:'mediate',mediate:true},{id:'uniformity',uniformity:true}]},
 {index:18,id:'fiscal',options:[{id:'reform',fiscal:'reform'},{id:'farmed',fiscal:'farmed'}]}
];

export const startPolicy=()=>({work:{farm:28,workshops:16,trade:16,construction:6},exportShare:30});
export function start(seed=1){
 if(!Number.isSafeInteger(seed))throw Error('invalid seed');
 return {version:1,game:'modernita',seed,index:0,economy:initial(),history:[],policy:startPolicy(),alarm:0,collapsed:false};
}

export const crises=[{id:'famine',when:s=>s.stocks.food<20},{id:'revolt',when:s=>s.tension>=55},{id:'credit',when:s=>s.debt>=80}];
// Hash a 32 bit (finalizzatore tipo murmur): semi consecutivi danno valori ben distribuiti.
function draw(seed,index){let x=(seed^Math.imul(index+1,2654435761))>>>0;x=Math.imul(x^x>>>16,2246822507);x=Math.imul(x^x>>>13,3266489909);x^=x>>>16;return (x>>>0)/4294967296;}
const over=s=>s.collapsed||s.index>=calendar.length;

export function current(s){
 if(over(s))return null;
 const t=calendar[s.index];
 return {...t,externalDemand:Math.round(t.externalDemand*(0.8+0.4*draw(s.seed^0xf00d,s.index))),dilemma:dilemmas.find(d=>d.index===s.index)??null,crisis:pick(crises,s.economy,draw(s.seed,s.index))?.id??null};
}
export function available(s){
 const t=current(s);if(!t)return [];
 const e=s.economy;
 return actions.filter(a=>a.min<=t.level&&(!a.policy.project||canStart(catalogue,e.projects,a.policy.project))&&(!a.when||a.when(e)));
}

function resolveDecision(s,t,decision){
 const option=t.dilemma?.options.find(o=>o.id===decision);
 if(t.dilemma&&!option)throw Error('dilemma decision required');
 if(!t.dilemma&&decision!==null)throw Error('unexpected dilemma');
 const {id:ignored,portless,...effects}=option??{};
 return {effects:portless&&!built(s.economy,'port')?portless:effects};
}
const harvestFor=(s,t)=>Math.round((65+Math.floor(draw(s.seed^0x51f15e,s.index)*61))*(t.crisis==='famine'?.9:1));
const ventureReturnFor=s=>20+Math.floor(draw(s.seed^0x0cea,s.index)*161); // 20-180 (media 100: nessun vantaggio atteso), ignoto al giocatore
function contextFor(s,t){
 return {externalDemand:t.externalDemand,harvestPercent:harvestFor(s,t),level:t.level,epidemic:t.epidemic,famine:t.crisis==='famine',revolt:t.crisis==='revolt',creditCrisis:t.crisis==='credit',ventureReturn:ventureReturnFor(s)};
}

// Allarme di carestia prima del collasso: 'low' sotto 35 di scorta (15 sopra la soglia della crisi `famine`), 'critical' sotto 20.
export const foodWarning=food=>food<20?'critical':food<35?'low':null;

// Cio' che il giocatore puo' sapere prima di decidere: domanda del turno, fabbisogni e un'indicazione qualitativa del raccolto.
export function outlook(s){
 const t=current(s);if(!t)return null;
 const h=harvestFor(s,t),w=s.economy.workforce;
 return {externalDemand:t.externalDemand,foodNeed:Math.ceil(w*params.foodPer100/100),goodsNeed:Math.ceil(w*params.goodsPer100/100),harvest:h<80?'poor':h<105?'fair':'good',epidemic:t.epidemic,ventureRisk:'high',foodWarning:foodWarning(s.economy.stocks.food)};
}

export function preview(s,ids,decision=null){
 const t=current(s);
 if(!t||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2)throw Error('two distinct orders required');
 const open=available(s),choices=ids.map(id=>open.find(a=>a.id===id));
 if(choices.some(a=>!a))throw Error('unavailable order');
 const keys=choices.map(a=>Object.keys(a.policy)[0]);
 if(keys[0]===keys[1])throw Error('conflicting orders');
 const {effects}=resolveDecision(s,t,decision);
 const policy={...s.policy,...choices[0].policy,...choices[1].policy,...effects};
 const result=cycle(s.economy,policy,contextFor(s,t));
 return {result,policy:{work:policy.work,exportShare:policy.exportShare},turn:t,ids:[...ids],decision};
}

// Effetto di un solo ordine rispetto a non darlo: serve a mostrare i costi prima della scelta.
export function previewOrder(s,id,decision=null){
 const t=current(s),a=available(s).find(x=>x.id===id);
 if(!t||!a)return null;
 try{
  const {effects}=resolveDecision(s,t,t.dilemma?decision??t.dilemma.options[0].id:null);
  const ctx=contextFor(s,t);
  const base=cycle(s.economy,{...s.policy,...(decision===null?{}:effects)},ctx);
  const next=cycle(s.economy,{...s.policy,...(decision===null?{}:effects),...a.policy},ctx);
  const pick=r=>({food:r.state.stocks.food,goods:r.state.stocks.goods,trade:r.state.stocks.trade,cash:r.state.stocks.cash,consent:r.state.consent,tension:r.state.tension});
  const b=pick(base),n=pick(next);
  return Object.fromEntries(Object.keys(b).map(k=>[k,n[k]-b[k]]));
 }catch{return null;}
}

// Obiettivi di capitolo: misurabili, verificati all'ultimo turno di ogni livello. Chi li raggiunge guadagna fiducia (+3 consenso).
export const objectives={
 recovery:(e)=>e.workforce>=80,
 towns:(e,h)=>h.filter(x=>x.gaps.goods===0).length>=2,
 credit:(e)=>e.debt<50&&e.knowledge>=15,
 oceans:(e)=>e.tension<55,
 reform:(e)=>e.tension<60&&e.consent>=40,
 state:(e)=>e.debt<60&&e.consent>=45
};
export const chapterReward=3;
const stress=(e,g)=>e.tension>=85||e.consent<=10||(e.stocks.food===0&&g.food>=12)||e.workforce<50;
export function advance(s,ids,decision=null){
 const p=preview(s,ids,decision),e=p.result.state;
 const stressed=stress(e,p.result.gaps),alarm=stressed?s.alarm+1:Math.max(0,s.alarm-1);
 const entry={index:s.index,ids:p.ids,decision:p.decision,crisis:p.turn.crisis,gaps:p.result.gaps,ledger:p.result.ledger,allocation:p.result.allocation,trade:p.result.trade,population:p.result.population,after:{consent:e.consent,tension:e.tension,debt:e.debt,food:e.stocks.food,goods:e.stocks.goods,trade:e.stocks.trade,cash:e.stocks.cash,workforce:e.workforce,knowledge:e.knowledge},unpaid:p.result.unpaid,consentChange:p.result.consentChange};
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

// Finali qualitativi: descrivono la traiettoria della societa', non un voto morale.
export function ending(s){
 const e=s.economy;
 if(s.collapsed)return 'collapse';
 if(e.tension>=65)return 'conflict';
 if(e.debt>=70)return 'debt';
 if(e.consent>=55&&e.tension<40)return 'resilient';
 return 'strained';
}
// Profilo produttivo: indipendente dal finale e senza giudizio di valore.
export const profileThresholds={agrarian:.55,other:.35};
export function profile(s){
 const t={farm:0,workshops:0,trade:0};
 for(const h of s.history)for(const k of Object.keys(t))t[k]+=h.allocation?.[k]??0;
 const total=t.farm+t.workshops+t.trade;
 if(!total)return 'mixed';
 if(t.farm/total>=profileThresholds.agrarian)return 'agrarian';
 const [k,v]=t.workshops>=t.trade?['workshops',t.workshops]:['trade',t.trade];
 return v/total>=profileThresholds.other?(k==='workshops'?'artisan':'mercantile'):'mixed';
}
export function facts(s){
 const h=s.history,count=f=>h.filter(f).length;
 const used={};for(const x of h)for(const id of x.ids)used[id]=(used[id]??0)+1;
 const i0=initial(),e=s.economy;
 return {
  foodShortTurns:count(x=>x.gaps.food>0),goodsShortTurns:count(x=>x.gaps.goods>0),
  peakTension:Math.max(0,...h.map(x=>x.after.tension)),lowestConsent:Math.min(100,...h.map(x=>x.after.consent)),
  finalDebt:e.debt,built:Object.keys(e.projects.built),regimes:{labor:e.labor,guild:e.guild,press:e.press,fiscal:e.fiscal},
  topOrders:Object.entries(used).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3).map(([id])=>id),
  chapters:h.filter(x=>x.chapter).map(x=>x.chapter),
  exportedTotal:h.reduce((a,x)=>a+x.trade.sold,0),
  workforce:{initial:i0.workforce,final:e.workforce},knowledge:{initial:i0.knowledge,final:e.knowledge},
  series:h.map(x=>({consent:x.after.consent,tension:x.after.tension,food:x.after.food,workforce:x.after.workforce}))
 };
}
export function summary(s){return {finished:over(s),collapsed:s.collapsed,ending:ending(s),profile:profile(s),turns:s.index,initial:initial(),final:s.economy,history:s.history,facts:facts(s)};}
