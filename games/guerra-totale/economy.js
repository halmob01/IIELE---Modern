// Dominio economico di "Guerra totale". Coefficienti ipotetici di simulazione, non dati storici.
// Flusso di un turno: lavoro -> produzione -> trasporto -> distribuzione -> bilancio dello Stato -> effetti sociali.
import {allocate} from '../../src/economy/workforce.js';
import * as projects from '../../src/economy/projects.js';
import {quote,settle} from '../../src/economy/market.js';
import {shift} from '../../src/economy/relations.js';
import {ledger} from '../../src/economy/ledger.js';

const clamp=n=>Math.max(0,Math.min(100,n));
const nn=n=>Number.isSafeInteger(n)&&n>=0;

// Parametri di bilanciamento raccolti in un solo punto, per poterli tarare con le simulazioni.
export const params={
 industryYield:1.6,     // rifornimenti o beni per ogni unità di capacità industriale
 stateCostPerSupply:.3, // lo Stato paga ciò che consegna al fronte
 wageBase:8,incomeBase:6,            // spesa pubblica fissa per turno (funzionari, trasporti statali)
 foodNeed:35,rationFoodNeed:30,
 civilNeed:12,peaceCivilNeed:18,
 materialsBase:[9,8,7,6,5,4], // il blocco e l'usura riducono le materie prime disponibili anno dopo anno
 weariness:1,                    // logoramento: dal 1916 il consenso cala ogni turno
 maintenanceCost:6,railLogistics:24,factoryMaterials:4,negotiateCapacityCost:3
};

export const catalogue={rail:{cost:20,work:12,crew:6,maintenance:2,requires:[]},factory:{cost:25,work:16,crew:8,maintenance:3,requires:[]},hospital:{cost:18,work:10,crew:5,maintenance:2,requires:[]}};

export function initial(){
 return {stocks:{food:80,materials:40,civil:35,supplies:30,cash:100},debt:0,price:100,workforce:100,school:'school',projects:projects.initial(),consent:75,tension:15,organization:10,pressure:{food:0,civil:0,front:0},relations:{workers:70,farmers:70,families:70,owners:70,soldiers:70}};
}

export function cycle(state,policy={},context={}){
 const s=structuredClone(state),l=ledger(s.stocks);
 const demand=context.frontDemand??20,mobilized=context.mobilized??20,weather=context.harvestPercent??100;
 if(![demand,mobilized,weather].every(nn)||mobilized>s.workforce||weather>150)throw Error('invalid context');

 // Finanza e decisioni di spesa
 const borrowing=policy.borrow??0;
 if(!nn(borrowing)||borrowing>30)throw Error('invalid borrowing');
 l.add('cash',borrowing);s.debt+=borrowing;
 if(policy.school!==undefined){
  if(!['school','hospital'].includes(policy.school))throw Error('invalid school');
  if(policy.school!==s.school){
   const cost=policy.school==='school'?8:4;
   if(l.stock('cash')<cost)throw Error('school unaffordable');
   l.take('cash',cost);s.school=policy.school;
  }
 }
 if(policy.project){const p=projects.start(catalogue,s.projects,policy.project,l.stock('cash'));s.projects=p.state;l.take('cash',p.cost);}
 const m=projects.maintain(catalogue,s.projects,l.stock('cash'));s.projects=m.state;l.take('cash',m.cost);
 const active=id=>m.active.includes(id);

 // Lavoro: i mobilitati sono sottratti, il resto si distribuisce secondo il piano
 const roles=['farm','industry','transport','construction'],defaults=[30,25,12,8];
 const a=allocate(s.workforce-mobilized,roles.map((id,i)=>({id,request:policy.work?.[id]??defaults[i],capacity:s.workforce})),'services');
 const p=projects.advance(catalogue,s.projects,a.construction);s.projects=p.state;
 if(policy.maintenance)l.take('cash',params.maintenanceCost);
 const logistics=a.transport*3+(policy.maintenance?5:0)+(active('rail')?params.railLogistics:0);

 // Produzione
 const harvest=Math.floor(a.farm*weather/100);l.add('food',harvest);
 l.add('materials',Math.floor(a.services/3)+Math.floor(a.farm/4)+params.materialsBase[context.level??0]+(active('factory')?params.factoryMaterials:0));
 const capacity=Math.min(Math.max(0,a.industry+(active('factory')?10:0)-(context.strike?4:0)-(policy.negotiate?params.negotiateCapacityCost:0)),l.stock('materials'));
 const military=policy.militaryShare??60;
 if(!nn(military)||military>100)throw Error('invalid share');
 l.take('materials',capacity);
 const output=Math.floor(capacity*params.industryYield);
 const militaryOutput=Math.floor(output*military/100);
 l.add('supplies',militaryOutput);l.add('civil',output-militaryOutput);
 const reconversionGap=context.peace?Math.max(0,Math.ceil((military-25)/10)):0;
 const reintegrationGap=context.peace?Math.max(0,(context.returning??0)-a.services-a.construction):0;

 // Trasporto e distribuzione
 const foodNeed=policy.ration?params.rationFoodNeed:params.foodNeed,foodTransport=Math.min(logistics,foodNeed);
 const q=quote({supply:l.stock('food'),demand:foodNeed,minPrice:1,maxPrice:4,spread:1,importFloor:5,exportCapacity:0,importCapacity:Math.min(10,Math.max(0,logistics-foodTransport))});
 if(policy.importFood){const trade=settle(q,{available:l.stock('food'),need:foodNeed,reserve:0,coins:l.stock('cash'),importTarget:0});l.take('cash',trade.buyCost);l.add('food',trade.purchased);}
 const civilNeed=context.peace?params.peaceCivilNeed:params.civilNeed;
 const food=l.take('food',foodTransport),front=l.take('supplies',Math.min(demand,Math.max(0,logistics-foodTransport))),civil=l.take('civil',civilNeed);
 const foodGap=foodNeed-food,frontGap=demand-front,civilGap=civilNeed-civil;

 // Bilancio dello Stato: entrate dai beni venduti e dalle imposte; uscite per salari, cantieri e forniture al fronte.
 l.add('cash',Math.floor(civil/2)+params.incomeBase);if(policy.tax)l.add('cash',policy.tax);
 const wageRelief=policy.wageRelief??0;
 if(!nn(wageRelief)||wageRelief>10||wageRelief>l.stock('cash'))throw Error('invalid wage relief');
 l.take('cash',wageRelief);
 const bill=params.wageBase+Math.floor(a.construction/3)+Math.ceil(front*params.stateCostPerSupply);
 const paidBill=l.take('cash',bill),unpaid=bill-paidBill;
 s.debt+=unpaid; // ciò che lo Stato non riesce a pagare diventa debito
 const interest=Math.ceil(s.debt/(context.creditCrisis?12:20)),paid=l.take('cash',interest);s.debt+=interest-paid;
 s.price=Math.max(80,s.price+foodGap*2+civilGap+Math.ceil((borrowing+unpaid)/5)-2);

 // Effetti sociali
 const health=(s.school==='hospital'?5:0)+(active('hospital')?5:0);
 s.pressure=Object.fromEntries(Object.entries({food:foodGap,civil:civilGap,front:frontGap}).map(([id,gap])=>[id,Math.max(0,Math.min(4,(s.pressure?.[id]??0)+(gap>0?1:-1)))]));
 s.organization=clamp(s.organization+Math.floor(a.industry/12)+(policy.negotiate?2:0));
 s.tension=clamp(Math.round(s.tension+0.65*((policy.ration?3:0)+(policy.tax?2:0)+Math.ceil(foodGap/3)+civilGap+Math.floor(Math.max(0,s.price-100)/25)+Math.floor(s.organization/25)+Math.ceil(Math.max(0,s.pressure.food-1)/2)+Math.ceil(Math.max(0,s.pressure.civil-1)/2)+reconversionGap+Math.ceil(reintegrationGap/4)-Math.round(wageRelief*.7)-(policy.negotiate?5:0)-Math.floor(health/5)+(s.pressure.front>=3?1:0))+(50-s.tension)*0.035));
 const calm=foodGap===0&&civilGap===0&&frontGap<=Math.ceil(demand/4);
 const losses=(policy.ration?2:0)+(policy.tax?1:0)+Math.ceil(foodGap/5)+Math.ceil(frontGap/8)+Math.ceil(civilGap/6)+(s.tension>=60?1:0)+((context.level??0)>=2?params.weariness:0)+(s.pressure.front>=3?1:0);
 const gains=(health>0?2:0)+(policy.negotiate?2:0)+Math.floor(wageRelief/4)+(calm?1:0);
 const consentChange=Math.round(gains*(100-s.consent)/40)-losses; // rendimenti decrescenti: il consenso alto non cresce all'infinito
 s.consent=clamp(s.consent+consentChange);
 s.relations=shift(s.relations,{workers:wageRelief-Math.ceil(foodGap/4),farmers:-Math.ceil(foodGap/5),families:-Math.ceil((foodGap+civilGap)/4),owners:Math.floor(capacity/10)-2,soldiers:-Math.ceil(frontGap/4)+Math.floor(health/5)});
 const rows=l.finish();s.stocks=Object.fromEntries(Object.entries(rows).map(([id,r])=>[id,r.closing]));
 return {state:s,ledger:rows,allocation:{...a,army:mobilized},gaps:{food:foodGap,front:frontGap,civil:civilGap,...(context.peace?{reconversion:reconversionGap,reintegration:reintegrationGap}:{})},completed:p.completed,health,unpaid,consentChange,needs:{food:foodNeed,front:demand,civil:civilNeed}};
}
