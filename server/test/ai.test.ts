import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { aiFromEnv } from '../ai.ts';

test('AI client sends a well-formed request and surfaces failures without leaking the key', async () => {
  let seen: any, status = 200, reply: any = { choices: [{ message: { content: 'hello' } }] };
  const srv = createServer((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d)).on('end', () => { seen = { url: req.url, auth: req.headers.authorization, body: JSON.parse(b) }; res.writeHead(status).end(JSON.stringify(reply)); });
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  try {
    delete process.env.AI_API_KEY;
    assert.equal(aiFromEnv(), null);
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_BASE_URL = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1`;
    const ai = aiFromEnv()!;
    assert.equal(await ai.chat([{ role: 'user', content: 'hi' }], true), 'hello');
    assert.deepEqual([seen.url, seen.auth, seen.body.response_format.type, seen.body.messages.length], ['/v1/chat/completions', 'Bearer test-key', 'json_object', 1]);
    status = 429;
    await assert.rejects(ai.chat([]), (e: Error) => /429/.test(e.message) && !e.message.includes('test-key'));
    status = 200; reply = { choices: [] };
    await assert.rejects(ai.chat([]), /empty reply/);
  } finally { srv.close(); delete process.env.AI_API_KEY; delete process.env.AI_BASE_URL; }
});
