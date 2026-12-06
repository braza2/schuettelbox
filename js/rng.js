const UINT32_RANGE = 2 ** 32;

export function isUint32(value) {
  return Number.isInteger(value) && value >= 0 && value < UINT32_RANGE;
}

export function boundedInteger(nextUint32, bound) {
  if (!Number.isInteger(bound) || bound < 1 || bound > UINT32_RANGE) {
    throw new RangeError('Invalid random integer bound');
  }

  // Reject the incomplete final bucket to avoid modulo bias.
  const limit = UINT32_RANGE - (UINT32_RANGE % bound);
  let sample;
  do {
    sample = nextUint32();
  } while (sample >= limit);
  return sample % bound;
}

export function createRng(config = { mode: 'random' }) {
  if (config.mode === 'seeded') {
    const { seed, state: initialState = seed } = config;
    if (!isUint32(seed) || !isUint32(initialState)) throw new RangeError('Invalid seed or state');

    let state = initialState;
    function nextUint32() {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = Math.imul(state ^ (state >>> 15), state | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return (value ^ (value >>> 14)) >>> 0;
    }

    return {
      integer: (bound) => boundedInteger(nextUint32, bound),
      snapshot: () => ({ mode: 'seeded', seed, state }),
    };
  }

  if (config.mode !== 'random') throw new RangeError('Unsupported RNG mode');
  const buffer = new Uint32Array(1);
  return {
    integer: (bound) => boundedInteger(() => globalThis.crypto.getRandomValues(buffer)[0], bound),
    snapshot: () => ({ mode: 'random' }),
  };
}
