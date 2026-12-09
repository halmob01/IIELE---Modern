# Collaudo Modernità, parte F (regole e turno)

Stato: verificato dalla suite automatica (`npm test`, 100 test) e dal test browser (`npm run test:browser`, Chromium). Nessuna prova umana, nessuna dichiarazione di giocabilità o approvazione. Base: branch `claude/nifty-gates-oheyb9`; fonti di riferimento in sola lettura: `guerra-3info` @ 079ba8f (commit dd662d8, 57004a2, 3b7d6f5, `docs/COLLAUDO.md`, `docs/MICRONARRATIVA.md`).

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
