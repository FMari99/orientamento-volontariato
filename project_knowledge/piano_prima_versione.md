# Piano della prima POC

Ultimo aggiornamento: 14 dicembre 2026.

**Ripartire da F6.** La demo pubblica mostra profili e risultati fissi. Nell’area CSV con password il questionario a schermate offre la selezione manuale oppure la prova assistita con etichette pesate e fino a cinque attività motivate.

| Fase | Stato | Condizione di uscita ed evidenza |
| --- | --- | --- |
| F0 — Coordinamento | Completata | README, AGENTS, visione, indice, piano e campione iniziale ricavati dalle fonti dell'altra chat. |
| F1 — Decisioni strutturali | Completata | Quattro specifiche definite e approvate. |
| F2 — Catalogo pilota | Importato e verificato su D1 remoto | Campione con copertura di ambiti, comuni e tipi di impegno. Almeno una scheda per ente, ruoli e luoghi verificati o dati demo dichiarati, canale di contatto, posti senza numeri inventati sulle opportunità reali. |
| F3 — Percorso di orientamento | Implementato e verificato in locale | Questionario e risultati collegati al catalogo, esperienze complete per profili sintetici diversi. Abbinamento e integrazione LLM verificati in locale secondo la specifica. |
| F4 — Gestionale CSV | Implementato e verificato in locale | Accesso amministrativo, inserimento e modifica di un'attività collegata a un'associazione, aggiornamento visibile sul portale e scritture anonime bloccate. |
| F5 — Repo pubblica e demo online | Pubblicata e verificata | Repository pubblico con README, demo pubblica statica e prova CSV protetta. Verificate le schermate in Chrome desktop e mobile emulato in locale e il flusso assistito sul sito pubblicato in Chrome mobile emulato. |
| F6 — Presentazione e riscontro | Da avviare | Consegna a Fabio di link e scaletta breve. Eventuale prova con il CSV e feedback registrati quando avvenuti. |

## F1 — Ordine del confronto

1. [001 — Questionario e matching](funzionalita/risolte/001_questionario_e_matching.md). Definita il 10 dicembre 2026. Input strutturati, LLM per il testo libero e matching deterministico.
2. [002 — Catalogo](funzionalita/risolte/002_catalogo.md). Definita il 10 dicembre 2026. Enti reali, attività documentate dove disponibili ed esempi demo espliciti.
3. [003 — Gestionale e contatto](funzionalita/risolte/003_perimetro_demo.md). Definita il 10 dicembre 2026. Aggiunta, modifica e archivio per il CSV. Pulsante «Chiedi informazioni» verso il canale esterno.
4. [004 — Architettura e pubblicazione](funzionalita/risolte/004_architettura_e_pubblicazione.md). Cloudflare, demo pubblica statica; questionario modificabile e API AI nella modalità CSV con password dedicata.

L'agente propone una scelta motivata per ogni punto e registra la decisione con Fabio prima di passare al successivo. Fabio decide sui cambi di perimetro e mette a disposizione gli accessi quando servono. L'agente gestisce ricerca, implementazione, prove e operazioni di pubblicazione già autorizzate.

## Verifiche per la demo

- Percorso con disponibilità e competenze compatibili. Il risultato spiega quale figura si può ricoprire, dove e con quale impegno.
- Percorso senza competenze specialistiche. Una mansione aperta a principianti è visibile se l'orario è compatibile.
- Percorso senza attività compatibili. Si possono ancora vedere associazioni affini con zero attività e relativo contatto.
- Percorso con indisponibilità del modello. Il questionario guidato restituisce comunque risultati.
- Dal gestionale si aggiorna una scheda e si controlla l'effetto riaprendo la prova CSV. Controllare che la demo distingua i dati simulati.

Scaletta indicativa per il CSV: mostrare un profilo compatibile, un profilo con disponibilità molto limitata e una modifica del catalogo. Concludere chiedendo a chi gestisce oggi l'orientamento quali dati riesce ad aggiornare e quale passaggio del colloquio merita di restare umano.

## Evidenze attuali

- Le migrazioni locali importano 20 associazioni, 20 attività documentate e un esempio demo. Aperture e posti restano da confermare dove le fonti non li riportano.
- Verificati in Chrome desktop e mobile il caricamento di un profilo, la modifica dei campi, il ricalcolo dei risultati, la prova CSV con testo modificabile e il percorso guidato senza chiave. Provata la creazione di associazione e attività dal gestionale.
- Le prove automatiche verificano anche archiviazione, referente pubblico, blocco delle richieste anonime e contratto AI con provider simulato.
- Repository pubblico [FMari99/orientamento-volontariato](https://github.com/FMari99/orientamento-volontariato), branch main. Build Wrangler in modalità dry-run e tre migrazioni D1 riuscite in locale e sul database remoto. Catalogo online verificato con 20 enti e 21 schede.
- In Chrome desktop sono stati provati online l’orientamento pubblico con un profilo sintetico e l’accesso CSV con password dedicata, configurata come segreto Cloudflare. Nella prova CSV è stato modificato il testo di «Tempo per ascoltare» descrivendo la preparazione di pasti per una mensa. OpenRouter ha suggerito Povertà e Cucina dal nuovo testo. Verificati anche l’accesso al gestionale, il logout e il blocco di letture e scritture anonime.
- Revisione del 14 dicembre verificata in Chrome desktop e mobile emulato: fascia obbligatoria e protetta, percorso manuale, selezioni modificabili e attività consigliate. Sul Worker pubblicato, la demo pubblica non ha effettuato richieste API. Con la password CSV, OpenRouter ha restituito le etichette con i pesi e cinque attività motivate per un racconto fittizio su ascolto e cucina, con Organizzazione aggiunta a mano.
- Le attività sono mostrate a tutta larghezza, una per riga. I risultati CSV spiegano quando si usa il percorso manuale, quando il modello non è disponibile o quando mancano attività da consigliare. Verificati in Chrome desktop e mobile emulato il layout, il blocco della prima chiamata per quota e la visibilità delle motivazioni con provider simulato.
