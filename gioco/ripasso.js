/* La città moderna — fine capitolo: una domanda chiusa (pratica formativa, non valutata e non inviata al docente) e un ripasso
 * in tre punti, come in Anno Mille (gioco/ripasso.js). Prima la domanda, poi il ripasso: la risposta non si copia dallo schermo.
 * Fonte: solo ciò che il gioco ha mostrato nel capitolo (introduzione, notizie, ordini, decisioni).
 * Ogni distrattore corrisponde a un errore tipico (campo `error`); le opzioni si mostrano mescolate (vedi `order`).
 * Da validare con il docente e in aula. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ModernaRipasso=api;})(globalThis,function(){
'use strict';
const chapters={
 press:{
  pattern:'CO-3',
  question:'Perché la stampa a caratteri mobili cambia la diffusione del sapere?',
  options:[
   {id:'a',text:'Lo stesso libro si produce in molte copie, più in fretta e a minor prezzo.',feedback:'Giusto. Un copista impiegava mesi per un solo libro; con il torchio si stampano centinaia di copie uguali. I libri costano meno e arrivano a molte più persone.'},
   {id:'b',text:'Da quel momento tutti gli abitanti della città imparano subito a leggere e scrivere.',error:'effetto immediato e universale',feedback:'No: per molto tempo la maggior parte delle persone resta analfabeta. La stampa rende i libri più numerosi ed economici; la lettura si diffonde lentamente.'},
   {id:'c',text:'I libri sono scritti a mano con più cura, quindi sono più belli.',error:'stampa confusa con copiatura',feedback:'No: con la stampa i libri non si scrivono più a mano. Il torchio riproduce la stessa pagina molte volte.'}
  ],
  answer:'a',
  recap:[
   'Verso il 1450 in Germania si stampa con i caratteri mobili: lo stesso testo si riproduce in molte copie uguali.',
   'I libri costano meno e circolano di più; si stampa anche nella lingua parlata, non solo in latino.',
   'Nelle città italiane del Rinascimento si studiano i testi antichi e si mette al centro l’uomo.'
  ]
 },
 world:{
  pattern:'CO-3',
  question:'Perché dopo le scoperte geografiche le città con porti sull’Atlantico diventano più importanti?',
  options:[
   {id:'a',text:'Le nuove rotte verso l’America e l’India passano per l’oceano.',feedback:'Giusto: argento, spezie e nuove piante arrivano per l’Atlantico. Le città che hanno navi e porti su quelle rotte guadagnano di più.'},
   {id:'b',text:'Il Mediterraneo si chiude e nessuna nave può più attraversarlo.',error:'esagerazione',feedback:'No: nel Mediterraneo si continua a commerciare. Ma le rotte più ricche, verso l’America e verso l’India intorno all’Africa, passano per l’oceano.'},
   {id:'c',text:'Le città sull’oceano hanno più campi e producono più grano.',error:'commercio scambiato per agricoltura',feedback:'No: non è una questione di campi. Conta essere sulle nuove rotte del commercio.'}
  ],
  answer:'a',
  recap:[
   'Nel 1492 Colombo raggiunge l’America; nel 1498 i Portoghesi arrivano in India passando intorno all’Africa.',
   'Il commercio si sposta verso l’Atlantico; dall’America arrivano argento e piante nuove come mais e pomodoro.',
   'Con i cannoni le vecchie mura alte non bastano più: si costruiscono bastioni bassi e spessi.'
  ]
 },
 reform:{
  pattern:'CO-3',
  question:'Che legame c’è fra la stampa e la Riforma protestante?',
  options:[
   {id:'a',text:'Gli scritti di Lutero, stampati in molte copie, si diffondono in pochi mesi.',feedback:'Giusto: senza la stampa le idee di Lutero sarebbero rimaste in pochi luoghi. Bibbie, traduzioni e opuscoli arrivano a molte persone.'},
   {id:'b',text:'La Chiesa usa la stampa per impedire che la Riforma possa cominciare.',error:'causa capovolta',feedback:'No: la stampa aiuta proprio a diffondere le idee della Riforma. La Chiesa cattolica reagisce dopo, per esempio con l’Indice dei libri proibiti.'},
   {id:'c',text:'Lutero inventa la stampa a caratteri mobili per pubblicare le sue idee.',error:'cronologia confusa',feedback:'No: la stampa esiste già da circa settant’anni quando Lutero scrive le sue critiche nel 1517.'}
  ],
  answer:'a',
  recap:[
   'Nel 1517 Lutero critica la Chiesa di Roma; grazie alla stampa le sue idee corrono in tutta Europa.',
   'L’Europa cristiana si divide fra cattolici e protestanti; scoppiano conflitti e guerre di religione.',
   'La Chiesa cattolica risponde con il Concilio di Trento e con l’Indice dei libri proibiti (1559).'
  ]
 },
 market:{
  pattern:'CO-3',
  question:'Che cosa fa un mercante «capitalista» del Cinquecento?',
  options:[
   {id:'a',text:'Investe denaro in navi, merci o manifatture per guadagnarne di più.',feedback:'Giusto: il capitale è denaro che si investe per produrre altro denaro. Banchi, compagnie e manifatture nascono così.'},
   {id:'b',text:'Tiene le monete chiuse in un forziere, al sicuro, per non perderle mai.',error:'capitale come tesoro',feedback:'No: chi conserva soltanto le monete non investe. Il capitalista le mette in movimento: presta, compra, fa produrre.'},
   {id:'c',text:'Coltiva da solo i suoi campi e vende al mercato il grano che avanza.',error:'capitalismo come autosussistenza',feedback:'No: questo è un contadino che vende l’eccedenza. Il mercante capitalista investe il denaro di molti in attività più grandi.'}
  ],
  answer:'a',
  recap:[
   'Banchieri e mercanti investono denaro per guadagnarne altro: prestiti a interesse, compagnie, manifatture.',
   'Nelle manifatture molti lavoranti fanno ciascuno una parte del lavoro, per un padrone che paga un salario.',
   'L’argento americano fa salire i prezzi (rivoluzione dei prezzi): il pane costa di più.'
  ]
 },
 state:{
  pattern:'CO-3',
  question:'Che cosa rende «moderno» lo Stato del Seicento rispetto al potere medievale?',
  options:[
   {id:'a',text:'Un esercito permanente, tasse regolari e funzionari pagati dal principe.',feedback:'Giusto: lo Stato moderno ha uffici, tribunali, un esercito sempre pronto e tasse raccolte regolarmente in tutto il territorio.'},
   {id:'b',text:'Ogni città decide da sola le sue leggi, le tasse e il suo esercito.',error:'Stato scambiato per comune',feedback:'No: questo è più vicino ai comuni medievali. Lo Stato moderno porta le città dentro un unico governo con leggi e tasse comuni.'},
   {id:'c',text:'Il principe governa soltanto grazie all’aiuto dei signori nei loro castelli.',error:'Stato scambiato per feudalesimo',feedback:'No: questo è il potere feudale. Lo Stato moderno si affida a funzionari e soldati pagati, non ai signori locali.'}
  ],
  answer:'a',
  recap:[
   'Lo Stato moderno ha esercito permanente, tasse regolari, uffici e funzionari: il potere si concentra.',
   'La rivoluzione scientifica osserva, misura e sperimenta: la Terra gira intorno al Sole.',
   'Politica, economia, scienza e assistenza diventano più autonome dalla religione: è la secolarizzazione.'
  ]
 }
};
// Ordine delle opzioni mostrato allo studente: fisso per partita e capitolo, diverso fra capitoli.
function order(seed,chapterId){
 const ids=chapters[chapterId].options.map(o=>o.id);
 let x=(Number(seed)>>>0)^[...chapterId].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261);
 for(let i=ids.length-1;i>0;i--){x=Math.imul(x^x>>>15,2246822519)>>>0;const j=x%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}
 return ids;
}
return {chapters,order};
});
