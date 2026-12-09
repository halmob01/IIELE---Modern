# Progetto dell'interfaccia `games/modernita` (fase D)

Stato: progetto. Base: branch `claude/nifty-gates-oheyb9`, motore e campagna di Modernità già implementati (fasi A-C di [PROGETTO-PACK-MODERNITA.md](PROGETTO-PACK-MODERNITA.md)). Riferimento di porting: `references/rc6/games/guerra-totale/{app.js,index.html}` e `references/rc6/tests/guerra-browser.mjs`. Leggi prima quei file e `games/modernita/campaign.js`.

Destinatario: agente implementatore. Fasi D1-D4 in ordine; ogni fase termina con `npm test` verde e un commit.

## 0. Vincoli

1. Non modificare `src/`, `games/guerra-totale/`, `references/`, `tests/guerra-*`, `scripts/*-guerra.*`, né `games/modernita/{economy,campaign}.js`. Se il motore non basta all'interfaccia, annotalo nel rapporto finale e aggira il problema nel livello di vista.
2. Nessuna dipendenza npm nuova. Il gioco gira come file statici ES (`python3 -m http.server`), senza build.
3. Nessun backend: niente `classroom.js`, niente Supabase, niente codice classe, nessuna chiamata di rete oltre al caricamento dei file locali.
4. Nessun asset esterno: niente Bottega, niente `src/visual`, niente font binari, niente `@import url('fonts/...')`. Usa pile di font di sistema. La scena è sostituita da una "mappa dei settori" in HTML/CSS/SVG inline scritta da te (vedi §3.3).
5. Nessuna emoji nei testi o nel codice. Niente personaggi.
6. Accessibilità: ogni informazione data dal colore ha anche un segno testuale; bersagli tocco >= 44 px; `aria-pressed`, `aria-live` per i resoconti; `prefers-reduced-motion` rispettato; contrasto AA.
7. Italiano e arabo: parità di chiavi (`validateDictionaries`), RTL con proprietà logiche CSS, numeri con `Intl.NumberFormat`, segno+numero isolati con `⁦...⁩`, anni senza separatore migliaia.
8. Non dichiarare nei documenti che il gioco è giocabile, approvato o testato da persone: solo "verificato dalla suite automatica e dal test browser".

## 1. File

```
games/modernita/index.html     da references/rc6, titolo Modernità, nessun riferimento a classe
games/modernita/app.js         orchestrazione e DOM
games/modernita/model.js       view model puro (nessun DOM): testabile in Node
games/modernita/board.js       mappa dei settori (DOM/SVG inline)
games/modernita/style.css      derivato da games/guerra-totale/style.css, senza @import e senza font binari
games/modernita/locales/*.json aggiungere le chiavi mancanti (§5)
tests/modernita-model.test.js  test Node del view model
tests/browser/modernita-browser.mjs   test Playwright (NON in npm test)
```

`package.json`: aggiungi solo `"test:browser": "node tests/browser/modernita-browser.mjs"`. `serve` esiste già.

## 2. Architettura

- `model.js` esporta funzioni pure che prendono `(state, selected, decision)` e restituiscono strutture da disegnare; `app.js` le disegna. In `model.js` vive tutto ciò che richiede decisioni: indicatori e soglie di allerta, messaggi causali, copertura dei fabbisogni, ordini raggruppati per settore, gruppi sociali visibili, serializzazione del salvataggio.
- Stato dell'interfaccia in `app.js`: `s` (stato campagna), `selected` (max 2 id), `decision`, `last` (esito dell'ultimo turno), `screen` (`home|prologue|chapter|game`), `prologue`, `sector`, `lang`, `skipTutorial`.
- Salvataggio: localStorage, chiave `modernita.v1`; contenuto `{version:1,game:'modernita',seed,commands:[{ids,decision}]}`. Il caricamento rigioca i comandi con `advance`; se versione, gioco o lunghezza (>20) non tornano, ignora il salvataggio e mostra `saveWarning`. Lingua in `modernita.v1:lang`, tutorial saltato in `modernita.v1:tutorial`. Il seed iniziale per una nuova partita è `Date.now() % 2**31` calcolato solo in `app.js` (mai nel motore), salvato nel file di salvataggio; "Ricomincia" chiede conferma.
- Nessun `?v=rc6`: usa `?v=m1` sugli import e sui fetch.

## 3. Schermate

### 3.1 Home e introduzione
Home (titolo, 1355-1590, "come si gioca" in tre righe, Inizia o Riprendi, Ricomincia). Introduzione in tre schermate (chiavi `prologue.0-2`; verifica nei dizionari): la terza elenca gli indicatori con `indicator.<id>.explain`. Poi schermata di capitolo (`level.<id>` e `level.<id>.body`) a ogni inizio livello, che mostra anche l'esito dell'obiettivo del capitolo precedente (`chapter.met/missed`). Pulsante "Salta" sull'introduzione.

### 3.2 Turno (schermata principale)
Ordine verticale su mobile; su schermi >= 900 px due colonne (sinistra: testata, indicatori, mappa, anteprima/resoconto; destra: dilemma e ordini), come `columns()` di RC6.

1. **Testata**: "Turno n di 20", anno, titolo del livello, notizia (`news.<index>`, aperta nel primo turno del livello), obiettivo di capitolo, ricompensa.
2. **Prospettiva** (`outlook()`): domanda esterna, fabbisogno di viveri e di beni, raccolto qualitativo, nota di epidemia se `epidemic`, nota "esito incerto" per il rischio della compagnia a distanza.
3. **Indicatori principali** (griglia): viveri, beni, merci di scambio, tesoreria, consenso, tensione. **Indicatori secondari** (in un `<details>`): debito, prezzi, popolazione attiva, conoscenze, e i quattro regimi correnti (`regime.<tipo>.<valore>`). Con anteprima attiva mostra i valori previsti e le variazioni (segno testuale + colore, la tensione è invertita), come `metrics()` di RC6. Allerta con "!" e `title` oltre una soglia (viveri < 20, beni < 8, tesoreria < 10, consenso < 30, tensione >= 55, popolazione attiva < 60).
4. **Mappa dei settori** (`board.js`, §3.3).
5. **Dilemma** (se presente): 2 o 3 opzioni, ciascuna con titolo e descrizione dell'effetto (`dilemma.<id>.<option>` e `.effect`); gli ordini restano bloccati finché non si sceglie. Nota che un'opzione può sostituire l'ordine di lavoro scelto, se così è nel motore.
6. **Anteprima** (con 2 ordini scelti): copertura dei fabbisogni (viveri, beni) con barre `<meter>` e testo "x di y", riga separata e neutra per la vendita esterna ("venduto x di y: nessuna carenza se non si vende"), elenco causale di al massimo 4 voci. Se i risultati non sono calcolabili, "Combinazione non disponibile".
7. **Resoconto dell'ultimo turno** (dopo la conferma): elenco causale con voci prese da `gaps`, `unpaid`, `consentChange`, `health`, `completed`, `spoiled`, `population` (nascite, morti, arrivi, partenze), `trade`; regimi cambiati; esito dell'obiettivo se ultimo turno del livello. Con `aria-live="polite"`.
8. **Allarme** se `s.alarm>0` e nota di crisi (`crisis.<id>`).
9. **Gruppi sociali**: pannello con i soli gruppi visibili al livello corrente (`visibleGroups`); mostra il gruppo con la relazione più bassa e la richiesta (`group.<id>` e `group.<id>.request`), più un pulsante che apre il settore pertinente. Nessuna classe esclusiva: sono "interessi".
10. **Ordini** raggruppati per settore (`sectors` da `campaign.js`), ogni ordine come scheda: titolo, costo del progetto se c'è, chip degli effetti di `previewOrder` (viveri, beni, scambio, tesoreria, consenso, tensione), pulsante "?" che apre la spiegazione senza ridisegnare. Gli ordini in conflitto (stessa prima chiave di policy) o oltre il secondo sono disabilitati con motivo. Progetto in corso: barra di avanzamento.
11. **Barra di conferma** fissa in basso, sempre dentro lo schermo: stato "n ordini scelti", ordini scelti rimovibili, pulsante Conferma attivo solo se l'anteprima è valida.
12. **Tutorial del primo turno**: 4 passi (decisione, primo ordine, secondo ordine, lettura degli indicatori), evidenziazione con classe `.coach`, pulsante "Salta il tutorial" persistente.

### 3.3 Mappa dei settori
Un SVG inline con 5 aree cliccabili (campi, botteghe, commercio, conoscenze, città) disposte come pianta stilizzata della città immaginaria: non una scena animata. Ogni area è un `<button>` con etichetta testuale, mostra il numero di ordini disponibili e uno stato sintetico (ad es. campi: livello delle scorte di viveri; botteghe: quota di esportazione; commercio: logistica; conoscenze: valore; città: debito). L'area attiva filtra gli ordini (`sector`); "Tutti" li ripristina. Gli edifici costruiti compaiono come forme etichettate (mercato, magazzino, ospedale, scuola, banca, tipografia, porto, uffici); quelli in cantiere hanno bordo tratteggiato e barra; quelli con `condition===0` (deperiti) bordo barrato con testo "in rovina". Colori mai da soli: etichette e simboli di forma. L'SVG ha `role="img"` solo se decorativo; le aree restano pulsanti reali.

### 3.4 Finale
Titolo del finale (`ending.<id>`) e testo (`ending.<id>.body`), nota "modello, non ricostruzione" (`ending.note`), profilo della città (`profile.<id>` e `.body`) presentato come descrizione, non come voto. Confronto 1355/1590 con gli indicatori iniziali e finali e le variazioni; fatti della partita (carenze, picco di tensione, consenso minimo, debito finale, edifici, ordini più usati, regimi finali, popolazione e conoscenze iniziali/finali); esiti degli obiettivi di capitolo; tabella per anno (consenso, tensione, viveri, popolazione); domanda di riflessione (`summary.question`); pulsante Ricomincia.

## 4. Stile

Parti da `games/guerra-totale/style.css` (166 righe). Rimuovi l'`@import` dei font e i riferimenti ai font autoospitati; usa pile di sistema (`Georgia`, `system-ui`, per l'arabo `'Segoe UI', Tahoma, 'Geeza Pro'`). Palette: tieni la logica carta/inchiostro ma cambia gli accenti (ocra, blu, terracotta) e togli ogni richiamo bellico. Mantieni proprietà logiche (`margin-inline`, `padding-block`, `inset-inline`, `border-inline-start`) e controlla che nulla sia scritto con `left/right`. Aggiungi le regole per la mappa dei settori, il pannello dei gruppi, i chip degli effetti, i regimi, la tabella annuale, `prefers-reduced-motion` e `:focus-visible` ben visibile.

## 5. Testi

Estendi `it.json` e `ar.json` (parità obbligatoria, test `modernita-i18n` esistente). Prima fai un inventario: elenca tutte le chiavi `t('...')` usate da `app.js`/`model.js`/`board.js` (anche quelle costruite dinamicamente, come `action.<id>`, `action.desc.<id>`, `crisis.<id>`, `dilemma.<id>.<option>`) e confrontale con i dizionari; aggiungi solo quelle che mancano. Gruppi di chiavi attese tra le mancanti: `reason.*` (cause dei resoconti), `social.*` e `group.<id>.request`, `cover.*`, `outlook.*`, `alarm.*`, `bar.*`, `chapter.*`, `summary.*`, `fact.*`, `danger.*`, `intro.skip`, `order.why`, `tutorial.*`, `preview.heading`, `happened.title`, `sector.help.*`, `trade.note`. Regole dei testi: quelle della fase C (nessun personaggio, distinzione contesto/città/casi, nessun giudizio morale sul finale, nessun bonus a conquista o sfruttamento). L'arabo resta bozza: ogni chiave nuova in arabo va comunque scritta in arabo reale e non lasciata in italiano; aggiorna la nota "AR da revisionare" in `docs/BILANCIAMENTO-MODERNITA.md`.

## 6. Test

### 6.1 `tests/modernita-model.test.js` (in `npm test`, solo Node)
- Per ogni chiave tradotta richiesta dalle funzioni del view model e per tutti gli id di ordini, dilemmi, crisi, finali, progetti, regimi, gruppi e settori esiste la chiave nei due dizionari (nessuna chiave mancante a runtime: crea un helper che enumera le chiavi usate a partire dai dati del motore).
- Salvataggio: round trip serializza/ripristina uguale; versione errata, gioco diverso o più di 20 comandi vengono rifiutati.
- Indicatori: allerta alle soglie; il segno della tensione è invertito; variazioni calcolate sul prima/dopo.
- Copertura: `coverage()` non segnala mai carenza per la vendita esterna.
- Gruppi visibili per livello coincidono con `visibleGroups`.
- Ordini per settore: ogni ordine disponibile compare in almeno un settore; nessun ordine in un settore inesistente.
- Un partita completa guidata dal solo view model (scegli i primi due ordini validi, prima opzione del dilemma) arriva al finale o al collasso in <= 20 turni senza eccezioni.

### 6.2 `tests/browser/modernita-browser.mjs` (Playwright, Chromium; WebKit se disponibile)
Su modello di `references/rc6/tests/guerra-browser.mjs`: server `python3 -m http.server` su porta libera; viewport 390x844 e 360x800 mobile, 1280x800 desktop. Verifica: home, introduzione con indicatori spiegati, tutorial del primo turno, mappa dei settori presente, barra di conferma dentro lo schermo, scelta di due ordini con anteprima e chip, conferma, ricarica con ripresa dal turno 2, passaggio IT/AR con `dir` corretto e nessun overflow orizzontale (<= 2 px), anno senza separatore, partita completa fino a `.final-page` con controllo di overflow a ogni turno, console senza errori, nessuna richiesta di rete verso host diversi da localhost. Usa Chromium preinstallato (`require('playwright')`, nessuna installazione). Produci due screenshot (mobile in IT, mobile in AR) in `/tmp` o nello scratchpad, non nel repository.

## 7. Fasi

**D1 - Fondamenta**: `index.html`, `style.css`, `model.js`, `tests/modernita-model.test.js` (anche la parte sui testi, con le chiavi mancanti ancora rosse). Commit "Modernità UI: view model e stile".
**D2 - Schermate**: `app.js`, `board.js`, home, introduzione, turno, dilemma, ordini, anteprima, resoconto, finale, salvataggio, tutorial. Commit "Modernità UI: schermate di gioco".
**D3 - Testi**: chiavi mancanti IT/AR fino a test verdi. Commit "Modernità UI: testi IT/AR".
**D4 - Browser**: `tests/browser/modernita-browser.mjs`, script `test:browser`, correzioni emerse, README aggiornato (stato reale: interfaccia verificata dal test browser; nessun playtest umano; arabo in bozza). Commit "Modernità UI: test browser".

Poi `git push -u origin claude/nifty-gates-oheyb9`, senza PR.

## 8. Definizione di completato
- `npm test` verde (suite Guerra intatta, nessun file proibito modificato: `git diff --stat` lo conferma) e `npm run test:browser` verde.
- Una partita completa si gioca da mobile IT e AR senza overflow né errori di console.
- Nessuna richiesta di rete esterna, nessun font o asset binario, nessuna emoji.
- Rapporto finale: test passati, chiavi di testo aggiunte, deviazioni dal progetto, limiti noti, schermate catturate.
