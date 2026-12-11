const SESSION_SECONDS = 8 * 60 * 60;
const COOKIE = '__Secure-csv_session';
const encoder = new TextEncoder();
const cookieFlags = 'Path=/csv; Secure; HttpOnly; SameSite=Strict';

async function signingKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function encodeSignature(signature) {
  return btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeSignature(signature) {
  return Uint8Array.from(atob(signature.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}

export async function hasCsvSession(request, password) {
  if (!password) return false;
  const header = request.headers.get('Cookie') || '';
  const token = header.split(';').map(part => part.trim())
    .find(part => part.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const fields = token?.match(/^(\d{10})\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/);
  if (!fields || Number(fields[1]) <= Math.floor(Date.now() / 1000)) return false;
  const [, expires, nonce, signature] = fields;
  return crypto.subtle.verify('HMAC', await signingKey(password), decodeSignature(signature),
    encoder.encode('csv-session:' + expires + '.' + nonce));
}

export function csvLoginPage(next, failed = false) {
  const hint = failed ? '<p class="error" role="alert">La password inserita non è corretta.</p>' : '';
  return new Response(`<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Accesso area CSV</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="shell login-shell">
    <section class="panel">
      <h1>Area CSV</h1>
      <p class="hint">Accedi al gestionale e prova i profili con testo modificabile.</p>
      <form method="post" action="/csv/login${next === '/csv/prova' ? '?next=prova' : ''}">
        <label class="field">Password della demo
          <input type="password" name="password" autocomplete="current-password" maxlength="128" required>
        </label>
        ${hint}
        <div class="actions"><button type="submit">Accedi</button><a href="/">Torna al portale</a></div>
      </form>
    </section>
  </main>
</body>
</html>`, { status: failed ? 401 : 200, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  } });
}

function sessionRedirect(path, cookie) {
  return new Response(null, { status: 303, headers: {
    Location: path, 'Cache-Control': 'no-store', 'Set-Cookie': COOKIE + '=' + cookie,
  } });
}

export async function csvLogin(request, password, next) {
  const type = request.headers.get('content-type') || '';
  if (!type.startsWith('application/x-www-form-urlencoded') || Number(request.headers.get('content-length')) > 2048) {
    return csvLoginPage(next, true);
  }
  const supplied = (await request.formData()).get('password');
  if (typeof supplied !== 'string' || !supplied || supplied.length > 128) return csvLoginPage(next, true);
  const expectedKey = await signingKey(password);
  const proof = encoder.encode('csv-password-check');
  const signature = await crypto.subtle.sign('HMAC', expectedKey, proof);
  const accepted = await crypto.subtle.verify('HMAC', await signingKey(supplied), signature, proof);
  if (!accepted) return csvLoginPage(next, true);
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = expires + '.' + crypto.randomUUID();
  const token = encodeSignature(await crypto.subtle.sign('HMAC', expectedKey, encoder.encode('csv-session:' + payload)));
  return sessionRedirect(next, payload + '.' + token + '; Max-Age=' + SESSION_SECONDS + '; ' + cookieFlags);
}

export function csvLogout() {
  return sessionRedirect('/csv', '; Max-Age=0; ' + cookieFlags);
}
