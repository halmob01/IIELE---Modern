# Illustrazioni di Modernità (parte G)

Stato: bozza di lavoro, verificata dalla suite automatica e dal test browser. Le illustrazioni vanno riviste, per precisione storica e per resa grafica, da un docente. Il documento contiene le figure (G2), la tabella delle scelte, le voci nuove e la descrizione delle scene (G3-G5).

## Figure del periodo (G2)

Il kit ha 18 varianti di figura, quasi tutte d'epoca novecentesca. Verifica fatta con le silhouette nel tema `modernita` (screenshot letti):

| Variante | Giudizio per il 1350-1590 |
|---|---|
| `nessuna`, `donna`, `bambino`, `scialle`, `vestito` | accettabili come silhouette generiche; nessun segno d'epoca |
| `cappello_largo` | accettabile con riserva (cappello a falda larga, foggia non datata) |
| `mantello` | mantello accettabile, ma porta il cappello `fedora` (Novecento): non usato così |
| `cappello`, `cappotto`, `bastone`, `zaino`, `borsa`, `uomo_cappello` | esclusi: cappello fedora, cappotto, zaino, borsa a mano, berretto moderno |
| `clero` | escluso: porta una croce (nessun simbolo religioso) |
| `marinaio`, `soldato_guarnigione`, `soldatessa`, `dignitario` | esclusi: uniformi del 1917 |

Varianti aggiunte (bozza, tre in tutto; ne erano previste indicativamente quattro):

- `tunica`: uomo senza copricapo con l'abito `tunica` già nel kit (nessun nuovo disegno).
- `grembiule`: nuovo abito `grembiule` (tunica lunga con pettorina chiara); con `corpo: donna` diventa gonna.
- `cappuccio`: nuovo copricapo `cappuccio` con il mantello già nel kit; sostituisce il `mantello` con il cappello del Novecento.

Non servivano altre varianti: un quarto abito (`mantello` senza fedora) è già ottenuto da `cappuccio` o, per una figura singola, con `variante: mantello` e `cappello: null` nella scheda. Nessuna arma, nessun simbolo religioso o politico. Le pose esistenti (29) funzionano con le nuove varianti: il test della bottega compone ogni combinazione posa per variante per ruolo e valida i limiti del rig.

## Tabella delle scelte (G3)

Regola: riuso prima, creazione al minimo. Ogni voce del catalogo è stata controllata nel motore reale (tema `modernita`) prima di decidere. Le voci riusate non sono state modificate. Nessuna è "approvata": sono accettabili per una bozza da rivedere.

| Elemento di gioco | Simbolo usato | Epoca dichiarata nel catalogo | Perché accettabile | Limiti |
|---|---|---|---|---|
| Terreno di tutte le scene | `suolo` | generico XX secolo | linea d'orizzonte e terra senza segni d'epoca | l'etichetta del catalogo dice "XX secolo" ma il disegno è solo una linea di terra |
| Campo coltivato (scarsità o raccolto) | `mir-strisce-prima`, `mir-strisce-dopo` | campo a strisce, mir russo | strisce di campo aperto sono plausibili nel Tardo Medioevo; il paletto rosso del "dopo" segna la nuova divisione | il nome rimanda al mir russo (dopo il 1861): per il 1355-1590 vale solo come campo a strisce generico |
| Covoni nel campo | `mir-covone` | archetipo agricolo | forma senza epoca | nessuno rilevante |
| Magazzino dei viveri | `campagna-granaio` | villaggio contadino russo XVIII-XIX | casa di legno e paglia, plausibile per un deposito rurale | archetipo russo: non è un granaio dell'Europa occidentale |
| Carro | `campagna-carro` | villaggio contadino russo XVIII-XIX | carro a ruote di legno, plausibile | stesso limite |
| Sacchi di viveri | `campagna-sacchi` | villaggio contadino russo XVIII-XIX | oggetto senza epoca; il numero dei sacchi segue i viveri | nessuno rilevante |
| Banco di fiera e mercato | `campagna-banco-fiera` | villaggio contadino russo XVIII-XIX | banco con tettoia di legno, plausibile | archetipo russo |
| Edificio in cantiere o in rovina | `campagna-stalla-cantiere` | villaggio contadino russo XVIII-XIX | scheletro di legno: con due costruttori è un cantiere, con la foschia è una rovina | la rovina è ottenuta con la foschia, non con un disegno dedicato |
| Tettoia della scuola, ricovero dei malati | `campagna-stalla-finita` | villaggio contadino russo XVIII-XIX | semplice tettoia di legno | archetipo russo |
| Bottega artigiana | `ambiente-panetteria` | fine Ottocento - anni Venti (città russe) | è l'unica vetrina di bottega del catalogo | ANACRONISTICA: vetrina con insegna a kalač, di fine Ottocento. Accettata solo come bottega generica; da sostituire |
| Casse di merce | `oggetto-cassa` | generico XX secolo | cassa di legno comune | sul fianco può comparire un cartello in cirillico (legato alle crisi del 1917): non adatto a un testo del Quattrocento |
| Documenti, lettera, foglio stampato | `citta-lettera` | archetipo | busta con sigillo e moneta | la busta postale è tarda: usata anche come "foglio" della stampa |
| Registro del credito, della banca, dello Stato | `mir-registro` | villaggio russo dopo il 1861 | libro e cassetta dei pagamenti, senza testo leggibile | il riferimento storico è russo e successivo al 1861 |
| Pozzo della città | `mir-pozzo` | campagna russa dell'Ottocento | pozzo a bilanciere, archetipo | archetipo ottocentesco |
| Scuola in muratura e ospedale | `luogo-tenuta` | Ottocento (Russia europea) | casa di pietra con portico: legge "edificio importante" | NEOCLASSICA (Ottocento): non è un edificio del 1355-1590 |
| Uffici e palazzo dello Stato | `corte-residenza-legno` | metà Settecento (corte russa) | palazzo a due piani: legge "potere pubblico" | SETTECENTESCO e russo: anacronistico per il Trecento |
| Riva e molo del porto | `luogo-riva` | XVIII-XIX secolo (argine della Neva) | argine di pietra con acqua | argine in granito di San Pietroburgo, XVIII secolo |
| Nebbia, cupezza, rovina | `atmo-foschia` | senza epoca | nessun segno d'epoca | una banda orizzontale rettangolare: usata poco |
| Nave del porto | `modernita-nave-a-vela` | NUOVA | non c'era nessuna nave nel catalogo | bozza |
| Tipografia e torchio | `modernita-tipografia-torchio` | NUOVA | non c'era un torchio da stampa | bozza |
| Chiesa con campanile | `modernita-campanile-chiesa` | NUOVA | `luogo-chiesa` ha una cupola a bulbo ortodossa e croci | bozza, senza croce |
| Case di muratura | `modernita-case-muratura` | NUOVA | le isbe di legno e la strada ottocentesca non vanno | bozza |

Figure: silhouette del kit con le varianti `nessuna`, `donna`, `bambino`, `scialle`, `vestito`, `cappello_largo` (esistenti) e `tunica`, `grembiule`, `cappuccio` (nuove, bozza). Sono sagome: non hanno volto né dettagli datati.

Scartate dopo la prova: le voci di città, fabbrica e interni del Novecento e `luogo-chiesa` (cupola a bulbo e croci), perché mostrano elementi del XX secolo o simboli religiosi di una confessione.

## Voci nuove (G3)

Sono quattro su sei consentite, in un unico kit `prototypes/kit-modernita-minimo/`, registrate come `modernita-<id>` con stato `bozza` e importate con `npm run bottega:importa`. Niente è tratto da fotografie: sono archetipi generici dell'Europa occidentale e mediterranea, secoli XIV-XVI, non edifici reali.

- `modernita-nave-a-vela`: serve al porto (capitolo delle reti oceaniche) e non c'era alcuna nave. Una nave a vela quadra con albero e sartie, scafo di legno; parte animabile: la vela.
- `modernita-tipografia-torchio`: serve al capitolo del credito e della stampa. Torchio a vite con barra, bottega a tettoia; parte animabile: la barra, che gira.
- `modernita-campanile-chiesa`: serve alla città e alla riforma. Chiesa di pietra con facciata a capanna e campanile a cuspide, senza croce né altri simboli religiosi; parte animabile: la campana.
- `modernita-case-muratura`: serve alla città e ai mercati. Tre case di muratura con tetti di coppi, una con portico a botteghe.

Varianti di abito: solo tre (`tunica`, `grembiule`, `cappuccio`) più la posa `lavora_banco` (mani sul banco, per chi stampa o lavora in bottega). Non è stato creato nulla per il cantiere e la rovina: si ottengono dallo scheletro di legno con costruttori o foschia.

## Scene (G4-G5)

Le scene sono schede JSON (`games/modernita/scenes.js`) compilate dal motore visivo: sei per i settori (campagna, botteghe, commercio, sapere, città, panorama) e 16 piastre fisse (home, 4 del prologo, 6 capitoli, 5 finali). Lo stato della scena (`sceneState`) è puro e deterministico e legge solo lo stato di gioco: viveri, pressione, tensione, consenso, edifici e turno (epidemia). Gli edifici hanno quattro condizioni: nuovo, usurato (una persona lo ripara), in rovina (foschia) e in cantiere (due costruttori). Etichette e didascalie vengono dai dizionari IT e AR (`scene.*`, `plate.*`, `motion.*`).

Nel gioco la scena sta sopra i cinque pulsanti dei settori, che restano pulsanti veri. L'immagine ha `role="img"` e `aria-label` con la descrizione tradotta; se il caricamento fallisce resta la didascalia testuale (`data-error`). Con `prefers-reduced-motion` la scena è ferma nello stato finale. Altrimenti ci sono i pulsanti "Ferma animazione" e "Rivedi" (44 px) e un solo orologio. Nessuna richiesta esterna: simboli e tema sono file del repository.

## Limiti dichiarati

- Molti simboli riusati sono archetipi russi del XVIII-XIX secolo (vedi tabella); sono accettabili come "paese di campagna" generico, non come ricostruzione.
- `ambiente-panetteria`, `luogo-tenuta` e `corte-residenza-legno` sono anacronistici (Ottocento e Settecento): da sostituire con voci nuove, che qui si sono evitate per rispettare il tetto di sei.
- `oggetto-cassa` può mostrare un cartello in cirillico.
- Le figure sono silhouette nere: nessun volto, ma anche nessuna distinzione di ceto o professione oltre ad abito e posa.
- Il cappuccio è una massa scura approssimativa, resa leggibile solo da lontano.
- Nessuna illustrazione è stata rivista da un docente: tutte le voci nuove restano `bozza`.
