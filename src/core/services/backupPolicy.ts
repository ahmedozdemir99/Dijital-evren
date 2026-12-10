import type { ExportBundle } from '../types/entities';

export const CLOUD_BACKUP_MAX_BYTES = 7 * 1024 * 1024;
export const CLOUD_BACKUP_WARN_BYTES = Math.ceil(CLOUD_BACKUP_MAX_BYTES * 0.8);

export function metadataBackup(bundle: ExportBundle): ExportBundle {
  const { attachments: _attachments, ...data } = bundle.data;
  return { ...bundle, backupKind: 'cloud-metadata', data };
}

export function backupSizeBytes(bundle: ExportBundle): number {
  return new Blob([JSON.stringify(bundle)]).size;
}

export function validateCloudUpload(bundle: ExportBundle): number {
  const size = backupSizeBytes(bundle);
  if (size > CLOUD_BACKUP_MAX_BYTES) {
    throw new Error('Bulut yedeği 7 MB sınırını aşıyor. Dosya yedeğini kullanabilirsin. Önceki bulut yedeği silinmedi.');
  }
  // An imported record can also contain an inline document, outside the attachment store.
  if (/"data:[^",]{0,120};base64,/i.test(JSON.stringify(bundle.data))) {
    throw new Error('Bazı kayıtlarda gömülü dosya var. Bunları korumak için Tam Yedek İndir’i kullan. Önceki bulut yedeği silinmedi.');
  }
  return size;
}
