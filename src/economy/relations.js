// Source provenance: see README.md; revision 5d11f18f7da6e50ae033226e54fd14ad3243d156, core/relations.js, blob 73c3054e81500a31f50d0cea9d3e2b25968ba737; UMD to ESM only.
/* Generic bounded stakeholder relations; independent of campaign and domain. */
function shift(values,deltas){const result={...values};for(const [id,n] of Object.entries(deltas)){if(!Object.hasOwn(values,id)||!Number.isSafeInteger(n)||!Number.isSafeInteger(values[id])||values[id]<0||values[id]>100)throw Error('Invalid relation');result[id]=Math.max(0,Math.min(100,values[id]+n));}return result;}
function lowest(values,ids){if(!ids.length||ids.some(id=>!Object.hasOwn(values,id)))throw Error('Invalid stakeholders');return ids.reduce((a,b)=>values[a]<=values[b]?a:b);}
export {shift,lowest};
