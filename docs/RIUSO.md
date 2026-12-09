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
