import {code as classCode,join,sync} from './classroom.js';
import {catalogue} from './economy.js';
import {board,plate,sceneState} from './board.js?v=rc6';
import {start,current,available,preview,previewOrder,advance,summary,calendar,outlook} from './campaign.js?v=rc6';
import {translator,applyLanguage} from '../../src/i18n/index.js';

const dictionaries=Object.fromEntries(await Promise.all(['it','ar'].map(async l=>[l,await (await fetch('./locales/'+l+'.json?v=rc6')).json()])));
const key='guerra-3info:replay:v3'+(classCode?':'+classCode:'');
const root=document.querySelector('#game');
const PROLOGUE=4;
const INDICATORS=['food','supplies','cash','consent','tension'];
// Ordini mostrati nella vista di un settore (possono comparire in più settori) e settore principale per il raggruppamento.
const sectorActions={farm:['farm-first','balanced','imports','ration'],industry:['industry-first','factory','military','civil','peace-production','wages','negotiate'],transport:['transport-first','rail','balanced','maintenance'],school:['school-hospital','keep-school','restore-school','build-hospital'],state:['loan','balanced','negotiate','wages','tax','ration'],army:['military','civil','peace-production','build-hospital']};
const primary={'farm-first':'farm',imports:'farm',ration:'farm','industry-first':'industry',factory:'industry',military:'industry',civil:'industry','peace-production':'industry','transport-first':'transport',balanced:'transport',rail:'transport',maintenance:'transport','school-hospital':'school','keep-school':'school','restore-school':'school','build-hospital':'school',loan:'state',tax:'state',negotiate:'state',wages:'state'};
const groupOrder=['farm','industry','transport','school','state'];

let identity=null,lang='it',s=start(),selected=[],decision=null,last=null,warning=false,t,sector='all',screen='home',prologue=0,skipTutorial=false,coachStep=-1;
try{
 lang=localStorage.getItem(key+':lang')==='ar'?'ar':'it';
 skipTutorial=localStorage.getItem(key+':tutorial')==='skip';
 const raw=localStorage.getItem(key);
 if(raw){
  const data=JSON.parse(raw);
  if(data.version!==3||!Array.isArray(data.commands)||data.commands.length>20)throw Error('save');
  let restored=start(data.seed);
  for(const cmd of data.commands)restored=advance(restored,cmd.ids,cmd.decision);
  s=restored;
 }
}catch{warning=true;}

function el(tag,txt,parent=root){const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;parent.append(e);return e;}
function button(txt,fn,parent=root,disabled=false){const b=el('button',txt,parent);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
function save(){
 if(identity&&s.index>0)sync(identity,s.index,!current(s)).catch(()=>{warning=true;render();});
 try{localStorage.setItem(key,JSON.stringify({version:3,seed:s.seed,commands:s.history.map(h=>({ids:h.ids,decision:h.decision}))}));warning=false;}catch{warning=true;}
}
const number=n=>new Intl.NumberFormat(lang).format(n);
const yearText=y=>String(y); // gli anni non hanno separatore delle migliaia
// Segno e numero restano uniti anche in arabo (isolamento bidirezionale sinistra-destra).
const signed=n=>'\u2066'+(n>0?'+':n<0?'−':'')+number(Math.abs(n))+'\u2069';
// Per la tensione un aumento è un peggioramento.
const tone=(id,delta)=>delta===0?'neutral':((id==='tension')===(delta<0))?'good':'bad';
const value=(state,id)=>state.stocks[id]??state[id];

// Soglie di allerta mostrate con un segno testuale oltre al colore.
const danger=(id,n)=>({food:n<20,supplies:n<8,cash:n<10,consent:n<30,tension:n>=55}[id]);
// Cinque indicatori; con `before` mostra la variazione (anteprima o resoconto).
function metrics(state,parent,before=null,{preview:isPreview=false}={}){
 const g=el('div',null,parent);g.className='metrics-grid'+(isPreview?' is-preview':'');g.setAttribute('role','group');g.setAttribute('aria-label',t(isPreview?'preview':'title'));
 for(const id of INDICATORS){
  const a=el('div',null,g),n=value(state,id);
  el('small',t(id),a);el('strong',number(n),a);
  if(!before&&danger(id,n)){a.classList.add('danger');el('span','!',a).className='danger-mark';a.title=t('danger.'+id);}
  if(before){const d=n-value(before,id);el('span',signed(d),a).className='delta '+tone(id,d);}
 }
}

// Elenco delle cause di un turno, al massimo quattro, in ordine di importanza.
function feedback(result,parent,{stocks=result.state?.stocks,consentChange=result.consentChange}={}){
 const messages=[];
 for(const [id,n] of Object.entries(result.gaps??{}))if(n>0)messages.push(t('reason.'+id,{n}));
 if(result.unpaid>0)messages.push(t('reason.unpaid',{n:result.unpaid}));
 if(consentChange)messages.push(t(consentChange<0?'reason.consentDown':'reason.consentUp',{n:Math.abs(consentChange)}));
 if(result.health>0)messages.push(t('reason.health'));
 if(result.completed?.length||typeof result.completed==='string')messages.push(t('reason.project'));
 if(stocks){if(stocks.food<15)messages.push(t('reason.lowFood'));if(stocks.supplies<8&&!(result.gaps?.front>0))messages.push(t('reason.lowSupplies'));}
 if(!messages.length)messages.push(t('reason.stable'));
 const list=el('ul',null,parent);list.className='feedback-list';
 for(const msg of messages.slice(0,4))el('li',msg,list);
}

function effectChips(effect,parent){
 const row=el('span',null,parent);row.className='effect-row';
 const items=effect?INDICATORS.filter(id=>effect[id]!==0):[];
 if(!items.length){el('span',t('effects.none'),row).className='effect-none';return;}
 for(const id of items){const chip=el('span',t(id)+' '+signed(effect[id]),row);chip.className='effect '+tone(id,effect[id]);}
}

function workPlan(parent){
 const chosen=available(s).filter(a=>selected.includes(a.id));
 const work=chosen.find(a=>a.policy.work)?.policy.work??s.policy.work;
 const panel=el('details',null,parent);panel.className='work-detail';
 el('summary',t('workPlan')+' · '+t('plan.current',s.policy.work),panel);
 for(const id of ['farm','industry','transport','construction']){
  const row=el('div',null,panel);row.className='work-row';el('span',t(id),row);
  const meter=el('meter',null,row);meter.min=0;meter.max=100;meter.value=work[id];el('strong',number(work[id]),row);
 }
 el('p',t('plan.persist'),panel);
}
function projectPanel(parent){
 const site=s.economy.projects.site;
 if(site){
  const panel=el('section',null,parent);panel.className='project-progress';
  el('strong',t('projectProgress')+' · '+t(site.id),panel);
  const progress=el('progress',null,panel);progress.max=catalogue[site.id].work;progress.value=progress.max-site.remaining;
  el('span',t('projectRemaining',{n:site.remaining}),panel);
 }
}

function socialPanel(parent){
 const e=s.economy;
 const voices=[['families',e.relations.families<60||e.stocks.food<25,'food'],['workers',e.tension>=40||e.relations.workers<60,'work'],['soldiers',e.relations.soldiers<60||e.stocks.supplies<15,'front']].filter(v=>v[1]);
 if(!voices.length)return;
 const panel=el('section',null,parent);panel.className='social-dispatch';el('h2',t('social.title'),panel);
 const [group,,kind]=voices[0],item=el('div',null,panel);item.className='social-voice';
 el('strong',t('social.group.'+group),item);el('p',t('social.request.'+kind),item);
 if((e.pressure?.[kind==='work'?'civil':kind]??0)>=3)el('p',t('social.persistent'),item);
 const target=kind==='food'?'farm':kind==='work'?'industry':'army';
 button(t('social.inspect'),()=>{sector=target;render();document.querySelector('#orders-heading')?.scrollIntoView({block:'start'});},item);
}

// Quanto dei tre fabbisogni del turno viene coperto: barre con testo, così il risultato non dipende dal colore.
function coverage(result,parent){
 if(!result.needs)return;
 const box=el('div',null,parent);box.className='coverage';
 for(const id of ['food','front','civil']){
  const need=result.needs[id],got=Math.max(0,need-(result.gaps[id]??0));
  const row=el('div',null,box);row.className='cover-row'+(got<need?' short':'');
  el('span',t('cover.'+id,{a:number(got),b:number(need)}),row);
  const m=el('meter',null,row);m.min=0;m.max=Math.max(1,need);m.value=got;
 }
}
function outlookPanel(parent){
 const o=outlook(s);if(!o)return;
 const box=el('section',null,parent);box.className='outlook';
 el('strong',t('outlook.title'),box);
 const list=el('ul',null,box);
 el('li',t('outlook.front',{n:o.frontDemand}),list);el('li',t('outlook.food',{n:o.foodNeed}),list);
 const h=el('li',t('outlook.harvest.'+o.harvest),list);h.className='harvest-'+o.harvest;
}

function orderCard(a,parent,chosen,disabled){
 const wrap=el('div',null,parent);wrap.className='order-card'+(chosen?' chosen':'');
 const b=button('',()=>{selected=chosen?selected.filter(x=>x!==a.id):[...selected,a.id];render();},wrap,disabled);
 b.classList.add('explained-order');b.setAttribute('aria-pressed',String(chosen));
 el('span',t('action.'+a.id),b).className='order-title';
 const effect=previewOrder(s,a.id,decision);
 if(a.policy.project)el('span',t('projectCost',{n:catalogue[a.policy.project].cost}),b).className='order-cost';
 effectChips(effect,b);
 if(disabled&&!chosen)b.title=t(selected.length===2?'ordersSelected':'unavailable',{n:selected.length});
 // La spiegazione resta a portata di tocco ma non allunga la lista: si apre senza ridisegnare la pagina.
 const desc=el('p',t('action.desc.'+a.id),wrap);desc.className='order-description';desc.hidden=true;desc.id='desc-'+a.id;
 const info=el('button','?',wrap);info.type='button';info.className='info-toggle';info.setAttribute('aria-label',t('order.why')+' '+t('action.'+a.id));info.setAttribute('aria-expanded','false');info.setAttribute('aria-controls',desc.id);
 info.onclick=()=>{desc.hidden=!desc.hidden;info.setAttribute('aria-expanded',String(!desc.hidden));};
 wrap.insertBefore(info,desc);
}

function narrative(){
 const page=el('section',null);page.className='narrative-page';
 const turn=current(s)??{year:1919,id:'peace',level:5};
 const home=screen==='home',intro=screen==='prologue';
 const id=home?'home':intro?'prologue.'+prologue:'chapter.'+turn.id;
 el('div',home?'1914 — 1919':intro?number(prologue+1)+' / '+number(PROLOGUE):yearText(turn.year),page).className='narrative-kicker';
 if(intro){const dots=el('div',null,page);dots.className='dots';dots.setAttribute('role','img');dots.setAttribute('aria-label',number(prologue+1)+' / '+number(PROLOGUE));for(let i=0;i<PROLOGUE;i++)el('span',null,dots).className=i<=prologue?'on':'';}
 el('h1',t(id+'.title'),page);
 const art=el('div',null,page);art.className='narrative-art';
 const plateHost=el('div',null,art);plateHost.className='panorama';plateHost.setAttribute('role','img');plateHost.setAttribute('aria-label',t('board'));
 plate(plateHost,s,home?'all':intro?['transport','farm','state','all'][prologue]:['transport','school','industry','farm','state','army'][turn.level]);
el('p',t(id+'.body'),page).className='narrative-copy';
 if(intro&&prologue===PROLOGUE-1){const dl=el('dl',null,page);dl.className='indicator-help';for(const i of INDICATORS){el('dt',t(i),dl);el('dd',t('indicator.help.'+i),dl);}}
 if(home)el('p',t('home.how'),page).className='how-to';
 const done=screen==='chapter'?s.history.at(-1)?.chapter:null;
 if(done){const box=el('section',null,page);box.className='chapter-result '+(done.met?'met':'missed');el('strong',t('chapter.resultTitle')+' · '+t('level.'+done.id),box);el('p',t(done.met?'chapter.met':'chapter.missed'),box);}
 const b=button(t(home?(s.index?'home.resume':'home.start'):'continue'),()=>{
  if(home){screen=s.index?'game':'prologue';if(!s.index)prologue=0;}
  else if(intro){if(prologue<PROLOGUE-1)prologue++;else screen='chapter';}
  else screen='game';
  render();window.scrollTo(0,0);
 },page);b.className='primary';
 if(home&&s.index)button(t('restart'),reset,page);
 if(intro)button(t('intro.skip'),()=>{screen='chapter';render();window.scrollTo(0,0);},page).className='quiet';
}

// Schermata finale: finale qualitativo, confronto 1914/1919, fatti della propria partita.
function finalScreen(){
 const r=summary(s),f=r.facts,page=el('section',null);page.className='final-page';
 el('div',t('finished'),page).className='turn-kicker';
 el('h1',t('ending.'+r.ending+'.title'),page);
 el('p',t('ending.'+r.ending+'.body'),page).className='narrative-copy';
 el('p',t('ending.note'),page).className='project-note';
 el('h2',t('summary.compare'),page);
 el('p','1914',page).className='year-label';metrics(r.initial,page);
 el('p','1919',page).className='year-label';metrics(r.final,page,r.initial);
 el('h2',t('summary.facts'),page);
 const list=el('ul',null,page);list.className='feedback-list';
 el('li',t('fact.food',{n:f.foodShortTurns}),list);el('li',t('fact.front',{n:f.frontShortTurns}),list);el('li',t('fact.civil',{n:f.civilShortTurns}),list);
 el('li',t('fact.tension',{n:f.peakTension}),list);el('li',t('fact.consent',{n:f.lowestConsent}),list);el('li',t('fact.debt',{n:f.finalDebt}),list);
 el('li',t('fact.school.'+f.school),list);
 el('li',f.built.length?t('fact.built',{list:f.built.map(x=>t(x)).join(', ')}):t('fact.builtNone'),list);
 if(f.topOrders.length)el('li',t('fact.orders',{list:f.topOrders.map(x=>t('action.'+x)).join(', ')}),list);
 el('h2',t('summary.chapters'),page);
 const chapters=el('ul',null,page);chapters.className='feedback-list';
 for(const c of f.chapters)el('li',t('level.'+c.id)+': '+t(c.met?'summary.met':'summary.missed'),chapters);
 el('h2',t('summary.years'),page);
 const table=el('table',null,page);const head=el('tr',null,table);
 for(const h of [t('summary.year'),t('consent'),t('tension'),t('food')])el('th',h,head);
 const lastOf=new Map();calendar.forEach((c,i)=>{if(f.series[i])lastOf.set(c.year,f.series[i]);});
 for(const [year,v] of lastOf){const tr=el('tr',null,table);el('th',yearText(year),tr);for(const x of [v.consent,v.tension,v.food])el('td',number(x),tr);}
 el('p',t('summary.model'),page).className='project-note';
 el('p',t('summary.question'),page).className='news-context';
 button(t('restart'),reset,page).className='primary';
}

function render(){
 root.className='';
 t=translator(dictionaries,lang);applyLanguage(document.documentElement,lang);
 document.querySelector('#brand').textContent=t('title');document.title=t('title');
 for(const l of ['it','ar'])document.querySelector('#'+l).setAttribute('aria-pressed',String(lang===l));
 root.replaceChildren();
 if(classCode&&!identity){
  const p=el('section',null);
  el('h1',lang==='ar'?'الانضمام إلى الصف':'Entra nella classe',p);
  const field=el('input',null,p);field.placeholder=lang==='ar'?'رمز الطالب':'Codice studente';field.maxLength=24;
  const status=el('p','',p);
  button(lang==='ar'?'دخول':'Entra',async()=>{try{identity=await join(field.value.trim());if(!s.index)s=start(identity.seed);if(s.index>identity.revision)await sync(identity,s.index);render();}catch(e){status.textContent=e.message;}},p);
  return;
 }
 if(warning)el('p',t('saveWarning'));
 if(screen!=='game'){narrative();return;}
 const turn=current(s);
 if(!turn){finalScreen();return;}

 // Testata del turno
 const mast=el('section',null);mast.className='turn-mast';
 el('div',t('turn',{n:s.index+1,total:20}),mast).className='turn-kicker';
 const heading=el('div',null,mast);heading.className='turn-heading';
 el('span',yearText(turn.year),heading).className='year';el('h1',t('level.'+turn.id),heading);
 const news=el('details',null,mast);news.className='news';news.open=turn.season===1;
 el('summary',t(turn.news),news).className='news-title';
 el('p',t('context.'+turn.index),news).className='news-context';
 el('p',t('objective.'+turn.id),mast).className='phase-objective';
 el('p',t('objective.reward'),mast).className='objective-reward';
 outlookPanel(mast);

 // Anteprima o stato attuale: un solo gruppo di indicatori
 let result=null;
 if(selected.length===2&&(!turn.dilemma||decision!==null)){try{result=preview(s,selected,decision).result;}catch{result=null;}}
 if(result)metrics(result.state,root,s.economy,{preview:true});else metrics(s.economy,root,last?.before??null);
 if(result){const p=el('section',null);p.className='preview-reasons';el('strong',t('preview.heading'),p);coverage(result,p);feedback(result,p);}
 else if(last){const panel=el('section',null);panel.className='turn-feedback';el('h2',t('happened.title'),panel);feedback(last,panel,{stocks:last.after.stocks});if(s.index===1&&!skipTutorial)el('p',t('tutorial.next'),panel).className='project-note';}
 board(root,s,sector,t,id=>{sector=id;render();});
 if(s.alarm>0){const a=el('section',null);a.className='alarm-note';a.setAttribute('role','status');el('strong',t('alarm.warn',{n:s.alarm}),a);el('p',t('alarm.why'),a);}
 if(turn.crisis)el('p',t('crisis.'+turn.crisis)).className='crisis-note';

 if(turn.dilemma){
  const panel=el('section',null);panel.className='decision-panel';el('h2',t('dilemma.'+turn.dilemma.id),panel);
  for(const o of turn.dilemma.options){
   const b=button(t('dilemma.'+turn.dilemma.id+'.'+o.id),()=>{decision=o.id;render();},panel);
   b.setAttribute('aria-pressed',String(decision===o.id));
   el('span',t('dilemma.desc.'+turn.dilemma.id+'.'+o.id),b).className='order-description';
  }
 }
 const tutorialOn=s.index===0&&!skipTutorial;
 const step=decision===null?0:selected.length===0?1:selected.length===1?2:3;

 // Ordini raggruppati per settore
 const heading2=el('h2',t('orders'));heading2.id='orders-heading';
 el('p',t('effects.hint')).className='sector-help';
 if(sector!=='all')el('p',t('sector.help.'+sector)).className='sector-help';
 if(sector==='state'||sector==='all')socialPanel(root);
 projectPanel(root);workPlan(root);
 const orders=available(s);
 const keyOf=id=>Object.keys(orders.find(x=>x.id===id).policy)[0];
 const groups=sector==='all'?groupOrder:[sector];
 for(const g of groups){
  const items=sector==='all'?orders.filter(a=>primary[a.id]===g):orders.filter(a=>sectorActions[sector].includes(a.id)||selected.includes(a.id));
  if(!items.length)continue;
  if(sector==='all')el('h3',t(g==='school'?s.economy.school:g),root).className='order-group';
  const grid=el('div',null);grid.className='orders';
  for(const a of items){
   const chosen=selected.includes(a.id),conflict=selected.some(id=>id!==a.id&&keyOf(id)===keyOf(a.id));
   orderCard(a,grid,chosen,!chosen&&(selected.length===2||conflict));
  }
 }

 // Barra di conferma sempre raggiungibile
 const bar=el('div',null);bar.className='confirm-bar';
 const status=el('div',null,bar);status.className='bar-status';
 const hint=turn.dilemma&&decision===null?'bar.dilemma':selected.length===0?'bar.empty':selected.length===1?'bar.one':'bar.ready';
 el('span',t('ordersSelected',{n:selected.length})+' · '+t(hint),status);
 const chips=el('div',null,status);chips.className='chosen-row';
 if(tutorialOn){
  const tip=el('div',null);tip.className='coach-tip';tip.setAttribute('role','status');bar.insertBefore(tip,status);
  el('strong',t('guide.step',{n:step+1}),tip);el('span',t('guide.'+step),tip);
  button(t('tutorial.skip'),()=>{skipTutorial=true;try{localStorage.setItem(key+':tutorial','skip');}catch{/* ignorato */}render();},tip).className='quiet';
 }
 for(const id of selected)button(t('action.'+id)+' ×',()=>{selected=selected.filter(x=>x!==id);render();},chips).className='chosen-order';
 if(selected.length===2&&!result)el('span',t('unavailable'),status);
 const confirm=button(t('confirm'),()=>{
  const before=s.economy,oldLevel=current(s).level,done=preview(s,selected,decision).result;
  last={...done,before,after:done.state};
  s=advance(s,selected,decision);
  if(current(s)&&current(s).level!==oldLevel)screen='chapter';
  selected=[];decision=null;sector='all';save();render();window.scrollTo(0,0);
 },bar,!result);confirm.className='primary';
 button(t('restart'),reset,root).className='quiet';
 columns();
 if(tutorialOn)coach(step);
}
// Evidenzia l'elemento da usare nel passo corrente e lo porta in vista una sola volta.
function coach(step){
 document.querySelectorAll('.coach').forEach(n=>n.classList.remove('coach'));
 const target=[document.querySelector('.decision-panel'),document.querySelector('.orders'),document.querySelector('.orders'),document.querySelector('.metrics-grid')][step];
 if(!target)return;
 target.classList.add('coach');
 if(coachStep!==step){coachStep=step;target.scrollIntoView({block:step===3?'start':'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
}
// Su schermi larghi: scena e indicatori a sinistra, decisioni e ordini a destra. Su mobile le colonne si impilano.
function columns(){
 root.className='game';
 const left=document.createElement('div'),right=document.createElement('div');left.className='col-left';right.className='col-right';
 const lead=['.turn-mast','.metrics-grid','.poster-scene','.preview-reasons','.turn-feedback','.alarm-note','.crisis-note'];
 const nodes=[...root.children];
 for(const n of nodes)(lead.some(sel=>n.matches(sel))?left:right).append(n);
 root.append(left,right);
}

function reset(){
 if(classCode)return;
 if(!confirm(t('restartConfirm')))return;
 s=start();selected=[];decision=null;last=null;screen='home';prologue=0;sector='all';save();render();
}
document.querySelector('#brand').onclick=()=>{screen='home';render();window.scrollTo(0,0);};
for(const l of ['it','ar'])document.querySelector('#'+l).onclick=()=>{lang=l;try{localStorage.setItem(key+':lang',l);}catch{warning=true;}render();};
render();
