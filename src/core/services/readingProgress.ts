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
  if (
    !row ||
    row.isDemo ||
    row.isArchived ||
    (row.userId && row.userId !== owner) ||
    !['reading', 'completed'].includes(row.status) ||
    typeof row.title !== 'string' ||
    !row.title.trim() ||
    typeof row.id !== 'string' ||
    !row.id ||
    !Number.isSafeInteger(row.totalPages) ||
    row.totalPages < 1 ||
    !Number.isSafeInteger(row.currentPage ?? 0) ||
    (row.currentPage ?? 0) < 0 ||
    (row.currentPage ?? 0) > row.totalPages
  )
    return [];
  return [
    {
      id: 'cloud:' + owner + ':' + row.id,
      owner,
      source,
      remoteId: row.id,
      title: row.title,
      author: typeof row.author === 'string' ? row.author : '',
      currentPage: row.currentPage ?? 0,
      totalPages: row.totalPages,
      status: row.status,
    },
  ];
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
