// Source provenance: see README.md; revision 5d11f18f7da6e50ae033226e54fd14ad3243d156, core/projects.js, blob a0a0583e2ab21f5e46b3fc136bf087c29fb16990; UMD to ESM only.
/* Pure construction lifecycle. Domain supplies project catalogue and eligibility. */
const nn=x=>Number.isSafeInteger(x)&&x>=0;
function validate(defs){
 if(!defs||typeof defs!=='object'||Array.isArray(defs))throw Error('Invalid catalogue');
 for(const [id,d] of Object.entries(defs)){
  if(!/^[a-z][a-z0-9-]{0,40}$/.test(id)||!d||![d.cost,d.work,d.crew,d.maintenance].every(nn)||d.work<1||d.crew<1||!Array.isArray(d.requires)||d.requires.some(r=>r===id||!Object.hasOwn(defs,r)))throw Error('Invalid project definition');
 }
}
function initial(){return {built:{},site:null};}
function canStart(defs,state,id){
 return Object.hasOwn(defs,id)&&!state.site&&!Object.hasOwn(state.built,id)&&defs[id].requires.every(r=>Object.hasOwn(state.built,r));
}
function start(defs,state,id,budget){
 validate(defs);if(!nn(budget)||!canStart(defs,state,id)||budget<defs[id].cost)throw Error('Project unavailable');
 return {state:{built:{...state.built},site:{id,remaining:defs[id].work}},cost:defs[id].cost};
}
function maintain(defs,state,budget){
 validate(defs);if(!nn(budget))throw Error('Invalid maintenance budget');
 const built={},active=[],deteriorated=[],restored=[];let cost=0;
 for(const id of Object.keys(state.built).sort()){
  const d=defs[id],previous=state.built[id];if(!d||!nn(previous)||previous>3)throw Error('Invalid building');
  const paid=budget-cost>=d.maintenance;
  if(paid)cost+=d.maintenance;
  const condition=paid?Math.min(3,previous+1):Math.max(0,previous-1);
  built[id]=condition;if(condition>0)active.push(id);
  if(condition<previous)deteriorated.push(id);if(condition>previous)restored.push(id);
 }
 return {state:{built,site:state.site?{...state.site}:null},cost,active,deteriorated,restored};
}
function advance(defs,state,available){
 validate(defs);if(!nn(available))throw Error('Invalid labor');
 if(!state.site)return {state:{built:{...state.built},site:null},used:0,completed:null};
 const {id,remaining}=state.site,d=defs[id];if(!d||!nn(remaining)||remaining<1||remaining>d.work)throw Error('Invalid site');
 const used=Math.min(available,d.crew,remaining),left=remaining-used;
 return {state:{built:{...state.built,...(left===0?{[id]:3}:{})},site:left?{id,remaining:left}:null},used,completed:left?null:id};
}
export {initial,canStart,start,maintain,advance};
