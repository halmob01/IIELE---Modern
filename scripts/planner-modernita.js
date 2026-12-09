// Bot con orizzonte: valuta ogni coppia di ordini simulando i turni successivi con la politica "equilibrata" a un turno.
// Serve a capire se investimenti e piani a medio termine ripagano (i bot a un turno non lo vedono).
// Opzioni (terzo parametro di plannerChoice): `keep` candidati a un turno da approfondire, `builds` se valutare in piu' le coppie che avviano
// un edificio (orizzonte 3-5 turni), `cash` peso della tesoreria nel valore, `residual` peso del valore residuo degli edifici (vedi `assets`).
// Uso: node scripts/planner-modernita.js [seed] [profondita] [--build]   (lento: decine di secondi per seed)
import {start,current,available,preview,advance,ending,profile,calendar} from '../games/modernita/campaign.js';
import {catalogue} from '../games/modernita/economy.js';

// Valore residuo (contabile) degli edifici in piedi o in cantiere: costo x turni rimasti / durata della campagna, pesato come la tesoreria.
// Senza questo termine un orizzonte di 3-5 turni vedrebbe solo la spesa iniziale di un edificio che rende su 10-15 turni.
const assets=(x,turn)=>{
 const ids=[...Object.entries(x.projects.built).filter(([,c])=>c>0).map(([id])=>id),...(x.projects.site?[x.projects.site.id]:[])];
 return ids.reduce((t,id)=>t+catalogue[id].cost,0)*Math.max(0,calendar.length-turn)/calendar.length;
};
const value=(x,g,w=.1,turn=0,res=0)=>x.consent-x.tension-g.food*3-g.goods*2-x.debt*.3+x.stocks.cash*w+Math.min(x.stocks.food,60)*.3+x.workforce*.2+assets(x,turn)*res;
function candidates(s,w,res){
 const a=available(s),opts=current(s).dilemma?.options.map(o=>o.id)??[null],out=[];
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
  if(Object.keys(a[i].policy)[0]===Object.keys(a[j].policy)[0])continue; // coppia in conflitto: evita eccezioni
  for(const decision of opts){
   try{const p=preview(s,[a[i].id,a[j].id],decision);out.push({ids:[a[i].id,a[j].id],decision,v:value(p.result.state,p.result.gaps,w,s.index+1,res)});}catch{}
  }
 }
 return out.sort((x,y)=>y.v-x.v);
}
const greedy=(s,w,res)=>candidates(s,w,res)[0];
function rollout(s,depth,w,res){
 let v=0;
 for(let d=0;d<depth&&current(s);d++){const c=greedy(s,w,res);if(!c)break;s=advance(s,c.ids,c.decision);v+=value(s.economy,s.history.at(-1).gaps,w,s.index,res)*(d===depth-1?2:1);}
 return s.collapsed?-1000:v;
}
const isBuild=c=>c.ids.some(id=>id.startsWith('build-'));
export function plannerChoice(s,depth=3,{keep=40,builds=false,cash=.1,residual=0}={}){
 const all=candidates(s,cash,residual);
 let pool=all.slice(0,keep);
 if(builds){
  // per ogni edificio disponibile, le due migliori coppie che lo avviano (il resto del governo lo sceglie il valore a un turno)
  const byBuild={};
  for(const c of all)for(const id of c.ids)if(id.startsWith('build-')&&(byBuild[id]=(byBuild[id]??0)+1)<=2&&!pool.includes(c))pool=[...pool,c];
 }
 let best=null;
 for(const c of pool){
  const next=advance(s,c.ids,c.decision);
  const v=value(next.economy,next.history.at(-1).gaps,cash,next.index,residual)+rollout(next,depth-1,cash,residual);
  if(!best||v>best.v)best={...c,v};
 }
 return best;
}
export function playPlanner(seed,depth=3,opts={}){
 let s=start(seed);const used={};
 while(current(s)){const c=plannerChoice(s,depth,opts);for(const id of c.ids)used[id]=(used[id]??0)+1;s=advance(s,c.ids,c.decision);}
 return {seed,turns:s.index,ending:ending(s),profile:profile(s),consent:s.economy.consent,tension:s.economy.tension,debt:s.economy.debt,knowledge:s.economy.knowledge,built:Object.keys(s.economy.projects.built),used};
}
if(process.argv[1]?.endsWith('planner-modernita.js')){
 const nums=process.argv.slice(2).filter(a=>/^\d+$/.test(a)).map(Number),n=nums[0]??5,depth=nums[1]??3,builds=process.argv.includes('--build');
 for(let seed=1;seed<=n;seed++)console.log(JSON.stringify(playPlanner(seed,depth,builds?{keep:15,builds:true,cash:.25,residual:1}:{})));
}
