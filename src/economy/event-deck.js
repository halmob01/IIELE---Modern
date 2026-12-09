// Source provenance: see README.md; revision 5d11f18f7da6e50ae033226e54fd14ad3243d156, core/event-deck.js, blob 5386fbe95add96a02963f2d2f3fbd44211dab019; UMD to ESM only.
/* Pure contextual event selection. Randomness is supplied by the caller. */
function pick(entries,state,draw){if(!Number.isFinite(draw)||draw<0||draw>=1)throw Error('Invalid draw');const eligible=entries.filter(e=>e.when(state));return eligible[Math.floor(draw*eligible.length)]??null;}
export {pick};
