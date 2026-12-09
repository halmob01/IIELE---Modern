# MODERNITÀ — La città che cambia

Specifiche approvate come direzione generale: città europea immaginaria, 1350–1600, 20 turni, sei livelli, 45–60 minuti da verificare. Modello, non ricostruzione quantitativa. Partita locale, interfaccia mobile IT/AR, home, tutorial giocato, micronarrazione contestuale senza personaggi, verifica e area docente da integrare dopo il gameplay. Nessun nuovo motore.

## Ciclo invariato
Notizia storica o dilemma → due ordini compatibili → anteprima → risoluzione deterministica: allocazione del lavoro, produzione, trasporto/scambio, consumo, bilancio, progetti, effetti sociali → spiegazione delle conseguenze → turno successivo. Seed e registro delle scelte, salvataggio e ripresa. Progetti persistenti con manutenzione, scarsità e crisi recuperabili. Le azioni non devono ridursi a pulsanti con punti arbitrari.

## Campagna
| Livello | Turni | Contenuti | Sblocco indicativo |
|---|---:|---|---|
| I 1350–1400 | 3 | Ripresa dopo la peste, carenza di manodopera, contrattazione | lavoro agricolo/urbano, salari, scorte |
| II 1400–1450 | 3 | Città, manifatture, commercio regionale | mercato, botteghe, magazzini |
| III 1450–1490 | 4 | Credito, ceti mercantili, mecenatismo, stampa | banca, scuola, tipografia |
| IV 1490–1520 | 4 | Nuove reti marittime, accesso diseguale, conquista e sfruttamento coloniale | commercio a distanza, cartografia |
| V 1520–1550 | 4 | Riforma, circolazione dei testi, conflitti confessionali | mediazione, istruzione, regolazione della stampa |
| VI 1550–1600 | 2 | Fiscalità, amministrazione, poteri territoriali | uffici, servizi, negoziazione istituzionale |

I fenomeni non cominciano tutti alle date dei livelli; gli sblocchi sono strumenti didattici. Le trasformazioni non sono universali, inevitabili o sempre migliorative. Il gioco distingue contesto europeo, situazione della città immaginaria e singoli casi documentati. Niente bonus per sfruttamento, persecuzione o conquista.

## Stato e corrispondenze
Risorse: viveri, materie prime, beni artigianali, merci di scambio, tesoreria; debito/prezzi; forza lavoro; edifici e progetti; consenso/tensione, conoscenze e relazioni di gruppo. Il sistema di allocazione rimane quello importato: campi, botteghe/manifatture, commercio/logistica, costruzione, servizi. La quota di produzione civile/militare diventa ripartizione tra consumo interno e commercio. Non usare mobilitazione militare come meccanismo della peste: modellare disponibilità e ripresa demografica e contrattazione nel dominio moderno. Domanda esterna commerciale al posto del fronte, senza obbligo di esportare. Scuola e tipografia non sono meri bonus: modificano accesso a conoscenze, attività e conflitti. I gruppi sociali compaiono progressivamente come interessi (proprietari, contadini, artigiani, mercanti, clero, salariati, tecnici), non come classi rigide e mutuamente esclusive.

## Decisioni e feedback
Per ogni turno: breve contesto, due ordini, costi e conseguenze previste, esito effettivo e ragioni. Es. 1355: proprietari vogliono mantenere obblighi, lavoratori chiedono salari, città offre lavoro: scelta fra vincoli, contrattazione e mobilità con effetti su rendita, produzione, scorte e tensione. In seguito: protezione delle corporazioni vs apertura di nuove attività; destinazione del credito; investimento in istruzione e stampa; diversificazione commerciale; mediazione confessionale; fiscalità e servizi. Nessuna strategia dominante, niente finale che equipara modernizzazione a successo morale. Esito: confronto città iniziale/finale e spiegazione dei compromessi, anche se la città resta agricola.

## Implementazione
1. Importazione esatta del nucleo economico e gameplay di riferimento, mantenendo suite originaria.
2. Portare il contratto start/current/available/preview/advance/summary nel pack games/modernita, adattando solo il dominio storico; tests su 20 turni, determinismo, contabilità, costo/opportunità, sblocchi e strategie. Definire coefficienti tramite simulazioni, non presentarli come dati storici.
3. Riutilizzare UI, home, tutorial, salvataggio e CSS del gioco sorgente, sostituire le scene e le chiavi testuali; parità italiano/arabo e accessibilità.
4. Test di bilanciamento e playtest, poi verifica didattica e area docente con Supabase isolato; niente credenziali copiate, migrazioni o pubblicazione prima dell'audit.

Il presente commit importa il nucleo e il contratto, non dichiara completato il nuovo pack.
