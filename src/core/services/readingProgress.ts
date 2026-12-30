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
  const isPaused = !isCompleted && ['paused', 'beklemede'].includes(rawStatus);
  const isWantToRead = !isCompleted && ['want to read', 'okunacak'].includes(rawStatus);
  // Page numbers decide only when the library gives no status of its own.
  const isReading = ['reading', 'read', 'okunuyor', 'devam ediyor', 'okumakta'].includes(rawStatus)
    || (rawStatus === '' && currentPage > 0 && currentPage < totalPages && !isCompleted);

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

export type ShelfBook = { id: string; title: string; currentPage: number; totalPages: number };
type LocalBook = ShelfBook & { status: string; isDemo?: boolean; isArchived?: boolean };

const shelfKey = (title: string) => title.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');

/**
 * Books being read, one row per title. The cloud library is the live source:
 * an older copy on this device must not hide its progress or a finished status.
 */
export function readingShelf(local: LocalBook[], cloud: ReadingBook[]): ShelfBook[] {
  const shelf = new Map<string, ShelfBook>();
  for (const b of local) {
    if (!b.isDemo && !b.isArchived && b.status === 'okunuyor' && b.currentPage < b.totalPages)
      shelf.set(shelfKey(b.title), { id: b.id, title: b.title, currentPage: b.currentPage, totalPages: b.totalPages });
  }
  for (const b of cloud) {
    const key = shelfKey(b.title);
    if (b.status !== 'reading' || b.currentPage >= b.totalPages) { shelf.delete(key); continue; }
    const here = shelf.get(key);
    // Pages advanced on this device are kept when both describe the same edition.
    const currentPage = here && here.totalPages === b.totalPages ? Math.max(here.currentPage, b.currentPage) : b.currentPage;
    shelf.set(key, { id: b.id, title: b.title, currentPage, totalPages: b.totalPages });
  }
  return [...shelf.values()];
}
