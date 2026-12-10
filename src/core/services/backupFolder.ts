type BackupWriter = { write: (content: Blob) => Promise<void>; close: () => Promise<void>; abort?: () => Promise<void> };

export type BackupFolder = {
  readonly name: string;
  queryPermission: (options: { mode: 'readwrite' }) => Promise<PermissionState>;
  getDirectoryHandle: (name: string, options: { create: true }) => Promise<BackupFolder>;
  getFileHandle: (name: string, options: { create: true }) => Promise<{ createWritable: () => Promise<BackupWriter> }>;
};

type PickerWindow = Window & {
  showDirectoryPicker?: (options: { id: string; mode: 'readwrite' }) => Promise<BackupFolder>;
};

export const folderPickerAvailable = () =>
  typeof window !== 'undefined' && typeof (window as PickerWindow).showDirectoryPicker === 'function';

async function useFolderStore<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('dijital-evrenim-backup-folder', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('folders');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('Yedek klasörü bağlantısı bekleniyor.'));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const txn = db.transaction('folders', mode);
      const action = request(txn.objectStore('folders'));
      txn.oncomplete = () => resolve(action.result);
      txn.onabort = () => reject(txn.error);
      txn.onerror = () => reject(txn.error);
    });
  } finally {
    db.close();
  }
}

export const readBackupFolder = () => useFolderStore<BackupFolder | undefined>('readonly', (store) => store.get('root'));

export async function pickBackupFolder(): Promise<BackupFolder> {
  const w = window as PickerWindow;
  if (!w.showDirectoryPicker) throw new Error('Bu tarayıcıda klasör bağlama desteklenmiyor.');
  const folder = await w.showDirectoryPicker({ id: 'dijital-evrenim-backups', mode: 'readwrite' });
  try { await useFolderStore('readwrite', (store) => store.put(folder, 'root')); } catch {
    // The selected folder still works for this page when browser storage is unavailable.
  }
  return folder;
}

export async function writeFolderBackup(parent: BackupFolder, name: string, blob: Blob) {
  if (await parent.queryPermission({ mode: 'readwrite' }) !== 'granted') {
    throw new Error('Klasöre yazma izni yok. Klasörü yeniden bağla veya dosyayı indir.');
  }
  const folder = await parent.getDirectoryHandle('Dijital Evrenim', { create: true });
  const file = await folder.getFileHandle(name, { create: true });
  const writer = await file.createWritable();
  try {
    await writer.write(blob);
    await writer.close();
  } catch (error) {
    await writer.abort?.().catch(() => {});
    throw error;
  }
}

export function requestBackupDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.download = filename;
  a.href = url;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
