# Orientamento al volontariato — POC per Modena e provincia

Prototipo per esplorare attività e associazioni a partire da disponibilità, interessi e competenze. Il catalogo iniziale comprende 20 associazioni reali, 20 attività documentate e un esempio simulato. Le schede distinguono disponibilità, dati da confermare e contenuti demo.

## Demo online

[Apri il portale pubblico](https://orientamento-volontariato.orientamento-volontariato.workers.dev/). Il percorso guidato e i suggerimenti AI sui profili di prova sono disponibili. L’area CSV online richiede la configurazione dell’accesso.

## Avvio locale

Serve Node.js 22.13 o successivo. Il server locale usa SQLite incluso in Node.

```sh
npm run dev
```

Aprire [orientamento](http://127.0.0.1:4173), [gestionale](http://127.0.0.1:4173/csv) o [prova CSV](http://127.0.0.1:4173/csv/prova). Il server locale ascolta solo su localhost. Usa un database in memoria, ripristinato ad ogni avvio. Per conservare le modifiche impostare `POC_DATABASE=./demo.sqlite` prima dell'avvio. Il gestore locale abilita l'accesso CSV per lo sviluppo. Con `POC_REQUIRE_ACCESS=1` si può provare il rifiuto di accesso.

## Prova il flusso

1. Caricare «Un sabato per l’ambiente» e mostrare i risultati. L'esempio demo è disponibile dalle 10 alle 12.
2. Cambiare il limite a un'ora. L'esempio scompare e le associazioni affini rimangono consultabili.
3. In «Area CSV», aprire «Prova l’orientamento». Partire da zero o caricare un profilo e modificarne anche il racconto. Usare dati fittizi o privi di elementi identificativi. Le risposte non vengono salvate.
4. Tornare al gestionale, aggiornare un'associazione, un'attività o un referente. Aprire il portale e controllare la modifica. Il pulsante «Chiedi informazioni» apre il canale pubblico disponibile.

Il questionario funziona senza configurare OpenRouter. Per provare l'interpretazione, impostare `OPENROUTER_API_KEY` e `OPENROUTER_MODEL` nell'ambiente locale. Usare il router `openrouter/free` o un modello con suffisso `:free` compatibile con le impostazioni di conservazione dei dati e risposta JSON. Nel portale pubblico il modello riceve solo il testo dei profili di prova. Il testo modificabile è disponibile nella prova CSV.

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

Dopo il primo deploy, configurare un'applicazione Cloudflare Access per l'URL del gestionale e tutti i suoi percorsi, comprese le API. Abilitare il codice monouso per gli indirizzi CSV autorizzati. Impostare nel Worker `ACCESS_TEAM` (origine HTTPS di Cloudflare Access) e `ACCESS_AUD` (audience dell'applicazione Access). Prima di configurare questi valori l'area risponde con accesso negato. Confermare che una sessione anonima veda il portale e non possa leggere o scrivere tramite `/csv/api/`.

Configurare `OPENROUTER_API_KEY` come segreto Worker. La configurazione usa `openrouter/free`, modificabile con `OPENROUTER_MODEL`. Ricontrollare il limite giornaliero `AI_DAILY_LIMIT`, inizialmente 30 chiamate totali per questa demo. In caso di timeout o quota esaurita resta disponibile il percorso guidato.

## Coordinamento

Per riprendere il lavoro, leggere [AGENTS.md](AGENTS.md) e il [piano](project_knowledge/piano_prima_versione.md). La [visione](project_knowledge/idea_generale_e_obiettivi.md) descrive lo scenario. L'[indice delle specifiche](project_knowledge/specifica_funzionalita.md) conserva le decisioni. Il [catalogo pilota](project_knowledge/campione_catalogo.md) documenta le fonti.
