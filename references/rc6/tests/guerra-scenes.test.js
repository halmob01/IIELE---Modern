// Le scene del gioco usano solo simboli e figure del catalogo Bottega: compilazione, stato e epoca verificati.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {compilaScene} from '../bottega/scena.js';
import {composePack} from '../src/visual/compose.js';
import {sceneFor,focusIds,sceneState} from '../games/guerra-totale/scenes.js';
import {start,advance,current} from '../games/guerra-totale/campaign.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const libreria=read('../bottega/generati/studi.json'),catalogo=read('../bottega/catalogo.json'),themes=read('../bottega/temi.json');
const voci=new Map(catalogo.voci.map(v=>[v.id,v]));
const palette={...themes.temi.laika,paper:'#E8DFC8',paper2:'#D8C9AA',ink:'#252724',red:'#9C382D',blue:'#405B65',sand:'#B68A48','concrete-light':'#B8B3A0','concrete-mid':'#777D75','concrete-dark':'#343C3D',sky:'#C8C0AA',tree:'#565D50'};
function states(){
 const list=[start(1)];let s=start(2);
 for(let i=0;i<20&&current(s);i++){s=advance(s,['balanced','tax'],current(s).dilemma?.options[0].id??null);list.push(s);}
 list.push({...start(3),index:19,economy:{...start(3).economy,tension:70,school:'hospital',stocks:{...start(3).economy.stocks,food:5,supplies:0},pressure:{food:3,civil:1,front:2},projects:{built:{rail:3,factory:3},site:null}}});
 return list;
}
test('every sector scene compiles with the existing Bottega catalogue',()=>{
 for(const s of states())for(const f of [...focusIds,'all']){
  const scene=sceneFor(s,f);
  assert.doesNotThrow(()=>composePack(compilaScene([scene],{libreria,palette})),f+' @'+s.index);
 }
});
test('scenes only use ready symbols compatible with 1914-1919 (no draft, no post-1945 architecture)',()=>{
 const used=new Set();
 for(const s of states())for(const f of [...focusIds,'all'])for(const e of sceneFor(s,f).elementi)if(e.simbolo)used.add(e.simbolo);
 assert.ok(used.size>10);
 for(const id of used){const v=voci.get(id);assert.ok(v,'simbolo fuori catalogo: '+id);assert.equal(v.stato,'pronto',id+' non è pronto');assert.doesNotMatch(v.epoca??'',/non usare prima del 1945/,id+' è posteriore al 1945');}
});
test('scenes follow the model state',()=>{
 const base=start(1),hospital={...base,economy:{...base.economy,school:'hospital'}},hungry={...base,economy:{...base.economy,stocks:{...base.economy.stocks,food:3}}};
 assert.equal(sceneState(base,'farm'),'harvest');assert.equal(sceneState(hungry,'farm'),'scarcity');
 assert.equal(sceneState(hospital,'school'),'hospital');
 const queue={...base,economy:{...base.economy,pressure:{food:2,civil:0,front:0}}};
 assert.equal(sceneState(queue,'transport'),'queue');
 const protest={...base,economy:{...base.economy,tension:60}};assert.equal(sceneState(protest,'state'),'protest');
 assert.notDeepEqual(sceneFor(base,'transport'),sceneFor(queue,'transport'));
});
