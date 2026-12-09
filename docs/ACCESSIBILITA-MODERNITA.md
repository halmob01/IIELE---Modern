# Accessibilità e resa visiva dell'interfaccia di Modernità

Revisione di `games/modernita/{index.html,app.js,board.js,model.js,style.css}` rispetto ai vincoli di [PROGETTO-INTERFACCIA-MODERNITA.md](PROGETTO-INTERFACCIA-MODERNITA.md) (§0, §3, §4). Stato: verificato dalla suite automatica (`npm test`, 88 test) e dal test browser (`npm run test:browser`, Chromium). Nessuna affermazione di giocabilità o approvazione.

## Problemi trovati e correzioni

| # | Problema | Correzione |
|---|----------|------------|
| 1 | Contrasto: chip degli effetti negli ordini disabilitati (3,1:1) per `opacity:.65`; "Conferma" disabilitato 3,6:1; delta negativo su sfondo di allerta 4,4:1; "!" di allerta 4,2:1; testi con `opacity` (.75/.85/.9) | Nessuna opacità sui testi; colori solidi (`#4A4F55`, `--bad` `#8A2A19`, `--terra` `#8C3420`); ordine disabilitato = sfondo carta scura + segno "×" al posto di "○"; "Conferma" disabilitato = bordo tratteggiato, non solo colore sbiadito; `--line` da 25% a 65% di inchiostro (bordi non testuali oltre 3:1) |
| 2 | Bersagli tocco | Già tutti >= 44 px a 390/360; verificato e reso test; "Tutti gli ordini" 48 px |
| 3 | Focus: anello blu invisibile su sfondi blu/scuri; `details{overflow:auto}` ritagliava gli anelli; il focus restava sul pulsante di conferma dopo il cambio turno | Anello inchiostro 3 px + alone oro 7 px (visibile su carta, blu e inchiostro); `overflow:visible`; `scroll-padding` per non finire sotto la barra fissa; dopo ogni cambio schermata/turno il focus va al titolo `h1` (`tabindex=-1`) |
| 4 | `aria-live` sul resoconto ridisegnato a ogni render: non annunciato in modo affidabile | Regione `#live` (`role=status`, `aria-live=polite`, `aria-atomic`) in `index.html`, mai ridisegnata, riempita dopo uno svuotamento con il testo del resoconto; rimosso `aria-live` dal pannello e `role=status` dal suggerimento (annunciato dalla regione live al cambio di passo) |
| 5 | Mappa: a 360-390 px tre colonne con etichette spezzate ("Maga zzino") o tagliate, cantiere con barra schiacciata, soprattutto in RTL; `overflow-wrap:anywhere` sul body spezzava le parole nel minimo contenuto | Sotto 600 px: campi a tutta larghezza, poi due colonne (botteghe/commercio, città/conoscenze); `overflow-wrap:break-word`; edifici con `flex-wrap`, barra su riga propria; font 12,8-13,8 px invece di 11,8-12,8; `grid-template-areas` si rispecchia da solo in RTL (campi a destra) |
| 6 | Barra di conferma con tutorial: ~250 px su 844 e copriva contenuti | Il suggerimento passa nel flusso, subito prima del blocco evidenziato (stessa colonna e ordine di tabulazione; scorrimento sul suggerimento anche dopo `scrollTo(0,0)`, prima annullato); barra a riga unica (testo + pulsante) alta ~64 px; chip di rimozione nascosti sotto 900 px (gli ordini scelti restano rimovibili dalle schede, `aria-pressed`); sotto 320 px la barra si impila |
| 7 | Gerarchia: "Prospettive" e "Anteprima" erano `strong`; "Inizio/Fine" `p`; doppio filetto sotto la testata | `h2`/`h3` con stile dedicato; filetti uniti |
| 8 | `:root{font:16px}` ignorava la dimensione del testo scelta dall'utente | `font:100%`; test a 195 px (zoom 200% di 390) e a 320 px con testo al 200% senza overflow orizzontale; `prefers-reduced-motion` già gestito in CSS e in `scrollIntoView`, ora verificato |
| 9 | Informazione solo a colore: il tutorial diceva "verde migliora, rosso peggiora" | Testo IT/AR: il segno +/− dice se sale o scende, il colore se è un bene o un male (parità IT/AR mantenuta) |
| 10 | Elenchi uniti con `', '` (non adatto all'arabo); kicker "1355–1590" e "1 / 3" senza isolamento; tabella senza `scope` né nome | `Intl.ListFormat(lang,{type:'unit'})`; kicker in `span dir=ltr`; `th scope`, `aria-label` sulla tabella; gruppo del dilemma con `aria-labelledby` |
| 11 | Landmark e titoli | Un solo `h1` per schermata (verificato), nessun salto di livello nel finale; `header`, `nav` etichettata, `main` presenti; pulsanti icona ("?", "!", rimozione) già con `aria-label` |

## Verifiche automatiche (`tests/browser/modernita-browser.mjs`)

- Contrasto AA calcolato su ogni testo visibile (home, introduzione, capitolo, turno 1, anteprima, resoconto; IT e AR; finale AR a 390/360/768/1280), soglia 4,5:1 (3:1 per testo grande).
- Nessun bersaglio (button, summary, link) sotto 44x44 px.
- Un solo `h1` per schermata e nessun salto di livello nel finale.
- Regione `#live` persistente: stesso nodo prima e dopo la conferma, testo non vuoto dopo il resoconto, nessun `aria-live` dentro `#game`.
- Barra di conferma <= 92 px a 390 e 360 px con tutorial attivo; suggerimento fuori dalla barra.
- Etichette della mappa non troncate (390/360/768/1280, IT e AR).
- Focus visibile (outline >= 2 px più alone), tabulazione su > 12 elementi, focus sul titolo dopo il cambio schermata.
- Nessun overflow orizzontale a 195 px (zoom 200%) e a 320 px con testo al 200%, anche con anteprima; barra < 45% dell'altezza.
- `prefers-reduced-motion`: nessuna transizione o animazione attiva.

## Limiti

- Nessun test con screen reader reali (NVDA, VoiceOver, TalkBack): l'annuncio della regione live è verificato solo come struttura DOM.
- WebKit non provato (non installato nell'ambiente); solo Chromium.
- Il calcolo del contrasto è su colori calcolati del DOM; non copre immagini, sfondi a gradiente o stati hover.
- Lo zoom è emulato con la dimensione della finestra e con `font-size` della radice, non con lo zoom del browser.
- Testo arabo ancora in bozza da revisionare; i caratteri di sistema variano per piattaforma (le metriche di font possono spostare le interruzioni di riga).
- Le schede degli ordini restano alte (fino a 4 righe di chip su 360 px): non ridotte per non togliere informazione.
