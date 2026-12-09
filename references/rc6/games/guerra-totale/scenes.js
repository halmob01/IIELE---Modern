// Schede scena del gioco: JSON per il compilatore della Bottega, con soli simboli e figure del catalogo.
// Ogni scena deriva dallo stato della partita: numero di lavoratori, scorte, tensione, edifici costruiti.
// Nessun SVG disegnato a mano: gli ambienti sono simboli del catalogo, le persone sono figure articolate.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ground=(x=480,scala=1.9)=>({id:'terra',simbolo:'suolo',x,y:430,scala});
const WORKERS=['nessuna','donna','cappello','scialle','zaino','borsa'];
const group=(id,n,x,y,scala,pose,{passo=70,varianti=WORKERS,flip}={})=>({gruppo:id,formazione:{tipo:'fila',n,x,y,passo,scala,varianti,pose:[pose],...(flip?{flip:true}:{})}});
const work=group_=>({id:'lavoro',didascalia:'Il lavoro continua.',passi:[{azione:'work',chi:group_,a:0,cicli:6}]});

export const focusIds=['farm','industry','transport','school','state','army'];

export function sceneState(s,id){
 const e=s.economy,peace=s.index>=18;
 switch(id){
  case 'farm':return peace?'return':e.stocks.food<25?'scarcity':'harvest';
  case 'industry':return peace?'reconversion':e.tension>=55?'protest':s.policy.militaryShare>=60?'military':'civil';
  case 'transport':return peace?'return':e.pressure.food>0?'queue':'mobilization';
  case 'school':return e.school;
  case 'state':return e.tension>=55?'protest':'administration';
  case 'army':return peace?'demobilization':e.stocks.supplies<8?'unsupplied':'front';
  default:return 'administration';
 }
}

function farm(s){
 const e=s.economy,state=sceneState(s,'farm'),n=clamp(Math.round(s.policy.work.farm/12),1,3);
 const elements=[{id:'campo',simbolo:'ambiente-rurale',x:300,y:430,scala:1.5},{id:'granaio',simbolo:'campagna-granaio',x:760,y:430,scala:1.25},ground()];
 if(state==='harvest')elements.push({id:'sacchi',simbolo:'campagna-sacchi',x:610,y:430,scala:1.5});
 if(state==='return')elements.push({id:'carro',simbolo:'campagna-carro',x:620,y:430,scala:1.2});
 if(e.stocks.food<45&&state!=='scarcity')elements.push({id:'sacchi-pochi',simbolo:'campagna-sacchi',x:640,y:430,scala:1.0});
 const pose=state==='scarcity'?'si_stringe':state==='return'?'cammina_1':'zappa';
 return {id:'scena-farm',etichetta:'Campi e magazzino: il raccolto sostiene città e fronte.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:[group('squadra',n,430,478,1.5,pose,{passo:95,varianti:['scialle','cappello','donna'] })],sequenze:state==='harvest'?[work('squadra')]:[],...(state==='harvest'?{ingresso:'lavoro'}:{})};
}

function industry(s){
 const state=sceneState(s,'industry'),built=s.economy.projects.built,n=clamp(Math.round(s.policy.work.industry/9),1,3);
 const elements=[{id:'officina',simbolo:'ambiente-fabbrica',x:300,y:430,scala:1.7},{id:'camino',simbolo:'infra-ciminiera',x:610,y:430,scala:1.5},ground()];
 if(built.factory)elements.push({id:'nuova',simbolo:'luogo-fabbrica',x:800,y:430,scala:.9});
 if(state==='military'||state==='protest')elements.push({id:'fumo',simbolo:'atmo-fumo',x:600,y:150,scala:1.4,davanti:true});
 if(state==='civil'||state==='reconversion')elements.push({id:'merce',simbolo:'oggetto-cassa',x:760,y:430,scala:1.2});
 const figures=state==='protest'?[group('squadra',4,430,478,1.5,'tiene_cartello',{passo:80,varianti:['nessuna','donna','cappello','scialle']})]:[group('squadra',n,380,478,1.6,'lavora',{passo:120})];
 return {id:'scena-industry',etichetta:'Fabbrica: produzione bellica, civile o riconversione.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:figures,sequenze:state==='protest'?[]:[work('squadra')],...(state==='protest'?{}:{ingresso:'lavoro'})};
}

function transport(s){
 const state=sceneState(s,'transport'),e=s.economy,queue=clamp(e.pressure.food*2+2,0,8),rail=e.projects.built.rail;
 const elements=[{id:'stazione',simbolo:'ambiente-stazione',x:700,y:430,scala:1.5},{id:'binari',simbolo:'infra-binari',x:480,y:445,scala:1.9},ground()];
 if(state!=='queue'||rail)elements.push({id:'treno',simbolo:'mezzo-treno',x:300,y:430,scala:1.2});
 const figures=state==='queue'?[{gruppo:'coda',formazione:{tipo:'coda',n:queue,x:380,y:478,passo:58,scala:1.4,varianti:['scialle','donna','cappotto','bambino','borsa','scialle','cappello','donna']}}]:[group('viaggiatori',3,330,478,1.45,'cammina_1',{passo:90,varianti:['zaino','cappotto','cappello']})];
 return {id:'scena-transport',etichetta:'Stazione e trasporti: le merci devono raggiungere città e fronte.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:figures,sequenze:state==='queue'?[{id:'coda',didascalia:'La coda avanza.',passi:[{azione:'queue',chi:'coda',da:'sinistra',distanza:200,a:0,sfalsa:300}]}]:[],...(state==='queue'?{ingresso:'coda'}:{})};
}

function school(s){
 const hospital=s.economy.school==='hospital';
 const elements=[{id:'edificio',simbolo:'luogo-tenuta',x:310,y:430,scala:2.3},ground()];
 if(hospital)elements.push({id:'scorte',simbolo:'oggetto-cassa',x:925,y:430,scala:1.2});
 else elements.push({id:'lavagna',simbolo:'oggetto-cartello-vuoto',x:915,y:430,scala:1.3});
 const figures=hospital?[group('pazienti',3,800,490,1.6,'seduto',{passo:80,varianti:['bastone','cappotto','cappello']}),group('cura',1,650,490,1.6,'in_piedi',{varianti:['donna']})]:[group('allievi',4,770,490,1.6,'in_piedi',{passo:70,varianti:['bambino','bambino','bambino','donna']})];
 return {id:'scena-school',etichetta:hospital?'Edificio scolastico convertito in ospedale.':'Scuola aperta.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:figures};
}

function state_(s){
 const protest=sceneState(s,'state')==='protest';
 const elements=[{id:'ufficio',simbolo:'ambiente-ufficio',x:330,y:430,scala:1.15},{id:'giornale',simbolo:'oggetto-giornale',x:760,y:300,scala:1.1},ground()];
 const figures=protest?[group('folla',5,560,478,1.4,'tiene_cartello',{passo:70,varianti:['scialle','nessuna','donna','cappello','cappotto']})]:[group('uffici',2,600,478,1.5,'scrive',{passo:110,varianti:['cappello','donna']})];
 return {id:'scena-state',etichetta:protest?'Amministrazione davanti a una protesta.':'Amministrazione: imposte, prestiti e negoziazione.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:figures};
}

function army(s){
 const state=sceneState(s,'army'),sup=s.economy.stocks.supplies;
 const elements=[{id:'trincea',simbolo:'ambiente-trincea',x:480,y:430,scala:1.9},{id:'filo',simbolo:'infra-filo-spinato',x:480,y:430,scala:1.9}];
 if(state==='front')elements.push({id:'casse',simbolo:'oggetto-cassa',x:760,y:430,scala:1.3});
 if(sup>=25)elements.push({id:'casse2',simbolo:'oggetto-cassa',x:700,y:430,scala:1.1});
 const n=state==='demobilization'?4:state==='unsupplied'?1:3;
 return {id:'scena-army',etichetta:state==='unsupplied'?'Il fronte, senza rifornimenti.':'Il fronte come destinazione dei rifornimenti.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:[group('truppa',n,400,478,1.5,state==='demobilization'?'cammina_1':'in_piedi',{passo:95,varianti:['zaino','cappotto','cappello','zaino']})]};
}

// Tabellone unico: tutti i settori insieme, ciascuno con il proprio stato.
function overview(s){
 const e=s.economy,state=sceneState(s,'industry'),food=sceneState(s,'farm');
 const elements=[
  {id:'campo',simbolo:'campagna-granaio',x:140,y:430,scala:.9},
  {id:'officina',simbolo:'ambiente-fabbrica',x:420,y:430,scala:1.0},
  {id:'camino',simbolo:'infra-ciminiera',x:610,y:430,scala:1.0},
  {id:'stazione',simbolo:'ambiente-stazione',x:820,y:430,scala:1.0},
  ground()
 ];
 if(food==='harvest')elements.push({id:'sacchi',simbolo:'campagna-sacchi',x:230,y:430,scala:1.1});
 if(state==='military'||state==='protest')elements.push({id:'fumo',simbolo:'atmo-fumo',x:610,y:180,scala:1.1,davanti:true});
 if(e.projects.built.rail)elements.push({id:'binari',simbolo:'infra-binari',x:700,y:455,scala:1.2});
 const figures=[];
 if(state==='protest')figures.push(group('folla',4,470,490,1.15,'tiene_cartello',{passo:60,varianti:['nessuna','donna','cappello','scialle']}));
 else figures.push(group('squadra',2,470,490,1.2,'lavora',{passo:110}));
 if(e.pressure.food>0)figures.push({gruppo:'coda',formazione:{tipo:'coda',n:clamp(e.pressure.food*2+1,1,6),x:850,y:490,passo:45,scala:1.1,varianti:['scialle','donna','cappotto','bambino','borsa','donna']}});
 figures.push(group('campo-squadra',2,170,490,1.2,food==='scarcity'?'si_stringe':'zappa',{passo:80,varianti:['scialle','cappello']}));
 return {id:'scena-all',etichetta:'Il tabellone: campi, fabbrica, stazione e popolazione.',viewBox:[0,0,960,540],ruvido:true,elementi:elements,figure:figures,...(state==='protest'?{}:{sequenze:[work('squadra')],ingresso:'lavoro'})};
}

const builders={farm,industry,transport,school,state:state_,army,all:overview};
export function sceneFor(s,focus){return (builders[focus]??overview)(s);}
