/* La città moderna — economia. Un turno = un ciclo: cantieri -> raccolto del contado -> tasse del principe -> saccheggi ->
 * botteghe e commerci -> acquisti -> pane -> vendite -> manutenzione -> popolazione -> sapere -> concordia.
 * Coefficienti ipotetici di gioco, non dati storici. Funzioni pure: nessun DOM, nessun caso (clima e saccheggi arrivano dal contesto).
 * Struttura ripresa da Anno Mille (halmob01/sito-anno-mille, gioco/economia.js), a sua volta modellato su Guerra totale
 * (halmob01/guerra-3info, games/guerra-totale): stessa contabilità per turno, anteprima esatta, nessuna mutazione dello stato. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ModernaEconomia=api;})(globalThis,function(){
'use strict';

const params={
 yieldBase:1.45,canalsBonus:.25,maizeBonus:.2,extraFarmer:.3,
 weather:{good:1.2,fair:1,poor:.7},
 // Le tasse del principe crescono con lo Stato moderno.
 tribute:[.15,.2,.2,.25,.25],tributeGift:.1,tributeCapital:.1,
 storage:50,warehouseStorage:150,
 artisanIncome:2,merchantIncome:1,merchantIncomePort:3,shipyardBonus:1,exchangeBonus:1,manufactureBonus:1,bankMult:1.3,
 knowledgeTrade:100,knowledgeTradeMax:.5,
 lordCoinShare:.25,capitalRent:3,
 sellPrice:1,sellPricePort:1.5,
 // Rivoluzione dei prezzi: dal quarto capitolo il grano costa di più (argento americano, più domanda).
 buyPrice:[3,3,3,4,4],poorExtra:1,sellInflation:[0,0,0,.5,.5],
 // Con l'inflazione anche manufatti e merci si vendono più cari: ogni artigiano e mercante incassa un ducato in più.
 goodsInflation:[0,0,0,1,1],
 growth:.05,famineLoss:.5,baseHousing:55,
 knowledgeGain:{press:1,school:1,university:2,academy:3},
 guardCrew:3,feast:{coins:4,trust:6},share:{trust:6},corvee:{trust:8},tax:{trust:5},gift:{coins:6},
 print:{knowledge:2,coins:2},teach:{coins:3,knowledge:3,trust:1}
};

// Cantieri. min = primo capitolo in cui compaiono. crew = lavoratori tolti al contado nel turno del cantiere.
const catalogue={
 canals:{cost:6,crew:4,min:0,points:0},
 reclaim:{cost:4,crew:6,min:0,points:0,repeat:3},
 press:{cost:8,crew:2,min:0,points:5},
 school:{cost:6,crew:2,min:0,points:3},
 port:{cost:12,crew:6,min:1,points:5},
 warehouse:{cost:8,crew:4,min:1,points:5},
 maize:{cost:5,crew:0,min:1,points:0},
 bastions:{cost:24,crew:10,min:1,points:10,housing:20},
 shipyard:{cost:14,crew:8,min:2,points:8,requires:['port']},
 manufacture:{cost:12,crew:6,min:2,points:5},
 university:{cost:16,crew:6,min:2,points:8,requires:['school']},
 hospital:{cost:10,crew:4,min:2,points:5},
 housing:{cost:10,crew:6,min:2,points:5,housing:30},
 bank:{cost:14,crew:4,min:3,points:8,requires:['port']},
 exchange:{cost:16,crew:6,min:3,points:8,requires:['bank']},
 square:{cost:18,crew:8,min:3,points:8},
 housing2:{cost:14,crew:6,min:3,points:5,housing:30,requires:['housing']},
 academy:{cost:18,crew:6,min:4,points:10,requires:['university']},
 offices:{cost:20,crew:8,min:4,points:12,requires:['capital']}
};
const ranks=[['medieval',0],['renaissance',70],['mercantile',115],['great',180],['modern',250]];

function initial(){
 return {grain:30,coins:8,people:40,trust:60,knowledge:4,artisans:0,merchants:0,land:32,reclaimed:0,built:{},capital:false};
}

const has=(s,id)=>id==='capital'?s.capital:Boolean(s.built[id]);
function count(s,id){if(id==='reclaim')return s.reclaimed;return s.built[id]?1:0;}
function canBuild(s,id,level=4){
 const p=catalogue[id];if(!p)return {ok:false,why:'unknown'};
 if(level<p.min)return {ok:false,why:'later'};
 if(count(s,id)>=(p.repeat??1))return {ok:false,why:'done'};
 const missing=(p.requires??[]).find(r=>!has(s,r));
 if(missing)return {ok:false,why:'requires',missing};
 if(s.coins<p.cost)return {ok:false,why:'cost',cost:p.cost};
 return {ok:true};
}
function housing(s){return params.baseHousing+Object.keys(s.built).reduce((n,id)=>n+(catalogue[id]?.housing??0),0);}
function artisanCap(s){return s.built.manufacture?Math.floor(s.people/3):3;}
function merchantCap(s){return s.built.port?Math.max(2,Math.floor(s.people/10))+(s.built.shipyard?4:0):0;}
function points(s){
 return s.people+2*(s.artisans+s.merchants)+Math.min(30,Math.floor(s.knowledge/4))+Object.keys(s.built).reduce((n,id)=>n+(catalogue[id]?.points??0),0)+(s.capital?10:0);
}
function rank(s){const p=points(s);let r=ranks[0];for(const x of ranks)if(p>=x[1])r=x;const i=ranks.indexOf(r);return {id:r[0],index:i,points:p,next:ranks[i+1]?.[1]??null,nextId:ranks[i+1]?.[0]??null};}
// Con il porto il grano arriva anche per mare (dal Nord Europa, dal Mediterraneo): costa un ducato in meno.
function buyPrice(level,weather,port=false){return params.buyPrice[Math.min(level,4)]+(weather==='poor'?params.poorExtra:0)-(port?1:0);}
function sellPrice(s,level){return (s.built.port?params.sellPricePort:params.sellPrice)+params.sellInflation[Math.min(level,4)];}
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
const nn=n=>Number.isFinite(n)&&n>=0;

// policy: {project, work:'artisans'|'merchants'|'fields', grain:'sell'|'buy'|'share', community:'feast'|'corvee'|'tax'|'guard',
//          lord:'gift'|'plead', knowledge:'print'|'teach'}
// context: {weather, sack:boolean, level, habit:[chiavi ripetute], effects:{grain,coins,trust,people,knowledge,artisans,merchants,yieldMult,tradeMult,build,capital}}
function cycle(state,policy={},context={}){
 const s=structuredClone(state),notes=[],level=context.level??0,fx=context.effects??{},habit=context.habit??[];
 const weather=params.weather[context.weather??'fair'];if(!weather)throw Error('invalid weather');
 const opening={grain:s.grain,coins:s.coins,people:s.people,trust:s.trust,knowledge:s.knowledge};
 const flow={harvest:0,tribute:0,bought:0,sold:0,eaten:0,shared:0,spoiled:0,raided:0,income:0,lordCoins:0,spent:0,upkeep:0,grown:0,lost:0,learned:0};
 let trust=0;

 // 1. Effetti della decisione o dell'imprevisto del turno. Con l'ospedale le perdite di abitanti per malattia si dimezzano.
 const peopleFx=(fx.people??0)<0&&s.built.hospital?Math.ceil(fx.people/2):(fx.people??0);
 if(peopleFx!==(fx.people??0))notes.push('hospital');
 s.grain=Math.max(0,s.grain+(fx.grain??0));s.coins=Math.max(0,s.coins+(fx.coins??0));
 s.people=Math.max(10,s.people+peopleFx);trust+=fx.trust??0;
 s.knowledge=Math.max(0,s.knowledge+(fx.knowledge??0));
 s.artisans=Math.max(0,s.artisans+(fx.artisans??0));s.merchants=Math.max(0,s.merchants+(fx.merchants??0));
 if(fx.build&&!s.built[fx.build]){s.built[fx.build]=true;notes.push('built:'+fx.build);}
 if(fx.capital){s.capital=true;notes.push('capital');}
 if(fx.merchants&&!s.built.port)s.merchants=Math.min(s.merchants,2);

 // 2. Cantiere: si paga subito e toglie braccia al contado in questo turno
 let crew=0,built=null;
 if(policy.project){
  const c=canBuild(s,policy.project,level);if(!c.ok)throw Error('cannot build '+policy.project+': '+c.why);
  const p=catalogue[policy.project];s.coins-=p.cost;flow.spent+=p.cost;
  crew=policy.community==='corvee'?0:p.crew;built=policy.project;
 }
 if(policy.community==='guard')crew+=params.guardCrew;
 if(policy.community==='corvee'){if(!policy.project)throw Error('corvee needs a project');trust-=params.corvee.trust;}

 // 3. Lavoro: artigiani e mercanti
 if(policy.work==='artisans'){const before=s.artisans;s.artisans=Math.min(artisanCap(s),s.artisans+3);if(s.artisans===before)throw Error('no room for artisans');}
 if(policy.work==='merchants'){if(!s.built.port)throw Error('merchants need the port');const before=s.merchants;s.merchants=Math.min(merchantCap(s),s.merchants+2);if(s.merchants===before)throw Error('no room for merchants');}
 if(policy.work==='fields'){if(!s.artisans&&!s.merchants)throw Error('nobody to send back');s.artisans=Math.floor(s.artisans/2);s.merchants=Math.floor(s.merchants/2);}
 const farmers=Math.max(0,s.people-s.artisans-s.merchants-crew);

 // 4. Raccolto del contado
 const perFarmer=(params.yieldBase+(s.built.canals?params.canalsBonus:0)+(s.built.maize?params.maizeBonus:0))*weather*(fx.yieldMult??1);
 flow.harvest=Math.floor(Math.min(farmers,s.land)*perFarmer+Math.max(0,farmers-s.land)*params.extraFarmer*weather);
 if(policy.lord==='plead'&&context.weather!=='poor')throw Error('plead only in poor years');
 const lordShare=params.tribute[Math.min(level,params.tribute.length-1)];
 const share=s.capital?params.tributeCapital:policy.lord==='gift'||policy.lord==='plead'?params.tributeGift:lordShare;
 if(policy.lord==='plead')trust-=2;
 flow.tribute=Math.round(flow.harvest*share);
 s.grain+=flow.harvest-flow.tribute;
 if(policy.lord==='gift'){if(s.coins<params.gift.coins)throw Error('gift unaffordable');s.coins-=params.gift.coins;flow.spent+=params.gift.coins;}

 // 5. Saccheggio di eserciti di passaggio: i bastioni proteggono, la milizia limita i danni
 if(context.sack&&!s.built.bastions){const g=policy.community==='guard'?.1:.3;flow.raided=Math.floor(s.grain*g);s.grain-=flow.raided;const c=Math.floor(s.coins*g*.66);s.coins-=c;flow.raidedCoins=c;}

 // 6. Botteghe e commerci; il sapere li rende più produttivi; il principe prende la sua parte in ducati
 const tradeMult=(fx.tradeMult??1)*(1+Math.min(params.knowledgeTradeMax,s.knowledge/params.knowledgeTrade));
 const infl=params.goodsInflation[Math.min(level,4)];
 const artisanEach=infl+params.artisanIncome+(s.built.manufacture?params.manufactureBonus:0)+(s.built.port?1:0);
 const merchantEach=infl+(s.built.port?params.merchantIncomePort:params.merchantIncome)+(s.built.shipyard?params.shipyardBonus:0)+(s.built.exchange?params.exchangeBonus:0);
 flow.income=Math.floor((s.artisans*artisanEach+s.merchants*merchantEach)*tradeMult*(s.built.bank?params.bankMult:1));
 flow.lordCoins=s.capital?Math.min(params.capitalRent,flow.income):Math.floor(flow.income*params.lordCoinShare);
 s.coins+=flow.income-flow.lordCoins;
 const habitual=k=>habit.includes(k);
 if(policy.community==='tax'){const t=Math.floor(s.people/5);s.coins+=t;flow.tax=t;trust-=params.tax.trust*(habitual('tax')?2:1);}
 if(policy.community==='feast'){if(s.coins<params.feast.coins)throw Error('feast unaffordable');s.coins-=params.feast.coins;flow.spent+=params.feast.coins;trust+=habitual('feast')?params.feast.trust/2:params.feast.trust;}
 if(policy.knowledge==='print'){if(!s.built.press)throw Error('print needs the press');s.coins+=params.print.coins;flow.books=params.print.coins;s.knowledge+=params.print.knowledge;flow.learned+=params.print.knowledge;}
 if(policy.knowledge==='teach'){if(!s.built.school)throw Error('teach needs the school');if(s.coins<params.teach.coins)throw Error('teach unaffordable');s.coins-=params.teach.coins;flow.spent+=params.teach.coins;s.knowledge+=params.teach.knowledge;flow.learned+=params.teach.knowledge;trust+=params.teach.trust;}

 // 7. Comprare grano prima di mangiare
 const need=s.people;
 const price=buyPrice(level,context.weather,Boolean(s.built.port));
 if(policy.grain==='buy'){const want=Math.max(0,need+Math.ceil(need/4)-s.grain);flow.bought=Math.min(want,Math.floor(s.coins/price));s.coins-=flow.bought*price;s.grain+=flow.bought;flow.boughtCost=flow.bought*price;}

 // 8. Pane
 flow.eaten=Math.min(s.grain,need);s.grain-=flow.eaten;
 const gap=need-flow.eaten;
 if(policy.grain==='share'){flow.shared=Math.min(s.grain,Math.ceil(s.people/5));s.grain-=flow.shared;trust+=flow.shared?(habitual('share')?params.share.trust/2:params.share.trust):0;}

 // 9. Vendere ciò che supera la riserva (mezzo anno di pane)
 if(policy.grain==='sell'){flow.sold=Math.max(0,s.grain-Math.ceil(s.people/2));s.grain-=flow.sold;flow.soldFor=Math.floor(flow.sold*sellPrice(s,level)*(fx.tradeMult??1));s.coins+=flow.soldFor;}

 // 10. Manutenzione dal terzo capitolo; il grano oltre la capacità dei magazzini va perso
 if(level>=2){flow.upkeep=Math.min(s.coins,Object.keys(s.built).filter(id=>catalogue[id]?.points).length);s.coins-=flow.upkeep;}
 const cap=s.built.warehouse?params.warehouseStorage:params.storage;
 if(s.grain>cap){flow.spoiled=s.grain-cap;s.grain=cap;}

 // 11. Il cantiere è finito
 if(built){if(built==='reclaim'){s.reclaimed+=1;s.land+=8;}else s.built[built]=true;notes.push('built:'+built);}

 // 12. Popolazione
 if(gap>0){flow.lost=Math.ceil(gap*params.famineLoss);s.people=Math.max(10,s.people-flow.lost);}
 else{
  const immigration=(s.built.port?2:0)+(s.built.exchange?3:0)+(s.capital?3:0)+(s.trust>=65?1:0);
  const room=Math.max(0,housing(s)-s.people);
  const births=Math.round(s.people*params.growth*(s.grain>=s.people/4?1:.4));
  if(s.grain<s.people/4)notes.push('tight');
  flow.grown=Math.min(room,births+immigration);
  if(room<=births)notes.push('crowded');
  s.people+=flow.grown;
 }
 const maxSpecial=Math.floor(s.people*.6);
 if(s.artisans+s.merchants>maxSpecial){const k=maxSpecial/(s.artisans+s.merchants);s.artisans=Math.floor(s.artisans*k);s.merchants=Math.floor(s.merchants*k);}

 // 13. Sapere: stamperia, scuola, università e accademia producono conoscenza ogni turno
 const gain=Object.entries(params.knowledgeGain).reduce((n,[id,v])=>n+(s.built[id]?v:0),0);
 s.knowledge+=gain;flow.learned+=gain;

 // 14. Concordia: la fame pesa più di tutto; i guadagni rallentano quando è già alta
 if(gap>0)trust-=Math.min(15,2+2*Math.ceil(gap/4));
 if(s.built.square)trust+=1;
 if(s.built.hospital)trust+=1;
 if(context.weather==='poor'&&share>=lordShare)trust-=2;
 if(s.people>=housing(s))trust-=3;
 trust-=Math.round((s.trust-50)/10);
 if(flow.raided)trust-=3;
 const t0=s.trust;
 s.trust=clamp(trust>0?t0+trust*(100-t0)/50:t0+trust);

 if(![s.grain,s.coins,s.people,s.knowledge].every(nn))throw Error('negative stock');
 return {state:s,flow,gap,need,farmers,crew,built,notes,opening,trustChange:s.trust-t0,storage:cap,weather:context.weather??'fair'};
}

return {params,catalogue,ranks,initial,cycle,canBuild,housing,artisanCap,merchantCap,points,rank,has,buyPrice,sellPrice};
});
