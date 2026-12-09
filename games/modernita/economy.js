// Dominio economico di "Modernità". Coefficienti ipotetici di simulazione, non dati storici.
// Flusso di un turno: finanza e regimi -> lavoro -> produzione -> distribuzione e scambio -> deperimento
// -> bilancio cittadino -> conoscenze -> effetti sociali -> popolazione.
import {allocate,reconcilePopulation} from '../../src/economy/workforce.js';
import * as projects from '../../src/economy/projects.js';
import {quote,settle} from '../../src/economy/market.js';
import {shift} from '../../src/economy/relations.js';
import {ledger} from '../../src/economy/ledger.js';

const clamp=n=>Math.max(0,Math.min(100,n));
const nn=n=>Number.isSafeInteger(n)&&n>=0;

// Parametri di bilanciamento raccolti in un solo punto, per poterli tarare con le simulazioni.
export const params={
 foodPer100:35,goodsPer100:15,          // fabbisogno = ceil(workforce*X/100)
 workshopYield10:15,                    // resa x10: output=floor(capacity*(15+floor(knowledge/20))/10)
 materialsBase:[8,8,7,7,6,6],           // per livello
 incomeBase:6,officeCost:8,
 wageCost:{bound:0,bargain:4,mobile:2},
 farmYield:{bound:100,bargain:100,mobile:90},
 arrivals:{bound:0,bargain:1,mobile:3},departures:{bound:3,bargain:1,mobile:0},
 birthsPer100:2,maxWorkforce:100,
 spoilFrom:50,maintenanceCost:6,ventureStake:15,
 interestDivisor:{normal:20,crisis:12,bank:30}, // interessi = ceil(debito/divisore)
 tollDivisor:4,portTollDivisor:2,surplusDivisor:5,portIncome:3,marketIncome:1,schoolGain:4,pressGain:3,pressIncome:10,bankIncome:8,officesIncome:8,tensionPull:.06,
 reliefTension:.4,reliefFade:4, // l'assuefazione ai soccorsi toglie 4 punti all'efficacia per ogni 2 punti di logoramento (+2 a ogni uso, -1 a ogni turno senza)
 negotiateBase:{bound:1,bargain:3,mobile:2}, // tensione abbassata dalla trattativa al primo turno consecutivo, per regime del lavoro
 negotiateCost:4,negotiateStep:1,       // costo in tesoreria: 4 + logoramento (la fiducia si logora: +2 se si tratta, -1 se si salta un turno)
 repayMax:15,annonaFood:8,annonaBill:9,  // rimborso massimo del debito per turno; viveri della annona e relativa spesa
 knowledgeDecayFrom:20,knowledgeDecayStep:8, // dalle conoscenze 20 la perdita cresce di 1 ogni 8 punti: oltre il tetto non si accumula    // quanto abbassano la tensione sussidi e trattativa                        // la citta' incassa revenue/tollDivisor dai dazi
 uniformityLoss:3,uniformityExodus:8,                     // la sorveglianza dell'ortodossia costa fiducia una tantum
 drift:2                                // erosione del consenso dal livello 2, come "weariness"
};

export const catalogue={
 market:{cost:20,work:8,crew:4,maintenance:1,requires:[]},
 warehouse:{cost:18,work:10,crew:5,maintenance:1,requires:[]},
 hospital:{cost:24,work:10,crew:5,maintenance:3,requires:[]},
 school:{cost:20,work:10,crew:5,maintenance:1,requires:[]},
 bank:{cost:22,work:12,crew:6,maintenance:2,requires:['market']},
 press:{cost:22,work:10,crew:5,maintenance:1,requires:['school']},
 port:{cost:28,work:16,crew:8,maintenance:2,requires:['market','warehouse']}, // fondaco o compagnia di commercio, non flotta o colonia
 offices:{cost:22,work:12,crew:6,maintenance:2,requires:[]}
};

export const regimes={labor:['bound','bargain','mobile'],guild:['none','protect','open'],press:['none','free','regulate'],fiscal:['old','reform','farmed']};
export const groupsByLevel=[['owners','peasants','clergy','artisans'],['merchants','laborers'],['technicians'],[],[],[]];
export const visibleGroups=level=>groupsByLevel.slice(0,level+1).flat();

export function initial(){
 return {
  stocks:{food:60,materials:30,goods:20,trade:5,cash:60},
  debt:0,price:100,workforce:80,knowledge:5,
  labor:'bargain',guild:'none',press:'none',fiscal:'old',
  relieved:0, // logoramento dei soccorsi: +2 a ogni uso, -1 a ogni turno senza
  negotiated:0, // logoramento della trattativa: +2 a ogni uso, -1 a ogni turno senza
  venture:0, // rendimento di una compagnia a distanza, incassato al turno dopo
  projects:projects.initial(),
  consent:65,tension:20,
  pressure:{food:0,goods:0},
  relations:{owners:60,peasants:50,clergy:60,artisans:60,merchants:55,laborers:50,technicians:50}
 };
}

const boolKeys=['negotiate','maintenance','annona','importFood','venture','mediate','services','patronage','regional','uniformity','repay'];
const policyKeys=new Set(['work','exportShare','borrow','tax','relief','project','labor','guild','press','fiscal',...boolKeys]);
const roles=['farm','workshops','trade','construction'],defaults=[28,16,16,6];

function checkContext(c){
 const ok=nn(c.externalDemand)&&nn(c.harvestPercent)&&c.harvestPercent<=150&&Number.isInteger(c.level)&&c.level>=0&&c.level<=5&&nn(c.ventureReturn)&&c.ventureReturn<=200
  &&['epidemic','famine','revolt','creditCrisis'].every(k=>typeof c[k]==='boolean');
 if(!ok)throw Error('invalid context');
}
function checkPolicy(p,s){
 for(const k of Object.keys(p))if(!policyKeys.has(k))throw Error('unknown policy: '+k);
 const bad=k=>{throw Error('invalid '+k);};
 if(p.work!==undefined){
  if(!p.work||typeof p.work!=='object'||Array.isArray(p.work))bad('work');
  for(const [k,v] of Object.entries(p.work))if(!roles.includes(k)||!nn(v))bad('work');
 }
 if(p.exportShare!==undefined&&!(nn(p.exportShare)&&p.exportShare<=100))bad('exportShare');
 const bank=(s.projects.built.bank??0)>0;
 if(p.borrow!==undefined&&!(nn(p.borrow)&&p.borrow<=(bank?40:30)))bad('borrow');
 if(p.tax!==undefined&&p.tax!==0&&p.tax!==8)bad('tax');
 if(p.relief!==undefined&&!(nn(p.relief)&&p.relief<=10))bad('relief');
 if(p.project!==undefined&&typeof p.project!=='string')bad('project');
 for(const k of boolKeys)if(p[k]!==undefined&&typeof p[k]!=='boolean')bad(k);
 for(const k of Object.keys(regimes))if(p[k]!==undefined&&!regimes[k].includes(p[k]))bad(k);
}

// Copia mirata dello stato (piu' veloce di structuredClone: le simulazioni ne fanno milioni).
const cloneState=s=>({...s,stocks:{...s.stocks},projects:{built:{...s.projects.built},site:s.projects.site?{...s.projects.site}:null},pressure:{...s.pressure},relations:{...s.relations}});

export function cycle(state,policy={},context={}){
 const s=cloneState(state),l=ledger(s.stocks);
 policy={...policy,...(policy.work&&typeof policy.work==='object'&&!Array.isArray(policy.work)?{work:{...policy.work}}:{})}; // copia: il chiamante non viene mai modificato
 const ctx={externalDemand:6,harvestPercent:100,level:0,epidemic:false,famine:false,revolt:false,creditCrisis:false,ventureReturn:100,...context};
 checkContext(ctx);checkPolicy(policy,s);
 const level=ctx.level,streak=s.negotiated??0;
 const negoEffect=policy.negotiate?Math.max(0,params.negotiateBase[s.labor]-Math.ceil(streak/2)):0; // si esaurisce con la ripetizione e dipende dal regime del lavoro

 // 1. Finanza e regimi
 l.add('cash',s.venture);s.venture=0;
 const borrowing=policy.borrow??0;
 l.add('cash',borrowing);s.debt+=borrowing;
 const pay=(cost,what)=>{if(l.stock('cash')<cost)throw Error(what+' unaffordable');l.take('cash',cost);};
 if(policy.labor!==undefined)s.labor=policy.labor;
 if(policy.guild!==undefined&&policy.guild!==s.guild){pay(4,'guild');s.guild=policy.guild;}
 if(policy.press!==undefined&&policy.press!==s.press){
  if(s.press==='none'||policy.press==='none')throw Error('press unavailable');
  s.press=policy.press;
 }
 if(policy.fiscal!==undefined&&policy.fiscal!==s.fiscal){
  if(policy.fiscal==='reform')pay(6,'fiscal');
  if(policy.fiscal==='farmed'){l.add('cash',12);s.price+=3;}
  s.fiscal=policy.fiscal;
 }
 if(policy.project){const p=projects.start(catalogue,s.projects,policy.project,l.stock('cash'));s.projects=p.state;l.take('cash',p.cost);}
 const m=projects.maintain(catalogue,s.projects,l.stock('cash'));s.projects=m.state;l.take('cash',m.cost);
 const active=id=>m.active.includes(id);
 if(policy.patronage){pay(10,'patronage');s.knowledge=clamp(s.knowledge+5);}
 if(policy.uniformity&&s.press!=='none')s.press='regulate';

 // 2. Lavoro
 const a=allocate(s.workforce,roles.map((id,i)=>({id,request:policy.work?.[id]??defaults[i],capacity:s.workforce})),'services');
 const p=projects.advance(catalogue,s.projects,a.construction);s.projects=p.state;
 if(p.completed==='press'&&s.press==='none')s.press='free';
 if(policy.maintenance)l.take('cash',params.maintenanceCost);
 const logistics=a.trade*3+(policy.maintenance?5:0)+(active('market')?6:0)+(active('port')?10:0)+(policy.regional?4:0);

 // 3. Produzione
 const farmers=a.farm+Math.floor(a.services/params.surplusDivisor); // chi non ha un ordine aiuta nei campi: la meta' del loro lavoro non e' piena
 let harvest=Math.floor(farmers*ctx.harvestPercent*params.farmYield[s.labor]/10000);harvest+=Math.floor(harvest*Math.floor(s.knowledge/20)/10)+(active('warehouse')?Math.floor(harvest/12):0); // trattati di agricoltura (+10% ogni 20 conoscenze); magazzino: meno perdite
 l.add('food',harvest);if(policy.annona)l.add('food',params.annonaFood);
 l.add('materials',Math.floor(a.farm/4)+params.materialsBase[level]+Math.floor(a.services/4));
 const capacity=Math.min(Math.max(0,a.workshops+(s.guild==='open'?4:0)-(ctx.revolt?4:0)-(policy.negotiate?2:0)),l.stock('materials'));
 l.take('materials',capacity);
 let output=Math.floor(capacity*(params.workshopYield10+Math.floor(s.knowledge/20))/10);
 if(s.guild==='protect')output=Math.max(0,output-2);
 const share=policy.exportShare??30,exported=Math.floor(output*share/100);
 l.add('trade',exported);l.add('goods',output-exported);

 // 4. Distribuzione e scambio
 const foodNeed=Math.ceil(s.workforce*params.foodPer100/100),goodsNeed=Math.ceil(s.workforce*params.goodsPer100/100);
 const foodTransport=Math.min(logistics,foodNeed);
 if(policy.importFood){
  const q=quote({supply:l.stock('food'),demand:foodNeed,minPrice:1,maxPrice:4,spread:1,importFloor:5,exportCapacity:0,importCapacity:Math.min(10,Math.max(0,logistics-foodTransport))});
  const t=settle(q,{available:l.stock('food'),need:foodNeed,reserve:0,coins:l.stock('cash'),importTarget:0});
  l.take('cash',t.buyCost);l.add('food',t.purchased);
 }
 const food=l.take('food',foodTransport),goodsUsed=l.take('goods',goodsNeed);
 const foodGap=foodNeed-food,goodsGap=goodsNeed-goodsUsed;
 // Il commercio non e' un obbligo: il venduto mancante non e' una carenza.
 const eq=quote({supply:l.stock('trade'),demand:ctx.externalDemand,minPrice:2,maxPrice:5,spread:1,importFloor:6,exportCapacity:Math.max(0,logistics-foodTransport),importCapacity:0});
 const sold=Math.min(l.stock('trade'),ctx.externalDemand,eq.exportCapacity),revenue=sold*eq.salePrice,tolls=Math.floor(revenue/(active('port')?params.portTollDivisor:params.tollDivisor));
 l.take('trade',sold);
 if(policy.venture&&active('port')){const stake=l.take('cash',params.ventureStake);s.venture=Math.floor(stake*ctx.ventureReturn/100);}

 // 5. Deperimento
 const spoiled=active('warehouse')?0:l.take('food',Math.floor(Math.max(0,l.stock('food')-params.spoilFrom)/4));

 // 6. Bilancio cittadino: cio' che non si riesce a pagare diventa debito
 const relief=policy.relief??0,relieved=s.relieved??0,aid=Math.max(0,relief-params.reliefFade*Math.ceil(relieved/2)); // i sussidi ripetuti perdono efficacia: aid e' la parte che agisce
 l.add('cash',params.incomeBase+Math.floor(goodsUsed/2)+tolls+(policy.tax?8:0)+(active('market')?params.marketIncome:0)+(active('port')?params.portIncome:0)+(active('offices')?params.officesIncome:0)+(active('bank')?params.bankIncome:0)+(active('press')?params.pressIncome:0)+(s.fiscal==='reform'?4:0));
 const bill=Math.max(2,params.officeCost-Math.floor(s.knowledge/20))+Math.floor(a.construction/3)+params.wageCost[s.labor]+relief+(policy.annona?params.annonaBill:0)+(policy.negotiate?params.negotiateCost+params.negotiateStep*streak:0)+(policy.mediate?4:0)+(policy.services?6:0);
 const unpaid=bill-l.take('cash',bill);s.debt+=unpaid;
 const interest=Math.ceil(s.debt/(ctx.creditCrisis?params.interestDivisor.crisis:active('bank')?params.interestDivisor.bank:params.interestDivisor.normal)),paidInterest=l.take('cash',interest);s.debt+=interest-paidInterest;
 const repaid=policy.repay?Math.min(s.debt,params.repayMax,l.stock('cash')):0; // rimborso: usa il surplus che non va ad altro
 l.take('cash',repaid);s.debt-=repaid;
 s.price=Math.max(80,s.price+foodGap*2+goodsGap+Math.ceil((borrowing+unpaid)/5)-2+(s.guild==='protect'?1:0)-(active('market')?1:0)-(policy.annona?3:0));

 // 7. Conoscenze
 const decay=Math.max(0,Math.floor((s.knowledge-params.knowledgeDecayFrom)/params.knowledgeDecayStep)); // rendimenti decrescenti
 s.knowledge=clamp(s.knowledge-decay+(active('school')?params.schoolGain:0)+(active('press')?params.pressGain:0)-(s.press==='regulate'?2:0)-((!active('school')&&!active('press'))?1:0)-(policy.uniformity?4:0));

 // 8. Effetti sociali
 const offices=active('offices');
 s.negotiated=policy.negotiate?streak+2:Math.max(0,streak-1);s.relieved=relief>0?relieved+2:Math.max(0,relieved-1);
 s.pressure=Object.fromEntries(Object.entries({food:foodGap,goods:goodsGap}).map(([id,gap])=>[id,Math.max(0,Math.min(4,(s.pressure?.[id]??0)+(gap>0?1:-1)-(offices&&gap===0?1:0)))]));
 const confessional=level>=4?Math.max(0,Math.floor(s.knowledge/30)+(s.press==='free'?1:0)-(policy.mediate?3:0)-(policy.uniformity?3:0)):0;
 const health=active('hospital')?5:0;
 s.tension=clamp(Math.round(s.tension+0.65*((policy.tax?2:0)+Math.ceil(foodGap/3)+goodsGap+Math.floor(Math.max(0,s.price-100)/25)+Math.ceil(Math.max(0,s.pressure.food-1)/2)+Math.ceil(Math.max(0,s.pressure.goods-1)/2)+confessional+(s.labor==='bound'?1:0)+(s.guild==='open'?1:0)+(s.fiscal==='reform'?1:0)+(policy.uniformity?2:0)-Math.round(aid*params.reliefTension)-negoEffect-Math.floor(health/5)-(policy.services?2:0))+(50-s.tension)*params.tensionPull));
 const calm=foodGap===0&&goodsGap===0;
 const losses=(policy.tax?1:0)+Math.ceil(foodGap/5)+Math.ceil(goodsGap/6)+(s.tension>=60?1:0)+(level>=2?params.drift:0)+(s.fiscal==='farmed'?1:0)+(policy.uniformity?params.uniformityLoss:0);
 const gains=(health>0?2:0)+Math.min(2,negoEffect)+Math.floor(aid/4)+(calm?1:0)+(policy.patronage?1:0)+(policy.services?2:0);
 const consentChange=Math.round(gains*(100-s.consent)/40)-losses; // rendimenti decrescenti
 s.consent=clamp(s.consent+consentChange);
 const deltas={
  owners:(s.labor==='bound'?2:0)-(s.labor==='mobile'?2:0)-(s.fiscal==='reform'?3:0)-(policy.annona?1:0),
  peasants:(s.labor==='bound'?-3:0)+(s.labor==='bargain'?1:0)-Math.ceil(foodGap/4),
  clergy:(policy.mediate?2:0)+(policy.uniformity?3:0)+(policy.patronage?2:0)-(s.fiscal==='reform'?2:0),
  artisans:(s.guild==='protect'?2:0)-(s.guild==='open'?3:0)-Math.ceil(goodsGap/4),
  merchants:Math.floor(revenue/10)-(policy.annona?2:0)+(policy.venture?2:0)+(s.fiscal==='farmed'?2:0),
  laborers:Math.floor(aid/2)+(s.guild==='open'?2:0)-Math.ceil(foodGap/4),
  technicians:(active('press')?1:0)-(s.press==='regulate'?3:0)-(policy.uniformity?10:0)
 };
 s.relations=shift(s.relations,Object.fromEntries(visibleGroups(level).map(g=>[g,deltas[g]])));

 // 9. Popolazione
 const births=foodGap===0?Math.min(Math.floor(s.workforce*params.birthsPer100/100),Math.max(0,params.maxWorkforce-s.workforce)):0; // la citta' non cresce oltre il massimo
 let deaths=Math.ceil(foodGap/5)+(ctx.epidemic?(active('hospital')?4:8):0);
 const arrivals=s.workforce>=params.maxWorkforce?0:params.arrivals[s.labor]+(s.guild==='open'?1:0)+(s.consent>=60?1:0);
 let departures=params.departures[s.labor]+(s.tension>=60?2:0)+(policy.uniformity?params.uniformityExodus:0);
 const room=s.workforce+births+arrivals;
 departures=Math.min(departures,room);deaths=Math.min(deaths,room-departures);
 const population=reconcilePopulation(s.workforce,{births,deaths,arrivals,departures});
 s.workforce=population.closing;

 const rows=l.finish();s.stocks=Object.fromEntries(Object.entries(rows).map(([id,r])=>[id,r.closing]));
 return {state:s,ledger:rows,allocation:a,gaps:{food:foodGap,goods:goodsGap},trade:{demand:ctx.externalDemand,sold,revenue,tolls,unsold:ctx.externalDemand-sold},needs:{food:foodNeed,goods:goodsNeed,external:ctx.externalDemand},population,confessional,spoiled,completed:p.completed,health,unpaid,repaid,consentChange,negoEffect};
}
