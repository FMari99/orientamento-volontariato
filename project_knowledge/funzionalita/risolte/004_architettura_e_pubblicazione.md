# 004 — Architettura, OpenRouter e pubblicazione

Stato: completata. Priorità: P0.

## Architettura approvata

- Fonte in un repository GitHub pubblico con README per avvio locale, catalogo iniziale, prove e deploy.
- Applicazione su **Cloudflare Workers** con frontend statico, API e matching sulla stessa origine. **D1** per il solo catalogo. Il catalogo è riproducibile con migrazioni e dati dimostrativi versionati. Il piano gratuito di Workers include D1 con limiti propri. Per la POC basta un URL `workers.dev`. [Workers con contenuti statici e API](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/) · [Piano e limiti D1](https://developers.cloudflare.com/d1/platform/pricing/).
- Per la prima demo l’area CSV e le API amministrative sono protette da una password dedicata impostata come segreto `CSV_ADMIN_PASSWORD`. Il Worker verifica la sessione firmata a ogni richiesta riservata. La sessione dura otto ore e «Esci» rimuove il cookie. Cambiare password invalida tutte le sessioni precedenti. Decisione successiva al deploy, approvata per evitare il metodo di pagamento richiesto da Zero Trust Free.
- Cloudflare Access con codice via email resta un’alternativa configurabile per una futura installazione. Il Worker verifica comunque l’identità sulle API. [Access per un percorso](https://developers.cloudflare.com/workers/configuration/cloudflare-access/#protect-a-specific-hostname-custom-domain-or-path).
- GitHub Pages resta un'alternativa per il frontend statico. Per un gestionale con modifiche persistenti e una chiave OpenRouter protetta servirebbe collegarlo anche a un servizio server. [Documentazione GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## OpenRouter e limiti

Una chiave dedicata nel Worker, una chiamata per interpretare il profilo con modello gratuito configurabile, timeout e un limite globale per il progetto. Validare il modello effettivo e la quota prima del deploy. Il percorso a selezione resta disponibile anche senza chiave o quando il modello è indisponibile. Il servizio non passa automaticamente a modelli a pagamento. OpenRouter dichiara 20 richieste al minuto per le varianti gratuite e una quota giornaliera che può salire da 50 a 1.000 in base ai crediti acquistati. [OpenRouter, modelli gratuiti](https://openrouter.ai/collections/free-models).

## Modalità della demo

Il link pubblico offre orientamento guidato senza account e profili fittizi selezionabili che attivano l’AI. La scelta del profilo precompila tutti i campi. Ogni campo strutturato è modificabile e il matching usa il valore corrente. Il testo predefinito consultabile può essere interpretato tramite un identificativo riconosciuto dal server.

Nell’area protetta, il CSV ha inoltre una modalità di prova per compilare tutto da zero o modificare anche il testo del profilo precompilato. Il modello interpreta la versione corrente. Usare profili di prova o risposte prive di elementi identificativi. L’app non salva le risposte e non le include nei log. Prima di aprire il testo libero al pubblico o trattare dati identificabili, concordare con il CSV modalità di trattamento e provider. [Impostazioni di instradamento OpenRouter](https://learn.openrouter.ai/courses/control-routing/provider-selection).
