/* Simulazioni della città moderna (gioco/): strategie automatiche sul motore reale. Ripreso da Anno Mille (scripts/simulate-gioco.cjs).
 * Uso: node scripts/simulate.cjs [partite per strategia]. Misura struttura e rischi, non divertimento. */
const C=require('../gioco/campagna.js'),E=require('../gioco/economia.js');
const N=Number(process.argv[2]??200);

function pairs(s){
 const list=C.available(s),out=[];
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(list[i].key!==list[j].key)out.push([list[i].id,list[j].id]);
 return out;
}
function decisions(s){const t=C.current(s);return t.dilemma?t.dilemma.options.filter(o=>C.optionAllowed(s,o)).map(o=>o.id):[null];}
function legal(s){const out=[];for(const d of decisions(s))for(const p of pairs(s)){try{C.preview(s,p,d);out.push([p,d]);}catch{}}return out;}
function rng(seed){let x=seed*2654435761>>>0||1;return ()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
// Valore di uno stato per i bot "attenti": cibo, fiducia, sviluppo; la fame pesa molto.
function score(e,gap){return E.points(e)*2+e.trust*.8+Math.min(e.grain,e.people)*.5+Math.min(e.coins,40)*.3-gap*6-(e.trust<25?30:0);}

const strategies={
 random:(s,r)=>{const l=legal(s);return l[Math.floor(r()*l.length)];},
 idle:(s)=>{const l=legal(s);return l.find(([p])=>p.includes('share'))??l[0];},
 seller:(s)=>{const l=legal(s);return l.find(([p])=>p.includes('sell')&&p.some(x=>x.startsWith('build')))??l.find(([p])=>p.includes('sell'))??l[0];},
 builder:(s)=>{const l=legal(s);let best=null,bv=-1e9;for(const [p,d] of l){const b=p.find(x=>x.startsWith('build'));const v=(b?E.catalogue[b.slice(6)].points+5:0)+(p.includes('sell')?2:0);if(v>bv){bv=v;best=[p,d];}}return best;},
 // attento: prima nessuno senza cibo, poi un cantiere, poi vendere (stessa strategia di riferimento dei test)
 careful:(s)=>{let best=null,bv=-1e9;for(const [p,d] of legal(s)){const r=C.preview(s,p,d).result;const v=-r.gap*100+(p.some(x=>x.startsWith('build'))?10:0)+(p.includes('sell')?2:0)+E.points(r.state)*.01;if(v>bv){bv=v;best=[p,d];}}return best;},
 greedy:(s)=>{let best=null,bv=-1e9;for(const [p,d] of legal(s)){const r=C.preview(s,p,d).result;const v=score(r.state,r.gap);if(v>bv){bv=v;best=[p,d];}}return best;}
};

function play(name,seed){
 let s=C.start(seed);const r=rng(seed+7);
 while(C.current(s)){const [p,d]=strategies[name](s,r);s=C.advance(s,p,d);}
 return C.summary(s);
}
const report={};
for(const name of Object.keys(strategies)){
 const runs=Array.from({length:name==='greedy'?Math.min(N,60):N},(_,i)=>play(name,i+1));
 const avg=f=>Math.round(runs.reduce((n,x)=>n+f(x),0)/runs.length*10)/10;
 const tally=f=>runs.reduce((m,x)=>{const k=f(x);m[k]=(m[k]??0)+1;return m;},{});
 report[name]={runs:runs.length,collapse:runs.filter(x=>x.collapsed).length,turns:avg(x=>x.turns),people:avg(x=>x.final.people),coins:avg(x=>x.final.coins),trust:avg(x=>x.final.trust),points:avg(x=>E.points(x.final)),famineTurns:avg(x=>x.facts.famineTurns),knowledge:avg(x=>x.final.knowledge),
  endings:tally(x=>x.ending),ranks:tally(x=>E.rank(x.final).id),chapters:Object.fromEntries(C.levels.map(([id])=>[id,runs.filter(x=>x.facts.chapters.find(c=>c.id===id)?.met).length])),
  orders:tally(x=>x.facts.topOrders[0])};
}
console.log(JSON.stringify(report,null,1));
