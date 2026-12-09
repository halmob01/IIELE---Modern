# Progetto del pack `games/modernita` — specifica per l'implementazione

Stato: progetto, non implementato. Base: branch `pr1-gameplay-modernita` @ 3ad0da9 (baseline RC6). Questo documento traduce [GAMEPLAY.md](GAMEPLAY.md), punto 2 di "Implementazione", in una specifica eseguibile. I passi 3 e 4 (UI e area docente) sono descritti solo come fasi successive.

Destinatario: un agente implementatore. Segui le fasi in ordine. Ogni fase termina con `npm test` verde e un commit. Le formule sono **coefficienti iniziali da tarare**: puoi cambiare i numeri in `params`, nel catalogo, nella tabella delle azioni e nei livelli, ma non le strutture, i nomi pubblici o il contratto. Ogni ritaratura va annotata in `docs/BILANCIAMENTO-MODERNITA.md`.

---

## 0. Vincoli non negoziabili

1. **Non modificare** `src/`, `games/guerra-totale/`, `references/`, `tests/guerra-*`, `scripts/*-guerra.js`. La suite Guerra deve restare verde: è la regressione del nucleo.
2. Solo ESM, Node 22+, nessuna dipendenza npm, nessun servizio esterno, nessuna credenziale, nessun Supabase.
3. Aritmetica intera nel `ledger` (`src/economy/ledger.js` rifiuta valori non interi o negativi): usa `Math.floor`, `Math.ceil` e `Math.round` prima di ogni `add` e `take`.
4. Determinismo: nessun `Math.random`, nessuna data. La casualità viene solo da `draw(seed,index)`, copiata da `games/guerra-totale/campaign.js`.
5. Nessuna mutazione: `cycle`, `preview`, `previewOrder` e `outlook` non modificano l'argomento (`structuredClone` in ingresso, come in Guerra).
6. Contenuto storico: nessun ordine, dilemma o effetto premia conquista, sfruttamento coloniale o persecuzione. Vietati gli id che contengono `conquest`, `slave`, `persecut`, `colon` (un test lo verifica). Il realismo sta nei costi e nei testi, non nei bonus.
7. I coefficienti non sono dati storici. Scrivilo in testa a `economy.js`, come fa Guerra.
8. Non dichiarare nei documenti che il gioco è giocabile, approvato o testato da persone. Puoi dire solo "verificato dalla suite automatica".

## 1. File da creare

```
games/modernita/economy.js         dominio economico: initial, cycle, params, catalogue, groupsByLevel
games/modernita/campaign.js        contratto: start, current, available, outlook, preview, previewOrder, advance, summary
                                   e inoltre: levels, calendar, actions, dilemmas, objectives, chapterReward, ending, profile, facts
games/modernita/locales/it.json    testi (fase C)
games/modernita/locales/ar.json    testi (fase C), bozza da revisionare
scripts/simulate-modernita.js      bot sul motore reale, stessa forma di simulate-guerra.js
scripts/planner-modernita.js       bot con orizzonte, stessa forma di planner-guerra.js
tests/modernita-economy.test.js
tests/modernita-campaign.test.js
tests/modernita-balance.test.js
tests/modernita-i18n.test.js       (fase C)
docs/BILANCIAMENTO-MODERNITA.md    misure delle simulazioni e ritarature
```

In `package.json` aggiungi soltanto `"simulate": "node scripts/simulate-modernita.js"`. Lo script `test` (`tests/*.test.js`) raccoglie già i nuovi file.

---

## 2. Corrispondenze con Guerra totale

| Guerra totale | Modernità | Note |
|---|---|---|
| `mobilized` (sottratti alla forza lavoro) | nessuno; `workforce` cambia con `reconcilePopulation` | la peste è disponibilità e ripresa demografica, non mobilitazione |
| `frontDemand` + `gaps.front` | `externalDemand` + `trade.sold` | nessun obbligo di esportare: nessuna carenza, nessuna pressione |
| `militaryShare` | `exportShare` (quota della produzione di botteghe destinata al commercio) | |
| `supplies` | `trade` (merci di scambio) | |
| `civil` | `goods` (beni artigianali) | |
| `materials`, `food`, `cash` | invariati (`cash` = tesoreria cittadina) | |
| ruoli `farm/industry/transport/construction/services` | `farm/workshops/trade/construction/services` | fallback `services` |
| `school: 'school'/'hospital'` | regimi persistenti `labor`, `guild`, `press` | stesso meccanismo: un ordine imposta, lo stato conserva |
| `organization` | `knowledge` (conoscenze, 0–100) | scuola e tipografia: accesso a ordini, resa, conflitti |
| `pressure.{food,civil,front}` | `pressure.{food,goods}` | |
| `relations` (5 gruppi fissi) | 7 interessi che compaiono per livello | |
| catalogo rail/factory/hospital | 8 progetti (§3.2) | un solo cantiere alla volta (vincolo del nucleo) |
| finali | stessi id, più `profile` neutro | |

---

## 3. `games/modernita/economy.js`

Import: `allocate`, `reconcilePopulation` da workforce; `projects`; `quote` da market; `shift` da relations; `ledger`. Usa `settle` solo per le importazioni di viveri, come in Guerra.

### 3.1 Stato iniziale

```js
export function initial(){return {
 stocks:{food:60,materials:30,goods:20,trade:5,cash:60},
 debt:0, price:100, workforce:80, knowledge:5,
 labor:'bargain', guild:'none', press:'none', fiscal:'old',
 venture:0,                       // rendimento di una compagnia a distanza, incassato al turno dopo
 projects:projects.initial(),
 consent:65, tension:20,
 pressure:{food:0,goods:0},
 relations:{owners:60,peasants:50,clergy:60,artisans:60,merchants:55,laborers:50,technicians:50}
};}
```

Regimi ammessi: `labor` ∈ `bound|bargain|mobile`; `guild` ∈ `none|protect|open`; `press` ∈ `none|free|regulate` (`none` finché la tipografia non esiste); `fiscal` ∈ `old|reform|farmed`.

```js
export const groupsByLevel=[['owners','peasants','clergy','artisans'],['merchants','laborers'],['technicians'],[],[],[]];
export const visibleGroups=level=>groupsByLevel.slice(0,level+1).flat();
```

### 3.2 Catalogo dei progetti

Deve passare `projects.validate` (id minuscoli; `cost`, `work`, `crew`, `maintenance` interi; `requires` esistenti).

| id | cost | work | crew | maint. | requires | effetto se attivo (condizione > 0) |
|---|---:|---:|---:|---:|---|---|
| `market` | 15 | 8 | 4 | 1 | — | logistica +6; entrate +2; prezzo −1 per turno |
| `warehouse` | 18 | 10 | 5 | 2 | — | niente deperimento dei viveri |
| `hospital` | 18 | 10 | 5 | 2 | — | morti per epidemia 4 invece di 8; tensione −1 |
| `school` | 20 | 10 | 5 | 2 | — | conoscenze +3/turno |
| `bank` | 25 | 12 | 6 | 2 | `market` | interessi `debt/30` invece di `/20`; prestito massimo 40 |
| `press` | 22 | 10 | 5 | 2 | `school` | conoscenze +3/turno; alla costruzione `press` passa da `none` a `free` |
| `port` | 30 | 16 | 8 | 3 | `market`,`warehouse` | logistica +10; abilita `venture` |
| `offices` | 25 | 12 | 6 | 3 | — | entrate +4; pressioni −1 extra quando la carenza è nulla |

`port` è un fondaco o una compagnia di commercio, non una flotta né una colonia.

### 3.3 Parametri

```js
export const params={
 foodPer100:35, goodsPer100:15,          // fabbisogno = ceil(workforce*X/100)
 workshopYield10:15,                     // resa ×10: output=floor(capacity*(15+floor(knowledge/25))/10)
 materialsBase:[8,8,7,7,6,6],            // per livello
 incomeBase:6, officeCost:8,
 wageCost:{bound:0,bargain:4,mobile:2},
 farmYield:{bound:100,bargain:100,mobile:90},
 arrivals:{bound:0,bargain:1,mobile:3}, departures:{bound:4,bargain:1,mobile:0},
 birthsPer100:2, maxWorkforce:110,
 spoilFrom:50, maintenanceCost:6, ventureStake:15,
 drift:1                                  // erosione del consenso dal livello 2, come "weariness"
};
```

### 3.4 `cycle(state, policy={}, context={})`

Contesto (valida come Guerra e lancia `Error('invalid context')`): `externalDemand` (intero ≥0, default 6), `harvestPercent` (0–150, default 100), `level` (0–5, default 0), `epidemic` (bool), `famine`, `revolt`, `creditCrisis` (bool, crisi da event-deck), `ventureReturn` (0–200, default 100).

Politica (valida e lancia `Error('invalid <chiave>')`; **una chiave sconosciuta lancia** `Error('unknown policy: '+k)`): `work{farm,workshops,trade,construction}`, `exportShare` 0–100 (default 30), `borrow` 0–30 (0–40 con `bank` attiva), `tax` (0 o 8), `relief` 0–10, `negotiate`, `maintenance`, `annona`, `importFood`, `venture`, `mediate`, `services`, `patronage`, `regional`, `uniformity` (bool), `project` (id del catalogo), `labor`, `guild`, `press`, `fiscal` (valori ammessi in §3.1).

Ordine della risoluzione. Ogni passo usa il ledger `l` e la variabile `active(id)` calcolata dopo la manutenzione.

1. **Finanza e regimi**
   - Incassa `s.venture` (`l.add('cash',s.venture)`, poi `s.venture=0`). `borrow`: aggiunge cassa e debito.
   - Cambio di regime (solo se diverso dal valore corrente): `labor` costa 0; `guild` costa 4; `press` costa 0 e lancia un errore se `press==='none'` nello stato; `fiscal:'reform'` costa 6 una volta; `fiscal:'farmed'` dà +12 una volta e aggiunge `price +3`. Se la cassa non basta lancia un errore, come la scuola in Guerra.
   - `project`: `projects.start`, poi `projects.maintain` e `active`, come in Guerra. Alla prima costruzione completata di `press` imposta `s.press='free'`.
   - `patronage`: −10 cassa (errore se manca), conoscenze +5. `uniformity`: imposta `s.press='regulate'` se la tipografia esiste.
2. **Lavoro**: `allocate(s.workforce, roles→{request:policy.work?.[id]??default, capacity:s.workforce}, 'services')`, con ruoli `farm,workshops,trade,construction` e default `[28,16,16,6]`. Avanza il cantiere con `construction`. `maintenance`: −6 cassa.
   `logistics = trade*3 + (maintenance?5:0) + (market?6:0) + (port?10:0) + (regional?4:0)`.
3. **Produzione**
   - `harvest = floor(farm*harvestPercent/100*farmYield[labor]/100)` → `food`.
   - `materials += floor(farm/4) + materialsBase[level] + floor(services/4)`.
   - `capacity = min(max(0, workshops + (guild==='open'?4:0) - (revolt?4:0) - (negotiate?2:0)), stock materials)`; si consuma.
   - `output = floor(capacity*(params.workshopYield10+floor(knowledge/25))/10)`; `exported=floor(output*exportShare/100)` → `trade`; il resto → `goods`. Con `guild==='protect'` l'output perde 2 (minimo 0): stabilità per gli artigiani, meno beni.
4. **Distribuzione e scambio**
   - `foodNeed=ceil(workforce*foodPer100/100)`, `goodsNeed=ceil(workforce*goodsPer100/100)`.
   - `foodTransport=min(logistics,foodNeed)`. `importFood` è identico a Guerra (`quote`/`settle`, `importCapacity=min(10,max(0,logistics-foodTransport))`).
   - `food=l.take('food',foodTransport)`, `goodsUsed=l.take('goods',goodsNeed)`; `foodGap`, `goodsGap`.
   - Esportazione: `q=quote({supply:stock trade, demand:externalDemand, minPrice:2, maxPrice:5, spread:1, importFloor:6, exportCapacity:max(0,logistics-foodTransport), importCapacity:0})`; `sold=min(stock trade, externalDemand, q.exportCapacity)`; `revenue=sold*q.salePrice`; `l.take('trade',sold)`. Il guadagno va ai mercanti: la città incassa dazi `floor(revenue/2)`. **Il venduto mancante non è una carenza.**
   - `venture`: −`ventureStake` dalla cassa; `s.venture=floor(ventureStake*ventureReturn/100)`.
5. **Deperimento**: senza `warehouse`, `spoiled=floor(max(0,food-spoilFrom)/4)` va tolto (uscita nel ledger).
6. **Bilancio cittadino**
   - Entrate: `incomeBase + floor(goodsUsed/2) + dazi + (tax?8:0) + (market?2:0) + (offices?4:0) + (fiscal==='reform'?4:0)`.
   - Uscite: `officeCost + floor(construction/3) + wageCost[labor] + relief + (annona?5:0) + (mediate?4:0) + (services?6:0)`. Ciò che non si riesce a pagare diventa debito (come Guerra).
   - Interessi `ceil(debt/(creditCrisis?12:active('bank')?30:20))`.
   - `price=max(80, price + foodGap*2 + goodsGap + ceil((borrow+unpaid)/5) - 2 + (guild==='protect'?1:0) - (market?1:0) - (annona?3:0))`.
7. **Conoscenze**: `knowledge = clamp(knowledge + (school?3:0) + (press?3:0) - (press==='regulate'?2:0) - ((!school&&!press)?1:0) - (uniformity?4:0))`.
8. **Effetti sociali**
   - `pressure`: come Guerra, sulle chiavi `food` e `goods` (0–4, +1 con carenza, −1 senza; −1 in più con `offices`).
   - `confessional = level>=4 ? max(0, floor(knowledge/30) + (press==='free'?1:0) - (mediate?3:0) - (uniformity?3:0)) : 0`.
   - `health=(hospital?5:0)`.
   - `tension = clamp(round(tension + 0.65*( (tax?2:0) + ceil(foodGap/3) + goodsGap + floor(max(0,price-100)/25) + ceil(max(0,pressure.food-1)/2) + ceil(max(0,pressure.goods-1)/2) + confessional + (labor==='bound'?1:0) + (guild==='open'?1:0) + (fiscal==='reform'?1:0) + (uniformity?2:0) - round(relief*.7) - (negotiate?5:0) - floor(health/5) - (services?2:0) ) + (50-tension)*0.035))`.
   - `calm = foodGap===0 && goodsGap===0`.
   - `losses = (tax?1:0) + ceil(foodGap/5) + ceil(goodsGap/6) + (tension>=60?1:0) + (level>=2?drift:0) + (fiscal==='farmed'?1:0)`.
   - `gains = (health>0?2:0) + (negotiate?2:0) + floor(relief/4) + (calm?1:0) + (patronage?1:0) + (services?2:0)`.
   - `consentChange = round(gains*(100-consent)/40) - losses` (rendimenti decrescenti, come Guerra).
   - Relazioni: applica `shift` **solo ai gruppi in `visibleGroups(level)`**. Valori iniziali:

     | gruppo | delta per turno |
     |---|---|
     | owners | `labor bound +2, mobile −2`; `fiscal reform −3`; `annona −1` |
     | peasants | `labor bound −3, bargain +1`; `−ceil(foodGap/4)` |
     | clergy | `mediate +2`; `uniformity +3`; `patronage +2`; `fiscal reform −2` |
     | artisans | `guild protect +2, open −3`; `−ceil(goodsGap/4)` |
     | merchants | `floor(revenue/10)`; `annona −2`; `venture +2`; `fiscal farmed +2` |
     | laborers | `relief/2` (floor); `guild open +2`; `−ceil(foodGap/4)` |
     | technicians | `press active +1`; `press regulate −3`; `uniformity −10` |

9. **Popolazione** (`reconcilePopulation`): `births = foodGap===0 ? floor(workforce*birthsPer100/100) : 0`; `deaths = ceil(foodGap/5) + (epidemic ? (hospital?4:8) : 0)`; `arrivals = workforce>=maxWorkforce ? 0 : arrivals[labor] + (guild==='open'?1:0) + (consent>=60?1:0)`; `departures = departures[labor] + (tension>=60?2:0) + (uniformity?4:0)`. Limita `deaths+departures` per non violare l'invariante del nucleo. `s.workforce=closing`.

Ritorna:

```js
{state, ledger, allocation, gaps:{food,goods}, trade:{demand,sold,revenue,tolls,unsold},
 needs:{food,goods,external}, population, confessional, spoiled, completed, health, unpaid, consentChange}
```

---

## 4. `games/modernita/campaign.js`

Copia la struttura di `games/guerra-totale/campaign.js`: stesse firme, stessa `draw`, stessi controlli. Cambia solo il dominio.

### 4.1 Livelli e calendario

```js
// [id, anni dei turni, domanda esterna di base, turni con epidemia (indice locale)]
export const levels=[
 ['recovery',[1355,1365,1385],6,[1]],
 ['towns',[1400,1420,1440],10,[0]],
 ['credit',[1455,1465,1475,1485],14,[]],
 ['oceans',[1495,1505,1512,1518],18,[]],
 ['reform',[1522,1530,1540,1547],16,[]],
 ['state',[1560,1590],14,[]]
];
```

`calendar` ha 20 voci `{id, year, level, externalDemand, epidemic, season, index, news:'news.'+index}`. Gli anni crescono in modo stretto da 1355 a 1590 (verificato da un test). Le epidemie sono ricorrenze della peste e restano didascaliche: non hanno date esatte per tutte le città.

### 4.2 Ordini

La regola di Guerra resta invariata: due ordini distinti e prima chiave di `policy` diversa (quindi un solo piano di lavoro, un solo cantiere, una sola quota di esportazione, un solo regime per tipo).

| id | min | policy | ulteriori condizioni in `available` |
|---|---:|---|---|
| `farm-first` | 0 | `work(36,12,12,6)` | |
| `workshop-first` | 0 | `work(22,24,14,6)` | |
| `trade-first` | 0 | `work(24,12,24,6)` | |
| `balanced` | 0 | `work(28,16,16,6)` | |
| `loan` | 0 | `{borrow:20}` | `debt<100` |
| `tax` | 0 | `{tax:8}` | |
| `relief` | 0 | `{relief:8}` | `cash>=8` |
| `negotiate` | 0 | `{negotiate:true}` | |
| `maintenance` | 0 | `{maintenance:true}` | `cash>=6` |
| `build-market` | 0 | `{project:'market'}` | `canStart` |
| `build-warehouse` | 1 | `{project:'warehouse'}` | `canStart` |
| `build-hospital` | 1 | `{project:'hospital'}` | `canStart` |
| `annona` | 1 | `{annona:true}` | `cash>=5` |
| `import-food` | 1 | `{importFood:true}` | `market` attivo |
| `home-market` | 1 | `{exportShare:15}` | |
| `export` | 1 | `{exportShare:60}` | |
| `build-school` | 2 | `{project:'school'}` | `canStart` |
| `build-bank` | 2 | `{project:'bank'}` | `canStart` |
| `build-press` | 2 | `{project:'press'}` | `canStart` |
| `guild-protect` | 2 | `{guild:'protect'}` | diverso dal regime corrente |
| `guild-open` | 2 | `{guild:'open'}` | diverso dal regime corrente |
| `patronage` | 2 | `{patronage:true}` | `cash>=10` |
| `build-port` | 3 | `{project:'port'}` | `canStart` e `knowledge>=15` (cartografia) |
| `venture` | 3 | `{venture:true}` | `port` attivo e `cash>=15` |
| `mediate` | 4 | `{mediate:true}` | |
| `press-free` | 4 | `{press:'free'}` | tipografia costruita e regime diverso |
| `press-regulate` | 4 | `{press:'regulate'}` | tipografia costruita e regime diverso |
| `build-offices` | 5 | `{project:'offices'}` | `canStart` |
| `services` | 5 | `{services:true}` | `cash>=6` |

`startPolicy=()=>({work:{farm:28,workshops:16,trade:16,construction:6},exportShare:30})`. Come in Guerra, `preview` conserva nella politica persistente solo `work` ed `exportShare`.

Gruppi per settore, da usare nell'interfaccia (fase D; esportali già come `sectors`): `farm` (farm-first, annona, import-food, build-warehouse), `workshops` (workshop-first, guild-*, home-market, export), `trade` (trade-first, build-market, build-port, venture, maintenance), `knowledge` (build-school, build-press, press-*, patronage), `city` (loan, tax, relief, negotiate, build-hospital, build-bank, build-offices, services, mediate). Un ordine può comparire in più settori.

### 4.3 Dilemmi

Le opzioni si fondono nella politica del turno, come in Guerra. Il campo `mobilized` non esiste più: `resolveDecision` restituisce soltanto `effects`. Il primo dilemma ha **tre** opzioni (`vincoli`, `contrattazione`, `mobilità`, come richiede GAMEPLAY.md); il codice e i bot devono iterare su `options` senza assumere che siano due.

| index | id | opzioni |
|---:|---|---|
| 0 | `labor` | `bound {labor:'bound'}`, `bargain {labor:'bargain'}`, `mobile {labor:'mobile'}` |
| 3 | `guilds` | `protect {guild:'protect'}`, `open {guild:'open'}` |
| 7 | `credit` | `patronage {patronage:true}`, `workshops {work:{farm:22,workshops:26,trade:12,construction:6}}` |
| 11 | `oceans` | `invest {venture:true}` (se `port` non è attivo: `{regional:true,exportShare:60}`), `regional {regional:true}` |
| 14 | `confessions` | `mediate {mediate:true}`, `uniformity {uniformity:true}` |
| 18 | `fiscal` | `reform {fiscal:'reform'}`, `farmed {fiscal:'farmed'}` |

Attenzione ai conflitti: un'opzione di dilemma può sovrascrivere un ordine del turno (ad esempio `workshops` sostituisce il piano di lavoro scelto). È voluto e va spiegato nei testi. `preview` non deve lanciare errori per questo.

`uniformity` non deve mai convenire nel complesso: abbassa la tensione subito (−3 per la confessionale), ma costa partenze, conoscenze e tecnici. Il test di bilanciamento lo verifica.

### 4.4 Contesto, crisi e prospettiva

- `crises=[{id:'famine',when:s=>s.stocks.food<20},{id:'revolt',when:s=>s.tension>=55},{id:'credit',when:s=>s.debt>=80}]`, scelte con `pick`, come Guerra.
- `externalDemand` del turno: `round(base*(0.8+0.4*draw(seed^0xf00d,index)))`.
- Raccolto: formula di Guerra (65–125) ×0.9 in caso di `famine`.
- `ventureReturn = 40 + floor(draw(seed^0x0cea,index)*141)` (40–180, media circa 110). È ignoto al giocatore.
- `contextFor(s,t)`: `{externalDemand, harvestPercent, level, epidemic:t.epidemic, famine, revolt, creditCrisis, ventureReturn}`.
- `outlook(s)`: `{externalDemand, foodNeed, goodsNeed, harvest:'poor'|'fair'|'good', epidemic, ventureRisk:'high'}`. Non modifica lo stato.
- `previewOrder`: stessa logica di Guerra; le chiavi di confronto sono `food, goods, trade, cash, consent, tension`.

### 4.5 Obiettivi di capitolo, allarme, finali

```js
export const objectives={
 recovery:(e)=>e.workforce>=80,
 towns:(e,h)=>h.filter(x=>x.gaps.goods===0).length>=2,
 credit:(e)=>e.debt<50&&e.knowledge>=15,
 oceans:(e)=>e.tension<55,
 reform:(e)=>e.tension<60&&e.consent>=40,
 state:(e)=>e.debt<60&&e.consent>=45
};
export const chapterReward=3;
const stress=(e,g)=>e.tension>=85||e.consent<=10||(e.stocks.food===0&&g.food>=12)||e.workforce<50;
```

Allarme e collasso sono identici a Guerra: tre turni di stress consecutivi, che calano di 1 quando lo stress manca. Gli obiettivi si verificano all'ultimo turno di ogni livello, cioè agli indici 2, 5, 9, 13, 17 e 19.

`ending(s)`: `collapse` se collassata; `conflict` se `tension>=65`; `debt` se `debt>=70`; `resilient` se `consent>=55 && tension<40`; altrimenti `strained`. Il campo `organization` di Guerra non esiste più.

`profile(s)` è **indipendente dal finale e senza giudizio di valore**. Somma `allocation` su tutta la storia (salva `allocation` in ogni voce di `history`) e restituisce `agrarian` se `farm` vale almeno il 45% del lavoro assegnato a farm, workshops e trade; altrimenti il settore più grande tra `workshops` (`artisan`) e `trade` (`mercantile`), se vale almeno il 35%; altrimenti `mixed`.

Voce di `history`: quella di Guerra, con `after:{consent,tension,debt,food,goods,trade,cash,workforce,knowledge}` più `allocation`, `trade` (l'oggetto `trade` del ciclo) e `population`.

`facts(s)`: `foodShortTurns`, `goodsShortTurns`, `peakTension`, `lowestConsent`, `finalDebt`, `built`, `regimes:{labor,guild,press,fiscal}`, `topOrders`, `chapters`, `exportedTotal`, `workforce:{initial,final}`, `knowledge:{initial,final}`, `series:[{consent,tension,food,workforce}]`.

`summary(s)` = `{finished, collapsed, ending, profile, turns, initial, final, history, facts}`. Lo stato `start(seed)` vale `{version:1, game:'modernita', seed, index:0, economy:initial(), history:[], policy:startPolicy(), alarm:0, collapsed:false}`.

---

## 5. Test

### 5.1 `tests/modernita-economy.test.js`
1. Conservazione (`opening+in-out=closing`, chiusure ≥0), determinismo, nessuna mutazione; la somma di `allocation` è uguale a `workforce`.
2. Una chiave di politica sconosciuta lancia un errore; i valori di regime non validi lanciano un errore.
3. I regimi persistono: `cycle(initial(),{labor:'mobile'})` → lo stato ha `labor==='mobile'` anche dopo un secondo `cycle` senza politica.
4. Popolazione: `mobile` fa crescere `workforce` più di `bound` in 5 cicli identici; un'epidemia riduce `workforce`; con `hospital` attivo i morti per epidemia sono 4.
5. Conoscenze: con `school` e `press` attive crescono di 6 per turno (meno la regolazione); senza nessuno dei due calano.
6. Confessionale: è 0 al livello 3 e >0 al livello 4 con `knowledge>=30` e `press:'free'`; `mediate` la riduce.
7. L'esportazione non genera carenze: con `externalDemand:50` e nessuna merce, `gaps` non contiene chiavi diverse da `food` e `goods` e la tensione non sale per quel motivo.
8. Il magazzino elimina il deperimento: con `food:100` si ha `spoiled>0` senza `warehouse` e `spoiled===0` con `warehouse` attivo.
9. Il debito non pagato diventa debito; il consenso ha rendimenti decrescenti (test di Guerra adattato).
10. I gruppi non visibili non cambiano al livello 0 (`merchants` e `technicians` restano invariati).

### 5.2 `tests/modernita-campaign.test.js`
Porta tutti i test di `guerra-campaign.test.js` adattando i nomi, più:
- `calendar.length===20`, 6 livelli, anni strettamente crescenti, `calendar[0].year===1355`, ultimo anno ≤1600.
- Il dilemma 0 ha 3 opzioni e ognuna è accettata da `preview`.
- Gli obiettivi stanno agli indici `[2,5,9,13,17,19]` (con il bot `balanced` che non collassa).
- Nessun id di ordine, dilemma od opzione corrisponde a `/conquest|slave|persecut|colon/`.
- `available` per livello: `venture` assente senza `port`; `press-*` assenti senza tipografia; `build-port` assente con `knowledge<15`.
- Il replay del log comandi riproduce lo stato identico.
- `profile` restituisce uno dei 4 valori; `summary.facts.series.length===history.length`.

### 5.3 `tests/modernita-balance.test.js` (soglie da tarare)
Strategie in `simulate-modernita.js`: `agrarian`, `artisan`, `mercantile`, `balanced`, `opportunist`, `random`, `idle` (punteggi analoghi a Guerra; `agrarian` premia `food` e un basso `goodsGap`, `artisan` premia `goods` e `knowledge`, `mercantile` premia `trade.sold`, `cash` e un basso `debt`). Con N=30 seed:
1. Nessun deadlock: ogni partita termina a 20 turni o collassa (≥3 turni).
2. Il planner (profondità 3, seed 1 e 2) non collassa mai.
3. `random`: collasso >0 e `resilient` <10%; peggiore di `balanced` sulle carenze ×1,3.
4. `idle` è peggiore di `balanced` su consenso e tensione.
5. Almeno 3 finali distinti; nessuna delle strategie `agrarian/artisan/mercantile/balanced` domina un'altra su tutte le dimensioni (carenze, tensione, debito, consenso).
6. **La città agricola non è un fallimento**: `agrarian` ha profilo `agrarian` in almeno metà dei casi, collasso ≤10% e almeno un finale `resilient` o `strained`.
7. **Nessun premio per la compagnia a distanza**: con il bot `balanced` forzato su `invest` rispetto a `regional` al dilemma 11, la differenza media del consenso finale è ≤5 punti e la tensione media non è più bassa.
8. **`uniformity` non conviene**: rispetto a `mediate`, il consenso medio finale non è più alto e `workforce` e `knowledge` medi finali sono più bassi.
9. Tempo totale della suite Modernità <60 s. Se si supera, riduci N o la profondità del planner, non i controlli.

Se un test non passa, **ritara i coefficienti** e annota la misura in `docs/BILANCIAMENTO-MODERNITA.md`. Non indebolire una soglia senza scriverne il motivo in quel file.

---

## 6. Fasi per l'agente implementatore

**A. Motore** — `economy.js` e `tests/modernita-economy.test.js`. Commit: "Modernità: dominio economico".

**B. Campagna e bilanciamento** — `campaign.js`, `simulate-modernita.js`, `planner-modernita.js`, i test della campagna e del bilanciamento, `BILANCIAMENTO-MODERNITA.md` con l'output di `npm run simulate -- 100`. Commit: "Modernità: campagna a 20 turni e simulazioni".

**C. Testi** — `locales/it.json` e `ar.json`, con test di parità tramite `validateDictionaries`. Chiavi minime: `news.0`…`news.19`; `action.<id>` e `action.<id>.hint`; `dilemma.<id>`, `dilemma.<id>.<option>`, `dilemma.<id>.<option>.effect`; `crisis.<id>`; `ending.<id>`; `profile.<id>`; `objective.<level>`; `level.<id>`; `group.<id>`; `project.<id>`; `resource.<stock>`; `indicator.<id>` e `indicator.<id>.explain`. Riprendi le chiavi d'interfaccia generiche di `guerra-totale/locales/it.json` (turn, confirm, home, tutorial e simili), cambiando i testi bellici.
   Regole per i testi: nessun personaggio; distinguere il contesto europeo, la città immaginaria e i casi documentati ("in molte città…", "a Firenze nel 1378…"); al livello IV dire esplicitamente che i profitti delle reti oceaniche poggiavano su conquista, lavoro forzato e schiavitù, e che la città ne riceve un accesso diseguale; i finali descrivono compromessi e non danno voti morali. L'arabo è una **bozza**: aggiungi in cima a `BILANCIAMENTO-MODERNITA.md`, o in un `docs/TESTI.md`, la nota "AR da revisionare da madrelingua". Commit: "Modernità: testi IT/AR (AR in bozza)".

**D. Interfaccia** (fuori da questo incarico, da avviare solo su richiesta) — `games/modernita/{index.html,app.js,board.js,scenes.js,style.css}`, partendo da `references/rc6` e sostituendo `classroom.js` (niente backend), Bottega e font non autorizzati. Mantieni i requisiti di AGGIORNAMENTO-RC6.md: anteprima, copertura dei fabbisogni, home, quattro schermate introduttive, primo turno guidato, salvataggio in localStorage con chiave `modernita.v1`, replay, ordini per settore, RTL. Test browser con Playwright, sul modello di `references/rc6/tests/guerra-browser.mjs`.

**E. Area docente e Supabase isolato** — dopo il playtest umano e l'audit, come indica GAMEPLAY.md §Implementazione 4.

## 7. Definizione di completato (fasi A–C)
- `npm test` verde: la suite Guerra non è stata toccata e la suite Modernità passa in meno di 60 s.
- `npm run simulate -- 100` gira senza errori e il suo output è riportato in BILANCIAMENTO-MODERNITA.md.
- Nessun file in `src/`, `games/guerra-totale/` o `references/` risulta modificato (`git diff --stat` lo conferma).
- README: aggiungi una riga che rimanda a questo documento e allo stato reale ("motore e campagna verificati dalla suite automatica; interfaccia non realizzata; nessun playtest").
