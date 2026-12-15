# La città moderna — gioco a turni sulla catena della modernità

Stato: **candidato da provare, non approvato.** Nessuna prova con studenti o docente. Numeri e coefficienti sono ipotesi di gioco, non dati storici. Solo italiano.

## Decisione (15 dicembre 2026, su indicazione del docente)

Il docente ha chiesto di portare sulla modernità le meccaniche, le aggiunte e le sistemazioni di **Guerra totale** (halmob01/guerra-3info, `games/guerra-totale`) e di **Anno Mille** (halmob01/sito-anno-mille, `gioco/`). La repository era vuota (solo README).

Anno Mille è già la versione compatta e rifinita del ciclo di Guerra totale (turno in tre passi, anteprima esatta, mappa al centro, barra della missione, ripasso, classe con QR e PIN): si è partiti dalla sua struttura, sostituendo i contenuti e il modello economico, e si sono aggiunte le due meccaniche di Guerra totale che Anno Mille non aveva (imprevisti simulati e abitudine). I contenuti storici seguono «La catena della modernità» (halmob01/modernit--semplice): stampa, scoperte geografiche, Rinascimento, Riforma, capitalismo, rivoluzione scientifica, nascita dello Stato, secolarizzazione.

| Componente | Scelta | Provenienza |
|---|---|---|
| Ciclo del turno (notizia, decisione, due ordini, anteprima esatta, resoconto, obiettivo di capitolo, allarme a tre turni, finali descrittivi) | adattato | Anno Mille `gioco/campagna.js`, `gioco/app.js` (da Guerra totale) |
| Barra della missione, consiglio contestuale, mappa che filtra gli ordini e mostra l’anteprima, ripasso di fine capitolo | copiati e adattati | Anno Mille (15 dicembre 2026) |
| Imprevisti simulati nei turni senza decisione storica, etichettati «Imprevisto simulato (non un fatto documentato)» | ripresi | Guerra totale `campaign.js` (regole 2, `events`) |
| Abitudine: feste, pane e dazi ripetuti il turno dopo rendono meno | ripresa | Guerra totale `campaign.js` (`habitual`) |
| Effetti delle opzioni mostrati come etichette sotto ogni scelta | ripreso | Guerra totale (imprevisti) |
| Estrazione deterministica dal seme (stessa classe = stessi eventi) | copiata | Guerra totale / Anno Mille (`draw`) |
| Classe: QR, pseudonimo + PIN, link personali, classi del docente, salvataggio in classe, podio, sessione permanente | copiati, chiave di gioco `modernita` | Anno Mille `classe.js`, `docente.*`, `classifica.js` |
| Miniature SVG (case, castello, chiesa, magazzino, torri, fumo) | copiate senza modifiche | Anno Mille / Feudo II `mappa-asset.js` |
| Mappa della città (porto, navi, bastioni, stamperia, università, banco, borsa, manifattura, osservatorio, contado) | nuova | `gioco/mappa.js` |
| Economia della città (sapere, rivoluzione dei prezzi, porto, tasse del principe) | nuova, stessa contabilità | `gioco/economia.js` |
| Test finale in quattro tappe «La catena della modernità» (domande chiuse formative, tre aperte valutate dal docente, pannello con voto, commento, CSV e PDF) | contenuti nuovi, struttura e interfaccia copiate | Anno Mille `gioco/test-finale*.js`, `supabase/anno-mille-test-finale.sql`; scheda in [TEST-FINALE.md](TEST-FINALE.md) |
| Dizionario arabo | non ancora fatto | chiavi stabili pronte |

## Come si gioca

30 turni in 5 capitoli da 6 turni, dal 1450 al 1648:

| Capitolo | Anni | Obiettivo |
|---|---|---|
| La stampa | 1450–1485 | aprire una stamperia senza lasciare nessuno senza pane |
| Nuovi mondi | 1492–1522 | costruire il porto e arrivare a 50 centinaia di abitanti |
| La Riforma | 1527–1559 | sapere almeno 30 senza far scendere la concordia sotto 40 |
| Banchi e manifatture | 1566–1600 | diventare Città mercantile |
| Lo Stato e la scienza | 1608–1648 | diventare Grande città o Città moderna |

Ogni turno: notizia; una decisione (storica nei turni 1, 3 e 5 di ogni capitolo; dal secondo capitolo, imprevisto simulato negli altri turni); due ordini di gruppi diversi (cantieri, grano, lavoro, sapere, città, principe); anteprima esatta; resoconto con la mappa aggiornata. Obiettivo raggiunto a fine capitolo: concordia +5. Fine capitolo: una domanda chiusa e tre righe di ripasso.

Sei numeri: grano, ducati, abitanti (in centinaia), concordia, sapere, modernità (rango: città medievale 0, rinascimentale 70, mercantile 115, grande città 180, città moderna 250).

**Turno:** decisione o imprevisto → cantiere (costo, braccia tolte al contado) → raccolto del contado (canali, mais, bonifiche, annata) → tasse del principe in grano → saccheggio (i bastioni proteggono, la milizia riduce il danno) → botteghe e commerci (il sapere li rende più produttivi, il banco di più; il principe prende una parte) → dazio, feste, libri, lezioni → acquisti → pane → vendite → manutenzione e magazzini → popolazione → sapere prodotto da stamperia, scuola, università, accademia → concordia.

**Collegamenti storici nel modello** (ipotesi didattiche, non dati):
- la stampa fa crescere il sapere; il sapere fa rendere di più botteghe e commerci;
- dal 1492 il porto, le navi e l’arsenale aprono le rotte oceaniche; il mais arriva dall’America; i bastioni resistono ai cannoni delle guerre d’Italia;
- con la Riforma il sapere cresce ma la concordia è in pericolo (predicatori, opuscoli, Indice);
- rivoluzione dei prezzi: dal quarto capitolo il grano costa di più (3 → 4 ducati, +1 in carestia, −1 con il porto perché arriva per mare), ma anche manufatti e merci si vendono più cari;
- lo Stato moderno: le tasse del principe crescono nei capitoli (15%, 20%, 20%, 25%, 25%); l’accordo con lo Stato (decisione del capitolo 5, 20 ducati) le rende fisse e più basse e permette il palazzo degli uffici;
- secolarizzazione: ospedale e assistenza gestiti dalla città (decisione del 1640).

**Crisi:** il turno è di crisi se mancano 6 o più sacchi di grano o se la concordia è 15 o meno. Tre turni di crisi di fila: la città si svuota. Un turno tranquillo abbassa l’allarme.

Parametri in `gioco/economia.js` (`params`, `catalogue`); calendario, ordini, decisioni, imprevisti e obiettivi in `gioco/campagna.js`; testi in `gioco/testi.js`; ripasso in `gioco/ripasso.js`.

## Misure (simulazioni, non persone)

`node scripts/simulate.cjs 200`, 15 dicembre 2026 (greedy su 60 partite):

| Strategia | Partite | Crolli | Abitanti | Concordia | Sapere | Finali principali |
|---|---|---|---|---|---|---|
| casuale | 200 | 60 | 67 | 33 | 66 | ricca ma divisa 40, mercantile 32 |
| non investe (distribuisce pane) | 200 | 103 | 15 | 34 | 24 | rimasta medievale 97 |
| vende e costruisce | 200 | 50 | 108 | 60 | 118 | capitale 150 |
| costruisce sempre | 200 | 54 | 105 | 56 | 118 | capitale 145 |
| attenta (evita la fame, poi costruisce, poi vende) | 200 | 7 | 132 | 48 | 133 | capitale 107, suddita 53 |
| miope | 60 | 20 | 37 | 34 | 82 | rimasta medievale 33 |

Strategia di riferimento dei test (attenta + evita concordia sotto 30), 200 semi: capitale 114, grande città suddita 53, ricca ma divisa 24, crollo 7.

Che cosa si può dire: chi investe arriva quasi sempre a una città moderna; chi non investe resta medievale o crolla. Vendere sempre il grano porta alla fame negli ultimi capitoli (la città cresce più del contado e deve comprare grano mentre i prezzi salgono): serve tenere scorte. È la stessa lezione di Anno Mille a 30 turni.

Rischi: «costruisci sempre» rende molto; la concordia finale media è bassa per i bot attenti (molti finali «ricca ma divisa»); la durata con le persone non è misurata (stima come Anno Mille: 45–60 minuti).

## Prove eseguite (15 dicembre 2026)

- `node --test tests/*.test.cjs`: 28 test verdi (19 del gioco, 9 del test finale: vedi [TEST-FINALE.md](TEST-FINALE.md)). Calendario, determinismo, imprevisti (solo nei turni giusti, mai ripetuti, sempre un’opzione possibile), anteprima esatta e senza mutazioni, regole degli ordini, bilancio del grano, sapere, abitudine, bastioni/accordo/ospedale, rivoluzione dei prezzi, crollo a tre turni, partite complete della strategia di riferimento, almeno due gruppi di ordini sempre possibili, mappa disegnabile in ogni stato e per ogni edificio, presenza di tutti i testi, punteggio, chiave di classe separata, barra della missione, qualità formale delle domande di fine capitolo.
- `node tests/browser.cjs` (Chromium, 390×844, sul pacchetto `dist/`): partita completa di 30 turni giocata dall’interfaccia, cinque ripassi, ripresa dopo il ricaricamento al turno 3, schermata finale, pagina docente; nessun errore in console, nessuna richiesta di rete fallita (i font esterni sono bloccati nel test).
- `node tests/browser-test-finale.cjs` (stesso telefono, Supabase simulato): test finale completo di uno studente in classe, ripresa da un secondo dispositivo, pannello docente con voto, CSV, PDF e cancellazione.
- Database vero: solo la prova SQL annullata descritta sotto; non provati dal browser classe e test finale sul database vero (QR, accesso, podio, pannello docente), stampa delle schede, iPhone/Safari.

## Classe e database

Il gioco usa lo stesso backend Supabase di Anno Mille con la chiave di gioco **`modernita`** (classifica su 100, sessioni e risultati separati da Anno Mille e dal quiz). Classi del docente, elenco studenti con link e QR personali e podio funzionano già per qualsiasi chiave di gioco.

`supabase/modernita-classe.sql` (sessioni senza scadenza e salvataggio in classe anche per `modernita`) è **applicato in produzione il 15 dicembre 2026** con l’autorizzazione del docente (migrazione `modernita_classe`). Prima si è verificato che `classroom_sessions` accettasse la chiave `modernita` e che le funzioni di salvataggio in produzione fossero identiche a quelle del file, salvo la chiave ammessa.

Anche `supabase/modernita-test-finale.sql` (tabelle e funzioni proprie, chiave `modernita`) è **applicato** lo stesso giorno (migrazione `modernita_test_finale`). Verificata dopo l’applicazione con una prova annullata alla fine (nessun dato rimasto): sessione `modernita` senza scadenza, salvataggio e ripresa, risposta e lettura dello studente, risposta non valida rifiutata, lettura e voto del docente proprietario, altro docente rifiutato, commento visibile allo studente, nessun accesso incrociato con Anno Mille. Gli avvisi di sicurezza di Supabase dopo l’applicazione: tabelle private senza politiche (voluto, come per Anno Mille: si accede solo dalle funzioni) e protezione delle password compromesse disattivata (impostazione del progetto, preesistente).

## Non ancora fatto

Prova del test finale in classe; prova con studenti al telefono; prova del docente; revisione storica dei testi; dizionario arabo; pubblicazione.
