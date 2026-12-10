CREATE TABLE IF NOT EXISTS referents (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1))
);

INSERT INTO referents (id, payload) VALUES
  ('mensa-porta-aperta', '{"firstName":"Virginia","lastName":"Di Vincenzo","email":"virginia.divincenzo@portaapertamodena.it","phone":"","source":"https://www.portaapertamodena.it/diventa-volontario/"}'),
  ('emporio-portobello', '{"firstName":"Sofia","lastName":"Rovatti","email":"sofia.rovatti@portaapertamodena.it","phone":"","source":"https://www.portaapertamodena.it/diventa-volontario/"}');

UPDATE activities SET payload = json_set(payload, '$.referentId', 'mensa-porta-aperta') WHERE id = 'att-3';
UPDATE activities SET payload = json_set(payload, '$.referentId', 'emporio-portobello') WHERE id = 'att-4';
