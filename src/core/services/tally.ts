export function stats(items: { done: boolean }[]) {
  const n = items.length,
    d = items.filter((x) => x.done).length;
  return { n, d, p: n ? Math.round((100 * d) / n) : 0 };
}

export function lastPage(
  current: number,
  total: number,
  value: number,
  add: boolean,
) {
  const next = add ? current + value : value;
  return Number.isInteger(next) && next > current && next <= total
    ? next
    : null;
}

const retiredTasks = new Set(['word', 'idea', 'cards', 'lesson', 'dream']);

export function activeTasks<T extends { id: string }>(items: T[]): T[] {
  return items.filter(
    (item) => !item.id.startsWith('book-') && !retiredTasks.has(item.id),
  );
}
