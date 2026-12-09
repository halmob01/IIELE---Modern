# MODERNITÀ — La città che cambia (1350–1600)

Gioco didattico per 2ELE. Baseline vincolante: [Guerra totale RC6 @ f41864d21dbe6633c29b1ce62a80e3d194b8a032](https://github.com/halmob01/guerra-3info/commit/f41864d21dbe6633c29b1ce62a80e3d194b8a032).

PR1: importazione del gameplay e avvio del dominio storico. Il codice in games/guerra-totale è il riferimento di regressione, non il gioco da assegnare alla classe. Il pack moderno, la mappa, l'interfaccia e il collegamento al backend devono essere completati prima del rilascio.

- [Aggiornamento RC6 (prevale sulla provenienza iniziale)](docs/AGGIORNAMENTO-RC6.md)
- [Specifiche](docs/GAMEPLAY.md)
- [Riuso iniziale](docs/RIUSO.md)
- [Progetto del pack Modernità](docs/PROGETTO-PACK-MODERNITA.md) e [misure di bilanciamento](docs/BILANCIAMENTO-MODERNITA.md): motore e campagna verificati dalla suite automatica; testi IT/AR (AR in bozza); interfaccia non realizzata; nessun playtest.
- `npm test`: suite importata; Node 22+.
- `npm run simulate -- 100`: simulazione dei bot sul motore Modernità.
- `npm run simulate:reference`: simulazione del gioco sorgente.

Nessun servizio esterno attivato. Nessuna credenziale o dato studenti importato.
