export const REPEATS_PER_ROUND = 100;
const format = new Intl.NumberFormat('tr-TR');
export function tesbihDisplay(repeats: number) {
  const exact = Math.max(0, Math.floor(repeats));
  const rounds = Math.floor(exact / REPEATS_PER_ROUND);
  const partial = exact % REPEATS_PER_ROUND;
  return {
    repeats: format.format(exact) + ' tekrar',
    rounds: format.format(rounds) + ' tam tesbih' +
      (partial ? ' + ' + format.format(partial) + ' tekrar' : ''),
  };
}
