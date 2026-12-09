# Backend delle classi di Modernità: istruzioni per il titolare

Stato: preparato e verificato in locale (suite automatica, test SQL locale su PostgreSQL 16 con stub, test browser con backend simulato). **Nessuna migrazione è stata applicata a un database reale e nessuna richiesta è stata fatta a Supabase.** Prima di usarlo con studenti veri vale `docs/AUDIT-BACKEND-MODERNITA.md`.

Senza nessuna configurazione il gioco funziona in **modalità locale**: partite salvate sul dispositivo, nessuna richiesta di rete, la pagina Area docenti dice «Database non configurato».

## 1. Che cosa c'è

| File | Che cosa fa |
|---|---|
| `games/modernita/config.js` | indirizzo del progetto e chiave pubblicabile: **vuoti** nella consegna |
| `games/modernita/classroom.js` | client: ingresso dello studente, invio del progresso, chiamate del docente |
| `games/modernita/teacher.js`, `docente.html`, `qrcode.js` | area docenti in italiano: classi, studenti, schede con QR, CSV |
| `supabase/modernita-classroom.sql` | schema, funzioni `modernita_student` e `modernita_teacher`, pulizia dei dati scaduti |
| `supabase/modernita-owner-activation.sql` | abilitazione del proprietario: istruzione **commentata** da completare |
| `supabase/modernita-classroom-roster.sql` | studenti creati dal docente (chiave personale e QR), proroga |
| `supabase/modernita-classroom-restart.sql` | «Ricomincia» in modalità classe: operazione studente `restart`, partite precedenti (ripartenze, turno massimo, partite finite) per il docente |

Tutte le tabelle e le funzioni di Modernità hanno prefisso `modernita_` e controllano che il gioco sia `modernita`: non toccano e non leggono i dati di nessun altro gioco, nemmeno se il progetto Supabase è lo stesso di Guerra totale. L'unica tabella condivisibile è `public.classroom_teachers` (elenco dei docenti abilitati): se esiste già (creata da un altro gioco) la migrazione **non la modifica**; se non esiste la crea chiusa all'API.

## 2. Scegliere il progetto Supabase

- **Consigliato: un progetto nuovo.** Nessuna dipendenza da altri giochi.
- **Alternativa: lo stesso progetto di Guerra totale.** Le tabelle e le funzioni sono separate, e i docenti già abilitati (`classroom_teachers`) restano abilitati anche per Modernità. Prima di applicare le migrazioni controllare che nel progetto non esistano oggetti con prefisso `modernita_`.
- Non copiare mai l'indirizzo o la chiave di un altro progetto dentro il repository altrui, e non mescolare i dati di classe tra giochi.

## 3. Applicare le migrazioni (nell'ordine)

In Supabase apri «SQL Editor» ed esegui, **uno alla volta e in questo ordine**:

1. `supabase/modernita-classroom.sql`
2. `supabase/modernita-owner-activation.sql`, dopo aver tolto i trattini davanti all'istruzione e aver sostituito `<EMAIL-DEL-TITOLARE>` con l'indirizzo con cui ti sei registrato dalla pagina Area docenti («Prima registrazione») e che hai confermato. L'indirizzo si scrive solo nell'editor di Supabase: **mai nel repository**.
3. `supabase/modernita-classroom-roster.sql`
4. `supabase/modernita-classroom-restart.sql` (senza di essa il pulsante «Ricomincia» in classe mostra «Non è stato possibile ricominciare» e il docente non vede le partite precedenti)

**Prima installazione: l'ordine è obbligatorio** (la 1 crea tabelle e funzioni di base; la 3 e la 4 le completano). **Riapplicazione: l'ordine è libero.** Tutti i file sono idempotenti e si possono rieseguire in qualunque ordine e quante volte si vuole senza perdere funzioni, perché:

- `modernita-classroom.sql` crea `modernita_rows`, `modernita_student` e `modernita_teacher` **solo se mancano**: se il roster o il restart le hanno già sostituite con la versione completa, riapplicare la prima non le riporta alla versione di base (prima di questa modifica bisognava riapplicare anche il roster);
- `modernita-classroom-roster.sql` ridefinisce `modernita_teacher` (studenti con QR, proroga: nessun altro file la tocca) e sostituisce `modernita_rows` con la versione con la chiave **solo se** le colonne del restart non ci sono ancora (non declassa la versione completa);
- `modernita-classroom-restart.sql` porta la versione **completa** di `modernita_rows` (chiave, ripartenze, turno massimo, partite finite) e di `modernita_student` (ingresso, aggiornamento con consenso e tensione, `restart`), aggiunge da sé anche la colonna della chiave, quindi non dipende dal roster.

Conseguenza: per **aggiornare** una di queste tre funzioni non basta riapplicare `modernita-classroom.sql` (non la sostituirebbe, per costruzione): si applica il file che la possiede (roster per `modernita_teacher`, restart per `modernita_student` e `modernita_rows`). Il test `tests/sql/modernita-restart.sql` riapplica i tre file in ordini diversi e controlla che nessuna funzione vada persa.

### Operazione studente `restart`

Lo studente (anonimo, con la sua chiave) azzera la propria partita: turno a 0, stato «in gioco», consenso e tensione azzerati, revisione **+1** (i salvataggi vecchi di quella partita restano rifiutati: `stale-progress`). La partita lasciata non si perde: `restarts` conta le ripartenze, `best_cycle` tiene il turno più alto raggiunto, `finished` conta le partite finite (la partita in corso, se finita, si somma). Il docente vede «Ricominciata N volte · turno massimo X/20 · partite finite: Y» e le stesse colonne nel CSV. Il client invia la revisione come «base + turni giocati», dove la base è la revisione restituita dal server a ogni Ricomincia e salvata sul dispositivo; all'ingresso un dispositivo con memoria vuota riprende la base dal server. Se la rete non risponde, la partita non viene cancellata e compare un avviso; a classe chiusa, scaduta o non trovata si ricomincia solo sul dispositivo.

Altri docenti: dopo che hanno fatto «Prima registrazione» e confermato l'email, si abilitano con la stessa istruzione di (2), uno alla volta. Chi non è abilitato vede «Account non abilitato come docente».

## 4. Compilare `games/modernita/config.js`

```js
export const config={
 supabaseUrl:'https://<id-progetto>.supabase.co',
 supabaseKey:'<chiave pubblicabile (anon / publishable) del progetto>'
};
```

- Si usa **solo la chiave pubblicabile** (Project Settings, API). **Mai** la chiave di servizio (`service_role`), mai password o token.
- Nel repository il file resta vuoto: il test `tests/modernita-secrets.test.js` fallisce se trova identificativi di progetto o chiavi pubblicabili in un file. Compila `config.js` solo nella copia che pubblichi. Se invece decidi di tenere i valori nel repository, devi modificare consapevolmente quel test (le regole sul prefisso delle chiavi pubblicabili) e dirlo nella documentazione.
- Con l'indirizzo non `https` (tranne `localhost`) o con la chiave vuota il client resta in modalità locale.

## 5. Impostazioni di Authentication da controllare

- Conferma dell'email obbligatoria; lunghezza minima della password 12 (la pagina lo richiede già).
- Dopo aver registrato i docenti, valuta di **disattivare le nuove registrazioni** (il gioco non ne ha bisogno per gli studenti, che sono anonimi).
- URL del sito e URL di reindirizzamento: solo il tuo dominio.
- Limiti di frequenza delle richieste di autenticazione: lascia attivi quelli di Supabase.

## 6. Provare una classe (dopo aver configurato)

1. Apri `docente.html`, accedi, «Nuova classe»: nome, 3 studenti di prova (codici, senza nomi veri), «Crea la classe». Deve comparire la classe con i tre studenti e le schede con QR.
2. Apri il link di uno studente (o inquadra il QR) su un altro dispositivo: «Entra», gioca un turno.
3. Torna alla pagina docenti, «Aggiorna»: turno 1/20, consenso e tensione compaiono nella riga di quello studente.
4. Chiudi la classe: lo studente non può più entrare. Elimina la classe: gli studenti spariscono.
5. Se qualcosa non va, vedi §9.

## 7. Informativa e dati personali

Dati che il sistema memorizza per ogni studente: codice scelto (alias, 1-24 caratteri), progresso (turno, consenso, tensione sociale, stato), una chiave segreta (nel database resta l'impronta; per gli studenti creati dal docente la chiave in chiaro è leggibile dal solo docente proprietario), data e ora implicite. Per ogni classe: nome, codice, data di scadenza, docente proprietario. **Non si chiede nome e cognome**: suggerire sempre iniziale e numero. Il codice scelto dallo studente però è testo libero: non si può impedire che scriva il proprio nome.

- Il titolare del trattamento è la scuola, non questo progetto: servono l'informativa agli studenti e alle famiglie, la base giuridica e l'indicazione del luogo dei dati (regione scelta per il progetto Supabase). Questo documento non è l'informativa.
- Nessun cookie né strumento di analisi di terze parti; le richieste verso Supabase partono solo se `config.js` è compilato.
- Gli studenti sono in gran parte minorenni: la pagina studente non chiede email né recapiti.

## 8. Conservazione (retention)

- Una classe dura 30 giorni dalla creazione; il docente può prorogarla di altri 30 giorni dalla data odierna, chiuderla o eliminarla.
- Le classi scadute **non si cancellano da sole**. La funzione `classroom_private.modernita_purge(interval)` cancella le classi (con gli studenti) scadute o chiuse da più di un periodo dato (predefinito 30 giorni) e restituisce quante ne ha cancellate. Non è pianificata dalla migrazione e nessun ruolo dell'API può chiamarla. Il titolare la esegue a mano dall'«SQL Editor»: `select classroom_private.modernita_purge();` oppure, se abilita l'estensione `pg_cron`, la pianifica (esempio, da verificare):

```sql
select cron.schedule('modernita-purge','17 3 * * *',$$select classroom_private.modernita_purge(interval '30 days')$$);
```

- Esporta il CSV prima della cancellazione se serve conservare gli esiti: contiene codice, turno, stato, consenso, tensione e (per classi attive) il link personale, che va trattato come una credenziale.

## 9. Se la migrazione manca o è vecchia

| Sintomo | Causa probabile | Rimedio |
|---|---|---|
| Area docenti: «Database non configurato» | `config.js` vuoto o non valido | compilare `config.js` (§4) |
| Studente: «Il database delle classi non è configurato» | come sopra | come sopra |
| Docenti: avviso rosso «Database da aggiornare» o «Il database non è aggiornato» | manca `modernita-classroom-roster.sql` | applicarlo (§3) |
| Errore «Could not find the function public.modernita_teacher» (o `_student`) | manca `modernita-classroom.sql` | applicarlo (§3) |
| «Account non abilitato come docente, oppure accesso scaduto» | l'utente non è in `classroom_teachers`, o il token è scaduto | abilitarlo (§3 punto 2), oppure uscire e rientrare |
| Studente: «Collegamento non riuscito» | rete, indirizzo o chiave sbagliati | controllare `config.js` e la rete |
| «Non è stato possibile ricominciare» in classe, o il docente non vede le partite precedenti | manca `modernita-classroom-restart.sql` (il server risponde `invalid-operation`) | applicarlo (§3) |
| Dopo aver rieseguito una migrazione mancano «Aggiungi studenti», la proroga o il «Ricomincia» | database con una versione precedente delle migrazioni (che sostituivano le funzioni a ogni esecuzione) | riapplicare nell'ordine `roster` e `restart`; con le versioni attuali non succede più |

## 10. Prova locale delle migrazioni

`bash scripts/test-sql-modernita.sh` avvia un PostgreSQL 16 temporaneo con stub minimi di Supabase (ruoli `anon` e `authenticated`, `auth.users`, `auth.uid()`), applica le quattro migrazioni (più volte, in ordini diversi) ed esegue gli scenari di `tests/sql/`. Senza PostgreSQL 16 stampa un avviso e salta. Non tocca nessun database reale. **Non sostituisce una prova sul progetto Supabase vero**, che ha estensioni, ruoli e configurazioni proprie.
