// Tabellone: scena della Bottega derivata dallo stato + selettore dei settori.
import {compilaScene} from '../../bottega/scena.js';
import {composePack} from '../../src/visual/compose.js';
import {createStage,validateStage} from '../../src/visual/stage.js';
import {sceneFor,sceneState,focusIds} from './scenes.js?v=rc6';
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json();};
const assets=Promise.all([get('../../bottega/generati/studi.json'),get('../../bottega/temi.json')]).catch(()=>null);
const palette={paper:'#E8DFC8',paper2:'#D8C9AA',ink:'#252724',red:'#9C382D',blue:'#405B65',sand:'#B68A48','concrete-light':'#B8B3A0','concrete-mid':'#777D75','concrete-dark':'#343C3D',sky:'#C8C0AA',tree:'#565D50'};
let stage=null;
export {sceneState};

// Monta la scena nel contenitore; se gli asset non sono disponibili lascia il riquadro vuoto e segnala l'errore.
export function plate(host,s,focus){
 assets.then(data=>{
  if(!data||!host.isConnected)return;
  try{
   const [libreria,themes]=data;
   const pack=composePack(compilaScene([sceneFor(s,focus)],{libreria,palette:{...themes.temi.laika,...palette}}));
   validateStage(pack.stages[0],{});
   stage?.destroy();
   stage=createStage(host,{reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});
   stage.mount(pack.stages[0],{},{intro:true});
  }catch(e){host.dataset.error='true';console.error(e);}
 });
}

export function board(root,s,focus,t,onSelect){
 const section=document.createElement('section');section.className='poster-scene';root.append(section);
 const art=document.createElement('div');art.className='panorama';art.dataset.sector=focus;art.setAttribute('role','img');art.setAttribute('aria-label',t('board'));section.append(art);
 const caption=document.createElement('div');caption.className='scene-caption';caption.textContent=focus==='all'?t('board'):t(focus==='school'?s.economy.school:focus)+' · '+t('scene.'+sceneState(s,focus));section.append(caption);
 const nav=document.createElement('div');nav.className='hotspots';section.append(nav);
 for(const id of ['all',...focusIds]){
  const b=document.createElement('button');b.type='button';
  const label=id==='all'?t('allOrders'):t(id==='school'?s.economy.school:id);
  b.textContent=label;b.setAttribute('aria-pressed',String(focus===id));
  if(id!=='all')b.dataset.state=sceneState(s,id);
  b.onclick=()=>onSelect(id);nav.append(b);
 }
 plate(art,s,focus);
}
