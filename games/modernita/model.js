// View model di "Modernità": funzioni pure (nessun DOM) che trasformano stato e scelte in strutture da disegnare.
// Il motore (economy.js, campaign.js) non viene modificato: dove non basta, il livello di vista aggira il limite.
import {start,current,available,preview,previewOrder,advance,outlook,calendar,levels,actions,dilemmas,crises,sectors} from './campaign.js';
import {catalogue,regimes,visibleGroups,groupsByLevel,initial} from './economy.js';
import {lowest} from '../../src/economy/relations.js';

export const SAVE_KEY='modernita.v1';
export const MAX_TURNS=20;
export const STOCKS=['food','goods','trade','cash'];
export const MAIN=['food','goods','trade','cash','consent','tension'];
export const SECONDARY=['debt','price','workforce','knowledge'];
export const REGIME_KINDS=['labor','guild','press','fiscal'];
export const labelKey=id=>(STOCKS.includes(id)?'resource.':'indicator.')+id;
export const value=(e,id)=>e.stocks[id]??e[id];

// Soglie di allerta: il segno "!" e il testo `danger.<id>` compaiono oltre la soglia.
export const THRESHOLDS={food:{below:20},goods:{below:8},cash:{below:10},consent:{below:30},tension:{atLeast:55},workforce:{below:60}};
export function alertOf(id,n){const th=THRESHOLDS[id];if(!th)return false;return th.below!==undefined?n<th.below:n>=th.atLeast;}
// Per la tensione un aumento e' un peggioramento: il segno del giudizio e' invertito.
export const tone=(id,delta)=>delta===0?'neutral':((id==='tension')===(delta<0))?'good':'bad';

export function indicatorRow(e,id,before=null){
 const n=value(e,id),delta=before?n-value(before,id):null;
 return {id,label:labelKey(id),value:n,delta,tone:delta===null?null:tone(id,delta),alert:alertOf(id,n),alertKey:THRESHOLDS[id]?'danger.'+id:null};
}
// Indicatori principali, secondari e regimi correnti; con `before` calcola variazioni (anteprima o resoconto).
export function indicators(e,before=null){
 return {
  main:MAIN.map(id=>indicatorRow(e,id,before)),
  secondary:SECONDARY.map(id=>indicatorRow(e,id,before)),
  regimes:REGIME_KINDS.map(kind=>({kind,value:e[kind],key:'regime.'+kind+'.'+e[kind],changed:!!before&&before[kind]!==e[kind]}))
 };
}
export const regimeChanges=(before,after)=>REGIME_KINDS.filter(k=>before[k]!==after[k]).map(kind=>({kind,from:before[kind],to:after[kind],key:'regime.'+kind+'.'+after[kind]}));

// Prospettiva del turno: cio' che il giocatore puo' sapere prima di decidere.
export function outlookView(s){
 const o=outlook(s);if(!o)return null;
 return {demand:o.externalDemand,foodNeed:o.foodNeed,goodsNeed:o.goodsNeed,harvestKey:'outlook.harvest.'+o.harvest,epidemic:o.epidemic,uncertain:available(s).some(a=>a.id==='venture'),foodWarningKey:o.foodWarning?'outlook.food.'+o.foodWarning:null};
}

// Cause di un resoconto o di un'anteprima, in ordine di importanza. Voci: {key,params}; `params.project` e' un id da tradurre.
export function reasons(result,limit=4){
 const out=[],g=result.gaps??{};
 if(g.food>0)out.push({key:'reason.food',params:{n:g.food}});
 if(g.goods>0)out.push({key:'reason.goods',params:{n:g.goods}});
 if(result.unpaid>0)out.push({key:'reason.unpaid',params:{n:result.unpaid}});
 const c=result.consentChange;
 if(c)out.push({key:c<0?'reason.consentDown':'reason.consentUp',params:{n:Math.abs(c)}});
 if(result.health>0)out.push({key:'reason.health',params:{}});
 if(result.completed)out.push({key:'reason.completed',params:{project:result.completed}});
 if(result.spoiled>0)out.push({key:'reason.spoiled',params:{n:result.spoiled}});
 const p=result.population;
 if(p)out.push({key:'reason.population',params:{births:p.births,deaths:p.deaths,arrivals:p.arrivals,departures:p.departures}});
 const tr=result.trade;
 if(tr){if(tr.unsold>0)out.push({key:'reason.unsold',params:{n:tr.unsold}});else if(tr.sold>0)out.push({key:'reason.sold',params:{n:tr.sold}});}
 if(!out.length)out.push({key:'reason.stable',params:{}});
 return out.slice(0,limit);
}
export function reasonText(item,t){
 const params={...item.params};
 if(params.project!==undefined)params.project=t('project.'+params.project);
 return t(item.key,params);
}

// Copertura dei fabbisogni. La vendita esterna e' separata e neutra: non vendere non e' una carenza.
export function coverage(result){
 const n=result.needs;if(!n)return null;
 const row=id=>{const need=n[id],got=Math.max(0,need-(result.gaps[id]??0));return {id,key:'cover.'+id,need,got,short:got<need};};
 return {food:row('food'),goods:row('goods'),external:{id:'external',key:'cover.external',demand:n.external,sold:result.trade.sold,short:false}};
}

// Ordini per settore. Il motore non assegna `balanced` a nessun settore (e' un piano di lavoro generale): la vista lo mostra nei tre
// settori produttivi; ogni altro ordine non mappato cade in `city`.
const EXTRA={balanced:['farm','workshops','trade']};
export const sectorIds=Object.keys(sectors);
export function sectorsOf(id){
 const found=sectorIds.filter(k=>sectors[k].includes(id));
 for(const k of EXTRA[id]??[])if(!found.includes(k))found.push(k);
 return found.length?found:['city'];
}
export function ordersBySector(s){
 const ids=available(s).map(a=>a.id);
 return Object.fromEntries(sectorIds.map(k=>[k,ids.filter(id=>sectorsOf(id).includes(k))]));
}
const keyOf=a=>Object.keys(a.policy)[0];
// Stato di ogni ordine disponibile: scelto, disabilitato con motivo, costo, effetti stimati e settori.
export function orderStates(s,selected,decision){
 const t=current(s);if(!t)return [];
 const orders=available(s),locked=!!t.dilemma&&decision===null;
 return orders.map(a=>{
  const chosen=selected.includes(a.id);
  const conflict=selected.some(x=>x!==a.id&&keyOf(orders.find(o=>o.id===x)??{policy:{}})===keyOf(a));
  const reason=chosen?null:locked?'order.disabled.dilemma':selected.length>=2?'order.disabled.limit':conflict?'order.disabled.conflict':null;
  return {id:a.id,chosen,disabled:!chosen&&!!reason,reason,project:a.policy.project??null,cost:a.policy.project?catalogue[a.policy.project].cost:null,effect:previewOrder(s,a.id,decision),sectors:sectorsOf(a.id)};
 });
}
export const effectChips=effect=>effect?['food','goods','trade','cash','consent','tension'].filter(id=>effect[id]!==0).map(id=>({id,label:labelKey(id),delta:effect[id],tone:tone(id,effect[id])})):[];
// Anteprima valida solo con due ordini compatibili e, se c'e', la decisione del dilemma.
export function tryPreview(s,selected,decision){
 const t=current(s);
 if(!t||selected.length!==2||(t.dilemma&&decision===null))return null;
 try{return preview(s,selected,decision);}catch{return null;}
}
// Un'opzione puo' sostituire il piano di lavoro scelto (vedi il dilemma del credito): la vista lo dichiara.
export const overridesWork=option=>!!option?.work;

// Gruppi sociali visibili al livello corrente; il gruppo con la relazione piu' bassa e il settore pertinente.
export const groupSector={owners:'city',peasants:'farm',clergy:'knowledge',artisans:'workshops',merchants:'trade',laborers:'workshops',technicians:'knowledge'};
export function groupsView(s){
 const t=current(s),ids=visibleGroups(t?t.level:levels.length-1),rel=s.economy.relations;
 if(!ids.length)return null;
 const low=lowest(rel,ids);
 return {visible:ids,lowest:{id:low,relation:rel[low],sector:groupSector[low],key:'group.'+low,requestKey:'group.'+low+'.request'}};
}

// Edifici e stato sintetico dei settori per la mappa.
export const buildingZone={market:'trade',warehouse:'farm',hospital:'city',school:'knowledge',bank:'city',press:'knowledge',port:'trade',offices:'city'};
export function buildings(s){
 const p=s.economy.projects,out=Object.entries(p.built).map(([id,condition])=>({id,zone:buildingZone[id],state:condition>0?'built':'ruin',condition}));
 if(p.site)out.push({id:p.site.id,zone:buildingZone[p.site.id],state:'site',remaining:p.site.remaining,work:catalogue[p.site.id].work});
 return out;
}
const active=(s,id)=>(s.economy.projects.built[id]??0)>0;
// Stima di vista del trasporto (non e' nello stato del motore): lavoro al commercio per 3, piu' mercato e porto attivi.
export const logistics=s=>(s.policy.work?.trade??0)*3+(active(s,'market')?6:0)+(active(s,'port')?10:0);
export function sectorStatus(s,id){
 const e=s.economy;
 const n={farm:e.stocks.food,workshops:s.policy.exportShare??30,trade:logistics(s),knowledge:e.knowledge,city:e.debt}[id];
 return {key:'board.state.'+id,n};
}
export function boardView(s){
 const by=ordersBySector(s),b=buildings(s);
 return sectorIds.map(id=>({id,orders:by[id].length,status:sectorStatus(s,id),buildings:b.filter(x=>x.zone===id)}));
}
// Passo del tutorial del primo turno: 0 decisione, 1 primo ordine, 2 secondo ordine, 3 lettura degli indicatori.
export const tutorialStep=(hasDilemma,decision,count)=>(hasDilemma&&decision===null)?0:count===0?1:count===1?2:3;

// Salvataggio: solo i comandi, il seed resta fuori dal motore. Il caricamento rigioca i comandi con `advance`.
export function serialize(s){return {version:1,game:'modernita',seed:s.seed,commands:s.history.map(h=>({ids:h.ids,decision:h.decision}))};}
export function restore(data){
 if(!data||data.version!==1||data.game!=='modernita'||!Array.isArray(data.commands)||data.commands.length>MAX_TURNS)throw Error('save');
 let s=start(data.seed);
 for(const cmd of data.commands)s=advance(s,cmd.ids,cmd.decision);
 return s;
}

// Prima coppia di ordini valida e prima opzione del dilemma: serve alle partite guidate dal solo view model.
export function firstValid(s){
 const t=current(s),decision=t.dilemma?t.dilemma.options[0].id:null,a=available(s);
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const ids=[a[i].id,a[j].id];if(tryPreview(s,ids,decision))return {ids,decision};}
 return null;
}

// Chiavi di testo richieste dall'interfaccia, ricavate dai dati del motore (statiche e dinamiche).
export function textKeys(){
 const k=[];
 for(const t of calendar)k.push(t.news);
 for(const [id] of levels)k.push('level.'+id,'level.'+id+'.body','objective.'+id);
 for(const a of actions)k.push('action.'+a.id,'action.'+a.id+'.hint');
 for(const d of dilemmas){k.push('dilemma.'+d.id);for(const o of d.options)k.push('dilemma.'+d.id+'.'+o.id,'dilemma.'+d.id+'.'+o.id+'.effect');}
 for(const c of crises)k.push('crisis.'+c.id);
 for(const e of ['collapse','conflict','debt','strained','resilient'])k.push('ending.'+e,'ending.'+e+'.body');
 for(const p of ['agrarian','artisan','mercantile','mixed'])k.push('profile.'+p,'profile.'+p+'.body');
 for(const g of groupsByLevel.flat())k.push('group.'+g,'group.'+g+'.request');
 for(const p of Object.keys(catalogue))k.push('project.'+p);
 for(const id of MAIN.concat(SECONDARY))k.push(labelKey(id));
 for(const id of STOCKS)k.push('resource.'+id+'.explain');
 for(const id of Object.keys(THRESHOLDS))k.push('danger.'+id);
 for(const id of ['consent','tension','debt','price','workforce','knowledge','labor','guild','press','fiscal'])k.push('indicator.'+id+'.explain');
 for(const [kind,vals] of Object.entries(regimes)){k.push('indicator.'+kind);for(const v of vals)k.push('regime.'+kind+'.'+v);}
 for(const id of sectorIds)k.push('sector.'+id,'sector.help.'+id,'board.state.'+id);
 for(const key of ['food','goods','unpaid','consentDown','consentUp','health','completed','spoiled','population','unsold','sold','stable'])k.push('reason.'+key);
 for(const key of ['food','goods','external'])k.push('cover.'+key);
 k.push('outlook.title','outlook.harvest.poor','outlook.harvest.fair','outlook.harvest.good','outlook.epidemic','outlook.ventureRisk','outlook.food.low','outlook.food.critical','outlook.demand','outlook.need');
 k.push('alarm.warn','alarm.why','bar.empty','bar.one','bar.ready','bar.dilemma','bar.remove');
 k.push('chapter.met','chapter.missed','chapter.resultTitle','chapter.start');
 k.push('summary.compare','summary.start','summary.end','summary.facts','summary.chapters','summary.years','summary.year','summary.met','summary.missed','summary.question','summary.profile','summary.regimes','happened.regime');
 k.push('fact.food','fact.goods','fact.tension','fact.consent','fact.debt','fact.built','fact.builtNone','fact.orders','fact.workforce','fact.knowledge','fact.sold');
 k.push('intro.skip','intro.indicators','order.why','order.disabled.dilemma','order.disabled.limit','order.disabled.conflict');
 k.push('tutorial.skip','tutorial.next','guide.step','guide.0','guide.1','guide.2','guide.3');
 k.push('preview.heading','happened.title','trade.note','dilemma.override','dilemma.choose','news.heading','metrics.secondary','metrics.regimes','metrics.preview','metrics.main','metrics.change');
 k.push('social.title','social.relation','social.inspect','social.note');
 k.push('board.orders','board.map','board.site','board.ruin');
 k.push('home.how.0','home.how.1','home.how.2','home.title','home.body','home.start','home.resume','restart','restartConfirm','saveWarning','continue','confirm','unavailable','finished','orders','board','allOrders','ordersSelected','effects.hint','effects.none','projectCost','projectRemaining','projectProgress','turn','year','title','preview','state','economicDetails');
 for(const i of [0,1,2])k.push('prologue.'+i+'.title','prologue.'+i+'.body');
 k.push('objective.prize');
 return [...new Set(k)];
}
