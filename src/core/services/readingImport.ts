// Only the local reading metadata is carried into Günce; assets and notes stay in Kütüphanem.
export type LibraryReading = {
  importedAt: string;
  books: {
    id: string;
    title: string;
    page: number;
    total: number;
    reading: boolean;
  }[];
  sessions: { id: string; book: string; date: string; pages: number }[];
};
const MAX_META = 16 * 1024 * 1024;
const fail = () =>
  new Error('Bu dosya, okunabilir bir Dijital Kütüphanem yedeği değil.');
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const key = (v: unknown): v is string =>
  typeof v === 'string' &&
  v.length > 0 &&
  v.length <= 180 &&
  !/[\x00-\x1f]/.test(v);
const stamp = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^20\d{2}-\d{2}-\d{2}T/.test(v) &&
  Number.isFinite(Date.parse(v));
const day = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^20\d{2}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const count = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= 1_000_000;
const title = (v: unknown): v is string =>
  typeof v === 'string' && !!v.trim() && v.length <= 4000;
const dateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function safeLibrary(v: unknown): LibraryReading {
  if (
    !object(v) ||
    !stamp(v.importedAt) ||
    !Array.isArray(v.books) ||
    v.books.length > 12000 ||
    !Array.isArray(v.sessions) ||
    v.sessions.length > 12000
  )
    throw fail();
  const books = v.books.map((b: unknown) => {
    if (
      !object(b) ||
      !key(b.id) ||
      !title(b.title) ||
      !count(b.page) ||
      !count(b.total) ||
      typeof b.reading !== 'boolean'
    )
      throw fail();
    return {
      id: b.id,
      title: b.title,
      page: b.page,
      total: b.total,
      reading: b.reading,
    };
  });
  const sessions = v.sessions.map((s: unknown) => {
    if (
      !object(s) ||
      !key(s.id) ||
      !key(s.book) ||
      !day(s.date) ||
      !count(s.pages)
    )
      throw fail();
    return { id: s.id, book: s.book, date: s.date, pages: s.pages };
  });
  if (
    new Set(books.map((b) => b.id)).size !== books.length ||
    new Set(sessions.map((s) => s.id)).size !== sessions.length
  )
    throw fail();
  return { importedAt: v.importedAt, books, sessions };
}

export function libraryFromBackup(
  raw: string,
  now = new Date(),
): LibraryReading {
  if (raw.length > MAX_META) throw fail();
  const v: unknown = JSON.parse(raw);
  if (!object(v)) throw fail();
  const portable =
    v.format === 'dijital-kutuphanem-portable' &&
    v.version === 1 &&
    object(v.catalog)
      ? v.catalog
      : null;
  if (!portable && v.version !== '1.0.0') throw fail();
  const books = portable?.books ?? v.userBooks;
  const sessions = portable?.sessions ?? v.readingSessions;
  if (
    !Array.isArray(books) ||
    books.length > 12000 ||
    !Array.isArray(sessions) ||
    sessions.length > 12000
  )
    throw fail();
  const bookMap = new Map<string, LibraryReading['books'][number]>();
  for (const b of books) {
    if (
      !object(b) ||
      !key(b.id) ||
      !title(b.title) ||
      !count(b.currentPage) ||
      !count(b.totalPages) ||
      !['reading', 'completed', 'paused', 'want_to_read'].includes(
        String(b.status),
      )
    )
      throw fail();
    if (b.isDemo === true) continue;
    bookMap.set(b.id, {
      id: b.id,
      title: b.title,
      page: b.currentPage,
      total: b.totalPages,
      reading: b.status === 'reading',
    });
  }
  const sessionMap = new Map<string, LibraryReading['sessions'][number]>();
  for (const s of sessions) {
    if (
      !object(s) ||
      !key(s.id) ||
      !key(s.bookId) ||
      !day(s.date) ||
      !count(s.pagesRead)
    )
      throw fail();
    if (s.isDemo === true) continue;
    if (!bookMap.has(s.bookId) && title(s.bookTitle))
      bookMap.set(s.bookId, {
        id: s.bookId,
        title: s.bookTitle,
        page: 0,
        total: 0,
        reading: false,
      });
    if (!bookMap.has(s.bookId)) continue;
    const date =
      stamp(s.createdAt) &&
      new Date(s.createdAt).toISOString().slice(0, 10) === s.date
        ? dateFormat.format(new Date(s.createdAt))
        : s.date;
    sessionMap.set(s.id, {
      id: s.id,
      book: s.bookId,
      date,
      pages: s.pagesRead,
    });
  }
  return safeLibrary({
    importedAt: now.toISOString(),
    books: [...bookMap.values()],
    sessions: [...sessionMap.values()],
  });
}

const zipError = () =>
  new Error('Kütüphanem’in orijinal ZIP dosyasını veya JSON yedeğini seç.');
async function zipReadingManifest(file: Blob): Promise<string> {
  // Read only the central directory and the stored metadata. Do not read, extract, or upload PDF/EPUB files.
  if (file.size < 22 || file.size > 192 * 1024 * 1024) throw zipError();
  const tailStart = Math.max(0, file.size - 65557);
  const tail = new DataView(await file.slice(tailStart).arrayBuffer());
  let at = tail.byteLength - 22;
  while (
    at >= 0 &&
    (tail.getUint32(at, true) !== 0x06054b50 ||
      at + 22 + tail.getUint16(at + 20, true) !== tail.byteLength)
  )
    at--;
  if (at < 0 || tail.getUint16(at + 4, true) || tail.getUint16(at + 6, true))
    throw zipError();
  const size = tail.getUint32(at + 12, true),
    offset = tail.getUint32(at + 16, true),
    entries = tail.getUint16(at + 10, true);
  if (
    entries < 1 ||
    entries > 24001 ||
    size > 8 * 1024 * 1024 ||
    offset + size !== tailStart + at
  )
    throw zipError();
  const central = new DataView(
    await file.slice(offset, offset + size).arrayBuffer(),
  );
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let row = 0,
    manifest: { start: number; bytes: number; checksum: number } | undefined;
  for (let i = 0; i < entries; i++) {
    if (row + 46 > size || central.getUint32(row, true) !== 0x02014b50)
      throw zipError();
    const nameLength = central.getUint16(row + 28, true),
      extra = central.getUint16(row + 30, true),
      comment = central.getUint16(row + 32, true);
    const next = row + 46 + nameLength + extra + comment;
    if (next > size) throw zipError();
    const filename = decoder.decode(
      new Uint8Array(central.buffer, row + 46, nameLength),
    );
    if (filename === 'kutuphanem.json') {
      const bytes = central.getUint32(row + 24, true),
        compressed = central.getUint32(row + 20, true),
        start = central.getUint32(row + 42, true);
      if (
        manifest ||
        bytes < 1 ||
        bytes > MAX_META ||
        bytes !== compressed ||
        central.getUint16(row + 10, true) !== 0 ||
        (central.getUint16(row + 8, true) & 1) !== 0 ||
        start + 30 >= offset
      )
        throw zipError();
      manifest = { start, bytes, checksum: central.getUint32(row + 16, true) };
    }
    row = next;
  }
  if (row !== size || !manifest) throw zipError();
  const header = new DataView(
    await file.slice(manifest.start, manifest.start + 30).arrayBuffer(),
  );
  if (
    header.getUint32(0, true) !== 0x04034b50 ||
    header.getUint16(8, true) !== 0 ||
    (header.getUint16(6, true) & 1) !== 0
  )
    throw zipError();
  const n = header.getUint16(26, true),
    pos = manifest.start + 30 + n + header.getUint16(28, true);
  if (pos + manifest.bytes > offset || n !== 'kutuphanem.json'.length)
    throw zipError();
  if (
    (await file.slice(manifest.start + 30, manifest.start + 30 + n).text()) !==
    'kutuphanem.json'
  )
    throw zipError();
  const bytes = new Uint8Array(
    await file.slice(pos, pos + manifest.bytes).arrayBuffer(),
  );
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crc ^ byte) >>> 0;
    for (let j = 0; j < 8; j++)
      crc = ((crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)) >>> 0;
  }
  if ((crc ^ 0xffffffff) >>> 0 !== manifest.checksum) throw zipError();
  return decoder.decode(bytes);
}

export async function readLibraryFile(file: Blob) {
  const begin = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const zip =
    begin[0] === 0x50 && begin[1] === 0x4b && begin[2] === 3 && begin[3] === 4;
  if (!zip && file.size > MAX_META) throw fail();
  return libraryFromBackup(
    zip ? await zipReadingManifest(file) : await file.text(),
  );
}
