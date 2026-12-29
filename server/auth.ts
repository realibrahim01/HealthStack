import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { DB } from './db.ts';

const kdf = promisify(scrypt) as (pw: string, salt: Buffer, len: number, o: object) => Promise<Buffer>;
const COST = { N: 2 ** 16, r: 8, p: 2, maxmem: 128 * 1024 * 1024 }; // OWASP's 64 MB scrypt option, so small servers cope
export const SESSION_DAYS = 60;

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}:${(await kdf(pw.normalize('NFKC'), salt, 32, COST)).toString('base64')}`;
}
const DUMMY = await hashPassword(randomBytes(16).toString('hex'));
/** With no stored hash, still does the work, so response time doesn't reveal whether an account exists. */
export async function checkPassword(pw: string, stored?: string) {
  const [salt, hash] = (stored ?? DUMMY).split(':').map((s) => Buffer.from(s, 'base64'));
  return timingSafeEqual(await kdf(pw.normalize('NFKC'), salt, 32, COST), hash) && !!stored;
}

export const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export async function createSession(db: DB, userId: string) {
  const token = randomBytes(32).toString('base64url');
  await db.q(`INSERT INTO sessions VALUES ($1, $2, now() + make_interval(days => $3))`, [sha(token), userId, SESSION_DAYS]);
  return token;
}

/** 50 bits, no look-alike characters, single use, 30 minutes. */
export function resetCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...randomBytes(10)].map((b) => abc[b % 32]).join('');
}

// ponytail: fixed window in process memory. Use a shared store if you run more than one instance.
const hits = new Map<string, { n: number; until: number }>();
export function overLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + windowMs }); return false; }
  return ++h.n > max;
}
export const resetLimits = () => hits.clear();
