/* La città moderna — campagna di 30 turni in 5 capitoli da 6 (1450–1648), sul modello di Anno Mille e Guerra totale:
 * notizia e decisione, due ordini, anteprima esatta, resoconto, obiettivo di capitolo, allarme a tre turni, finali descrittivi.
 * Da Guerra totale (games/guerra-totale/campaign.js, regole 2): imprevisti simulati estratti dal seme nei turni senza decisione
 * storica e "abitudine" (alcuni ordini ripetuti due turni di fila rendono meno). */
(function(root,factory){const E=typeof module==='object'&&module.exports?require('./economia.js'):root.ModernaEconomia;const api=factory(E);if(typeof module==='object'&&module.exports)module.exports=api;else root.ModernaCampagna=api;})(globalThis,function(E){
'use strict';

// [capitolo, anni dei sei turni]
const levels=[
 ['press',[1450,1457,1464,1471,1478,1485]],
 ['world',[1492,1498,1504,1510,1516,1522]],
 ['reform',[1527,1533,1540,1546,1552,1559]],
 ['market',[1566,1573,1580,1587,1594,1600]],
 ['state',[1608,1616,1624,1632,1640,1648]]
];
const calendar=levels.flatMap(([id,years],level)=>years.map((year,i)=>({id,year,level,step:i}))).map((t,index)=>({...t,index}));
const TOTAL=calendar.length;

// Ordini: key = gruppo; due ordini dello stesso gruppo non si possono dare insieme.
const orders=[
 {id:'sell',key:'grain',min:0,policy:{grain:'sell'}},
 {id:'buy',key:'grain',min:0,policy:{grain:'buy'}},
 {id:'share',key:'grain',min:0,policy:{grain:'share'}},
 {id:'feast',key:'community',min:0,policy:{community:'feast'}},
 {id:'corvee',key:'community',min:0,policy:{community:'corvee'}},
 {id:'tax',key:'community',min:1,policy:{community:'tax'}},
 {id:'guard',key:'community',min:1,policy:{community:'guard'}},
 {id:'gift',key:'lord',min:0,policy:{lord:'gift'}},
 {id:'plead',key:'lord',min:0,policy:{lord:'plead'}},
 {id:'artisans',key:'work',min:0,policy:{work:'artisans'}},
 {id:'merchants',key:'work',min:1,policy:{work:'merchants'}},
 {id:'fields',key:'work',min:0,policy:{work:'fields'}},
 {id:'print',key:'knowledge',min:0,policy:{knowledge:'print'}},
 {id:'teach',key:'knowledge',min:0,policy:{knowledge:'teach'}},
 ...Object.keys(E.catalogue).map(id=>({id:'build-'+id,key:'project',min:E.catalogue[id].min,policy:{project:id}}))
];
// Ordini che rendono meno se ripetuti nel turno successivo (abitudine, da Guerra totale).
const habitual=['feast','share','tax'];
// Luogo della mappa a cui appartiene ogni ordine: toccando un luogo si vedono i suoi ordini.
const places={
 countryside:['canals','reclaim','maize','fields','share'],
 port:['port','warehouse','shipyard','merchants','sell','buy'],
 palace:['gift','plead','guard','corvee','tax','bastions','offices','capital'],
 workshops:['artisans','manufacture','bank','exchange','housing','housing2','tax'],
 press:['press','school','university','academy','print','teach'],
 square:['feast','square','hospital','share']
};
function placeOf(orderId){const id=orderId.replace(/^build-/,'');return Object.keys(places).filter(p=>places[p].includes(id));}

// Decisioni storiche nei turni 1, 3 e 5 di ogni capitolo (indici pari). Contesto storico reale, effetti ipotetici.
const dilemmas={
 0:{id:'printer',options:[{id:'welcome',knowledge:4,coins:-2},{id:'copyists',trust:2}]},
 2:{id:'patron',options:[{id:'commission',coins:-4,trust:4,knowledge:1},{id:'save'}]},
 4:{id:'vernacular',options:[{id:'yes',knowledge:4,trust:-2},{id:'latin',trust:1}]},
 6:{id:'voyage',options:[{id:'fund',coins:-5,merchants:2,knowledge:2},{id:'no'}]},
 8:{id:'army',options:[{id:'pay',coins:-6,trust:2},{id:'open',grain:-8,trust:-3}]},
 10:{id:'spices',options:[{id:'adapt',coins:-4,merchants:2},{id:'old',tradeMult:.7}]},
 12:{id:'preachers',options:[{id:'tolerate',knowledge:3,trust:-4},{id:'expel',trust:2,knowledge:-2,people:-3}]},
 14:{id:'pamphlets',options:[{id:'free',knowledge:4,trust:-3},{id:'control',trust:2,knowledge:-2}]},
 16:{id:'index',options:[{id:'obey',knowledge:-5,trust:2},{id:'protect',knowledge:2,trust:-3,coins:-2}]},
 18:{id:'credit',options:[{id:'allow',coins:6,trust:-3},{id:'ban',trust:2,tradeMult:.8}]},
 20:{id:'company',options:[{id:'invest',coins:-6,merchants:3},{id:'no'}]},
 22:{id:'prices',options:[{id:'calmiere',coins:-5,trust:4},{id:'free',coins:2,trust:-4}]},
 24:{id:'capital',options:[{id:'accept',coins:-20,capital:true,trust:6},{id:'subject',trust:-4}]},
 26:{id:'scientist',options:[{id:'protect',knowledge:6,trust:-3},{id:'denounce',knowledge:-4,trust:1}]},
 28:{id:'welfare',options:[{id:'city',coins:-4,trust:3,knowledge:2},{id:'church',trust:1}]}
};
// Imprevisti simulati (non fatti documentati): nei turni dispari dal secondo capitolo, estratti dal seme fra quelli non ancora usciti.
// [id, primo capitolo, ultimo capitolo, condizione, opzione A, opzione B]
const ev=(id,from,to,when,a,b)=>({id,kind:'event',from,to,when,options:[{id:a[0],...a[1]},{id:b[0],...b[1]}]});
const events=[
 ev('flood',1,4,null,['repair',{coins:-4}],['endure',{grain:-8}]),
 ev('goodyear',1,4,null,['store',{grain:8}],['sell',{coins:5}]),
 ev('fire',1,4,null,['rebuild',{coins:-5}],['leave',{artisans:-2,trust:-1}]),
 ev('refugees',1,4,null,['welcome',{people:4,grain:-6}],['away',{trust:-2}]),
 ev('pirates',1,3,null,['escort',{coins:-4}],['risk',{tradeMult:.6}]),
 ev('humanist',1,4,null,['host',{coins:-3,knowledge:3}],['no',{}]),
 ev('contraband',1,4,null,['tolerate',{coins:4,trust:-2}],['punish',{trust:1}]),
 ev('plague',2,4,null,['quarantine',{tradeMult:0,people:-2}],['open',{people:-6,trust:-3}]),
 ev('riot',2,4,e=>e.grain<e.people,['bread',{coins:-4,trust:3}],['guards',{trust:-4}]),
 ev('printers',2,4,e=>Boolean(e.built.press),['raise',{coins:-3,trust:2}],['refuse',{knowledge:-2,trust:-2}]),
 ev('silver',3,4,null,['spend',{coins:5,trust:-2}],['save',{grain:-3}]),
 ev('recruits',3,4,null,['men',{people:-4,coins:3}],['pay',{coins:-5}]),
 ev('comet',3,4,null,['observe',{coins:-2,knowledge:2}],['pray',{trust:2,knowledge:-1}])
];

// Estrazione deterministica (stessa partita = stessi imprevisti): hash a 32 bit, come in Guerra totale e Anno Mille.
function draw(seed,index,salt=0){let x=(seed^Math.imul(index+1+salt*977,2654435761))>>>0;x=Math.imul(x^x>>>16,2246822507);x=Math.imul(x^x>>>13,3266489909);x^=x>>>16;return (x>>>0)/4294967296;}

function start(seed=1){
 if(!Number.isSafeInteger(seed))throw Error('invalid seed');
 return {version:1,seed,index:0,economy:E.initial(),history:[],alarm:0,collapsed:false};
}
const over=s=>s.collapsed||s.index>=TOTAL;
// Un costo in ducati richiede di avere i ducati: si calcola dall'opzione.
const needOf=o=>o.coins<0?-o.coins:0;
function withNeeds(d){return {...d,options:d.options.map(o=>({...o,needCoins:needOf(o)}))};}

function current(s){
 if(over(s))return null;
 const t=calendar[s.index];
 const w=draw(s.seed,s.index);
 // Il primo turno ha sempre un'annata normale: si impara senza sfortuna.
 const weather=s.index===0?'fair':w<.25?'poor':w<.75?'fair':'good';
 const sack=t.level>=1&&!s.economy.built.bastions&&draw(s.seed,s.index,7)<.2;
 let dilemma=dilemmas[s.index]?{...withNeeds(dilemmas[s.index]),kind:'history'}:null;
 if(!dilemma&&t.level>=1){
  const used=new Set(s.history.map(h=>h.event).filter(Boolean));
  const pool=events.filter(e=>!used.has(e.id)&&t.level>=e.from&&t.level<=e.to&&(!e.when||e.when(s.economy)));
  if(pool.length)dilemma=withNeeds(pool[Math.floor(draw(s.seed^0xe7e47,s.index)*pool.length)]);
 }
 return {...t,weather,sack,dilemma};
}

function optionAllowed(s,o){return !o.needCoins||s.economy.coins>=o.needCoins;}
// Ordine già dato il turno precedente e soggetto ad abitudine: effetto ridotto.
function repeated(s,id){const prev=s.history.at(-1);return habitual.includes(id)&&Boolean(prev?.ids.includes(id));}

// Ordini visibili in questo turno, con il motivo se non si possono dare.
function choices(s,decision=null){
 const t=current(s);if(!t)return [];
 const fx=t.dilemma?.options.find(o=>o.id===decision)??{};
 // I costi si valutano dopo la decisione del turno (che può togliere o dare ducati).
 const e={...s.economy,coins:Math.max(0,s.economy.coins+(fx.coins??0)),grain:Math.max(0,s.economy.grain+(fx.grain??0)),
  merchants:Math.max(0,s.economy.merchants+(fx.merchants??0)),artisans:Math.max(0,s.economy.artisans+(fx.artisans??0)),capital:s.economy.capital||Boolean(fx.capital)};
 return orders.filter(o=>o.min<=t.level).map(o=>{
  let why=null;
  if(o.policy.project){const c=E.canBuild(e,o.policy.project,t.level);if(!c.ok)why=c.why;}
  if(o.id==='artisans'&&e.artisans>=E.artisanCap(e))why=e.built.manufacture?'full':'needManufacture';
  if(o.id==='merchants'&&!e.built.port)why='needPort';
  else if(o.id==='merchants'&&e.merchants>=E.merchantCap(e))why='full';
  if(o.id==='fields'&&!e.artisans&&!e.merchants)why='nobody';
  if(o.id==='feast'&&e.coins<E.params.feast.coins)why='cost';
  if(o.id==='teach'&&!e.built.school)why='needSchool';
  else if(o.id==='teach'&&e.coins<E.params.teach.coins)why='cost';
  if(o.id==='print'&&!e.built.press)why='needPress';
  if(o.id==='gift'&&(e.coins<E.params.gift.coins||e.capital))why=e.capital?'capital':'cost';
  if(o.id==='plead'&&(t.weather!=='poor'||e.capital))why=e.capital?'capital':'notPoor';
  const cost=o.policy.project?E.catalogue[o.policy.project].cost:o.id==='feast'?E.params.feast.coins:o.id==='gift'?E.params.gift.coins:o.id==='teach'?E.params.teach.coins:0;
  return {...o,why,cost,repeated:repeated(s,o.id)};
 }).filter(o=>o.why!=='done'&&o.why!=='later');
}
const available=(s,decision=null)=>choices(s,decision).filter(o=>!o.why);

function effectsFor(t,decision){
 const d=t.dilemma;
 if(d&&decision===null)throw Error('decision required');
 if(!d&&decision!==null)throw Error('unexpected decision');
 if(!d)return {};
 const o=d.options.find(x=>x.id===decision);if(!o)throw Error('unknown option');
 const {id,needCoins,...fx}=o;return fx;
}
function context(s,t,decision,ids=[]){return {weather:t.weather,sack:t.sack,level:t.level,effects:effectsFor(t,decision),habit:ids.filter(id=>repeated(s,id))};}
function policyFor(s,ids,decision=null){
 if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2)throw Error('two distinct orders required');
 const list=available(s,decision);const chosen=ids.map(id=>list.find(o=>o.id===id));
 if(chosen.some(o=>!o))throw Error('unavailable order');
 if(chosen[0].key===chosen[1].key)throw Error('conflicting orders');
 return Object.assign({},chosen[0].policy,chosen[1].policy);
}

function preview(s,ids,decision=null){
 const t=current(s);if(!t)throw Error('campaign over');
 const d=t.dilemma?.options.find(o=>o.id===decision);
 if(d&&!optionAllowed(s,d))throw Error('option unaffordable');
 const result=E.cycle(s.economy,policyFor(s,ids,decision),context(s,t,decision,ids));
 return {result,turn:t,ids:[...ids],decision};
}
const snapshot=e=>({grain:e.grain,coins:e.coins,people:e.people,trust:e.trust,knowledge:e.knowledge,points:E.points(e)});
// Effetto di un solo ordine rispetto a non darlo (stessa decisione del turno): mostrato sotto ogni ordine.
function previewOrder(s,id,decision=null){
 const t=current(s);if(!t)return null;
 const dec=t.dilemma?(decision??t.dilemma.options.find(x=>optionAllowed(s,x))?.id??null):null;
 const o=available(s,dec).find(x=>x.id===id);if(!o)return null;
 try{
  const base=E.cycle(s.economy,{},context(s,t,dec)),next=E.cycle(s.economy,o.policy,context(s,t,dec,[id]));
  const a=snapshot(base.state),b=snapshot(next.state);
  return Object.fromEntries(Object.keys(a).map(k=>[k,b[k]-a[k]]));
 }catch{return null;}
}
// Ciò che si sa prima di decidere: annata, fabbisogno, magazzini, saccheggi, prezzo del grano.
function outlook(s){
 const t=current(s);if(!t)return null;
 const e=s.economy;
 return {weather:t.weather,sack:t.sack,need:e.people,storage:e.built.warehouse?E.params.warehouseStorage:E.params.storage,housing:E.housing(e),price:E.buyPrice(t.level,t.weather,Boolean(e.built.port))};
}

const objectives={
 press:(e,h)=>Boolean(e.built.press)&&h.every(x=>x.gap===0),
 world:e=>Boolean(e.built.port)&&e.people>=50,
 reform:e=>e.knowledge>=30&&e.trust>=40,
 market:e=>E.rank(e).index>=2,
 state:e=>E.rank(e).index>=3
};
// Avanzamento dell'obiettivo del capitolo in corso, condizione per condizione (barra della missione).
// Descrive lo stato, non suggerisce ordini. done = soddisfatta ora; failed = non più recuperabile nel capitolo.
function progress(s){
 const t=current(s);if(!t)return null;
 const e=s.economy,inLevel=s.history.filter(x=>calendar[x.index].level===t.level),pts=E.points(e),at=id=>E.ranks.find(r=>r[0]===id)[1];
 const items={
  press:[{id:'press',done:Boolean(e.built.press)},{id:'fed',done:inLevel.every(x=>x.gap===0),failed:inLevel.some(x=>x.gap>0)}],
  world:[{id:'port',done:Boolean(e.built.port)},{id:'people',value:e.people,target:50,done:e.people>=50}],
  reform:[{id:'knowledge',value:e.knowledge,target:30,done:e.knowledge>=30},{id:'trust',value:e.trust,target:40,done:e.trust>=40}],
  market:[{id:'mercantile',value:pts,target:at('mercantile'),done:pts>=at('mercantile')}],
  state:[{id:'great',value:pts,target:at('great'),done:pts>=at('great')}]
 }[t.id];
 const turns=levels[t.level][1].length;
 return {id:t.id,level:t.level,step:t.step,turns,left:turns-t.step,items,met:Boolean(objectives[t.id](e,inLevel))};
}
const chapterReward=5;
const crisisTurn=(e,gap)=>gap>=6||e.trust<=15;

function advance(s,ids,decision=null){
 const p=preview(s,ids,decision),r=p.result,e0=r.state;
 const stressed=crisisTurn(e0,r.gap),alarm=stressed?s.alarm+1:Math.max(0,s.alarm-1);
 const entry={index:s.index,year:p.turn.year,ids:p.ids,decision,event:p.turn.dilemma?.kind==='event'?p.turn.dilemma.id:null,
  dilemma:p.turn.dilemma?.id??null,weather:p.turn.weather,sack:p.turn.sack,gap:r.gap,flow:r.flow,built:r.built,notes:r.notes,
  after:snapshot(e0),rank:E.rank(e0).id,stressed};
 let economy=e0;
 const last=!calendar[s.index+1]||calendar[s.index+1].level!==p.turn.level;
 if(last){
  const inLevel=[...s.history,entry].filter(x=>calendar[x.index].level===p.turn.level);
  const met=Boolean(objectives[p.turn.id](e0,inLevel));
  entry.chapter={id:p.turn.id,met};
  if(met)economy={...e0,trust:Math.min(100,e0.trust+chapterReward)};
 }
 return {...s,index:s.index+1,economy,alarm,collapsed:alarm>=3,history:[...s.history,entry]};
}

// Finali descrittivi: raccontano che città è diventata, non danno un voto.
function ending(s){
 const e=s.economy,r=E.rank(e);
 if(s.collapsed)return 'collapse';
 if(r.index>=3&&e.capital)return 'capital';
 if(r.index>=3)return e.trust<40?'unjust':'subject';
 if(r.index>=2)return e.trust<40?'unjust':'mercantile';
 return 'medieval';
}
function facts(s){
 const h=s.history,used={};
 for(const x of h)for(const id of x.ids)used[id]=(used[id]??0)+1;
 return {
  famineTurns:h.filter(x=>x.gap>0).length,lost:h.reduce((n,x)=>n+x.flow.lost,0),
  lowestTrust:Math.min(100,...h.map(x=>x.after.trust)),
  built:[...new Set(h.flatMap(x=>x.notes.filter(n=>n.startsWith('built:')).map(n=>n.slice(6))))].filter(b=>!['reclaim','canals','maize'].includes(b)),
  sacks:h.filter(x=>x.flow.raided).length,droughts:h.filter(x=>x.weather==='poor').length,
  events:h.filter(x=>x.event).length,knowledge:s.economy.knowledge,
  topOrders:Object.entries(used).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3).map(([id])=>id),
  chapters:h.filter(x=>x.chapter).map(x=>x.chapter),
  series:h.map(x=>({year:x.year,...x.after,rank:x.rank}))
 };
}
// Punteggio per la classifica di classe (0-100), solo a partita finita: 12 per capitolo riuscito,
// 5 per gradino raggiunto (fino a città moderna = 20), concordia/5 (fino a 20). Se la città crolla contano solo i capitoli.
const SCORE_MAX=100;
function score(s){
 if(!over(s))return null;
 const chapters=s.history.filter(x=>x.chapter?.met).length,e=s.economy;
 const part={chapters:chapters*12,rank:s.collapsed?0:E.rank(e).index*5,trust:s.collapsed?0:Math.floor(Math.max(0,Math.min(100,e.trust))/5)};
 return {...part,met:chapters,total:Math.min(SCORE_MAX,part.chapters+part.rank+part.trust)};
}
function summary(s){return {finished:over(s),collapsed:s.collapsed,ending:ending(s),turns:s.index,initial:E.initial(),final:s.economy,facts:facts(s)};}

return {levels,calendar,TOTAL,orders,habitual,places,placeOf,dilemmas,events,start,current,choices,available,optionAllowed,repeated,preview,previewOrder,outlook,objectives,progress,chapterReward,advance,ending,facts,summary,snapshot,draw,score,SCORE_MAX};
});
