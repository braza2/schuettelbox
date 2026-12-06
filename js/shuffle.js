export function shuffle(items, integer) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = integer(index + 1);
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function shuffleRound(tuples, integer, previous = null) {
  const result = shuffle(tuples, integer);
  if (previous && result[0].every((value, index) => value === previous[index])) {
    const other = 1 + integer(result.length - 1);
    [result[0], result[other]] = [result[other], result[0]];
  }
  return result;
}
