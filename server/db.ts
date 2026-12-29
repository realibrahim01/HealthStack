import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { NUTRIENT_KEYS } from '../shared/nutrients.ts';

type Query = <T = any>(sql: string, params?: unknown[]) => Promise<T[]>;
export type DB = { q: Query; tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>; close: () => Promise<void> };

const DATE_OID = 1082;
const asText = (v: string) => v; // keep SQL dates as 'YYYY-MM-DD'; a JS Date would shift them by timezone

function postgres(url: string): DB {
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.DB_POOL ?? 10),
    types: { getTypeParser: (oid: number, format?: any) => (oid === DATE_OID ? asText : pg.types.getTypeParser(oid, format)) } as any,
  });
  pool.on('error', (e) => console.error('idle database connection failed:', e.message));
  return {
    q: async (sql, params) => (await pool.query(sql, params)).rows,
    tx: async (fn) => {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        const out = await fn(async (sql, params) => (await c.query(sql, params)).rows);
        await c.query('COMMIT');
        c.release();
        return out;
      } catch (e) {
        // If even ROLLBACK fails the connection is broken: destroy it instead of returning it to the pool.
        await c.query('ROLLBACK').then(() => c.release(), () => c.release(true));
        throw e;
      }
    },
    close: () => pool.end(),
  };
}

/** Embedded Postgres (WASM) for development and tests: same SQL, nothing to install. */
async function embedded(dir?: string): Promise<DB> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dir) fs.mkdirSync(dir, { recursive: true });
  const db = await PGlite.create(dir ?? 'memory://', { parsers: { [DATE_OID]: asText } });
  const wrap = (c: { query: any; exec: any }): Query => async (sql, params) =>
    params ? (await c.query(sql, params)).rows : ((await c.exec(sql)) as any[]).at(-1)?.rows ?? [];
  return { q: wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t))) as Promise<any>, close: () => db.close() };
}

export async function openDb(url = process.env.DATABASE_URL): Promise<DB> {
  if (!url && process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is required in production');
  const db = url === 'memory' ? await embedded() : url ? postgres(url) : await embedded(path.join(import.meta.dirname, '.data'));
  await migrate(db);
  return db;
}

const FOOD_COLS = ['source_id', 'name', 'base_amount', 'base_unit', 'servings', ...NUTRIENT_KEYS];

async function migrate(db: DB) {
  await db.tx(async (q) => {
    await q('SELECT pg_advisory_xact_lock(727274)'); // two instances starting together must not both migrate
    await q('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const done = new Set((await q<{ name: string }>('SELECT name FROM migrations')).map((r) => r.name));
    const dir = path.join(import.meta.dirname, 'migrations');
    for (const name of fs.readdirSync(dir).sort()) {
      if (done.has(name)) continue;
      await q(fs.readFileSync(path.join(dir, name), 'utf8'));
      await q('INSERT INTO migrations (name) VALUES ($1)', [name]);
    }
    // Food data is versioned by file size + count so a refreshed dataset is picked up on the next start.
    for (const source of ['curated', 'usda']) {
      const text = fs.readFileSync(path.join(import.meta.dirname, `data/${source}-foods.json`), 'utf8');
      const tag = `foods:${source}:${text.length}`;
      if (done.has(tag)) continue;
      const cols = FOOD_COLS.join(', ');
      await q(
        `INSERT INTO foods (source, ${cols})
         SELECT $1, ${FOOD_COLS.map((c) => 'r.' + c).join(', ')} FROM jsonb_populate_recordset(null::foods, $2::jsonb) r
         ON CONFLICT (source, source_id) DO UPDATE SET ${FOOD_COLS.slice(1).map((c) => `${c} = EXCLUDED.${c}`).join(', ')}`,
        [source, text],
      );
      await q('INSERT INTO migrations (name) VALUES ($1)', [tag]);
    }
  });
}
