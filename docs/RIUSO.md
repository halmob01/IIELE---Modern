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

## Parte H: area docenti, classi e backend (da guerra-3info)

Sorgente: `halmob01/guerra-3info`, copia locale in sola lettura già a 5bff7c9 (il progetto indicava 079ba8f; i due commit successivi riguardano solo l'area docenti e sono inclusi). Il repository originale non è stato modificato. Questo capitolo sostituisce, per area docenti e backend, i divieti dei paragrafi precedenti, salvo le regole di sicurezza di `docs/PROGETTO-V3-COPIA-DA-GUERRA-TOTALE.md` §1.

| Dal gemello | In Modernità | Come |
|---|---|---|
| `games/guerra-totale/qrcode.js` | `games/modernita/qrcode.js` | copia identica, licenza MIT di Kazuhiko Arase intatta |
| `classroom.js`, `teacher.js`, `docente.html` | stessi nomi in `games/modernita/` | riscritti: RPC `modernita_*`, gioco `modernita`, indirizzo e chiave da `config.js` (vuoto), modalità locale, chiave di salvataggio per classe, area docenti in italiano, CSV con consenso e tensione |
| `supabase/guerra-classroom*.sql`, `guerra-owner-activation.sql` | `supabase/modernita-*.sql` | prefisso `modernita_`, idempotenti, limiti, tabella dei docenti condivisibile e non toccata, attivazione del proprietario commentata (nessun indirizzo), pulizia dei dati scaduti |
| `tests/sql/guerra-roster.sql`, `scripts/test-sql-guerra.sh` | `tests/sql/modernita-*.sql`, `scripts/test-sql-modernita.sh` | stessi scenari più limiti, privilegi, idempotenza, tabella condivisa; salta con avviso senza PostgreSQL 16 |
| parti docente di `tests/guerra-browser.mjs` | `tests/browser/modernita-browser.mjs` | backend simulato con indirizzo fittizio, nessuna rete |
| `style.css` (parti docenti, schede, stampa) | `games/modernita/style.css` | con i colori e il focus di Modernità |
| `supabase/guerra-classroom-restart.sql`, `tests/sql/guerra-restart.sql` | `supabase/modernita-classroom-restart.sql`, `tests/sql/modernita-restart.sql` | adattati (vedi sotto): consenso e tensione azzerati, versione completa delle funzioni di Modernità, riapplicazione in qualunque ordine, test di riapplicazione |
| `games/guerra-totale/{classroom,app,teacher}.js`, `style.css`, `locales`, `tests/guerra-browser.mjs` (f9a755a, b723f36) | `games/modernita/*`, `tests/browser/modernita-browser.mjs` | operazione `restart`, base della revisione, `restartError` IT/AR, riepilogo delle partite precedenti al docente e nel CSV, appunti verificati solo in Chromium |

**Aggiornamento del 9 dicembre 2026 (gemello a b723f36):** portati f9a755a («Ricomincia funzionante anche in modalità classe») e b723f36 (test degli appunti solo in Chromium). 5bff7c9 (link personale accanto al QR) era già presente; 8363249 (nota di collaudo «migrazione roster applicata», riferita dal docente di Guerra) riguarda il database di Guerra e non è stato portato.

**Non copiato:** l'indirizzo del progetto Supabase di Guerra e la sua chiave pubblicabile (presenti nel `classroom.js` del gemello), qualunque dato di classe, codice, QR o nome; `config.json`, `play.html`, `PLAYTEST.md`; i flussi di lavoro `.github/workflows` (non servono qui e non sono stati aggiunti); i font (`fonts/`: la licenza OFL è dichiarata nel loro README ma il testo di licenza non è presente, quindi restano i caratteri di sistema; vedi `docs/COLLAUDO-MODERNITA.md`). Un test (`tests/modernita-secrets.test.js`) vieta in tutto il repository l'identificativo del progetto di Guerra, il prefisso delle chiavi pubblicabili e forme tipiche di segreti.
