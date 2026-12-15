# La città moderna — test finale «La catena della modernità»

Stato: **implementato, da provare in classe** (15 dicembre 2026). Progettato con le skill `progettazione-didattica` e
`verifiche-didattiche` di Anno Mille (`halmob01/sito-anno-mille`, `.agents/skills/`). Modello: il test finale di Anno Mille
(`gioco/test-finale.js`, `gioco/test-finale-ui.js`, `docs/ANNO-MILLE-TEST-FINALE.md`, `supabase/anno-mille-test-finale.sql`),
a sua volta ripreso dal percorso dopo la partita di Guerra totale. Struttura, logica di correzione, interfaccia, pannello docente,
CSV e PDF sono gli stessi; i contenuti sono nuovi.

File: contenuti e correzione `gioco/test-finale.js` (puro, senza DOM); interfaccia studente `gioco/test-finale-ui.js`;
collegamento alla schermata finale in `gioco/app.js`; invio delle risposte `gioco/classe.js`; pannello docente
`gioco/docente.html` e `gioco/docente.js`; database `supabase/modernita-test-finale.sql` (applicato il 15 dicembre 2026). Prove:
`tests/test-finale.test.cjs`, `tests/browser-test-finale.cjs`.

## Scopo e contesto
- Destinatari: CFP (IeFP), molti studenti non madrelingua, telefono o PC della scuola. Hanno giocato la partita (30 turni).
- Che cosa devono capire: i grandi cambiamenti fra il 1450 e il 1650 sono collegati fra loro, come nella «catena della
  modernità» (`halmob01/modernit--semplice`). Due catene principali, che si incrociano:
  - stampa → libri che costano meno e circolano → idee di Lutero diffuse in tutta Europa → divisione fra cattolici e
    protestanti → nessuna Chiesa decide più per tutti → politica e scienza con regole proprie (secolarizzazione);
  - scoperte → rotte oceaniche → mercanti e banchieri che investono (capitalismo) → più tasse → esercito permanente e
    funzionari (Stato moderno).
  Conta la logica, non le date.
- Obiettivo osservabile: lo studente rimette in ordine la catena della stampa, prevede che cosa succede quando un anello
  manca (principe senza commercio, paese senza stamperie), dà il nome giusto a situazioni nuove (secolarizzazione) e spiega la
  modernità con parole sue con almeno un esempio della propria partita; distingue le regole del gioco dai fatti storici.
- Concetti nominati solo dopo averli scoperti (tappa 3): Rinascimento, Riforma protestante, capitalismo, Stato moderno,
  rivoluzione scientifica, secolarizzazione.
- Profilo D (disciplina, storia). Durata stimata 40–50 minuti, in quattro tappe; si interrompe e si riprende.

## Verifica storica della logica
La catena è quella del sito di riferimento e dei manuali per il biennio. Precisazioni inserite nella sintesi finale (T4.3) e
nelle spiegazioni, senza appesantire le domande:
- la stampa non è l’unica causa della Riforma: contano anche ragioni politiche (principi tedeschi), economiche (beni della
  Chiesa, tasse a Roma) e religiose;
- la Chiesa di Roma non approvò Lutero (scomunica del 1521): la tessera che lo dice è un distrattore;
- lo Stato moderno nasce un passo alla volta e non dappertutto allo stesso modo: il test non lo presenta come un evento;
- secolarizzazione non vuol dire fine della fede: è il distrattore principale di T3.1 e la sintesi lo ripete;
- le catene si incrociano (la stampa serve anche alla scienza e al commercio; lo Stato controlla anche la Chiesa): lo dice la
  sintesi finale; R2 e R3 premiano chi collega più catene (griglia).
Da rivedere con il docente: nessuna revisione storica esterna è stata fatta.

## Che cosa vale il voto
- Il voto lo dà il docente sulle tre risposte aperte R1–R3. Il sistema non calcola né propone voti.
- Le domande chiuse sono esercizi: aiuto al primo errore legato all’errore fatto, aiuto più preciso al secondo, poi la
  soluzione («Mostra la soluzione» dal primo errore). Al docente arrivano risposta, tentativi e soluzione vista, come
  informazione.
- Il risultato della partita non entra nel voto. La correttezza dell’italiano non entra nel voto (proposta, da confermare).

Griglia di riferimento (solo per il docente, nel pannello): concetti, catena di cause, esempi; 0–3 ciascuno.

## Tappe
| ID | Codice | Che cosa chiede | Risposta |
|---|---|---|---|
| T1.0 | `IN-EPISODIO` | Diario della propria partita: abitanti, ducati, sapere, rango alla fine di ogni capitolo (l’anno sotto il nome, per stare nello schermo del telefono) | — |
| T1.1 | `CO-SCEGLI` personale | In quale capitolo il sapere è cresciuto di più? (tre capitoli) | calcolata dalla partita; a parità il primo; non si fa con meno di tre capitoli o senza crescita |
| R1 | aperta, valutata | Il momento più importante della partita: che cosa hai deciso, che cosa è cambiato, perché | griglia |
| T2.1 | `PR-TESSERE` | Catena della stampa: sei tessere + due in più (la Chiesa che approva Lutero; l’argento americano, vero ma di un’altra catena) | un solo ordine: ogni passo presuppone il precedente |
| T2.2 | `FO-PREVEDI` | Principe che vuole esercito e funzionari in una città senza commercio | poche tasse, fatica a pagare |
| T2.3 | `FO-ERRORE` | «Dopo il 1492 le rotte più ricche passano per l’oceano; **i mercanti comprano terre e smettono di commerciare** e nascono banchi e grandi compagnie.» | la parte in grassetto (non evidenziata a schermo) → «i mercanti investono i guadagni in navi e merci»; c’è «È tutto giusto» |
| R2 | aperta, valutata | Perché un’invenzione tecnica come la stampa ha cambiato anche religione e politica? Almeno tre passi | griglia |
| T3.1 | `FO-SCOPRI` | Galileo, leggi per il bene dello Stato, aiuti ai poveri organizzati dalla città: quale frase le spiega? Poi il nome: secolarizzazione | «seguono sempre più regole proprie» |
| T3.2 | `FO-SMISTA` | Sette frasi: Medioevo (4) o età moderna (3) | indicato nel file |
| T3.3 | sintesi | Le parole degli storici (compare solo dopo T3.2) | — |
| T4.1 | `FO-PREVEDI` | Un re chiude le stamperie per cinquant’anni: che cosa succede alle idee nuove? (catena all’indietro) | circolano più piano e arrivano a meno persone |
| T4.2 | `FO-SMISTA` | Solo nel gioco (3) o anche nella storia (3) | indicato nel file |
| R3 | aperta, valutata | Spiega a un compagno perché fra il 1450 e il 1650 l’Europa diventa «moderna»: quattro passi e un esempio della partita | griglia |
| T4.3 | sintesi | Per ricordare: le due catene, le altre cause, gli incroci, la secolarizzazione | — |

Nessuna domanda ripete le domande di fine capitolo (`gioco/ripasso.js`): verificato da `tests/test-finale.test.cjs`.
Gli errori tipici delle domande di fine capitolo (Stato scambiato per feudalesimo, capitale come tesoro fermo) tornano qui in
situazioni nuove e con formati diversi: è voluto.

## Che cosa vede e scarica il docente
Come in Anno Mille: nel pannello docente, sotto la classifica, per la sessione scelta, la tabella (tappe completate, domande
chiuse giuste al primo tentativo, soluzioni viste, risposte aperte scritte, voti), le risposte di ogni studente con voto e
commento sulle aperte (lo studente vede il commento quando riapre il test), il **PDF per studente** dalla stampa del browser,
il **CSV per studente** e il **CSV per risposta** (separatore `;`), «Cancella le risposte di questa sessione» (due tocchi).

## Dati
Pseudonimo e risposte, legati alla sessione e all’identità già usata dal gioco (derivata da pseudonimo e PIN o chiave
personale). Tabelle proprie `classroom_private.modernita_answers` e `modernita_grades`, accesso solo da funzioni: lo studente
legge e scrive solo le sue risposte e solo con la sessione aperta; il docente solo quelle delle sue sessioni con chiave
`modernita`. Al massimo 100 studenti per sessione, 2000 caratteri per risposta aperta. Le risposte di Anno Mille non si
toccano. Chi gioca senza classe svolge il test lo stesso: le risposte restano solo sul dispositivo.

Migrazione: `supabase/modernita-test-finale.sql` (idempotente; copia di quella di Anno Mille applicata lì in produzione il
15 dicembre 2026, con nomi e chiave propri). **Applicata in produzione il 15 dicembre 2026** con l’autorizzazione del
docente (migrazione `modernita_test_finale`), dopo `supabase/modernita-classe.sql`. Verificata dopo l’applicazione con una prova annullata alla fine (nessun dato rimasto): sessione `modernita` senza scadenza, salvataggio e ripresa, risposta e lettura dello studente, risposta non valida rifiutata, lettura e voto del docente proprietario, altro docente rifiutato, commento visibile allo studente, nessun accesso incrociato con Anno Mille.

## Controllo qualità
- **Bloccanti**: nessuno.
- **Verificati** (15 dicembre 2026):
  - audit automatico `audit_questions.py` della skill `verifiche-didattiche` sulle 4 domande a scelta (T2.2, T2.3, T3.1,
    T4.1): 0 errori, 0 avvisi; anche confrontate con le domande di fine capitolo (`--previous`): nessuna somiglianza segnalata;
  - rapporti di lunghezza giusta/sbagliata più lunga 0,97 · 1,00 · 0,98 · 0,93; la giusta è la più lunga (a pari merito) solo in
    T2.3, dove le tre correzioni hanno la stessa lunghezza;
  - posizioni mostrate (opzioni mescolate per studente e per domanda, ordine stabile): su 3000 studenti simulati la giusta cade
    in ognuna delle tre posizioni fra il 27% e il 40%; meno di otto domande: distribuzione solo indicativa;
  - ogni opzione sbagliata ha un errore tipico e un aiuto dedicato;
  - la catena non parte mai risolta (500 ordini provati); rifiuta tessere in più, anelli invertiti e catene incomplete;
  - gruppi degli smistamenti di dimensioni diverse (4/3) o uguali ma non deducibili (3/3);
  - lettura in sequenza: la parola «secolarizzazione» non compare in nessuna domanda o tessera prima della risposta a T3.1;
    le parole degli storici (T3.3) compaiono dopo lo smistamento; la sintesi finale dopo R3;
  - domanda personale calcolata e corretta su partite complete; esclusa con meno di tre capitoli o senza crescita del sapere;
  - collaudo nel browser (`tests/browser-test-finale.cjs`, telefono 390×844, Supabase simulato): le quattro tappe con errori,
    aiuti e soluzione vista; undici risposte inviate con tentativi corretti; ripresa da un secondo dispositivo con risposte e
    commento del docente; pannello docente con voto, due CSV, PDF e cancellazione; diario dentro lo schermo; nessun errore.
- **Da migliorare**: la catena a tessere è una sola (stampa); quella delle scoperte e dello Stato compare solo in T2.2 e T2.3
  e nelle aperte; un solo `FO-ERRORE`, con l’errore nella stessa parte per tutti; la rivoluzione scientifica ha poco spazio
  (T3.1, T3.2, T4.2).
- **Limiti**: nessuna prova con studenti né con il docente; la prova nel browser risponde con uno script e verifica il
  funzionamento, non la comprensione; durata stimata, non misurata; solo italiano; distrattori ricavati dagli errori attesi,
  non da un catalogo di errori osservati; nessuna revisione storica esterna; sul database vero solo la prova SQL annullata, non un giro completo dal browser.

## Da decidere con il docente
1. Se la correttezza dell’italiano entra nel voto (oggi no).
2. Se il test va mostrato anche a chi ha fatto crollare la città presto (oggi sì, con i capitoli giocati).
