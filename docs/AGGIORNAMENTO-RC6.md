# Baseline vincolante RC6

Sostituisce ogni indicazione precedente sulla revisione di riferimento: [Guerra totale @ f41864d21dbe6633c29b1ce62a80e3d194b8a032](https://github.com/halmob01/guerra-3info/commit/f41864d21dbe6633c29b1ce62a80e3d194b8a032), main e claude/modest-rubin-w6ey5r identici al controllo. Cinque commit dopo c1b8b82. I moduli src/economy e src/i18n e i test i18n non risultano modificati nel confronto.

Aggiornati in posizione: campaign, economy, dizionari IT/AR, CSS, simulatore, test economia/campagna; aggiunti planner, esperimenti investimenti e test bilanciamento. UI originale RC6 (app, board, scenes, index, test browser/scene) conservata in references/rc6 come riferimento di porting, non runtime: mancano deliberatamente Bottega, font binari e configurazione classe. Non pubblicare né usare come gioco. Il CSS conserva l'import dei font sorgente, da risolvere con font autorizzati al porting.

## Requisiti da preservare nella conversione
- Anteprima di ogni ordine e combinazione, fabbisogni e loro copertura, costi leggibili, indicatori con spiegazione.
- Economia ribilanciata: costi reali, scarsità, investimenti utili a medio termine, debito e pressione cumulativa, allarme prima del collasso, finali qualitativi e obiettivi intermedi.
- Home, quattro schermate introduttive con spiegazione degli indicatori, primo turno guidato con evidenziazione e salti opzionali, micronarrazione a capitoli, feedback causale, salvataggio/replay, raggruppamento ordini per settore, layout responsive e RTL.
- Suite di regressione e strategie simulate; non trasporre automaticamente i coefficienti bellici. Ritarare sul contesto moderno.
- Prima del porting UI controllare dipendenze/asset/licenze e usare backend isolato; non copiare credenziali o dati della classe.

Test aggiornati ma non eseguiti qui. La fonte stessa dichiara pronto per playtest, non approvato da test umani: [PLAYTEST.md](https://github.com/halmob01/guerra-3info/blob/f41864d21dbe6633c29b1ce62a80e3d194b8a032/docs/PLAYTEST.md). Nessuna dichiarazione di giocabilità approvata. Il pack moderno resta da realizzare.
