# Bilanciamento di Modernita

Nota sui testi: AR da revisionare da madrelingua. I testi arabi in `games/modernita/locales/ar.json` sono una bozza e non sono stati rivisti. Vale anche per le 103 chiavi di interfaccia aggiunte nella fase D (scritte in arabo, ma non riviste): `reason.*`, `cover.*`, `social.*`, `group.<id>.request`, `danger.*`, `board.*`, `summary.*`, `fact.*`, `chapter.*`, `bar.*`, `order.*` e simili.

Misure e ritarature del motore `games/modernita` ottenute con i bot di `scripts/simulate-modernita.js` e `scripts/planner-modernita.js`. Stato: motore e campagna verificati dalla suite automatica; nessun playtest con persone. I bot misurano la struttura (nessun deadlock, nessun dominio, differenze tra strategie), non il divertimento. I coefficienti non sono dati storici.

## Come si riproduce

- `npm run simulate -- 100`: 100 semi per ognuna delle 7 strategie (circa 40 s).
- `node scripts/planner-modernita.js 3 3`: planner con orizzonte di 3 turni sui semi 1-3.
- `npm test`: la suite Modernita usa N=30 semi e gira in circa 31 s (limite del documento di progetto: 60 s).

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

Planner (profondita 3), semi 1-3: tre partite `resilient`, profilo agrarian, consenso 77-83, tensione 19-28, debito 0. Non costruisce quasi nulla (solo `market` nel seme 3) e usa `negotiate` in 17-19 turni su 20: vedi punti dubbi.

## Misure dei test di bilancio (N=30, semi 1-30)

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

## Ritarature rispetto al documento di progetto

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

## Punti dubbi

- `negotiate` e' quasi sempre scelto (17-19 turni su 20 dal planner): costa solo 2 unita' di capacita' delle botteghe. Va riconsiderato prima di una sessione con persone.
- I bot a uno e tre turni non costruiscono quasi mai: il valore degli investimenti (scuola, tipografia, porto) non e' misurato dalle simulazioni. `venture` non e' mai esercitato dai bot, perche' richiede il porto.
- Le conoscenze saturano a 100 in 15 turni con scuola e tipografia attive (+3 ciascuna).
- La partita `balanced` ha ancora carenze di cibo (43 in media) a fine partita, quando la forza lavoro e' al massimo e scatta la carestia; il bot non pianifica le importazioni.
- Il debito non diminuisce mai (come in Guerra): nessun ordine lo rimborsa.
