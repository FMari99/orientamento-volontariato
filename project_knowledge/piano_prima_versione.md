# Piano della prima POC

Ultimo aggiornamento: 10 dicembre 2026.

**Ripartire da F5.** Il [portale pubblico](https://orientamento-volontariato.orientamento-volontariato.workers.dev/) è online. L’AI è stata verificata con un profilo fittizio. Resta la scelta dell’accesso al gestionale online.

| Fase | Stato | Condizione di uscita ed evidenza |
| --- | --- | --- |
| F0 — Coordinamento | Completata | README, AGENTS, visione, indice, piano e campione iniziale ricavati dalle fonti dell'altra chat. |
| F1 — Decisioni strutturali | Completata | Quattro specifiche definite e approvate. |
| F2 — Catalogo pilota | Importato e verificato su D1 remoto | Campione con copertura di ambiti, comuni e tipi di impegno. Almeno una scheda per ente, ruoli e luoghi verificati o dati demo dichiarati, canale di contatto, posti senza numeri inventati sulle opportunità reali. |
| F3 — Percorso di orientamento | Implementato e verificato in locale | Questionario e risultati collegati al catalogo, esperienze complete per profili sintetici diversi. Abbinamento e integrazione LLM verificati in locale secondo la specifica. |
| F4 — Gestionale CSV | Implementato e verificato in locale | Accesso amministrativo, inserimento e modifica di un'attività collegata a un'associazione, aggiornamento visibile sul portale e scritture anonime bloccate. |
| F5 — Repo pubblica e demo online | Portale e AI online, accesso CSV da definire | Repository GitHub pubblico con README per avvio e demo, URL pubblicato, test sul sito da telefono e desktop, checklist demo eseguita con profili sintetici. |
| F6 — Presentazione e riscontro | Da avviare | Consegna a Fabio di link e scaletta breve. Eventuale prova con il CSV e feedback registrati quando avvenuti. |

## F1 — Ordine del confronto

1. [001 — Questionario e matching](funzionalita/risolte/001_questionario_e_matching.md). Definita il 10 dicembre 2026. Input strutturati, LLM per il testo libero e matching deterministico.
2. [002 — Catalogo](funzionalita/risolte/002_catalogo.md). Definita il 10 dicembre 2026. Enti reali, attività documentate dove disponibili ed esempi demo espliciti.
3. [003 — Gestionale e contatto](funzionalita/risolte/003_perimetro_demo.md). Definita il 10 dicembre 2026. Aggiunta, modifica e archivio per il CSV. Pulsante «Chiedi informazioni» verso il canale esterno.
4. [004 — Architettura e pubblicazione](funzionalita/risolte/004_architettura_e_pubblicazione.md). Definita il 10 dicembre 2026. Cloudflare, link pubblico con profili di prova modificabili e modalità CSV con testo libero.

L'agente propone una scelta motivata per ogni punto e registra la decisione con Fabio prima di passare al successivo. Fabio decide sui cambi di perimetro e mette a disposizione gli accessi quando servono. L'agente gestisce ricerca, implementazione, prove e operazioni di pubblicazione già autorizzate.

## Verifiche per la demo

- Percorso con disponibilità e competenze compatibili. Il risultato spiega quale figura si può ricoprire, dove e con quale impegno.
- Percorso senza competenze specialistiche. Una mansione aperta a principianti è visibile se l'orario è compatibile.
- Percorso senza attività compatibili. Si possono ancora vedere associazioni affini con zero attività e relativo contatto.
- Percorso con indisponibilità del modello. Il questionario guidato restituisce comunque risultati.
- Dal gestionale si aggiorna una scheda e si controlla l'effetto sul portale pubblico. Controllare che la demo distingua i dati simulati.

Scaletta indicativa per il CSV: mostrare un profilo compatibile, un profilo con disponibilità molto limitata e una modifica del catalogo. Concludere chiedendo a chi gestisce oggi l'orientamento quali dati riesce ad aggiornare e quale passaggio del colloquio merita di restare umano.

## Evidenze attuali

- Le migrazioni locali importano 20 associazioni, 20 attività documentate e un esempio demo. Aperture e posti restano da confermare dove le fonti non li riportano.
- Verificati in Chrome desktop e mobile il caricamento di un profilo, la modifica dei campi, il ricalcolo dei risultati, la prova CSV con testo modificabile e il percorso guidato senza chiave. Provata la creazione di associazione e attività dal gestionale.
- Le prove automatiche verificano anche archiviazione, referente pubblico, blocco delle richieste anonime e contratto AI con provider simulato.
- Repository pubblico [FMari99/orientamento-volontariato](https://github.com/FMari99/orientamento-volontariato), branch main. Build Wrangler in modalità dry-run e tre migrazioni su D1 locale riuscite. Sul runtime Cloudflare locale il catalogo risponde con 20 enti e 21 schede, e l’area CSV nega le richieste anonime. Tre migrazioni applicate a D1 remoto. Verificati il questionario pubblico con un profilo di prova, il catalogo con 20 enti e 21 schede e il rifiuto delle letture e delle scritture anonime nell’area CSV. L’attivazione di Zero Trust Free chiede un metodo di pagamento e il consenso ad addebiti per eventuali eccedenze. L’area CSV resta chiusa in attesa della scelta di accesso. OpenRouter ha restituito Socialità e Ascolto con HTTP 200 sul profilo «Tempo per ascoltare» dopo l’adozione del router gratuito, della modalità JSON e di uno sforzo di ragionamento basso. La chiave è salvata come segreto Cloudflare.
