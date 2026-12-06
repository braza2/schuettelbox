import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceSession, startSession } from '../../js/session.js';
import { deserializeSession, loadSession, saveSession, serializeSession } from '../../js/storage.js';

const initial = () => startSession({ n: 3, k: 3, cover: true, rng: { mode: 'seeded', seed: 123 } });

test('serialization preserves the current result and the exact future stream', () => {
  let session = startSession({ n: 20, k: 3, cover: true, rng: { mode: 'seeded', seed: 123 } });
  for (let i = 0; i < 226; i += 1) session = advanceSession(session);
  let restored = deserializeSession(serializeSession(session));
  for (let i = 0; i < 50; i += 1) {
    assert.deepEqual(restored, session);
    restored = advanceSession(restored);
    session = advanceSession(session);
  }
});

test('invalid and outdated records are ignored', () => {
  const invalid = [null, '{}', '[', '{"version":0}', '{"version":1,"session":null}'];
  const session = initial();
  for (const item of invalid) assert.equal(deserializeSession(item), null);
  const altered = [
    { n: 21 },
    { k: 4 },
    { cover: 'true' },
    { position: -1 },
    { position: session.permutation.length },
    { round: 0 },
    { rng: { mode: 'seeded', seed: 1 } },
    { permutation: session.permutation.slice(1) },
    { permutation: session.permutation.map(() => [0, 0, 3]) },
    { permutation: [[0, 1, '2'], ...session.permutation.slice(1)] },
  ];
  for (const changes of altered) {
    assert.equal(deserializeSession(serializeSession({ ...session, ...changes })), null);
  }
});

test('storage failures leave the caller able to continue in memory', () => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  assert.equal(loadSession(storage), null);
  const session = initial();
  assert.equal(saveSession(session, storage), true);
  assert.deepEqual(loadSession(storage), session);
  const unavailable = {
    getItem() { throw new Error('Storage blocked'); },
    setItem() { throw new Error('Quota exceeded'); },
  };
  assert.equal(loadSession(unavailable), null);
  assert.equal(saveSession(session, unavailable), false);
  assert.equal(advanceSession(session).position, 1);
});
