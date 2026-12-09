// Mappa dei settori: una scena illustrata (motore visivo, vedi scene-host.js) sopra cinque pulsanti reali con etichetta,
// stato sintetico, edifici ed ordini. La scena e' un'immagine descritta (role=img): i pulsanti restano il modo di agire.
import {boardView} from './model.js?v=m1';
import {sceneFor} from './scenes.js?v=m1';
import {sceneFigure} from './scene-host.js?v=m1';

function buildingItem(b,t,parent){
 const row=document.createElement('span');row.className='building '+b.state;
 const label=document.createElement('span');
 label.textContent=t('project.'+b.id)+(b.state==='site'?' · '+t('board.site',{n:b.remaining}):b.state==='ruin'?' · '+t('board.ruin'):'');
 row.append(label);
 if(b.state==='site'){const p=document.createElement('progress');p.max=b.work;p.value=b.work-b.remaining;p.setAttribute('aria-label',t('projectProgress'));row.append(p);}
 parent.append(row);
}
export function board(root,s,sector,t,onSelect,slot='board'){
 const section=document.createElement('section');section.className='sector-map';section.setAttribute('aria-label',t('board.map'));root.append(section);
 section.append(sceneFigure(slot,sceneFor(s,sector,t),t));
 const grid=document.createElement('div');grid.className='map-grid';section.append(grid);
 for(const z of boardView(s)){
  const b=document.createElement('button');b.type='button';b.className='zone';b.dataset.zone=z.id;b.dataset.fid='zone-'+z.id;
  b.setAttribute('aria-pressed',String(sector===z.id));
  const name=document.createElement('span');name.className='zone-name';name.textContent=t('sector.'+z.id);b.append(name);
  const st=document.createElement('span');st.className='zone-state';st.textContent=t(z.status.key,{n:z.status.n});b.append(st);
  for(const x of z.buildings)buildingItem(x,t,b);
  const c=document.createElement('span');c.className='zone-count';c.textContent=t('board.orders',{n:z.orders});b.append(c);
  b.addEventListener('click',()=>onSelect(sector===z.id?'all':z.id));
  grid.append(b);
 }
 const all=document.createElement('button');all.type='button';all.className='map-all';all.dataset.fid='zone-all';all.textContent=t('allOrders');all.setAttribute('aria-pressed',String(sector==='all'));
 all.addEventListener('click',()=>onSelect('all'));section.append(all);
}
