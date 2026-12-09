# Audit del backend delle classi di Modernità (checklist)

**Stato: NON approvato.** Questo documento è una checklist e l'elenco dei punti già verificati leggendo e provando il codice SQL e il client. Un'approvazione richiede una persona che conosca Supabase e il progetto reale, e la prova sul database vero. Fino ad allora il backend non va usato con studenti reali.

Base di confronto: `supabase/*.sql` di Guerra totale (clone di sola lettura, `guerra-3info`) e `supabase/modernita-*.sql` di questo repository. Prove eseguite: `bash scripts/test-sql-modernita.sh` (PostgreSQL 16 con stub), `npm test` (test di coerenza fra client e SQL, scansione dei segreti), `npm run test:browser` (backend simulato).

Legenda: [v] verificato dal codice o dai test locali; [ ] da fare nel progetto reale o da decidere.

## 1. Accesso ai dati (RLS e privilegi)

- [v] Tabelle `modernita_sessions` e `modernita_players`: RLS attiva e nessun privilegio a `public`, `anon`, `authenticated` (test: anon e authenticated ottengono `insufficient_privilege` leggendo le tabelle).
- [v] `public.classroom_teachers`: se creata dalla migrazione, RLS attiva e nessun privilegio all'API; se esiste già non viene toccata (secondo test SQL, tabella «condivisa»).
- [v] `modernita_student` eseguibile solo da `anon`; `modernita_teacher` solo da `authenticated`; `modernita_purge` da nessun ruolo dell'API; la funzione ausiliaria `modernita_rows` da nessuno.
- [v] Tutte le funzioni privilegiate sono `security definer` con `search_path=''` e nomi qualificati (controllato da un test che conta le occorrenze).
- [v] La funzione studente rifiuta chiamate di un utente autenticato (`invalid-request`): un docente non può «giocare» con la funzione anonima.
- [ ] Nel progetto reale: controllare in «Database, Policies» che le tabelle risultino senza policy e con RLS attiva; che lo schema `classroom_private` non sia tra gli schemi esposti dall'API (Settings, API, Exposed schemas: solo `public`).
- [ ] Nel progetto reale: confermare che il proprietario delle funzioni sia `postgres` (o un ruolo che aggira la RLS), altrimenti le funzioni non leggono le tabelle.

## 2. Autorizzazione dei docenti

- [v] Ogni operazione del docente verifica `auth.uid()` e la presenza in `classroom_teachers`, il gioco e la versione.
- [v] Isolamento: un secondo docente non vede, non modifica, non prolunga, non chiude, non elimina e non aggiunge studenti alla classe del primo (`session-unavailable`). Un utente non abilitato e l'anonimo ricevono `unauthorized`.
- [ ] Decidere la procedura con cui un docente viene abilitato (istruzione commentata in `modernita-owner-activation.sql`) e chi la esegue; l'indirizzo del titolare non è nel repository.
- [ ] Valutare di disattivare le registrazioni aperte dopo aver creato gli account (altrimenti chiunque può registrarsi, ma senza diventare docente).
- [ ] La sessione docente è conservata come refresh token in `localStorage` del suo dispositivo: usare solo dispositivi personali; sui computer condivisi premere «Esci» (cancella il token).

## 3. Accesso degli studenti

- [v] Codice classe di 16 cifre esadecimali (64 bit) e chiave segreta uuid v4: formato validato; stringhe diverse, minuscole o non uuid v4 sono `invalid-request`.
- [v] Un codice errato dà `session-unavailable`; una chiave sconosciuta `not-joined`; un'identità già legata a un altro codice `identity-conflict`; un codice già usato da un altro dispositivo `alias-taken`.
- [v] Iscrizioni libere sospese: restano ammessi gli studenti già iscritti o con la chiave del QR.
- [v] Classe piena (60): rifiutate sia l'iscrizione libera sia l'aggiunta da parte del docente (tutto o niente).
- [v] La chiave del QR sta nell'indirizzo del link; dopo l'ingresso `app.js` la toglie dall'indirizzo (`history.replaceState`) e l'identità resta nella memoria del dispositivo.
- [ ] Il link personale è una credenziale: chi lo ha entra come quello studente. Compare nella cronologia del browser prima dell'ingresso, nei registri di accesso del sito (parametri della richiesta) e nel CSV. Decidere dove si ospita il sito e se si registrano le query; stampare le schede e consegnarle di persona.
- [ ] Nessun limite di frequenza sulle chiamate anonime oltre a quello generale di Supabase: valutare un limite o una protezione davanti al sito se la classe è numerosa o il link circola.

## 4. Integrità dei dati

- [v] Limiti nel database: turno 0-20, revisione 0-30000, consenso e tensione 0-100, stato fra quattro valori, alias 1-24 senza caratteri di controllo, classe 1-80, durata 1-30 giorni, seme 0-4294967295, al massimo 60 studenti e 100 classi per docente.
- [v] Progresso non valido (turno 21, consenso 101, testo al posto di un numero, stato sconosciuto, revisione oltre il limite) è rifiutato e non modifica i dati; revisione non crescente o turno che torna indietro è `stale-progress`; dopo la fine nessun altro aggiornamento; lo stesso invio ripetuto è idempotente.
- [v] `add-players`: elenco validato per intero prima di inserire (nessun inserimento parziale), duplicati ignorati, elementi non testuali rifiutati.
- [v] Operazione studente `restart` (`supabase/modernita-classroom-restart.sql`): agisce solo sulla riga dello studente identificato dalla sua chiave (uuid v4 con hash) e della sua classe; gioco diverso, chiave sconosciuta (`not-joined`), richiesta malformata o oltre 2048 byte, classe chiusa (`session-closed`), scaduta (`session-expired`) o sconosciuta sono rifiutati senza modificare dati; un utente autenticato non può chiamarla. Turno a 0, indicatori azzerati, revisione +1 (i salvataggi vecchi restano `stale-progress`), partita lasciata conservata in `best_cycle` e `finished`. Limiti: revisione 30000, ripartenze e partite finite 10000 (`invalid-progress` oltre). Provata in `tests/sql/modernita-restart.sql`, compresa la riapplicazione dei tre file in ordini diversi senza perdere funzioni.
- [ ] Abuso e frequenza di `restart`: chi possiede la chiave può chiamarlo di continuo; ogni chiamata fa crescere revisione e ripartenze (fino ai limiti), cancella solo la propria partita in corso e non può toccare altri studenti né altre classi. Non c'è un limite di frequenza oltre a quello generale di Supabase (vedi §3). Conseguenze note: chi ricomincia azzera consenso e tensione visibili al docente; il turno massimo e le partite finite restano, ma sono comunque dichiarati dal dispositivo (stato `ended` inviato dal client). Una classe numerosa che preme «Ricomincia» insieme si serializza sulla riga della classe (`for update`) come ogni altra chiamata studente: non provato con carichi reali.
- [ ] Il progresso è **dichiarato dal dispositivo dello studente**: un utente esperto può inviare qualunque turno e consenso entro i limiti. Va bene per il monitoraggio didattico, non per una valutazione. Se serve un valore verificabile, il server dovrebbe rigiocare i comandi (non previsto).
- [ ] Il codice classe e il codice studente sono testo scelto da persone: nulla impedisce un nome vero al posto di un codice.

## 5. Dati personali e conservazione

- [v] Non si raccolgono nomi, email o recapiti degli studenti; il gioco non invia nulla se `config.js` è vuoto (test Node e test browser).
- [v] Funzione di pulizia `modernita_purge` provata (cancella a cascata le classi scadute o chiuse da più di un periodo; non tocca le recenti).
- [ ] Pianificare la pulizia (a mano o con `pg_cron`) e verificare che i backup di Supabase rispettino lo stesso periodo.
- [ ] Informativa agli studenti e alle famiglie, titolare del trattamento, base giuridica, regione dei dati: a cura della scuola (vedi `docs/BACKEND-MODERNITA.md`, §7).
- [ ] La chiave in chiaro degli studenti creati dal docente (`ticket`) è leggibile dal docente proprietario e da chi amministra il database: decidere se è accettabile.

## 6. Client e area docenti

- [v] I testi inseriti da persone (nome classe, codici) entrano nella pagina solo con `textContent`; l'unico `innerHTML` è il disegno SVG del codice QR prodotto da `qrcode.js` senza testo libero. Letto il codice, non provato con un'analisi automatica.
- [v] CSV: le celle che iniziano con `=`, `+`, `@`, `-` sono neutralizzate e tutte tra virgolette (test).
- [v] Nessuna chiave, indirizzo o identificativo di progetto nel repository, nemmeno quelli di Guerra totale (scansione di tutti i file, test).
- [v] Nessun file del gioco contiene indirizzi Supabase; il client legge indirizzo e chiave solo da `config.js`, vuoto.
- [ ] Intestazioni di sicurezza (CSP, `frame-ancestors`, `Referrer-Policy: no-referrer`) dipendono da dove si ospita il sito: configurarle.
- [ ] Usare HTTPS ovunque; il client rifiuta indirizzi `http` che non siano locali.

## 7. Differenze rispetto al backend di Guerra totale (e perché)

| Punto | Guerra totale | Modernità |
|---|---|---|
| Tabelle e funzioni | `guerra_*`, gioco `guerra-totale` | `modernita_*`, gioco `modernita` |
| Creazione tabelle | `create table` (non ripetibile), schema e tabella docenti presupposti | `if not exists`, `create or replace`, schema creato, tabella docenti creata solo se manca e mai modificata se c'è |
| Accesso allo schema privato | presupposto da un'altra migrazione | `grant usage` esplicito ad `anon` e `authenticated` (senza privilegi sulle tabelle) |
| Elenco studenti non valido in `add-players` | studenti validi inseriti prima dell'errore; elenco assente = 0 aggiunti | tutto o niente; elenco assente = `invalid-players` |
| Codice studente duplicato | possibile con ingresso libero | unico per classe (`alias-taken`) |
| Classe chiusa o scaduta | un solo errore | `session-closed` e `session-expired` distinti |
| Punteggio | colonna sempre 0 | consenso e tensione (0-100) per il docente |
| Turno | fino a 10000 | 0-20 |
| Classi per docente | illimitate | 100 |
| Ricomincia in classe | operazione `restart` (turno a 0, revisione +1, partite precedenti conservate; indicatori `score` sempre 0) | stessa operazione con consenso e tensione azzerati; migrazione che riporta la versione completa di `modernita_rows` e `modernita_student`; le funzioni di base si creano solo se mancano, così le migrazioni si riapplicano in qualunque ordine (nel gemello `classroom.sql` riapplicato riporta le funzioni alla versione di base) |
| Pulizia dei dati scaduti | assente | funzione `modernita_purge` (da pianificare) |
| Attivazione del proprietario | funzione fuori dal repository | istruzione commentata, nessun indirizzo |

## 8. Limiti di questo audit

Letto il codice SQL e il client; provato su PostgreSQL 16 con stub (ruoli e `auth.uid()` simulati), non su Supabase. Non provati: configurazione di Authentication, esposizione degli schemi dell'API, estensioni, backup, regione, prestazioni con classi numerose, concorrenza (la funzione studente blocca la riga della classe con `for update`: più studenti della stessa classe si serializzano), ruoli e proprietario delle funzioni nel progetto vero. Nessuna approvazione è data da questo documento.
