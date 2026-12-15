/* La città moderna — mappa illustrata della città, derivata solo dallo stato (nessun dato proprio, nessun caso).
 * Disegno schematico, non una pianta storica. Miniature riusate da mappa-asset.js (Feudo II / Anno Mille);
 * composizione, porto, navi, bastioni, stamperia, università, banca e osservatorio sono nuovi.
 * markup(e, entry, year, prefix, previous) -> SVG; news(before, after, entry) -> novità del turno. */
(function(root,factory){const node=typeof module==='object'&&module.exports;const api=factory(node?require('./economia.js'):root.ModernaEconomia,node?require('./mappa-asset.js'):root.FeudoMapAssets);if(node)module.exports=api;else root.ModernaMappa=api;})(globalThis,function(E,A){
'use strict';
const {C,group,path,rect,ellipse,tree,house,castle,church,granary,stall,cart,person,fence,townhall,cathedral,gateTower,smoke}=A;

// Posti per le case dentro le mura (riempiti in ordine) e fuori dalle mura.
const slots=[[262,196],[300,232],[262,232],[352,240],[392,262],[352,282],[392,300],[352,130],[440,240],[420,330],[338,330],[430,200],[300,196],[226,212],[392,226],[440,362],[430,280],[352,206]];
const outside=[[190,80],[212,118],[186,372],[150,388],[214,392],[460,380],[436,84],[404,62]];

function model(e,entry=null,year=1450){
 const r=E.rank(e),b=e.built;
 const inner=Math.max(4,Math.min(slots.length,Math.round(e.people/6)));
 const lost=entry?.flow?.lost??0;
 return {year,rank:r.id,people:e.people,b:{...b},capital:Boolean(e.capital),reclaimed:e.reclaimed,
  houses:inner,outside:Math.max(0,Math.min(outside.length,Math.round((e.people-105)/6))),
  workshops:Math.min(inner,Math.ceil(e.artisans/3)),ships:Math.min(4,Math.ceil(e.merchants/2)),
  stock:e.grain,knowledge:e.knowledge,abandoned:lost?Math.min(inner-1,Math.ceil(lost/4)):0,
  sacked:Boolean(entry?.flow?.raided),drought:entry?.weather==='poor',sold:entry?.flow?.sold??0};
}

function label(x,y,t,align='start'){return '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="'+C.ink+'" font-family="Public Sans" font-size="14" font-weight="800" letter-spacing=".35" paint-order="stroke" stroke="#f0e7d2" stroke-width="4" stroke-linejoin="round">'+t+'</text>';}
function road(d,width=10){return path(d,'none',width+2,'#b9a98b')+path(d,'none',width,'#dfcfad');}
function strip(x,y,w,h,fill,dry,line){
 let d='';for(let i=1;i<5;i++)d+=path('M'+(x+6)+' '+(y+i*h/5)+'H'+(x+w-6),'none',1,line);
 return '<g'+(dry?' data-dry="true"':'')+'>'+rect(x,y,w,h,dry?'#d9c6a0':fill,1.2)+d+'</g>';
}
// Caravella schematica.
function ship(x,y,s=1,flag=C.roof){return group(x,y,s,path('M-22 0H22L15 9H-15Z',C.wood,1.4)+path('M-2 0V-34M10 0V-24','none',1.6,C.dark)+path('M-2 -32Q12 -24 -2 -12Z',C.paper,1.1)+path('M10 -23Q20 -17 10 -9Z',C.paper,1)+path('M-2 -34L-12 -31L-2 -28Z',flag,1));}
function press(x,y,s=1){return group(x,y,s,house(0,0,1,'workshop',1)+rect(-6,-46,22,10,C.paper,1)+'<text x="5" y="-38" text-anchor="middle" font-family="Public Sans" font-size="7" font-weight="800" fill="'+C.ink+'">LIBRI</text>');}
function domed(x,y,s=1,telescope=false){return group(x,y,s,ellipse(26,8,40,6,'#c8bda2')+path('M0 -26H52L60 -32V-2L52 6H0Z',C.stone,1.6)+path('M52 -26L60 -32V-2L52 6Z',C.shade,1)+path('M6 -26a20 18 0 0 1 40 0Z','#9aa9a6',1.5)+[6,18,30,42].map(i=>rect(i,-18,6,10,C.water,.8)).join('')+(telescope?path('M30 -40L46 -54','none',4,C.dark)+path('M26 -44V-36','none',2):''));}
function columns(x,y,s=1,roof='#a16a52'){return group(x,y,s,ellipse(24,8,36,6,'#c8bda2')+rect(0,-28,48,34,C.paper,1.5)+path('M-4 -28L24 -42L52 -28Z',roof,1.5)+[4,14,24,34,42].map(i=>path('M'+i+' -24V4','none',2.2,C.shade)).join(''));}
function hospital(x,y,s=1){return group(x,y,s,ellipse(30,8,42,6,'#c8bda2')+rect(0,-22,62,28,C.paper,1.5)+path('M-3 -22L31 -34L65 -22Z','#b6a16c',1.4)+[6,20,34,48].map(i=>path('M'+i+' 6V-6a4 4 0 0 1 8 0V6',C.dark,.8)).join('')+path('M31 -30V-24M28 -27H34','none',2,'#9c382d'));}
function manufacture(x,y,s=1,smoking=false){return group(x,y,s,ellipse(30,8,44,6,'#c8bda2')+rect(0,-18,64,24,C.stone,1.5)+path('M0 -18L10 -28L20 -18L30 -28L40 -18L50 -28L60 -18','#a16a52',1.3)+rect(54,-40,7,22,C.dark,1)+(smoking?ellipse(58,-46,5,3,'#b8ad99')+ellipse(62,-53,6,3.5,'#c9bfb0'):''));}
function loggia(x,y,s=1){return group(x,y,s,rect(0,-18,56,22,C.paper,1.4)+path('M-2 -18H58','none',3,'#a16a52')+[2,15,28,41].map(i=>path('M'+i+' 4V-8a6 6 0 0 1 12 0V4','#d7c6a6',1)).join('')+ellipse(70,0,6,3,'#b8ad99')+path('M70 0V-14','none',2.5,C.dark)+ellipse(70,-16,3,3,C.shade,C.ink,1));}

function markup(e,entry,year,prefix='map',previous=null){
 const v=model(e,entry,year),old=previous?model(previous.e,previous.entry,previous.year):null,b=v.b;
 const isNew=id=>old&&b[id]&&!old.b[id];
 const tag=(id,body)=>'<g data-project="'+id+'"'+(isNew(id)?' class="map-new-building"':'')+'>'+body+'</g>';
 // Contado: campi, canali, mais, terre bonificate
 const fieldCols=['#f6e7b8','#eef1d8','#f1e1ad'];
 const fields=[0,1,2].map(i=>{const f=strip(18+i*66,236,60,90,i===2&&b.maize?'#dfe7a8':fieldCols[i],v.drought,i===2&&b.maize?'#9aab55':'#bb9243');return i===2&&b.maize?tag('maize',f+[0,1,2,3].map(j=>path('M'+(160+j*14)+' 318V296m0 8l-5 -6m5 10l5 -6','none',1.4,'#6d8a3a')).join('')):f;}).join('');
 const canals=b.canals?tag('canals',path('M14 232H214M81 232V330M147 232V330','none',6,'#6f98a8')+path('M14 232H214','none',1.4,'#e1e9e2')):'';
 const reclaimed=Array.from({length:Math.min(3,v.reclaimed)},(_,i)=>'<g data-reclaimed="'+(i+1)+'">'+strip(18+i*66,340,60,30,'#e6d79f',v.drought,'#b79a55')+'</g>').join('');
 const marsh=v.reclaimed<3?Array.from({length:3-v.reclaimed},(_,i)=>{const x=18+(v.reclaimed+i)*66;return '<g data-marsh="true">'+ellipse(x+30,355,28,12,'#b8c9b5')+path('M'+(x+14)+' 352l3 -7m6 8l2 -9m8 9l3 -7','none',1.2,'#6d8a62')+'</g>';}).join(''):'';
 // Mura: medievali sottili oppure bastioni alla moderna
 const wallPath='M220 92H458V372H220Z';
 const walls=b.bastions?tag('bastions','<g data-bastions="true">'+path('M220 92H458V372H220Z','none',8,C.shade)+path('M220 92H458V372H220Z','none',2.4,C.ink)+[[220,92],[458,92],[458,372],[220,372]].map(([x,y])=>path('M'+x+' '+(y-22)+'L'+(x+(x<300?-22:22))+' '+(y+(y<200?-22:22))+'L'+(x+(x<300?22:-22))+' '+y+'Z',C.stone,1.6)).join('')+'</g>'):'<g data-walls="medieval">'+path(wallPath,'none',3.2,C.shade)+path(wallPath,'none',1.1,C.ink)+gateTower(220,240,.75)+gateTower(339,92,.7)+'</g>';
 // Case
 const houses=slots.slice(0,v.houses).map(([x,y],i)=>{const kind=i<v.workshops?'workshop':v.rank==='medieval'?'rural':'urban';const empty=i>=v.houses-v.abandoned;const fresh=old&&(i>=old.houses||(i<v.workshops&&i>=old.workshops));return '<g data-building="'+kind+'"'+(empty?' data-abandoned="true" opacity=".45"':'')+(fresh?' class="map-new-building"':'')+'>'+house(x,y,.62,kind,i)+(empty?path('M'+(x+2)+' '+(y-8)+'l10 8m0 -8l-10 8','none',1.8,'#843f3e'):'')+'</g>';}).join('');
 const outer=Array.from({length:v.outside},(_,i)=>{const [x,y]=outside[i];return '<g data-building-out="true">'+house(x,y,.55,'urban',i)+'</g>';}).join('');
 // Mare e porto
 const sea=path('M470 0H600V400H486Q500 340 478 290T492 190Q470 120 486 60T470 0Z','#bdd0d4',1.2,'#90aead')+path('M520 60q8 -4 16 0M540 140q8 -4 16 0M512 330q8 -4 16 0M560 250q8 -4 16 0','none',1.2,'#e1e9e2');
 const port=b.port?tag('port',path('M486 182H556V196H486Z','#c7a77a',1.4)+path('M556 176V202','none',3,C.wood)):'';
 const warehouse=b.warehouse?tag('warehouse',granary(474,150,.6,v.stock)):'';
 const shipyard=b.shipyard?tag('shipyard',path('M478 250L520 262','none',2,C.wood)+ship(500,252,.8,'#9c382d')):'';
 const shipSlots=[[530,170],[566,120],[560,230],[575,300]];
 const ships=Array.from({length:v.ships},(_,i)=>'<g data-ship="'+(i+1)+'"'+(old&&i>=old.ships?' class="map-shipment"':'')+'>'+ship(shipSlots[i][0],shipSlots[i][1],.75,[C.roof,'#9c382d',C.ochre,C.green][i])+'</g>').join('');
 const route=b.shipyard?'<g data-route="atlantic">'+path('M560 330Q590 360 598 392','none',2.2,C.roof)+label(596,380,'NUOVI MONDI','end')+'</g>':'';
 // Edifici della città
 const palace='<g data-landmark="palace"'+(v.capital?' data-capital="true"':'')+'>'+castle(238,152,.62)+(v.capital?path('M268 64V46L288 52L268 58Z','#9c382d',1.3):'')+'</g>';
 const churchEl=b.square?'<g data-landmark="church" data-renaissance="true">'+cathedral(386,150,.6)+'</g>':'<g data-landmark="church">'+church(392,146,.72)+'</g>';
 const plaza=rect(300,168,72,40,'#d7c6a6',1)+person(318,190,.7,C.roof)+person(352,194,.7,C.wood);
 const square=b.square?tag('square',loggia(306,196,.7)):'';
 const pressEl=b.press?tag('press',press(232,262,.62)):'';
 const school=b.school?tag('school',house(270,272,.6,'urban',3)+rect(277,253,10,6,C.paper,.8)):'';
 const university=b.university?tag('university',domed(232,316,.55)):'';
 const academy=b.academy?tag('academy',domed(284,322,.5,true)):'';
 const bank=b.bank?tag('bank',columns(398,248,.55)):'';
 const exchange=b.exchange?tag('exchange',columns(398,214,.5,C.roof)):'';
 const manuf=b.manufacture?tag('manufacture',manufacture(380,352,.6,v.workshops>0)):'';
 const hosp=b.hospital?tag('hospital',hospital(316,368,.55)):'';
 const offices=b.offices?tag('offices',townhall(424,182,.45)):'';
 const housing=b.housing?tag('housing',house(196,180,.55,'urban',1)+house(196,206,.55,'urban',2)):'';
 const housing2=b.housing2?tag('housing2',house(470,330,.55,'urban',3)+house(462,356,.55,'urban',1)):'';
 const sale=v.sold>0&&b.port?'<g data-shipment="grain"'+(old?' class="map-shipment"':'')+'>'+cart(462,210,.6)+'</g>':'';
 const sack=v.sacked?'<g data-sack="true">'+smoke(300,170,1)+smoke(420,300,.9)+'</g>':'';
 const rankName={medieval:'CITTÀ MEDIEVALE',renaissance:'CITTÀ RINASCIMENTALE',mercantile:'CITTÀ MERCANTILE',great:'GRANDE CITTÀ',modern:'CITTÀ MODERNA'}[v.rank];
 const desc=v.people+' centinaia di abitanti, '+(b.port?'porto attivo':'nessun porto')+', '+(b.press?'stamperia':'nessuna stamperia')+', '+(b.bastions?'bastioni':'mura medievali')+(v.drought?'. Campi colpiti dalla siccità':'')+(v.sacked?'. Saccheggio':'')+'. Disegno schematico.';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" role="img" aria-labelledby="'+prefix+'-title '+prefix+'-desc" preserveAspectRatio="xMidYMid meet"><title id="'+prefix+'-title">La città nel '+v.year+'</title><desc id="'+prefix+'-desc">'+desc+'</desc>'+
  '<rect width="600" height="400" fill="#e9dfca"/>'+
  path('M0 0H220V80Q120 60 0 110Z','#c9d6ad',0)+path('M0 372H220V400H0Z','#d4dabc',0)+
  [[24,40,.9],[60,62,.8],[110,40,.85],[150,70,.7],[30,150,.75],[90,180,.7],[170,140,.7]].map(([x,y,s],i)=>tree(x,y,s,i%2)).join('')+
  sea+road('M0 205H220M458 190H486',9)+road('M220 240H458M339 92V372',6)+
  fence(18,232,198)+fields+canals+reclaimed+marsh+person(60,226,.8,C.wood)+
  walls+plaza+palace+churchEl+houses+outer+housing+housing2+pressEl+school+university+academy+bank+exchange+manuf+hosp+offices+square+
  port+warehouse+shipyard+ships+route+sale+sack+
  label(22,226,'CONTADO')+label(238,86,'PALAZZO')+label(300,162,'PIAZZA')+label(370,392,'BOTTEGHE','middle')+label(232,392,'SAPERE')+label(500,24,'PORTO')+
  label(339,24,rankName,'middle')+
 '</svg>';
}

// Le novità visibili sulla mappa dopo un turno, in parole semplici (massimo quattro).
function news(before,after,entry){
 const out=[];
 for(const n of entry?.notes??[])if(n.startsWith('built:'))out.push(n);
 const r0=E.rank(before).id,r1=E.rank(after).id;if(r0!==r1)out.push('rank:'+r1);
 if(entry?.flow?.raided)out.push('sack');
 if(entry?.flow?.lost)out.push('abandoned');
 if(after.people-before.people>=5)out.push('houses');
 if(Math.ceil(after.merchants/2)>Math.ceil(before.merchants/2))out.push('ships');
 if(entry?.weather==='poor')out.push('drought');
 if(after.capital&&!before.capital)out.push('capital');
 return out.slice(0,4);
}
return {model,markup,news};
});
