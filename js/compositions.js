export const MAX_BALLS = 20;

export function isConfiguration(n, k) {
  return Number.isInteger(n) && n >= 1 && n <= MAX_BALLS && (k === 2 || k === 3);
}

export function compositions(n, k) {
  if (!isConfiguration(n, k)) throw new RangeError('Unsupported ball or chamber count');

  const result = [];
  for (let first = 0; first <= n; first += 1) {
    const rest = n - first;
    if (k === 2) {
      result.push([first, rest]);
    } else {
      for (let second = 0; second <= rest; second += 1) {
        result.push([first, second, rest - second]);
      }
    }
  }
  return result;
}
