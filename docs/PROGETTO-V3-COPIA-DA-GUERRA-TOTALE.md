# Progetto v3: copiare da Guerra totale tutto ciò che si può (parte H)

Stato: progetto. Si esegue **dopo** la parte G (illustrazioni), perché `app.js`, `style.css` e `index.html` sono toccati da entrambe. Decisione del titolare: copiare dal sito gemello Guerra totale (`https://github.com/halmob01/guerra-3info`, clone di sola lettura in `/home/user/halmob01/guerra-3info`, HEAD 079ba8f) backend, impaginazione, area docenti e quanto altro è riusabile; devono cambiare **contenuti**, qualche **meccanica** e le **illustrazioni**. Questo documento sostituisce, per l'area docenti e il backend, i divieti dei documenti precedenti (`docs/RIUSO.md`, `PROGETTO-INTERFACCIA-MODERNITA.md` §0.3 e GAMEPLAY.md fase 4), salvo ciò che è scritto in §1.

## 1. Regole di sicurezza (non negoziabili, anche se si "copia tutto")

Nel gemello `games/guerra-totale/classroom.js` sono scritti **l'URL del progetto Supabase reale** di Guerra totale e la sua chiave pubblicabile, e le funzioni SQL sono vincolate al gioco `guerra-totale` (tabelle `guerra_sessions`, `guerra_players`, funzioni `guerra_student`, `guerra_teacher`, controllo `p_game is distinct from 'guerra-totale'`). Copiare i file così come sono collegherebbe Modernità **ai dati reali delle classi di Guerra** (nomi di studenti autorizzati dalla scuola). Quindi:

1. **Mai** copiare nel repository di Modernità l'URL del progetto di Guerra, la sua chiave, né alcun dato di classe, codice, QR o nome. Il client legge URL e chiave da un file di configurazione proprio, `games/modernita/config.js`, con valori **vuoti** nella consegna. Con valori vuoti il gioco funziona **in modalità locale** (nessuna richiesta di rete, area docenti che spiega "Database non configurato", nessun errore in console). Il titolare inserirà URL e chiave del progetto Supabase che sceglierà (nuovo, oppure lo stesso di Guerra: con tabelle e funzioni **separate**, vedi §3).
2. Nessun segreto nel repository: niente chiavi di servizio, password, email personali, token. La chiave "pubblicabile" del titolare non viene copiata da nessuna parte.
3. Le migrazioni **non vengono applicate** a nessun database da questa attività, e nessuna richiesta di rete a Supabase viene fatta. Si prova solo in locale (PostgreSQL con stub, backend simulato nei test browser) come fa il gemello.
4. Prima di abilitare l'uso con studenti reali vale l'audit (RLS, privilegi, limiti, dati personali, informativa). L'agente scrive `docs/AUDIT-BACKEND-MODERNITA.md` con la checklist e i punti verificati sul codice SQL, senza dichiararlo "approvato".
5. Licenze: `qrcode.js` (Kazuhiko Arase, MIT) si copia **con l'intestazione di licenza intatta**; i font in `games/guerra-totale/fonts/` (Barlow Condensed, Literata, IBM Plex Sans Arabic) sono rilasciati con licenza OFL: si copiano solo se nella cartella c'è la licenza o il README che la dichiara, e si porta con sé quel testo (`fonts/README.md`), altrimenti si lasciano i font di sistema e si annota. I font devono funzionare senza richieste esterne.

## 2. Cosa copiare, adattando

Leggi per ogni file il testo del gemello, poi riscrivilo per Modernità conservando struttura, nomi delle funzioni e comportamento, salvo dove indicato. Confronta sempre con quanto Modernità ha già (parte F ha già portato la gerarchia del turno e il resoconto): **non fare regressioni** sull'accessibilità, sul view model, sui test.

| Dal gemello | In Modernità | Cambia |
|---|---|---|
| `games/guerra-totale/classroom.js` | `games/modernita/classroom.js` | URL/chiave letti da `config.js`; funzioni RPC `modernita_student` / `modernita_teacher`; `p_game:'modernita'`; chiavi localStorage `modernita:identity:`; `sync` con la progressione di Modernità (`index`, `status`); modalità locale se la configurazione è vuota |
| `teacher.js`, `docente.html`, `qrcode.js` | `games/modernita/{teacher.js,docente.html,qrcode.js}` | titoli e testi; nome del gioco; chiavi di cache; passi e schede QR; CSV con gli indicatori di Modernità (consenso, tensione, turno); l'area docenti resta in italiano; messaggi d'errore leggibili |
| `supabase/guerra-classroom.sql`, `guerra-classroom-roster.sql`, `guerra-owner-activation.sql` | `supabase/modernita-classroom.sql`, `modernita-classroom-roster.sql`, `modernita-owner-activation.sql` | schema e funzioni con prefisso `modernita_`; controllo `p_game` = `'modernita'`; limiti di progresso (`cyc` <= 20, `rev`); tabella degli insegnanti creata con `if not exists` e condivisibile; **nessun** indirizzo personale: l'attivazione del proprietario resta un'istruzione commentata da completare in fase di deploy |
| `tests/sql/guerra-roster.sql`, `scripts/test-sql-guerra.sh` | `tests/sql/modernita-roster.sql`, `scripts/test-sql-modernita.sh` | stessi scenari (creazione, duplicati, chiave uuid, proroga, isolamento fra docenti, anonimo senza accesso, iscrizioni sospese, codice errato, progresso); lo script salta con un avviso se PostgreSQL 16 non è disponibile |
| `games/guerra-totale/index.html`, `app.js` (parti di ingresso in classe), `style.css` | `games/modernita/{index.html,app.js,style.css}` | link "Area docenti" in testata e riquadro "Sei un docente?" nella home, nascosti con `?classe=`; ingresso con `?classe=` e `&codice=` / `&chiave=`; chiave di salvataggio con il codice classe; dopo ogni turno `sync`; schermata "Entra nella classe" con alias; messaggi di errore per `class-full`, scaduta, chiusa; tutto con parità IT/AR |
| `tests/guerra-browser.mjs` (parti docente) | `tests/browser/modernita-browser.mjs` | accesso docente, creazione classe con 12 codici, schede QR, ingresso studente con codice precompilato, link assente in modalità classe, pagina docenti senza overflow a 360 px, avviso database da aggiornare, classe che resta dopo ricarica: tutto con **backend simulato** (nessuna rete) |
| `docs/COLLAUDO.md` (sezioni area docenti) | `docs/COLLAUDO-MODERNITA.md` | cosa è stato eseguito (SQL locale, browser simulato) e cosa **no** (database reale, account reali, WebKit, dispositivi) |
| `games/guerra-totale/fonts/` | `games/modernita/fonts/` | solo se la licenza è documentata (§1.5); `style.css` usa `@import` locale e pile di sistema come ripiego |
| Layout e CSS di `style.css` | `games/modernita/style.css` | confronta riga per riga con HEAD del gemello: porta ciò che manca (header con link docenti, box docenti, card dei passi già portata, schede QR stampabili, `@media print`), mantieni le correzioni AA/focus/zoom già fatte; i colori restano quelli di Modernità |
| Script di prova e CI | `.github/workflows` | **non** aggiungere workflow senza averli letti nel gemello e senza che siano utili; se si aggiunge, solo `npm test` e il test browser Chromium, senza segreti |

Non copiare: `src/` e `bottega/` (già gestiti dalla parte G), i giochi `biblioteca/quartiere/messaggio`, LAIKA, `references/`, `prototypes/`, `docs/evidence`, `config.json` del gemello, `play.html`, `supabase` di altri giochi, lo stato `PLAYTEST.md` di Guerra (non è di Modernità).

## 3. Scelta di backend (default e alternativa)

- **Default**: ogni gioco ha tabelle e funzioni proprie (`modernita_*`), cosicché usare lo stesso progetto Supabase di Guerra non mescoli dati, e un progetto nuovo funzioni senza dipendenze. Le due migrazioni di Modernità sono idempotenti e indipendenti da quelle di Guerra, salvo la tabella degli insegnanti (`classroom_teachers`), che si crea `if not exists` e si riusa se esiste.
- **Alternativa** (da non fare ora): un backend generico parametrizzato per gioco: modifica le migrazioni di Guerra, quindi richiede il suo proprietario e non è in questo incarico.
- `docs/BACKEND-MODERNITA.md`: istruzioni per il titolare, in italiano e senza segreti: creare/scegliere il progetto, applicare le tre migrazioni nell'ordine, compilare `games/modernita/config.js`, attivare il proprietario docente (istruzione commentata), provare una classe, informativa e dati personali, retention (classi a 30 giorni), cosa fare se la migrazione manca.

## 4. Meccaniche (solo dove serve il confronto con il gemello)

Il motore di Modernità è già suo. Controlla solo se il gemello ha corretto regole **dell'interfaccia o del flusso di partita** non ancora portate (HEAD 079ba8f): ripresa dopo ricarica, replay del log comandi, limite di 20 comandi nel salvataggio, comportamento a collasso, esito del capitolo, tutorial saltabile. Se trovi differenze utili, applicale; se richiedono modifiche a `economy.js` o `campaign.js`, **non** farle: annotale in COLLAUDO-MODERNITA.md come richieste al motore.

## 5. Test

- `npm test`: i test esistenti restano verdi; nuovi test Node per `classroom.js` con `fetch` simulato (modalità locale con configurazione vuota: nessuna chiamata; con configurazione fittizia: chiamate ai percorsi `/rest/v1/rpc/modernita_student|teacher`, intestazioni, mai la chiave di Guerra), per l'URL fittizio nei test non reale, e un test che **nessun file del repository** contiene l'identificativo del progetto Supabase di Guerra, il prefisso delle chiavi pubblicabili né altri segreti (il test li compone da frammenti, per non contenerli a sua volta) (scansione di tutto il repository tranne `.git`).
- `bash scripts/test-sql-modernita.sh` (se c'è PostgreSQL; altrimenti avviso e salto).
- `npm run test:browser`: esteso come in §2.
- Esito dichiarabile: "verificato dalla suite automatica, dal test SQL locale e dal test browser con backend simulato". Mai "approvato" né "provato sul database reale".

## 6. Fasi (un agente, dopo G)

H1 configurazione, `classroom.js`, modalità locale, link docenti, ingresso in classe, test Node. H2 area docenti (`teacher.js`, `docente.html`, `qrcode.js`, CSS, stampa). H3 SQL, test SQL locale, `BACKEND-MODERNITA.md`, `AUDIT-BACKEND-MODERNITA.md`. H4 font (se la licenza lo consente), confronto finale del layout, test browser con backend simulato, `COLLAUDO-MODERNITA.md`, `RIUSO.md`, README. Un commit per fase, terminati dalle righe di attribuzione; poi push sul branch `claude/nifty-gates-oheyb9`, senza PR. Vincoli comuni invariati: non modificare `src/economy`, `src/i18n`, `games/guerra-totale/`, `references/`, `tests/guerra-*`, `*-guerra.*`, `economy.js`, `campaign.js`; nessuna emoji; nessuna rete a runtime in modalità locale; niente `Math.random` nel motore.
