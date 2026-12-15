/* Copiato senza modifiche da halmob01/sito-anno-mille (mappa-asset.js, Feudo II). */
/* Feudo II — reusable SVG miniatures. Original geometry at map scale.
 * Motifs reviewed in Laika's rural kit (sacks, cart, market canopy); no copied
 * paths or Russian period architecture. Shared Feudo palette. Pure functions. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.FeudoMapAssets=api;})(globalThis,function(){
'use strict';
const C={ink:'#172d3b',paper:'#f8f2e4',stone:'#e4d8c4',shade:'#b8ad99',wood:'#83644a',dark:'#594a39',roof:'#146b78',ochre:'#c19a50',green:'#98aa78',water:'#92b3bb'};
const group=(x,y,s,body)=>'<g transform="translate('+x+' '+y+') scale('+s+')" stroke-linejoin="round" stroke-linecap="round">'+body+'</g>';
const path=(d,fill='none',sw=1.5,stroke=C.ink)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
const rect=(x,y,w,h,fill,sw=1.5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+C.ink+'" stroke-width="'+sw+'"/>';
const ellipse=(x,y,rx,ry,fill,stroke='none',sw=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
function tree(x,y,s=1,variant=0){return group(x,y,s,ellipse(3,3,14,4,'#a4a98b')+path('M-2 0L-2 -15L3 -15L3 0Z',C.wood,1)+path(variant?'M-14 -13Q-18 -26 -7 -29Q0 -42 10 -32Q22 -28 16 -15Q10 -7 -2 -11Q-12 -6 -14 -13Z':'M-14 -14Q-21 -23 -11 -31Q-8 -40 2 -36Q14 -39 18 -25Q25 -15 12 -11Q1 -6 -7 -10Z',variant?'#aab783':C.green,1.3)+path('M-5 -14Q4 -17 5 -28M2 -19L11 -22','none',.9,'#667d55'));}
function house(x,y,s=1,kind='rural',variant=0){
 const roofColor=kind==='workshop'?C.ochre:kind==='urban'?(variant%2?'#97674f':C.roof):'#b6a16c';
 const body=ellipse(18,19,24,5,'#c8bda2')+path('M0 0L31 0L41 -7V14L31 21H0Z',C.paper,1.4)+path('M31 0L41 -7V14L31 21Z',C.shade,1)+path('M-4 0L14 -19L27 -26L45 -7L31 0L14 -19Z',roofColor,1.6)+path('M14 -19L27 -26L45 -7L31 0Z',kind==='rural'?'#9b8757':C.roof,1.1)+path('M4 3H27M4 3V19M27 3V19M4 19L27 3','none',.9,C.wood)+rect(13,10,7,11,C.dark,.7)+rect(5,6,6,5,C.water,.8)+rect(23,6,5,5,C.water,.8)+path('M34 1L38 -2V5L34 8Z',C.dark,.6);
 const tile=kind==='rural'?path('M0 -3L14 -16M7 -1L19 -15M18 -17L33 -3','none',.8,'#e1cc91'):path('M5 -8L24 -8M11 -14L18 -14M20 -18L35 -7','none',.75,'#e4d7b6');
 const shop=kind==='workshop'?path('M-3 10H33L28 4H2Z',C.ochre,1)+path('M-1 10V17M31 10V17M22 -23V-31H27V-22','none',1.3)+rect(2,12,8,7,C.wood,.8):'';
 return group(x,y,s,body+tile+shop);
}
function tower(x,y,h=48,w=25){return group(x,y,1,path('M0 0V-'+h+'H'+w+'V0Z',C.stone,1.8)+path('M'+w+' -'+h+'l9 -5V-5l-9 5Z',C.shade,1.3)+[0,9,18].map(i=>rect(i,-h-7,7,9,C.stone,1)).join('')+path('M10 -'+(h-10)+'v8','none',3)+path('M2 -14H9M16 -24H23','none',.8,'#a39682'));}
function castle(x,y,s=1){return group(x,y,s,ellipse(45,5,65,10,'#b4b298')+path('M5 -34L80 -34L98 -46V-5L80 8H5Z',C.stone,2)+path('M80 -34L98 -46V-5L80 8Z',C.shade,1.4)+path('M10 -27H75M10 -14H75','none',.9,'#afa28f')+tower(35,-25,59)+tower(0,7,48)+tower(76,6,46)+path('M36 8V-8a11 11 0 0 1 22 0V8Z',C.dark,1.5)+path('M49 -91V-111L72 -103L49 -97Z',C.roof,1.5));}
function church(x,y,s=1){return group(x,y,s,ellipse(25,6,35,6,'#c8bda2')+path('M0 -25H45L58 -34V-7L45 3H0Z',C.stone,1.6)+path('M45 -25L58 -34V-7L45 3Z',C.shade,1.1)+path('M-4 -25L20 -46L33 -54L62 -34L45 -25L20 -46Z',C.roof,1.5)+path('M14 3V-10a6 6 0 0 1 12 0V3Z',C.dark,1.2)+path('M5 -10V-18a3 3 0 0 1 6 0v8ZM33 -10V-18a3 3 0 0 1 6 0v8Z',C.dark,.7)+rect(47,-65,15,62,C.stone,1.6)+path('M43 -65L54 -78L66 -65Z',C.roof,1.4)+path('M54 -79V-88M50 -84H58','none',1.8)+path('M52 -47V-53a3 3 0 0 1 6 0v6Z',C.dark,.7));}
function sack(x,y,s=1){return group(x,y,s,path('M-4 -14Q-10 -6 -9 0Q0 5 9 0Q10 -6 4 -14L6 -18H-6Z','#d4bb83',1.25)+path('M-4 -14H4M-5 -3Q0 -1 5 -4','none',.8,C.wood));}
function granary(x,y,s=1,stock=0){
 const bags=Math.min(3,Math.ceil(stock/12));
 return group(x,y,s,ellipse(17,9,32,5,'#c8bda2')+path('M-3 -18H33L43 -25V0L33 8H-3Z',C.wood,1.5)+path('M-8 -18L14 -39L28 -46L48 -25L33 -18L14 -39Z','#b6a16c',1.5)+path('M33 -18L43 -25V0L33 8Z',C.dark,1)+path('M2 -12H30M2 -5H30M2 2H30','none',.85,'#d9c497')+rect(11,-12,12,20,C.dark,1)+path('M4 8V13M30 8V13','none',2)+Array.from({length:bags},(_,i)=>sack(44+i*9,8,.55)).join(''));
}
function stall(x,y,s=1,color=C.roof){
 return group(x,y,s,ellipse(0,6,23,4,'#c9b99b')+path('M-17 5V-25M17 5V-25','none',2,C.wood)+rect(-19,-8,38,7,C.wood,1.1)+path('M-23 -22L-15 -32H15L23 -22L18 -18L12 -21L6 -18L0 -21L-6 -18L-12 -21L-18 -18Z',color,1.5)+path('M-14 -31L-16 -23M-5 -31L-5 -23M5 -31L5 -23M14 -31L16 -23','none',1,'#f8f2e4')+sack(-7,-8,.45)+sack(7,-8,.4));
}
function cart(x,y,s=1){
 const wheel=(cx)=>ellipse(cx,0,7,7,C.wood,C.ink,1.4)+path('M'+(cx-5)+' 0H'+(cx+5)+'M'+cx+' -5V5M'+(cx-4)+' -4L'+(cx+4)+' 4M'+(cx-4)+' 4L'+(cx+4)+' -4','none',.8,C.paper);
 return group(x,y,s,path('M-19 -15H20L16 -4H-15Z',C.wood,1.5)+path('M-18 -11H18M-14 -16V-21M0 -16V-21M14 -16V-21M20 -7L32 -2','none',1.2)+sack(-8,-15,.55)+sack(5,-15,.55)+wheel(-12)+wheel(12));
}
function person(x,y,s=1,color=C.roof){return group(x,y,s,ellipse(0,1,4,1.7,'#b2a689')+path('M-2 -5L-3 0M2 -5L3 0','none',1.4)+path('M-3 -12Q0 -14 3 -12L4 -5H-4Z',color,1)+ellipse(0,-15,2.7,3,'#e5bf9b',C.ink,.8));}
function fence(x,y,w){return group(x,y,1,path('M0 0H'+w+'M0 5H'+w,'none',1.4,C.wood)+Array.from({length:Math.floor(w/11)+1},(_,i)=>path('M'+i*11+' -3V9','none',1.4,C.wood)).join(''));}
// Città (gioco Anno Mille): palazzo del comune con torre, chiesa grande, torre di porta, fumo di razzia.
function townhall(x,y,s=1){return group(x,y,s,ellipse(30,8,44,7,'#c8bda2')+path('M0 -30H58L68 -37V-2L58 6H0Z',C.stone,1.7)+path('M58 -30L68 -37V-2L58 6Z',C.shade,1.1)+path('M-3 -30L58 -30L68 -37L8 -37Z','#a16a52',1.4)+[4,17,30,43].map(i=>path('M'+i+' 6V-7a5 5 0 0 1 10 0V6','#7c6a55',1)).join('')+[6,20,34,48].map(i=>rect(i,-24,6,8,C.water,.8)).join('')+rect(44,-92,16,62,C.stone,1.6)+path('M60 -92L66 -96V-34L60 -30Z',C.shade,1)+[44,49,54].map(i=>rect(i,-99,5,7,C.stone,1)).join('')+rect(48,-82,8,10,C.dark,.8)+path('M52 -99V-117L68 -112L52 -107Z','#9c382d',1.3));}
function cathedral(x,y,s=1){return group(x,y,s,ellipse(36,7,54,8,'#c8bda2')+path('M0 -32H70L86 -43V-8L70 4H0Z',C.stone,1.8)+path('M70 -32L86 -43V-8L70 4Z',C.shade,1.2)+path('M-5 -32L26 -60L44 -68L90 -43L70 -32L26 -60Z',C.roof,1.6)+path('M24 4V-14a10 10 0 0 1 20 0V4Z',C.dark,1.3)+ellipse(34,-38,7,7,C.water,C.ink,1.1)+path('M6 -12V-22a4 4 0 0 1 8 0v10ZM54 -12V-22a4 4 0 0 1 8 0v10Z',C.dark,.8)+rect(-14,-84,18,88,C.stone,1.7)+path('M-18 -84L-5 -104L8 -84Z',C.roof,1.5)+rect(72,-74,16,70,C.stone,1.6)+path('M68 -74L80 -92L92 -74Z',C.roof,1.4)+path('M-5 -104V-112M-9 -109H-1','none',1.6));}
function gateTower(x,y,s=1){return group(x,y,s,rect(-9,-22,18,26,C.stone,1.5)+[-9,-3,3].map(i=>rect(i,-28,6,7,C.stone,1)).join('')+path('M-4 4V-4a4 4 0 0 1 8 0V4Z',C.dark,1));}
function smoke(x,y,s=1){return group(x,y,s,ellipse(0,-6,5,4,'#6f6458')+ellipse(4,-14,6,5,'#857a6c')+ellipse(-1,-23,7,5,'#9b9182')+path('M-5 0Q0 -9 5 0Z','#c0573e',1,'#8c3a2b'));}
return {C,group,path,rect,ellipse,tree,house,castle,church,sack,granary,stall,cart,person,fence,townhall,cathedral,gateTower,smoke};
});
