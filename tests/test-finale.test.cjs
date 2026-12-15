/* Test del test finale «La catena della modernità». Ripresi da Anno Mille (tests/test-finale.test.cjs) e adattati. */
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../gioco/economia.js'),C=require('../gioco/campagna.js'),F=require('../gioco/test-finale.js'),R=require('../gioco/ripasso.js');

function pick(s){
 const t=C.current(s);
 const d=t.dilemma?t.dilemma.options.find(o=>C.optionAllowed(s,o)).id:null;
 const list=C.available(s,d);let best=null,bv=-Infinity;
 for(const a of list)for(const b of list){
  if(a.id>=b.id||a.key===b.key)continue;
  let r;try{r=C.preview(s,[a.id,b.id],d).result;}catch{continue;}
  const v=-r.gap*100+(a.key==='project'||b.key==='project'?10:0)+(a.id==='sell'||b.id==='sell'?2:0)+E.points(r.state)*.01+(r.state.trust<30?-20:0);
  if(v>bv){bv=v;best=[a.id,b.id];}
 }
 return [best,d];
}
function playAll(seed){let s=C.start(seed);while(C.current(s)){const [ids,d]=pick(s);s=C.advance(s,ids,d);}return s;}
const choices=()=>F.items().filter(i=>i.type==='choice'||i.type==='error');

test('struttura: 4 tappe, id unici, tre domande aperte, ogni domanda chiusa ha aiuti e spiegazione',()=>{
 assert.equal(F.stages.length,4);
 const ids=F.items().map(i=>i.id);assert.equal(new Set(ids).size,ids.length);
 for(const id of ids)assert.match(id,/^T[1-4]\.[0-9]$|^R[1-3]$/);// stesso formato accettato dal database
 assert.deepEqual(F.items().filter(F.isOpen).map(i=>i.id),F.OPEN);
 for(const i of F.items().filter(F.isClosed)){assert.ok(i.hints?.length>=2,i.id);if(i.type!=='p-growth')assert.ok(i.why,i.id);}
 for(const i of F.items().filter(x=>F.isClosed(x)||F.isOpen(x)))assert.ok(i.short,i.id);// etichetta per il docente
});

test('le domande del test non ripetono quelle di fine capitolo',()=>{
 const asked=Object.values(R.chapters).flatMap(c=>[c.question,...c.options.map(o=>o.text)]);
 for(const i of F.items()){
  for(const text of [i.prompt,...(i.options??[]).map(o=>o.text),...(i.cards??[]).map(c=>c.text)])assert.ok(!asked.includes(text),i.id+': '+text);
 }
});

test('opzioni: lunghezze fra 0,85 e 1,15, la giusta raramente la più lunga, ogni sbagliata è un errore tipico',()=>{
 let longest=0;
 for(const i of choices()){
  const right=i.options.find(o=>o.id===i.answer).text.length,others=i.options.filter(o=>o.id!==i.answer);
  const r=right/Math.max(...others.map(o=>o.text.length));assert.ok(r>=.85&&r<=1.15,i.id+' '+r);
  if(right>=Math.max(...others.map(o=>o.text.length)))longest++;
  for(const o of others)assert.ok(o.error&&o.hint,i.id+o.id);
 }
 assert.ok(longest<=1,'giusta più lunga in '+longest);
});

test('posizioni mostrate equilibrate e stabili',()=>{
 for(const i of choices()){
  const pos=[0,0,0];
  for(let k=0;k<3000;k++)pos[F.options(i,'p'+k+':'+i.id).findIndex(o=>o.id===i.answer)]++;
  for(const p of pos)assert.ok(p/3000>.27&&p/3000<.4,i.id+' '+pos);
  assert.deepEqual(F.options(i,'x'),F.options(i,'x'));
 }
});

test('catena: accetta l’ordine giusto, non le tessere in più né gli anelli invertiti; non parte mai risolta',()=>{
 const i=F.find('T2.1');
 for(const a of i.answers)assert.ok(F.check(i,a));
 assert.ok(!F.check(i,['a','b','c','d','x','f']));
 assert.ok(!F.check(i,['a','b','y','d','e','f']));
 assert.ok(!F.check(i,['f','e','d','c','b','a']));
 assert.ok(!F.check(i,['a','c','b','d','e','f']));// Lutero si diffonde prima che i libri circolino
 assert.ok(!F.check(i,['a','b','c','d','e']));
 for(let k=0;k<500;k++){const o=F.arrange(i,'k'+k);assert.ok(!i.answers.some(a=>a.every((id,j)=>o[j]===id)));}
});

test('smistare e trovare l’errore',()=>{
 const s=F.find('T3.2'),sol=Object.fromEntries(s.cards.map(c=>[c.id,c.group]));
 assert.ok(F.check(s,sol));assert.ok(!F.check(s,{...sol,a:'after'}));assert.ok(!F.check(s,{a:'before'}));
 const sizes=s.groups.map(g=>s.cards.filter(c=>c.group===g.id).length);assert.notEqual(sizes[0],sizes[1]);
 const g=F.find('T4.2'),gs=Object.fromEntries(g.cards.map(c=>[c.id,c.group]));assert.ok(F.check(g,gs));assert.ok(!F.check(g,{...gs,b:'game'}));
 const e=F.find('T2.3');
 assert.ok(F.check(e,{segment:2,option:'a'}));assert.ok(!F.check(e,{segment:2,option:'b'}));assert.ok(!F.check(e,{segment:1,option:'a'}));assert.ok(!F.check(e,{segment:null}));
 assert.match(F.hint(e,{segment:0,option:'a'},1),/un’altra/);
 assert.equal(F.hint(F.find('T2.2'),'b',1),F.find('T2.2').options.find(o=>o.id==='b').hint);
 assert.equal(F.hint(F.find('T2.2'),'b',2),F.find('T2.2').hints[1]);
});

test('lettura in sequenza: la parola «secolarizzazione» compare prima solo nelle spiegazioni dopo la risposta',()=>{
 const before=[];
 for(const st of F.stages)for(const i of st.items){
  if(i.id==='T3.1')break;
  before.push(i.prompt,...(i.options??[]).map(o=>o.text),...(i.cards??[]).map(c=>c.text),...(i.segments??[]));
 }
 for(const text of before)assert.ok(!/secolarizzazion/i.test(text),text);
 assert.ok(!/secolarizzazion/i.test(F.find('T3.1').prompt));assert.match(F.find('T3.1').why,/secolarizzazione/);
});

test('diario e domanda personale sul sapere della partita',()=>{
 const s=playAll(7),rows=F.diary(s.history,E.initial(),e=>E.rank(e).id);
 assert.equal(rows.length,6);assert.equal(rows[0].year,1450);assert.equal(rows[0].knowledge,E.initial().knowledge);
 assert.deepEqual(rows.slice(1).map(r=>r.id),C.levels.map(l=>l[0]));
 const g=F.growth(rows,'k');assert.ok(g);assert.equal(g.options.length,3);
 const deltas=rows.slice(1).map((r,i)=>r.knowledge-rows[i].knowledge),best=rows[1+deltas.indexOf(Math.max(...deltas))].id;
 assert.equal(g.answer,best);assert.ok(g.options.some(o=>o.id===best));
 assert.ok(F.check({type:'p-growth'},best,g));
 assert.equal(F.growth(rows.slice(0,3),'k'),null);// meno di tre capitoli finiti: la domanda non si fa
 const flat=rows.map(r=>({...r,knowledge:4}));assert.equal(F.growth(flat,'k'),null);// nessuna crescita: non si fa
});

test('testo leggibile delle risposte per il docente',()=>{
 assert.match(F.describe(F.find('T2.1'),['a','b']),/→/);
 assert.equal(F.describe(F.find('T2.3'),{segment:null}),'È tutto giusto');
 assert.match(F.describe(F.find('T3.2'),{a:'before'}),/Medioevo/);
 assert.equal(F.describe(F.find('R1'),'testo'),'testo');
 assert.equal(F.describe({type:'p-growth'},'market'),'Banchi e manifatture');
});
