import test from 'node:test';import assert from 'node:assert/strict';
import {config} from '../games/modernita/config.js';
import {runInNewContext} from 'node:vm';import {readFileSync} from 'node:fs';
import {createClassroom,normalizeSettings,csvCell,MAX_CYCLE} from '../games/modernita/classroom.js';
import {start,advance} from '../games/modernita/campaign.js';
import {firstValid} from '../games/modernita/model.js';

// Valori fittizi: l'indirizzo termina in `.invalid` (non risolvibile) e la chiave non e' di nessun progetto.
const FAKE={supabaseUrl:'https://progetto-di-prova.invalid/',supabaseKey:'chiave-di-prova-non-reale'};
// Frammenti separati: il test non contiene mai per intero l'identificativo del progetto di Guerra totale.
const GUERRA_ID='zzzstnkd'+'clqormjqfexy',GUERRA_KEY='sb_publish'+'able_';
const memory=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),map:m};};
// fetch simulato: registra le chiamate e risponde con la funzione data.
const fakeFetch=(answer=()=>({ok:true}))=>{const calls=[];const f=async(url,init)=>{calls.push({url,init,body:init?.body?JSON.parse(init.body):null});const r=answer(url,calls.at(-1));return {ok:r.status===undefined||r.status<400,status:r.status??200,json:async()=>{if(r.badJson)throw Error('json');return r.json??r;}};};f.calls=calls;return f;};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('shipped config is empty and never points at another project',()=>{
 assert.deepEqual(config,{supabaseUrl:'',supabaseKey:''});
 assert.equal(normalizeSettings(config),null);
});
test('local mode (empty configuration): no network call at all',async()=>{
 const f=fakeFetch();
 const c=createClassroom({settings:config,fetchImpl:f,search:'?classe=0123456789ABCDEF',storage:memory()});
 assert.equal(c.configured,false);
 await assert.rejects(c.join('Anna'),/not-configured/);
 await assert.rejects(c.sync({secret:'x'},1),/not-configured/);
 await assert.rejects(c.rpc('teacher','list',{},'t'),/not-configured/);
 await assert.rejects(c.request('/auth/v1/token',{}),/not-configured/);
 assert.equal(f.calls.length,0,'nessuna chiamata a fetch in modalita locale');
 for(const bad of [{supabaseUrl:'https://x.invalid'},{supabaseKey:'k'},{supabaseUrl:'http://example.invalid',supabaseKey:'k'},{supabaseUrl:'ftp://x',supabaseKey:'k'},{supabaseUrl:'https://x.invalid/percorso',supabaseKey:'k'}])assert.equal(normalizeSettings(bad),null,JSON.stringify(bad));
 assert.ok(normalizeSettings({supabaseUrl:'http://127.0.0.1:54321',supabaseKey:'k'}));
});
test('with a fictitious configuration: student join and sync call modernita_student with the expected body and headers',async()=>{
 const f=fakeFetch(()=>({ok:true,player:'p1',session:'s1',seed:7,revision:0})),storage=memory();
 const c=createClassroom({settings:FAKE,fetchImpl:f,search:'?classe=0123456789ABCDEF',storage});
 assert.equal(c.configured,true);assert.equal(c.code,'0123456789ABCDEF');
 const id=await c.join('3B-01');
 assert.equal(id.seed,7);assert.equal(id.alias,'3B-01');assert.match(id.secret,UUID);
 const [call]=f.calls;
 assert.equal(call.url,'https://progetto-di-prova.invalid/rest/v1/rpc/modernita_student');
 assert.equal(call.init.method,'POST');
 assert.equal(call.init.headers.apikey,FAKE.supabaseKey);assert.equal(call.init.headers['Content-Type'],'application/json');
 assert.equal(call.init.headers.Authorization,undefined,'lo studente e anonimo');
 assert.deepEqual(call.body,{p_game:'modernita',p_version:1,p_op:'join',p_data:{code:'0123456789ABCDEF',alias:'3B-01',secret:id.secret}});
 assert.ok(storage.map.has('modernita:identity:0123456789ABCDEF'),'identita nella chiave modernita:identity:');
 assert.equal(c.savedAlias(),'3B-01');
 // Un secondo ingresso riusa la stessa chiave segreta.
 const again=await c.join('3B-01');assert.equal(again.secret,id.secret);
 await c.sync(id,3);
 assert.deepEqual(f.calls.at(-1).body,{p_game:'modernita',p_version:1,p_op:'update',p_data:{code:'0123456789ABCDEF',secret:id.secret,revision:3,cycle:3,status:'playing'}});
 await c.sync(id,4,false,{consent:61,tension:12.5});
 assert.deepEqual(f.calls.at(-1).body.p_data,{code:'0123456789ABCDEF',secret:id.secret,revision:4,cycle:4,consent:61,status:'playing'},'solo gli indicatori interi 0-100');
 await c.sync(id,5,false,{consent:60,tension:14});
 assert.deepEqual(f.calls.at(-1).body.p_data,{code:'0123456789ABCDEF',secret:id.secret,revision:5,cycle:5,consent:60,tension:14,status:'playing'});
 await c.sync(id,MAX_CYCLE);assert.equal(f.calls.at(-1).body.p_data.status,'ended');
 await c.sync(id,6,true);assert.equal(f.calls.at(-1).body.p_data.status,'ended','il crollo chiude la partita prima del turno 20');
});
test('the personal key from the QR code becomes the identity',async()=>{
 const f=fakeFetch(()=>({ok:true,seed:1,revision:0})),ticket='00000000-0000-4000-8000-000000000001';
 const c=createClassroom({settings:FAKE,fetchImpl:f,search:'?classe=0123456789ABCDEF&codice=3C-01&chiave='+ticket,storage:memory()});
 assert.equal(c.ticket,ticket);
 const id=await c.join('3C-01');assert.equal(id.secret,ticket);assert.equal(f.calls[0].body.p_data.secret,ticket);
});
test('teacher calls use modernita_teacher with the bearer token; no path or body mentions another game',async()=>{
 const f=fakeFetch(()=>({ok:true,sessions:[]}));
 const c=createClassroom({settings:FAKE,fetchImpl:f,search:'',storage:memory()});
 await c.rpc('teacher','list',{},'token-di-prova');
 const call=f.calls[0];
 assert.equal(call.url,'https://progetto-di-prova.invalid/rest/v1/rpc/modernita_teacher');
 assert.equal(call.init.headers.Authorization,'Bearer token-di-prova');assert.equal(call.init.headers.apikey,FAKE.supabaseKey);
 assert.equal(call.body.p_game,'modernita');
 await c.request('/auth/v1/token?grant_type=password',{email:'docente@example.org',password:'x'});
 assert.equal(f.calls[1].url,'https://progetto-di-prova.invalid/auth/v1/token?grant_type=password');
 for(const x of f.calls){
  const all=x.url+JSON.stringify(x.init);
  assert.ok(!all.includes(GUERRA_ID)&&!all.includes(GUERRA_KEY)&&!/guerra/i.test(all),'nessun riferimento a Guerra totale: '+x.url);
  assert.ok(x.url.startsWith('https://progetto-di-prova.invalid/'));
 }
});
test('errors: ok:false, HTTP errors and invalid JSON become readable messages',async()=>{
 const run=answer=>createClassroom({settings:FAKE,fetchImpl:fakeFetch(()=>answer),search:'?classe=0123456789ABCDEF',storage:memory()}).rpc('student','join',{});
 await assert.rejects(run({ok:false,error:'class-full'}),/class-full/);
 await assert.rejects(run({status:400,json:{msg:'Invalid login credentials'}}),/Invalid login credentials/);
 await assert.rejects(run({status:401,json:{message:'JWT expired'}}),/JWT expired/);
 await assert.rejects(run({status:500,badJson:true}),/Errore 500/);
});
test('seeds from the database (0 to 4294967295) always give a playable, deterministic game',()=>{
 for(const seed of [0,1,2147483647,2147483648,4294967295]){
  const play=()=>{let s=start(seed);for(let i=0;i<20&&!s.collapsed&&s.index<20;i++){const m=firstValid(s);assert.ok(m,'mossa valida con seed '+seed);s=advance(s,m.ids,m.decision);}return s;};
  const a=play(),b=play();assert.deepEqual(a.economy,b.economy);assert.ok(a.index>=3);
 }
});

test('qrcode.js keeps its MIT licence header and generates a QR code',()=>{
 const text=readFileSync(new URL('../games/modernita/qrcode.js',import.meta.url),'utf8');
 const head=text.split('\n').slice(0,16).join('\n');
 assert.match(head,/Copyright \(c\) 2009 Kazuhiko Arase/);assert.match(head,/Licensed under the MIT license/);assert.match(head,/DENSO WAVE/);
 const ctx={};runInNewContext(text,ctx); // script classico: definisce `qrcode` globale
 const qrcode=ctx.qrcode;
 const q=qrcode(0,'M');q.addData('https://esempio.invalid/games/modernita/?classe=0123456789ABCDEF&codice=3C-01&chiave=00000000-0000-4000-8000-000000000001');q.make();
 assert.match(q.createSvgTag(3,8),/^<svg/);assert.ok(q.getModuleCount()>=21);
});
test('CSV cells are quoted and formulas are neutralised',()=>{
 assert.equal(csvCell('Anna R.'),'"Anna R."');
 assert.equal(csvCell('=SOMMA(A1)'),'"\'=SOMMA(A1)"');assert.equal(csvCell('@x'),'"\'@x"');assert.equal(csvCell('a"b'),'"a""b"');
});

test('restart: calls modernita_student with op restart and returns the new revision; sync keeps the revision separate from the turn',async()=>{
 let revision=20;
 const f=fakeFetch((url,call)=>call.body.p_op==='restart'?{ok:true,revision:++revision,restarts:1}:{ok:true,seed:7,revision}),storage=memory();
 const c=createClassroom({settings:FAKE,fetchImpl:f,search:'?classe=0123456789ABCDEF',storage});
 const id=await c.join('3B-01');
 const r=await c.restart(id);
 assert.equal(r.revision,21);
 assert.equal(f.calls.at(-1).url,'https://progetto-di-prova.invalid/rest/v1/rpc/modernita_student');
 assert.deepEqual(f.calls.at(-1).body,{p_game:'modernita',p_version:1,p_op:'restart',p_data:{code:'0123456789ABCDEF',secret:id.secret}});
 assert.equal(f.calls.at(-1).init.headers.Authorization,undefined,'lo studente e anonimo');
 // Dopo il restart la revisione (base+turno) cresce sempre, il turno riparte da 1.
 await c.sync(id,1,false,{consent:50,tension:20},r.revision+1);
 assert.deepEqual(f.calls.at(-1).body.p_data,{code:'0123456789ABCDEF',secret:id.secret,revision:22,cycle:1,consent:50,tension:20,status:'playing'});
 await c.sync(id,2,false,{},r.revision+2);
 assert.equal(f.calls.at(-1).body.p_data.revision,23);assert.equal(f.calls.at(-1).body.p_data.cycle,2);
 // Senza revisione esplicita coincide con il turno (compatibilita con classi senza restart).
 await c.sync(id,3);assert.equal(f.calls.at(-1).body.p_data.revision,3);
 // Gli errori del server arrivano leggibili: classe chiusa, migrazione mancante.
 const closed=createClassroom({settings:FAKE,fetchImpl:fakeFetch(()=>({ok:false,error:'session-closed'})),search:'?classe=0123456789ABCDEF',storage:memory()});
 await assert.rejects(closed.restart({secret:id.secret}),/session-closed/);
 const old=createClassroom({settings:FAKE,fetchImpl:fakeFetch(()=>({ok:false,error:'invalid-operation'})),search:'?classe=0123456789ABCDEF',storage:memory()});
 await assert.rejects(old.restart({secret:id.secret}),/invalid-operation/);
 // Modalita locale: nessuna chiamata.
 const g=fakeFetch();
 const local=createClassroom({settings:config,fetchImpl:g,search:'?classe=0123456789ABCDEF',storage:memory()});
 await assert.rejects(local.restart({secret:id.secret}),/not-configured/);assert.equal(g.calls.length,0);
});
test('restartError exists in Italian and Arabic and the Arabic text is real Arabic',()=>{
 const it=JSON.parse(readFileSync(new URL('../games/modernita/locales/it.json',import.meta.url),'utf8')),ar=JSON.parse(readFileSync(new URL('../games/modernita/locales/ar.json',import.meta.url),'utf8'));
 assert.ok(it.restartError.length>10);assert.match(ar.restartError,/^[؀-ۿ\s:.،؟]+$/);
});
