# Progetto v2: regole corrette di Guerra totale e illustrazioni dal kit LAIKA

Stato: progetto. Integra [PROGETTO-INTERFACCIA-MODERNITA.md](PROGETTO-INTERFACCIA-MODERNITA.md) (prevale in caso di contrasto, salvo i vincoli §0 di quel documento, che restano). Fonti, in sola lettura, clonabili da `https://github.com/halmob01/<nome>`:

- `guerra-3info` @ 079ba8f (dopo la baseline RC6 f41864d): commit dd662d8, 57004a2, 3b7d6f5, e `docs/COLLAUDO.md`, `docs/MICRONARRATIVA.md`, `docs/DIREZIONE-ARTISTICA.md`, `games/guerra-totale/{app.js,board.js,scenes.js,style.css}` e i dizionari aggiornati.
- `laika` (ramo principale): `bottega/`, `src/visual/`, `docs/CREARE-UN-GIOCO.md`, `docs/MOTION.md`, `docs/SVG-AUTHORING.md`, `docs/RIG-AUTHORING.md`, `bottega/CONTRATTO-KIT.md`.
- `sito-feudo` (un solo `index.html`, Canvas 2D): solo come fonte di forme per castello, chiesa, campo, casa, torre (`drawCastle`, `drawChurch`, `drawField`, `drawHouse`, `drawTower`, `drawVilla`). Non si importa il gioco, né la classifica, né il contatore visite.

Due blocchi: **F** (regole e turno) e **G** (illustrazioni). Si eseguono in quest'ordine, da agenti diversi, perché toccano gli stessi file.

---

## Parte F - Regole corrette di Guerra totale, riformulate per Modernità

Leggi i commit citati e il loro codice, poi applica a Modernità le regole seguenti. Dove il motore di Modernità lo impone (dilemma a tre opzioni, nessuna carenza da vendita esterna, regimi persistenti) adatta senza copiare alla lettera. Nessuna modifica a `economy.js` e `campaign.js` salvo ciò che la F7 permette.

### F1. Cinque indicatori principali
Guerra: "cinque indicatori principali vincolanti, nessun altro". In Modernità i principali diventano **viveri, beni artigianali, tesoreria, consenso, tensione sociale**. Merci di scambio, debito, prezzi, popolazione attiva, conoscenze e regimi passano nel pannello "Dettagli" (apribile), non scompaiono. Il fabbisogno del turno sta **dentro** l'indicatore (viveri: "x / fabbisogno", beni idem); la domanda esterna è una nota separata e neutra, perché non genera carenze. L'introduzione spiega i cinque principali; i secondari si spiegano nel pannello Dettagli. Aggiorna `INDICATORS`, il view model e i test.

### F2. Turno in tre passi numerati
Colonna sinistra: la **situazione** in tono minore (testata compatta, obiettivo con premio in un solo blocco, indicatori con fabbisogno, raccolto atteso, esito del turno precedente, scena). Colonna destra: l'**azione** in tre passi, **uno solo aperto alla volta**: 1 decisione (se c'è il dilemma; altrimenti il passo è saltato e non numerato), 2 due ordini, 3 controllo e conferma. I passi chiusi diventano una riga di riepilogo con "Cambia". Piano della manodopera e cantiere vanno in "Dettagli". Su mobile gli ordini vengono prima della scena. Il tutorial sta dentro il passo attivo. Tolti i segnali ripetuti (striscia dei passi, contatori doppi, riquadri scuri).

### F3. Numeri vivi
Appena scelto il **primo** ordine i numeri grandi mostrano una stima (somma degli effetti dei singoli ordini, `previewOrder`), etichettata "stima"; con due ordini passa all'anteprima esatta (`preview`), etichettata "anteprima". Il conto degli ordini sta nella barra di conferma. Il pulsante di conferma dice cosa manca ("Prima rispondi alla decisione", "Scegli ancora 1 ordine"). Gli ordini incompatibili sono spiegati nella scheda ("Non combinabile con: ..."), non solo disabilitati.

### F4. Resoconto dopo ogni turno
Dopo la conferma, una schermata dedicata: ordini dati, i cinque indicatori prima e dopo con variazione, fabbisogni coperti (viveri, beni; vendita esterna come riga neutra), cause (max 5: carenze, debito non pagato, consenso, edifici, deperimento, popolazione, regimi cambiati), allarme, scena aggiornata, pulsante "Turno successivo" o "Capitolo". L'esito dell'obiettivo compare solo all'ultimo turno del livello. Il live region persistente `#live` annuncia il riepilogo.

### F5. Prologo e primo turno riscritti
Il prologo in tre o quattro schermate: ruolo del giocatore (chi decide e con quali limiti), **un esempio concreto di ordine** con effetti e risultato letti sull'interfaccia, i cinque indicatori e la regola dei fabbisogni (coprirli è ciò che regge la città), durata (20 turni, sei capitoli, 1355-1590), crollo (tre turni di stress consecutivi) e finale qualitativo. La guida del primo turno è riscritta di conseguenza e resta saltabile.

### F6. Colori con un solo significato
Selezione = inchiostro con spunta; verde e rosso solo per gli effetti (segno +/- sempre presente); rosso pieno solo per la conferma attiva; ocra per la guida; grigio per il disattivato. Mantieni le correzioni di contrasto già fatte (AA). Aggiorna i test di contrasto.

### F7. Testi riformulati e micronarrazione
Rivedi tutti i testi dell'interfaccia (IT e AR, parità) secondo `docs/MICRONARRATIVA.md` di Guerra: nessun personaggio, contesto storico, cambiamento delle regole, significato e compromessi di ogni ordine, feedback causale. Distingui sempre contesto europeo, città immaginaria e casi documentati. I testi arabi restano bozza da far rivedere. Se un id o una chiave del motore va cambiato, non farlo: annota la richiesta in `docs/COLLAUDO-MODERNITA.md`.

### F8. Fuori ambito in questo giro
Area docenti, Supabase, QR, classi e `classroom.js`: non si portano (restano la fase E, dopo l'audit). Niente backend.

### F9. Collaudo
Crea `docs/COLLAUDO-MODERNITA.md` con lo stesso stile di `COLLAUDO.md` di Guerra: cosa è stato analizzato, cosa è stato modificato, test eseguiti (`npm test`, `npm run test:browser`), cosa **non** è stato eseguito (WebKit, dispositivi reali, playtest con persone, revisione dell'arabo, revisione storica). Aggiorna i test browser: un solo passo aperto, passaggio decisione-ordini-conferma, etichetta del pulsante, stima poi anteprima, resoconto con cinque righe e causali, prologo con esempio, nessun overflow a 360, 390, 768, 1280 e in arabo.

---

## Parte G - Illustrazioni con il kit LAIKA

### G0. Fatti verificati sul kit (da tenere presenti)
- Il kit (`bottega/` disegni neutri + `src/visual/` regia) è motore e disegni separati: si scrivono **schede scena JSON**, non SVG a mano. È il modo previsto da `AGENTS.md` di Guerra: "scene JSON con catalogo esistente, niente SVG disegnato a mano".
- Il catalogo (`bottega/catalogo.json`) ha 141 voci, quasi tutte del XIX-XX secolo russo. **Non c'è** quasi nulla per il 1350-1600. Voci usabili come archetipi generici: `campagna-orto-cantiere/finito`, `campagna-stalla-*`, `campagna-bosco-*`, `campagna-mucca`, `campagna-cavallo`, `campagna-sacchi`, `campagna-granaio`, `campagna-carro`, `campagna-banco-fiera`, `ambiente-rurale`, `luogo-pianura`, `luogo-betulle`, `suolo`, `atmo-*`, `oggetto-cassa`, `oggetto-bastone`, `oggetto-martello`, `oggetto-tamburo`, `infra-lampione` (da non usare: anacronistico). `campagna-sokha` è un aratro russo: da non usare. **Non usare** voci di architettura novecentesca, mezzi a motore, uniformi, bandiere, simboli politici o imperiali, né voci in stato `archivio`.
- Le figure articolate hanno varianti di abiti del Novecento (`cappotto`, `cappello`, `scialle`, `zaino`, `borsa`). Per il 1350-1600 servono varianti nuove.
- Il catalogo dichiara: "Autore e licenza di ridistribuzione da confermare prima della pubblicazione". Il progetto è del titolare dei repository e l'uso è richiesto da lui, ma il dubbio va **registrato** in `docs/RIUSO.md` come punto aperto prima di qualunque pubblicazione.

### G1. Importazione del kit
Copia da `laika` (non modificare l'originale, non duplicare la logica) in Modernità, con la stessa struttura di cartelle che usa Guerra: `bottega/` (senza `generati/` se non serve, senza `esempi/` non pertinenti, senza `prototypes/`), `src/visual/` e ciò che serve a farli girare (`src/core` solo se richiesto dalle importazioni; controlla). Registra in `docs/RIUSO.md`: commit sorgente, file importati, modifiche. Confronta con la copia in `guerra-3info` e usa quella del ramo principale di `laika`, salvo regressioni. Porta con te i test della bottega pertinenti. `npm test` deve restare verde e passare in tempi accettabili.

### G2. Tema e figure del periodo
- `bottega/temi.json`: aggiungi il tema `modernita` con i token coerenti con `games/modernita/style.css` (carta, inchiostro, accento terracotta, ocra, blu, tetti, cielo, verde dei campi), senza toccare gli altri temi.
- `bottega/figura/pose.js`: aggiungi il **minimo** di varianti di abiti 1350-1600 generiche (indicativamente 4: tunica, grembiule, cappuccio, mantello; di meno se alcune delle varianti esistenti, come `nessuna` o `donna`, sono gia' accettabili: verifica e documenta) e verifica che le pose esistenti funzionino con esse. Niente armi, niente simboli religiosi o politici, niente scene di violenza.

### G3. Riuso prima, creazione al minimo (decisione del titolare)
Principio: **usa le voci esistenti più simili o adattabili e crea il minimo indispensabile.** Procedura obbligatoria:

1. **Audit.** Apri `bottega/galleria.html` con il motore reale (Chromium, schermate nello scratchpad, da leggere) e per ogni elemento necessario (campi, magazzino, bottega, mercato, molo, scuola, stampa, ospedale, banco, uffici, chiesa/campanile, case, piazza) scegli la voce del catalogo più vicina. Candidati da valutare, non da dare per buoni: `campagna-orto-finito`, `campagna-granaio`, `campagna-sacchi`, `campagna-carro`, `campagna-banco-fiera`, `campagna-mucca`, `campagna-cavallo`, `campagna-stalla-finita`, `ambiente-rurale`, `luogo-pianura`, `luogo-isbe` (case di legno), `luogo-chiesa`, `luogo-riva`, `luogo-folla`, `ambiente-strada`, `ambiente-piazza`, `ambiente-panetteria` (bottega), `ambiente-ufficio`, `ambiente-sala`, `mir-registro` (registro), `citta-lettera`, `oggetto-cassa`, `oggetto-giornale`, `oggetto-martello`, `oggetto-volantini` (solo se leggibile come stampa), `atmo-*`, `suolo`. Le voci che portano un segno del Novecento o della Russia (cartelli politici, bandiere, uniformi, mezzi a motore, architettura del secondo Novecento, aratro russo) restano escluse.
2. **Adattamento senza disegnare**: scala, riposizionamento, composizione, tema colore `modernita`, assenza di oggetti anacronistici nella scena, varianti di abiti delle figure (G2). Un'ambientazione si ottiene componendo più voci, non creandone di nuove.
3. **Tabella delle scelte** in `docs/ILLUSTRAZIONI-MODERNITA.md`: per ogni elemento di gioco, voce usata, epoca dichiarata nel catalogo, perché è accettabile per il 1350-1600 e quali limiti ha. Dove una voce è accettabile solo come "archetipo generico" scrivilo.
4. **Creazione solo se manca un sostituto accettabile.** Tetto: **al massimo 6 voci nuove**, tutte in un unico kit `prototypes/kit-modernita-minimo/` (un file HTML autonomo) secondo `bottega/CONTRATTO-KIT.md` (funzioni pure, palette in `const C`, catalogo in `const ITEMS`, elementi SVG ammessi, appoggio a terra, parti animabili con `id` e `data-pivot`, deterministico, commento di epoca e luogo con "archetipo generico"). Le candidate più probabili, da confermare con l'audit: `nave_a_vela` (porto, livello IV), `tipografia_torchio` (stampa, livello III), `campanile` o `chiesa_generica` se `luogo-chiesa` risulta troppo russo, `mura_porta` o case in muratura se le isbe non bastano, `edificio_in_rovina` come stato (valuta prima se si ottiene con le voci esistenti e l'atmosfera). Per ogni voce nuova scrivi nella tabella perché nessuna voce esistente andava bene. Forme di castello, chiesa, campo e casa da `sito-feudo` solo come riferimento geometrico, riscritte secondo il contratto.
5. Importa il kit con le procedure della bottega, registra le voci in catalogo (`modernita-<id>`, stato `bozza`), `npm test`.

Vincoli storici invariati: nessuna insegna, stemma o bandiera inventata, nessuna scena di conquista, tratta, persecuzione o violenza; le reti oceaniche si illustrano con navi, porti e merci.

### G4. Schede scena
In `games/modernita/scenes/*.json` (o in un unico `scenes.js` come in Guerra, a tua scelta dopo aver letto `games/guerra-totale/scenes.js` di `guerra-3info`), definisci schede scena per: i cinque settori (campi, botteghe, commercio, conoscenze, città) ognuna con 2-3 stati collegati allo stato di gioco (ad esempio campi: raccolto buono, scarsità con coda al magazzino; botteghe: pieno lavoro, mercato dei beni scarso, tensione con folla ferma; commercio: banchi, molo con nave; conoscenze: aula/torchio attivi; città: uffici, ospedale, ricovero nel caso di epidemia); le piastre del prologo e dei sei capitoli (una per livello, d'epoca: ripresa dopo la peste, città e manifatture, credito e stampa, reti marittime, riforma e circolazione dei testi, fiscalità e uffici). Funzione `sceneState(state)` pura e testata. Gli edifici costruiti compaiono nella scena del loro settore (stato `condition`: nuovo, usurato, rovina). Le didascalie (`etichetta`, `didascalia`) sono in IT e AR dai dizionari. Rispetta `docs/DIREZIONE-ARTISTICA.md` e `docs/MOTION.md`: movimento ridotto, pausa, replay, un solo orologio.

### G5. Integrazione nell'interfaccia
- `board.js`: la mappa dei settori resta un **controllo accessibile di pulsanti reali**; la scena del kit è l'illustrazione del settore attivo (o "tutti": panorama della città) sopra o accanto ai pulsanti, con `role="img"` e `aria-label` dal dizionario. Il vecchio SVG disegnato a mano viene rimosso; se resta una forma di fallback, deve essere una scheda scena anch'essa.
- Caricamento lento e a prova di errore: se una scena non si carica, l'interfaccia resta pienamente utilizzabile e mostra la didascalia testuale (come `data-error` in RC6).
- Prestazioni: nessuna richiesta di rete esterna, scena composta sotto 150 ms a 360 px su Chromium, nessun overflow, `prefers-reduced-motion` rispettato dal motore.
- Prologo, capitoli, resoconto e finale usano le piastre del kit.

### G6. Test
- Node: ogni scheda scena passa `validateStage`/il compilatore; ogni simbolo usato esiste nel catalogo, non è in stato `archivio` né `da-fare`, ed è nell'elenco consentito del periodo (nessuna voce con epoca "XX secolo" tranne gli archetipi dichiarati); `sceneState` è deterministica e copre tutti gli stati; nessun `<svg`, `<path` o `createElementNS` scritto a mano in `games/modernita/*.js`; tutte le didascalie hanno chiavi IT/AR; nessuna emoji.
- Browser (Playwright, Chromium): la scena compare in home, turno, resoconto e finale; il cambio di stato (scarsità, edificio costruito) cambia la scena; il settore selezionato cambia la scena; nessun overflow a 360, 390, 768, 1280 in IT e AR; console pulita; nessuna richiesta esterna; tempo di composizione entro il budget; screenshot IT e AR mobile e desktop nello scratchpad, **letti** e giudicati.
- Se un test della bottega originale fallisce nella copia per ragioni di percorso, adatta il percorso, non il test.

### G7. Documenti
Aggiorna `docs/RIUSO.md` (provenienza di bottega, `src/visual`, kit nuovo, riferimento a `sito-feudo` come ispirazione geometrica, licenza da confermare), `README.md` e `docs/COLLAUDO-MODERNITA.md` (G: cosa verificato, cosa no). Stato dichiarabile: "verificato dalla suite automatica e dal test browser"; mai "giocabile" o "approvato". Il kit nuovo è `bozza`: richiede revisione storica e grafica di un docente.

---

## Fasi

**F** (un agente): F1-F9 in quattro commit ("Modernità v2: indicatori e turno in tre passi", "... resoconto, stime e prologo", "... testi riformulati", "... collaudo e test browser"). Test verdi a ogni commit tranne le chiavi di testo, che arrivano insieme alla funzione.
**G** (un secondo agente, dopo F): G1 importazione; G2 tema e figure; G3 audit, riuso e al massimo 6 voci nuove; G4-G5 scene e integrazione; G6-G7 test e documenti; un commit per fase.

Vincoli comuni: non modificare `src/economy`, `src/i18n`, `games/guerra-totale/`, `references/`, `tests/guerra-*`, gli script `*-guerra.*`; non modificare `economy.js` e `campaign.js` di Modernità; nessuna emoji; nessun backend; nessuna chiamata di rete a runtime; niente `Math.random`; niente dichiarazioni di giocabilità o approvazione.
