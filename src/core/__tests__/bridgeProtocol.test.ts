import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGE_PROTOCOL, BRIDGE_VERSION, validateBridgeEnvelope } from '../services/bridgeProtocol.ts';

const valid = () => ({
  protocol: BRIDGE_PROTOCOL, version: BRIDGE_VERSION, appId: 'siir-deryasi',
  requestId: 'export-2026-01', exportedAt: '2026-12-27T12:00:00.000Z',
  records: [{ id: 'poem-1', type: 'poem', title: 'Deneme', privacy: 'personal', data: { lines: 'Bir şiir' } }],
});

test('bridge envelope accepts a valid versioned application export', () => {
  const parsed = validateBridgeEnvelope(valid());
  assert.equal(parsed.appId, 'siir-deryasi');
  assert.equal(parsed.records.length, 1);
});
test('bridge envelope rejects unknown protocol versions', () => {
  assert.throws(() => validateBridgeEnvelope({ ...valid(), version: BRIDGE_VERSION + 1 }), /sürümü/);
});
test('bridge envelope rejects duplicate IDs and malformed metadata', () => {
  const payload = valid();
  payload.records.push({ ...payload.records[0] });
  assert.throws(() => validateBridgeEnvelope(payload), /yineleniyor/);
  assert.throws(() => validateBridgeEnvelope({ ...valid(), appId: '../other-app' }), /kimliği/);
});
test('bridge envelope rejects credential-like fields recursively', () => {
  const payload = valid();
  (payload.records[0].data as Record<string, unknown>).profile = { apiKey: 'do-not-transfer' };
  assert.throws(() => validateBridgeEnvelope(payload), /gizli anahtar/);
});
test('bridge envelope rejects invalid privacy labels and empty record sets', () => {
  const payload = valid();
  payload.records[0].privacy = 'secret';
  assert.throws(() => validateBridgeEnvelope(payload), /Gizlilik/);
  assert.throws(() => validateBridgeEnvelope({ ...valid(), records: [] }), /3.000/);
});
