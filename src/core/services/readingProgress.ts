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
  status: 'reading' | 'completed' | 'paused' | 'want_to_read';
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

  const knownStatuses = ['', 'reading', 'read', 'okunuyor', 'devam ediyor', 'okumakta', 'completed', 'complete', 'okundu', 'bitti', 'tamamlandi', 'paused', 'beklemede', 'want to read', 'okunacak'];
  if (!knownStatuses.includes(rawStatus)) return [];

  const isCompleted = ['completed', 'complete', 'okundu', 'bitti', 'tamamlandi'].includes(rawStatus)
    || (totalPages > 0 && currentPage >= totalPages);
  const isReading = ['reading', 'read', 'okunuyor', 'devam ediyor', 'okumakta'].includes(rawStatus)
    || (currentPage > 0 && currentPage < totalPages && !isCompleted);

  if (!remoteId || !title || !Number.isSafeInteger(totalPages) || totalPages < 1 ||
      !Number.isSafeInteger(currentPage) || currentPage < 0 || currentPage > totalPages ||
      (!isReading && !isCompleted && !isPaused && !isWantToRead)) return [];

  return [{
    id: 'cloud:' + owner + ':' + remoteId,
    owner,
    source,
    remoteId,
    title,
    author,
    currentPage,
    totalPages,
    status: isCompleted ? 'completed' : isPaused ? 'paused' : isWantToRead ? 'want_to_read' : 'reading',
  }];
}

/** Prefer live userBooks records; use the legacy user snapshot when that collection is empty. */
export function selectReadingBooks(
  snapshotBooks: ReadingBook[],
  individualBooks: ReadingBook[],
  individualReady: boolean,
): ReadingBook[] {
  // The live collection can contain only part of the library (or only completed
  // records). Never let its presence hide reading books in the legacy snapshot.
  // Prefer the live record for the same remote ID, while retaining snapshot-only IDs.
  const byId = new Map<string, ReadingBook>();
  for (const book of snapshotBooks) byId.set(book.remoteId, book);
  if (individualReady) {
    for (const book of individualBooks) byId.set(book.remoteId, book);
  }
  return [...byId.values()];
}
