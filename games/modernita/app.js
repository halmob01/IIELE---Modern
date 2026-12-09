import {start,current,available,advance,summary,calendar} from './campaign.js?v=m1';
import {catalogue} from './economy.js?v=m1';
import {board} from './board.js?v=m1';
import {SAVE_KEY,MAX_TURNS,MAIN,SECONDARY,indicators,regimeChanges,outlookView,reasons,reasonText,coverage,orderStates,effectChips,sectorIds,sectorsOf,tryPreview,overridesWork,groupsView,serialize,restore,labelKey,tutorialStep} from './model.js?v=m1';
import {translator,applyLanguage} from '../../src/i18n/index.js';

const dictionaries=Object.fromEntries(await Promise.all(['it','ar'].map(async l=>[l,await (await fetch('./locales/'+l+'.json?v=m1')).json()])));
const root=document.querySelector('#game'),live=document.querySelector('#live');
const PROLOGUE=3;
const newSeed=()=>Date.now()%2**31; // il seed nasce solo qui: il motore non legge mai l'orologio

let lang='it',s=start(newSeed()),selected=[],decision=null,last=null,warning=false,t,sector='all',screen='home',prologue=0,skipTutorial=false,coachStep=-1,announced=null,announcedStep=-1,pendingFocus=false;
try{
 lang=localStorage.getItem(SAVE_KEY+':lang')==='ar'?'ar':'it';
 skipTutorial=localStorage.getItem(SAVE_KEY+':tutorial')==='skip';
}catch{/* localStorage non disponibile */}
try{
 const raw=localStorage.getItem(SAVE_KEY);
 if(raw)s=restore(JSON.parse(raw));
}catch{warning=true;s=start(newSeed());}

function el(tag,txt,parent=root){const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;parent.append(e);return e;}
function button(txt,fn,parent=root,disabled=false,fid=null){const b=el('button',txt,parent);b.type='button';b.disabled=disabled;if(fid)b.dataset.fid=fid;b.addEventListener('click',fn);return b;}
function save(){
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(serialize(s)));warning=false;}catch{warning=true;}
}
const number=n=>new Intl.NumberFormat(lang).format(n);
const yearText=y=>String(y); // gli anni non hanno separatore delle migliaia
// Segno e numero restano uniti anche in arabo (isolamento bidirezionale sinistra-destra).
const signed=n=>'⁦'+(n>0?'+':n<0?'−':'')+number(Math.abs(n))+'⁩';
// Regione live persistente (in index.html, mai ridisegnata): svuotata e riempita dopo un attimo, cosi' gli screen reader annunciano
// anche un testo identico al precedente.
let liveTimer=0;
function announce(text){live.textContent='';clearTimeout(liveTimer);liveTimer=setTimeout(()=>{live.textContent=text;},120);}
const listOf=a=>new Intl.ListFormat(lang,{type:'unit',style:'long'}).format(a);
const explainKey=id=>labelKey(id)+'.explain';

// Griglia di indicatori; con `before` mostra le variazioni (anteprima o resoconto).
function metricGrid(rows,parent,{preview=false,secondary=false,label}={}){
 const g=el('div',null,parent);g.className='metrics-grid '+(secondary?'secondary-grid':'main-grid')+(preview?' is-preview':'');g.setAttribute('role','group');g.setAttribute('aria-label',label);
 for(const r of rows){
  const a=el('div',null,g);a.dataset.indicator=r.id;
  el('small',t(r.label),a);el('strong',number(r.value),a);
  if(r.alert){a.classList.add('danger');const m=el('span','!',a);m.className='danger-mark';m.setAttribute('role','img');m.setAttribute('aria-label',t(r.alertKey));a.title=t(r.alertKey);}
  if(r.delta!==null){const d=el('span',signed(r.delta),a);d.className='delta '+r.tone;d.setAttribute('aria-label',t('metrics.change')+' '+signed(r.delta));}
 }
}
function regimeList(view,parent){
 const ul=el('ul',null,parent);ul.className='regimes';ul.setAttribute('aria-label',t('metrics.regimes'));
 for(const r of view.regimes){const li=el('li',t(r.key),ul);if(r.changed)li.classList.add('changed');}
}
// Indicatori principali (sempre visibili) e secondari con regimi (in un <details>).
function metrics(e,parent,before=null,{preview=false}={}){
 const v=indicators(e,before);
 metricGrid(v.main,parent,{preview,label:t(preview?'metrics.preview':'metrics.main')});
 const d=el('details',null,parent);d.className='secondary-metrics';
 el('summary',t('metrics.secondary'),d);
 metricGrid(v.secondary,d,{preview,secondary:true,label:t('metrics.secondary')});regimeList(v,d);
}
function reasonList(result,parent,limit){
 const ul=el('ul',null,parent);ul.className='feedback-list';
 for(const r of reasons(result,limit))el('li',reasonText(r,t),ul);
}
function chips(effect,parent){
 const row=el('span',null,parent);row.className='effect-row';
 const items=effectChips(effect);
 if(!items.length){el('span',t('effects.none'),row).className='effect-none';return;}
 for(const c of items)el('span',t(c.label)+' '+signed(c.delta),row).className='effect '+c.tone;
}
function coveragePanel(result,parent){
 const c=coverage(result);if(!c)return;
 const box=el('div',null,parent);box.className='coverage';
 for(const id of ['food','goods']){
  const r=c[id],row=el('div',null,box);row.className='cover-row'+(r.short?' short':'');
  el('span',t(r.key,{a:r.got,b:r.need}),row);
  const m=el('meter',null,row);m.min=0;m.max=Math.max(1,r.need);m.value=r.got;m.setAttribute('aria-label',t(r.key,{a:r.got,b:r.need}));
 }
 // La vendita esterna e' una riga neutra, mai una carenza.
 el('p',t(c.external.key,{a:c.external.sold,b:c.external.demand}),box).className='cover-note';
}
function outlookPanel(parent){
 const o=outlookView(s);if(!o)return;
 const box=el('section',null,parent);box.className='outlook';
 el('h2',t('outlook.title'),box);
 const list=el('ul',null,box);
 el('li',t('outlook.demand',{n:o.demand}),list);el('li',t('outlook.need',{food:o.foodNeed,goods:o.goodsNeed}),list);
 el('li',t(o.harvestKey),list).className='harvest-'+o.harvestKey.split('.').at(-1);
 if(o.epidemic)el('li',t('outlook.epidemic'),list);
 if(o.uncertain)el('li',t('outlook.ventureRisk'),list);
 if(o.foodWarningKey)el('li',t(o.foodWarningKey),list).className='food-warning';
}
function projectPanel(parent){
 const site=s.economy.projects.site;if(!site)return;
 const panel=el('section',null,parent);panel.className='project-progress';
 el('strong',t('projectProgress')+' · '+t('project.'+site.id),panel);
 const progress=el('progress',null,panel);progress.max=catalogue[site.id].work;progress.value=progress.max-site.remaining;progress.setAttribute('aria-label',t('projectProgress'));
 el('span',t('projectRemaining',{n:site.remaining}),panel);
}
function socialPanel(parent){
 const g=groupsView(s);if(!g)return;
 const panel=el('section',null,parent);panel.className='social-dispatch';el('h2',t('social.title'),panel);
 const item=el('div',null,panel);item.className='social-voice';
 el('strong',t(g.lowest.key)+' · '+t('social.relation',{n:g.lowest.relation}),item);el('p',t(g.lowest.requestKey),item);
 el('p',t('social.note'),item).className='project-note';
 button(t('social.inspect',{sector:t('sector.'+g.lowest.sector)}),()=>{sector=g.lowest.sector;render();document.querySelector('#orders-heading')?.scrollIntoView({block:'start'});},item,false,'social');
}

function orderCard(o,parent){
 const wrap=el('div',null,parent);wrap.className='order-card'+(o.chosen?' chosen':'');
 const b=button('',()=>{selected=o.chosen?selected.filter(x=>x!==o.id):[...selected,o.id];render();},wrap,o.disabled,'order-'+o.id);
 b.classList.add('explained-order');b.setAttribute('aria-pressed',String(o.chosen));
 el('span',t('action.'+o.id),b).className='order-title';
 if(o.cost!==null)el('span',t('projectCost',{n:o.cost}),b).className='order-cost';
 chips(o.effect,b);
 if(o.disabled){el('span',t(o.reason),b).className='order-reason';b.title=t(o.reason);}
 // La spiegazione resta a portata di tocco ma non allunga la lista: si apre senza ridisegnare la pagina.
 const desc=el('p',t('action.'+o.id+'.hint'),wrap);desc.className='order-description';desc.hidden=true;desc.id='desc-'+o.id;
 const info=el('button','?',wrap);info.type='button';info.className='info-toggle';info.setAttribute('aria-label',t('order.why')+' '+t('action.'+o.id));info.setAttribute('aria-expanded','false');info.setAttribute('aria-controls',desc.id);
 info.onclick=()=>{desc.hidden=!desc.hidden;info.setAttribute('aria-expanded',String(!desc.hidden));};
 wrap.insertBefore(info,desc);
}

function narrative(){
 const page=el('section',null);page.className='narrative-page';
 const turn=current(s)??calendar.at(-1);
 const home=screen==='home',intro=screen==='prologue';
 const id=home?'home':intro?'prologue.'+prologue:'level.'+turn.id;
 const kicker=el('div',null,page);kicker.className='narrative-kicker';
 const ltr=el('span',home?'1355–1590':intro?number(prologue+1)+' / '+number(PROLOGUE):yearText(turn.year),kicker);ltr.dir='ltr';
 if(intro){const dots=el('div',null,page);dots.className='dots';dots.setAttribute('role','img');dots.setAttribute('aria-label',number(prologue+1)+' / '+number(PROLOGUE));for(let i=0;i<PROLOGUE;i++)el('span',null,dots).className=i<=prologue?'on':'';}
 el('h1',t(home?'home.title':id+(intro?'.title':'')),page);
 el('p',t(id+'.body'),page).className='narrative-copy';
 if(intro&&prologue===PROLOGUE-1){
  el('h2',t('intro.indicators'),page);
  const dl=el('dl',null,page);dl.className='indicator-help';
  for(const i of [...MAIN,...SECONDARY]){el('dt',t(labelKey(i)),dl);el('dd',t(explainKey(i)),dl);}
 }
 if(home){const ul=el('ul',null,page);ul.className='how-to';for(let i=0;i<3;i++)el('li',t('home.how.'+i),ul);}
 const done=screen==='chapter'?s.history.at(-1)?.chapter:null;
 if(done){const box=el('section',null,page);box.className='chapter-result '+(done.met?'met':'missed');el('strong',t('chapter.resultTitle')+' · '+t('level.'+done.id),box);el('p',t(done.met?'chapter.met':'chapter.missed'),box);}
 const b=button(t(home?(s.index?'home.resume':'home.start'):screen==='chapter'?'chapter.start':'continue'),()=>{
  if(home){screen=s.index?'game':'prologue';if(!s.index)prologue=0;}
  else if(intro){if(prologue<PROLOGUE-1)prologue++;else screen='chapter';}
  else screen='game';
  pendingFocus=true;render();window.scrollTo(0,0);
 },page);b.className='primary';
 if(home&&s.index)button(t('restart'),reset,page);
 if(intro)button(t('intro.skip'),()=>{screen='chapter';pendingFocus=true;render();window.scrollTo(0,0);},page).className='quiet';
}

// Schermata finale: finale qualitativo, confronto 1355/1590, fatti della partita. Descrive, non assegna voti.
function finalScreen(){
 const r=summary(s),f=r.facts,page=el('section',null);page.className='final-page';
 el('div',t('finished'),page).className='turn-kicker';
 el('h1',t('ending.'+r.ending),page);
 el('p',t('ending.'+r.ending+'.body'),page).className='narrative-copy';
 el('p',t('ending.note'),page).className='project-note';
 const prof=el('section',null,page);prof.className='final-profile';el('h2',t('summary.profile'),prof);el('strong',t('profile.'+r.profile),prof);el('p',t('profile.'+r.profile+'.body'),prof);
 el('h2',t('summary.compare'),page);
 el('h3',t('summary.start'),page).className='year-label';metrics(r.initial,page);
 el('h3',t('summary.end'),page).className='year-label';metrics(r.final,page,r.initial);
 el('h2',t('summary.facts'),page);
 const list=el('ul',null,page);list.className='feedback-list';
 el('li',t('fact.food',{n:f.foodShortTurns}),list);el('li',t('fact.goods',{n:f.goodsShortTurns}),list);
 el('li',t('fact.tension',{n:f.peakTension}),list);el('li',t('fact.consent',{n:f.lowestConsent}),list);el('li',t('fact.debt',{n:f.finalDebt}),list);
 el('li',f.built.length?t('fact.built',{list:listOf(f.built.map(x=>t('project.'+x)))}):t('fact.builtNone'),list);
 if(f.topOrders.length)el('li',t('fact.orders',{list:listOf(f.topOrders.map(x=>t('action.'+x)))}),list);
 el('li',t('fact.workforce',{a:f.workforce.initial,b:f.workforce.final}),list);el('li',t('fact.knowledge',{a:f.knowledge.initial,b:f.knowledge.final}),list);
 el('li',t('fact.sold',{n:f.exportedTotal}),list);
 el('h2',t('summary.regimes'),page);
 const reg=el('ul',null,page);reg.className='feedback-list';
 for(const [kind,v] of Object.entries(f.regimes))el('li',t('indicator.'+kind)+': '+t('regime.'+kind+'.'+v),reg);
 el('h2',t('summary.chapters'),page);
 const chapters=el('ul',null,page);chapters.className='feedback-list';
 for(const c of f.chapters)el('li',t('level.'+c.id)+': '+t(c.met?'summary.met':'summary.missed'),chapters);
 el('h2',t('summary.years'),page);
 const wrap=el('div',null,page);wrap.className='table-wrap';
 const table=el('table',null,wrap);table.setAttribute('aria-label',t('summary.years'));const head=el('tr',null,table);
 for(const h of [t('summary.year'),t('indicator.consent'),t('indicator.tension'),t('resource.food'),t('indicator.workforce')])el('th',h,head).scope='col';
 f.series.forEach((v,i)=>{const tr=el('tr',null,table);el('th',yearText(calendar[i].year),tr).scope='row';for(const x of [v.consent,v.tension,v.food,v.workforce])el('td',number(x),tr);});
 el('p',t('summary.question'),page).className='news-context';
 button(t('restart'),reset,page).className='primary';
}

// Resoconto dell'ultimo turno: cause, regimi cambiati, esito dell'obiettivo se il livello e' finito.
function reportPanel(parent){
 const panel=el('section',null,parent);panel.className='turn-feedback';
 el('h2',t('happened.title'),panel);
 reasonListFor(last.result,panel);
 const changed=regimeChanges(last.before,last.result.state);
 if(changed.length){const ul=el('ul',null,panel);ul.className='feedback-list';for(const c of changed)el('li',t('happened.regime',{name:t('indicator.'+c.kind),value:t(c.key)}),ul);}
 const chapter=s.history.at(-1)?.chapter;
 if(chapter)el('p',t('level.'+chapter.id)+': '+t(chapter.met?'chapter.met':'chapter.missed'),panel).className='project-note';
 if(s.index===1&&!skipTutorial)el('p',t('tutorial.next'),panel).className='project-note';
 if(announced!==last){announced=last;announce([...panel.querySelectorAll('h2,li,p')].map(n=>n.textContent).join('. '));}
}
const reasonListFor=(result,parent)=>reasonList(result,parent,6);

// Dopo un cambio di schermata il focus passa al titolo (h1), cosi' la tastiera riparte dal contenuto nuovo.
function focusTop(){
 if(!pendingFocus)return false;pendingFocus=false;
 const h=root.querySelector('h1');if(!h)return false;h.tabIndex=-1;h.focus({preventScroll:true});return true;
}
function render(){
 const focus=document.activeElement?.dataset?.fid;
 root.className='';
 t=translator(dictionaries,lang);applyLanguage(document.documentElement,lang);
 document.querySelector('#brand').textContent=t('home.title');document.title=t('title');
 for(const l of ['it','ar'])document.querySelector('#'+l).setAttribute('aria-pressed',String(lang===l));
 root.replaceChildren();
 if(warning)el('p',t('saveWarning')).setAttribute('role','status');
 if(screen!=='game'){narrative();focusTop();return;}
 const turn=current(s);
 if(!turn){finalScreen();focusTop();return;}

 // 1. Testata del turno
 const mast=el('section',null);mast.className='turn-mast';
 el('div',t('turn',{n:s.index+1,total:MAX_TURNS}),mast).className='turn-kicker';
 const heading=el('div',null,mast);heading.className='turn-heading';
 el('span',yearText(turn.year),heading).className='year';el('h1',t('level.'+turn.id),heading);
 const news=el('details',null,mast);news.className='news';news.open=turn.season===1;
 el('summary',t('news.heading'),news);el('p',t(turn.news),news).className='news-context';
 el('p',t('objective.'+turn.id),mast).className='phase-objective';
 el('p',t('objective.prize'),mast).className='objective-reward';
 // 2. Prospettiva
 outlookPanel(mast);

 // 3. Indicatori: anteprima se ci sono due ordini validi, altrimenti stato attuale con le variazioni dell'ultimo turno
 const pv=tryPreview(s,selected,decision),result=pv?.result??null;
 if(result)metrics(result.state,root,s.economy,{preview:true});else metrics(s.economy,root,last?.before??null);
 // 4. Mappa dei settori
 board(root,s,sector,t,id=>{sector=id;render();});

 // 5. Dilemma
 if(turn.dilemma){
  const panel=el('section',null);panel.className='decision-panel';const dh=el('h2',t('dilemma.'+turn.dilemma.id),panel);dh.id='dilemma-heading';panel.setAttribute('role','group');panel.setAttribute('aria-labelledby','dilemma-heading');
  for(const o of turn.dilemma.options){
   const b=button('',()=>{decision=o.id;render();},panel,false,'dilemma-'+o.id);
   b.setAttribute('aria-pressed',String(decision===o.id));
   el('span',t('dilemma.'+turn.dilemma.id+'.'+o.id),b).className='order-title';
   el('span',t('dilemma.'+turn.dilemma.id+'.'+o.id+'.effect'),b).className='order-description';
   if(overridesWork(o))el('span',t('dilemma.override'),b).className='dilemma-note';
  }
  if(decision===null)el('p',t('dilemma.choose'),panel).className='dilemma-note';
 }
 // 6. Anteprima
 if(result){const p=el('section',null);p.className='preview-reasons';el('h2',t('preview.heading'),p);coveragePanel(result,p);reasonList(result,p,4);}
 else if(selected.length===2&&!(turn.dilemma&&decision===null)){el('p',t('unavailable'),root).className='preview-reasons';}
 // 7. Resoconto dell'ultimo turno
 if(last&&!result)reportPanel(root);
 // 8. Allarme e crisi
 if(s.alarm>0){const a=el('section',null);a.className='alarm-note';a.setAttribute('role','status');el('strong',t('alarm.warn',{n:s.alarm}),a);el('p',t('alarm.why'),a);}
 if(turn.crisis)el('p',t('crisis.'+turn.crisis)).className='crisis-note';
 // 9. Gruppi sociali
 socialPanel(root);

 const tutorialOn=s.index===0&&!skipTutorial;
 const step=tutorialStep(!!turn.dilemma,decision,selected.length);

 // 10. Ordini raggruppati per settore
 const orders=el('section',null);orders.className='orders-section';
 const h2=el('h2',t('orders'),orders);h2.id='orders-heading';
 el('p',t('effects.hint'),orders).className='sector-help';
 if(sector!=='all')el('p',t('sector.help.'+sector),orders).className='sector-help';
 el('p',t('trade.note'),orders).className='sector-help';
 projectPanel(orders);
 const states=orderStates(s,selected,decision);
 const groups=sector==='all'?sectorIds:[sector];
 for(const g of groups){
  const items=sector==='all'?states.filter(o=>sectorsOf(o.id)[0]===g):states.filter(o=>o.sectors.includes(sector)||o.chosen);
  if(!items.length)continue;
  if(sector==='all')el('h3',t('sector.'+g),orders).className='order-group';
  const grid=el('div',null,orders);grid.className='orders';
  for(const o of items)orderCard(o,grid);
 }

 // 11. Barra di conferma sempre dentro lo schermo
 const bar=el('div',null);bar.className='confirm-bar';
 const status=el('div',null,bar);status.className='bar-status';
 const hint=turn.dilemma&&decision===null?'bar.dilemma':selected.length===0?'bar.empty':selected.length===1?'bar.one':'bar.ready';
 el('span',t('ordersSelected',{n:selected.length})+' · '+t(hint),status);
 const row=el('div',null,status);row.className='chosen-row';
 // 12. Tutorial del primo turno
 if(tutorialOn){
  const tip=el('div',null);tip.className='coach-tip';
  el('strong',t('guide.step',{n:step+1}),tip);el('span',t('guide.'+step),tip);
  button(t('tutorial.skip'),()=>{skipTutorial=true;try{localStorage.setItem(SAVE_KEY+':tutorial','skip');}catch{/* ignorato */}render();},tip,false,'skip-tutorial').className='quiet';
 }
 for(const id of selected)button(t('action.'+id)+' ×',()=>{selected=selected.filter(x=>x!==id);render();},row,false,'chosen-'+id).setAttribute('aria-label',t('bar.remove',{name:t('action.'+id)}));
 if(selected.length===2&&!result&&!(turn.dilemma&&decision===null))el('span',t('unavailable'),status);
 const confirmButton=button(t('confirm'),()=>{
  const p=tryPreview(s,selected,decision);if(!p)return;
  last={result:p.result,before:s.economy};
  const oldLevel=turn.level;
  s=advance(s,selected,decision);
  if(current(s)&&current(s).level!==oldLevel)screen='chapter';
  selected=[];decision=null;sector='all';save();pendingFocus=true;render();window.scrollTo(0,0);
 },bar,!result,'confirm');confirmButton.className='primary';
 button(t('restart'),reset,root).className='quiet';
 columns();
 if(tutorialOn)coach(step);
 if(!focusTop()&&focus)document.querySelector('[data-fid="'+focus+'"]')?.focus({preventScroll:true});
}
// Evidenzia l'elemento da usare nel passo corrente e lo porta in vista una sola volta.
function coach(step){
 document.querySelectorAll('.coach').forEach(n=>n.classList.remove('coach'));
 const tip=document.querySelector('.coach-tip');
 const target=[document.querySelector('.decision-panel')??document.querySelector('.orders'),document.querySelector('.orders'),document.querySelector('.orders'),document.querySelector('.main-grid')][step];
 if(!target)return;
 target.classList.add('coach');
 // Il suggerimento sta nel flusso, subito prima del blocco evidenziato (stessa colonna, stesso ordine di tabulazione).
 const host=target.closest('.col-left>*,.col-right>*');
 if(tip&&host){host.before(tip);tip.style.order=String(Number(getComputedStyle(host).order)-1);}
 if(coachStep!==step){
  coachStep=step;
  // dopo lo scorrimento a inizio pagina fatto da chi ha cambiato schermata
  setTimeout(()=>(tip??target).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}),0);
  if(announcedStep!==step&&tip){announcedStep=step;if(step>0)announce(tip.textContent);}
 }
}
// Su schermi larghi: testata, indicatori e mappa a sinistra, decisioni e ordini a destra. Su mobile i wrapper diventano trasparenti e
// l'ordine verticale segue le regole CSS `order`.
function columns(){
 root.className='game';
 const left=document.createElement('div'),right=document.createElement('div');left.className='col-left';right.className='col-right';
 const lead=['.turn-mast','.metrics-grid','.secondary-metrics','.sector-map','.preview-reasons','.turn-feedback','.alarm-note','.crisis-note'];
 for(const n of [...root.children])(lead.some(sel=>n.matches(sel))?left:right).append(n);
 root.append(left,right);
}

function reset(){
 if(!confirm(t('restartConfirm')))return;
 s=start(newSeed());selected=[];decision=null;last=null;screen='home';prologue=0;sector='all';coachStep=-1;save();pendingFocus=true;render();window.scrollTo(0,0);
}
document.querySelector('#brand').onclick=()=>{screen='home';pendingFocus=true;render();window.scrollTo(0,0);};
for(const l of ['it','ar'])document.querySelector('#'+l).onclick=()=>{lang=l;try{localStorage.setItem(SAVE_KEY+':lang',l);}catch{warning=true;}render();};
render();
