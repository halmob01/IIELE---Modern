/* La città moderna — interfaccia del test finale (contenuti e correzione in test-finale.js). Copiata da Anno Mille
 * (halmob01/sito-anno-mille, gioco/test-finale-ui.js): cambiano solo nomi, chiave di salvataggio e colonne del diario. Una tappa alla volta; dentro la tappa
 * le domande compaiono una dopo l'altra. Domande chiuse formative: primo errore → aiuto legato all'errore, secondo → aiuto più
 * preciso, poi la soluzione (registrata come vista). Domande aperte: si salvano e si possono riscrivere; le valuta il docente.
 * Le risposte restano sul dispositivo e, se lo studente è in classe, si inviano al server (classe.js). */
(function(root){
'use strict';
const F=root.ModernaTestFinale;
const STORE='moderna:test-finale:v1';

function el(tag,txt,parent,cls=''){const e=document.createElement(tag);if(txt!==null&&txt!==undefined)e.textContent=txt;if(cls)e.className=cls;if(parent)parent.append(e);return e;}
function button(txt,fn,parent,cls='',disabled=false){const b=el('button',txt,parent,cls);b.type='button';b.disabled=disabled;b.addEventListener('click',fn);return b;}

// Stato salvato: per persona (in classe) o per partita (da soli).
function owner(ctx){const p=ctx.K?.player();return p?'p:'+p.code+':'+p.player:'s:'+ctx.state.seed;}
function loadStore(ctx){try{const d=JSON.parse(localStorage.getItem(STORE));if(d&&d.owner===owner(ctx))return d;}catch{}return {owner:owner(ctx),answers:{},stage:1,comments:{}};}
function saveStore(data){try{localStorage.setItem(STORE,JSON.stringify(data));}catch{}}

function mount(page,ctx){
 const data=loadStore(ctx);
 const key=id=>(ctx.K?.player()?.player??'s'+ctx.state.seed)+':'+id;
 const rows=F.diary(ctx.state.history,ctx.initial,ctx.rankOf);
 const built={'T1.1':F.growth(rows,key('T1.1'))};
 const skipped=built['T1.1']?[]:['T1.1'];
 const work={};// stato non definitivo della domanda in corso (tessere scelte, carte smistate, parte toccata)
 let status='';

 function persist(id,send=true){
  saveStore(data);
  if(send&&ctx.K?.player()){
   const a=data.answers[id];a.sent=null;saveStore(data);
   ctx.K.testAnswer(id,a).then(ok=>{a.sent=ok;saveStore(data);if(!ok){status='Risposta salvata sul dispositivo: non arriva al docente (rete o sessione chiusa). Riprova più tardi con «Invia di nuovo».';draw();}});
  }
 }
 async function resendAll(){
  status='Invio…';draw();let bad=0;
  for(const [id,a] of Object.entries(data.answers)){if(a.sent!==false)continue;const ok=await ctx.K.testAnswer(id,a);a.sent=ok;if(!ok)bad++;}
  saveStore(data);status=bad?'Non riuscito: '+bad+' risposte non inviate.':'Tutte le risposte sono arrivate al docente.';draw();
 }
 // Risposte e commenti già sul server (da un altro dispositivo): si aggiungono a quelle del dispositivo.
 if(ctx.K?.player())ctx.K.testLoad().then(r=>{
  if(!r||!page.isConnected)return;
  for(const [id,a] of Object.entries(r.answers||{}))if(!data.answers[id])data.answers[id]={...a,sent:true};
  data.comments=r.comments||{};saveStore(data);draw();
 });

 const done=item=>{
  if(skipped.includes(item.id))return true;
  if(F.isReading(item))return true;
  const a=data.answers[item.id];if(!a)return false;
  return F.isOpen(item)?Boolean(String(a.answer??'').trim()):Boolean(a.correct||a.solutionSeen);
 };
 const stageOk=st=>F.stageDone(st,data.answers,skipped);

 function draw(){
  page.replaceChildren();page.className='test-final';
  const st=F.stages.find(x=>x.id===data.stage)??F.stages[0];
  el('div','Test finale · tappa '+st.id+' di '+F.stages.length,page,'kicker');
  el('h1',st.title,page);
  const nav=el('nav',null,page,'test-stages');nav.setAttribute('aria-label','Tappe del test');
  for(const x of F.stages){
   const open=x.id===1||stageOk(F.stages[x.id-2]);
   const b=button(x.id+'. '+x.title,()=>{data.stage=x.id;saveStore(data);draw();window.scrollTo(0,0);},nav,'quiet'+(x.id===st.id?' is-current':'')+(stageOk(x)?' is-done':''),!open);
   if(x.id===st.id)b.setAttribute('aria-current','step');
  }
  el('p',st.intro,page,'copy');
  for(const item of st.items){
   if(skipped.includes(item.id))continue;
   const box=el('section',null,page,'test-item');box.dataset.item=item.id;
   renderItem(item,box);
   if(!done(item))break;
  }
  const foot=el('div',null,page,'test-foot');
  if(status){const p=el('p',status,foot,'class-status');p.setAttribute('role','status');}
  if(stageOk(st)){
   const next=F.stages.find(x=>x.id===st.id+1);
   if(next)button('Vai alla tappa '+next.id+': '+next.title,()=>{data.stage=next.id;saveStore(data);draw();window.scrollTo(0,0);},foot,'primary');
   else el('p',ctx.K?.player()?'Hai finito il test. Le risposte aperte le legge e le valuta il docente.':'Hai finito il test. Le risposte restano su questo dispositivo: non sei entrato in una classe.',foot,'note');
  }
  if(ctx.K?.player()&&Object.values(data.answers).some(a=>a.sent===false))button('Invia di nuovo',resendAll,foot,'quiet');
  button('Torna alla partita',ctx.back,foot,'quiet');
 }

 function feedbackBox(box,item,a){
  const fb=el('div',null,box,'review-feedback is-right');fb.setAttribute('role','status');
  el('strong',a.correct&&!a.solutionSeen?'Giusto.':'Ecco la soluzione.',fb);
  const why=item.type==='p-growth'?built['T1.1'].why:item.why;
  if(why)el('p',why,fb);
 }
 function hintBox(box,text){if(!text)return;const h=el('div',null,box,'review-feedback is-wrong');h.setAttribute('role','status');el('strong','Non ancora.',h);el('p',text,h);}
 function attempt(item,response){
  const a=data.answers[item.id]??{attempts:0};
  const ok=F.check(item,response,built[item.id]);
  data.answers[item.id]={...a,answer:response,correct:ok,attempts:(a.attempts||0)+1,solutionSeen:Boolean(a.solutionSeen),lastWrong:ok?null:response};
  persist(item.id);draw();
 }
 function reveal(item,answer){
  const a=data.answers[item.id]??{attempts:0};
  data.answers[item.id]={...a,answer,correct:true,solutionSeen:true,lastWrong:null};
  persist(item.id);draw();
 }
 function wrongHint(box,item,a){
  if(!a||a.correct||a.solutionSeen)return;
  hintBox(box,F.hint(item,a.lastWrong??a.answer,a.attempts));
  if(a.attempts>=1)button('Mostra la soluzione',()=>reveal(item,solution(item)),box,'quiet');
 }
 function solution(item){
  if(item.type==='p-growth')return built['T1.1'].answer;
  if(item.type==='choice')return item.answer;
  if(item.type==='chain')return item.answers[0];
  if(item.type==='sort')return Object.fromEntries(item.cards.map(c=>[c.id,c.group]));
  if(item.type==='error')return {segment:item.wrong,option:item.answer};
  return null;
 }

 function renderItem(item,box){
  const a=data.answers[item.id],finished=done(item);
  if(item.type==='diary'){
   el('h2',item.prompt,box);
   const wrap=el('div',null,box,'table-wrap test-diary');const table=el('table',null,wrap);const head=el('tr',null,table);
   // Telefono: l'anno sta sotto il nome del capitolo, così la tabella non esce dallo schermo.
   for(const h of ['Capitolo','Abitanti','Ducati','Sapere','Rango'])el('th',h,head);
   for(const r of rows){const tr=el('tr',null,table);const th=el('th',r.name,tr);el('small',String(r.year),th,'year');for(const v of [r.people,r.coins,r.knowledge])el('td',String(v),tr);el('td',r.rank?ctx.rankName(r.rank):'',tr);}
   if(ctx.state.collapsed)el('p','La tua partita si è fermata prima della fine: il test usa i capitoli che hai giocato.',box,'note');
   return;
  }
  if(item.type==='words'||item.type==='synthesis'){
   el('h2',item.prompt,box);
   const ul=el('ul',null,box,'lines recap');
   if(item.type==='words')for(const [w,d] of item.words){const li=el('li',null,ul);el('strong',w+': ',li);li.append(document.createTextNode(d));}
   else for(const line of item.lines)el('li',line,ul);
   return;
  }
  el('p',item.prompt,box,'question');
  if(item.type==='open'){
   const f=el('div',null,box,'test-open');
   const ta=el('textarea',null,f);ta.rows=7;ta.maxLength=2000;ta.value=a?.answer??work[item.id]??'';ta.setAttribute('aria-label',item.prompt);ta.placeholder='Scrivi qui ('+item.lines+')';
   const info=el('p',null,f,'note');const count=()=>{info.textContent=ta.value.length+' caratteri'+(a?' · risposta salvata':'');};count();
   ta.addEventListener('input',()=>{work[item.id]=ta.value;count();});
   button(a?'Salva le modifiche':'Salva la risposta',()=>{const text=ta.value.trim();if(!text){info.textContent='Scrivi la risposta prima di salvarla.';return;}data.answers[item.id]={...(a??{}),answer:text,correct:null,attempts:0,solutionSeen:false};delete work[item.id];persist(item.id);draw();},f,'primary');
   const c=data.comments?.[item.id];
   if(c){const n=el('div',null,box,'teacher-comment');el('strong','Commento del docente',n);el('p',c,n);}
   return;
  }
  if(item.type==='choice'||item.type==='p-growth'){
   const opts=el('div',null,box,'options review-options');opts.setAttribute('role','group');opts.setAttribute('aria-label',item.prompt);
   for(const o of F.options(item,key(item.id),built[item.id])){
    const right=finished&&o.id===solution(item),wrongTried=!finished&&a&&(a.wrongs??[]).includes(o.id);
    const b=button('',()=>{const prev=data.answers[item.id];const wrongs=[...(prev?.wrongs??[])];if(!F.check(item,o.id,built[item.id]))wrongs.push(o.id);data.answers[item.id]={...(prev??{attempts:0}),wrongs};attempt(item,o.id);},opts,'option'+(right?' is-right':'')+(wrongTried?' is-wrong':''),finished||wrongTried);
    el('span',o.text,b,'order-title');
   }
   if(finished)feedbackBox(box,item,a);else wrongHint(box,item,a);
   return;
  }
  if(item.type==='chain'){
   const picked=finished?a.answer:(work[item.id]??[]);
   const seq=el('ol',null,box,'chain-seq');seq.setAttribute('aria-label','La tua catena');
   if(!picked.length)el('li','Tocca le tessere qui sotto, una alla volta.',seq,'chain-empty');
   for(const id of picked){const c=item.cards.find(x=>x.id===id);const li=el('li',null,seq);button(c.text,()=>{work[item.id]=picked.filter(x=>x!==id);draw();},li,'chain-card is-placed',finished);}
   if(!finished){
    const pool=el('div',null,box,'chain-pool');pool.setAttribute('role','group');pool.setAttribute('aria-label','Tessere');
    for(const id of F.arrange(item,key(item.id))){if(picked.includes(id))continue;const c=item.cards.find(x=>x.id===id);button(c.text,()=>{work[item.id]=[...picked,id];draw();},pool,'chain-card');}
    const row=el('div',null,box,'teacher-row');
    button('Controlla',()=>{const r=[...picked];work[item.id]=r;attempt(item,r);},row,'primary',picked.length!==item.answers[0].length);
    if(picked.length)button('Ricomincia',()=>{work[item.id]=[];draw();},row,'quiet');
    wrongHint(box,item,a);
   }else feedbackBox(box,item,a);
   return;
  }
  if(item.type==='sort'){
   const w=finished?a.answer:(work[item.id]??{cards:{},sel:null});
   const placed=finished?a.answer:w.cards;
   const list=el('div',null,box,'sort-cards');
   for(const id of F.arrange(item,key(item.id))){
    const c=item.cards.find(x=>x.id===id),g=item.groups.find(x=>x.id===placed[id]);
    const b=button('',()=>{w.sel=w.sel===id?null:id;work[item.id]=w;draw();},list,'sort-card'+(w.sel===id?' is-selected':'')+(g?' is-placed':''),finished);
    b.setAttribute('aria-pressed',String(w.sel===id));
    el('span',c.text,b,'order-title');el('span',g?g.text:'—',b,'sort-group');
   }
   if(!finished){
    const groups=el('div',null,box,'sort-groups');groups.setAttribute('role','group');groups.setAttribute('aria-label','Gruppi');
    for(const g of item.groups)button(w.sel?'Metti in: '+g.text:g.text,()=>{if(!w.sel)return;w.cards[w.sel]=g.id;w.sel=null;work[item.id]=w;draw();},groups,'quiet',!w.sel);
    const row=el('div',null,box,'teacher-row');
    button('Controlla',()=>{const r={...w.cards};work[item.id]={cards:{...w.cards},sel:null};attempt(item,r);},row,'primary',Object.keys(w.cards).length!==item.cards.length);
    if(a&&!a.correct){const n=item.cards.filter(c=>a.answer?.[c.id]!==c.group).length;if(n)el('p',n===1?'Una frase è nel gruppo sbagliato.':n+' frasi sono nel gruppo sbagliato.',box,'note');}
    wrongHint(box,item,a);
   }else feedbackBox(box,item,a);
   return;
  }
  if(item.type==='error'){
   const w=finished?a.answer:(work[item.id]??{segment:undefined});
   const line=el('p',null,box,'error-line');
   item.segments.forEach((seg,i)=>{const b=button(seg,()=>{work[item.id]={segment:i};draw();},line,'error-seg'+(w.segment===i?' is-selected':''),finished);b.setAttribute('aria-pressed',String(w.segment===i));});
   if(!finished){
    button('È tutto giusto',()=>{delete work[item.id];attempt(item,{segment:null});},box,'quiet');
    if(Number.isInteger(w.segment)){
     el('p','Con che cosa la sostituisci?',box,'note');
     const opts=el('div',null,box,'options review-options');
     for(const o of F.options(item,key(item.id)))button(o.text,()=>{delete work[item.id];attempt(item,{segment:w.segment,option:o.id});},opts,'option');
    }
    wrongHint(box,item,a);
   }else feedbackBox(box,item,a);
  }
 }
 draw();
}
root.ModernaTestUI={mount};
})(globalThis);
