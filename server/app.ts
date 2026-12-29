import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { insights, localDate, MAX_KCAL, MIN_KCAL, summarise, ageOn, addDays, daysBetween, workoutKcal, WORKOUTS } from '../shared/health.ts';
import { planDay, SHARE, suggestMeals } from '../shared/meals.ts';
import { MICRO_KEYS, NUTRIENT_KEYS, scale, type Nutrients } from '../shared/nutrients.ts';
import { MEALS, type DayStat, type Entry, type Food, type Me } from '../shared/types.ts';
import { aiParseMeal, parseMeal, SYSTEM, urgentReply, type AI, type ParsedItem } from './ai.ts';
import { checkPassword, createSession, hashPassword, overLimit, resetCode, SESSION_DAYS, sha } from './auth.ts';
import type { DB } from './db.ts';

export type Mailer = ((to: string, subject: string, text: string) => Promise<void>) | null;
type Deps = { db: DB; ai: AI; mail: Mailer; webOrigin?: string; clientIp?: (c: Context) => string };
type Env = { Variables: { user: Me; token: string } };

const MIN = 60_000;
const fail = (status: 400 | 401 | 403 | 404 | 409 | 429 | 502 | 503, message: string) => new HTTPException(status, { message });

const date = z.iso.date().refine((d) => d >= '2000-01-01' && d <= addDays(localDate(), 2), 'Date is out of range');
const uuid = z.uuid();
const meal = z.enum(MEALS);
const amount = z.number().positive().max(10_000);
const text = (max: number) => z.string().trim().min(1).max(max);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(10, 'Use at least 10 characters').max(128);

const nutrientShape = {
  kcal: z.number().min(0).max(10_000),
  protein_g: z.number().min(0).max(1000),
  carbs_g: z.number().min(0).max(1500),
  fat_g: z.number().min(0).max(1000),
  ...(Object.fromEntries(MICRO_KEYS.map((k) => [k, z.number().min(0).max(100_000).nullish()])) as Record<(typeof MICRO_KEYS)[number], z.ZodOptional<z.ZodNullable<z.ZodNumber>>>),
};
const CustomFood = z.strictObject({
  name: text(120), base_amount: amount, base_unit: z.enum(['g', 'ml', 'piece']),
  servings: z.array(z.strictObject({ name: text(60), amount })).max(6).default([]), ...nutrientShape,
});
const NewEntry = z.strictObject({
  date, meal, food_id: uuid.optional(), amount: amount.default(1),
  custom: z.strictObject({ name: text(160), ...nutrientShape }).optional(),
}).refine((e) => !!e.food_id !== !!e.custom, 'Send either food_id or custom');

const ProfilePatch = z.strictObject({
  name: text(80), sex: z.enum(['female', 'male']).nullable(),
  birth_date: z.iso.date().refine((d) => { const a = ageOn(d, localDate()); return a >= 13 && a <= 120; }, 'HealthStack is for people aged 13 and over').nullable(),
  height_cm: z.number().min(90).max(250).nullable(),
  activity: z.enum(['sedentary', 'light', 'active', 'very_active']), goal: z.enum(['lose', 'maintain', 'gain']),
  goal_weight_kg: z.number().min(25).max(400).nullable(), diet: z.enum(['any', 'egg', 'vegetarian', 'vegan']),
  avoid: z.string().trim().max(300), units: z.enum(['metric', 'imperial']),
  kcal_target: z.int().min(MIN_KCAL).max(MAX_KCAL), protein_target: z.int().min(0).max(500),
  carbs_target: z.int().min(0).max(1000), fat_target: z.int().min(0).max(400),
  steps_target: z.int().min(500).max(100_000), water_target_ml: z.int().min(250).max(10_000), workout_min_target: z.int().min(0).max(3000),
  ai_consent: z.boolean(), onboarded: z.boolean(),
}).partial().refine((p) => Object.keys(p).length > 0, 'Nothing to update');

const PROFILE_COLS = Object.keys(ProfilePatch.shape);
const ME = `u.id, u.email, ${PROFILE_COLS.map((c) => 'u.' + c).join(', ')},
  (SELECT weight_kg FROM daily_metrics m WHERE m.user_id = u.id AND weight_kg IS NOT NULL ORDER BY date DESC LIMIT 1) AS weight_kg`;
const NUT = NUTRIENT_KEYS.join(', ');
const FOOD = `id, name, source, base_amount, base_unit, servings, ${NUT}`;
const ENTRY = `id, date, meal, name, food_id, amount, unit, ${NUT}`;
const WORKOUT = 'id, date, type, minutes, kcal, notes, exercises';

/** One row per calendar day in the range, including empty days. */
const RANGE_SQL = `
  SELECT d::date AS date, coalesce(n.entries, 0)::int AS entries, coalesce(n.micro_entries, 0)::int AS micro_entries,
    ${NUTRIENT_KEYS.map((k) => (MICRO_KEYS.includes(k as any) ? `n.${k}` : `coalesce(n.${k}, 0) AS ${k}`)).join(', ')},
    coalesce(m.water_ml, 0) AS water_ml, m.steps, m.weight_kg,
    coalesce(w.workout_min, 0)::int AS workout_min, coalesce(w.foot_kcal, 0)::int AS foot_kcal, coalesce(w.other_kcal, 0)::int AS other_kcal
  FROM generate_series($2::date, $3::date, interval '1 day') d
  LEFT JOIN (SELECT date, count(*) AS entries, count(fiber_g) AS micro_entries, ${NUTRIENT_KEYS.map((k) => `sum(${k}) AS ${k}`).join(', ')}
    FROM food_entries WHERE user_id = $1 AND date BETWEEN $2::date AND $3::date GROUP BY date) n ON n.date = d::date
  LEFT JOIN daily_metrics m ON m.user_id = $1 AND m.date = d::date
  LEFT JOIN (SELECT date, sum(minutes) AS workout_min, sum(kcal) FILTER (WHERE type = ANY($4)) AS foot_kcal, sum(kcal) FILTER (WHERE type <> ALL($4)) AS other_kcal
    FROM workouts WHERE user_id = $1 AND date BETWEEN $2::date AND $3::date GROUP BY date) w ON w.date = d::date
  ORDER BY d`;
const FOOT = Object.keys(WORKOUTS).filter((k) => WORKOUTS[k].foot);

// What people type -> what the curated list calls it.
const ALIAS: Record<string, string> = {
  egg: 'Boiled egg', rice: 'White rice (cooked)', roti: 'Roti / chapati', chapati: 'Roti / chapati', chapatti: 'Roti / chapati', dal: 'Dal (cooked)', daal: 'Dal (cooked)',
  milk: 'Milk (toned)', curd: 'Curd / yogurt', yogurt: 'Curd / yogurt', dahi: 'Curd / yogurt', chai: 'Milk tea (chai)', tea: 'Milk tea (chai)', coffee: 'Black coffee',
  chicken: 'Chicken breast', bread: 'Bread (white)', toast: 'Bread (white)', dosa: 'Dosa (plain)', paratha: 'Paratha (plain)', rajma: 'Rajma (cooked)', potato: 'Potato (boiled)', whey: 'Whey protein scoop',
};
const PIECE_G: Record<string, number> = { 'Bread (white)': 30, 'Bread (brown)': 30, Orange: 130, Mango: 200, 'Potato (boiled)': 150, Dates: 8, Almonds: 1.2, 'Milk tea (chai)': 150, 'Black coffee': 200, 'Milk (toned)': 250 };

export function createApp({ db, ai, mail, webOrigin, clientIp = () => 'local' }: Deps) {
  const app = new Hono<Env>();

  app.use(secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], // react-native-web injects <style>
      imgSrc: ["'self'", 'data:'], fontSrc: ["'self'", 'data:'], objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"], formAction: ["'self'"],
    },
    strictTransportSecurity: process.env.NODE_ENV === 'production' ? 'max-age=31536000; includeSubDomains' : false,
  }));
  if (webOrigin) app.use('/api/*', cors({ origin: webOrigin, credentials: true, allowHeaders: ['content-type', 'x-client', 'authorization'], allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] }));
  app.use('/api/*', bodyLimit({ maxSize: 200 * 1024, onError: () => { throw new HTTPException(413, { message: 'Request is too large' }); } }));
  app.use('/api/*', async (c, next) => { await next(); c.header('cache-control', 'no-store'); });

  app.onError((e, c) => {
    if (e instanceof HTTPException) return c.json({ error: e.message }, e.status);
    if (e instanceof z.ZodError) return c.json({ error: e.issues[0]?.message ?? 'Invalid input', field: e.issues[0]?.path.join('.') }, 400);
    console.error(c.req.method, c.req.path, e); // never the body: it is health data
    return c.json({ error: 'Something went wrong on our side. Please try again.' }, 500);
  });
  app.get('/healthz', async (c) => { await db.q('SELECT 1', []); return c.json({ ok: true }); });

  const body = async <T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> => {
    const raw = await c.req.json().catch((e) => { if (e instanceof HTTPException) throw e; throw fail(400, 'Send valid JSON'); });
    return schema.parse(raw);
  };
  const id = (c: Context) => { const r = uuid.safeParse(c.req.param('id')); if (!r.success) throw fail(404, 'Not found'); return r.data; };
  const limit = (key: string, max: number, windowMs: number) => { if (overLimit(key, max, windowMs)) throw fail(429, 'Too many attempts. Please wait a few minutes and try again.'); };

  // ---- Auth -------------------------------------------------------------
  const isWeb = (c: Context) => c.req.header('x-client') === 'web';
  /** Browsers get an HttpOnly cookie that scripts can't read. Native apps get the token for the device keychain. */
  async function signIn(c: Context, userId: string) {
    const token = await createSession(db, userId);
    if (!isWeb(c)) return c.json({ token });
    setCookie(c, 'hs', token, { httpOnly: true, sameSite: 'Lax', path: '/', maxAge: SESSION_DAYS * 86400, secure: process.env.NODE_ENV === 'production' });
    return c.json({ ok: true });
  }

  app.get('/api/config', (c) => c.json({ ai: !!ai, email: !!mail }));

  app.post('/api/auth/register', async (c) => {
    limit('reg:' + clientIp(c), 10, 60 * MIN);
    const b = await body(c, z.strictObject({ email, password, name: text(80) }));
    const [u] = await db.q('INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING id', [b.email, await hashPassword(b.password), b.name]);
    if (!u) throw fail(409, 'An account with this email already exists. Try signing in.');
    return signIn(c, u.id);
  });

  app.post('/api/auth/login', async (c) => {
    const b = await body(c, z.strictObject({ email, password: z.string().max(128) }));
    limit('login:' + clientIp(c), 50, 15 * MIN);
    limit('login:' + b.email, 10, 15 * MIN);
    const [u] = await db.q('SELECT id, password_hash FROM users WHERE email = $1', [b.email]);
    if (!(await checkPassword(b.password, u?.password_hash))) throw fail(401, 'Email or password is incorrect.');
    return signIn(c, u.id);
  });

  app.post('/api/auth/forgot', async (c) => {
    const b = await body(c, z.strictObject({ email }));
    limit('forgot:' + clientIp(c), 10, 60 * MIN);
    limit('forgot:' + b.email, 3, 60 * MIN);
    if (!mail) throw fail(503, 'Password reset by email is not set up on this server.');
    const [u] = await db.q('SELECT id FROM users WHERE email = $1', [b.email]);
    if (u) {
      const code = resetCode();
      await db.q(`INSERT INTO password_resets VALUES ($1, $2, now() + interval '30 minutes')
        ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at`, [sha(code), u.id]);
      // Not awaited: waiting would reveal by timing that the account exists.
      mail(b.email, 'Your HealthStack reset code', `Your reset code is ${code}\n\nIt works once and expires in 30 minutes. If you didn't ask for it, you can ignore this email.`)
        .catch((e) => console.error('reset email failed:', e.message));
    }
    return c.json({ ok: true });
  });

  app.post('/api/auth/reset', async (c) => {
    limit('reset:' + clientIp(c), 10, 15 * MIN);
    const b = await body(c, z.strictObject({ email, code: z.string().trim().toUpperCase().max(20), password }));
    const hash = await hashPassword(b.password);
    const userId = await db.tx(async (q) => {
      const [r] = await q(`DELETE FROM password_resets r USING users u WHERE r.user_id = u.id AND u.email = $1 AND r.code_hash = $2 AND r.expires_at > now() RETURNING u.id`, [b.email, sha(b.code)]);
      if (!r) throw fail(400, 'That code is wrong or has expired.');
      await q('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, r.id]);
      await q('DELETE FROM sessions WHERE user_id = $1', [r.id]); // sign out everywhere
      return r.id as string;
    });
    return signIn(c, userId);
  });

  // Everything below needs a session.
  app.use('/api/*', async (c, next) => {
    const bearer = /^Bearer (.+)$/.exec(c.req.header('authorization') ?? '')?.[1];
    const token = bearer ?? getCookie(c, 'hs');
    // Cookies are sent by the browser on its own, so a cookie request must also carry a header other sites can't set.
    if (!bearer && c.req.method !== 'GET' && !isWeb(c)) throw fail(403, 'Missing client header');
    const [user] = token ? await db.q<Me>(`SELECT ${ME} FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha(token)]) : [];
    if (!user) throw fail(401, 'Please sign in.');
    c.set('user', user);
    c.set('token', token!);
    await next();
  });

  app.post('/api/auth/logout', async (c) => {
    await db.q('DELETE FROM sessions WHERE token_hash = $1', [sha(c.get('token'))]);
    deleteCookie(c, 'hs', { path: '/' });
    return c.json({ ok: true });
  });

  const reauth = async (c: Context<Env>, pw: string) => {
    limit('reauth:' + c.get('user').id, 10, 15 * MIN);
    const [u] = await db.q('SELECT password_hash FROM users WHERE id = $1', [c.get('user').id]);
    if (!(await checkPassword(pw, u.password_hash))) throw fail(400, 'Current password is incorrect.');
  };
  app.post('/api/auth/password', async (c) => {
    const b = await body(c, z.strictObject({ current: z.string().max(128), password }));
    await reauth(c, b.current);
    await db.q('UPDATE users SET password_hash = $1 WHERE id = $2', [await hashPassword(b.password), c.get('user').id]);
    await db.q('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [c.get('user').id, sha(c.get('token'))]);
    return c.json({ ok: true });
  });

  // ---- Profile ----------------------------------------------------------
  app.get('/api/me', (c) => c.json(c.get('user')));
  app.patch('/api/me', async (c) => {
    const p = await body(c, ProfilePatch);
    const keys = Object.keys(p); // strictObject: only known column names get here
    await db.q(`UPDATE users SET ${keys.map((k, i) => `${k} = $${i + 2}`).join(', ')} WHERE id = $1`, [c.get('user').id, ...Object.values(p)]);
    return c.json({ ok: true });
  });
  app.post('/api/me/delete', async (c) => {
    await reauth(c, (await body(c, z.strictObject({ password: z.string().max(128) }))).password);
    await db.q('DELETE FROM users WHERE id = $1', [c.get('user').id]); // cascades to everything
    deleteCookie(c, 'hs', { path: '/' });
    return c.json({ ok: true });
  });
  app.get('/api/me/export', async (c) => {
    const u = c.get('user').id;
    const [entries, metrics, workouts, foods, chat] = await Promise.all([
      db.q(`SELECT ${ENTRY} FROM food_entries WHERE user_id = $1 ORDER BY date`, [u]),
      db.q('SELECT date, water_ml, steps, weight_kg FROM daily_metrics WHERE user_id = $1 ORDER BY date', [u]),
      db.q(`SELECT ${WORKOUT} FROM workouts WHERE user_id = $1 ORDER BY date`, [u]),
      db.q(`SELECT ${FOOD} FROM foods WHERE owner_id = $1`, [u]),
      db.q('SELECT role, content, created_at FROM chat_messages WHERE user_id = $1 ORDER BY created_at', [u]),
    ]);
    c.header('content-disposition', 'attachment; filename="healthstack-export.json"');
    return c.json({ profile: c.get('user'), entries, metrics, workouts, foods, chat });
  });

  // ---- Foods ------------------------------------------------------------
  // ponytail: ILIKE scan is a few ms at ~6k foods. Add a pg_trgm index if the table grows past ~50k.
  async function searchFoods(userId: string, query: string, max: number): Promise<Food[]> {
    const words = query.toLowerCase().split(/[^\p{L}\p{N}%]+/u).filter(Boolean).slice(0, 6).map((w) => w.replace(/(?<=...)s$/, '').replace(/[%_\\]/g, '\\$&'));
    if (!words.length) return [];
    return db.q<Food>(
      `SELECT ${FOOD} FROM foods WHERE (owner_id IS NULL OR owner_id = $1) AND name ILIKE ALL($2)
       ORDER BY name ILIKE $3 DESC, source = 'usda', length(name), name LIMIT $4`,
      [userId, words.map((w) => `%${w}%`), `${words[0]}%`, max],
    );
  }
  app.get('/api/foods', async (c) => {
    const query = c.req.query('q')?.slice(0, 80) ?? '';
    if (query.trim()) return c.json(await searchFoods(c.get('user').id, query, 30));
    // No query: what this person logs most.
    return c.json(await db.q<Food>(
      `SELECT ${FOOD} FROM foods JOIN (SELECT food_id, count(*) AS n, max(created_at) AS last FROM food_entries
         WHERE user_id = $1 AND food_id IS NOT NULL GROUP BY food_id) r ON r.food_id = foods.id
       ORDER BY r.n DESC, r.last DESC LIMIT 20`, [c.get('user').id]));
  });
  app.post('/api/foods', async (c) => {
    const f = await body(c, CustomFood);
    const cols = ['name', 'base_amount', 'base_unit', 'servings', ...NUTRIENT_KEYS];
    const [row] = await db.q<Food>(
      `INSERT INTO foods (owner_id, source, ${cols.join(', ')}) VALUES ($1, 'custom', ${cols.map((_, i) => '$' + (i + 2)).join(', ')}) RETURNING ${FOOD}`,
      [c.get('user').id, f.name, f.base_amount, f.base_unit, JSON.stringify(f.servings), ...NUTRIENT_KEYS.map((k) => f[k] ?? null)]);
    return c.json(row, 201);
  });
  app.delete('/api/foods/:id', async (c) => {
    const rows = await db.q('DELETE FROM foods WHERE id = $1 AND owner_id = $2 RETURNING id', [id(c), c.get('user').id]);
    if (!rows.length) throw fail(404, 'Not found');
    return c.json({ ok: true });
  });

  // ---- Diary ------------------------------------------------------------
  app.post('/api/entries', async (c) => {
    const items = await body(c, z.array(NewEntry).min(1).max(100));
    const u = c.get('user').id;
    const ids = [...new Set(items.flatMap((i) => i.food_id ?? []))];
    const foods = new Map((ids.length ? await db.q<Food>(`SELECT ${FOOD} FROM foods WHERE id = ANY($2) AND (owner_id IS NULL OR owner_id = $1)`, [u, ids]) : []).map((f) => [f.id, f]));
    const rows = items.map((i) => {
      if (i.custom) return { ...i, food_id: null, name: i.custom.name, unit: 'piece', n: i.custom as Nutrients };
      const f = foods.get(i.food_id!);
      if (!f) throw fail(404, 'That food no longer exists.');
      return { ...i, name: f.name, unit: f.base_unit, n: scale(f, i.amount / f.base_amount) };
    });
    const cols = ['user_id', 'date', 'meal', 'food_id', 'name', 'amount', 'unit', ...NUTRIENT_KEYS];
    const sql = `INSERT INTO food_entries (${cols.join(', ')}) VALUES (${cols.map((_, i) => '$' + (i + 1)).join(', ')})`;
    await db.tx(async (q) => {
      for (const r of rows) await q(sql, [u, r.date, r.meal, r.food_id, r.name, r.amount, r.unit, ...NUTRIENT_KEYS.map((k) => r.n[k] ?? null)]);
    });
    return c.json({ added: rows.length }, 201);
  });
  app.patch('/api/entries/:id', async (c) => {
    const p = await body(c, z.strictObject({ amount: amount.optional(), meal: meal.optional() }));
    const rows = await db.q(
      `UPDATE food_entries SET meal = coalesce($4, meal), amount = coalesce($3, amount),
         ${NUTRIENT_KEYS.map((k) => `${k} = ${k} * coalesce($3, amount) / amount`).join(', ')}
       WHERE id = $1 AND user_id = $2 RETURNING id`.replaceAll('$3', '$3::double precision').replaceAll('$4', '$4::text'),
      [id(c), c.get('user').id, p.amount ?? null, p.meal ?? null]);
    if (!rows.length) throw fail(404, 'Not found');
    return c.json({ ok: true });
  });
  app.delete('/api/entries/:id', async (c) => {
    const rows = await db.q('DELETE FROM food_entries WHERE id = $1 AND user_id = $2 RETURNING id', [id(c), c.get('user').id]);
    if (!rows.length) throw fail(404, 'Not found');
    return c.json({ ok: true });
  });
  app.post('/api/entries/copy', async (c) => {
    const b = await body(c, z.strictObject({ from: date, to: date, meal: meal.optional() }).refine((x) => x.from !== x.to, 'Pick a different day'));
    const cols = `meal, food_id, name, amount, unit, ${NUT}`;
    const rows = await db.q(
      `INSERT INTO food_entries (user_id, date, ${cols}) SELECT user_id, $3::date, ${cols} FROM food_entries
       WHERE user_id = $1 AND date = $2::date AND ($4::text IS NULL OR meal = $4) ORDER BY created_at RETURNING id`,
      [c.get('user').id, b.from, b.to, b.meal ?? null]);
    return c.json({ added: rows.length });
  });

  // ---- Daily metrics and workouts --------------------------------------
  app.put('/api/metrics/:date', async (c) => {
    const d = date.parse(c.req.param('date'));
    const b = await body(c, z.strictObject({ water_add: z.int().min(-5000).max(5000), steps: z.int().min(0).max(200_000).nullable(), weight_kg: z.number().min(25).max(400).nullable() }).partial());
    await db.q(
      `INSERT INTO daily_metrics AS m (user_id, date, water_ml, steps, weight_kg) VALUES ($1, $2, greatest(0, $3::int), $4::int, $5::double precision)
       ON CONFLICT (user_id, date) DO UPDATE SET water_ml = least(20000, greatest(0, m.water_ml + $3::int)),
         steps = CASE WHEN $6::bool THEN $4::int ELSE m.steps END, weight_kg = CASE WHEN $7::bool THEN $5::double precision ELSE m.weight_kg END`,
      [c.get('user').id, d, b.water_add ?? 0, b.steps ?? null, b.weight_kg ?? null, b.steps !== undefined, b.weight_kg !== undefined]);
    return c.json({ ok: true });
  });
  app.get('/api/workouts', async (c) => c.json(await db.q(`SELECT ${WORKOUT} FROM workouts WHERE user_id = $1 ORDER BY date DESC, created_at DESC LIMIT 50`, [c.get('user').id])));
  app.post('/api/workouts', async (c) => {
    const b = await body(c, z.strictObject({
      date, type: z.enum(Object.keys(WORKOUTS) as [string, ...string[]]), minutes: z.int().min(1).max(1440), kcal: z.int().min(0).max(10_000).optional(), notes: z.string().trim().max(500).default(''),
      exercises: z.array(z.strictObject({ name: text(60), sets: z.int().min(1).max(100).optional(), reps: z.int().min(1).max(1000).optional(), weight_kg: z.number().min(0).max(1000).optional() })).max(40).default([]),
    }));
    const kcal = b.kcal ?? Math.min(10_000, workoutKcal(b.type, b.minutes, c.get('user').weight_kg ?? 70));
    const [w] = await db.q(`INSERT INTO workouts (user_id, date, type, minutes, kcal, notes, exercises) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${WORKOUT}`,
      [c.get('user').id, b.date, b.type, b.minutes, kcal, b.notes, JSON.stringify(b.exercises)]);
    return c.json(w, 201);
  });
  app.delete('/api/workouts/:id', async (c) => {
    const rows = await db.q('DELETE FROM workouts WHERE id = $1 AND user_id = $2 RETURNING id', [id(c), c.get('user').id]);
    if (!rows.length) throw fail(404, 'Not found');
    return c.json({ ok: true });
  });

  // ---- Reads for dashboard and analytics --------------------------------
  const range = (u: string, from: string, to: string) => db.q<DayStat>(RANGE_SQL, [u, from, to, FOOT]);

  app.get('/api/day/:date', async (c) => {
    const d = date.parse(c.req.param('date'));
    const u = c.get('user').id;
    const [[stat], entries, workouts, [{ streak }]] = await Promise.all([
      range(u, d, d),
      db.q<Entry>(`SELECT ${ENTRY} FROM food_entries WHERE user_id = $1 AND date = $2 ORDER BY created_at`, [u, d]),
      db.q(`SELECT ${WORKOUT} FROM workouts WHERE user_id = $1 AND date = $2 ORDER BY created_at`, [u, d]),
      // Consecutive logged days ending today or yesterday (today may not be logged yet).
      db.q(`WITH days AS (SELECT DISTINCT date FROM food_entries WHERE user_id = $1 AND date <= $2::date),
              runs AS (SELECT date, date + (row_number() OVER (ORDER BY date DESC))::int AS run FROM days)
            SELECT count(*)::int AS streak FROM runs WHERE run = (SELECT max(date) + 1 FROM days) AND (SELECT max(date) FROM days) >= $2::date - 1`, [u, d]),
    ]);
    return c.json({ stat, entries, workouts, streak });
  });

  app.get('/api/range', async (c) => {
    const from = date.parse(c.req.query('from'));
    const to = date.parse(c.req.query('to'));
    const len = daysBetween(from, to) + 1;
    if (len < 1 || len > 366) throw fail(400, 'Pick a range of 1 to 366 days');
    const u = c.get('user');
    const all = await range(u.id, addDays(from, -len), to); // includes the equal-length period before
    const days = all.slice(len);
    return c.json({ days, summary: summarise(days, u), previous: summarise(all.slice(0, len), u) });
  });

  app.get('/api/insights/:date', async (c) => {
    const d = date.parse(c.req.param('date'));
    // Today is usually still in progress, so patterns are read from finished days.
    return c.json(insights(await range(c.get('user').id, addDays(d, -28), addDays(d, -1)), c.get('user')));
  });

  // ---- Coach --------------------------------------------------------------
  const curated = async () => new Map((await db.q<Food>(`SELECT ${FOOD} FROM foods WHERE source = 'curated'`, [])).map((f) => [f.name, f]));

  app.get('/api/coach/ideas', async (c) => {
    const d = date.parse(c.req.query('date'));
    const m = meal.parse(c.req.query('meal'));
    const seed = z.coerce.number().int().min(0).max(1000).parse(c.req.query('seed') ?? 0);
    const u = c.get('user');
    const [stat] = await range(u.id, d, d);
    // Spread what's left over this meal and the ones after it that are still empty.
    const eaten = new Set((await db.q('SELECT DISTINCT meal FROM food_entries WHERE user_id = $1 AND date = $2', [u.id, d])).map((r) => r.meal));
    const open = MEALS.filter((x) => x === m || !eaten.has(x));
    const part = SHARE[m] / open.reduce((s, x) => s + SHARE[x], 0);
    const want = { kcal: Math.max(150, (u.kcal_target - stat.kcal) * part), protein_g: Math.max(0, (u.protein_target - stat.protein_g) * part) };
    return c.json(suggestMeals(await curated(), m, want, u.diet, u.avoid, seed).slice(0, 3));
  });
  app.get('/api/coach/plan', async (c) => {
    const seed = z.coerce.number().int().min(0).max(1000).parse(c.req.query('seed') ?? 0);
    return c.json(planDay(await curated(), c.get('user'), seed));
  });

  app.post('/api/coach/parse', async (c) => {
    const u = c.get('user');
    limit('parse:' + u.id, 60, 60 * MIN);
    const { text: t } = await body(c, z.strictObject({ text: text(500) }));
    let items: ParsedItem[] | null = null;
    if (ai && u.ai_consent) items = await aiParseMeal(ai, t).catch((e) => { console.error('meal parse fell back:', e.message); return null; });
    const usedAi = !!items;
    const matched: { food: Food; amount: number }[] = [];
    const unmatched: string[] = [];
    for (const i of items ?? parseMeal(t)) {
      const key = i.food.toLowerCase().trim();
      const [food] = await searchFoods(u.id, ALIAS[key] ?? ALIAS[key.replace(/s$/, '')] ?? key, 1);
      if (!food) { unmatched.push(i.food); continue; }
      matched.push({ food, amount: toBase(food, i) });
    }
    return c.json({ items: matched, unmatched, ai: usedAi });
  });

  app.get('/api/coach/chat', async (c) => c.json((await db.q('SELECT id, role, content FROM chat_messages WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50', [c.get('user').id])).reverse()));
  app.delete('/api/coach/chat', async (c) => { await db.q('DELETE FROM chat_messages WHERE user_id = $1', [c.get('user').id]); return c.json({ ok: true }); });
  app.post('/api/coach/chat', async (c) => {
    const u = c.get('user');
    const b = await body(c, z.strictObject({ message: text(1000), date }));
    let reply = urgentReply(b.message);
    if (!reply) {
      if (!ai) throw fail(503, 'The AI coach is not set up on this server.');
      if (!u.ai_consent) throw fail(403, 'Turn on the AI coach in your profile first.');
      limit('chat:' + u.id, 30, 60 * MIN);
      const days = await range(u.id, addDays(b.date, -7), b.date);
      const history = (await db.q('SELECT role, content FROM chat_messages WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10', [u.id])).reverse();
      const today = days.at(-1)!;
      // Deliberately leaves out name, email and exact birth date.
      const data = {
        age: u.birth_date ? ageOn(u.birth_date, b.date) : null, sex: u.sex, height_cm: u.height_cm, weight_kg: u.weight_kg, activity: u.activity, goal: u.goal, diet: u.diet, avoid: u.avoid,
        targets: { kcal: u.kcal_target, protein_g: u.protein_target, carbs_g: u.carbs_target, fat_g: u.fat_target, steps: u.steps_target, water_ml: u.water_target_ml },
        today: { kcal: today.kcal, protein_g: today.protein_g, carbs_g: today.carbs_g, fat_g: today.fat_g, steps: today.steps, water_ml: today.water_ml, workout_min: today.workout_min },
        previous_7_day_average: summarise(days.slice(0, -1), u),
      };
      reply = await ai.chat([{ role: 'system', content: `${SYSTEM}\n\nUser data:\n${JSON.stringify(data)}` }, ...history, { role: 'user', content: b.message }])
        .catch((e) => { console.error('chat failed:', e.message); throw fail(502, 'The coach could not answer just now. Please try again.'); });
    }
    await db.q(`INSERT INTO chat_messages (user_id, role, content) VALUES ($1, 'user', $2), ($1, 'assistant', $3)`, [u.id, b.message, reply]);
    return c.json({ reply });
  });

  app.all('/api/*', () => { throw fail(404, 'Not found'); });
  return app;
}

/** Convert a parsed amount into the food's own base unit. */
export function toBase(food: Food, i: ParsedItem): number {
  const oneServing = food.servings[0]?.amount ?? PIECE_G[food.name];
  if (food.base_unit === 'piece') return i.unit === 'piece' && i.amount ? i.amount : 1;
  if (i.amount === null) return oneServing ?? food.base_amount;
  return i.unit === 'piece' ? i.amount * (oneServing ?? food.base_amount) : i.amount;
}
