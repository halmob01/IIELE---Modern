// Mappa dei settori: pianta stilizzata della citta' immaginaria, in HTML e SVG inline. Non e' una scena animata.
// Le cinque aree sono pulsanti reali (etichetta, stato sintetico, numero di ordini); gli edifici sono forme etichettate.
import {boardView} from './model.js';

const SVG='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},parent=null)=>{const n=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;};
// Forme in un riquadro 18x18: ogni edificio ha una sagoma diversa, cosi' il tipo non dipende dal colore.
const SHAPES={
 market:'M1 7 L9 2 L17 7 Z M3 8 H15 V16 H3 Z',
 warehouse:'M1 16 V6 L9 2 L17 6 V16 Z',
 hospital:'M7 2 H11 V7 H16 V11 H11 V16 H7 V11 H2 V7 H7 Z',
 school:'M1 8 L9 3 L17 8 V10 H1 Z M3 11 H15 V16 H3 Z',
 bank:'M1 6 L9 2 L17 6 Z M3 8 H5 V14 H3 Z M8 8 H10 V14 H8 Z M13 8 H15 V14 H13 Z M1 15 H17 V17 H1 Z',
 press:'M2 3 H16 V15 H2 Z M5 6 H13 M5 9 H13 M5 12 H10',
 port:'M9 2 V13 M5 6 H13 M3 11 C4 16 14 16 15 11',
 offices:'M4 2 H14 V16 H4 Z M7 5 H11 M7 8 H11 M7 11 H11'
};
const LINES=new Set(['port']);
function shape(id){
 const s=svg('svg',{viewBox:'0 0 18 18','aria-hidden':'true',focusable:'false'});
 const p=svg('path',{d:SHAPES[id]??SHAPES.offices},s);
 if(LINES.has(id)||id==='press'||id==='offices'){p.setAttribute('fill-rule','evenodd');p.setAttribute('stroke-width','1.6');if(LINES.has(id))p.setAttribute('fill','none');}
 else p.setAttribute('stroke-width','.5');
 return s;
}
function roads(parent){
 const s=svg('svg',{class:'map-roads',viewBox:'0 0 100 60',preserveAspectRatio:'none','aria-hidden':'true',focusable:'false'},parent);
 svg('path',{d:'M0 36 C20 30 35 44 55 38 S85 28 100 34',fill:'none',stroke:'#2B5B7D',opacity:'.35','stroke-width':'3','vector-effect':'non-scaling-stroke'},s);
 svg('path',{d:'M34 0 V60 M0 30 H100 M66 0 V60',fill:'none',stroke:'#22262B',opacity:'.18','stroke-width':'2','stroke-dasharray':'6 4','vector-effect':'non-scaling-stroke'},s);
}
function buildingItem(b,t,parent){
 const row=document.createElement('span');row.className='building '+b.state;
 row.append(shape(b.id));
 const label=document.createElement('span');
 label.textContent=t('project.'+b.id)+(b.state==='site'?' · '+t('board.site',{n:b.remaining}):b.state==='ruin'?' · '+t('board.ruin'):'');
 row.append(label);
 if(b.state==='site'){const p=document.createElement('progress');p.max=b.work;p.value=b.work-b.remaining;p.setAttribute('aria-label',t('projectProgress'));row.append(p);}
 parent.append(row);
}
export function board(root,s,sector,t,onSelect){
 const section=document.createElement('section');section.className='sector-map';section.setAttribute('aria-label',t('board.map'));root.append(section);
 roads(section);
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
