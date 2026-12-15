/* La città moderna — interfaccia. Copiata da Anno Mille (halmob01/sito-anno-mille, gioco/app.js), a sua volta ripresa da
 * Guerra totale (halmob01/guerra-3info, games/guerra-totale/app.js): prologo, capitolo, turno in tre passi (decisione, due ordini,
 * conferma), resoconto, ripasso di fine capitolo, finale. La mappa sta al centro. Aggiunte: sapere, imprevisti simulati etichettati,
 * effetti delle opzioni mostrati come etichette, abitudine (ordini ripetuti che rendono meno). */
(function(){
'use strict';
const K=window.ModernaClasse,E=window.ModernaEconomia,C=window.ModernaCampagna,MG=window.ModernaMappa,T=window.ModernaTesti,R=window.ModernaRipasso;
const t=T.t;
const KEY='moderna:gioco:v1';
const IND=['grain','coins','people','trust','knowledge','points'];
const PROLOGUE=4;
const root=document.querySelector('#game');
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

let s=C.start(newSeed()),selected=[],decision=null,last=null,warning=false,place='all',screen='home',prologue=0,skipTips=false,activeStep=null,nextScreen='game';
// In classe il seme viene dal codice della sessione: tutti giocano con le stesse condizioni.
function newSeed(){const p=K?.player();return p?K.seedOf(p.code):1+Math.floor(Math.random()*2147483000);}
try{
 skipTips=localStorage.getItem(KEY+':tips')==='skip';
 const raw=localStorage.getItem(KEY);
 if(raw){
  const data=JSON.parse(raw);
  if(data.version!==1||!Number.isSafeInteger(data.seed)||!Array.isArray(data.commands)||data.commands.length>C.TOTAL)throw Error('save');
  let r=C.start(data.seed);for(const c of data.commands)r=C.advance(r,c.ids,c.decision);
  s=r;
 }
}catch{warning=true;}
{const p=K?.player();if(p&&!s.index&&s.seed!==K.seedOf(p.code))s=C.start(K.seedOf(p.code));}
const commandsOf=st=>st.history.map(h=>({ids:h.ids,decision:h.decision}));
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify({version:1,seed:s.seed,commands:commandsOf(s)}));warning=false;}catch{warning=true;}}
// Salvataggio in classe (con pseudonimo e PIN): dopo ogni turno e quando si ricomincia. Se non riesce, la partita resta sul dispositivo.
let cloud={state:'',turn:0};
function showCloud(){const n=document.querySelector('#cloud');if(n)n.textContent=cloud.state?t('cloud.'+cloud.state,{n:cloud.turn}):'';}
async function saveCloud(restart=false){
 if(!K?.player())return;
 if(!restart&&!s.index)return;
 cloud={state:'saving',turn:s.index};showCloud();
 const ok=await K.cloudSave({seed:s.seed,commands:commandsOf(s),...(restart?{restart:true}:{})});
 cloud={state:ok?'saved':'failed',turn:s.index};showCloud();
}
// Dopo l'accesso (o all'apertura) si cerca la partita salvata in classe: se è più avanti di quella del dispositivo, si riprende da lì.
async function restoreCloud(){
 const r=await K?.cloudLoad();
 if(!r||r.commands.length<=s.index)return false;
 try{let x=C.start(r.seed);for(const c of r.commands)x=C.advance(x,c.ids,c.decision);s=x;}catch{return false;}
 selected=[];decision=null;last=null;place='all';activeStep=null;saveLocal();cloud={state:'restored',turn:s.index};return true;
}
function save(){saveLocal();saveCloud(false);}

function el(tag,txt,parent=root,cls=''){const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e;}
function button(txt,fn,parent=root,cls='',disabled=false){const b=el('button',txt,parent,cls);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}
const number=n=>new Intl.NumberFormat('it-IT').format(n);
const signed=n=>(n>0?'+':n<0?'−':'')+number(Math.abs(n));
const value=(e,id)=>id==='points'?E.points(e):e[id];
const tone=d=>d>0?'good':d<0?'bad':'neutral';
const danger=(e,id)=>({grain:e.grain<Math.ceil(e.people/4),coins:e.coins<3,trust:e.trust<30,people:false,knowledge:false,points:false}[id]);
const gainOf=e=>Object.entries(E.params.knowledgeGain).reduce((n,[id,v])=>n+(e.built[id]?v:0),0);
function go(next){screen=next;render();window.scrollTo(0,0);}

// Cinque numeri. Con before mostra le variazioni (anteprima e resoconto).
function metrics(e,parent,before=null,{preview=false,compact=false}={}){
 const g=el('div',null,parent,'metrics'+(preview?' is-preview':'')+(compact?' compact':''));
 g.setAttribute('role','group');g.setAttribute('aria-label',preview?t('preview.title'):t('title'));
 for(const id of IND){
  const box=el('div',null,g,'metric metric-'+id);
  el('small',t(id),box);
  el('strong',number(value(e,id)),box);
  if(before){const d=value(e,id)-value(before,id);el('span',d?signed(d):' ',box,'delta '+tone(d));}
  else if(danger(e,id)){box.classList.add('danger');el('span',t('danger.'+id),box,'danger-note');}
  if(!compact){
   const r=E.rank(e);
   const note=id==='grain'?t('need.grain',{n:number(e.people)}):id==='knowledge'?(gainOf(e)?t('need.knowledge',{n:gainOf(e)}):null):id==='people'?t('need.people',{n:number(E.housing(e))}):id==='points'?(r.next?t('need.points',{rank:t('rank.'+r.nextId),n:r.next}):t('need.max')):null;
   if(note)el('span',note,box,'need');
   if(id==='points')el('span',t('rank.'+r.id),box,'rank-badge');
  }
 }
 return g;
}
function chips(effect,parent){
 const row=el('span',null,parent,'effect-row');
 const items=effect?IND.filter(id=>effect[id]):[];
 if(!effect){el('span',t('effects.none'),row,'effect-none');return row;}
 if(!items.length){el('span',t('effects.none'),row,'effect-none');return row;}
 for(const id of items)el('span',t(id)+' '+signed(effect[id]),row,'effect '+tone(effect[id]));
 return row;
}

// Mappa: disegnata dallo stato. Interattiva nel turno: i luoghi filtrano gli ordini.
const pins={countryside:[4,57],palace:[40,22],square:[50,41],press:[38,70],workshops:[62,74],port:[84,8]};
function mapBlock(parent,{e=s.economy,entry=s.history.at(-1)??null,year,previous=null,interactive=false,prefix='map',caption=null,preview=false,counts=null}={}){
 const fig=el('figure',null,parent,'map-stage');
 const art=el('div',null,fig,'map-art');
 art.innerHTML=MG.markup(e,entry,year??(C.current(s)?.year??entry?.year??1450),prefix,previous);
 if(interactive){
  art.classList.add('is-interactive');
  for(const [id,[x,y]] of Object.entries(pins)){
   const b=button('',()=>{place=place===id?'all':id;render();const o=document.querySelector('#orders');if(o&&o.getBoundingClientRect().top>innerHeight*.7)o.scrollIntoView({block:'start',behavior:reduced()?'auto':'smooth'});},art,'map-pin');
   el('span',t('place.'+id),b);
   // Quanti ordini si possono dare in quel luogo in questo turno: la mappa dice dove c'è qualcosa da fare, non che cosa scegliere.
   const n=counts?.[id]??0;if(counts){el('span',number(n),b,'pin-count');b.setAttribute('aria-label',t('map.pinCount',{name:t('place.'+id),n}));if(!n)b.classList.add('is-empty');}
   // I luoghi vicini al bordo destro si ancorano a destra, così il numero non esce dalla mappa sul telefono.
   if(x>75){b.style.right='1%';}else b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-pressed',String(place===id));
  }
  if(preview){fig.classList.add('is-preview');el('span',t('map.preview'),art,'map-preview-tag');}
  const cap=el('figcaption',null,fig,'map-caption');
  el('span',t(preview?'map.previewNote':'map.tap'),cap);
  if(place!=='all')button(t('orders.all'),()=>{place='all';render();},cap,'link');
 }else if(caption)el('figcaption',caption,fig,'map-caption');
 return fig;
}

// Un solo consiglio alla volta, solo quando serve.
function advice(turn){
 const e=s.economy;
 try{const r=E.cycle(e,{},{weather:turn.weather,sack:turn.sack,level:turn.level,effects:{}});if(r.gap>0)return 'hunger';}catch{}
 if(!e.built.press&&turn.level===0&&turn.step>=1)return 'press';
 if(e.trust<30)return 'trust';
 if(e.people>=E.housing(e))return 'crowded';
 if(turn.level===3&&turn.step>=2&&!e.capital&&e.coins<20)return 'capital';
 if(e.coins<4&&e.grain>e.people/2)return 'save';
 if(e.coins>=30&&C.available(s).some(o=>o.key==='project'))return 'invest';
 return null;
}

function narrative(){
 const page=el('section',null,root,'narrative');
 const turn=C.current(s);
 if(screen==='home'){
  el('div',t('home.kicker'),page,'kicker');el('h1',t('title'),page);el('p',t('subtitle'),page,'lead');
  mapBlock(page,{e:s.economy,entry:s.history.at(-1)??null,year:turn?.year??1648,prefix:'home'});
  el('p',t('home.body'),page,'copy');el('p',t('home.how'),page,'how');
  button(t(s.index?'home.resume':'home.start'),()=>{if(s.index)go(C.current(s)?'game':'game');else{prologue=0;go('prologue');}},page,'primary');
  if(s.index)button(t('restart'),reset,page,'quiet');
  el('p',t('home.saved'),page,'note');
  classBox(page);
  return;
 }
 if(screen==='prologue'){
  el('div',number(prologue+1)+' / '+number(PROLOGUE),page,'kicker');
  const dots=el('div',null,page,'dots');for(let i=0;i<PROLOGUE;i++)el('span',null,dots,i<=prologue?'on':'');
  el('h1',t('prologue.'+prologue+'.title'),page);
  if(prologue===0)mapBlock(page,{e:E.initial(),entry:null,year:1450,prefix:'pro'});
  el('p',t('prologue.'+prologue+'.body'),page,'copy');
  if(prologue===1)demo(page);
  if(prologue===2){const dl=el('dl',null,page,'help');for(const id of IND){el('dt',t(id),dl);el('dd',t('help.'+id),dl);}}
  if(prologue===3)el('p',t('objective.press'),page,'goal');
  button(t('continue'),()=>{if(prologue<PROLOGUE-1){prologue++;render();window.scrollTo(0,0);}else go('chapter');},page,'primary');
  button(t('intro.skip'),()=>go('chapter'),page,'quiet');
  return;
 }
 // Inizio capitolo
 const done=s.history.at(-1)?.chapter;
 el('div',t('chapter.kicker',{n:turn.level+1}),page,'kicker');
 el('h1',t('level.'+turn.id),page);
 if(done){const box=el('section',null,page,'chapter-result '+(done.met?'met':'missed'));el('strong',t('chapter.resultTitle')+' · '+t('level.'+done.id),box);el('p',t(done.met?'chapter.met':'chapter.missed'),box);}
 mapBlock(page,{year:turn.year,prefix:'chap'});
 el('p',t('chapter.'+turn.id+'.body'),page,'copy');
 const goal=el('p',null,page,'goal');el('strong',t('goal.label')+': ',goal);el('span',t('objective.'+turn.id),goal);
 button(t('continue'),()=>go('game'),page,'primary');
}
function demo(page){
 const box=el('div',null,page,'demo');el('strong',t('demo.label'),box,'demo-label');
 const card=el('div',null,box,'order demo-order');
 el('span',t('action.build-press'),card,'order-title');el('span',t('order.cost',{n:8}),card,'order-cost');
 chips({grain:-2,coins:-8,people:0,trust:0,knowledge:1,points:5},card);
 el('p',t('demo.note'),box,'note');
}

function render(){
 root.replaceChildren();root.className='';
 document.title=t('title');
 if(warning)el('p',t('saveWarning'),root,'warning');
 if(screen==='report'&&last){report();return;}
 if(screen==='review'&&last?.entry?.chapter){review();return;}
 if(screen==='test'&&!C.current(s)&&window.ModernaTestUI){testScreen();return;}
 if(screen!=='game'){narrative();return;}
 const turn=C.current(s);
 if(!turn){finalScreen();return;}
 root.className='game';
 mission(turn,el('section',null,root,'mission'));
 const left=el('div',null,root,'col-info'),centre=el('div',null,root,'col-map'),right=el('div',null,root,'col-side');
 situation(turn,left,centre);
 flow(turn,right);
}

// Barra della missione: capitolo, tempo che resta, obiettivo e a che punto sei. Descrive, non dice quale ordine dare.
function mission(turn,bar){
 const p=C.progress(s);
 bar.setAttribute('aria-label',t('mission.label'));
 const head=el('div',null,bar,'mission-head');
 el('div',t('chapter.kicker',{n:turn.level+1})+' · '+t('mission.year',{year:turn.year}),head,'kicker');
 el('h1',t('level.'+turn.id),head);
 el('p',t('news.'+turn.index),head,'news');
 const goal=el('div',null,bar,'mission-goal');
 el('strong',t('goal.label'),goal,'mission-title');
 el('p',t('objective.'+turn.id),goal,'mission-text');
 const ul=el('ul',null,goal,'mission-items');
 for(const it of p.items){
  const state=it.done&&!it.failed?'done':it.failed?'failed':'open';
  const li=el('li',null,ul,'is-'+state);
  el('span',null,li,'mark').setAttribute('aria-hidden','true');
  el('span',t('progress.'+it.id+((it.id==='fed'&&state!=='done')||(it.id==='fields'&&state==='done')?'.'+state:''),{value:number(it.value??0),target:number(it.target??0)}),li);
  el('span',t('progress.state.'+state),li,'state');
 }
 const time=el('div',null,bar,'mission-time');
 el('strong',t('mission.turn',{n:p.step+1,total:p.turns}),time);
 const dots=el('div',null,time,'dots');for(let i=0;i<p.turns;i++)el('span',null,dots,i<p.step?'on':i===p.step?'now':'');
 el('small',p.left===1?t('mission.last'):t('mission.left',{n:p.left}),time);
 el('small',t('turn',{n:s.index+1,total:C.TOTAL})+' · '+t('goal.reward'),time,'mission-total');
 if(K?.player()){const cl=el('p',cloud.state?t('cloud.'+cloud.state,{n:cloud.turn}):'',time,'note cloud');cl.id='cloud';}
}

function situation(turn,parent,mapParent){
 if(s.alarm>0){const a=el('section',null,parent,'alarm');a.setAttribute('role','status');el('strong',t('alarm.warn',{n:s.alarm}),a);el('p',t('alarm.why'),a);}
 const result=currentResult(turn);
 metrics(result?result.state:s.economy,parent,result?s.economy:null,{preview:Boolean(result)});
 const out=el('div',null,parent,'outlook');
 el('p',t('weather.'+turn.weather),out,'weather weather-'+turn.weather);
 el('p',t('price.note',{n:E.buyPrice(turn.level,turn.weather,Boolean(s.economy.built.port))}),out,'price');
 if(turn.sack)el('p',t('sack.warn'),out,'raid');
 // Con due ordini validi la mappa mostra il villaggio dopo il turno (anteprima esatta); le novità si evidenziano come nel resoconto.
 const counts={};const usable=C.choices(s,decision).filter(o=>!o.why);
 for(const id of Object.keys(pins))counts[id]=usable.filter(o=>C.placeOf(o.id).includes(id)).length;
 if(result)mapBlock(mapParent,{interactive:true,year:turn.year,prefix:'turn',e:result.state,entry:{flow:result.flow,weather:turn.weather,notes:result.notes},previous:{e:s.economy,entry:s.history.at(-1)??null,year:turn.year},preview:true,counts});
 else mapBlock(mapParent,{interactive:true,year:turn.year,prefix:'turn',counts});
 const a=advice(turn),solved={press:'build-press',hunger:'buy',trust:'feast',crowded:'build-housing',save:'sell'};
 if(a&&!selected.includes(solved[a])){const box=el('p',null,mapParent,'advice');el('strong',t('advice.label')+': ',box);el('span',t('advice.'+a),box);}
}
function currentResult(turn){
 if(selected.length!==2||(turn.dilemma&&decision===null))return null;
 try{return C.preview(s,selected,decision).result;}catch{return null;}
}

function flow(turn,parent){
 const needDecision=Boolean(turn.dilemma)&&decision===null;
 const active=needDecision?'decide':selected.length<2?'orders':'confirm';
 const tips=s.index===0&&!skipTips;
 const list=el('ol',null,parent,'flow');list.setAttribute('aria-label',t('flow.label'));
 let n=0;
 const card=(id,title,summary,onChange)=>{
  const li=el('li',null,list,'step '+(id===active?'is-active':summary?'is-done':'is-locked'));li.dataset.step=id;
  if(id===active)li.setAttribute('aria-current','step');
  const head=el('div',null,li,'step-head');
  el('span',number(++n),head,'step-n');el('h2',title,head);
  if(id!==active&&summary){el('span',summary,head,'step-summary');if(onChange)button(t('step.change'),onChange,head,'link');}
  const body=el('div',null,li,'step-body');
  if(tips&&id===active){
   const k=id==='decide'?0:id==='orders'?(selected.length?2:1):3;
   const tip=el('p',null,body,'tip');tip.setAttribute('role','status');
   el('strong',t('guide.step',{n:k+1})+' ',tip);el('span',t('guide.'+k),tip);
   button(t('tutorial.skip'),()=>{skipTips=true;try{localStorage.setItem(KEY+':tips','skip');}catch{}render();},tip,'link');
  }
  return body;
 };
 if(turn.dilemma){
  const d=turn.dilemma;
  const body=card('decide',t('step.decide'),decision!==null?t('dilemma.'+d.id+'.'+decision):'',()=>{decision=null;selected=[];render();});
  if(active==='decide'){
   el('p',t('kind.'+(d.kind==='event'?'event':'history')),body,'kind kind-'+(d.kind==='event'?'event':'history'));
   el('p',t('dilemma.'+d.id),body,'question');
   const opts=el('div',null,body,'options');
   for(const o of d.options){
    const ok=C.optionAllowed(s,o);
    const b=button('',()=>{decision=o.id;selected=selected.filter(id=>C.available(s,decision).some(x=>x.id===id));render();},opts,'option',!ok);
    el('span',t('dilemma.'+d.id+'.'+o.id),b,'order-title');
    el('span',t('dilemma.'+d.id+'.'+o.id+'.desc'),b,'order-desc');
    optionChips(o,b);
    if(!ok)el('span',t('dilemma.needCoins',{n:o.needCoins}),b,'why');
   }
  }
 }
 const names=selected.map(id=>t('action.'+id)).join(' · ');
 const ob=card('orders',t('step.orders'),selected.length===2?names:'',()=>{selected=[];render();});
 if(active==='orders')ordersBody(ob,turn);
 else if(needDecision)el('p',t('step.locked'),ob,'locked');
 const cb=card('confirm',t('step.confirm'),'',null);
 const result=currentResult(turn);
 if(result){
  const box=el('section',null,cb,'preview');el('strong',t('preview.title'),box);
  metrics(result.state,box,s.economy,{preview:true,compact:true});
  const lines=el('ul',null,box,'lines');for(const line of flowLines(result).slice(0,4))el('li',line,lines);
 }else if(selected.length===2&&!needDecision)el('p',t('confirm.invalid'),cb,'locked');
 const bar=el('div',null,cb,'confirm-bar');
 for(const id of selected)button(t('action.'+id)+' ×',()=>{selected=selected.filter(x=>x!==id);render();},bar,'chosen');
 if(selected.length&&!result&&!needDecision){
  const sum=Object.fromEntries(IND.map(id=>[id,selected.reduce((m,o)=>m+(C.previewOrder(s,o,decision)?.[id]??0),0)]));
  const live=el('div',null,bar,'live');live.setAttribute('aria-live','polite');el('strong',t('bar.partial')+' ',live);chips(sum,live);
 }
 const need=needDecision?'confirm.need.decision':selected.length===0?'confirm.need.two':selected.length===1?'confirm.need.one':null;
 button(t(need??'confirm.go'),confirm,bar,'primary',!result);
 if(activeStep!==active){
  const first=activeStep===null;activeStep=active;
  if(!first)requestAnimationFrame(()=>{const node=document.querySelector('.step.is-active');const r=node?.getBoundingClientRect();if(r&&(r.top<0||r.top>innerHeight*.7))node.scrollIntoView({block:'start',behavior:reduced()?'auto':'smooth'});});
 }
}

// Effetti di un'opzione della decisione, come etichette (da Guerra totale): numeri del gioco, non dati storici.
function optionChips(o,parent){
 const row=el('span',null,parent,'effect-row');
 for(const id of ['grain','coins','people','trust','knowledge'])if(o[id])el('span',t(id)+' '+signed(o[id]),row,'effect '+tone(o[id]));
 for(const id of ['artisans','merchants'])if(o[id])el('span',t('effect.'+id)+' '+signed(o[id]),row,'effect '+tone(o[id]));
 for(const id of ['tradeMult','yieldMult'])if(o[id]!==undefined)el('span',t('effect.'+id,{n:signed(Math.round((o[id]-1)*100))}),row,'effect '+tone(o[id]-1));
 if(o.capital)el('span',t('effect.capital'),row,'effect good');
 if(!row.childNodes.length)el('span',t('effects.none'),row,'effect-none');
}
function ordersBody(body,turn){
 el('p',t('orders.hint'),body,'sub');
 if(place!=='all'){const f=el('p',null,body,'filter');el('span',t('orders.place',{name:t('place.'+place)})+' ',f);button(t('orders.all'),()=>{place='all';render();},f,'link');}
 const all=C.choices(s,decision);
 const inPlace=o=>place==='all'||C.placeOf(o.id).includes(place)||selected.includes(o.id);
 const usable=all.filter(o=>!o.why&&inPlace(o)),blocked=all.filter(o=>o.why&&inPlace(o));
 const holder=el('div',null,body,'orders');holder.id='orders';
 const groups=['project','grain','work','knowledge','community','lord'];
 for(const g of groups){
  const items=usable.filter(o=>o.key===g);if(!items.length)continue;
  el('h3',t('group.'+g),holder,'group');
  const grid=el('div',null,holder,'order-grid');
  for(const o of items)orderCard(o,grid);
 }
 if(blocked.length){
  const more=el('details',null,body,'blocked');el('summary',t('orders.locked')+' ('+blocked.length+')',more);
  const grid=el('div',null,more,'order-grid');
  for(const o of blocked){const c=el('div',null,grid,'order is-blocked');el('span',t('action.'+o.id),c,'order-title');el('span',whyText(o),c,'why');}
 }
}
function whyText(o){
 if(o.why==='cost')return t('why.cost',{n:o.cost});
 if(o.why==='requires'){const p=E.catalogue[o.policy.project];const miss=(p.requires??[]).find(r=>!E.has(s.economy,r));return t('why.requires',{name:t('project.'+miss)});}
 return t('why.'+o.why);
}
function orderCard(o,grid){
 const chosen=selected.includes(o.id),conflict=selected.some(id=>id!==o.id&&C.orders.find(x=>x.id===id).key===o.key);
 const wrap=el('div',null,grid,'order-wrap');
 const b=button('',()=>{selected=chosen?selected.filter(x=>x!==o.id):[...selected,o.id];render();},wrap,'order'+(chosen?' chosen':''),!chosen&&(selected.length===2||conflict));
 b.setAttribute('aria-pressed',String(chosen));
 el('span',t('action.'+o.id),b,'order-title');
 if(o.cost)el('span',t('order.cost',{n:o.cost}),b,'order-cost');
 if(o.repeated)el('span',t('order.repeated'),b,'why habit');
 const eff=C.previewOrder(s,o.id,decision);
 // Senza effetti sui numeri in questo turno (per esempio comprare grano quando basta): si spiega a che cosa serve.
 if(eff&&IND.some(id=>eff[id]))chips(eff,b);else el('span',t('action.desc.'+o.id).split(/\.\s|:\s/)[0]+'.',b,'order-desc');
 const desc=el('p',t('action.desc.'+o.id),wrap,'order-more');desc.hidden=true;desc.id='desc-'+o.id;
 const info=button('?',()=>{desc.hidden=!desc.hidden;info.setAttribute('aria-expanded',String(!desc.hidden));},wrap,'info');
 info.setAttribute('aria-label',t('order.why')+': '+t('action.'+o.id));info.setAttribute('aria-expanded','false');info.setAttribute('aria-controls',desc.id);
 wrap.insertBefore(info,desc);
}

// Frasi del resoconto, nell'ordine in cui le cose accadono.
function flowLines(r){
 const f=r.flow,out=[];
 out.push(t('flow.harvest',{n:f.harvest,f:r.farmers}));
 if(f.tribute)out.push(t('flow.tribute',{n:f.tribute}));
 if(f.raided||f.raidedCoins)out.push(t('flow.raid',{n:f.raided,c:f.raidedCoins??0}));
 if(r.notes.includes('hospital'))out.push(t('flow.hospital'));
 if(f.bought)out.push(t('flow.bought',{n:f.bought,c:f.boughtCost}));
 out.push(r.gap>0?t('flow.famine',{n:r.gap,lost:f.lost}):t('flow.fed'));
 if(f.sold)out.push(t('flow.sold',{n:f.sold,c:f.soldFor}));
 if(f.income)out.push(t('flow.income',{n:f.income,l:f.lordCoins}));
 if(f.tax)out.push(t('flow.tax',{n:f.tax}));
 if(f.books)out.push(t('flow.books',{n:f.books}));
 if(f.learned)out.push(t('flow.learned',{n:f.learned}));
 if(r.built)out.push(t('flow.built',{name:t('project.'+r.built)}));
 if(f.upkeep)out.push(t('flow.upkeep',{n:f.upkeep}));
 if(f.spoiled)out.push(t('flow.spoiled',{n:f.spoiled}));
 if(f.grown)out.push(t('flow.grown',{n:f.grown}));
 if(r.notes.includes('crowded'))out.push(t('flow.crowded'));
 else if(r.notes.includes('tight')&&!r.gap)out.push(t('flow.tight'));
 if(r.trustChange)out.push(t(r.trustChange>0?'flow.trustUp':'flow.trustDown',{n:Math.abs(r.trustChange)}));
 return out;
}

function confirm(){
 const turn=C.current(s),before=s.economy,p=C.preview(s,selected,decision);
 last={...p.result,before,ids:[...selected],decision,dilemma:turn.dilemma?.id??null,turnIndex:s.index,year:turn.year,level:turn.level};
 s=C.advance(s,selected,decision);
 last.entry=s.history.at(-1);
 nextScreen=C.current(s)&&C.current(s).level!==turn.level?'chapter':'game';
 selected=[];decision=null;place='all';activeStep=null;save();go('report');
}

function report(){
 const page=el('section',null,root,'report');
 el('div',t('report.kicker',{n:last.turnIndex+1,year:last.year}),page,'kicker');
 el('h1',t('report.title'),page);
 const o=el('p',null,page,'report-orders');
 if(last.dilemma){el('span',t('report.decision')+' ',o);el('strong',t('dilemma.'+last.dilemma+'.'+last.decision),o);el('br',null,o);}
 el('span',t('report.orders')+' ',o);el('strong',last.ids.map(id=>t('action.'+id)).join(' + '),o);
 const grid=el('div',null,page,'report-grid');
 for(const id of IND){
  const a=value(last.before,id),b=value(last.state,id),d=b-a;
  const row=el('div',null,grid,'report-row '+tone(d));
  el('span',t(id),row,'r-name');el('span',number(a),row,'r-before');el('span','→',row,'r-arrow');el('strong',number(b),row,'r-after');el('span',d?signed(d):t('report.same'),row,'r-delta');
 }
 el('h2',t('report.map'),page);
 const news=MG.news(last.before,last.state,last.entry);
 if(news.length){const ul=el('ul',null,page,'map-news');for(const k of news){const [kind,arg]=k.split(':');el('li',t('mapnews.'+kind,{name:kind==='built'?t('project.'+arg):kind==='rank'?t('rank.'+arg):''}),ul);}}
 mapBlock(page,{e:last.state,entry:last.entry,year:last.year,previous:{e:last.before,entry:null,year:last.year-1},prefix:'rep'});
 el('h2',t('report.what'),page);
 const ul=el('ul',null,page,'lines');for(const line of flowLines(last))el('li',line,ul);
 if(s.alarm>0){const a=el('section',null,page,'alarm');a.setAttribute('role','status');el('strong',t('alarm.warn',{n:s.alarm}),a);el('p',t('alarm.why'),a);}
 const next=C.current(s);
 if(last.entry?.chapter&&R?.chapters[last.entry.chapter.id]){button(t('review.go'),()=>go('review'),page,'primary');return;}
 button(next?(nextScreen==='chapter'?t('report.chapter'):t('report.next',{n:s.index+1})):t('report.final'),()=>go(next?nextScreen:'game'),page,'primary');
}

// Fine capitolo: prima una domanda chiusa, poi il ripasso in tre punti. Pratica formativa: non cambia la partita, non dà punti,
// non va al docente. La risposta resta salvata sul dispositivo (per partita), così ricaricando non si può ritentare.
const REVIEW=KEY+':ripasso';
function answers(){try{const v=JSON.parse(localStorage.getItem(REVIEW)||'null');return v&&v.seed===s.seed?v.answers:{};}catch{return {};}}
function answer(id,option){const a={...answers(),[id]:option};try{localStorage.setItem(REVIEW,JSON.stringify({seed:s.seed,answers:a}));}catch{}}
function review(){
 const ch=last.entry.chapter,q=R.chapters[ch.id],given=answers()[ch.id]??null;
 const page=el('section',null,root,'review');
 el('div',t('review.kicker',{n:last.level+1}),page,'kicker');
 el('h1',t('level.'+ch.id),page);
 const res=el('section',null,page,'chapter-result '+(ch.met?'met':'missed'));el('strong',t('chapter.resultTitle'),res);el('p',t(ch.met?'chapter.met':'chapter.missed'),res);
 el('h2',t('review.question'),page);
 el('p',t('review.note'),page,'note');
 el('p',q.question,page,'question');
 const opts=el('div',null,page,'options review-options');opts.setAttribute('role','group');opts.setAttribute('aria-label',t('review.question'));
 for(const id of R.order(s.seed,ch.id)){
  const o=q.options.find(x=>x.id===id),state=given===null?'':id===q.answer?' is-right':id===given?' is-wrong':' is-other';
  const b=button('',()=>{if(answers()[ch.id])return;answer(ch.id,id);render();requestAnimationFrame(()=>document.querySelector('.review-feedback')?.focus());},opts,'option'+state,given!==null);
  el('span',o.text,b,'order-title');
  if(given!==null&&(id===given||id===q.answer))el('span',t(id===q.answer?'review.right':'review.yours'),b,'review-tag');
 }
 if(given===null)return;
 const chosen=q.options.find(x=>x.id===given),ok=given===q.answer;
 const fb=el('div',null,page,'review-feedback '+(ok?'is-right':'is-wrong'));fb.tabIndex=-1;fb.setAttribute('role','status');
 el('strong',t(ok?'review.ok':'review.no'),fb);el('p',chosen.feedback,fb);
 if(!ok)el('p',q.options.find(x=>x.id===q.answer).feedback,fb);
 el('h2',t('review.recap'),page);
 const ul=el('ul',null,page,'lines recap');for(const line of q.recap)el('li',line,ul);
 const next=C.current(s);
 button(next?t('report.chapter'):t('report.final'),()=>go(next?nextScreen:'game'),page,'primary');
}

function finalScreen(){
 const r=C.summary(s),f=r.facts,page=el('section',null,root,'final');
 el('div',t('final.kicker'),page,'kicker');
 el('h1',t('ending.'+r.ending+'.title'),page);
 el('p',t('ending.'+r.ending+'.body'),page,'copy');
 el('h2',t('final.compare'),page);
 const pair=el('div',null,page,'map-pair');
 mapBlock(pair,{e:r.initial,entry:null,year:1450,prefix:'f0',caption:'1450 · '+t('rank.'+E.rank(r.initial).id)});
 const lastYear=s.history.at(-1)?.year??1450;
 mapBlock(pair,{e:r.final,entry:null,year:lastYear,prefix:'f1',caption:lastYear+' · '+t('rank.'+E.rank(r.final).id)});
 metrics(r.final,page,r.initial,{compact:true});
 el('h2',t('final.facts'),page);
 const ul=el('ul',null,page,'lines');
 el('li',t('fact.famine',{n:f.famineTurns}),ul);if(f.lost)el('li',t('fact.lost',{n:f.lost}),ul);
 el('li',t('fact.trust',{n:f.lowestTrust}),ul);
 el('li',f.built.length?t('fact.built',{list:f.built.map(b=>t('project.'+b)).join(', ')}):t('fact.builtNone'),ul);
 el('li',t('fact.droughts',{n:f.droughts}),ul);if(f.sacks)el('li',t('fact.sacks',{n:f.sacks}),ul);
 el('li',t('fact.knowledge',{n:f.knowledge}),ul);if(f.events)el('li',t('fact.events',{n:f.events}),ul);
 if(f.topOrders.length)el('li',t('fact.orders',{list:f.topOrders.map(x=>t('action.'+x)).join(', ')}),ul);
 el('h2',t('final.chapters'),page);
 const ch=el('ul',null,page,'lines');for(const c of f.chapters)el('li',t('level.'+c.id)+': '+t(c.met?'final.met':'final.missed'),ch);
 el('h2',t('final.years'),page);
 const wrap=el('div',null,page,'table-wrap');const table=el('table',null,wrap);const head=el('tr',null,table);
 for(const h of [t('final.year'),t('people'),t('grain'),t('coins'),t('trust'),t('knowledge'),t('final.rank')])el('th',h,head);
 for(const x of f.series){const tr=el('tr',null,table);el('th',String(x.year),tr);for(const v of [x.people,x.grain,x.coins,x.trust,x.knowledge])el('td',number(v),tr);el('td',t('rank.'+x.rank),tr);}
 el('p',t('final.note'),page,'note');
 el('p',t('final.question'),page,'question');
 classScore(page);
 testBox(page);
 button(t('restart'),reset,page,'quiet');
}

// Test finale «La catena della modernità»: dopo la partita, in quattro tappe (test-finale.js, test-finale-ui.js).
function testBox(page){
 if(!window.ModernaTestUI)return;
 const box=el('section',null,page,'class-box test-box');
 el('h2',t('test.title'),box);
 el('p',t(K?.player()?'test.bodyClass':'test.bodySolo'),box,'note');
 button(t('test.go'),()=>go('test'),box,'primary');
}
function testScreen(){
 const page=el('section',null,root,'test-final');
 window.ModernaTestUI.mount(page,{state:s,initial:E.initial(),rankOf:e=>E.rank(e).id,rankName:id=>t('rank.'+id),K,back:()=>go('game')});
}

// Classe: ingresso con codice (dal QR) e pseudonimo, poi un solo punteggio a fine partita.
let classMsg='',classBusy=false,scoreState=null;
function keyForm(parent,code,who){
 const f=el('form',null,parent,'class-form');
 el('strong',t('class.keyAs',{alias:who.alias}),f,'class-key-name');
 const b=el('button',t('class.login'),f,'primary');b.type='submit';b.disabled=classBusy;
 const st=el('p',classMsg,f,'class-status');st.setAttribute('role','status');
 f.addEventListener('submit',async ev=>{
  ev.preventDefault();if(classBusy)return;
  classBusy=true;b.disabled=true;st.textContent=t('class.wait');
  let r;try{r=await K.joinWithKey(code,who.alias,who.key);}catch{r='offline';}
  classBusy=false;
  if(r==='back'||r==='ok'){
   classMsg='';
   if(r==='ok'){scoreState=null;s=C.start(newSeed());selected=[];decision=null;last=null;place='all';prologue=0;activeStep=null;saveLocal();}
   await restoreCloud();
   if(!cloud.state||cloud.state==='saving')cloud={state:'',turn:0};
   go('home');return;
  }
  classMsg=t('class.err.'+r);st.textContent=classMsg;b.disabled=false;
 });
}
function joinForm(parent,code){
 const f=el('form',null,parent,'class-form');f.noValidate=true;
 let codeInput=null;
 if(!code){const l=el('label',t('class.code'),f);codeInput=el('input',null,l);codeInput.name='code';codeInput.maxLength=24;codeInput.autocomplete='off';codeInput.autocapitalize='characters';codeInput.spellcheck=false;}
 const l=el('label',t('class.alias'),f);const alias=el('input',null,l);alias.name='alias';alias.maxLength=24;alias.autocomplete='username';alias.spellcheck=false;
 const lp=el('label',t('class.pin'),f);const pin=el('input',null,lp);pin.name='pin';pin.type='password';pin.inputMode='numeric';pin.maxLength=6;pin.autocomplete='current-password';pin.pattern='[0-9]*';
 el('p',t('class.aliasHint'),f,'note');el('p',t('class.pinHint'),f,'note');
 if(s.index)el('p',t('class.replace'),f,'note');
 const b=el('button',t('class.login'),f,'primary');b.type='submit';b.disabled=classBusy;
 const st=el('p',classMsg,f,'class-status');st.setAttribute('role','status');
 f.addEventListener('submit',async ev=>{
  ev.preventDefault();if(classBusy)return;
  classBusy=true;b.disabled=true;st.textContent=t('class.wait');
  let r;try{r=await K.join(code??codeInput.value,alias.value,pin.value);}catch{r='offline';}
  classBusy=false;
  if(r==='back'||r==='ok'){
   classMsg='';
   if(r==='ok'){scoreState=null;s=C.start(newSeed());selected=[];decision=null;last=null;place='all';prologue=0;activeStep=null;saveLocal();}
   await restoreCloud();
   if(!cloud.state||cloud.state==='saving')cloud={state:'',turn:0};
   go('home');return;
  }
  classMsg=t('class.err.'+r);st.textContent=classMsg;b.disabled=false;
 });
}
function classBox(page){
 if(!K?.available)return;
 const p=K.player(),code=K.pending(),who=K.pendingKey();
 // Computer condiviso: il link personale di un altro studente della stessa classe sostituisce chi era entrato prima.
 const other=code&&p&&p.code===code&&who&&who.alias.toLowerCase()!==p.alias.toLowerCase();
 if(code&&(!p||p.code!==code||other)){
  const box=el('section',null,page,'class-box is-join');
  el('h2',t('class.joinTitle'),box);el('span',t('class.inCode',{code:K.format(code)}),box,'note');
  el('p',t('class.same'),box,'note');
  if(other)el('p',t('class.switch',{alias:p.alias}),box,'note');
  if(who)keyForm(box,code,who);else joinForm(box,code);
  page.prepend(box);
 }else if(p){
  const box=el('section',null,page,'class-box');
  el('strong',t('class.in',{alias:p.alias}),box);el('span',t('class.inCode',{code:K.format(p.code)}),box,'note');
  const done=K.sent();
  el('p',done?t('class.sentAlready',{n:done.score}):t('class.first'),box,'note');
  const cl=el('p',cloud.state?t('cloud.'+cloud.state,{n:cloud.turn}):'',box,'note cloud');cl.id='cloud';
  standingBlock(box);
  twice(button(t('class.leave'),()=>{K.leave();scoreState=null;go('home');},box,'quiet'),t('class.leave'),t('class.leaveConfirm'));
 }else{
  const d=el('details',null,page,'class-ask');el('summary',t('class.ask'),d);
  el('p',t('class.same'),d,'note');joinForm(d,null);
  if(classMsg)d.open=true;
 }
 const a=el('a',t('class.teacher'),page,'note-link');a.href='docente.html';
}
function classScore(page){
 const p=K?.player();if(!p)return;
 const sc=C.score(s);if(!sc)return;
 const box=el('section',null,page,'class-box score-box');
 el('h2',t('score.title'),box);el('strong',t('score.total',{n:sc.total}),box,'score-total');
 const ul=el('ul',null,box,'lines');
 el('li',t('score.chapters',{met:sc.met,n:sc.chapters}),ul);
 if(s.collapsed)el('li',t('score.collapse'),ul);
 else{el('li',t('score.rank',{rank:t('rank.'+E.rank(s.economy).id),n:sc.rank}),ul);el('li',t('score.trust',{trust:s.economy.trust,n:sc.trust}),ul);}
 const st=el('p',null,box,'class-status');st.setAttribute('role','status');
 const done=K.sent();
 if(done&&done.score!==sc.total&&scoreState!=='ok'){st.textContent=t('score.other',{n:done.score});standingBlock(box);return;}
 if(done){st.textContent=t('score.sent');standingBlock(box);return;}
 let alias=null;
 const addAlias=()=>{if(alias)return;const l=el('label',t('class.alias'),box,'class-alias');alias=el('input',null,l);alias.maxLength=24;alias.value=K.player()?.alias??'';alias.autocomplete='off';box.append(retry);};
 const send=async()=>{
  if(scoreState==='sending')return;
  scoreState='sending';st.textContent=t('score.sending');if(retry)retry.disabled=true;
  let r;try{r=await K.submit(sc.total,alias?alias.value:undefined);}catch{r='offline';}
  scoreState=r;
  if(!box.isConnected){if(screen==='game'&&!C.current(s))render();return;}
  if(r==='ok'){st.textContent=t('score.sent');retry?.remove();alias?.parentElement.remove();standingBlock(box);return;}
  st.textContent=t(r==='refused'?'score.refused':r==='alias'?'class.err.alias':'score.offline');
  if(r==='refused')addAlias();
  retry.disabled=false;
 };
 const retry=button(t('score.retry'),send,box,'quiet');
 if(scoreState===null)send();else{if(scoreState==='refused')addAlias();st.textContent=t({sending:'score.sending',refused:'score.refused',alias:'class.err.alias'}[scoreState]??'score.offline');}
}
// Posizione dello studente e podio (visibile a tutta la classe). Senza la funzione nel database o senza rete non si mostra nulla.
function standingBlock(box){
 const wrap=el('div',null,box,'standing');wrap.hidden=true;
 const fill=async manual=>{
  if(manual)wrap.querySelector('.standing-msg')?.replaceChildren(document.createTextNode(t('rank.loading')));
  const r=await K.standing();
  if(!wrap.isConnected)return;
  wrap.replaceChildren();
  if(!r){if(manual){wrap.hidden=false;el('p',t('rank.unavailable'),wrap,'standing-msg');button(t('rank.refresh'),()=>fill(true),wrap,'quiet');}return;}
  wrap.hidden=false;
  el('h2',t('rank.title'),wrap);
  if(r.position){
   const tied=r.podium.filter(x=>x.score===r.score).length>1||false;
   el('strong',t(tied?'rank.mineTied':'rank.mine',{n:r.position,total:r.total}),wrap,'standing-mine');
  }
  el('h3',t('rank.podium'),wrap);
  const ol=el('ol',null,wrap,'podium');
  if(!r.podium.length)el('li',t('rank.waiting'),ol);
  for(const x of r.podium){const li=el('li',t('rank.row',{n:x.rank,alias:x.alias,score:x.score}),ol);if(K.player()&&x.alias===K.player().alias&&x.score===r.score)li.classList.add('me');}
  button(t('rank.refresh'),()=>fill(true),wrap,'quiet');
 };
 fill(false);
}
// Conferma nella pagina con due tocchi (i dialoghi del browser possono essere bloccati).
function twice(btn,label,confirmLabel){
 btn.addEventListener('click',ev=>{if(btn.dataset.armed!=='1'){ev.stopImmediatePropagation();btn.dataset.armed='1';btn.textContent=confirmLabel;btn.classList.add('armed');setTimeout(()=>{if(btn.isConnected){btn.dataset.armed='';btn.textContent=label;btn.classList.remove('armed');}},5000);}},{capture:true});
 return btn;
}

// Conferma nella pagina (i dialoghi del browser possono essere bloccati): il primo tocco chiede, il secondo ricomincia.
let armed=null;
function reset(ev){
 const btn=ev?.currentTarget;
 if(btn&&armed!==btn){armed=btn;btn.textContent=t('restartConfirm');btn.classList.add('armed');setTimeout(()=>{if(armed===btn&&btn.isConnected){armed=null;btn.textContent=t('restart');btn.classList.remove('armed');}},5000);return;}
 armed=null;
 s=C.start(newSeed());selected=[];decision=null;last=null;place='all';prologue=0;activeStep=null;saveLocal();saveCloud(true);try{localStorage.removeItem(REVIEW);}catch{}go('home');
}
document.querySelector('#brand').addEventListener('click',()=>go('home'));
render();
// Se si è già in classe, controlla se c'è una partita più avanti salvata da un altro dispositivo.
if(K?.player()&&screen==='home')restoreCloud().then(found=>{if(found&&screen==='home')render();});
window.ModernaApp={state:()=>s};
})();
