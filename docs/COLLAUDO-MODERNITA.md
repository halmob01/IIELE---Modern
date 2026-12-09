# Collaudo Modernità, parte F (regole e turno)

Stato: verificato dalla suite automatica (`npm test`) e dal test browser (`npm run test:browser`, Chromium). Nessuna prova umana, nessuna dichiarazione di giocabilità o approvazione. Base: branch `claude/nifty-gates-oheyb9`; fonti di riferimento in sola lettura: `guerra-3info` @ 079ba8f (commit dd662d8, 57004a2, 3b7d6f5, `docs/COLLAUDO.md`, `docs/MICRONARRATIVA.md`).

## Che cosa è stato analizzato

- Interfaccia di Modernità prima della parte F: sei indicatori principali con le merci di scambio, quattro secondari, un blocco di segnali ripetuti (suggerimento, barra, anteprima, resoconto nella stessa pagina), tutti i passi del turno aperti insieme, blu usato insieme per selezione, pulsante primario e focus, rosso pieno per l'allarme, nessuna schermata di resoconto.
- Il codice di Guerra totale (`app.js`, `style.css`, dizionari, test browser) dopo i tre commit citati, per riprendere struttura e regole e adattarle dove il motore di Modernità lo impone: dilemma a due o tre opzioni solo in alcuni turni, nessuna carenza dalla vendita esterna, regimi persistenti, effetti di un ordine su sei grandezze (la sesta, le merci di scambio, non è un indicatore principale).
- I testi (IT e AR) confrontati con il motore: trovate discordanze di numeri in tre chiavi (entrate della banca 6 invece di 8, della tipografia 8 invece di 10) e corrette; ora un test confronta costi ed entrate citati con i parametri del motore.

## Che cosa è stato modificato

- **F1** Cinque indicatori principali: viveri, beni artigianali, tesoreria, consenso, tensione sociale (`INDICATORS` in `model.js`). Il fabbisogno del turno sta dentro viveri e beni; la domanda esterna è una nota neutra separata (nessuna carenza). Merci di scambio, debito, prezzi, popolazione attiva, conoscenze, regimi, piano del lavoro e cantiere stanno nel pannello apribile "Dettagli", ciascun indicatore secondario con la sua spiegazione. L'introduzione spiega i cinque principali.
- **F2** Colonna sinistra (situazione, tono minore): testata compatta, obiettivo con premio in un solo blocco, indicatori, raccolto atteso, esito del turno precedente (anche dopo una ricarica, dalla cronologia), Dettagli, mappa dei settori. Colonna destra: passi numerati, uno solo aperto (`activeStep`); i passi chiusi diventano una riga con "Cambia". Senza dilemma il passo della decisione non compare e non consuma un numero (i passi sono due, 1 e 2). Su mobile gli ordini precedono la mappa. Il tutorial sta dentro il passo attivo (suggerimento ocra, saltabile). Tolti: striscia dei passi, contatori doppi, riquadro scuro del suggerimento, contorno tratteggiato. Il focus passa al titolo del nuovo passo quando cambia nello stesso turno.
- **F3** Con un ordine i numeri grandi mostrano la stima (somma di `previewOrder`, etichetta "Stima"), con due l'anteprima esatta (`preview`, etichetta "Anteprima"); una coppia non valida resta sulla stima. Il conto degli ordini sta nella barra di conferma, il cui pulsante dice cosa manca ("Prima rispondi alla decisione", "Scegli 2 ordini", "Scegli ancora 1 ordine"). Gli ordini incompatibili riportano "Non combinabile con: <ordine>".
- **F4** Schermata di resoconto dopo la conferma: ordini dati, cinque indicatori prima e dopo con variazione (dopo include l'eventuale premio di capitolo), fabbisogni coperti con la vendita esterna come riga neutra, al massimo cinque cause (carenze, debito non pagato, consenso, edifici, deperimento, popolazione, regimi cambiati), allarme, mappa aggiornata, pulsante "Vai al turno n", "Continua: inizia un nuovo capitolo" o "Vedi com'è finita". L'esito dell'obiettivo compare solo all'ultimo turno del livello. La regione `#live` annuncia il riepilogo.
- **F5** Prologo in quattro schermate: ruolo del giocatore e limiti; un ordine d'esempio con effetti e numeri prima e dopo, calcolati dal motore sul primo turno; i cinque indicatori e la regola dei fabbisogni; durata (20 turni, sei capitoli, 1355-1590), crollo dopo tre turni di stress consecutivi e finale qualitativo. Guida del primo turno riscritta (quattro passi, saltabile).
- **F6** Un colore, un significato: selezione = inchiostro con spunta; verde e rosso solo per gli effetti (segno + o − sempre presente); rosso pieno solo per la conferma attiva; ocra per la guida; grigio per il disattivato. Il blu non ha più usi; l'allarme non è più a fondo pieno. Contrasto AA, bersagli da 44 px, focus, `#live`, un solo `h1`, RTL e zoom: invariati e verificati dagli stessi test.
- **F7** Testi rivisti (IT e AR, parità verificata da `validateDictionaries`): notizie con contesto europeo, città immaginaria e casi documentati distinti con etichette fisse; significato e compromesso degli ordini; cause che spiegano la conseguenza (carenza, consenso, tensione); "viveri" al posto di "cibo"; chiavi non usate rimosse (ora un test le vieta). I testi arabi restano **bozza da far rivedere**.
- **F8** Non portati: area docenti, Supabase, QR, classi, `classroom.js`, backend.

## Chiavi di testo

Aggiunte (IT e AR): `need.*`, `outlook.external`, `flow.label`, `step.*`, `goal.label`, `filter.*`, `details.more`, `work.construction`, `plan.persist`, `prev.*`, `confirm.need.*`, `reason.regime`, `metrics.estimate`, `metrics.preview` (nuovo significato), `report.*`, `demo.*`, `prologue.3.*`. Riscritte: `prologue.0-2`, `guide.0-3`, `intro.indicators`, `objective.*` (senza prefisso "Obiettivo:"), `objective.prize`, `order.disabled.conflict` (ora con `{name}`), `news.0-19`, circa venti `action.*.hint`, `dilemma.credit`, `reason.food`, `reason.goods`, `resource.food`. Rimosse: `outlook.title`, `outlook.need`, `outlook.demand`, `bar.empty|one|ready|dilemma`, `reason.sold|unsold`, `happened.*`, `plan.current`, `dilemma.choose`, `project.*.hint` e le chiavi ereditate mai usate (`shortage`, `language`, `opening`, `closing`, `in`, `out`, `ledger`, `resource`, `debrief`, `tutorial`, `lastTurn`, `effects.label`, `workRequested`, `gap.*`, `reason.project`, `home.link`, `objective.reward`).

## Test eseguiti

- `npm test`: 100 test, tutti superati (suite di Guerra intatta). Nuovi in `tests/modernita-model.test.js`: cinque indicatori e fabbisogno dentro, un solo passo aperto, etichetta del pulsante, ordine incompatibile con il suo blocco, cause con regimi cambiati e senza vendita esterna, esito precedente dopo ricarica, stima e anteprima, resoconto su partite complete, chiavi letterali usate dall'interfaccia, nessuna chiave inutilizzata, nessuna emoji, arabo senza testo latino, costi ed entrate nei testi uguali ai parametri del motore.
- `npm run test:browser` (Chromium): partita completa fino al finale a 390x844 e 360x800 (IT), 390x844 (AR) e 1280x800, con resoconto a ogni turno e controllo di overflow; un solo passo aperto; passaggio decisione, ordini, conferma; etichetta del pulsante; stima poi anteprima; ordini incompatibili spiegati; resoconto con cinque righe, due fabbisogni, riga neutra della vendita esterna e al più cinque cause; esito dell'obiettivo assente nei turni intermedi; prologo con esempio; Dettagli con cinque indicatori; nessun overflow a 360, 390, 768 e 1280 in italiano e in arabo (home, prologo, turno, anteprima, resoconto, turno senza dilemma, Dettagli aperti); contrasto AA, bersagli 44 px, un solo `h1`, regione `#live` persistente, focus, zoom 200%, `prefers-reduced-motion`; console senza errori e nessuna richiesta esterna.
- Screenshot (Chromium, 390x844 IT e AR, 1280x800 IT) letti per giudicare la gerarchia del turno: a sinistra la situazione in tono minore, a destra un solo passo aperto con il pulsante di conferma rosso come unico rosso pieno.

## Che cosa non è stato eseguito

- WebKit (non installato) e dispositivi reali; screen reader (NVDA, VoiceOver, TalkBack): l'annuncio di `#live` è verificato solo come struttura DOM.
- Playtest con persone: la chiarezza del turno in tre passi, del resoconto e del prologo va verificata con studenti e docenti.
- Revisione dell'arabo da parte di una persona competente; revisione storica dei testi (date, casi documentati, formulazioni sullo sfruttamento) da parte di un docente.
- Nuove misure di bilanciamento: il motore non è cambiato.

## Richieste per il motore (non applicate: `economy.js` e `campaign.js` non si toccano)

- `previewOrder` restituisce solo sei grandezze (viveri, beni, merci di scambio, tesoreria, consenso, tensione): la stima del primo ordine non può mostrare debito, prezzi, popolazione o conoscenze. Un'estensione servirebbe a mostrarli nei Dettagli.
- `advance` non restituisce l'esito del turno: l'interfaccia chiama `preview` e poi `advance` con gli stessi argomenti. Un valore di ritorno unico eviterebbe il doppio calcolo.
- Il premio di capitolo (+3 consenso) è applicato in `advance` ma non compare tra le cause: la vista lo ricava dal confronto prima e dopo.
- Il piano del lavoro scelto dall'opzione `workshops` del dilemma del credito non è leggibile da `workPlanOf` (la vista mostra il piano degli ordini, non quello della decisione).
- `balanced` non appartiene a nessun settore in `sectors`: la vista lo aggiunge a campi, botteghe e commercio.
- Nessun id o chiave del motore è stato cambiato.

## Limiti noti

- Su mobile la situazione occupa circa metà della prima schermata prima del passo aperto; la mappa dei settori (filtro degli ordini) sta sotto gli ordini e si raggiunge scorrendo; dal passo degli ordini il filtro si può impostare anche dal pulsante dei gruppi sociali e si toglie con "Mostra tutti".
- Le schede degli ordini restano alte (fino a quattro righe di effetti a 360 px).
- Il testo arabo non è stato letto da una persona e i caratteri di sistema variano per piattaforma.
- La mappa dei settori disegnata a mano è stata sostituita in parte G da una scena illustrata sopra i cinque pulsanti (vedi sotto).

## Parte G (illustrazioni)

Verificato dalla suite automatica e dal test browser (Chromium); nessuna revisione umana.

- Fatto: import del kit LAIKA, tema `modernita`, tre varianti di figura e quattro voci nuove (bozza), 6 schede di settore e 16 piastre (home, prologo, capitoli, finali), IT e AR, integrate in `board.js` e nelle schermate di racconto, resoconto e finale.
- `npm test`: nuovo `tests/modernita-scenes.test.js` (stati di `sceneState`, validità di ogni scheda in ogni condizione di edificio, simboli ammessi e nel catalogo, nessun SVG nei JS del gioco, chiavi IT/AR, niente emoji). Il test trovò due errori veri, corretti: id duplicato della foschia e sequenza del torchio su un edificio in cantiere.
- `npm run test:browser`: scena in home, turno, resoconto e finale; cambio di stato e di settore; nessun rimontaggio a una nuova resa dell'app; nessun overflow a 360/390/768/1280 in IT e AR; console pulita; nessuna richiesta esterna; movimento ridotto; caricamento fallito (resta la didascalia) e lento; composizione sotto 150 ms (massimo misurato 30 ms, mediana 10 ms; il primo caricamento del kit è a parte).
- Non verificato: WebKit e dispositivi reali, prestazioni su telefoni lenti, screen reader (l'`aria-label` e la didascalia sono controllati solo come DOM), giudizio storico e grafico di un docente, arabo letto da una persona.
- Limiti: simboli riusati anacronistici o russi (`ambiente-panetteria`, `luogo-tenuta`, `corte-residenza-legno`, cartello in cirillico di `oggetto-cassa`), una "folla" di quattro figure che si sovrappongono e ne mostra due, foschia a bande rettangolari, rovina ottenuta con scheletro di legno più foschia.
- Richieste al motore: nessuna modifica; `scenes.js` legge solo `stocks.food`, `stocks.goods`, `pressure`, `tension`, `consent`, `projects` e il turno corrente. Un campo "stagione" o "ultimo evento" nello stato permetterebbe scene più mirate.

## Parte H (area docenti, classi e backend copiati dal gemello)

Esito dichiarabile: **verificato dalla suite automatica, dal test SQL locale e dal test browser con backend simulato**. Nessuna migrazione è stata applicata a un database reale, nessuna richiesta è stata fatta a Supabase, nessun account reale è stato usato, nessuna persona ha provato l'area docenti. Il backend non è approvato: vale `docs/AUDIT-BACKEND-MODERNITA.md` (checklist).

Sorgente: `guerra-3info` in sola lettura (aggiornato poi a b723f36: vedi «Ricomincia in modalità classe»). La copia locale era già a 5bff7c9 (due commit dopo 079ba8f: classe che non resta in memoria, link personale accanto al QR); i file portati sono quelli di quella versione.

### Che cosa è stato portato e adattato

- **H1** `config.js` (valori vuoti), `classroom.js` (RPC `modernita_student` e `modernita_teacher`, `p_game:'modernita'`, memoria `modernita:identity:<codice>`, `sync` con turno, stato, consenso e tensione, modalità locale senza richieste), link «Area docenti» in testata e riquadro nella home (nascosti con `?classe=`), schermata «Entra nella classe» con codice, chiave del QR (`&codice=`, `&chiave=`), errori leggibili (classe piena, chiusa, scaduta, ingressi sospesi, codice già usato, link non valido, database non configurato), salvataggio con il codice classe (`modernita.v1:classe:<codice>`), sincronizzazione dopo ogni turno con avviso non bloccante, seme della classe, «Ricomincia» in classe (dal 9 dicembre 2026, vedi sotto). IT e AR con parità.
- **H2** `teacher.js`, `docente.html` (italiano), `qrcode.js` (identico al gemello, byte per byte; intestazione MIT di Kazuhiko Arase intatta, verificata da un test), CSS (accesso, classi, studenti, schede QR, `@media print`), pagina «Database non configurato» con `config.js` vuoto. CSV con codice, turno, stato, consenso, tensione e link.
- **H3** `supabase/modernita-*.sql`, `tests/sql/modernita-roster.sql` e `modernita-shared-teachers.sql`, `scripts/test-sql-modernita.sh`, `docs/BACKEND-MODERNITA.md`, `docs/AUDIT-BACKEND-MODERNITA.md`.
- **H4** test browser, documenti, confronto del layout.

### Differenze di meccanica e di flusso trovate nel gemello (HEAD 5bff7c9)

Controllati: ripresa dopo ricarica, replay del log dei comandi, limite di 20 comandi nel salvataggio, comportamento a collasso, esito del capitolo, tutorial saltabile. Modernità li aveva già tutti (`restore` di `model.js` con lo stesso limite; `advance` e `current` con `collapsed` identici; esito del capitolo nel resoconto; tutorial saltabile). Differenze portate: la chiave di salvataggio per classe, la risincronizzazione quando la partita locale è più avanti del server. Nessuna differenza richiede modifiche a `economy.js` o `campaign.js`.

Nel gemello il progresso inviato ha `score` sempre 0 e il CSV non mostra gli indicatori: in Modernità il server riceve consenso e tensione (interi 0-100) per la tabella e il CSV del docente.

### Test eseguiti

- `npm test` (Node 22): suite completa verde, con i nuovi `tests/modernita-classroom.test.js` (modalità locale senza nessuna chiamata a `fetch`; configurazione fittizia: percorsi `/rest/v1/rpc/modernita_student|teacher`, intestazioni, corpo, chiave del QR, errori; semi da 0 a 4294967295; licenza e funzionamento di `qrcode.js`; CSV), `tests/modernita-backend.test.js` (prefisso `modernita_`, privilegi, nessun indirizzo personale, accordo fra client e SQL) e `tests/modernita-secrets.test.js` (scansione di tutti i file tranne `.git` e `node_modules`: nessun identificativo di progetto o prefisso di chiave pubblicabile di Guerra, nessuna chiave privata, JWT, token o URL con password; `config.js` vuoto). Il test «nessuna chiave inutilizzata» è rispettato (le chiavi di ingresso in classe sono elencate in `textKeys`).
- `bash scripts/test-sql-modernita.sh` (PostgreSQL 16 locale con stub): creazione, codice duplicato, limiti, studenti con chiave uuid v4, duplicati, tutto o niente, classe piena, proroga, isolamento fra docenti, utente non abilitato, anonimo senza accesso, iscrizioni sospese, codice errato, progresso e limiti, fine partita, classe chiusa e scaduta, eliminazione a cascata, limite di classi, pulizia, privilegi di `anon` e `authenticated`, idempotenza delle migrazioni, tabella dei docenti condivisa e non toccata.
- `npm run test:browser` (Chromium): in modalità locale link e riquadro docenti (IT/AR, contrasto, bersagli, nessun overflow a 360 px), pagina docenti senza database, nessuna richiesta con `?classe=`; con backend simulato accesso docente, classe con 12 codici, schede QR, link personale e «copia tutti», stampa, aggiunta, progresso con turno, consenso e tensione nella tabella, classe che resta dopo la ricarica, avviso di database da aggiornare, uscita; studente con QR (codice precompilato e non modificabile, chiave tolta dall'indirizzo, aggiornamento dopo il turno, errore di rete non bloccante, ricarica e ripresa, «Ricomincia» attivo con errore di rete e nuova revisione; errori di ingresso in italiano e in arabo; tutte le chiamate solo verso l'indirizzo fittizio e a percorsi `modernita_*`.

### Ricomincia in modalità classe (aggiornamento dal gemello, f9a755a e b723f36)

Difetto del gemello corretto nel gemello (9 dicembre 2026): con `?classe=` il pulsante «Ricomincia» era visibile ma non faceva nulla perché il server accetta solo progressi crescenti. In Modernità lo stesso difetto era aggirato nascondendo il pulsante in classe; ora è attivo.

- Nuova migrazione `supabase/modernita-classroom-restart.sql` (da applicare dopo il roster; **non applicata a nessun database**): colonne `restarts`, `best_cycle`, `finished`, `modernita_rows` con `restarts`, `bestCycle`, `finished`, operazione studente `restart` (turno a 0, indicatori azzerati, revisione +1, partite precedenti conservate).
- Le migrazioni si riapplicano ora in qualunque ordine senza perdere funzioni (la fragilità «se si riapplica `classroom.sql` va riapplicato il roster» è risolta: `classroom.sql` crea le funzioni solo se mancano). Ordine e motivi in `docs/BACKEND-MODERNITA.md` §3.
- Client: `classroom.js` con `restart` e `sync` a revisione separata dal turno; `app.js` con la base della revisione nel salvataggio (`modernita.v1:classe:<codice>`, campo `base`), risincronizzazione all'ingresso (server più avanti: la base diventa la sua revisione; dispositivo più avanti: invio del progresso), «Ricomincia» attivo in classe con errore leggibile `restartError` (IT e AR) se la rete non risponde; a classe chiusa, scaduta o non trovata si ricomincia solo sul dispositivo, con il seme della classe.
- Area docenti: per chi ha ricominciato compare «Ricominciata N volte · turno massimo X/20 · partite finite: Y»; il conteggio dei finiti include le partite precedenti; il CSV ha le colonne `ripartenze`, `turno massimo`, `partite finite` dopo consenso e tensione. Un database senza la migrazione restituisce `invalid-operation` e il gioco mostra `restartError`.
- Test: `tests/sql/modernita-restart.sql` (PostgreSQL 16 locale: progressi esistenti intatti, restart, salvataggi vecchi rifiutati, estraneo, classe chiusa o scaduta, limiti, privilegi, riapplicazione in ordini diversi), `tests/modernita-classroom.test.js` (restart con `fetch` simulato, revisione crescente), `tests/modernita-backend.test.js` (quattro migrazioni, creazione protetta), `tests/browser/modernita-browser.mjs` (errore di rete con avviso e partita conservata, restart, progresso con la nuova revisione, secondo dispositivo che si risincronizza, vista docente e CSV; appunti letti solo in Chromium come nel gemello b723f36). Verificato dalla suite automatica, dal test SQL locale e dal test browser con backend simulato; non provato sul database reale.
- Il seed della nuova partita in classe è quello della classe (come nel gemello); fuori classe resta `newSeed()`.

### Che cosa non è stato eseguito

Database Supabase reale e account reali; WebKit e dispositivi; scansione dei QR con una fotocamera (i QR sono generati, non letti); stampa su carta; screen reader; prova con docenti e studenti; revisione dell'arabo dei nuovi testi (bozza); revisione legale dell'informativa.

### Font

I font del gemello (Barlow Condensed, Literata, IBM Plex Sans Arabic) **non sono stati copiati**. Il loro `README.md` dichiara la licenza SIL OFL 1.1 ma ammette che i testi di licenza non sono stati scaricati con i font: la condizione del progetto (licenza documentata e portata con i file) non è soddisfatta, e l'OFL richiede che il testo accompagni i file. Modernità resta con i caratteri di sistema (nessuna richiesta esterna). Se in futuro si vorranno i font: scaricare da fonte ufficiale i file con il testo OFL e il copyright di ogni famiglia, metterli in `games/modernita/fonts/` con un `README.md`, e rieseguire i test di contrasto e di overflow.

### Layout

Confrontato `style.css` del gemello con quello di Modernità: portati l'intestazione con link docenti, il riquadro docenti, l'ingresso in classe, la pagina docenti, le schede QR e `@media print`; mantenuti i colori, il focus e le correzioni AA di Modernità. I bersagli dei pulsanti e dei link della pagina docenti sono a 44 px (nel gemello 36 px).

### Richieste al motore (non applicate)

Nessuna nuova. Per il docente servirebbe che `advance` restituisse un riepilogo del turno (già richiesto) e un'uscita pura `snapshot` con consenso e tensione per l'invio; oggi si leggono da `s.economy`.

### Limiti noti

Il progresso inviato è dichiarato dal dispositivo dello studente (vedi audit). Il link personale è una credenziale. Le classi scadute non si cancellano da sole: la pulizia va pianificata dal titolare. Non è stato aggiunto nessun flusso di lavoro CI: nel gemello eseguono `npm test` e il test browser con WebKit, ma qui `playwright` non è tra le dipendenze del `package.json`.
