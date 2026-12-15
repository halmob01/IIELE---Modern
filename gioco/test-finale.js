/* La città moderna — test finale «La catena della modernità» (dopo la partita). Contenuti e logica pura, senza DOM: usati
 * dall'interfaccia (test-finale-ui.js), dai test (tests/test-finale.test.cjs) e dal pannello docente (docente.js).
 * Ripreso da Anno Mille (halmob01/sito-anno-mille, gioco/test-finale.js): stessa struttura in quattro tappe, stessa logica di
 * correzione, aiuti e mescolamento; contenuti riscritti per la modernità (catena del sito halmob01/modernit--semplice).
 * Obiettivo: capire che i grandi cambiamenti fra il 1450 e il 1650 sono collegati: stampa → libri e idee che circolano →
 * Riforma → fine dell'unità religiosa → secolarizzazione; scoperte → commercio atlantico → capitale investito → più tasse →
 * Stato moderno. Domande chiuse formative (aiuti in due gradini, poi la soluzione), nessun punteggio mostrato. Domande aperte
 * R1–R3: le valuta il docente. Nessuna domanda ripete quelle di fine capitolo (ripasso.js). Scheda: docs/TEST-FINALE.md. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ModernaTestFinale=api;})(globalThis,function(){
'use strict';

const CHAPTER_NAMES={press:'La stampa',world:'Nuovi mondi',reform:'La Riforma',market:'Banchi e manifatture',state:'Lo Stato e la scienza'};

const stages=[
 {id:1,title:'La tua partita',intro:'Prima di tutto guarda che cosa è successo alla tua città, capitolo per capitolo.',items:[
  {id:'T1.0',type:'diary',prompt:'La tua città alla fine di ogni capitolo.'},
  {id:'T1.1',short:'Capitolo con più sapere',type:'p-growth',pattern:'CO-SCEGLI personale',prompt:'Guarda la tabella. In quale capitolo il sapere della tua città è cresciuto di più?',
   hints:['Per ogni capitolo confronta il sapere alla fine con quello della riga prima.','Per il primo capitolo si parte dal sapere del 1450, nella prima riga.']},
  {id:'R1',short:'Il momento più importante della partita',type:'open',pattern:'aperta, valutata',lines:'5–8 righe',
   prompt:'Scegli il momento più importante della tua partita. Che cosa hai deciso? Che cosa è cambiato nella città dopo, e perché secondo te?'}
 ]},
 {id:2,title:'La catena della modernità',intro:'Nel gioco la città è cambiata un passo alla volta. Ora rimetti in fila i passi.',items:[
  {id:'T2.1',short:'La catena dalla stampa alla secolarizzazione',type:'chain',pattern:'PR-TESSERE',
   prompt:'Che cosa succede dopo l’invenzione della stampa? Tocca le tessere in ordine, dalla prima all’ultima. Due tessere non servono.',
   cards:[
    {id:'a',text:'Con i caratteri mobili lo stesso libro si stampa in molte copie'},
    {id:'b',text:'I libri costano meno e arrivano a molte più persone'},
    {id:'c',text:'Le critiche di Lutero alla Chiesa corrono in tutta Europa'},
    {id:'d',text:'I cristiani d’Europa si dividono fra cattolici e protestanti'},
    {id:'e',text:'Nessuna Chiesa può più decidere da sola per tutta l’Europa'},
    {id:'f',text:'Politica e scienza cominciano a darsi regole proprie'},
    {id:'x',text:'La Chiesa approva le idee di Lutero e torna unita',error:'conseguenza capovolta'},
    {id:'y',text:'Dall’America arriva argento e salgono i prezzi',error:'anello di un’altra catena'}
   ],
   // La catena è una sola: ogni passo presuppone il precedente.
   answers:[['a','b','c','d','e','f']],
   hints:['Parti dal torchio della stampa. L’ultima tessera parla di politica e scienza.','Prima le idee devono circolare, poi possono dividere i cristiani. L’argento americano è vero, ma appartiene alla catena del commercio.'],
   why:'Ogni passo rende possibile il seguente: con la stampa i libri costano meno e circolano; per questo le idee di Lutero arrivano ovunque in pochi mesi; l’Europa cristiana si divide; nessuna Chiesa ha più il monopolio, e politica e scienza cominciano a ragionare con regole proprie. La Chiesa di Roma non approvò Lutero: lo condannò. L’argento americano è un fatto vero, ma fa parte di un’altra catena, quella del commercio.'},
  {id:'T2.2',short:'Il principe senza commercio',type:'choice',pattern:'FO-PREVEDI',
   prompt:'Un principe vuole un esercito sempre pronto e funzionari pagati. Ma nella sua città ci sono pochi mercanti e il commercio è fermo. Che cosa succede?',
   options:[
    {id:'a',text:'Raccoglie poche tasse e fatica a pagare soldati e uffici.'},
    {id:'b',text:'Ha i soldati lo stesso: lo servono per fedeltà, senza paga.',error:'Stato scambiato per feudalesimo',hint:'Un esercito sempre pronto è fatto di soldati che vivono di quel lavoro: chi li paga?'},
    {id:'c',text:'Paga tutti con i libri della stamperia, che valgono molto.',error:'sapere scambiato per ricchezza',hint:'Con che cosa si pagano le tasse e i salari: con i libri o con le monete?'}
   ],answer:'a',
   hints:['Da dove arrivano le monete che il principe raccoglie con le tasse?','Le tasse crescono quando mercanti e botteghe guadagnano. Senza commercio, il principe ha poche entrate.'],
   why:'Lo Stato moderno costa: soldati pagati, uffici, funzionari. Si regge sulle tasse, e le tasse crescono quando commercio e manifatture producono ricchezza. Senza commercio il principe ha poche entrate.'},
  {id:'T2.3',short:'L’errore nella frase sui mercanti',type:'error',pattern:'FO-ERRORE',
   prompt:'In questa frase c’è un errore? Tocca la parte sbagliata e poi scegli la correzione. Se è tutto giusto, tocca «È tutto giusto».',
   segments:['Dopo il 1492','le rotte più ricche passano per l’oceano;','i mercanti comprano terre e smettono di commerciare','e nascono banchi e grandi compagnie.'],
   wrong:2,
   options:[
    {id:'a',text:'i mercanti investono i guadagni in navi e merci'},
    {id:'b',text:'i mercanti tornano a coltivare con le loro mani',error:'ritorno all’autosussistenza',hint:'Se i mercanti tornano nei campi, chi apre banchi e compagnie?'},
    {id:'c',text:'i mercanti nascondono le monete nei sotterranei',error:'capitale come tesoro fermo',hint:'Per aprire un banco o una compagnia le monete devono restare ferme o muoversi?'}
   ],answer:'a',
   hints:['Che cosa serve per far nascere banchi e compagnie?','Banchi e compagnie nascono da denaro che si mette in movimento per guadagnarne altro.'],
   why:'Banchi e compagnie nascono perché i mercanti non tengono fermi i guadagni: li investono di nuovo in navi, merci e prestiti. È il capitale che si mette in movimento.'},
  {id:'R2',short:'Dalla stampa alla politica',type:'open',pattern:'aperta, valutata',lines:'5–8 righe',
   prompt:'Con parole tue: perché un’invenzione tecnica come la stampa ha cambiato anche la religione e la politica? Usa almeno tre passi della catena.'}
 ]},
 {id:3,title:'Dare un nome',intro:'Gli storici usano alcune parole per quello che hai visto nel gioco. Prima le scopri, poi le trovi scritte.',items:[
  {id:'T3.1',short:'Che cos’è la secolarizzazione',type:'choice',pattern:'FO-SCOPRI',
   prompt:'Tre situazioni del Seicento: Galileo spiega il moto dei pianeti con osservazioni e calcoli; il principe fa leggi per il bene dello Stato; gli aiuti ai poveri li organizza la città. Quale frase le spiega tutte e tre?',
   options:[
    {id:'a',text:'Scienza, politica e assistenza seguono sempre più regole proprie.'},
    {id:'b',text:'La Chiesa decide sempre più cose, anche sulle leggi e sui pianeti.',error:'cambiamento capovolto',hint:'Nelle tre situazioni chi decide: la Chiesa o qualcun altro?'},
    {id:'c',text:'La religione scompare: nessuno crede più in Dio né va in chiesa.',error:'secolarizzazione scambiata per fine della fede',hint:'Nelle tre situazioni si parla di chi va in chiesa o di chi decide su scienza, leggi e aiuti?'}
   ],answer:'a',
   hints:['Guarda chi decide nelle tre situazioni: lo scienziato, il principe, la città.','In tutte e tre una cosa che prima si spiegava o si gestiva con la religione ora segue criteri propri.'],
   why:'Gli storici la chiamano secolarizzazione: scienza, politica, economia e assistenza diventano più autonome dalla religione. Non vuol dire che la fede scompare: le persone continuano a credere, ma la Chiesa non decide più tutto.'},
  {id:'T3.2',short:'Medioevo o età moderna',type:'sort',pattern:'FO-SMISTA',
   prompt:'Tocca una frase, poi il gruppo giusto. Quando hai sistemato tutte le frasi, controlla.',
   groups:[{id:'before',text:'Medioevo (prima del 1450)'},{id:'after',text:'Età moderna (1450–1650)'}],
   cards:[
    {id:'a',text:'I libri si copiano a mano, uno alla volta',group:'before'},
    {id:'b',text:'Il principe paga un esercito sempre pronto',group:'after'},
    {id:'c',text:'Il signore del castello comanda le sue terre e i suoi soldati',group:'before'},
    {id:'d',text:'Le rotte più ricche attraversano l’oceano',group:'after'},
    {id:'e',text:'In Europa occidentale c’è una sola Chiesa cristiana',group:'before'},
    {id:'f',text:'Per capire la natura si osserva, si misura e si sperimenta',group:'after'},
    {id:'g',text:'Le mura alte bastano a difendere la città',group:'before'}
   ],
   hints:['Chiediti: in questa frase c’è già la stampa, l’oceano, lo Stato o la scienza nuova?','Le frasi con il castello, le mura alte e i libri copiati a mano vengono prima.'],
   why:'Nel Medioevo i libri si copiano a mano, comandano i signori nei castelli, la Chiesa di Roma è una sola e le mura alte proteggono le città. Nell’età moderna arrivano stampa, rotte oceaniche, eserciti permanenti e un nuovo modo di studiare la natura.'},
  {id:'T3.3',type:'words',pattern:'sintesi da leggere',prompt:'Le parole degli storici',
   words:[
    ['Rinascimento','dal Quattrocento, nelle città italiane: si studiano i testi antichi e si mette al centro l’uomo.'],
    ['Riforma protestante','dal 1517 Lutero e altri criticano la Chiesa di Roma; l’Europa cristiana si divide.'],
    ['Capitalismo','il denaro si investe (navi, merci, manifatture, prestiti) per produrre altro denaro.'],
    ['Stato moderno','il potere si concentra nel principe: esercito permanente, tasse regolari, funzionari.'],
    ['Rivoluzione scientifica','si osserva, si misura e si sperimenta; la Terra gira intorno al Sole.'],
    ['Secolarizzazione','politica, economia, scienza e assistenza diventano più autonome dalla religione.']
   ]}
 ]},
 {id:4,title:'Un caso nuovo',intro:'Ora usa la catena da solo, in situazioni che nel gioco non hai visto.',items:[
  {id:'T4.1',short:'Un paese senza stamperie',type:'choice',pattern:'FO-PREVEDI',
   prompt:'In un paese il re chiude tutte le stamperie per cinquant’anni e permette solo libri copiati a mano. Che cosa succede alle idee nuove?',
   options:[
    {id:'a',text:'Circolano più piano e arrivano a molte meno persone.'},
    {id:'b',text:'Arrivano lo stesso, perché i copisti lavorano in fretta.',error:'copiatura scambiata per stampa',hint:'Quanto tempo serve a un copista per un solo libro?'},
    {id:'c',text:'Corrono di più, perché i libri a mano costano meno.',error:'costi capovolti',hint:'Costa di più un libro stampato in cento copie o uno scritto a mano in mesi di lavoro?'}
   ],answer:'a',
   hints:['Segui la catena al contrario: che cosa succede se mancano i libri stampati?','Senza stampa i libri sono pochi e cari: le idee viaggiano lente e arrivano a pochi.'],
   why:'La catena gira anche all’indietro: senza stampa i libri tornano pochi e cari, e le idee nuove arrivano a poche persone. Per questo molti sovrani e la Chiesa controllavano le stamperie: sapevano che la stampa faceva correre le idee.'},
  {id:'T4.2',short:'Solo nel gioco o anche nella storia',type:'sort',pattern:'FO-SMISTA',
   prompt:'Che cosa è solo una regola del gioco e che cosa è successo anche nella storia? Tocca una frase, poi il gruppo.',
   groups:[{id:'game',text:'Solo nel gioco'},{id:'history',text:'Anche nella storia'}],
   cards:[
    {id:'a',text:'Il sapere della città si conta in punti esatti',group:'game'},
    {id:'b',text:'I banchieri prestano denaro a interesse',group:'history'},
    {id:'c',text:'Ogni capitolo dura sei turni',group:'game'},
    {id:'d',text:'Galileo osserva il cielo con il cannocchiale',group:'history'},
    {id:'e',text:'Gli Stati pagano eserciti permanenti',group:'history'},
    {id:'f',text:'Gli imprevisti arrivano solo nei turni dispari',group:'game'}
   ],
   hints:['Chiediti: questa frase descrive come si gioca o come vivevano le persone?','Punti esatti, turni e capitoli servono a giocare.'],
   why:'Il gioco usa numeri inventati e regole semplici (punti, turni, capitoli) per far vedere i meccanismi. Banchi che prestano a interesse, il cannocchiale di Galileo ed eserciti permanenti sono invece fatti storici.'},
  {id:'R3',short:'La modernità spiegata a un compagno',type:'open',pattern:'aperta, valutata',lines:'8–10 righe',
   prompt:'Spiega a un compagno che non ha giocato perché fra il 1450 e il 1650 l’Europa diventa «moderna». Scrivi almeno quattro passi collegati, con parole tue, e aggiungi un esempio della tua partita.'},
  {id:'T4.3',type:'synthesis',pattern:'sintesi da leggere',prompt:'Per ricordare',
   lines:[
    'Verso il 1450 la stampa a caratteri mobili fa circolare libri e idee come mai prima. Nelle città italiane il Rinascimento mette al centro l’uomo e lo studio.',
    'Dal 1517 la stampa diffonde le critiche di Lutero: l’Europa cristiana si divide fra cattolici e protestanti. La Riforma ha anche cause politiche ed economiche, non solo la stampa.',
    'Dopo il 1492 le rotte più ricche passano per l’oceano. Mercanti e banchieri investono i guadagni: nasce il capitalismo commerciale.',
    'Più ricchezza vuol dire più tasse: i principi pagano eserciti permanenti e funzionari. Nasce lo Stato moderno, un passo alla volta e non dappertutto allo stesso modo.',
    'Con Copernico e Galileo la natura si studia osservando, misurando e sperimentando: è la rivoluzione scientifica.',
    'Le catene si incrociano: la stampa serve anche agli scienziati e ai mercanti; lo Stato controlla anche la Chiesa. Il risultato è la secolarizzazione: la fede resta, ma non decide più tutto.'
   ]}
 ]}
];

const items=()=>stages.flatMap(st=>st.items.map(i=>({...i,stage:st.id})));
const find=id=>items().find(i=>i.id===id);
const OPEN=['R1','R2','R3'];
const isOpen=item=>item.type==='open';
const isClosed=item=>['p-growth','chain','choice','error','sort'].includes(item.type);
const isReading=item=>['diary','words','synthesis'].includes(item.type);

// Mescolamento stabile: stesso studente e stessa domanda danno sempre lo stesso ordine (anche dopo un ridisegno).
function hash(text){let x=2166136261;for(const c of String(text))x=Math.imul(x^c.codePointAt(0),16777619)>>>0;return x;}
function shuffle(list,key){
 const out=[...list];let x=hash(key)||1;
 for(let i=out.length-1;i>0;i--){x=Math.imul(x^x>>>15,2246822519)>>>0;x=(x^x>>>13)>>>0;const j=x%(i+1);[out[i],out[j]]=[out[j],out[i]];}
 return out;
}
// Tessere e carte non partono mai in un ordine che è già una soluzione.
function arrange(item,key){
 const ids=item.cards.map(c=>c.id);let order=shuffle(ids,key);
 for(let n=1;item.answers&&item.answers.some(a=>a.every((id,i)=>order[i]===id))&&n<20;n++)order=shuffle(ids,key+':'+n);
 return order;
}

// Diario: la città alla fine di ogni capitolo (dalla cronologia della partita), con la riga di partenza del 1450.
function diary(history,initial,rankOf){
 const rows=[{id:'start',name:'Inizio',year:1450,people:initial.people,coins:initial.coins,knowledge:initial.knowledge,rank:rankOf?rankOf(initial):null}];
 for(const h of history){
  if(!h.chapter)continue;
  rows.push({id:h.chapter.id,name:CHAPTER_NAMES[h.chapter.id]??h.chapter.id,year:h.year,people:h.after.people,coins:h.after.coins,knowledge:h.after.knowledge,rank:h.rank,met:h.chapter.met});
 }
 return rows;
}
// Domanda personale: il capitolo in cui il sapere è cresciuto di più (a parità il primo). Serve almeno tre capitoli finiti
// e un aumento vero; altrimenti la domanda non si fa (null).
function growth(rows,key){
 const steps=rows.slice(1).map((r,i)=>({id:r.id,name:r.name,from:rows[i].knowledge,to:r.knowledge,delta:r.knowledge-rows[i].knowledge}));
 if(steps.length<3)return null;
 const best=steps.reduce((a,b)=>b.delta>a.delta?b:a,steps[0]);
 if(best.delta<=0)return null;
 const others=shuffle(steps.filter(x=>x.id!==best.id),key+':others').slice(0,2);
 const options=shuffle([best,...others],key).map(x=>({id:x.id,text:x.name}));
 return {options,answer:best.id,why:'Nel capitolo «'+best.name+'» il sapere è passato da '+best.from+' a '+best.to+': +'+best.delta+'.'};
}
// Opzioni da mostrare, già mescolate: per le domande personali arrivano da growth().
function options(item,key,built){
 if(item.type==='p-growth')return built?built.options:[];
 return shuffle(item.options,key).map(o=>({id:o.id,text:o.text}));
}

// Correzione delle domande chiuse (formative): true se giusta.
function check(item,response,built){
 if(response===null||response===undefined)return false;
 if(item.type==='p-growth')return Boolean(built)&&response===built.answer;
 if(item.type==='choice')return response===item.answer;
 if(item.type==='chain')return Array.isArray(response)&&item.answers.some(a=>a.length===response.length&&a.every((id,i)=>response[i]===id));
 if(item.type==='sort')return item.cards.every(c=>response?.[c.id]===c.group);
 if(item.type==='error')return item.wrong===null?response?.segment===null:response?.segment===item.wrong&&response?.option===item.answer;
 return false;
}
// Primo aiuto: quello legato all'errore fatto, se c'è (FB-1); poi quello generale (FB-2).
function hint(item,response,attempt){
 const general=item.hints??[];
 if(attempt<=1){
  if(item.type==='choice'){const o=item.options.find(x=>x.id===response);if(o?.hint)return o.hint;}
  if(item.type==='error'&&response?.segment===item.wrong){const o=item.options.find(x=>x.id===response?.option);if(o?.hint)return o.hint;}
  if(item.type==='error'&&response&&response.segment!==item.wrong)return 'La parte sbagliata è un’altra. '+(general[0]??'');
  return general[0]??'';
 }
 return general[1]??general[0]??'';
}
// Testo leggibile della risposta (per il docente e per il CSV).
function describe(item,answer){
 if(answer===null||answer===undefined)return '';
 if(item.type==='open')return String(answer);
 if(item.type==='choice'||item.type==='p-growth'){const o=(item.options??[]).find(x=>x.id===answer);return o?o.text:CHAPTER_NAMES[answer]??String(answer);}
 if(item.type==='chain')return Array.isArray(answer)?answer.map(id=>item.cards.find(c=>c.id===id)?.text??id).join(' → '):'';
 if(item.type==='sort')return item.cards.map(c=>c.text+': '+(item.groups.find(g=>g.id===answer?.[c.id])?.text??'—')).join('; ');
 if(item.type==='error'){
  if(answer?.segment===null)return 'È tutto giusto';
  const o=item.options.find(x=>x.id===answer?.option);
  return '«'+(item.segments[answer?.segment]??'?')+'» → «'+(o?o.text:'?')+'»';
 }
 return JSON.stringify(answer);
}
// Domande che contano per «tappa completata»: chiuse risolte (anche con la soluzione) e aperte scritte.
function stageDone(stage,answers,skipped=[]){
 return stage.items.filter(i=>(isClosed(i)||isOpen(i))&&!skipped.includes(i.id)).every(i=>{const a=answers[i.id];return a&&(isOpen(i)?String(a.answer??'').trim():a.correct||a.solutionSeen);});
}
const GRID=[
 ['Concetti','0 assenti o sbagliati · 1 un concetto generico · 2 giusti, poco precisi · 3 giusti e usati al posto giusto'],
 ['Catena di cause','0 solo fatti in elenco · 1 un perché accennato · 2 un collegamento causa → conseguenza chiaro · 3 almeno tre passi collegati (o due catene collegate fra loro)'],
 ['Esempi','0 nessun esempio · 1 un esempio vago · 2 un esempio concreto della partita · 3 esempi concreti e pertinenti']
];

return {stages,items,find,OPEN,GRID,CHAPTER_NAMES,isOpen,isClosed,isReading,hash,shuffle,arrange,diary,growth,options,check,hint,describe,stageDone};
});
