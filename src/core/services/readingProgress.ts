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

const textValue = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

export function projectBook(
  row: Row,
  owner: string,
  source: ReadingBook['source'],
): ReadingBook[] {
  if (!row || row.isDemo === true || row.isArchived === true ||
      (typeof row.userId === 'string' && row.userId && row.userId !== owner)) return [];

  const title = textValue(row.title ?? row.bookTitle ?? row.name);
  const author = textValue(row.author ?? row.bookAuthor);
  const rawId = row.id ?? row.bookId ?? row.bookID ?? row._id;
  const remoteId = typeof rawId === 'string' || typeof rawId === 'number'
    ? String(rawId).trim()
    : [title, author].filter(Boolean).join('|');
  const totalPages = Number(row.totalPages ?? row.pageCount ?? row.pagesTotal);
  const currentPage = Number(row.currentPage ?? row.lastPage ?? row.readPage ?? row.page ?? 0);
  const rawStatus = textValue(row.status ?? row.readingStatus ?? row.bookStatus)
    .toLocaleLowerCase('tr-TR').replace(/[ı]/g, 'i').replace(/[_-]+/g, ' ').trim();

  const isCompleted = ['completed', 'complete', 'okundu', 'bitti', 'tamamlandi'].includes(rawStatus)
    || (totalPages > 0 && currentPage >= totalPages);
  const isReading = ['reading', 'read', 'okunuyor', 'devam ediyor', 'okumakta'].includes(rawStatus)
    || (currentPage > 0 && currentPage < totalPages && !isCompleted);

  if (!remoteId || !title || !Number.isSafeInteger(totalPages) || totalPages < 1 ||
      !Number.isSafeInteger(currentPage) || currentPage < 0 || currentPage > totalPages ||
      (!isReading && !isCompleted)) return [];

  return [{
    id: 'cloud:' + owner + ':' + remoteId,
    owner,
    source,
    remoteId,
    title,
    author,
    currentPage,
    totalPages,
    status: isCompleted ? 'completed' : 'reading',
  }];
}

/** Prefer live userBooks records; use the legacy user snapshot when that collection is empty. */
export function selectReadingBooks(
  snapshotBooks: ReadingBook[],
  individualBooks: ReadingBook[],
  individualReady: boolean,
): ReadingBook[] {
  return individualReady && individualBooks.length > 0 ? individualBooks : snapshotBooks;
}
