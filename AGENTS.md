# Regole di progetto — La città moderna

Leggere [docs/GIOCO.md](docs/GIOCO.md) prima di ogni modifica.

- Motore puro e senza DOM (`economia.js`, `campagna.js`): anteprima esatta, nessuna mutazione dello stato, determinismo dal seme. Ogni modifica alle regole passa da `node --test tests/*.test.cjs` e da `node scripts/simulate.cjs 200`; aggiornare le misure in docs/GIOCO.md.
- La mappa è passiva e derivata dallo stato. I testi stanno in `testi.js` con chiavi stabili (un futuro dizionario arabo usa le stesse chiavi).
- Distinguere sempre fatti e simulazione: le decisioni storiche hanno l’etichetta «Contesto storico», gli imprevisti «Imprevisto simulato (non un fatto documentato)»; i coefficienti sono ipotesi di gioco.
- Riusare prima di riscrivere: i riferimenti sono Anno Mille (halmob01/sito-anno-mille, `gioco/`) e Guerra totale (halmob01/guerra-3info, `games/guerra-totale`). Annotare la provenienza in testa ai file e in docs/GIOCO.md. Non modificare le repository originali.
- Domande didattiche (ripasso, test finale in docs/TEST-FINALE.md): usare le skill `verifiche-didattiche` e `progettazione-didattica` di Anno Mille; distrattori costruiti su errori tipici; registrare controlli e limiti.
- Database condiviso con Anno Mille: non applicare migrazioni senza autorizzazione esplicita del docente (le due attuali sono applicate: docs/GIOCO.md); non toccare le chiavi `anno-mille` e `feudo-ii` oltre quanto scritto in `supabase/modernita-classe.sql` e `supabase/modernita-test-finale.sql`. Nessuna chiave di servizio nel client. Nessun tracking, nessun dato reale di studenti nei test.
- Non dichiarare prove con studenti, playtest o revisioni non fatte.
