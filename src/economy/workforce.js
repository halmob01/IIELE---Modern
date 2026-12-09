// Source provenance: see README.md; revision 5d11f18f7da6e50ae033226e54fd14ad3243d156, core/workforce.js, blob 234343cb6ced27d04b0265295e74538275fd1c3e; UMD to ESM only.
/* Pure integer allocation of a finite workforce. Inspired by Laika's
 * workersOf/targetsOf/recount; aggregated headcounts, not individual tokens.
 * Domain supplies role IDs, requested shares, caps, and a fallback role. */
const nonnegative=v=>Number.isSafeInteger(v)&&v>=0;
const validId=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,40}$/.test(v)&&!['constructor','prototype'].includes(v);
function allocate(total,targets,fallback){
 if(!nonnegative(total)||!Array.isArray(targets)||!validId(fallback))throw Error('Invalid workforce');
 const seen=new Set([fallback]);let left=total;const assigned={};
 for(const t of targets){
  if(!t||!validId(t.id)||seen.has(t.id)||!nonnegative(t.request)||!nonnegative(t.capacity))throw Error('Invalid allocation target');
  seen.add(t.id);assigned[t.id]=Math.min(left,t.request,t.capacity);left-=assigned[t.id];
 }
 assigned[fallback]=left;return assigned;
}
function reconcilePopulation(opening,{births=0,deaths=0,arrivals=0,departures=0}={}){
 if(![opening,births,deaths,arrivals,departures].every(nonnegative)||deaths+departures>opening+births+arrivals)throw Error('Invalid population flows');
 const closing=opening+births-deaths+arrivals-departures;
 if(!nonnegative(closing))throw Error('Population overflow');
 return {opening,births,deaths,arrivals,departures,closing};
}
export {allocate,reconcilePopulation};
