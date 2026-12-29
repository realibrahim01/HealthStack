import assert from 'node:assert/strict';
import test, { after, beforeEach } from 'node:test';
import { addDays, localDate } from '../../shared/health.ts';
import type { AI } from '../ai.ts';
import { createApp } from '../app.ts';
import { resetLimits } from '../auth.ts';
import { openDb } from '../db.ts';

// TEST_DATABASE_URL runs the same suite against real Postgres.
const db = await openDb(process.env.TEST_DATABASE_URL ?? 'memory');
after(() => db.close());
beforeEach(resetLimits);

const today = localDate();
const mails: string[] = [];
let aiReply: string | Error = 'ok';
let aiSeen = '';
const ai: AI = { chat: async (m) => { aiSeen = JSON.stringify(m); if (aiReply instanceof Error) throw aiReply; return aiReply; } };
const app = createApp({ db, ai, mail: async (_to, _s, text) => { mails.push(text); } });

type Opts = { token?: string; headers?: Record<string, string> };
async function call(method: string, path: string, body?: unknown, o: Opts = {}, on = app) {
  const res = await on.request('/api' + path, {
    method, headers: { 'content-type': 'application/json', ...(o.token && { authorization: `Bearer ${o.token}` }), ...o.headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, json: (await res.json()) as any };
}
let n = 0;
async function user(name = 'Asha') {
  const email = `u${++n}-${Date.now()}@example.com`;
  const r = await call('POST', '/auth/register', { email, password: 'correct horse battery', name });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return { email, token: r.json.token as string };
}
const food = async (token: string, q: string) => (await call('GET', '/foods?q=' + encodeURIComponent(q), undefined, { token })).json;

test('register, login, logout', async () => {
  const u = await user();
  assert.equal((await call('GET', '/me', undefined, u)).json.email, u.email);
  assert.equal((await call('POST', '/auth/register', { email: u.email.toUpperCase(), password: 'another password', name: 'x' })).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: u.email, password: 'wrong password' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'nobody@example.com', password: 'wrong password' })).status, 401);
  assert.equal((await call('POST', '/auth/register', { email: 'a@example.com', password: 'short', name: 'x' })).status, 400);
  await call('POST', '/auth/logout', undefined, u);
  assert.equal((await call('GET', '/me', undefined, u)).status, 401);
});

test('web sessions use an HttpOnly cookie and need the client header to write', async () => {
  const u = await user();
  const r = await call('POST', '/auth/login', { email: u.email, password: 'correct horse battery' }, { headers: { 'x-client': 'web' } });
  assert.equal(r.json.token, undefined);
  const set = r.headers.get('set-cookie')!;
  assert.match(set, /HttpOnly/i); assert.match(set, /SameSite=Lax/i);
  const cookie = set.split(';')[0];
  assert.equal((await call('GET', '/me', undefined, { headers: { cookie } })).status, 200);
  assert.equal((await call('PATCH', '/me', { name: 'Forged' }, { headers: { cookie } })).status, 403);
  assert.equal((await call('PATCH', '/me', { name: 'Mine' }, { headers: { cookie, 'x-client': 'web' } })).status, 200);
});

test('every private route refuses anonymous callers', async () => {
  for (const [m, p] of [['GET', '/me'], ['GET', '/me/export'], ['GET', '/foods?q=rice'], ['GET', '/day/' + today], ['GET', '/workouts'], ['GET', '/coach/chat'], ['GET', `/range?from=${today}&to=${today}`], ['GET', '/insights/' + today], ['GET', '/coach/plan']])
    assert.equal((await call(m, p)).status, 401, p);
  assert.equal((await call('POST', '/entries', [])).status, 403);
  assert.equal((await call('POST', '/entries', [], { token: 'made-up' })).status, 401);
});

test('login is rate limited', async () => {
  const u = await user();
  for (let i = 0; i < 10; i++) await call('POST', '/auth/login', { email: u.email, password: 'nope nope nope' });
  assert.equal((await call('POST', '/auth/login', { email: u.email, password: 'correct horse battery' })).status, 429);
});

test('password reset: single use, signs out other sessions, does not reveal accounts', async () => {
  const u = await user();
  mails.length = 0;
  assert.equal((await call('POST', '/auth/forgot', { email: 'nobody@example.com' })).status, 200);
  assert.equal(mails.length, 0);
  await call('POST', '/auth/forgot', { email: u.email });
  const code = /code is (\w+)/.exec(mails[0])![1];
  assert.equal((await call('POST', '/auth/reset', { email: u.email, code: 'WRONGCODE2', password: 'brand new password' })).status, 400);
  const ok = await call('POST', '/auth/reset', { email: u.email, code, password: 'brand new password' });
  assert.equal(ok.status, 200);
  assert.equal((await call('GET', '/me', undefined, u)).status, 401, 'old session is dead');
  assert.equal((await call('POST', '/auth/reset', { email: u.email, code, password: 'brand new password' })).status, 400);
  assert.equal((await call('POST', '/auth/login', { email: u.email, password: 'brand new password' })).status, 200);
});

test('profile: validates and rejects unknown or protected fields', async () => {
  const u = await user();
  assert.equal((await call('PATCH', '/me', { height_cm: 170, diet: 'vegan', kcal_target: 1900 }, u)).status, 200);
  const me = (await call('GET', '/me', undefined, u)).json;
  assert.deepEqual([me.height_cm, me.diet, me.kcal_target], [170, 'vegan', 1900]);
  assert.equal(me.password_hash, undefined);
  for (const bad of [{ kcal_target: 500 }, { email: 'x@example.com' }, { password_hash: 'x' }, { birth_date: addDays(today, -365 * 5) }, {}])
    assert.equal((await call('PATCH', '/me', bad, u)).status, 400, JSON.stringify(bad));
});

test('food search ranks sensibly and treats wildcards as text', async () => {
  const u = await user();
  assert.equal((await food(u.token, 'paneer'))[0].name, 'Paneer');
  assert.ok((await food(u.token, 'eggs')).length > 0, 'plural finds singular');
  assert.equal((await food(u.token, '%%%')).filter((f: any) => !f.name.includes('%')).length, 0);
  assert.equal((await food(u.token, "'; DROP TABLE foods; --")).length, 0);
  const usda = (await food(u.token, 'rice brown cooked')).find((f: any) => f.source === 'usda');
  assert.ok(usda.magnesium_mg > 0, 'USDA foods carry micronutrients');
});

test('diary: log, rescale, copy, total, delete; unknown micros stay null', async () => {
  const u = await user();
  const [paneer] = await food(u.token, 'paneer');
  const yesterday = addDays(today, -1);
  assert.equal((await call('POST', '/entries', [
    { date: yesterday, meal: 'Lunch', food_id: paneer.id, amount: 150 },
    { date: yesterday, meal: 'Snack', custom: { name: 'Homemade bar', kcal: 200, protein_g: 10, carbs_g: 20, fat_g: 8, fiber_g: 4 } },
  ], u)).status, 201);
  let d = (await call('GET', '/day/' + yesterday, undefined, u)).json;
  assert.equal(d.stat.kcal, 265 * 1.5 + 200);
  assert.deepEqual([d.stat.entries, d.stat.micro_entries, d.stat.fiber_g, d.stat.iron_mg], [2, 1, 4, null]);
  assert.equal(d.stat.date, yesterday);

  await call('PATCH', '/entries/' + d.entries[0].id, { amount: 100, meal: 'Dinner' }, u);
  assert.deepEqual((await call('POST', '/entries/copy', { from: yesterday, to: today }, u)).json, { added: 2 });
  d = (await call('GET', '/day/' + today, undefined, u)).json;
  assert.equal(d.stat.kcal, 465);
  assert.equal(d.entries.find((e: any) => e.name === 'Paneer').meal, 'Dinner');
  assert.equal(d.streak, 2);
  assert.equal((await food(u.token, ''))[0]?.name, 'Paneer', 'empty search lists frequent foods');

  await call('DELETE', '/entries/' + d.entries[0].id, undefined, u);
  assert.equal((await call('GET', '/day/' + today, undefined, u)).json.entries.length, 1);
});

test('a failed batch logs nothing', async () => {
  const u = await user();
  const [f] = await food(u.token, 'idli');
  assert.equal((await call('POST', '/entries', [{ date: today, meal: 'Lunch', food_id: f.id, amount: 1 }, { date: today, meal: 'Lunch', food_id: crypto.randomUUID(), amount: 1 }], u)).status, 404);
  assert.equal((await call('GET', '/day/' + today, undefined, u)).json.entries.length, 0);
});

test('people cannot see or change each other’s data', async () => {
  const a = await user(), b = await user();
  const custom = (await call('POST', '/foods', { name: 'Secret stew', base_amount: 100, base_unit: 'g', kcal: 100, protein_g: 5, carbs_g: 10, fat_g: 3 }, a)).json;
  await call('POST', '/entries', [{ date: today, meal: 'Lunch', food_id: custom.id, amount: 100 }], a);
  const w = (await call('POST', '/workouts', { date: today, type: 'Yoga', minutes: 30 }, a)).json;
  const entry = (await call('GET', '/day/' + today, undefined, a)).json.entries[0];
  assert.equal((await food(b.token, 'secret stew')).length, 0);
  assert.equal((await call('POST', '/entries', [{ date: today, meal: 'Lunch', food_id: custom.id, amount: 1 }], b)).status, 404);
  assert.equal((await call('PATCH', '/entries/' + entry.id, { amount: 1 }, b)).status, 404);
  for (const p of ['/entries/' + entry.id, '/workouts/' + w.id, '/foods/' + custom.id]) assert.equal((await call('DELETE', p, undefined, b)).status, 404, p);
  assert.equal((await call('GET', '/day/' + today, undefined, b)).json.stat.kcal, 0);
  await call('DELETE', '/foods/' + custom.id, undefined, a);
  assert.equal((await call('GET', '/day/' + today, undefined, a)).json.stat.kcal, 100, 'history survives deleting the food');
});

test('metrics: water adds up and never goes negative; fields are independent', async () => {
  const u = await user();
  const put = (b: object) => call('PUT', '/metrics/' + today, b, u);
  await put({ water_add: 250 }); await put({ water_add: 500 }); await put({ steps: 9000 }); await put({ weight_kg: 71.5 }); await put({ water_add: -5000 });
  let s = (await call('GET', '/day/' + today, undefined, u)).json.stat;
  assert.deepEqual([s.water_ml, s.steps, s.weight_kg], [0, 9000, 71.5]);
  await put({ steps: null });
  s = (await call('GET', '/day/' + today, undefined, u)).json.stat;
  assert.deepEqual([s.steps, s.weight_kg], [null, 71.5]);
  assert.equal((await put({ steps: -1 })).status, 400);
  assert.equal((await call('PUT', '/metrics/2026-02-31', { steps: 1 }, u)).status, 400);
});

test('workouts: energy is estimated from body weight and flows into the range', async () => {
  const u = await user();
  await call('PUT', '/metrics/' + today, { weight_kg: 80 }, u);
  const w = (await call('POST', '/workouts', { date: today, type: 'Strength', minutes: 60, exercises: [{ name: 'Squat', sets: 3, reps: 5, weight_kg: 100 }] }, u)).json;
  assert.equal(w.kcal, 320); // (5 - 1) MET * 80 kg * 1 h
  assert.equal(w.exercises[0].name, 'Squat');
  await call('POST', '/workouts', { date: today, type: 'Running', minutes: 30 }, u);
  const r = (await call('GET', `/range?from=${addDays(today, -6)}&to=${today}`, undefined, u)).json;
  assert.equal(r.days.length, 7);
  assert.deepEqual([r.days[6].workout_min, r.days[6].foot_kcal, r.days[6].other_kcal], [90, 352, 320]);
  assert.equal(r.previous.workout_min, 0);
  assert.equal((await call('GET', `/range?from=${today}&to=${addDays(today, -1)}`, undefined, u)).status, 400);
});

test('meal ideas and plan respect diet, avoid list and targets', async () => {
  const u = await user();
  await call('PATCH', '/me', { diet: 'vegan', avoid: 'peanuts, soya', kcal_target: 2000, protein_target: 80 }, u);
  for (let seed = 0; seed < 5; seed++) {
    const plan = (await call('GET', '/coach/plan?seed=' + seed, undefined, u)).json;
    assert.equal(plan.length, 4);
    const names = JSON.stringify(plan.map((p: any) => p.items.map((i: any) => i.food.name))).toLowerCase();
    assert.doesNotMatch(names, /peanut|soya|egg|paneer|curd|yogurt|chicken|fish|whey|tuna/);
    const kcal = plan.reduce((s: number, p: any) => s + p.kcal, 0);
    assert.ok(Math.abs(kcal - 2000) < 200, `plan ${seed} is ${kcal} kcal`);
  }
  const ideas = (await call('GET', `/coach/ideas?date=${today}&meal=Lunch`, undefined, u)).json;
  assert.ok(ideas.length >= 1 && ideas[0].items[0].food.id);
});

test('meal text works without AI and never invents nutrients with it', async () => {
  const u = await user();
  const plain = (await call('POST', '/coach/parse', { text: '2 rotis, 150g dal and unobtainium' }, u)).json;
  assert.equal(plain.ai, false);
  assert.deepEqual(plain.items.map((i: any) => [i.food.name, i.amount]), [['Roti / chapati', 2], ['Dal (cooked)', 150]]);
  assert.deepEqual(plain.unmatched, ['unobtainium']);
  await call('PATCH', '/me', { ai_consent: true }, u);
  aiReply = '{"items":[{"food":"idli","amount":3,"unit":"piece"}]}';
  const smart = (await call('POST', '/coach/parse', { text: 'three idlis' }, u)).json;
  assert.deepEqual([smart.ai, smart.items[0].food.name, smart.items[0].food.kcal, smart.items[0].amount], [true, 'Idli', 58, 3]);
  aiReply = 'not json at all';
  assert.equal((await call('POST', '/coach/parse', { text: '2 idli' }, u)).json.items[0].amount, 2, 'falls back to the built-in parser');
});

test('chat: needs consent, hides identity, handles urgent messages and outages', async () => {
  const u = await user('Verydistinctname');
  const say = (message: string) => call('POST', '/coach/chat', { message, date: today }, u);
  assert.equal((await say('hi')).status, 403);
  await call('PATCH', '/me', { ai_consent: true, birth_date: '1990-04-03' }, u);
  aiReply = 'Try some dal.'; aiSeen = '';
  assert.equal((await say('What should I eat?')).json.reply, 'Try some dal.');
  assert.ok(!aiSeen.includes('Verydistinctname') && !aiSeen.includes(u.email) && !aiSeen.includes('1990-04-03'));
  aiSeen = '';
  assert.match((await say('I have chest pain')).json.reply, /emergency/);
  assert.equal(aiSeen, '', 'urgent text is never sent to the provider');
  aiReply = new Error('down');
  assert.equal((await say('hello')).status, 502);
  assert.equal((await call('GET', '/coach/chat', undefined, u)).json.length, 4);
  const off = createApp({ db, ai: null, mail: null });
  assert.equal((await call('POST', '/coach/chat', { message: 'hi', date: today }, u, off)).status, 503);
  assert.deepEqual((await call('GET', '/config', undefined, {}, off)).json, { ai: false, email: false });
});

test('export contains everything; deletion needs the password and removes it all', async () => {
  const u = await user();
  await call('POST', '/entries', [{ date: today, meal: 'Lunch', custom: { name: 'X', kcal: 1, protein_g: 0, carbs_g: 0, fat_g: 0 } }], u);
  const dump = (await call('GET', '/me/export', undefined, u)).json;
  assert.equal(dump.entries.length, 1);
  assert.doesNotMatch(JSON.stringify(dump), /password_hash|token_hash/);
  assert.equal((await call('POST', '/me/delete', { password: 'wrong' }, u)).status, 400);
  assert.equal((await call('POST', '/me/delete', { password: 'correct horse battery' }, u)).status, 200);
  assert.equal((await db.q('SELECT count(*)::int AS n FROM food_entries WHERE user_id = $1', [dump.profile.id]))[0].n, 0);
  assert.equal((await call('GET', '/me', undefined, u)).status, 401);
});

test('bad input gives clean errors, not 500s', async () => {
  const u = await user();
  const raw = await app.request('/api/entries', { method: 'POST', headers: { authorization: `Bearer ${u.token}`, 'content-type': 'application/json' }, body: '{oops' });
  assert.equal(raw.status, 400);
  assert.equal((await call('DELETE', '/entries/not-a-uuid', undefined, u)).status, 404);
  assert.equal((await call('POST', '/foods', { name: 'x'.repeat(300_000) }, u)).status, 413);
  assert.equal((await call('GET', '/nope', undefined, u)).status, 404);
});
