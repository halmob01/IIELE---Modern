// Schede scena di Modernità: oggetti JSON per il compilatore della bottega, con soli simboli e figure del catalogo.
// Nessun SVG disegnato a mano: gli ambienti sono simboli del catalogo (o del kit minimo `modernita-*`, in bozza), le persone sono figure articolate.
// Le scene derivano dallo stato della partita (`sceneState`, pura) e dal dizionario (etichette e didascalie in italiano e in arabo).
// Epoca, limiti e motivazione di ogni simbolo: docs/ILLUSTRAZIONI-MODERNITA.md.
import {current} from './campaign.js?v=m1';
import {buildings} from './model.js?v=m1';

export const FOCUS=['farm','workshops','trade','knowledge','city'];
// Stati possibili di ogni scena (settori e panorama).
export const STATES={
 farm:['harvest','scarcity'],
 workshops:['busy','short','tension'],
 trade:['stalls','market','port'],
 knowledge:['open','school','press'],
 city:['calm','tension','epidemic'],
 all:['calm','strain']
};
// Piastre narrative (prologo, capitoli, finali), una scheda ciascuna.
export const PLATES={home:['home'],prologue:['0','1','2','3'],level:['recovery','towns','credit','oceans','reform','state'],ending:['collapse','conflict','debt','strained','resilient']};
// Simboli e varianti ammessi: ognuno e' giustificato in docs/ILLUSTRAZIONI-MODERNITA.md; gli archetipi dichiarati hanno i limiti scritti li'.
export const SYMBOLS=[
 'suolo','ambiente-panetteria','campagna-banco-fiera','campagna-carro','campagna-granaio','campagna-sacchi','campagna-stalla-cantiere','campagna-stalla-finita',
 'mir-strisce-prima','mir-strisce-dopo','mir-covone','mir-registro','mir-pozzo','citta-lettera','oggetto-cassa','luogo-tenuta','corte-residenza-legno','luogo-riva',
 'atmo-foschia','modernita-nave-a-vela','modernita-tipografia-torchio','modernita-campanile-chiesa','modernita-case-muratura'
];
export const VARIANTS=['nessuna','donna','bambino','scialle','vestito','cappello_largo','tunica','grembiule','cappuccio'];

const VIEW=[0,170,960,370];
const ground=()=>({id:'terra',simbolo:'suolo',x:480,y:430,scala:1.9});
const el=(id,simbolo,x,scala,extra={})=>({id,simbolo,x,y:430,scala,...extra});
const fig=(id,x,y,scala,variante,posa)=>({id,x,y,scala,variante,posa});
const group=(id,n,x,y,scala,pose,{passo=70,varianti=['nessuna'],tipo='fila'}={})=>({gruppo:id,formazione:{tipo,n,x,y,passo,scala,varianti,pose:[pose]}});
const haze=(x=480,y=360,scala=.5)=>({id:'foschia-'+Math.round(x)+'-'+Math.round(y),simbolo:'atmo-foschia',x,y,scala,davanti:true});
// Sequenze: la didascalia e' una chiave del dizionario, tradotta in `finish`.
const work=(chi,id='lavoro',cicli=6,azione='work')=>({id,didascalia:'motion.work',passi:[{azione,chi,a:0,cicli}]});
const speak=(chi,id,key)=>({id,didascalia:key,passi:[{azione:'speak',chi,a:0,cicli:4}]});

// --- Stato della scena (pura, deterministica) -------------------------------------------------------------------
const built=(s,id)=>(s.economy.projects.built[id]??0)>0;
export function sceneState(s,focus){
 const e=s.economy;
 switch(focus){
  case 'farm':return e.stocks.food<20||e.pressure.food>0?'scarcity':'harvest';
  case 'workshops':return e.tension>=55?'tension':e.pressure.goods>0||e.stocks.goods<8?'short':'busy';
  case 'trade':return built(s,'port')?'port':built(s,'market')?'market':'stalls';
  case 'knowledge':return built(s,'press')?'press':built(s,'school')?'school':'open';
  case 'city':return current(s)?.epidemic?'epidemic':e.tension>=55?'tension':'calm';
  default:return e.tension>=55||e.consent<30||e.stocks.food<20?'strain':'calm';
 }
}
// Vista della scena: stato, edificio per edificio (nuovo, usurato, in rovina o in cantiere) e quantita' derivate dallo stato.
function viewOf(s,focus){
 const e=s.economy;
 return {state:sceneState(s,focus),
  buildings:Object.fromEntries(buildings(s).map(b=>[b.id,b.state==='site'?'site':b.state==='ruin'?'ruin':b.condition>=3?'new':'worn'])),
  food:e.stocks.food,exportShare:s.policy.exportShare??30};
}

// --- Edifici ---------------------------------------------------------------------------------------------------
// Cantiere e rovina condividono lo stesso scheletro di legno: nel cantiere lavorano due persone, nella rovina c'e' foschia e nessuno.
// Un edificio usurato e' quello disegnato, con una persona che lo ripara.
function building(o,id,cond,{x,symbol,scala,figX=null}){
 if(!cond)return;
 if(cond==='site'||cond==='ruin'){
  o.elements.push(el(id,'campagna-stalla-cantiere',x,1.1));
  if(cond==='site'){o.figures.push(group('squadra-'+id,2,x-20,486,1.5,'lavora',{passo:110,varianti:['grembiule','tunica']}));o.sequences.push(work('squadra-'+id,'cantiere-'+id));}
  else o.elements.push(haze(x,400,.3));
  return;
 }
 o.elements.push(el(id,symbol,x,scala));
 if(cond==='worn')o.figures.push(fig('ripara-'+id,figX??x+scala*50,488,1.5,'grembiule','lavora'));
}
const base=()=>({elements:[],figures:[],sequences:[]});
// Compone la scheda: etichetta e didascalie sono chiavi del dizionario, tradotte qui.
const finish=(id,key,o,t,ingresso=null)=>({id,etichetta:t(key),viewBox:VIEW,ruvido:true,elementi:[ground(),...o.elements],figure:o.figures,sequenze:o.sequences.map(q=>({...q,didascalia:t(q.didascalia)})),...(ingresso?{ingresso}:{})});
const queue=(id,n,x,y,varianti,pose='in_piedi',da='sinistra')=>({fig:{gruppo:id,formazione:{tipo:'coda',n,x,y,passo:58,scala:1.5,varianti,pose:[pose]}},seq:{id,didascalia:'motion.queue',passi:[{azione:'queue',chi:id,da,distanza:160,a:0,sfalsa:300}]}});

// --- Settori ---------------------------------------------------------------------------------------------------
function farm(v,t,k=null){
 const o=base(),scarce=v.state==='scarcity';
 o.elements.push(el('campo',scarce?'mir-strisce-dopo':'mir-strisce-prima',290,1.05));
 if(!scarce)for(const [i,x] of [110,175,240].entries())o.elements.push(el('covone-'+i,'mir-covone',x,.9));
 if(v.buildings.warehouse)building(o,'magazzino',v.buildings.warehouse,{x:800,symbol:'campagna-granaio',scala:1.4});
 else o.elements.push(el('carro','campagna-carro',790,1.4));
 const sacks=v.food>=45?2:v.food>=20?1:0;
 for(let i=0;i<sacks;i++)o.elements.push(el('sacchi-'+i,'campagna-sacchi',600+i*70,1.2));
 if(scarce){
  const q=queue('coda',4,470,490,['scialle','donna','tunica','scialle'],'si_stringe');
  o.figures.push(q.fig);o.sequences.push(q.seq);
  return finish('scena-farm','scene.farm.scarcity',o,t,'coda');
 }
 o.figures.push(group('squadra',3,320,490,1.5,'zappa',{passo:95,varianti:['tunica','scialle','donna']}));
 o.sequences.push(work('squadra'));
 return finish('scena-farm',k||'scene.farm.harvest',o,t,'lavoro');
}
function workshops(v,t){
 const o=base(),st=v.state;
 o.elements.push(el('bottega','ambiente-panetteria',270,1.3),el('banco','campagna-banco-fiera',660,1.4));
 const crates=st==='short'?0:v.exportShare>=60?3:v.exportShare>=30?2:1;
 for(let i=0;i<crates;i++)o.elements.push(el('cassa-'+i,'oggetto-cassa',800+i*52,1.25));
 if(st==='busy'){
  o.figures.push(group('squadra',2,460,490,1.5,'lavora_banco',{passo:110,varianti:['grembiule','tunica']}));
  o.sequences.push(work('squadra'));
  return finish('scena-workshops','scene.workshops.busy',o,t,'lavoro');
 }
 if(st==='short'){
  o.figures.push(group('inattivi',2,440,490,1.5,'mani_fianchi',{passo:110,varianti:['grembiule','tunica']}));
  const q=queue('coda',4,740,492,['donna','scialle','nessuna','vestito'],'in_piedi','destra');
  o.figures.push(q.fig);o.sequences.push(q.seq);
  return finish('scena-workshops','scene.workshops.short',o,t,'coda');
 }
 o.figures.push(group('inattivi',2,430,490,1.5,'mani_fianchi',{passo:100,varianti:['grembiule','tunica']}));
 o.figures.push(group('folla',5,680,492,1.4,'in_piedi',{passo:62,varianti:['nessuna','scialle','donna','cappuccio','tunica'],tipo:'gruppo'}));
 return finish('scena-workshops','scene.workshops.tension',o,t);
}
function trade(v,t,k=null){
 const o=base(),st=v.state,port=st==='port'||Boolean(v.buildings.port);
 if(port){
  o.elements.push(el('riva','luogo-riva',480,.62,{y:436}),el('banco-1','campagna-banco-fiera',130,1.4));
  if(st!=='stalls')o.elements.push(el('banco-2','campagna-banco-fiera',320,1.4));
  building(o,'porto',v.buildings.port??'new',{x:790,symbol:'modernita-nave-a-vela',scala:1.5});
  o.elements.push(el('cassa-molo-1','oggetto-cassa',560,1.3),el('cassa-molo-2','oggetto-cassa',610,1.3),el('sacchi','campagna-sacchi',480,1.2));
 }else{
  o.elements.push(el('banco-1','campagna-banco-fiera',170,1.5),el('carro','campagna-carro',640,1.4),el('sacchi','campagna-sacchi',780,1.3));
  if(st==='market')o.elements.push(el('banco-2','campagna-banco-fiera',400,1.5));
 }
 if(v.buildings.market==='site'||v.buildings.market==='ruin')building(o,'mercato',v.buildings.market,{x:port?60:520,symbol:'campagna-banco-fiera',scala:1.2});
 o.figures.push(group('mercanti',2,port?230:300,492,1.5,'parla',{passo:90,varianti:['cappello_largo','donna']}));
 o.figures.push(group('portatori',2,port?470:540,492,1.5,'cammina_1',{passo:80,varianti:['tunica','scialle']}));
 o.sequences.push({id:'scambio',didascalia:'motion.trade',passi:[{azione:'speak',chi:'mercanti',a:0,cicli:4},{azione:'walk',chi:'portatori',da:'sinistra',distanza:120,a:0,sfalsa:200}]});
 return finish('scena-trade',k||'scene.trade.'+st,o,t,'scambio');
}
function knowledge(v,t){
 const o=base(),st=v.state;
 if(st==='open'){
  o.elements.push(el('tettoia','campagna-stalla-finita',270,1.5),el('registro','mir-registro',640,1.5));
  o.figures.push(fig('maestro',500,490,1.6,'cappuccio','parla'));
  o.figures.push(group('allievi',3,720,492,1.5,'seduto',{passo:70,varianti:['bambino','bambino','bambino']}));
  o.sequences.push(speak('maestro','lezione','motion.teach'));
  return finish('scena-knowledge','scene.knowledge.open',o,t,'lezione');
 }
 const press=st==='press';
 building(o,'scuola',v.buildings.school??'new',{x:press?220:260,symbol:'luogo-tenuta',scala:press?1.4:1.8});
 if(press){
  building(o,'tipografia',v.buildings.press??'new',{x:650,symbol:'modernita-tipografia-torchio',scala:1.9,figX:780});
  o.elements.push(el('fogli','citta-lettera',860,.9));
  o.figures.push(group('stampatori',2,500,492,1.5,'lavora_banco',{passo:80,varianti:['grembiule','tunica']}));
  o.figures.push(group('allievi',2,385,494,1.3,'seduto',{passo:55,varianti:['bambino','bambino']}));
  const alive=['new','worn'].includes(v.buildings.press??'new');
  o.sequences.push({id:'stampa',didascalia:'motion.press',passi:[{azione:'work',chi:'stampatori',a:0,cicli:5},...(alive?[{azione:'repeat',chi:'tipografia',parti:{barra:{rotate:-10}},a:0,cicli:4}]:[])]});
  return finish('scena-knowledge','scene.knowledge.press',o,t,'stampa');
 }
 o.figures.push(fig('maestro',560,490,1.6,'cappuccio','parla'));
 o.figures.push(group('allievi',4,720,492,1.5,'seduto',{passo:70,varianti:['bambino','bambino','bambino','donna']}));
 o.sequences.push(speak('maestro','lezione','motion.teach'));
 return finish('scena-knowledge','scene.knowledge.school',o,t,'lezione');
}
function city(v,t,k=null){
 const o=base(),st=v.state,b=v.buildings,civic=Boolean(b.offices||b.hospital);
 o.elements.push(el('case','modernita-case-muratura',200,1.15),el('chiesa','modernita-campanile-chiesa',440,1.05));
 if(!civic&&!b.bank)o.elements.push(el('pozzo','mir-pozzo',620,1.0));
 if(b.hospital)building(o,'ospedale',b.hospital,{x:620,symbol:'luogo-tenuta',scala:.8});
 if(b.offices)building(o,'uffici',b.offices,{x:820,symbol:'corte-residenza-legno',scala:.4});
 if(b.bank)o.elements.push(el('banca','mir-registro',civic?930:760,1.4));
 if(st==='epidemic'){
  o.elements.push(el('ricovero','campagna-stalla-finita',civic?830:760,1.0));
  o.figures.push(group('ricoverati',3,civic?830:760,494,1.4,'seduto',{passo:55,varianti:['nessuna','scialle','bambino']}));
  o.figures.push(group('cura',2,civic?740:670,492,1.5,'in_piedi',{passo:50,varianti:['grembiule','donna']}));
  o.elements.push(haze(480,380,.5));
  return finish('scena-city','scene.city.epidemic',o,t);
 }
 if(st==='tension'){
  o.figures.push(group('folla',6,360,492,1.5,'in_piedi',{passo:62,varianti:['nessuna','scialle','donna','cappuccio','tunica','vestito'],tipo:'gruppo'}));
  return finish('scena-city',k||'scene.city.tension',o,t);
 }
 o.figures.push(group('passanti',3,360,492,1.5,'cammina_1',{passo:100,varianti:['cappuccio','scialle','tunica']}));
 o.sequences.push({id:'passeggio',didascalia:'motion.walk',passi:[{azione:'walk',chi:'passanti',da:'sinistra',distanza:140,a:0,sfalsa:250}]});
 return finish('scena-city','scene.city.calm',o,t,'passeggio');
}
// Panorama: due file di profondita'; dietro i campi e la citta', davanti gli edifici costruiti. La tensione o la carenza di viveri lo rende piu' cupo.
function overview(v,t,key='scene.all.'+v.state){
 const o=base(),b=v.buildings,strain=v.state==='strain',back=405;
 o.elements.push(el('campo','mir-strisce-prima',170,.75,{y:back}),el('case','modernita-case-muratura',470,.85,{y:back}),el('chiesa','modernita-campanile-chiesa',690,.85,{y:back}));
 if(b.warehouse)building(o,'magazzino',b.warehouse,{x:70,symbol:'campagna-granaio',scala:.85});
 if(b.market)building(o,'mercato',b.market,{x:310,symbol:'campagna-banco-fiera',scala:.95});
 if(b.press)building(o,'tipografia',b.press,{x:570,symbol:'modernita-tipografia-torchio',scala:1.0,figX:620});
 if(!b.port)o.elements.push(el('carro','campagna-carro',880,.8,{y:back}));
 if(b.port){o.elements.push(el('riva','luogo-riva',800,.45,{y:438}));building(o,'porto',b.port,{x:815,symbol:'modernita-nave-a-vela',scala:1.0});}
 if(strain){
  o.figures.push(group('folla',4,440,492,1.2,'in_piedi',{passo:60,varianti:['nessuna','scialle','donna','cappuccio'],tipo:'gruppo'}));
  o.elements.push(haze(480,330,.5));
 }else{
  o.figures.push(group('squadra',2,170,492,1.2,'zappa',{passo:80,varianti:['tunica','scialle']}));
  o.figures.push(group('passanti',2,440,492,1.2,'cammina_1',{passo:90,varianti:['cappuccio','donna']}));
  o.sequences.push(work('squadra'));
 }
 return finish('scena-all',key,o,t,strain?null:'lavoro');
}

const builders={farm,workshops,trade,knowledge,city,all:overview};
// Scheda scena per il settore attivo (o `all`, il panorama), con etichette e didascalie dal dizionario.
export function sceneFor(s,focus,t){return (builders[focus]??overview)(viewOf(s,focus),t);}

// --- Piastre narrative -------------------------------------------------------------------------------------------
// Ogni piastra e' una composizione fissa (prologo, capitoli, finali): stessi simboli e stesse figure, nessuno stato di partita.
function credit(t,key){
 const o=base();
 o.elements.push(el('banca','mir-registro',230,2.3),el('cassa-1','oggetto-cassa',400,1.5),el('cassa-2','oggetto-cassa',452,1.5),el('tipografia','modernita-tipografia-torchio',690,1.9),el('lettera','citta-lettera',860,1.0));
 o.figures.push(group('scrivani',2,340,492,1.5,'scrive',{passo:90,varianti:['cappuccio','tunica']}));
 o.figures.push(fig('stampatore',560,492,1.5,'grembiule','lavora_banco'));
 o.sequences.push({id:'stampa',didascalia:'motion.press',passi:[{azione:'work',chi:'stampatore',a:0,cicli:5},{azione:'repeat',chi:'tipografia',parti:{barra:{rotate:-10}},a:0,cicli:4}]});
 return finish('plate-credit',key,o,t,'stampa');
}
const FULL={warehouse:'new',market:'new',press:'new',port:'new'};
const plate={
 home:(t)=>overview({state:'calm',buildings:{warehouse:'new',market:'new'}},t,'plate.home'),
 'prologue.0':(t)=>overview({state:'calm',buildings:{}},t,'plate.prologue.0'),
 'prologue.1':(t)=>farm({state:'harvest',buildings:{},food:60},t,'plate.prologue.1'),
 'prologue.2':(t)=>trade({state:'market',buildings:{}},t,'plate.prologue.2'),
 'prologue.3':(t)=>overview({state:'strain',buildings:{}},t,'plate.prologue.3'),
 'level.recovery':(t)=>{
  const o=base();
  o.elements.push(el('campo','mir-strisce-dopo',260,1.1),el('carro','campagna-carro',640,1.3),el('case','modernita-case-muratura',820,.8),haze(480,350,.5));
  o.figures.push(group('squadra',2,300,490,1.5,'zappa',{passo:95,varianti:['tunica','scialle']}));o.sequences.push(work('squadra'));
  return finish('plate-recovery','plate.level.recovery',o,t,'lavoro');
 },
 'level.towns':(t)=>{
  const o=base();
  o.elements.push(el('case','modernita-case-muratura',250,1.45),el('banco-1','campagna-banco-fiera',610,1.5),el('banco-2','campagna-banco-fiera',770,1.5),el('chiesa','modernita-campanile-chiesa',930,.9));
  o.figures.push(group('passanti',3,430,492,1.5,'cammina_1',{passo:90,varianti:['cappuccio','scialle','tunica']}));
  o.figures.push(group('lavoranti',2,660,492,1.5,'lavora_banco',{passo:150,varianti:['grembiule','tunica']}));
  o.sequences.push({id:'passeggio',didascalia:'motion.walk',passi:[{azione:'walk',chi:'passanti',da:'sinistra',distanza:140,a:0,sfalsa:250}]});
  return finish('plate-towns','plate.level.towns',o,t,'passeggio');
 },
 'level.credit':(t)=>credit(t,'plate.level.credit'),
 'level.oceans':(t)=>{
  const o=base();
  o.elements.push(el('riva','luogo-riva',480,.62,{y:436}),el('nave','modernita-nave-a-vela',680,1.9),el('cassa-1','oggetto-cassa',280,1.5),el('cassa-2','oggetto-cassa',334,1.5),el('sacchi','campagna-sacchi',200,1.4));
  o.figures.push(group('portatori',3,440,492,1.5,'cammina_1',{passo:80,varianti:['tunica','scialle','cappello_largo']}));
  o.sequences.push({id:'carico',didascalia:'motion.trade',passi:[{azione:'walk',chi:'portatori',da:'sinistra',distanza:140,a:0,sfalsa:250}]});
  return finish('plate-oceans','plate.level.oceans',o,t,'carico');
 },
 'level.reform':(t)=>{
  const o=base();
  o.elements.push(el('chiesa','modernita-campanile-chiesa',210,1.6),el('tipografia','modernita-tipografia-torchio',560,1.8),el('fogli','citta-lettera',730,1.0));
  o.figures.push(group('lettori',3,420,492,1.5,'legge',{passo:75,varianti:['cappuccio','scialle','tunica']}));
  o.figures.push(group('piazza',2,820,492,1.5,'in_piedi',{passo:70,varianti:['donna','nessuna']}));
  return finish('plate-reform','plate.level.reform',o,t);
 },
 'level.state':(t)=>{
  const o=base();
  o.elements.push(el('palazzo','corte-residenza-legno',360,.7),el('banca','mir-registro',730,1.8),el('lettera','citta-lettera',860,1.0));
  o.figures.push(group('scrivani',2,610,492,1.5,'scrive',{passo:90,varianti:['cappuccio','tunica']}));
  o.figures.push(fig('cittadino',830,492,1.5,'donna','in_piedi'));
  return finish('plate-state','plate.level.state',o,t);
 },
 'ending.collapse':(t)=>overview({state:'strain',buildings:{warehouse:'ruin',market:'ruin'}},t,'plate.ending.collapse'),
 'ending.conflict':(t)=>city({state:'tension',buildings:{}},t,'plate.ending.conflict'),
 'ending.debt':(t)=>credit(t,'plate.ending.debt'),
 'ending.strained':(t)=>overview({state:'strain',buildings:{warehouse:'worn',market:'new'}},t,'plate.ending.strained'),
 'ending.resilient':(t)=>overview({state:'calm',buildings:FULL},t,'plate.ending.resilient')
};
// Scheda per una piastra: `kind` e' home|prologue|level|ending, `id` la sua chiave (vedi PLATES).
export function plateFor(kind,id,t){return plate[kind==='home'?'home':kind+'.'+id](t);}
// Tutte le chiavi di testo che le schede possono usare (per il controllo di parita' IT/AR e delle chiavi inutilizzate).
export function sceneKeys(){
 const keys=['motion.work','motion.queue','motion.trade','motion.teach','motion.press','motion.walk'];
 for(const [f,list] of Object.entries(STATES))for(const st of list)keys.push('scene.'+f+'.'+st);
 for(const [kind,ids] of Object.entries(PLATES))for(const id of ids)keys.push(kind==='home'?'plate.home':'plate.'+kind+'.'+id);
 return keys;
}
