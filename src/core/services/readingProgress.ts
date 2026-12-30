type Row = Record<string, any>;
export type ReadingBook = {
  id: string;
  owner: string;
  remoteId: string;
  source: 'individual' | 'snapshot';
  title: string;
  author: string;
  currentPage: number;
  totalPages: number;
  status: 'reading' | 'completed';
};
export function projectBook(
  row: Row,
  owner: string,
  source: ReadingBook['source'],
): ReadingBook[] {
  if (!row || row.isDemo || row.isArchived || (row.userId && row.userId !== owner))
    return [];

  const id = typeof row.id === 'string' ? row.id.trim() : '';
  const title = typeof row.title === 'string' ? row.title.trim() : '';
  const totalPages = Number(row.totalPages ?? row.pageCount);
  const currentPage = Number(row.currentPage ?? row.lastPage ?? 0);
  const rawStatus = String(row.status ?? '').trim().toLocaleLowerCase('tr-TR');
  const status: ReadingBook['status'] | null =
    ['reading', 'okunuyor', 'devam ediyor'].includes(rawStatus) ||
    (currentPage > 0 && currentPage < totalPages && !['completed', 'okundu', 'bitti'].includes(rawStatus))
      ? 'reading'
      : ['completed', 'okundu', 'bitti'].includes(rawStatus) || (totalPages > 0 && currentPage >= totalPages)
        ? 'completed'
        : null;

  if (
    !id ||
    !title ||
    !Number.isSafeInteger(totalPages) ||
    totalPages < 1 ||
    !Number.isSafeInteger(currentPage) ||
    currentPage < 0 ||
    currentPage > totalPages ||
    !status
  ) return [];

  return [{
    id: 'cloud:' + owner + ':' + id,
    owner,
    source,
    remoteId: id,
    title,
    author: typeof row.author === 'string' ? row.author : '',
    currentPage,
    totalPages,
    status,
  }];
}

/** Prefer the live userBooks collection when it has reported a server snapshot.
 * The users/{uid}.customBooks array is a legacy snapshot and can be stale.
 */
export function selectReadingBooks(
  snapshotBooks: ReadingBook[],
  individualBooks: ReadingBook[],
  individualReady: boolean,
): ReadingBook[] {
  // The library app currently stores reading progress in users/{uid}.customBooks.
  // Its userBooks collection can be empty even after a successful server snapshot.
  // Prefer live individual records when present; otherwise retain the legacy snapshot.
  return individualReady && individualBooks.length > 0 ? individualBooks : snapshotBooks;
}
