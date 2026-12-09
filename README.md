# MODERNITÀ — La città che cambia (1350–1600)

Gioco didattico per 2ELE. Area docenti e classi portate dal gemello fino a b723f36 (vedi `docs/RIUSO.md`, parte H). Baseline vincolante: [Guerra totale RC6 @ f41864d21dbe6633c29b1ce62a80e3d194b8a032](https://github.com/halmob01/guerra-3info/commit/f41864d21dbe6633c29b1ce62a80e3d194b8a032).

PR1: importazione del gameplay e avvio del dominio storico. Il codice in games/guerra-totale è il riferimento di regressione, non il gioco da assegnare alla classe. Il pack moderno, la mappa, l'interfaccia e il collegamento al backend devono essere completati prima del rilascio.

- [Aggiornamento RC6 (prevale sulla provenienza iniziale)](docs/AGGIORNAMENTO-RC6.md)
- [Specifiche](docs/GAMEPLAY.md)
- [Riuso iniziale](docs/RIUSO.md)
- [Progetto del pack Modernità](docs/PROGETTO-PACK-MODERNITA.md) e [misure di bilanciamento](docs/BILANCIAMENTO-MODERNITA.md): motore e campagna verificati dalla suite automatica; testi IT/AR (AR in bozza); interfaccia (`games/modernita`, avvio con `npm run serve`) verificata dalla suite automatica e dal test browser (`npm run test:browser`, Playwright); nessun playtest con persone; arabo in bozza.
- [Illustrazioni di Modernità (parte G)](docs/ILLUSTRAZIONI-MODERNITA.md): scene illustrate con il kit LAIKA (tabella delle scelte, voci nuove in bozza, limiti sugli anacronismi); verificate dalla suite automatica e dal test browser, non da un docente.
- `npm test`: suite importata; Node 22+.
- [Collaudo v2 (parte F)](docs/COLLAUDO-MODERNITA.md): cinque indicatori principali, turno in tre passi, stime e anteprima, resoconto dopo ogni turno, prologo con esempio, testi riformulati; verificato dalla suite automatica e dal test browser; cosa non è stato eseguito è elencato nel documento.
- [Progetto dell'interfaccia (fase D)](docs/PROGETTO-INTERFACCIA-MODERNITA.md): realizzata; `npm run test:browser` richiede Chromium e Playwright gia' installati (WebKit se disponibile).
- `npm run simulate -- 100`: simulazione dei bot sul motore Modernità.
- `npm run simulate:reference`: simulazione del gioco sorgente.

- [Backend delle classi (parte H)](docs/BACKEND-MODERNITA.md) e [checklist di audit](docs/AUDIT-BACKEND-MODERNITA.md): area docenti, classi e studenti con QR copiati e adattati dal gemello (`games/modernita/{config,classroom,teacher}.js`, `docente.html`, `supabase/modernita-*.sql`). Verificati dalla suite automatica, dal test SQL locale (`bash scripts/test-sql-modernita.sh`, PostgreSQL 16) e dal test browser con backend simulato; **non applicati a nessun database reale e non approvati**. Con `games/modernita/config.js` vuoto (consegna) il gioco resta in modalità locale, senza richieste di rete.

Nessun servizio esterno attivato. Nessuna credenziale o dato studenti importato; l'indirizzo e la chiave di un progetto Supabase vanno inseriti dal titolare in `config.js`.
