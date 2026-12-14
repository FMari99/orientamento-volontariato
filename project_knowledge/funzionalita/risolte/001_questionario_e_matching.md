# 001 — Questionario e criteri di orientamento

Stato: completata. Priorità: P0. Decisione aggiornata il 14 dicembre 2026.

## Questionario

- Disponibilità con giorni e intervalli orari selezionabili. Consentire più intervalli nello stesso giorno e distinguere indisponibilità da disponibilità flessibile. Limite di impegno con campo numerico e scelta esplicita fra settimana e mese.
- Il questionario CSV procede a schermate. Il profilo può essere precompilato oppure vuoto. La prima schermata delle risposte mostra subito una fascia quando si scelgono orari precisi e ne richiede almeno una valida. La patente ha due valori, sì e no.
- «Racconta qualcosa di te» chiede cause, esperienze e cosa si vorrebbe fare. «Seleziona a mano» salta l’analisi del testo. «Continua con l’AI» precompila le etichette nella schermata successiva, dove si possono correggere.
- Il portale pubblico offre esclusivamente profili sintetici selezionabili e risultati fissi. Non esegue il questionario né chiama il modello.

## Abbinamento

1. **Verificare i vincoli a livello di figura.** Per un turno fisso serve un intervallo disponibile che copra l'intero turno e un impegno minimo coerente con il tetto scelto. Se ci sono turni alternativi ne basta uno. Se un ruolo richiede più turni valgono durata e frequenza complessive del servizio richiesto. Confrontare impegni nello stesso periodo, usando le ricorrenze effettive quando note. Se il periodo o la frequenza manca e il tetto non è verificabile, indicare l'incertezza. Escludere figure chiuse o chiaramente incompatibili per turno, impegno o requisito obbligatorio dichiarato. Una disponibilità flessibile può accogliere un turno fisso con conferma da parte della persona.
2. **Attribuire un peso alle etichette.** Nell’orientamento assistito OpenRouter restituisce le etichette suggerite con peso 2 o 3. Gli altri tag hanno peso 1 quando selezionati. Un tag deselezionato non contribuisce. Nella modalità manuale tutte le selezioni hanno peso 1.
3. **Ordinare le attività ammissibili.** Il ranking esistente tiene conto della compatibilità verificabile, delle cause e delle mansioni. I pesi concorrono all’ordine delle attività. Le associazioni continuano a usare affinità e numero di attività compatibili, anche quando il conteggio è zero.
4. **Scegliere fino a cinque attività con l’AI.** Nella modalità assistita, una seconda chiamata riceve il racconto aggiornato, le sole etichette selezionate in aggiunta alle proposte, il tempo disponibile e le attività compatibili già ordinate con descrizioni, turni e impegno. Il Worker ricalcola i candidati dal catalogo e valida ID univoci e motivazioni. La rosa va in cima ai risultati, mentre le altre attività e le associazioni seguono il ranking automatico. Se la chiamata fallisce si usa l’ordine automatico.

Il catalogo pilota consente di confrontare direttamente i candidati ammissibili. La ricerca vettoriale resta da valutare se le prove con un catalogo più ampio mostrano che le etichette fanno perdere opportunità pertinenti.

## Casi da verificare

- Sabato 9–12 con tetto di due ore a settimana. Un turno fisso 10–12 è compatibile, uno dalle 11 alle 13 è fuori disponibilità, un turno 9–12 supera il tetto. Un ruolo generico con turno compatibile resta visibile.
- Una figura di autista richiede patente. Risposta «no» esclude la figura. Gli altri ruoli della stessa attività restano valutabili.
- Un'associazione ambientale affine è visibile con zero attività compatibili. Il risultato rimane valido anche se il profilo non produce alcun abbinamento con i turni.
- Se il testo chiede un turno diverso da quello selezionato, i campi strutturati governano il filtro. Con un errore del modello le selezioni continuano ad alimentare lo stesso percorso.
