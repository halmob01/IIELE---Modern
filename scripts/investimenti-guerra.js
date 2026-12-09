// Esperimento: la strategia a un turno con un investimento forzato in un turno fissato (ferrovia, fabbrica, ospedale).
// Mostra se gli investimenti ripagano nel medio periodo. Uso: node scripts/investimenti-guerra.js
import {start,current,available,preview,advance,ending} from '../games/guerra-totale/campaign.js';
const value=(x,g)=>x.consent-x.tension-g.food*3-g.front*2-g.civil-x.debt*.3+x.stocks.cash*.1;
function greedy(s,must){const t=current(s),a=available(s),opts=t.dilemma?.options.map(o=>o.id)??[null];let best=null;
for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(const d of opts){const ids=[a[i].id,a[j].id];if(must&&!ids.includes(must))continue;try{const p=preview(s,ids,d);const v=value(p.result.state,p.result.gaps);if(!best||v>best.v)best={ids,d,v};}catch{}}return best;}
function run(seed,plan){let s=start(seed);while(current(s)){const must=plan[s.index];let c=must?greedy(s,must):null;if(!c)c=greedy(s,null);s=advance(s,c.ids,c.d);}return {e:ending(s),cons:s.economy.consent,tens:s.economy.tension,debt:s.economy.debt,col:s.collapsed};}
const plans={none:{},'rail@3':{3:'rail'},'factory@6':{6:'factory'},'hospital@3':{3:'build-hospital'},'rail3+factory6+hosp9':{3:'rail',6:'factory',9:'build-hospital'}};
for(const [name,plan] of Object.entries(plans)){const rs=Array.from({length:40},(_,i)=>run(i+1,plan));const m=k=>(rs.reduce((a,r)=>a+r[k],0)/rs.length).toFixed(1);
console.log(name.padEnd(22),'cons',m('cons'),'tens',m('tens'),'debt',m('debt'),'collapse',rs.filter(r=>r.col).length,'resilient',rs.filter(r=>r.e==='resilient').length);}
