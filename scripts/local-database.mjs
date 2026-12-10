import { readFile, readdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const root = new URL('../', import.meta.url);

export async function localDatabase(path = ':memory:') {
  const sql = new DatabaseSync(path);
  sql.exec('PRAGMA foreign_keys = ON; CREATE TABLE IF NOT EXISTS applied (file TEXT PRIMARY KEY);');
  for (const file of (await readdir(new URL('migrations/', root))).filter(name => name.endsWith('.sql')).sort()) {
    if (sql.prepare('SELECT file FROM applied WHERE file = ?').get(file)) continue;
    const migration = await readFile(new URL('migrations/' + file, root), 'utf8');
    sql.exec('BEGIN');
    try {
      sql.exec(migration);
      sql.prepare('INSERT INTO applied VALUES (?)').run(file);
      sql.exec('COMMIT');
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }

  function statement(query, args = []) {
    const prepared = sql.prepare(query);
    return {
      bind: (...values) => statement(query, values),
      all: async () => ({ results: prepared.all(...args) }),
      first: async () => prepared.get(...args),
      run: async () => prepared.run(...args),
    };
  }

  return { prepare: statement, batch: queries => Promise.all(queries.map(query => query.all())) };
}
