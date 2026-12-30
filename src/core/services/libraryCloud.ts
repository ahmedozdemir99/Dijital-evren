import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  initializeFirestore,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { projectBook, selectReadingBooks, type ReadingBook } from './readingProgress';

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
// Same transport as Dijital Kütüphanem; streaming connections fail on some mobile networks.
const db = initializeFirestore(app, { experimentalForceLongPolling: true }, options.firestoreDatabaseId);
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
  if (code === 'resource-exhausted')
    return 'Kütüphane bulutunun günlük ücretsiz kotası dolmuş. Kota yenilenince kitaplar tekrar görünür.';
  return `Kütüphaneye ulaşılamadı. İnternet bağlantısını kontrol edip tekrar dene. (Hata kodu: ${code || 'bilinmiyor'})`;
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
            'Okuduğun kitapları görmek için Dijital Kütüphanem ile aynı Google hesabını seç.',
        });
        return;
      }
      set(empty);
      const fail = (e: unknown) => {
        if (version !== id) return;
        // The legacy users/{uid} snapshot is optional. If the live userBooks
        // listener already connected, keep its data visible even when the
        // legacy document is denied or unavailable.
        if (individualReady && !individualFailed) {
          publish();
          return;
        }
        set({ ...empty, status: 'error', message: explain(e) });
      };
      // Listen to both schemas. The individual userBooks collection is the
      // live source; users/{uid}.customBooks is retained only as a legacy fallback.
      let snapshotBooks: ReadingBook[] = [];
      let individualBooks: ReadingBook[] = [];
      let individualReady = false;
      let individualFailed = false;
      const publish = () => {
        if (version !== id) return;
        const books = selectReadingBooks(snapshotBooks, individualBooks, individualReady);
        set({
          status: 'ready',
          books,
          message: books.some((b) => b.status === 'reading')
            ? 'Dijital Kütüphanem’deki güncel ilerleme otomatik eşitlenir.'
            : 'Bulutta okunmakta olan kitap yok. Kütüphanede okuma durumunu ve sayfa ilerlemesini kontrol et.',
        });
      };
      other = onSnapshot(
        query(collection(db, 'userBooks'), where('userId', '==', user.uid)),
        { includeMetadataChanges: true },
        (list) => {
          if (version !== id || list.metadata.hasPendingWrites) return;
          if (list.metadata.fromCache) {
            if (!individualReady) set({ ...empty, message: 'Bulut bağlantısı bekleniyor…' });
            return;
          }
          individualReady = true;
          individualBooks = list.docs.flatMap((d) =>
            projectBook({ ...d.data(), id: d.id }, user.uid, 'individual'),
          );
          publish();
        },
        (_error) => {
          // The individual collection may be unavailable under older Firestore
          // rules. Fall back to the legacy users/{uid}.customBooks snapshot
          // instead of hiding the whole library behind a connection error.
          if (version !== id) return;
          individualReady = true;
          individualFailed = true;
          publish();
        },
      );
      stop = onSnapshot(
        doc(db, 'users', user.uid),
        { includeMetadataChanges: true },
        (snap) => {
          if (version !== id || snap.metadata.hasPendingWrites) return;
          if (snap.metadata.fromCache) {
            if (!individualReady) set({ ...empty, message: 'Bulut bağlantısı bekleniyor…' });
            return;
          }
          const rows = snap.data()?.customBooks;
          snapshotBooks = Array.isArray(rows)
            ? rows.flatMap((row) => projectBook(row, user.uid, 'snapshot'))
            : [];
          publish();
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
      const code = (e as { code?: string })?.code;
      // Mobile browsers and strict popup settings may block popups. Fall back
      // to a full-page redirect using the same Firebase Google provider.
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, new GoogleAuthProvider());
          return;
        } catch (redirectError) {
          set({ ...empty, status: 'out', message: explain(redirectError) });
          return;
        }
      }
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
