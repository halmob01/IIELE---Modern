import {start,current,available,advance,summary,calendar,previewOrder} from './campaign.js?v=m3';
import {catalogue} from './economy.js?v=m3';
import {board} from './board.js?v=m3';
import {plateFor} from './scenes.js?v=m3';
import {sceneFigure} from './scene-host.js?v=m3';
import {SAVE_KEY,MAX_TURNS,INDICATORS,indicators,outlookView,reasons,reasonText,coverage,orderStates,effectChips,sectorIds,sectorsOf,overridesWork,groupsView,serialize,restore,labelKey,explainKey,tutorialStep,activeStep,confirmKey,numbersView,previousOutcome,workPlanOf,tryPreview,reportView,joinErrorKey} from './model.js?v=m3';
import {translator,applyLanguage} from '../../src/i18n/index.js';
import {configured,code as classCode,ticket,join,sync,restart,savedAlias} from './classroom.js?v=m3';

const dictionaries=Object.fromEntries(await Promise.all(['it','ar'].map(async l=>[l,await (await fetch('./locales/'+l+'.json?v=m3')).json()])));
const root=document.querySelector('#game'),live=document.querySelector('#live');
const PROLOGUE=4;
// In una classe la partita ha una chiave di salvataggio propria (col codice della classe): non si mescola con quella locale.
const saveKey=SAVE_KEY+(classCode?':classe:'+classCode:'');
const newSeed=()=>Date.now()%2**31; // il seed nasce solo qui: il motore non legge mai l'orologio

// base: revisione del server all'inizio della partita in corso (cresce a ogni Ricomincia in classe): la revisione inviata e' base+turni giocati.
let base=0,identity=null,syncFailed=false,lang='it',s=start(newSeed()),selected=[],decision=null,last=null,warning=false,t,sector='all',screen='home',prologue=0,skipTutorial=false,editOrders=false,announced=null,nextScreen='game',announcedStep=-1,pendingFocus=false,shownStep=null,shownTurn=-1;
try{
 lang=localStorage.getItem(SAVE_KEY+':lang')==='ar'?'ar':'it';
 skipTutorial=localStorage.getItem(SAVE_KEY+':tutorial')==='skip';
}catch{/* localStorage non disponibile */}
try{
 const raw=localStorage.getItem(saveKey);
 if(raw){const data=JSON.parse(raw);s=restore(data);base=Number.isSafeInteger(data.base)&&data.base>=0?data.base:0;}
}catch{warning=true;s=start(newSeed());base=0;}

function el(tag,txt,parent=root){const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;parent.append(e);return e;}
function button(txt,fn,parent=root,disabled=false,fid=null){const b=el('button',txt,parent);b.type='button';b.disabled=disabled;if(fid)b.dataset.fid=fid;b.addEventListener('click',fn);return b;}
// Avviso persistente (non ridisegna la pagina) quando il progresso non e' arrivato alla classe.
function syncNote(){const p=document.createElement('p');p.className='sync-warning';p.setAttribute('role','status');p.textContent=t('class.syncWarning');return p;}
function save(){
 // Dopo ogni turno il progresso va alla classe; un errore di rete non ferma la partita.
 if(identity&&s.index>0)sync(identity,s.index,!current(s),{consent:Math.round(s.economy.consent),tension:Math.round(s.economy.tension)},base+s.index).then(()=>{syncFailed=false;document.querySelector('.sync-warning')?.remove();}).catch(()=>{syncFailed=true;if(!document.querySelector('.sync-warning'))root.prepend(syncNote());announce(t('class.syncWarning'));});
 try{localStorage.setItem(saveKey,JSON.stringify({...serialize(s),base}));warning=false;}catch{warning=true;}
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

// Griglia dei cinque indicatori principali; con `before` mostra le variazioni (stima, anteprima o finale).
// Il fabbisogno del turno sta dentro l'indicatore (viveri e beni).
function metricGrid(rows,parent,{preview=false,label}={}){
 const g=el('div',null,parent);g.className='metrics-grid main-grid'+(preview?' is-preview':'');g.setAttribute('role','group');g.setAttribute('aria-label',label);
 for(const r of rows){
  const a=el('div',null,g);a.dataset.indicator=r.id;
  el('small',t(r.label),a);el('strong',number(r.value),a);
  if(r.alert){a.classList.add('danger');const m=el('span','!',a);m.className='danger-mark';m.setAttribute('role','img');m.setAttribute('aria-label',t(r.alertKey));a.title=t(r.alertKey);}
  if(r.delta!==null){const d=el('span',signed(r.delta),a);d.className='delta '+r.tone;d.setAttribute('aria-label',t('metrics.change')+' '+signed(r.delta));}
  if(r.need!==null){const n=el('span',t(r.needKey,{n:r.need}),a);n.className='need'+(r.short?' short':'');}
 }
}
function regimeList(view,parent){
 const ul=el('ul',null,parent);ul.className='regimes';ul.setAttribute('aria-label',t('metrics.regimes'));
 for(const r of view.regimes){const li=el('li',t(r.key),ul);if(r.changed)li.classList.add('changed');}
}
// Indicatori secondari con spiegazione e regimi correnti: stanno nel pannello "Dettagli".
function secondaryList(v,parent){
 const dl=el('dl',null,parent);dl.className='detail-list';
 for(const r of v.secondary){
  const row=el('div',null,dl);row.dataset.indicator=r.id;
  const dt=el('dt',t(r.label),row);el('strong',number(r.value),dt);
  if(r.alert){const m=el('span','!',dt);m.className='danger-mark';m.setAttribute('role','img');m.setAttribute('aria-label',t(r.alertKey));}
  if(r.delta!==null&&r.delta!==0)el('span',signed(r.delta),dt).className='delta '+r.tone;
  el('dd',t(r.explainKey),row);
 }
 regimeList(v,parent);
}
function reasonList(result,parent,limit,before=null){
 const ul=el('ul',null,parent);ul.className='feedback-list';
 for(const r of reasons(result,limit,before))el('li',reasonText(r,t),ul);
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
// Colonna della situazione: indicatori con fabbisogno, raccolto atteso, domanda esterna (nota neutra) e avvisi.
function indicatorsSection(view,parent){
 const o=outlookView(s),needs=o?{food:o.foodNeed,goods:o.goodsNeed}:null;
 const sec=el('section',null,parent);sec.className='indicators';
 const v=indicators(view.state,view.mode==='now'?null:s.economy,needs);
 if(view.mode!=='now')el('p',t('metrics.'+view.mode),sec).className='metrics-state';
 metricGrid(v.main,sec,{preview:view.mode!=='now',label:t('metrics.main')});
 if(o){
  const list=el('ul',null,sec);list.className='outlook-notes';
  el('li',t(o.harvestKey),list).className='harvest-'+o.harvestKey.split('.').at(-1);
  el('li',t('outlook.external',{n:o.demand}),list).className='external-note';
  if(o.epidemic)el('li',t('outlook.epidemic'),list);
  if(o.uncertain)el('li',t('outlook.ventureRisk'),list);
  if(o.foodWarningKey)el('li',t(o.foodWarningKey),list).className='food-warning';
 }
}
// Dettagli (apribile): indicatori secondari, regimi, piano della manodopera e cantiere in corso.
function detailsPanel(view,parent){
 const d=el('details',null,parent);d.className='more-detail';
 el('summary',t('details.more'),d);
 secondaryList(indicators(view.state,view.mode==='preview'?s.economy:null),d);
 el('h3',t('workPlan'),d);
 const work=workPlanOf(s,selected);
 for(const [id,key] of [['farm','sector.farm'],['workshops','sector.workshops'],['trade','sector.trade'],['construction','work.construction']]){
  const row=el('div',null,d);row.className='work-row';el('span',t(key),row);
  const m=el('meter',null,row);m.min=0;m.max=100;m.value=work[id];m.setAttribute('aria-label',t(key)+' '+number(work[id]));el('strong',number(work[id]),row);
 }
 el('p',t('plan.persist'),d).className='project-note';
 projectPanel(d);
}
function projectPanel(parent){
 const site=s.economy.projects.site;if(!site)return;
 const panel=el('section',null,parent);panel.className='project-progress';
 el('strong',t('projectProgress')+' · '+t('project.'+site.id),panel);
 const progress=el('progress',null,panel);progress.max=catalogue[site.id].work;progress.value=progress.max-site.remaining;progress.setAttribute('aria-label',t('projectProgress'));
 el('span',t('projectRemaining',{n:site.remaining}),panel);
}
// Esito del turno precedente, in breve (resta anche dopo una ricarica, dalla cronologia).
function previousPanel(parent){
 const p=previousOutcome(s,last);if(!p)return;
 const box=el('section',null,parent);box.className='prev-outcome';
 el('h2',t('prev.title'),box);
 el('p',t('prev.orders')+' '+p.ids.map(id=>t('action.'+id)).join(' + '),box);
 const ul=el('ul',null,box);ul.className='feedback-list';
 for(const r of p.reasons)el('li',reasonText(r,t),ul);
}
function socialPanel(parent){
 const g=groupsView(s);if(!g)return;
 const panel=el('section',null,parent);panel.className='social-dispatch';el('h3',t('social.title'),panel);
 const item=el('div',null,panel);item.className='social-voice';
 el('strong',t(g.lowest.key)+' · '+t('social.relation',{n:g.lowest.relation}),item);el('p',t(g.lowest.requestKey),item);
 el('p',t('social.note'),item).className='project-note';
 button(t('social.inspect',{sector:t('sector.'+g.lowest.sector)}),()=>{sector=g.lowest.sector;render();document.querySelector('#orders-heading')?.scrollIntoView({block:'start'});},item,false,'social');
}

function orderCard(o,parent){
 const wrap=el('div',null,parent);wrap.className='order-card'+(o.chosen?' chosen':'');
 const b=button('',()=>{selected=o.chosen?selected.filter(x=>x!==o.id):[...selected,o.id];if(selected.length===2)editOrders=false;render();},wrap,o.disabled,'order-'+o.id);
 b.classList.add('explained-order');b.setAttribute('aria-pressed',String(o.chosen));
 el('span',t('action.'+o.id),b).className='order-title';
 if(o.cost!==null)el('span',t('projectCost',{n:o.cost}),b).className='order-cost';
 chips(o.effect,b);
 if(o.disabled){const why=t(o.reason,o.blocker?{name:t('action.'+o.blocker)}:{});el('span',why,b).className='order-reason';b.title=why;}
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
 page.append(sceneFigure('plate',home?plateFor('home',null,t):intro?plateFor('prologue',String(prologue),t):plateFor('level',turn.id,t),t));
 el('p',t(id+'.body'),page).className='narrative-copy';
 if(intro&&prologue===1)demo(page);
 if(intro&&prologue===2){
  el('h2',t('intro.indicators'),page);
  const dl=el('dl',null,page);dl.className='indicator-help';
  for(const i of INDICATORS){el('dt',t(labelKey(i)),dl);el('dd',t(explainKey(i)),dl);}
 }
 if(home){const ul=el('ul',null,page);ul.className='how-to';for(let i=0;i<3;i++)el('li',t('home.how.'+i),ul);}
 const b=button(t(home?(s.index?'home.resume':'home.start'):screen==='chapter'?'chapter.start':'continue'),()=>{
  if(home){screen=s.index?'game':'prologue';if(!s.index)prologue=0;}
  else if(intro){if(prologue<PROLOGUE-1)prologue++;else screen='chapter';}
  else screen='game';
  pendingFocus=true;render();window.scrollTo(0,0);
 },page);b.className='primary';
 if(home&&s.index)button(t('restart'),reset,page);
 if(home&&!classCode){const box=el('aside',null,page);box.className='teacher-box';el('h2',t('teacher.home.title'),box);el('p',t('teacher.home.body'),box);const a=el('a',t('teacher.link'),box);a.href='docente.html';}
 if(intro)button(t('intro.skip'),()=>{screen='chapter';pendingFocus=true;render();window.scrollTo(0,0);},page).className='quiet';
}

// Schermata finale: finale qualitativo, confronto 1355/1590, fatti della partita. Descrive, non assegna voti.
function finalMetrics(e,before,parent){
 const v=indicators(e,before);
 metricGrid(v.main,parent,{label:t('metrics.main')});
 const d=el('details',null,parent);d.className='more-detail';el('summary',t('metrics.secondary'),d);secondaryList(v,d);
}
function finalScreen(){
 const r=summary(s),f=r.facts,page=el('section',null);page.className='final-page';
 el('div',t('finished'),page).className='turn-kicker';
 el('h1',t('ending.'+r.ending),page);
 page.append(sceneFigure('plate',plateFor('ending',r.ending,t),t));
 el('p',t('ending.'+r.ending+'.body'),page).className='narrative-copy';
 el('p',t('ending.note'),page).className='project-note';
 const prof=el('section',null,page);prof.className='final-profile';el('h2',t('summary.profile'),prof);el('strong',t('profile.'+r.profile),prof);el('p',t('profile.'+r.profile+'.body'),prof);
 el('h2',t('summary.compare'),page);
 el('h3',t('summary.start'),page).className='year-label';finalMetrics(r.initial,null,page);
 el('h3',t('summary.end'),page).className='year-label';finalMetrics(r.final,r.initial,page);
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



// Resoconto del turno appena giocato: ordini, i cinque indicatori prima e dopo, fabbisogni coperti, cause, allarme, scena aggiornata.
// L'esito dell'obiettivo compare solo all'ultimo turno del livello.
function report(){
 const v=reportView(last);
 const page=el('section',null);page.className='report-page';
 el('div',t('report.kicker',{n:number(last.turnIndex+1),year:yearText(last.year)}),page).className='narrative-kicker';
 el('h1',t('report.title'),page);
 const chosen=el('p',null,page);chosen.className='report-orders';
 el('span',t('prev.orders')+' ',chosen);el('strong',last.ids.map(id=>t('action.'+id)).join(' + '),chosen);
 const grid=el('div',null,page);grid.className='report-grid';grid.setAttribute('role','list');
 for(const r of v.rows){
  const row=el('div',null,grid);row.className='report-row tone-'+(r.delta?r.tone:'neutral');row.dataset.indicator=r.id;row.setAttribute('role','listitem');
  row.setAttribute('aria-label',t('report.change',{name:t(r.label),a:number(r.before),b:number(r.after)})+(r.delta?' '+signed(r.delta):''));
  el('span',t(r.label),row).className='report-name';
  el('span',number(r.before),row).className='report-before';
  const arrow=el('span',lang==='ar'?'←':'→',row);arrow.className='report-arrow';arrow.setAttribute('aria-hidden','true');
  el('strong',number(r.after),row).className='report-after';
  el('span',r.delta?signed(r.delta):t('report.same'),row).className='report-delta';
  if(r.alert){row.classList.add('danger');el('span','! '+t(r.alertKey),row).className='report-warn';}
 }
 el('h2',t('report.needs'),page);coveragePanel(last.result,page);
 el('h2',t('report.why'),page);
 const ul=el('ul',null,page);ul.className='feedback-list';
 for(const r of v.reasons)el('li',reasonText(r,t),ul);
 if(v.chapter){const box=el('section',null,page);box.className='chapter-result '+(v.chapter.met?'met':'missed');el('strong',t('chapter.resultTitle')+' · '+t('level.'+v.chapter.id),box);el('p',t(v.chapter.met?'chapter.met':'chapter.missed'),box);}
 if(s.alarm>0){const a=el('section',null,page);a.className='alarm-note';el('strong',t('alarm.warn',{n:s.alarm}),a);el('p',t('alarm.why'),a);}
 if(last.turnIndex===0&&!skipTutorial)el('p',t('tutorial.next'),page).className='project-note';
 // La scena aggiornata: la mappa dei settori con gli edifici; qui e' solo da guardare.
 board(page,s,'all',t,()=>{},'report');
 page.querySelectorAll('.zone').forEach(b=>{b.disabled=true;});page.querySelector('.map-all')?.remove();
 const next=current(s);
 const b=button(next?(nextScreen==='chapter'?t('report.chapter'):t('report.next',{n:number(s.index+1)})):t('report.final'),()=>{screen=next?nextScreen:'game';pendingFocus=true;render();window.scrollTo(0,0);},page,false,'report-next');b.className='primary';
 announce([t('report.title'),last.ids.map(id=>t('action.'+id)).join(' + '),...v.rows.map(r=>row_text(r)),...v.reasons.map(r=>reasonText(r,t))].join('. '));
}
const row_text=r=>t(r.label)+' '+number(r.before)+' → '+number(r.after);
// Esempio nel prologo: un ordine vero del primo turno con i suoi effetti e il risultato sui numeri.
function demo(page){
 const base=s.index===0?s:start(1),eff=previewOrder(base,'farm-first','bargain');if(!eff)return;
 const box=el('div',null,page);box.className='demo';box.setAttribute('role','group');box.setAttribute('aria-label',t('demo.label'));
 el('strong',t('demo.label'),box).className='demo-label';
 const card=el('div',null,box);card.className='order-card demo-card';
 const inner=el('div',null,card);inner.className='explained-order';
 el('span',t('action.farm-first'),inner).className='order-title';
 chips(eff,inner);
 const res=el('p',null,box);res.className='demo-result';
 const arrow=lang==='ar'?' ← ':' → ',st=base.economy.stocks;
 [['food',st.food,eff.food],['goods',st.goods,eff.goods]].forEach(([id,a,d],i)=>{
  if(i)el('span','  ·  ',res);
  el('span',t(labelKey(id))+' '+number(a)+arrow,res);el('strong',number(a+d),res).className=d>=0?'good':'bad';
 });
 el('p',t('demo.note'),box).className='demo-note';
}

// Ingresso in una classe (link con ?classe=): il codice dello studente, il messaggio di errore leggibile se l'ingresso fallisce.
// Con la chiave personale del QR (&chiave=) il codice e' gia' inserito e non si modifica.
function joinPage(){
 const p=el('section',null);p.className='join-page';
 el('h1',t('join.title'),p);
 el('p',t('join.body'),p);
 const form=el('form',null,p);form.className='join-form';
 const label=el('label',t('join.label'),form);
 const field=el('input',null,label);field.maxLength=24;field.required=true;field.autocomplete='off';
 field.value=new URLSearchParams(location.search).get('codice')??savedAlias();
 if(ticket&&field.value){field.readOnly=true;el('p',t('join.ticket'),p).className='hint';p.append(form);}
 const status=el('p','',p);status.setAttribute('role','status');
 const go=el('button',t('join.go'),form);go.className='primary';go.type='submit';
 if(!configured){status.textContent=t('join.error.not-configured');go.disabled=true;field.disabled=true;}
 form.onsubmit=async e=>{
  e.preventDefault();go.disabled=true;status.textContent=t('join.wait');
  try{
   identity=await join(field.value.trim());
   if(!s.index)s=start(identity.seed);
   // Risincronizzazione: se il server e' piu' avanti (partita ricominciata da un altro dispositivo, memoria locale persa) la nuova base e' la sua revisione;
   // se il dispositivo e' piu' avanti del server, gli si manda il progresso.
   if(base+s.index<identity.revision){base=identity.revision;save();}
   else if(s.index&&base+s.index>identity.revision)await sync(identity,s.index,!current(s),{consent:Math.round(s.economy.consent),tension:Math.round(s.economy.tension)},base+s.index).catch(()=>{syncFailed=true;});
   // La chiave personale del QR non resta nell'indirizzo (cronologia, registri del sito): da ora l'identita' e' nella memoria del dispositivo.
   try{history.replaceState(null,'','?classe='+encodeURIComponent(classCode));}catch{/* indirizzo non modificabile */}
   screen='home';pendingFocus=true;render();
  }catch(err){status.textContent=t(joinErrorKey(err.message));go.disabled=false;}
 };
}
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
 // Il link all'area docenti c'e' in testata, ma non compare agli studenti che entrano da un link di classe.
 const teacher=document.querySelector('#teacher');teacher.textContent=t('teacher.link');teacher.hidden=Boolean(classCode);
 root.replaceChildren();
 if(classCode&&!identity){joinPage();focusTop();return;}
 if(syncFailed)root.append(syncNote());
 if(warning)el('p',t('saveWarning')).setAttribute('role','status');
 if(screen==='report'&&last){report();focusTop();return;}
 if(screen!=='game'){narrative();focusTop();return;}
 const turn=current(s);
 if(!turn){finalScreen();focusTop();return;}
 const view=numbersView(s,selected,decision);
 situation(turn,view);
 const stepChanged=flow(turn,view);
 columns();
 if(stepChanged)focusStep();
 else if(!focusTop()&&focus)document.querySelector('[data-fid="'+focus+'"]')?.focus({preventScroll:true});
}

// Colonna della situazione, in tono minore: testata compatta, obiettivo con premio, indicatori con fabbisogno,
// raccolto atteso, esito del turno precedente, dettagli e mappa dei settori.
function situation(turn,view){
 const mast=el('section',null);mast.className='turn-mast';
 el('div',t('turn',{n:s.index+1,total:MAX_TURNS}),mast).className='turn-kicker';
 const heading=el('div',null,mast);heading.className='turn-heading';
 el('span',yearText(turn.year),heading).className='year';el('h1',t('level.'+turn.id),heading);
 const news=el('details',null,mast);news.className='news';news.open=turn.season===1;
 el('summary',t('news.heading'),news);el('p',t(turn.news),news).className='news-context';
 const goal=el('p',null,mast);goal.className='goal';
 el('strong',t('goal.label'),goal);el('span',' '+t('objective.'+turn.id),goal);
 el('small',t('objective.prize'),goal);
 if(s.alarm>0){const a=el('section',null);a.className='alarm-note';a.setAttribute('role','status');el('strong',t('alarm.warn',{n:s.alarm}),a);el('p',t('alarm.why'),a);}
 if(turn.crisis)el('p',t('crisis.'+turn.crisis)).className='crisis-note';
 indicatorsSection(view,root);
 previousPanel(root);
 detailsPanel(view,root);
 board(root,s,sector,t,id=>{sector=id;render();});
}

// Colonna dell'azione: passi numerati, uno solo aperto alla volta. Senza dilemma il passo della decisione non c'e' e non e' numerato.
// Restituisce true se il passo aperto e' cambiato durante lo stesso turno (per portare il focus sul nuovo passo).
function flow(turn,view){
 const result=view.result,tutorial=s.index===0&&!skipTutorial;
 const needDecision=Boolean(turn.dilemma)&&decision===null;
 const active=activeStep({dilemma:!!turn.dilemma,decision,count:selected.length,edit:editOrders});
 const list=el('ol',null);list.className='flow';list.setAttribute('aria-label',t('flow.label'));
 let n=0;
 const tipIndex=tutorialStep(!!turn.dilemma,decision,selected.length);
 const card=(id,title,summary,onChange)=>{
  const li=el('li',null,list);li.className='step-card '+(id===active?'is-active':summary?'is-done':'is-locked');li.dataset.step=id;
  if(id===active)li.setAttribute('aria-current','step');
  const head=el('div',null,li);head.className='step-head';
  el('span',number(++n),head).className='step-n';
  el('h2',title,head).className='step-title';
  if(id!==active&&summary){el('span',summary,head).className='step-summary';if(onChange)button(t('step.change'),onChange,head,false,'change-'+id).className='step-change';}
  const body=el('div',null,li);body.className='step-body';
  if(tutorial&&id===active){
   const tip=el('p',null,body);tip.className='step-tip';
   el('strong',t('guide.step',{n:tipIndex+1})+' ',tip);el('span',t('guide.'+tipIndex),tip);
   button(t('tutorial.skip'),()=>{skipTutorial=true;try{localStorage.setItem(SAVE_KEY+':tutorial','skip');}catch{/* ignorato */}render();},tip,false,'skip-tutorial').className='step-skip';
  }
  return body;
 };
 if(turn.dilemma){
  const d=turn.dilemma;
  const body=card('decide',t('step.decide'),decision!==null?t('dilemma.'+d.id+'.'+decision):'',()=>{decision=null;render();});
  if(active==='decide'){
   el('p',t('dilemma.'+d.id),body).className='step-question';
   const options=el('div',null,body);options.className='decision-panel';
   for(const o of d.options){
    const b=button('',()=>{decision=o.id;render();},options,false,'dilemma-'+o.id);b.className='choice';
    b.setAttribute('aria-pressed',String(decision===o.id));
    el('span',t('dilemma.'+d.id+'.'+o.id),b).className='order-title';
    el('span',t('dilemma.'+d.id+'.'+o.id+'.effect'),b).className='order-description';
    if(overridesWork(o))el('span',t('dilemma.override'),b).className='dilemma-note';
   }
  }
 }
 const chosenNames=selected.map(id=>t('action.'+id)).join(' · ');
 const orders=card('orders',t('step.orders'),selected.length===2?chosenNames:'',()=>{editOrders=true;render();});
 if(active==='orders')ordersBody(orders);
 else if(needDecision)el('p',t('step.locked.orders'),orders).className='step-locked';
 const confirmBody=card('confirm',t('step.confirm'),'',null);
 if(result){
  const p=el('section',null,confirmBody);p.className='preview-reasons';
  el('strong',t('preview.heading'),p);
  chips(Object.fromEntries(INDICATORS.map(id=>[id,(result.state.stocks[id]??result.state[id])-(s.economy.stocks[id]??s.economy[id])])),p);
  coveragePanel(result,p);reasonList(result,p,4,s.economy);
 }else if(active==='confirm')el('p',t('unavailable'),confirmBody).className='step-locked';
 else el('p',t('step.locked.confirm'),confirmBody).className='step-locked';
 // Barra di conferma: il conto degli ordini e il pulsante, che dice che cosa manca.
 const bar=el('div',null,confirmBody);bar.className='confirm-bar';
 const status=el('div',null,bar);status.className='bar-status';
 el('span',t('ordersSelected',{n:selected.length}),status);
 const row=el('div',null,status);row.className='chosen-row';
 for(const id of selected)button(t('action.'+id)+' ×',()=>{selected=selected.filter(x=>x!==id);editOrders=false;render();},row,false,'chosen-'+id).setAttribute('aria-label',t('bar.remove',{name:t('action.'+id)}));
 const confirmButton=button(t(confirmKey(!!turn.dilemma,decision,selected.length)),()=>{
  const p=tryPreview(s,selected,decision);if(!p)return;
  const before=s.economy,oldLevel=turn.level;
  s=advance(s,selected,decision);
  last={result:p.result,before,after:s.economy,ids:[...selected],turnIndex:turn.index,year:turn.year,chapter:s.history.at(-1).chapter??null};
  nextScreen=current(s)&&current(s).level!==oldLevel?'chapter':'game';screen='report';
  selected=[];decision=null;sector='all';editOrders=false;shownStep=null;save();pendingFocus=true;render();window.scrollTo(0,0);
 },bar,!result,'confirm');confirmButton.className='primary';
 button(t('restart'),reset,root).className='quiet';
 // Cambio di passo nello stesso turno: il focus e lo scorrimento vanno al nuovo passo; il tutorial lo annuncia.
 const changed=shownTurn===s.index&&shownStep!==null&&shownStep!==active;
 shownStep=active;shownTurn=s.index;
 if(tutorial&&announcedStep!==tipIndex){announcedStep=tipIndex;if(tipIndex>0)announce(document.querySelector('.step-tip')?.textContent??'');}
 return changed;
}
function focusStep(){
 const card=document.querySelector('.step-card.is-active'),h=card?.querySelector('.step-title');
 if(!h)return;
 h.tabIndex=-1;h.focus({preventScroll:true});
 const r=card.getBoundingClientRect();
 if(r.top<0||r.top>innerHeight*.6)card.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}

function ordersBody(body){
 el('p',t('effects.hint'),body).className='step-sub';
 socialPanel(body);
 if(sector!=='all'){
  const f=el('p',null,body);f.className='filter-note';
  el('span',t('filter.on',{name:t('sector.'+sector)})+' ',f);
  button(t('filter.all'),()=>{sector='all';render();},f,false,'filter-all').className='step-change';
  el('p',t('sector.help.'+sector),body).className='sector-help';
 }
 const states=orderStates(s,selected,decision);
 const groups=sector==='all'?sectorIds:[sector];
 body.append(Object.assign(document.createElement('span'),{id:'orders-heading'}));
 for(const g of groups){
  const items=sector==='all'?states.filter(o=>sectorsOf(o.id)[0]===g):states.filter(o=>o.sectors.includes(sector)||o.chosen);
  if(!items.length)continue;
  if(sector==='all')el('h3',t('sector.'+g),body).className='order-group';
  const grid=el('div',null,body);grid.className='orders';
  for(const o of items)orderCard(o,grid);
 }
 el('p',t('trade.note'),body).className='sector-help';
}

// Su schermi larghi: situazione a sinistra, azione a destra. Su mobile i wrapper diventano trasparenti e
// l'ordine verticale segue le regole CSS `order` (ordini prima della scena).
function columns(){
 root.className='game';
 const left=document.createElement('div'),right=document.createElement('div');left.className='col-left';right.className='col-right';
 const lead=['.turn-mast','.alarm-note','.crisis-note','.indicators','.prev-outcome','.more-detail','.sector-map'];
 for(const n of [...root.children])(lead.some(sel=>n.matches(sel))?left:right).append(n);
 root.append(left,right);
}

// In classe il server registra la nuova partita (le precedenti restano visibili al docente). Se la rete non risponde la partita non viene cancellata;
// a classe chiusa, scaduta o non trovata si ricomincia solo su questo dispositivo.
const LOCAL_RESTART=['session-unavailable','session-closed','session-expired'];
async function reset(){
 if(!confirm(t('restartConfirm')))return;
 if(classCode&&identity){
  try{const r=await restart(identity);if(Number.isSafeInteger(r.revision))base=r.revision;}
  catch(err){if(!LOCAL_RESTART.includes(err.message)){alert(t('restartError'));return;}}
 }
 s=start(classCode&&identity?identity.seed:newSeed());selected=[];decision=null;last=null;screen='home';prologue=0;sector='all';editOrders=false;shownStep=null;save();pendingFocus=true;render();window.scrollTo(0,0);
}
document.querySelector('#brand').onclick=()=>{screen='home';pendingFocus=true;render();window.scrollTo(0,0);};
for(const l of ['it','ar'])document.querySelector('#'+l).onclick=()=>{lang=l;try{localStorage.setItem(SAVE_KEY+':lang',l);}catch{warning=true;}render();};
render();
