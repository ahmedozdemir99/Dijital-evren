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

/** How many records the cloud copy has that this device does not: deleted here, or added elsewhere. */
export function missingOnDevice(cloud: ExportBundle, device: ExportBundle): number {
  const lists = ['books', 'quotes', 'knowledgeNodes', 'entityRelations', 'quickNotes', 'moduleRecords', 'collections'] as const;
  return lists.reduce((count, key) => {
    const here = new Set(((device.data?.[key] ?? []) as { id: string }[]).map((item) => item.id));
    return count + ((cloud.data?.[key] ?? []) as { id: string }[]).filter((item) => item?.id && !here.has(item.id)).length;
  }, 0);
}
