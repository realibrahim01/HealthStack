import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { serveStatic } from '@hono/node-server/serve-static';
import { compress } from 'hono/compress';
import { aiFromEnv } from './ai.ts';
import { createApp, type Mailer } from './app.ts';
import { openDb } from './db.ts';

const prod = process.env.NODE_ENV === 'production';
const { RESEND_API_KEY, MAIL_FROM } = process.env;

const mail: Mailer = RESEND_API_KEY && MAIL_FROM
  ? async (to, subject, text) => {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify({ from: MAIL_FROM, to, subject, text }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`mail provider returned ${res.status}`);
    }
  : prod ? null : async (to, subject, text) => console.log(`[dev mail] ${to} | ${subject}\n${text}`);

const db = await openDb();
const app = createApp({
  db, ai: aiFromEnv(), mail,
  webOrigin: process.env.WEB_ORIGIN ?? (prod ? undefined : 'http://localhost:8081'),
  clientIp: (c) =>
    // Trust the proxy's header only when told there is a proxy; otherwise anyone could forge it. The last hop is the proxy's own entry.
    (process.env.TRUST_PROXY === '1' && c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim()) || getConnInfo(c).remote.address || 'unknown',
});

// The exported web app, when it has been built.
const dist = path.join(import.meta.dirname, '../dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  const root = path.relative(process.cwd(), dist) || '.';
  app.use('/*', compress());
  app.use('/_expo/*', async (c, next) => { await next(); if (c.res.ok) c.header('cache-control', 'public, max-age=31536000, immutable'); });
  app.use('/*', serveStatic({ root }));
  app.get('/*', serveStatic({ root, path: 'index.html' }));
}

const purge = () => db.q('DELETE FROM sessions WHERE expires_at < now(); DELETE FROM password_resets WHERE expires_at < now()').catch((e) => console.error('cleanup failed:', e.message));
await purge();
setInterval(purge, 86_400_000).unref();

const server = serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, (i) => console.log(`HealthStack listening on http://localhost:${i.port}`));
for (const s of ['SIGTERM', 'SIGINT']) process.once(s, () => server.close(async () => { await db.close(); process.exit(0); }));
