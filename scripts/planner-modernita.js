// Bot con orizzonte di tre turni: valuta ogni coppia di ordini simulando i turni successivi con la politica
// "equilibrata" a un turno. Serve a capire se investimenti e piani a medio termine ripagano (i bot a un turno non lo vedono).
// Uso: node scripts/planner-modernita.js [seed] [profondita]   (lento: decine di secondi per seed)
import {start,current,available,preview,advance,ending,profile} from '../games/modernita/campaign.js';

const value=(x,g)=>x.consent-x.tension-g.food*3-g.goods*2-x.debt*.3+x.stocks.cash*.1+Math.min(x.stocks.food,60)*.3+x.workforce*.2;
function candidates(s){
 const a=available(s),opts=current(s).dilemma?.options.map(o=>o.id)??[null],out=[];
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)for(const decision of opts){
  try{const p=preview(s,[a[i].id,a[j].id],decision);out.push({ids:[a[i].id,a[j].id],decision,v:value(p.result.state,p.result.gaps)});}catch{}
 }
 return out.sort((x,y)=>y.v-x.v);
}
const greedy=s=>candidates(s)[0];
function rollout(s,depth){
 let v=0;
 for(let d=0;d<depth&&current(s);d++){const c=greedy(s);if(!c)break;s=advance(s,c.ids,c.decision);v+=value(s.economy,s.history.at(-1).gaps)*(d===depth-1?2:1);}
 return s.collapsed?-1000:v;
}
export function plannerChoice(s,depth=3){
 let best=null;
 for(const c of candidates(s).slice(0,40)){
  const next=advance(s,c.ids,c.decision);
  const v=value(next.economy,next.history.at(-1).gaps)+rollout(next,depth-1);
  if(!best||v>best.v)best={...c,v};
 }
 return best;
}
export function playPlanner(seed,depth=3){
 let s=start(seed);const used={};
 while(current(s)){const c=plannerChoice(s,depth);for(const id of c.ids)used[id]=(used[id]??0)+1;s=advance(s,c.ids,c.decision);}
 return {seed,turns:s.index,ending:ending(s),profile:profile(s),consent:s.economy.consent,tension:s.economy.tension,debt:s.economy.debt,built:Object.keys(s.economy.projects.built),used};
}
if(process.argv[1]?.endsWith('planner-modernita.js')){
 const n=Number(process.argv[2]??5),depth=Number(process.argv[3]??3);
 for(let seed=1;seed<=n;seed++)console.log(JSON.stringify(playPlanner(seed,depth)));
}
