# Orientamento al volontariato — POC per Modena e provincia

Prototipo per esplorare attività e associazioni a partire da disponibilità, interessi e competenze. Il catalogo iniziale comprende 20 associazioni reali, 20 attività documentate e un esempio simulato. Le schede distinguono disponibilità, dati da confermare e contenuti demo.

## Demo online

[Apri la demo pubblica](https://orientamento-volontariato.orientamento-volontariato.workers.dev/) per scegliere un profilo e leggere il suo esempio di risultato. La [prova CSV](https://orientamento-volontariato.orientamento-volontariato.workers.dev/csv/prova) richiede la password dedicata e permette di compilare o modificare davvero il questionario.

## Avvio locale

Serve Node.js 22.13 o successivo. Il server locale usa SQLite incluso in Node.

```sh
npm run dev
```

Aprire [orientamento](http://127.0.0.1:4173), [gestionale](http://127.0.0.1:4173/csv) o [prova CSV](http://127.0.0.1:4173/csv/prova). Il server locale ascolta solo su localhost. Usa un database in memoria, ripristinato ad ogni avvio. Per conservare le modifiche impostare `POC_DATABASE=./demo.sqlite` prima dell'avvio. Il gestore locale abilita l'accesso CSV per lo sviluppo. Con `POC_REQUIRE_ACCESS=1` si può provare il rifiuto di accesso.

## Prova il flusso

1. In pubblico, scegli un profilo e consulta l’esempio fisso di attività e associazioni. La demo non interroga il catalogo o OpenRouter.
2. In «Area CSV», apri «Prova l’orientamento». Parti da zero o carica un profilo. Imposta fasce, ore e patente, poi seleziona a mano interessi e competenze oppure scrivi un racconto e continua con l’AI.
3. Nel percorso AI, rivedi le etichette suggerite. Il sistema applica i vincoli di disponibilità e ordina i risultati. OpenRouter può selezionare fino a cinque attività con motivazione. Le altre attività e le associazioni mantengono l’ordine calcolato.
4. Per aggiornare il catalogo effettivo, modifica un’associazione, un’attività o un referente nel gestionale e riapri la prova CSV. Il pulsante «Chiedi informazioni» apre il canale pubblico disponibile.

Il percorso manuale funziona senza OpenRouter. Per provare quello assistito, imposta `OPENROUTER_API_KEY` e `OPENROUTER_MODEL` nell’ambiente. Usa `openrouter/free` o un modello con suffisso `:free` compatibile con le impostazioni di conservazione dei dati e risposta JSON. Usa dati fittizi o privi di elementi identificativi. Le risposte non vengono salvate dall’app.

## Verifiche

```sh
npm test
```

Le prove usano il catalogo SQLite e lo stesso handler usato dal Worker. Coprono matching, modifica e archiviazione, autorizzazione, referenti, limite AI e funzionamento senza chiave. Il provider AI è simulato nei test.

## Deploy su Cloudflare

Per Wrangler verificare la versione di Node richiesta dal CLI, almeno 22.19 per Wrangler 4.173.0. Autenticarsi con `npx wrangler login`, creare il database e copiare il suo UUID in una configurazione locale. `wrangler.local.jsonc` è ignorato da Git.

```sh
npx wrangler d1 create orientamento-volontariato
cp wrangler.jsonc wrangler.local.jsonc
# Inserire in wrangler.local.jsonc il D1 database_id restituito dal comando.
npx wrangler d1 migrations apply orientamento-volontariato --remote --config wrangler.local.jsonc
npx wrangler deploy --config wrangler.local.jsonc
```

Per la demo, generare una password casuale di almeno 24 caratteri e inserirla come segreto Worker `CSV_ADMIN_PASSWORD`. Il login in `/csv` crea una sessione firmata valida otto ore. Cambiando il segreto si interrompono tutte le sessioni precedenti. Conservare la password fuori dal repository e distribuirla solo a chi deve provare il gestionale.

Per un’installazione con Cloudflare Access, omettere il segreto della password e proteggere `/csv` e `/csv/*`, comprese le API. Configurare il Worker con `ACCESS_TEAM` (origine HTTPS Cloudflare Access) e `ACCESS_AUD` (audience dell’applicazione). Senza una delle due modalità l’area CSV rifiuta l’accesso. In entrambi i casi verificare che una sessione anonima possa leggere il portale e sia bloccata su `/csv/api/`.

Configurare `OPENROUTER_API_KEY` come segreto Worker. La configurazione usa `openrouter/free`, modificabile con `OPENROUTER_MODEL`. Ricontrollare il limite giornaliero `AI_DAILY_LIMIT`, inizialmente 30 chiamate totali per questa demo. In caso di timeout o quota esaurita resta disponibile il percorso guidato.

## Coordinamento

Per riprendere il lavoro, leggere [AGENTS.md](AGENTS.md) e il [piano](project_knowledge/piano_prima_versione.md). La [visione](project_knowledge/idea_generale_e_obiettivi.md) descrive lo scenario. L'[indice delle specifiche](project_knowledge/specifica_funzionalita.md) conserva le decisioni. Il [catalogo pilota](project_knowledge/campione_catalogo.md) documenta le fonti.
