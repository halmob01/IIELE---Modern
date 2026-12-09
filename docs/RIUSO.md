# Provenienza e limiti

Sorgente: [halmob01/guerra-3info @ c1b8b82d25e49e319a2d70959ff98a7544b9cf1b](https://github.com/halmob01/guerra-3info/tree/c1b8b82d25e49e319a2d70959ff98a7544b9cf1b). File importati integralmente, salvo nuovi documenti e package.json:

- src/economy/README.md
- src/economy/event-deck.js
- src/economy/ledger.js
- src/economy/market.js
- src/economy/projects.js
- src/economy/relations.js
- src/economy/workforce.js
- src/i18n/index.js
- games/guerra-totale/campaign.js
- games/guerra-totale/economy.js
- games/guerra-totale/locales/it.json
- games/guerra-totale/locales/ar.json
- tests/guerra-campaign.test.js
- tests/guerra-economy.test.js
- tests/guerra-i18n.test.js
- scripts/simulate-guerra.js
- games/guerra-totale/style.css

Il nucleo puro economico e i test restano inalterati per confrontare i comportamenti. Il pack guerra è un riferimento eseguibile via Node, non un secondo prodotto pubblicato. Il foglio di stile è una base di riuso, non un tema moderno definitivo. Nessuna copia di backend, configurazioni, asset esterni o dati personali. UI, mappa e backend da adattare dopo verifica delle dipendenze; non collegare il gioco ai dati di Guerra totale.

Test importati, non eseguiti in questo ambiente; non dichiarare approvazione o equivalenza testata. Prima del rilascio eseguire suite di regressione, simulazioni del pack moderno, browser mobile LTR/RTL, playtest umano, revisione storica e linguistica, audit Supabase e licenze.

## Kit grafico LAIKA (parte G, fase G1)

Sorgente: [halmob01/laika](https://github.com/halmob01/laika), ramo principale, commit `413de4bb0008593e6d96ec00aeca2120a5863b9a` (la copia di `guerra-3info` @ 079ba8f è identica per `bottega/` e `src/visual/`: nessuna regressione da evitare). Il repository originale non è stato modificato.

File importati senza modifiche di contenuto, con la stessa struttura di cartelle di Guerra:

- `bottega/`: `catalogo.json`, `temi.json`, `scena.js`, `movimenti.js`, `formazioni.js`, `figura/{figura,pose}.js`, `strumenti/*`, `generati/studi.json`, `galleria.html`, `README.md`, `CONTRATTO-KIT.md`, `esempi/` (nove scene su quattordici; tolte `corteo`, `assemblea`, `isba`, `inverno`, `primavera`, russe o d'epoca diversa, e rimosse dall'elenco `esempi` del catalogo).
- `src/visual/*` (motore di regia) e, perché `src/visual` li importa, `src/core/{schema,turns,engine,queue,chain}.js` e `src/validation/game-pack.js`. Non sono usati dalla logica di gioco di Modernità.
- `prototypes/laika-studi-originali/` e i dieci `prototypes/kit-*/*.html`: sono i sorgenti da cui `npm run bottega:importa` rigenera `studi.json` (controllo `bottega:verifica`, nel test). Non vengono mai caricati dal gioco. Non importati: `laika-home`, `laika-kit`, `motion-lab`, `rig-study`.
- `docs/laika/disegni/FIGURE-1917.md`: scheda citata dal catalogo per le varianti di figura esistenti (verificata dal test).
- `tests/fixtures/figure-stabili.json` e `tests/bottega.test.js` (da `laika/tests/bottega.test.js`, senza il solo test che costruiva il corso LAIKA, che richiede `scripts/build-laika.js` e `games/laika/`; gli altri 15 test sono invariati, percorsi compresi).

Non importati: `scripts/*` del kit, altri test (richiedono `games/biblioteca`, `games/motion-study`, `src/storage` o gli studi `rig-study`), `bottega/generati` non è stato rigenerato.

Punto aperto sulla licenza: il catalogo dichiara **«Autore e licenza di ridistribuzione da confermare prima della pubblicazione»**. Il progetto è del titolare dei repository e l'uso è richiesto da lui, ma il dubbio resta registrato qui e va sciolto prima di qualunque pubblicazione.

### Modifiche al kit importato (G2)

- `bottega/temi.json`: aggiunto il tema `modernita` (token coerenti con `games/modernita/style.css`: carta, inchiostro, terracotta per `red`, blu, ocra/legno per `sand`, intonaci e tetti per `concrete-*`, cielo, verde dei campi per `tree`). Gli altri temi non sono toccati.
- `bottega/figura/pose.js` e `figura.js`: tre varianti di figura in **bozza** (`tunica`, `grembiule`, `cappuccio`), registrate nel catalogo con limiti; nuovi solo l'abito `grembiule` e il copricapo `cappuccio`. Le tredici varianti storiche conservano esattamente il loro output (test della baseline).
- `bottega/catalogo.json`: registro delle tre varianti. `tests/bottega.test.js`: le due liste di varianti attese includono le tre nuove (unica modifica ai test importati, necessaria per l'aggiunta).

### Voci nuove e uso nel gioco (G3-G5)

- `prototypes/kit-modernita-minimo/kit-modernita-minimo.html` (nuovo, scritto per Modernità secondo il contratto del kit): quattro voci in **bozza**, importate in `bottega/generati/studi.json` e registrate in `bottega/catalogo.json` come `modernita-nave-a-vela`, `modernita-tipografia-torchio`, `modernita-campanile-chiesa`, `modernita-case-muratura` (tetto: sei). `bottega/strumenti/importa-studi.js`: una riga nell'elenco KIT. `bottega/figura/pose.js`: la posa `lavora_banco`. Motivazioni in `docs/ILLUSTRAZIONI-MODERNITA.md`.
- Il gioco usa `src/visual/*` e `bottega/scena.js` (`games/modernita/scene-host.js`): le schede sono in `games/modernita/scenes.js`. Nessun SVG scritto a mano nei file JS del gioco.
- `sito-feudo` (halmob01): non importato; letto solo come ispirazione per le proporzioni delle case e della chiesa. Nessun disegno o file copiato.
- Le voci riusate (campagna, mir, corte, luogo, ambiente) vengono dal catalogo importato in G1 e sono russe o d'epoca diversa: si usano come archetipi con i limiti dichiarati nella tabella delle scelte.
- Punto aperto, immutato: **Autore e licenza di ridistribuzione da confermare prima della pubblicazione**. Le quattro voci nuove sono bozze, da rivedere da un docente.
