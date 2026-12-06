import { compositions, isConfiguration } from './compositions.js';
import { createRng, isUint32 } from './rng.js';
import { shuffleRound } from './shuffle.js';

export function startSession({ n = 10, k = 2, cover = false, rng = { mode: 'random' } } = {}) {
  const generator = createRng(rng);
  const permutation = shuffleRound(compositions(n, k), generator.integer);
  return { n, k, cover, permutation, position: 0, round: 1, rng: generator.snapshot() };
}

export function currentTuple(session) {
  return session.permutation[session.position];
}

export function advanceSession(session) {
  if (session.position + 1 < session.permutation.length) {
    return { ...session, position: session.position + 1 };
  }

  const generator = createRng(session.rng);
  const permutation = shuffleRound(
    compositions(session.n, session.k), generator.integer, currentTuple(session),
  );
  return { ...session, permutation, position: 0, round: session.round + 1, rng: generator.snapshot() };
}

export function changeConfiguration(session, n, k) {
  if (n === session.n && k === session.k) return session;
  return startSession({ ...session, n, k });
}

export function restartSession(session) {
  const { mode, seed } = session.rng;
  return startSession({ ...session, rng: { mode, seed } });
}

export function isValidSession(session) {
  if (!session || typeof session !== 'object') return false;
  const { n, k, cover, permutation, position, round, rng } = session;
  if (!isConfiguration(n, k) || typeof cover !== 'boolean') return false;
  if (!Number.isSafeInteger(round) || round < 1) return false;
  if (!rng || (rng.mode !== 'random' &&
    !(rng.mode === 'seeded' && isUint32(rng.seed) && isUint32(rng.state)))) return false;

  const expected = new Set(compositions(n, k).map((tuple) => tuple.join(',')));
  if (!Array.isArray(permutation) || permutation.length !== expected.size) return false;
  if (!Number.isInteger(position) || position < 0 || position >= permutation.length) return false;

  for (const tuple of permutation) {
    if (!Array.isArray(tuple) || tuple.length !== k) return false;
    for (const value of tuple) {
      if (!Number.isInteger(value) || value < 0 || value > n) return false;
    }
    if (!expected.delete(tuple.join(','))) return false;
  }
  return true;
}
