import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { localDatabase } from './local-database.mjs';
import worker from '../worker.mjs';

const root = new URL('../', import.meta.url);
const DB = await localDatabase(process.env.POC_DATABASE);
const TYPES = { '.css': 'text/css', '.mjs': 'text/javascript', '.html': 'text/html' };
const ASSETS = {
  async fetch(request) {
    const path = new URL(request.url).pathname;
    const filename = /^\/[a-z][a-z0-9-]*\.(css|mjs)$/.test(path) ? path.slice(1) : 'index.html';
    const type = TYPES[filename.slice(filename.lastIndexOf('.'))];
    try {
      return new Response(await readFile(new URL('public/' + filename, root)), {
        headers: { 'Content-Type': type + '; charset=utf-8' },
      });
    } catch {
      return new Response('File non trovato', { status: 404 });
    }
  },
};

const port = Number(process.env.POC_PORT) || 4173;
const env = { DB, ASSETS, LOCAL_AUTH: process.env.POC_REQUIRE_ACCESS !== '1',
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY, OPENROUTER_MODEL: process.env.OPENROUTER_MODEL };
createServer(async (req, res) => {
  try {
    const origin = 'http://' + (req.headers.host || '127.0.0.1:' + port);
    const options = { method: req.method, headers: req.headers };
    if (!['GET', 'HEAD'].includes(req.method)) {
      options.body = Readable.toWeb(req);
      options.duplex = 'half';
    }
    const response = await worker.fetch(new Request(origin + req.url, options), env);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
  } catch {
    res.writeHead(500).end('Errore del server locale');
  }
}).listen(port, '127.0.0.1', () => process.stdout.write('Demo locale http://127.0.0.1:' + port + '\n'));
