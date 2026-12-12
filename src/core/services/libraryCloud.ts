import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  projectBook,
  progressPatch,
  type ReadingBook,
} from './readingProgress';

// Public web client settings shared with Dijital Kütüphanem. Firestore enforces ownership.
const options = {
  projectId: 'conductive-env-b3rp2',
  appId: '1:1030709065141:web:25897e02c5bbb5720215fc',
  apiKey: 'AIzaSyAX4gIfIv1u1D_SPt7x-0s7KWfs1y2zNS4',
  authDomain: 'conductive-env-b3rp2.firebaseapp.com',
  firestoreDatabaseId:
    'ai-studio-yenidijitalktpha-20e8a53d-0a03-4803-99ae-8c45a6fc088e',
};
const app = initializeApp(options, 'evren-reading');
const auth = getAuth(app);
const db = getFirestore(app, options.firestoreDatabaseId);
type View = {
  status: 'loading' | 'out' | 'ready' | 'error';
  books: ReadingBook[];
  message: string;
};
const empty: View = {
  status: 'loading',
  books: [],
  message: 'Kitaplar kontrol ediliyor…',
};
function explain(e: unknown) {
  const code = (e as { code?: string })?.code;
  if (code === 'auth/unauthorized-domain')
    return 'Kütüphane Firebase ayarlarında dijital-evren.pages.dev alanına giriş izni verilmeli.';
  if (code === 'auth/popup-blocked')
    return 'Google girişi için açılır pencereye izin ver.';
  if (code === 'permission-denied')
    return 'Bu hesabın erişimi yok. Kütüphanenin Google hesabını seç.';
  if (code === 'auth/popup-closed-by-user') return 'Giriş iptal edildi.';
  return 'Kütüphaneye ulaşılamadı. İnternet bağlantısını kontrol edip tekrar dene.';
}
export function useLibraryCloud() {
  const [view, set] = useState<View>(empty);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let stop = () => {},
      other = () => {},
      version = 0;
    const end = onAuthStateChanged(auth, (user) => {
      const id = ++version;
      stop();
      other();
      if (!user) {
        set({
          ...empty,
          status: 'out',
          message:
            'Okuduğun kitapları görmek ve sayfa kaydetmek için Dijital Kütüphanem ile aynı Google hesabını seç.',
        });
        return;
      }
      set(empty);
      const fail = (e: unknown) => {
        if (version === id)
          set({ ...empty, status: 'error', message: explain(e) });
      };
      const receive = (books: ReadingBook[]) => {
        if (version !== id) return;
        set({
          status: 'ready',
          books,
          message: books.some((b) => b.status === 'reading')
            ? 'Bulut bağlantısı açık'
            : 'Bulutta okunmakta olan kitap yok. Cihazındaki kitaplar için önce kütüphanenin bulut eşitlemesini çalıştır.',
        });
      };
      // Newer versions use the owner's snapshot. Older versions use individual records.
      let individual = false;
      other = () => {};
      stop = onSnapshot(
        doc(db, 'users', user.uid),
        { includeMetadataChanges: true },
        (snap) => {
          if (version !== id || snap.metadata.hasPendingWrites) return;
          if (snap.metadata.fromCache) {
            set({ ...empty, message: 'Bulut bağlantısı bekleniyor…' });
            return;
          }
          const rows = snap.data()?.customBooks;
          if (Array.isArray(rows)) {
            other();
            individual = false;
            receive(
              rows.flatMap((row) => projectBook(row, user.uid, 'snapshot')),
            );
          } else if (!individual) {
            individual = true;
            other = onSnapshot(
              query(
                collection(db, 'userBooks'),
                where('userId', '==', user.uid),
              ),
              { includeMetadataChanges: true },
              (list) => {
                if (
                  !individual ||
                  version !== id ||
                  list.metadata.hasPendingWrites
                )
                  return;
                if (list.metadata.fromCache) {
                  set(empty);
                  return;
                }
                receive(
                  list.docs.flatMap((d) =>
                    projectBook(
                      { ...d.data(), id: d.id },
                      user.uid,
                      'individual',
                    ),
                  ),
                );
              },
              fail,
            );
          }
        },
        fail,
      );
    });
    return () => {
      version++;
      stop();
      other();
      end();
    };
  }, [attempt]);
  async function connect() {
    if (auth.currentUser) {
      retry((n) => n + 1);
      return;
    }
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      set({ ...empty, status: 'out', message: explain(e) });
    }
  }
  return {
    ...view,
    connect,
    disconnect: () => signOut(auth),
    signedIn: !!auth.currentUser,
  };
}
export async function recordPages(
  book: ReadingBook,
  last: number,
  day: string,
) {
  const uid = auth.currentUser?.uid;
  if (!uid || uid !== book.owner) throw Error('Kütüphane hesabını tekrar seç.');
  const combined = book.source === 'snapshot';
  const ref = combined
    ? doc(db, 'users', uid)
    : doc(db, 'userBooks', book.remoteId);
  const sessionRef = doc(collection(db, 'readingSessions'));
  await runTransaction(db, async (tx) => {
    const data = (await tx.get(ref)).data();
    if (!data || auth.currentUser?.uid !== uid)
      throw Error('Kayıt bulunamadı.');
    const rows = combined ? data.customBooks : [{ ...data, id: book.remoteId }];
    if (!Array.isArray(rows)) throw Error('Kayıt biçimi değişmiş.');
    const now = new Date().toISOString();
    const { updated, session } = progressPatch(
      rows,
      book,
      last,
      day,
      now,
      sessionRef.id,
    );
    if (combined) {
      if (data.readingSessions != null && !Array.isArray(data.readingSessions))
        throw Error('Okuma geçmişi değişti.');
      tx.update(ref, {
        customBooks: updated,
        readingSessions: [session, ...(data.readingSessions ?? [])],
        updatedAt: now,
      });
    } else {
      const { currentPage, status, updatedAt } = updated[0];
      tx.update(ref, {
        currentPage,
        status,
        updatedAt,
        ...(status === 'completed' ? { endDate: day } : {}),
      });
      tx.set(sessionRef, session);
    }
  });
}
