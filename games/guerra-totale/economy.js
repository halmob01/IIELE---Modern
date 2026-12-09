import {allocate} from '../../src/economy/workforce.js';
import * as projects from '../../src/economy/projects.js';
import {quote,settle} from '../../src/economy/market.js';
import {shift} from '../../src/economy/relations.js';
import {ledger} from '../../src/economy/ledger.js';
const clamp=n=>Math.max(0,Math.min(100,n));
const nn=n=>Number.isSafeInteger(n)&&n>=0;
export const catalogue={rail:{cost:20,work:12,crew:6,maintenance:2,requires:[]},factory:{cost:25,work:16,crew:8,maintenance:3,requires:[]},hospital:{cost:18,work:10,crew:5,maintenance:2,requires:[]}};
export function initial(){return {stocks:{food:80,materials:40,civil:35,supplies:30,cash:100},debt:0,price:100,workforce:100,school:'school',projects:projects.initial(),consent:75,tension:15,organization:10,pressure:{food:0,civil:0,front:0},relations:{workers:70,farmers:70,families:70,owners:70,soldiers:70}};}
export function cycle(state,policy={},context={}){
 const s=structuredClone(state),l=ledger(s.stocks);
 const demand=context.frontDemand??20,mobilized=context.mobilized??20,weather=context.harvestPercent??100;
 if(![demand,mobilized,weather].every(nn)||mobilized>s.workforce||weather>150)throw Error('invalid context');
 const borrowing=policy.borrow??0;if(!nn(borrowing)||borrowing>30)throw Error('invalid borrowing');l.add('cash',borrowing);s.debt+=borrowing;
 if(policy.school!==undefined){if(!['school','hospital'].includes(policy.school))throw Error('invalid school');if(policy.school!==s.school){const cost=policy.school==='school'?8:4;if(l.stock('cash')<cost)throw Error('school unaffordable');l.take('cash',cost);s.school=policy.school;}}
 if(policy.project){const p=projects.start(catalogue,s.projects,policy.project,l.stock('cash'));s.projects=p.state;l.take('cash',p.cost);}
 const m=projects.maintain(catalogue,s.projects,l.stock('cash'));s.projects=m.state;l.take('cash',m.cost);
 const active=id=>m.active.includes(id);
 const roles=['farm','industry','transport','construction'];const defaults=[30,25,12,8];
 const a=allocate(s.workforce-mobilized,roles.map((id,i)=>({id,request:policy.work?.[id]??defaults[i],capacity:s.workforce})), 'services');
 const p=projects.advance(catalogue,s.projects,a.construction);s.projects=p.state;
 const logistics=a.transport*3+(policy.maintenance?5:0)+(active('rail')?15:0);
 const harvest=Math.floor(a.farm*weather/100);l.add('food',harvest);
 l.add('materials',Math.floor(a.services/2)+Math.floor(a.farm/3)+8);
 const capacity=Math.min(Math.max(0,a.industry+(active('factory')?10:0)-(context.strike?4:0)),l.stock('materials'));
 const military=policy.militaryShare??60;if(!nn(military)||military>100)throw Error('invalid share');
 l.take('materials',capacity);const militaryOutput=Math.floor(capacity*military/100);l.add('supplies',militaryOutput);l.add('civil',capacity-militaryOutput);
 const reconversionGap=context.peace?Math.max(0,Math.ceil((military-25)/10)):0;
 const reintegrationGap=context.peace?Math.max(0,(context.returning??0)-a.services-a.construction):0;
 const foodNeed=policy.ration?30:35,foodTransport=Math.min(logistics,foodNeed);
 const q=quote({supply:l.stock('food'),demand:foodNeed,minPrice:1,maxPrice:4,spread:1,importFloor:5,exportCapacity:0,importCapacity:Math.min(10,Math.max(0,logistics-foodTransport))});
 if(policy.importFood){const trade=settle(q,{available:l.stock('food'),need:foodNeed,reserve:0,coins:l.stock('cash'),importTarget:0});l.take('cash',trade.buyCost);l.add('food',trade.purchased);}
 const food=l.take('food',foodTransport),front=l.take('supplies',Math.min(demand,Math.max(0,logistics-foodTransport))),civil=l.take('civil',context.peace?18:12);
 const foodGap=foodNeed-food,frontGap=demand-front,civilGap=(context.peace?18:12)-civil;
 l.add('cash',Math.floor(civil/2)+8);if(policy.tax)l.add('cash',policy.tax);const interest=Math.ceil(s.debt/(context.creditCrisis?12:20)),paid=l.take('cash',interest);s.debt+=interest-paid;
 s.price=Math.max(80,s.price+foodGap*2+civilGap+Math.ceil(borrowing/5)-2);
 const health=(s.school==='hospital'?5:0)+(active('hospital')?5:0);
 const wageRelief=policy.wageRelief??0;if(!nn(wageRelief)||wageRelief>10||wageRelief>l.stock('cash'))throw Error('invalid wage relief');l.take('cash',wageRelief);
 s.pressure=Object.fromEntries(Object.entries({food:foodGap,civil:civilGap,front:frontGap}).map(([id,gap])=>[id,Math.max(0,Math.min(4,(s.pressure?.[id]??0)+(gap>0?1:-1)))]));
 s.organization=clamp(s.organization+Math.floor(a.industry/12)+(policy.negotiate?2:0));
 s.tension=clamp(Math.round(s.tension+0.65*((policy.ration?3:0)+(policy.tax?2:0)+Math.ceil(foodGap/3)+civilGap+Math.floor(Math.max(0,s.price-100)/25)+Math.floor(s.organization/25)+Math.ceil(Math.max(0,s.pressure.food-1)/2)+Math.ceil(Math.max(0,s.pressure.civil-1)/2)+reconversionGap+Math.ceil(reintegrationGap/4)-wageRelief-(policy.negotiate?5:0)-3)+(50-s.tension)*0.035));
 s.consent=clamp(s.consent-(policy.ration?2:0)-(policy.tax?1:0)-Math.ceil((foodGap+frontGap)/5)+Math.floor(health/5));
 s.relations=shift(s.relations,{workers:wageRelief-Math.ceil(foodGap/4),farmers:-Math.ceil(foodGap/5),families:-Math.ceil((foodGap+civilGap)/4),owners:Math.floor(capacity/10)-2,soldiers:-Math.ceil(frontGap/4)+Math.floor(health/5)});
 const rows=l.finish();s.stocks=Object.fromEntries(Object.entries(rows).map(([id,r])=>[id,r.closing]));
 return {state:s,ledger:rows,allocation:{...a,army:mobilized},gaps:{food:foodGap,front:frontGap,civil:civilGap,...(context.peace?{reconversion:reconversionGap,reintegration:reintegrationGap}:{})},completed:p.completed,health};
}
