# La città moderna

Gioco gestionale a turni per la scuola sulla catena della modernità (1450–1648): stampa, scoperte geografiche, Rinascimento, Riforma, capitalismo, Stato moderno, rivoluzione scientifica, secolarizzazione. Si guida una città di mare immaginaria; al centro una mappa che cambia fino a diventare una città moderna.

Costruito sulle meccaniche di Guerra totale (halmob01/guerra-3info) e Anno Mille (halmob01/sito-anno-mille). Regole, provenienza, misure e limiti: [docs/GIOCO.md](docs/GIOCO.md). Istruzioni per chi lavora sulla repository: [AGENTS.md](AGENTS.md).

Stato: candidato da provare con studenti, non approvato.

## Avvio

- Prova veloce: `node scripts/build.cjs && python3 -m http.server 8000 --directory dist`, poi http://localhost:8000/.
- Test del motore: `node --test tests/*.test.cjs`.
- Collaudo nel browser (Playwright): `node scripts/build.cjs && node tests/browser.cjs [cartella-schermate]`.
- Simulazioni: `node scripts/simulate.cjs 200`.

## File

| File | Contenuto |
|---|---|
| `gioco/economia.js` | modello economico puro (un turno = un ciclo), parametri, cantieri, ranghi |
| `gioco/campagna.js` | calendario, ordini, decisioni storiche, imprevisti simulati, abitudine, obiettivi, allarme, finali, punteggio |
| `gioco/mappa.js`, `gioco/mappa-asset.js` | mappa SVG derivata dallo stato; miniature copiate da Anno Mille |
| `gioco/testi.js` | tutti i testi (chiavi stabili) |
| `gioco/ripasso.js` | domanda e ripasso di fine capitolo |
| `gioco/app.js`, `gioco/gioco.css`, `gioco/index.html` | interfaccia |
| `gioco/classe.js`, `gioco/classifica.js`, `gioco/docente.*`, `gioco/qrcode.js` | classe, QR, area docente (backend condiviso con Anno Mille, chiave `modernita`) |
| `supabase/modernita-classe.sql` | migrazione per la classe, **non applicata** |
