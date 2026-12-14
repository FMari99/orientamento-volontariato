import assert from 'node:assert/strict';
import { test } from 'node:test';
import { match } from '../public/matching.mjs';
import { PROFILES } from '../public/profiles.mjs';
import { localDatabase } from '../scripts/local-database.mjs';
import worker from '../worker.mjs';

const origin = 'http://127.0.0.1:4173';
function request(path, data) {
  return new Request(origin + path, data === undefined ? undefined : {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

test('catalogo reale, profilo precompilato e variazioni degli orari', async () => {
  const env = { DB: await localDatabase() };
  const response = await worker.fetch(request('/api/catalogo'), env);
  const catalog = await response.json();
  assert.equal(catalog.associations.length, 20);
  assert.equal(catalog.activities.length, 21);
  assert.equal(catalog.referents, undefined);
  const profile = structuredClone(PROFILES.sabato);
  const fit = match(catalog, profile);
  const demo = fit.activities.find(activity => activity.status === 'demo');
  assert.equal(demo.roles.length, 2);
  assert.equal(demo.roles[0].times[0], 'Sabato 10:00–12:00');
  assert.equal(fit.associations.find(item => item.id === 'paraplegici').count, 0);
  assert.equal(match(catalog, { ...profile, hours: 1 }).activities.some(item => item.status === 'demo'), false);
  assert.equal(match(catalog, { ...profile, slots: [{ day: 5, start: '11:00', end: '13:00' }] })
    .activities.some(item => item.status === 'demo'), false);
  assert.deepEqual(match(catalog, { ...profile, availability: 'none' }).activities, []);
  assert.ok(match(catalog, { ...profile, availability: 'none' }).associations.length);
});

test('salvataggio e archivio compaiono nel portale e richiedono accesso', async () => {
  const env = { DB: await localDatabase() };
  const draft = { name: 'Associazione di prova', description: 'Descrizione di prova', city: 'Modena',
    contact: 'https://example.com/', causes: ['Cultura'] };
  assert.equal((await worker.fetch(request('/csv/api/associations', draft), env)).status, 403);
  const admin = { ...env, LOCAL_AUTH: true };
  const saved = await worker.fetch(request('/csv/api/associations', draft), admin);
  assert.equal(saved.status, 200);
  const { id } = await saved.json();
  const updated = await worker.fetch(request('/csv/api/associations/' + id, { ...draft, name: 'Nome aggiornato' }), admin);
  assert.equal(updated.status, 200);
  let catalog = await (await worker.fetch(request('/api/catalogo'), env)).json();
  assert.equal(catalog.associations.find(item => item.id === id).name, 'Nome aggiornato');
  assert.equal((await worker.fetch(request('/csv/api/associations/' + id, { archive: true }), admin)).status, 200);
  catalog = await (await worker.fetch(request('/api/catalogo'), env)).json();
  assert.equal(catalog.associations.some(item => item.id === id), false);
});

test('un referente archiviato lascia disponibile il canale pubblico della scheda', async () => {
  const env = { DB: await localDatabase(), LOCAL_AUTH: true };
  const before = await (await worker.fetch(request('/api/catalogo'), env)).json();
  assert.equal(before.activities.find(item => item.id === 'att-3').contactName, 'Virginia Di Vincenzo');
  assert.equal((await worker.fetch(request('/csv/api/referents/mensa-porta-aperta', { archive: true }), env)).status, 200);
  const after = await (await worker.fetch(request('/api/catalogo'), env)).json();
  assert.match(after.activities.find(item => item.id === 'att-3').contact, /^https:\/\//);
  assert.equal(after.activities.find(item => item.id === 'att-3').contactName, undefined);
});

test('AI riservata al CSV: pesi, soli candidati praticabili e top 5', async t => {
  const env = { DB: await localDatabase(), LOCAL_AUTH: true, OPENROUTER_API_KEY: 'test',
    OPENROUTER_MODEL: 'openrouter/free', AI_DAILY_LIMIT: 3 };
  const sent = [];
  let invalidTop = false;
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const payload = JSON.parse(init.body);
    assert.deepEqual(payload.provider, { data_collection: 'deny', zdr: true, require_parameters: true });
    assert.deepEqual(payload.response_format, { type: 'json_object' });
    const text = payload.messages[1].content;
    sent.push(text);
    const data = sent.length === 1 ? { causes: { Socialità: 3, inventata: 3 }, skills: { Ascolto: 2, Cucina: 5 } } : (() => {
      const input = JSON.parse(text);
      const top = input.candidates.slice(-5).reverse().map(({ id }) => ({ id, reason: 'Esempio di motivazione.' }));
      if (invalidTop) top[0].id = 'inesistente';
      return { top };
    })();
    return Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] });
  });

  const story = 'Vorrei ascoltare persone sole.';
  assert.equal((await worker.fetch(request('/api/interpreta', { preset: 'ascolto' }), env)).status, 404);
  assert.equal((await worker.fetch(request('/api/consiglia', { story }), env)).status, 404);
  assert.equal((await worker.fetch(request('/csv/api/consiglia', { story }), { ...env, LOCAL_AUTH: false })).status, 403);
  const response = await worker.fetch(request('/csv/api/interpreta', { story }), env);
  const weights = await response.json();
  assert.deepEqual(weights, { causes: { Socialità: 3 }, skills: { Ascolto: 2 } });
  assert.equal(sent[0], story);

  const profile = { ...PROFILES.ascolto, skills: ['Ascolto', 'Organizzazione'], weights };
  const result = await worker.fetch(request('/csv/api/consiglia', { story, profile }), env);
  const { top } = await result.json();
  const input = JSON.parse(sent[1]);
  assert.equal(input.story, story);
  assert.deepEqual(input.addedCauses, ['Salute']);
  assert.deepEqual(input.addedSkills, ['Organizzazione']);
  assert.ok(input.candidates.length > 5);
  assert.ok(input.candidates.every(item => item.roles.every(role => !/autista/i.test(role.name))));
  const catalog = await (await worker.fetch(request('/api/catalogo'), env)).json();
  assert.deepEqual(input.candidates.map(item => item.id), match(catalog, profile).activities.map(item => item.id));
  assert.deepEqual(match(catalog, profile).associations, match(catalog, { ...profile, weights: undefined }).associations);
  assert.deepEqual(top.map(item => item.id), input.candidates.slice(-5).reverse().map(item => item.id));
  assert.equal(top.length, 5);
  assert.deepEqual(await (await worker.fetch(request('/csv/api/consiglia', { story,
    profile: { ...profile, availability: 'none' } }), env)).json(), { top: [] });
  assert.equal(sent.length, 2);
  invalidTop = true;
  assert.equal((await worker.fetch(request('/csv/api/consiglia', { story, profile }), env)).status, 503);
  assert.equal((await worker.fetch(request('/csv/api/interpreta', { story }), env)).status, 429);
});

test('mancanza della chiave lascia disponibile il questionario guidato', async () => {
  const env = { DB: await localDatabase(), LOCAL_AUTH: true };
  assert.equal((await worker.fetch(request('/csv/api/interpreta', { story: 'Un racconto di prova.' }), env)).status, 503);
  assert.equal((await worker.fetch(request('/api/catalogo'), env)).status, 200);
});

test('la password CSV emette una sessione, protegge il testo libero e vincola l’origine', async () => {
  const csvOrigin = 'https://demo.example';
  const env = {
    DB: await localDatabase(), CSV_ADMIN_PASSWORD: 'password-locale-di-prova',
    ASSETS: { fetch: request => {
      assert.equal(request.headers.get('Cookie'), null);
      return new Response(new URL(request.url).pathname);
    } },
  };
  function send(path, options) {
    return worker.fetch(new Request(csvOrigin + path, options), env);
  }
  function login(password, requestOrigin = csvOrigin) {
    return send('/csv/login?next=prova', { method: 'POST', headers: { Origin: requestOrigin },
      body: new URLSearchParams({ password }) });
  }
  const screen = await send('/csv/prova');
  assert.equal(screen.status, 200);
  assert.match(await screen.text(), /Password della demo/);
  assert.equal((await send('/csv/api/catalogo')).status, 403);
  assert.equal((await login('errata')).status, 401);
  assert.equal((await login(env.CSV_ADMIN_PASSWORD, 'https://elsewhere.example')).status, 403);

  const signedIn = await login(env.CSV_ADMIN_PASSWORD);
  assert.equal(signedIn.status, 303);
  assert.equal(signedIn.headers.get('Location'), '/csv/prova');
  const cookie = signedIn.headers.get('Set-Cookie');
  assert.match(cookie, /Path=\/csv; Secure; HttpOnly; SameSite=Strict/);
  const credentials = { Cookie: cookie.split(';')[0] };
  const page = await send('/csv/prova', { headers: credentials });
  assert.equal(page.headers.get('Cache-Control'), 'private, no-store');
  assert.equal(await page.text(), '/');
  assert.equal((await send('/csv/api/catalogo', { headers: credentials })).status, 200);
  assert.equal((await send('/csv/api/catalogo', { headers: { Cookie: credentials.Cookie + 'a' } })).status, 403);

  const logout = await send('/csv/logout', { method: 'POST', headers: { ...credentials, Origin: csvOrigin } });
  assert.equal(logout.status, 303);
  assert.match(logout.headers.get('Set-Cookie'), /Max-Age=0/);
});
