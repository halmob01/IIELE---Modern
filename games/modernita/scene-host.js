// Ospite delle scene: compone la scheda (scenes.js) con il motore visivo di LAIKA e la monta in un riquadro.
// Un solo orologio (createStage), una scena per "slot" che sopravvive ai render dell'app: se la scheda non cambia non si rimonta
// e l'animazione non riparte. Nessuna richiesta esterna: simboli e tema sono file del repository, caricati la prima volta.
// Se qualcosa fallisce il riquadro resta con la didascalia testuale (data-error).
import {composePack} from '../../src/visual/compose.js';
import {createStage,validateStage} from '../../src/visual/stage.js';
import {compilaScene} from '../../bottega/scena.js';

const KIT_STUDI=new URL('../../bottega/generati/studi.json',import.meta.url);
const KIT_TEMI=new URL('../../bottega/temi.json',import.meta.url);
const THEME='modernita';
let kit=null;
function loadKit(){
 kit??=Promise.all([fetch(KIT_STUDI),fetch(KIT_TEMI)]).then(async rs=>{
  if(!rs.every(r=>r.ok))throw new Error('kit');
  const [studi,temi]=await Promise.all(rs.map(r=>r.json()));
  return {studi,palette:temi.temi[THEME]};
 }).catch(e=>{kit=null;throw e;});
 return kit;
}
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const slots=new Map();
const now=()=>performance.now();

function entryFor(slot,t){
 let e=slots.get(slot);if(e)return e;
 const fig=document.createElement('figure');fig.className='scene';fig.dataset.slot=slot;
 const stageHost=document.createElement('div');stageHost.className='scene-stage';fig.append(stageHost);
 const cap=document.createElement('figcaption');cap.className='scene-caption';fig.append(cap);
 const controls=document.createElement('div');controls.className='scene-controls';fig.append(controls);
 const mk=(cls,key)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=t(key);controls.append(b);return b;};
 e={fig,stageHost,cap,controls,sig:'',token:0,stage:null,label:'',
  pause:mk('scene-pause','scene.pause'),replay:mk('scene-replay','scene.replay')};
 e.stage=createStage(stageHost,{reducedMotion:reduced(),onCaption:text=>{e.cap.textContent=text;}});
 e.pause.addEventListener('click',()=>{
  if(e.stage.paused){e.stage.resume();}else if(e.stage.active){e.stage.pause();}
  e.sync();
 });
 e.replay.addEventListener('click',()=>{e.stage.replay();e.sync();});
 e.sync=()=>{e.pause.textContent=e.t(e.stage.paused?'scene.resume':'scene.pause');e.pause.setAttribute('aria-pressed',String(e.stage.paused));};
 if(typeof matchMedia==='function'){
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener?.('change',()=>{e.stage.setReducedMotion(mq.matches);e.controls.hidden=mq.matches;});
 }
 slots.set(slot,e);return e;
}

// Restituisce il riquadro della scena per `slot`; `sheet` e' la scheda gia' tradotta (etichetta e didascalie nella lingua attuale).
export function sceneFigure(slot,sheet,t){
 const e=entryFor(slot,t);e.t=t;
 // Una sola scena anima per volta: le altre si fermano nel loro stato finale.
 for(const [k,o] of slots)if(k!==slot&&o.stage.active)o.stage.skip();
 e.pause.textContent=t('scene.pause');e.replay.textContent=t('scene.replay');
 e.controls.hidden=reduced();
 const sig=JSON.stringify(sheet);
 if(sig===e.sig)return e.fig;
 e.sig=sig;e.fig.dataset.scene=sheet.id;e.fig.removeAttribute('data-error');e.fig.removeAttribute('data-ms');
 e.cap.textContent=sheet.etichetta;
 const token=++e.token,t0=now();
 loadKit().then(({studi,palette})=>{
  if(token!==e.token)return;
  const t1=now();
  const pack=composePack(compilaScene([sheet],{libreria:studi,palette}));
  const stage=pack.stages[0];validateStage(stage,{});
  e.stage.mount(stage,{},{intro:!reduced()});
  e.fig.dataset.ms=String(Math.round(now()-t1));e.fig.dataset.kitMs=String(Math.round(t1-t0));
  e.stageHost.dataset.ready='1';e.sync();
  if(!e.stage.active)e.cap.textContent=e.cap.textContent||sheet.etichetta;
 }).catch(()=>{
  if(token!==e.token)return;
  e.stage.destroy();e.fig.dataset.error='1';e.cap.textContent=sheet.etichetta;
 });
 return e.fig;
}

// Per i test: stato interno delle scene montate.
export function sceneSlots(){return [...slots.keys()];}
