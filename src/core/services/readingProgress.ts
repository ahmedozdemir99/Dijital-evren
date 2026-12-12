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
export function progressPatch(
  rows: Row[],
  book: ReadingBook,
  last: number,
  day: string,
  now: string,
  sessionId: string,
) {
  const matching = rows.filter((b) => b?.id === book.remoteId);
  const row = matching[0];
  const latest = projectBook(row, book.owner, book.source)[0];
  if (
    matching.length !== 1 ||
    !latest ||
    latest.status !== 'reading' ||
    book.currentPage !== latest.currentPage ||
    latest.totalPages !== book.totalPages ||
    !Number.isInteger(last) ||
    last <= book.currentPage ||
    last > book.totalPages
  )
    throw Error('Kitap değişmiş. Güncel sayfayı kontrol et.');
  const done = last === book.totalPages;
  const updated = rows.map((b) =>
    b === row
      ? {
          ...row,
          currentPage: last,
          updatedAt: now,
          ...(done ? { status: 'completed', endDate: day } : {}),
        }
      : b,
  );
  const session = {
    id: sessionId,
    userId: book.owner,
    bookId: book.remoteId,
    bookTitle: latest.title,
    date: day,
    pagesRead: last - book.currentPage,
    createdAt: now,
    isMultiVolume: !!row.isMultiVolume,
  };
  return { updated, session };
}
