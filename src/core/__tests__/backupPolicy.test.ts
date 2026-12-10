import test from 'node:test';
import assert from 'node:assert/strict';
import { backupSizeBytes, CLOUD_BACKUP_MAX_BYTES, CLOUD_BACKUP_WARN_BYTES, metadataBackup, validateCloudUpload } from '../services/backupPolicy';
import { writeFolderBackup, type BackupFolder } from '../services/backupFolder';
import type { ExportBundle } from '../types/entities';

const full = {
  schemaVersion: 1, app: 'Dijital Evrenim', scope: 'full', exportedAt: '2026-12-10T00:00:00Z',
  data: { notes: [{ id: 'not1' }], attachments: [{ id: 'att1', dataUrl: 'data:application/pdf;base64,AAAA' }] },
} as unknown as ExportBundle;

test('cloud snapshot excludes binary attachments, keeps original data intact and remains identified', () => {
  const cloud = metadataBackup(full);
  assert.equal(cloud.backupKind, 'cloud-metadata');
  assert.equal(cloud.data.attachments, undefined);
  assert.equal(full.data.attachments?.length, 1);
  assert.equal(validateCloudUpload(cloud), backupSizeBytes(cloud));
  assert.equal(CLOUD_BACKUP_WARN_BYTES, Math.ceil(CLOUD_BACKUP_MAX_BYTES * .8));
});

test('embedded media and oversize JSON cannot be uploaded as metadata', () => {
  for (const payload of ['data:audio/mpeg;base64,AAAA', 'ş'.repeat(4 * 1024 * 1024)]) {
    const malformed = { ...full, data: { ...full.data, payload } };
    assert.throws(() => validateCloudUpload(metadataBackup(malformed)), /gömülü dosya|7 MB sınırını/);
  }
});

test('folder writes inside a dedicated subfolder and awaits commit; denied access creates nothing', async () => {
  const calls: string[] = [];
  const parent = {
    queryPermission: async () => 'granted',
    getDirectoryHandle: async (name: string) => {
      calls.push(name);
      return { getFileHandle: async (filename: string) => {
        calls.push(filename);
        return { createWritable: async () => ({
          write: async (blob: Blob) => { calls.push(await blob.text()); },
          close: async () => { calls.push('commit'); },
        }) };
      } };
    },
  } as unknown as BackupFolder;
  await writeFolderBackup(parent, 'Evrenim-Tam-Yedek.json', new Blob(['veri']));
  assert.deepEqual(calls, ['Dijital Evrenim', 'Evrenim-Tam-Yedek.json', 'veri', 'commit']);
  calls.length = 0;
  await assert.rejects(() => writeFolderBackup({ ...parent, queryPermission: async () => 'denied' }, 'x.json', new Blob()), /yazma izni/);
  assert.deepEqual(calls, []);
});
