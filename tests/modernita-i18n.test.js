import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {translator,validateDictionaries,applyLanguage} from '../src/i18n/index.js';
import {calendar,levels,actions,dilemmas,crises,objectives,sectors} from '../games/modernita/campaign.js';
import {catalogue,regimes,initial,groupsByLevel} from '../games/modernita/economy.js';
const d=Object.fromEntries(['it','ar'].map(l=>[l,JSON.parse(readFileSync(new URL('../games/modernita/locales/'+l+'.json',import.meta.url)))]));

test('dictionary parity and placeholders',()=>{
 assert.equal(validateDictionaries(d),true);
 assert.equal(translator(d,'it')('turn',{n:1,total:20}),'Turno 1 di 20');
 assert.throws(()=>translator(d,'ar')('turn',{n:1}));assert.throws(()=>translator(d,'it')('unknown'));
});
test('direction independent of game state',()=>{
 const root={};applyLanguage(root,'ar');assert.deepEqual(root,{lang:'ar',dir:'rtl'});applyLanguage(root,'it');assert.equal(root.dir,'ltr');
});
test('every engine id has a text',()=>{
 const need=[];
 for(const t of calendar)need.push(t.news);
 for(const [id] of levels)need.push('level.'+id,'level.'+id+'.body','objective.'+id);
 for(const a of actions)need.push('action.'+a.id,'action.'+a.id+'.hint');
 for(const x of dilemmas){need.push('dilemma.'+x.id);for(const o of x.options)need.push('dilemma.'+x.id+'.'+o.id,'dilemma.'+x.id+'.'+o.id+'.effect');}
 for(const c of crises)need.push('crisis.'+c.id);
 for(const e of ['collapse','conflict','debt','strained','resilient'])need.push('ending.'+e,'ending.'+e+'.body');
 for(const p of ['agrarian','artisan','mercantile','mixed'])need.push('profile.'+p,'profile.'+p+'.body');
 for(const g of groupsByLevel.flat())need.push('group.'+g);
 for(const p of Object.keys(catalogue))need.push('project.'+p);
 for(const r of Object.keys(initial().stocks))need.push('resource.'+r);
 for(const i of ['consent','tension','debt','price','workforce','knowledge','labor','guild','press','fiscal'])need.push('indicator.'+i,'indicator.'+i+'.explain');
 for(const [kind,vals] of Object.entries(regimes))for(const v of vals)need.push('regime.'+kind+'.'+v);
 for(const s of Object.keys(sectors))need.push('sector.'+s);
 for(const k of need){assert.ok(Object.hasOwn(d.it,k),'manca it: '+k);assert.ok(Object.hasOwn(d.ar,k),'manca ar: '+k);}
 assert.equal(Object.keys(objectives).length,levels.length);
 for(let i=0;i<20;i++)assert.ok(d.it['news.'+i]);
});
test('texts: no emoji, level IV states the basis of oceanic profits, endings give no moral grades',()=>{
 const emoji=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
 for(const l of ['it','ar'])for(const [k,v] of Object.entries(d[l]))assert.doesNotMatch(v,emoji,l+' '+k);
 for(const k of ['level.oceans.body','news.10','dilemma.oceans']){
  for(const w of ['conquista','lavoro forzato','schiavit'])assert.match(d.it[k],new RegExp(w),k+' '+w);
 }
 assert.match(d.it['level.oceans.body'],/accesso diseguale/);
 assert.match(d.it['level.towns.body'],/Firenze/);
 assert.match(d.it['ending.note'],/non voti morali/);
});
test('Arabic is a draft: the review note exists in the docs',()=>{
 const doc=readFileSync(new URL('../docs/BILANCIAMENTO-MODERNITA.md',import.meta.url),'utf8');
 assert.match(doc,/AR da revisionare da madrelingua/);
});
