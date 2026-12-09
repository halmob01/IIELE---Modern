// Scene illustrate di Modernita': schede, stato della scena, simboli ammessi, testi IT/AR. Gira in Node senza browser.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {composePack} from '../src/visual/compose.js';
import {validateStage} from '../src/visual/stage.js';
import {compilaScene} from '../bottega/scena.js';
import {translator} from '../src/i18n/index.js';
import {VARIANTI} from '../bottega/figura/pose.js';
import {start,calendar} from '../games/modernita/campaign.js';
import {FOCUS,STATES,PLATES,SYMBOLS,VARIANTS,sceneState,sceneFor,plateFor,sceneKeys} from '../games/modernita/scenes.js';

const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const studi=read('bottega/generati/studi.json'),temi=read('bottega/temi.json'),catalogo=read('bottega/catalogo.json');
const dict=Object.fromEntries(['it','ar'].map(l=>[l,read('games/modernita/locales/'+l+'.json')]));
const T=Object.fromEntries(Object.keys(dict).map(l=>[l,k=>{assert.ok(typeof dict[l][k]==='string',l+' manca '+k);return dict[l][k];}]));
const voce=id=>catalogo.voci.find(v=>v.id===id);

// Partita sintetica: parte dallo stato iniziale reale e cambia solo cio' che la scena legge.
const make=({food=60,goods=20,pressure={},tension=20,consent=60,built={},site=null,epidemic=false})=>{
 const idx=epidemic?calendar.findIndex(c=>c.epidemic):0;
 const s=structuredClone(start());s.index=idx;const e=s.economy;
 e.stocks.food=food;e.stocks.goods=goods;e.pressure={food:0,goods:0,...pressure};e.tension=tension;e.consent=consent;e.projects.built=built;e.projects.site=site;
 return s;
};
const CASES=[
 ['farm','harvest',{}],['farm','scarcity',{food:10}],['farm','scarcity',{pressure:{food:3}}],
 ['workshops','busy',{}],['workshops','short',{goods:3}],['workshops','short',{pressure:{goods:2}}],['workshops','tension',{tension:60}],
 ['trade','stalls',{}],['trade','market',{built:{market:3}}],['trade','port',{built:{port:3}}],
 ['knowledge','open',{}],['knowledge','school',{built:{school:3}}],['knowledge','press',{built:{school:3,press:3}}],
 ['city','calm',{}],['city','tension',{tension:60}],['city','epidemic',{epidemic:true}],
 ['all','calm',{}],['all','strain',{tension:60}],['all','strain',{consent:10}],['all','strain',{food:5}]
];
const BUILD=['market','warehouse','hospital','school','bank','press','port','offices'];
const stageOf=(sheet)=>{const pk=composePack(compilaScene([sheet],{libreria:studi,palette:temi.temi.modernita}));validateStage(pk.stages[0],{});return pk;};

test('sceneState: pura, deterministica e copre ogni stato dichiarato',()=>{
 const seen={};
 for(const [f,st,o] of CASES){const s=make(o),before=JSON.stringify(s);assert.equal(sceneState(s,f),st,f+' '+st);assert.equal(sceneState(s,f),st);assert.equal(JSON.stringify(s),before,'non muta lo stato');(seen[f]??=new Set()).add(st);}
 for(const f of FOCUS.concat('all'))assert.deepEqual([...seen[f]].sort(),[...STATES[f]].sort(),'stati non coperti: '+f);
 // L'epidemia dipende dal turno corrente della campagna.
 assert.ok(STATES.city.includes('epidemic'));
});

test('ogni scheda di settore, in ogni stato e con ogni condizione di edificio, e\' valida e usa solo simboli e varianti ammessi',()=>{
 const used=new Set(),vars=new Set();let n=0;
 const check=sheet=>{
  const pk=stageOf(sheet);n++;
  for(const e of sheet.elementi)used.add(e.simbolo);
  for(const f of sheet.figure){const v=f.variante??f.formazione?.varianti;for(const x of [v].flat())if(x)vars.add(x);}
  assert.ok(sheet.etichetta.length>20);assert.ok(pk.stages[0].label===sheet.etichetta);
 };
 for(const lang of ['it','ar'])for(const [f,st,o] of CASES){
  check(sceneFor(make(o),f,T[lang]));
  for(const b of BUILD)for(const cond of [{[b]:3},{[b]:1},{[b]:0}])check(sceneFor(make({...o,built:{...o.built,...cond}}),f,T[lang]));
  for(const b of BUILD){const s=make(o);s.economy.projects.site={id:b,remaining:3};check(sceneFor(s,f,T[lang]));}
 }
 for(const lang of ['it','ar'])for(const [kind,ids] of Object.entries(PLATES))for(const id of ids)check(plateFor(kind,kind==='home'?null:id,T[lang]));
 assert.ok(n>500);
 for(const id of used)assert.ok(SYMBOLS.includes(id),'simbolo fuori elenco: '+id);
 for(const v of vars)assert.ok(VARIANTS.includes(v),'variante fuori elenco: '+v);
});

test('la scena cambia con lo stato di gioco: stati diversi, schede diverse; edificio nuovo, usurato, in rovina e cantiere sono distinguibili',()=>{
 const sig=(o,f)=>JSON.stringify(sceneFor(make(o),f,T.it));
 for(const f of FOCUS){const by=new Set(CASES.filter(c=>c[0]===f).map(c=>sig(c[2],f)));assert.ok(by.size>=STATES[f].length,f);}
 const cond=c=>sig({built:{warehouse:c}},'farm');
 assert.equal(new Set([cond(3),cond(1),cond(0)]).size,3);
 const s=make({});s.economy.projects.site={id:'warehouse',remaining:4};
 assert.notEqual(JSON.stringify(sceneFor(s,'farm',T.it)),cond(3));
 assert.equal(sig({},'farm'),sig({},'farm'),'deterministica');
 assert.notEqual(sig({},'farm'),sig({},'city'));
});

test('simboli usati: nel catalogo, ne\' archivio ne\' da-fare, e dichiarati in docs/ILLUSTRAZIONI-MODERNITA.md',()=>{
 const doc=readFileSync(new URL('../docs/ILLUSTRAZIONI-MODERNITA.md',import.meta.url),'utf8');
 for(const id of SYMBOLS){
  const v=voce(id);assert.ok(v,'non in catalogo: '+id);assert.ok(['pronto','bozza'].includes(v.stato),id+' '+v.stato);
  assert.ok(studi.symbols.some(x=>x.id===id),'non nei simboli generati: '+id);assert.ok(doc.includes(id),'non documentato: '+id);
 }
 for(const id of SYMBOLS.filter(x=>x.startsWith('modernita-')))assert.equal(voce(id).stato,'bozza',id);
 assert.ok(SYMBOLS.filter(x=>x.startsWith('modernita-')).length<=6,'al massimo sei voci nuove');
 for(const v of VARIANTS)assert.ok(VARIANTI[v],'variante inesistente: '+v);
 for(const v of ['tunica','grembiule','cappuccio'])assert.equal(catalogo.figure.varianti.find(x=>x.id===v)?.stato,'bozza');
});

test('nessun SVG scritto a mano nei file JS del gioco',()=>{
 const dir=new URL('../games/modernita/',import.meta.url);
 // qrcode.js e' la libreria dei QR (Kazuhiko Arase, MIT), usata solo dall'area docenti: disegna i codici QR, non scene.
 for(const f of readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='qrcode.js')){
  const src=readFileSync(new URL(f,dir),'utf8');
  for(const bad of ['<svg','<path','createElementNS','Math.random'])assert.ok(!src.includes(bad),f+' contiene '+bad);
 }
});

test('testi delle scene: tutte le chiavi in italiano e arabo, senza emoji, arabo vero, nessun URL',()=>{
 const emoji=/\p{Extended_Pictographic}/u,lat=/[A-Za-z]{3,}/;
 for(const k of [...sceneKeys(),'scene.pause','scene.resume','scene.replay'])for(const l of ['it','ar']){
  const v=dict[l][k];assert.ok(typeof v==='string'&&v.length>4,l+' '+k);assert.ok(!emoji.test(v)&&!/https?:/.test(v),l+' '+k);
  if(l==='ar')assert.ok(!lat.test(v)&&/[؀-ۿ]/.test(v),'AR '+k);
 }
 assert.equal(new Set(sceneKeys()).size,sceneKeys().length);
});
