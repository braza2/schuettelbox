import assert from 'node:assert/strict';
import test from 'node:test';
import { compositions } from '../../js/compositions.js';
import { boundedInteger, createRng } from '../../js/rng.js';
import { shuffle, shuffleRound } from '../../js/shuffle.js';
import {
  advanceSession, changeConfiguration, currentTuple, restartSession, startSession,
} from '../../js/session.js';

for (let n = 1; n <= 20; n += 1) {
  for (const k of [2, 3]) {
    const total = k === 2 ? n + 1 : (n + 1) * (n + 2) / 2;
    test(`ordered composition coverage for ${n} balls and ${k} chambers`, () => {
      const expected = [];
      // Independently enumerate the Cartesian product and filter on the sum.
      for (let code = 0; code < (n + 1) ** k; code += 1) {
        const tuple = Array.from({ length: k }, (_, i) => Math.floor(code / (n + 1) ** i) % (n + 1));
        if (tuple.reduce((sum, value) => sum + value, 0) === n) expected.push(tuple.join(','));
      }
      const tuples = compositions(n, k);
      assert.equal(tuples.length, total);
      for (const tuple of tuples) {
        assert.equal(tuple.length, k);
        assert.ok(tuple.every((value) => Number.isInteger(value) && value >= 0));
        assert.equal(tuple.reduce((sum, value) => sum + value, 0), n);
      }
      assert.equal(new Set(tuples.map(String)).size, total);
      assert.deepEqual(tuples.map(String).sort(), expected.sort());
    });

    test(`four complete rounds for ${n} balls and ${k} chambers`, () => {
      let session = startSession({ n, k, rng: { mode: 'seeded', seed: 94 } });
      for (let round = 1; round <= 4; round += 1) {
        const seen = new Set();
        for (let position = 0; position < total; position += 1) {
          assert.equal(session.round, round);
          assert.equal(session.position, position);
          seen.add(String(currentTuple(session)));
          const previous = currentTuple(session);
          session = advanceSession(session);
          assert.notDeepEqual(currentTuple(session), previous);
        }
        assert.equal(seen.size, total);
        assert.deepEqual(seen, new Set(compositions(n, k).map(String)));
      }
    });
  }
}

test('invalid configurations are rejected', () => {
  for (const params of [[0, 2], [21, 3], [3, 1], [1.5, 2], ['2', 2]]) {
    assert.throws(() => compositions(...params), RangeError);
  }
});

test('Fisher–Yates and the boundary repair give every admissible order equal weight', () => {
  const tuples = [[0, 2], [1, 1], [2, 0]];
  const results = new Map();
  for (let first = 0; first < 3; first += 1) {
    for (let second = 0; second < 2; second += 1) {
      const shuffleDraws = [first, second].values();
      const shuffled = shuffle(tuples, () => shuffleDraws.next().value);
      assert.deepEqual(new Set(shuffled), new Set(tuples));
      for (let swap = 0; swap < 2; swap += 1) {
        const draws = [first, second, swap].values();
        const result = shuffleRound(tuples, () => draws.next().value, tuples[0]);
        assert.notDeepEqual(result[0], tuples[0]);
        const key = JSON.stringify(result);
        results.set(key, (results.get(key) ?? 0) + 1);
      }
    }
  }
  assert.deepEqual([...results.values()], [3, 3, 3, 3]);
  assert.deepEqual(tuples, [[0, 2], [1, 1], [2, 0]]);
});

test('bounded integers discard the incomplete bucket', () => {
  const samples = [0xFFFFFFFF, 5].values();
  assert.equal(boundedInteger(() => samples.next().value, 3), 2);
  assert.throws(() => boundedInteger(() => 0, 0), RangeError);
});

test('seeded sessions replay and different seeds can produce different sequences', () => {
  function sequence(seed) {
    let session = startSession({ rng: { mode: 'seeded', seed } });
    return Array.from({ length: 60 }, () => {
      const tuple = currentTuple(session);
      session = advanceSession(session);
      return tuple;
    });
  }
  assert.deepEqual(sequence(0), sequence(0));
  assert.notDeepEqual(sequence(0), sequence(1));
  assert.throws(() => createRng({ mode: 'seeded', seed: -1 }), RangeError);
});

test('reconfiguration continues the RNG stream and restart rewinds it', () => {
  const initial = startSession({ n: 2, cover: true, rng: { mode: 'seeded', seed: 42 } });
  let session = initial;
  for (let i = 0; i < 7; i += 1) session = advanceSession(session);
  assert.equal(changeConfiguration(session, 2, 2), session);
  assert.deepEqual(restartSession(session), initial);
  session = changeConfiguration(session, 5, 3);
  assert.equal(session.round, 1);
  assert.equal(session.position, 0);
  assert.equal(session.permutation.length, 21);
  assert.equal(session.cover, true);
  assert.notEqual(session.rng.state, initial.rng.state);
});
