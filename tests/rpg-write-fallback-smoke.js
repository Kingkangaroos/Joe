'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

const file = path.join(__dirname, '../supabase/functions/gamenfy-rpg-write/index.ts');
const source = stripTypeScriptTypes(fs.readFileSync(file, 'utf8')).replace(/^import postgres[^\n]*\n/m, '');
const payload = { p_key: 'rpg', p_data: { workout: true }, p_expected_generation: 0, p_expected_version: 2 };
const role = 'authenticated';
let handler, authStatus = 200, dbCode = null;
const calls = [];
const db = {
  async begin(callback) {
    return callback(async (parts, ...params) => {
      const statement = parts.join('?').trim();
      calls.push({ statement, params });
      if (statement.includes('gamenfy_write_app_state')) {
        if (dbCode) throw Object.assign(new Error(), { code: dbCode });
        return [{ state_version: 3, restore_generation: 0, updated_at: '2026-01-03T11:00:00Z' }];
      }
      return [];
    });
  },
};
vm.runInNewContext(source, {
  postgres: () => db,
  Deno: { env: { get: () => 'https://test.invalid' }, serve: (fn) => { handler = fn; } },
  Request, Response,
  fetch: async (url, opts) => {
    assert.equal(url, 'https://test.invalid/auth/v1/user');
    assert.equal(opts.headers.authorization, 'Bearer fixture-session');
    return Response.json({ id: 'verified-fixture-account', role }, { status: authStatus });
  },
});
function call(body, headers = { authorization: 'Bearer fixture-session' }) {
  return handler(new Request('https://test.invalid/write', { method: 'POST', headers, body: JSON.stringify(body) }));
}
(async () => {
  assert.equal((await call(payload, {})).status, 401);
  authStatus = 403;
  assert.equal((await call(payload)).status, 401);
  authStatus = 200;
  assert.equal((await call({ ...payload, p_key: 'finance' })).status, 400);
  assert.equal((await call({ ...payload, p_expected_version: -1 })).status, 400);
  assert.equal(calls.length, 0);
  const res = await call({ ...payload, user_id: 'irrelevant-fixture' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).state_version, 3);
  assert.equal(calls[0].statement, 'set local role authenticated');
  assert.deepEqual(calls[1].params, ['verified-fixture-account']);
  assert.deepEqual(calls[2].params, [JSON.stringify(payload.p_data), 0, 2]);
  dbCode = '40001';
  assert.equal((await call(payload)).status, 409);
  dbCode = '08006';
  assert.equal((await call(payload)).status, 503);
  console.log('Authenticated RPG write fallback passed.');
})().catch(err => { console.error(err); process.exitCode = 1; });
