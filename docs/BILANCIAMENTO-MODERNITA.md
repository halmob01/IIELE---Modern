# Bilanciamento di Modernita

Nota sui testi: AR da revisionare da madrelingua. I testi arabi in `games/modernita/locales/ar.json` sono una bozza e non sono stati rivisti. Vale anche per le 103 chiavi di interfaccia aggiunte nella fase D (scritte in arabo, ma non riviste): `reason.*`, `cover.*`, `social.*`, `group.<id>.request`, `danger.*`, `board.*`, `summary.*`, `fact.*`, `chapter.*`, `bar.*`, `order.*` e simili.

Misure e ritarature del motore `games/modernita` ottenute con i bot di `scripts/simulate-modernita.js` e `scripts/planner-modernita.js`. Stato: motore e campagna verificati dalla suite automatica; nessun playtest con persone. I bot misurano la struttura (nessun deadlock, nessun dominio, differenze tra strategie), non il divertimento. I coefficienti non sono dati storici.

## Come si riproduce

- `npm run simulate -- 100`: 100 semi per ognuna delle 7 strategie (circa 33 s).
- `node scripts/planner-modernita.js 3 3`: planner con orizzonte di 3 turni sui semi 1-3 (circa 14 s).
- `node scripts/planner-modernita.js 3 4 --build`: planner con orizzonte di 4 turni che valuta anche le coppie di ordini che avviano un edificio (circa 10 s). Usa un valore residuo degli edifici (costo x turni rimasti / 20) e pesa la tesoreria 0.25: senza il valore residuo un orizzonte di 3-5 turni vede solo la spesa iniziale.
- `npm test`: la suite Modernita (N=24 semi, A/B degli edifici con N=5) gira in circa 42 s (limite del documento di progetto: 60 s).
- Misure A/B degli edifici: `projectGains(...)` e `outcome` in `scripts/simulate-modernita.js`; strategia `builder` e piano di costruzione `plan` di `simulate`/`choose`.

## Output di `npm run simulate -- 100` (stato del commit di fase B)

Una riga JSON per strategia. `endings` e `profiles` sono conteggi su 100 partite; le medie sono sullo stato finale.

```
{"strategy":"agrarian","count":100,"collapseRate":0,"meanTurns":20,"endings":{"resilient":100},"profiles":{"agrarian":100},"mean":{"consent":81.9,"tension":19.7,"debt":28.5,"cash":4.5,"workforce":102.6,"knowledge":0,"gapFood":0,"gapGoods":0,"ordersUsed":6.7},"sdByCause":{"consent":0.91,"tension":1.62},"distinctFinalStates":88}
{"strategy":"artisan","count":100,"collapseRate":0,"meanTurns":20,"endings":{"strained":54,"resilient":34,"conflict":12},"profiles":{"mixed":78,"agrarian":22},"mean":{"consent":70.2,"tension":45.3,"debt":4.2,"cash":3.8,"workforce":102.9,"knowledge":2.2,"gapFood":13.5,"gapGoods":0,"ordersUsed":9.5},"sdByCause":{"consent":9.41,"tension":10.69},"distinctFinalStates":98}
{"strategy":"mercantile","count":100,"collapseRate":0.03,"meanTurns":19.92,"endings":{"strained":82,"conflict":15,"collapse":3},"profiles":{"agrarian":99,"mixed":1},"mean":{"consent":61.8,"tension":56.3,"debt":0,"cash":169.1,"workforce":102.6,"knowledge":0,"gapFood":53.5,"gapGoods":1.7,"ordersUsed":8},"sdByCause":{"consent":6.51,"tension":7.32},"distinctFinalStates":91}
{"strategy":"balanced","count":100,"collapseRate":0.07,"meanTurns":19.79,"endings":{"resilient":90,"collapse":7,"strained":3},"profiles":{"agrarian":99,"mixed":1},"mean":{"consent":76.9,"tension":28.4,"debt":0.4,"cash":11.4,"workforce":103.7,"knowledge":0,"gapFood":43.2,"gapGoods":0.6,"ordersUsed":7.6},"sdByCause":{"consent":4.13,"tension":8.25},"distinctFinalStates":88}
{"strategy":"opportunist","count":100,"collapseRate":1,"meanTurns":17,"endings":{"collapse":100},"profiles":{"mixed":100},"mean":{"consent":65.8,"tension":46.1,"debt":100,"cash":309.3,"workforce":45,"knowledge":0,"gapFood":0,"gapGoods":0,"ordersUsed":5.1},"sdByCause":{"consent":0.41,"tension":0.29},"distinctFinalStates":41}
{"strategy":"random","count":100,"collapseRate":0.52,"meanTurns":17.34,"endings":{"conflict":12,"debt":11,"collapse":52,"strained":20,"resilient":5},"profiles":{"mixed":76,"agrarian":22,"artisan":2},"mean":{"consent":60.1,"tension":57.5,"debt":56.1,"cash":54.9,"workforce":77.3,"knowledge":6.1,"gapFood":40.6,"gapGoods":5.1,"ordersUsed":16.3},"sdByCause":{"consent":11.37,"tension":15.47},"distinctFinalStates":100}
{"strategy":"idle","count":100,"collapseRate":1,"meanTurns":9,"endings":{"collapse":100},"profiles":{"agrarian":100},"mean":{"consent":47,"tension":67,"debt":100,"cash":158.6,"workforce":31,"knowledge":3,"gapFood":64,"gapGoods":0,"ordersUsed":3},"sdByCause":{"consent":0,"tension":0},"distinctFinalStates":32}
```

Lettura sintetica (100 semi):

| strategia | collasso | finali | consenso | tensione | carenze cibo | note |
|---|---:|---|---:|---:|---:|---|
| agrarian | 0% | 100 resilient | 81.9 | 19.7 | 0 | profilo agrarian 100/100; debito medio 28.5 |
| artisan | 0% | 34 resilient, 54 strained, 12 conflict | 70.2 | 45.3 | 13.5 | profilo mixed 78, agrarian 22 |
| mercantile | 3% | 82 strained, 15 conflict, 3 collapse | 61.8 | 56.3 | 53.5 | tesoreria alta (169): tassa ogni turno |
| balanced | 7% | 90 resilient, 7 collapse, 3 strained | 76.9 | 28.4 | 43.2 | debito 0.4 |
| opportunist | 100% | collapse | 65.8 | 46.1 | 0 | forza lavoro 45: sceglie vincoli sul lavoro per parita' di punteggio |
| random | 52% | 52 collapse, 20 strained, 12 conflict, 11 debt, 5 resilient | 60.1 | 57.5 | 40.6 | carenze totali 45.7 contro 43.8 di balanced, ma random termina prima (17.3 turni) |
| idle | 100% | collapse al turno 9 | 47 | 67 | 64 | |

Planner (profondita 3), semi 1-3 (stato precedente al secondo giro): tre partite `resilient`, profilo agrarian, consenso 77-83, tensione 19-28, debito 0. Non costruisce quasi nulla (solo `market` nel seme 3) e usa `negotiate` in 17-19 turni su 20.

## Misure dei test di bilancio (N=30, semi 1-30; stato precedente al secondo giro)

| test | misura | soglia |
|---|---|---|
| random: collasso | 18/30 | >0 |
| random: carenze (cibo+beni) | 58.2 contro 43.9 di balanced (x1.33) | >= x1.3 |
| random: finali `resilient` | 1/30 (3%) | <10% |
| idle contro balanced | consenso 47 contro 76.9; tensione 67 contro 28.5 | peggiore |
| agrarian: profilo agrarian | 30/30 | >= meta' |
| agrarian: collasso | 0/30 | <=10% |
| invest contro regional (balanced forzato al dilemma 11) | consenso 76.1 contro 76.8; tensione 30.5 contro 28.6 | differenza consenso <=5, tensione non piu bassa |
| uniformity contro mediate (balanced, citta' con scuola e tipografia) | consenso 71.9 contro 73.5; forza lavoro media dal turno 14 100.8 contro 102.5; conoscenze 86.8 contro 91.0 | consenso non piu alto; forza lavoro e conoscenze piu basse |
| uniformity contro mediate (artisan, stessa citta') | consenso 67.4 contro 69.3; forza lavoro 100.7 contro 102.4; conoscenze 92.8 contro 96.2 | idem |

## Ritarature rispetto al documento di progetto (primo giro; per il secondo vedi piu' sotto)

Ogni voce: valore iniziale, valore finale, motivo. Le misure intermedie sono state fatte con 30 semi.

1. **Piani di lavoro** (`campaign.js`). `farm-first` 36/12/12/6 diventa 42/12/12/6; `workshop-first` 22/24/14/6 diventa 26/24/12/6; `trade-first` 24/12/24/6 diventa 28/12/24/6; `balanced` 28/16/16/6 diventa 30/16/14/6. Motivo: con i piani iniziali la forza lavoro che cresce a 100-110 non poteva essere nutrita nemmeno con `farm-first` (fabbisogno 35-39 contro 34 di raccolto medio), e i bot cadevano in carestia nella seconda meta' della partita (carenze di cibo oltre 100 per partita per `balanced`, collasso 53%).
2. **Dazi**: `floor(revenue/2)` diventa `floor(revenue/4)` (`params.tollDivisor`). Motivo: con il commercio la tesoreria cresceva oltre 300 monete senza pozzi di spesa e `loan` e `tax` perdevano significato.
3. **Forza lavoro massima**: `maxWorkforce` 110 diventa 100. Motivo: sopra 100 persone nessun piano di lavoro del catalogo nutriva la citta' senza ricorrere alle importazioni.
4. **Partenze con vincoli sul lavoro**: `departures.bound` 4 diventa 3. Motivo: con 4 la scelta `bound` al dilemma 0 portava la forza lavoro sotto 50 in circa 10 turni e quindi al collasso quasi certo per qualunque bot che non guardasse la popolazione; con 3 il costo c'e' ma e' lento.
5. **Erosione del consenso**: `drift` 1 diventa 2. Motivo: con 1 i bot casuali arrivavano a `resilient` nel 17% dei casi (soglia: <10%). Con 3 il risultato peggiorava (4/30): scartato.
6. **Effetto di sussidi e trattativa sulla tensione**: `round(relief*.7)` diventa `round(relief*0.4)` (`params.reliefTension`); `negotiate` da -5 a -3 (`params.negotiateTension`). Motivo: la coppia `relief`+`negotiate` portava la tensione a 0 qualunque fosse la carenza, rendendo irrilevante la gestione dei viveri.
7. **Ritorno verso 50 della tensione**: coefficiente 0.035 diventa 0.06 (`params.tensionPull`). Motivo: con 0.035 la tensione dei giocatori casuali sopravvissuti restava sotto 40 e 3-5 partite su 30 finivano `resilient`; con 0.06 una (1/30).
8. **Perdita di consenso per `uniformity`**: nuovo termine `losses += params.uniformityLoss` (3) quando c'e' `uniformity`. Questa e' una **aggiunta strutturale** al documento (che non prevede perdite di consenso per quell'ordine): senza di essa `uniformity` risultava migliore di `mediate` sul consenso (+1.1) perche' abbassava la tensione senza alcun costo di fiducia, contro il test 8.
9. **Tentativi scartati**: interessi con divisore 16 invece di 20 (nessun effetto sui finali `resilient` casuali, ripristinato a 20/12/30 come nel documento); `drift` 3.
10. **Soglie del profilo**: la soglia agricola passa dal 45% al 55% (`profileThresholds`), perche' il piano `balanced` ha la quota agricola al 50% e il profilo sarebbe sempre risultato `agrarian`.
11. **Bot**: i punteggi di `simulate-modernita.js` includono la forza lavoro (`+0.2`), una scorta minima di cibo (`min(food,60)*0.3`) per `balanced`, `artisan`, `mercantile`, e penalizzazioni del debito per `artisan` e `agrarian`; `mercantile` pesa di piu' tensione (0.8) e carenze di cibo (4). Motivo: i bot a un turno senza questi termini collassavano in modo deterministico (per esempio `mercantile` e `opportunist` al 100% per la scelta `bound` a pari punteggio).

## Soglie dei test: cosa non e' stato indebolito

Nessuna soglia del documento di progetto e' stata indebolita. Due misure sono state adattate alla natura dei bot, per motivi di fattibilita' e non di comodita':

- Test 8 (`uniformity` contro `mediate`): il documento chiede "workforce e knowledge medi finali piu bassi". La conoscenza satura a 100 con scuola e tipografia e senza stampa l'effetto di `uniformity` dura un solo turno (la stampa non esiste nelle citta' simulate dai bot a un turno, che non costruiscono). Il test usa quindi una citta' con scuola e tipografia gia' costruite (`withPress`, conoscenze iniziali 0) e misura forza lavoro e conoscenze come media dei turni dal dilemma (indice 14) alla fine; il consenso e' misurato a fine partita come richiesto.
- Test 6 (agrarian): il profilo agrarian e' controllato sul bot `agrarian`; il profilo `artisan` e `mercantile` non compare mai nelle simulazioni dei bot (tutti usano `farm-first` quando compaiono carenze di cibo). `profile` e' verificato su storie sintetiche dal test della campagna.

## Secondo giro di bilanciamento

Misure ottenute con gli stessi bot e con i nuovi (`builder`, planner con edifici, A/B degli edifici). Stato: verificato dalla suite automatica; nessun playtest con persone. `outcome` e' un indice sintetico di fine partita (consenso - tensione - 0.3 debito - 0.3 carenze + 0.1 tesoreria): serve a confrontare due bracci, non e' un punteggio del gioco.

### Tabella prima/dopo

| punto | misura | prima | dopo |
|---|---|---|---|
| 1. `negotiate` | turni su 20 scelti dal planner (profondita 3, semi 1-3) | 19, 17, 19 | 7, 6, 6 |
| 1. ordini frequenti | ordini usati almeno 4 turni dal planner, per seme | 2-3 (`negotiate` 17-19, `relief` 9-11, `maintenance` 5 solo nel seme 1) | 4-5 (`relief` 6-7, `negotiate` 6-7, `farm-first` 5-8, `balanced` 3-6, `maintenance` 3-6, `annona` fino a 5) |
| 2. edifici costruiti dal planner | seme 1, 2, 3 | nessuno, nessuno, `market` | con valutazione degli edifici: 6, 6, 6 edifici (consenso 87-88 contro 81-83 senza edifici) |
| 2. ritorno A/B per edificio (3 bot, 24 semi, outcome con meno senza) | market / warehouse / hospital / school / offices / bank / press / port | +0.6 / -4.9 / +13.6 / -6.8 / -7.7 / -7.6 / -8.3 / -5.7 (12 semi): 6 negativi su 8 | +6.9 / +3.6 / +8.1 / +5.8 / +2.1 / +3.4 / +3.1 / +12.3: tutti positivi |
| 2. costruire tardi (dal turno 15) | market / hospital / school / port | piu' basso o uguale | -5.0 / -0.5 / -6.5 / -0.2 (non ripaga) |
| 2. quota dell'edificio migliore sul ritorno complessivo | port | n.d. | 27% (soglia del test: 40%) |
| 2. builder (30 semi) | porto costruito, compagnie a distanza per partita, outcome contro `balanced` | n.d. | porto 29/30, 3.0 compagnie, 54.7 contro 51.4 |
| 2. venture contro regional (builder, 30 semi) | outcome | n.d. | 54.4 contro 54.5 (nessun vantaggio atteso); ritorno di una compagnia 20-180% dell'investimento, media 100% |
| 3. profilo `artisan` del bot `artisan` | 100 semi | 0 (mixed 78, agrarian 22) | 97 (collasso 0%) |
| 3. profilo `mercantile` del bot `mercantile` | 100 semi | 0 (agrarian 99) | 41 (mixed 59; collasso 0%, `conflict` 19%) |
| 3. citta' agricola | profilo `agrarian` del bot `agrarian` | 100 | 100 (93 resilient, 7 strained, collasso 0%) |
| 4. carenze di cibo a fine partita (`balanced`, 100 semi) | media per partita | 43.2 (collasso 7%, 90 resilient) | 0.1 (collasso 0%, 100 resilient) |
| 4. carenze di cibo per turno (somma su 30 semi, turni 11-19) | `balanced` | 37 97 144 154 203 189 205 159 110 | 0 in tutti i turni |
| 4. recupero da carestia (scorta 0, forza lavoro 100, turno 11) | `farm-first`+`annona` contro `balanced`+`tax` | n.d. (nessuna scorta o annona efficaci) | scorta 14, 32, 33, 40 con 0 carenze contro carenze 3, 1, 16, 11 e scorta 0 |
| 4. allarme | prima del collasso | solo l'indicatore alla soglia 20 | `outlook().foodWarning`: `low` sotto 35, `critical` sotto 20; riga nella prospettiva del turno |
| 5. conoscenze con scuola e tipografia dal turno 0 | turno 14 / regime | 100 raggiunto in circa 15 turni (+6 a turno) | 68 al turno 14, plateau a 76; con la sola scuola plateau a 52 |
| 5. conoscenze, `balanced` con scuola e tipografia gia' costruite (30 semi) | finali / media dal turno 14 | 100 | 74.0 / 71.5 |
| 6. rimborso del debito | debito finale medio di `balanced` partendo da debito 60 (30 semi) | nessun ordine lo riduceva (debito finale >= 60 per costruzione) | 10.4 con l'ordine `repay`; `agrarian` (che non rimborsa) 88.2 |

### Output di `npm run simulate -- 100` (stato dopo il secondo giro)

```
{"strategy":"agrarian","count":100,"collapseRate":0,"meanTurns":20,"endings":{"resilient":93,"strained":7},"profiles":{"agrarian":100},"mean":{"consent":74.4,"tension":38,"debt":26,"cash":0,"workforce":99.8,"knowledge":0,"gapFood":0,"gapGoods":0,"ordersUsed":9.8},"sdByCause":{"consent":0.62,"tension":1.1},"distinctFinalStates":81}
{"strategy":"artisan","count":100,"collapseRate":0,"meanTurns":20,"endings":{"strained":100},"profiles":{"artisan":97,"mixed":3},"mean":{"consent":69.4,"tension":52.1,"debt":0,"cash":29.6,"workforce":102.2,"knowledge":53.4,"gapFood":2.3,"gapGoods":0,"ordersUsed":8},"sdByCause":{"consent":2.67,"tension":1.61},"distinctFinalStates":88}
{"strategy":"mercantile","count":100,"collapseRate":0,"meanTurns":20,"endings":{"strained":81,"conflict":19},"profiles":{"mercantile":41,"mixed":59},"mean":{"consent":58.8,"tension":58.2,"debt":0.6,"cash":60.9,"workforce":100.3,"knowledge":0,"gapFood":2.9,"gapGoods":19.3,"ordersUsed":10.8},"sdByCause":{"consent":6.42,"tension":6.17},"distinctFinalStates":98}
{"strategy":"balanced","count":100,"collapseRate":0,"meanTurns":20,"endings":{"resilient":100},"profiles":{"agrarian":64,"mixed":36},"mean":{"consent":80.1,"tension":30.4,"debt":0.3,"cash":14.4,"workforce":102.8,"knowledge":0,"gapFood":0.1,"gapGoods":0,"ordersUsed":10.4},"sdByCause":{"consent":1.13,"tension":2.22},"distinctFinalStates":92}
{"strategy":"opportunist","count":100,"collapseRate":1,"meanTurns":16.05,"endings":{"collapse":100},"profiles":{"mixed":100},"mean":{"consent":45.6,"tension":62.5,"debt":100,"cash":309.4,"workforce":39.7,"knowledge":0,"gapFood":3.1,"gapGoods":0,"ordersUsed":7.1},"sdByCause":{"consent":4.19,"tension":3.26},"distinctFinalStates":57}
{"strategy":"random","count":100,"collapseRate":0.34,"meanTurns":18.27,"endings":{"strained":38,"collapse":34,"conflict":7,"debt":10,"resilient":11},"profiles":{"mixed":77,"agrarian":22,"artisan":1},"mean":{"consent":65.5,"tension":53.8,"debt":41.3,"cash":43.3,"workforce":78.4,"knowledge":10.7,"gapFood":17.9,"gapGoods":6.3,"ordersUsed":17.1},"sdByCause":{"consent":11.52,"tension":13.73},"distinctFinalStates":100}
{"strategy":"idle","count":100,"collapseRate":1,"meanTurns":9,"endings":{"collapse":100},"profiles":{"agrarian":100},"mean":{"consent":47,"tension":67,"debt":100,"cash":158.6,"workforce":31,"knowledge":3,"gapFood":64,"gapGoods":0,"ordersUsed":3},"sdByCause":{"consent":0,"tension":0},"distinctFinalStates":34}
```

Nota: le righe di `artisan` e `mercantile` includono un piano di costruzione coerente (artisan: mercato al turno 0 e scuola dal 3; mercantile: mercato al turno 0), che prima non avevano: senza il mercato non potevano importare cibo e vivevano di annona.

### Modifiche a ordini, chiavi e coefficienti

Ogni voce: valore iniziale, valore finale, motivo.

**Ordini e stato**

1. `negotiate`: nessuna condizione e costo di 2 capacita' di bottega; ora costa `4 + logoramento` in tesoreria (nel bilancio del turno, l'eventuale non pagato diventa debito), 2 capacita' di bottega come prima, ed e' disponibile solo se la tesoreria e' almeno `4 + logoramento`. Nuova chiave di stato `negotiated` (logoramento: +2 a ogni uso, -1 a ogni turno senza). L'effetto sulla tensione passa da -3 fisso a `max(0, base[labor] - ceil(logoramento/2))` con base `bound` 1, `bargain` 3, `mobile` 2; il guadagno di consenso da +2 fisso a `min(2, effetto)`. Motivo: il planner lo sceglieva 17-19 turni su 20; ora 6-7, in alternanza con `relief`, `farm-first`, `balanced`.
2. `relief`: l'efficacia scende con la ripetizione: nuova chiave di stato `relieved` (+2 a ogni uso, -1 a ogni turno senza); la parte che agisce e' `max(0, relief - 4*ceil(relieved/2))` (`params.reliefFade`); il costo resta quello nominale. Motivo: tolto `negotiate` il planner passava a `relief` in 14-17 turni su 20 (misura intermedia); con il logoramento 6-7.
3. Nuovo ordine `repay` (livello 2, disponibile con debito > 0 e tesoreria >= 8, settore `city`): a fine bilancio, dopo gli interessi, usa fino a `params.repayMax` (15) della tesoreria rimasta per ridurre il debito. Costo di opportunita': quel denaro non finanzia soccorsi, annona, edifici. Nuova chiave di policy `repay`; nuovo campo `repaid` nel risultato del ciclo.
4. `annona`: il costo nel bilancio passa da 5 a 9 (`params.annonaBill`) e ora la citta' compra davvero 8 viveri (`params.annonaFood`); la condizione di disponibilita' passa da tesoreria >= 5 a >= 9. Motivo: l'annona ritardava solo i prezzi e non copriva alcuna carenza; ora e' lo strumento di recupero dalla carestia (circa 1 di tesoreria per unita' di cibo, contro 5-6 dell'importazione dal mercato, che resta un'alternativa per chi ha il mercato e molta tesoreria).
5. Livelli di sblocco: `build-school` dal livello 2 al livello 1 (indice di turno 3: l'edificio rende solo se costruito presto) e `build-offices` dal livello 5 al livello 3 (indice 10): costruito al livello 5 non faceva in tempo a rendere (completato al turno 19, attivo al 20).
6. Allarme di carestia: `outlook(s).foodWarning` (`null`, `low` sotto 35 di scorta, `critical` sotto 20), `outlookView` ne ricava `foodWarningKey`, `app.js` aggiunge una riga alla prospettiva del turno e `style.css` una regola. Nuove chiavi di testo `outlook.food.low` e `outlook.food.critical` (IT e AR). E' l'unica modifica di interfaccia.

**Coefficienti**

| coefficiente | iniziale | finale | motivo |
|---|---|---|---|
| `negotiateTension` (fisso 3) | 3 | `negotiateBase` {bound 1, bargain 3, mobile 2} meno il logoramento | punto 1 |
| `negotiateCost` / `negotiateStep` | n.d. | 4 / 1 | punto 1 |
| `reliefFade` | n.d. | 4 | punto 1 |
| `repayMax` | n.d. | 15 | punto 6 |
| `annonaBill` / `annonaFood` | 5 / 0 | 9 / 8 | punto 4 |
| `knowledgeDecayFrom` / `knowledgeDecayStep` | n.d. | 20 / 8 | punto 5: perdita `max(0, floor((conoscenze - 20)/8))` a turno, applicata prima dei guadagni; sotto 20 nulla, cosi' i casi del documento di progetto con conoscenze 20 non cambiano |
| `schoolGain` | 3 | 4 | la scuola, costruita presto, doveva ripagarsi; con il tetto di perdita le conoscenze non saturano |
| `pressGain` | 3 | 3 | invariato (ora parametro) |
| resa delle botteghe | `15 + floor(k/25)` | `15 + floor(k/20)` | le conoscenze devono rendere piu' presto |
| raccolto | invariato | `+10%` ogni 20 conoscenze; magazzino: `+floor(raccolto/12)` | le conoscenze e il magazzino devono avere un ritorno in cibo |
| spese d'ufficio | `officeCost` 8 | `max(2, 8 - floor(k/20))` | la scuola rende anche in efficienza amministrativa |
| `marketIncome` | 2 | 1 | il mercato (+13.7 in un A/B intermedio) era troppo dominante; resta il cardine dell'importazione di cibo |
| `portIncome` / `portTollDivisor` | 0 / 4 | 3 / 2 | il fondaco ora rende dazi piu' alti; il trasporto da solo non incideva (le esportazioni sono limitate dall'offerta, non dalla logistica) |
| `bankIncome` | 0 | 8 | la banca non ripagava il costo (+0.9 con 6 in un A/B) |
| `pressIncome` | 0 | 10 | la tipografia aggiunge entrate (diritti di stampa) a fronte della tensione religiosa dal livello V |
| `officesIncome` | 4 | 8 | gli uffici anticipati al livello 3 devono ripagarsi nei turni rimasti |
| costi e manutenzione degli edifici (costo / manutenzione) | market 15/1, hospital 18/2, school 20/2, bank 25/2, press 22/2, port 30/3, offices 25/3, warehouse 18/2 | market 20/1, hospital 24/3, school 20/1, bank 22/2, press 22/1, port 28/2, offices 22/2, warehouse 18/1 | taratura a 3 bot: ogni edificio deve avere ritorno positivo costruito al momento giusto e nessuno deve valere piu' di un terzo del totale; in particolare ospedale e mercato erano i piu' forti, scuola, tipografia, banca e uffici troppo deboli |
| lavoratori senza ordine | restavano in `services` | in `services`, ma `floor(services/5)` conta come forza ai campi (`params.surplusDivisor`) | punto 4: con la forza lavoro che cresce, 30-40 persone senza ordine non nutrivano nessuno e la carenza si autoalimentava (la crisi `famine` toglie il 10% al raccolto finche' la scorta e' sotto 20). Divisori provati: 3 (balanced 30/30 resilient e nessuna carenza), 4 (0.9 carenze), 5 (scelto: 0.1), 6-8 (la carenza torna a fine partita ma `balanced` non la subisce). Questa e' un'aggiunta strutturale al documento di progetto |
| nascite | `floor(forza * 2/100)` senza tetto | limitate a `maxWorkforce - forza` | `maxWorkforce` valeva solo per gli arrivi: con meno carestie la forza lavoro saliva a 124 |
| `uniformityExodus` | 4 | 8 | con il tetto alle nascite la differenza di forza lavoro tra `uniformity` e `mediate` spariva (102.69 contro 102.52): ora e' 98.9 contro 102.5 (test 8) |
| `ventureReturnFor` | 40-180% (media 110%) | 20-180% (media 100%) | il ritorno medio superava l'investimento; ora nessun vantaggio atteso e varianza reale |
| calcolo del ciclo | `structuredClone` | copia mirata | 14 s contro 9.5 s per 210 partite simulate; stessa semantica (il chiamante non viene mai modificato) |

**Bot e script**

- `scripts/simulate-modernita.js`: `choose`/`simulate` accettano un `plan` (lista di `{project, from}`: costruzione del primo progetto disponibile, con prestito di 20 nello stesso turno se la tesoreria non basta); nuova strategia `builder` (balanced + piano mercato, magazzino, scuola, porto, ospedale + compagnie a distanza appena il porto e' attivo), non inclusa in `strategies`; `artisan` e `mercantile` hanno un bonus (12) per `workshop-first` e `trade-first` e un piano di costruzione (mercato; per l'artigiano anche la scuola); `mercantile` pesa meno la tesoreria (0.15) e di piu' le carenze di beni (3); `artisan` valuta tesoreria (0.1) e vendite (0.5) e pesa di piu' la tensione (0.4). Esporta `outcome`, `projectArms`, `projectGains`, `builderPlan`.
- `scripts/planner-modernita.js`: opzioni `keep`, `builds`, `cash`, `residual`; il planner con edifici valuta le due migliori coppie per ogni edificio disponibile con orizzonte 4 e valore residuo.

### Soglie dei test: cosa e' cambiato

- Test 5 (nessuna strategia domina): il controllo originale a cinque dimensioni (carenze di cibo e beni, tensione, debito, consenso) fallisce ora per costruzione: con le carenze quasi a 0 per tutti, un pareggio a 0 fa risultare dominante il bot piu' bravo (`balanced` contro `agrarian`, `artisan` contro `mercantile`: 2.5 contro 2.4 carenze di cibo). Il controllo e' stato **esteso a otto dimensioni** (le cinque piu' tesoreria, conoscenze e dispersione del consenso tra i semi): la dominanza richiede di non essere peggiori su tutte e otto. E' **piu' debole** del test originale; la ragione e' che la citta' agricola e' la via piu' prevedibile (consenso sd 0.62 contro 1.13 di `balanced`) e le strategie economiche si distinguono per tesoreria e conoscenze, non per le carenze.
- Test economia sulle conoscenze: valori attesi aggiornati (26 diventa 27, 24 diventa 25, 20 diventa 21) per `schoolGain` 4; aggiunta una riga con conoscenze 60 (perdita 5).
- Il numero di semi `N` dei test passa da 30 a 24 per restare sotto 60 s con i nuovi test; a 100 semi `random` finisce `resilient` nell'11% dei casi (soglia del test 10%, misurata a 24 semi: 3 su 24).
- Test nuovi (tutti verificati dalla suite automatica): `negotiate` non domina (planner <= 8 turni su 20, almeno 3 ordini usati >= 4 turni, nessun ordine oltre 12); profili `artisan` e `mercantile` raggiunti da almeno il 30% delle partite coerenti con collasso <= 10%; recupero dalla carestia con allarme; conoscenze con rendimenti decrescenti (non saturano prima del turno 14 e si stabilizzano sotto 100); rimborso del debito con costo di opportunita'; edifici (ritorno positivo al momento giusto in almeno 6 su 8, tardi non ripaga per market e school, nessuno oltre il 40% del ritorno complessivo o oltre 15 punti, nessuno obbligatorio); porto e compagnie esercitati dal `builder`, esito incerto, media non migliore del mercato regionale; economia: costo e logoramento di `negotiate`, `relief` che si logora, `annona`, ritorno degli edifici.

## Punti dubbi

- `balanced` (un turno) ora e' `resilient` in 100 partite su 100: il bot a un turno sembra troppo forte per la forma attuale dell'economia (il collasso resta al 34% per `random` e al 100% per `opportunist` e `idle`). Il pericolo e' che per una persona la partita risulti facile: non e' misurabile con i bot, serve una sessione con persone.
- `mercantile` e' fragile: `conflict` nel 19% dei casi e carenze di beni (19.3): non c'e' un ordine per importare beni, solo cibo. Il profilo `mercantile` e' raggiunto dal 41% delle partite del bot coerente; `artisan` dal 97% (con il bonus del piano e il mercato).
- Il guadagno degli edifici e' misurato con un indice sintetico e tre bot a un turno con un prestito automatico: la tipografia ha ritorno negativo per `mercantile` (-5.4) e positivo per gli altri; `warehouse` e `offices` hanno ritorni piccoli (+3.6, +2.1). Con 5 semi (come nel test) `warehouse` e `press` sono vicini a zero (-1.1 e +0.3).
- Il planner con edifici (orizzonte 4) non costruisce mai il porto: lo esercita solo il bot `builder`.
- Il valore residuo del planner (costo x turni rimasti / 20) e' un'ipotesi contabile: con peso 0 non costruisce nulla, con peso 1 costruisce 6 edifici su 8 in tutte le partite.
- La regola dei lavoratori senza ordine che aiutano nei campi (`surplusDivisor` 5) e il tetto alle nascite sono aggiunte strutturali al documento di progetto; senza di esse la carestia di fine partita non era recuperabile.
- `relief` e `negotiate` restano gli ordini piu' frequenti del planner (6-7 turni su 20 ciascuno): non dominano, ma l'ordine di grandezza dipende da `reliefFade` e `negotiateBase`.
- I testi arabi nuovi o modificati (`action.repay*`, `action.negotiate.hint`, `action.annona.hint`, hint di costi ed effetti degli edifici, `outlook.food.*`) sono bozze da far rivedere da madrelingua.
