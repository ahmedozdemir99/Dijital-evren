export const BRIDGE_PROTOCOL = 'dijital-evren.bridge';
export const BRIDGE_VERSION = 1;
export const BRIDGE_MAX_BYTES = 5 * 1024 * 1024;
export const BRIDGE_MAX_RECORDS = 3000;

export interface BridgeEnvelope {
  protocol: typeof BRIDGE_PROTOCOL;
  version: typeof BRIDGE_VERSION;
  appId: string;
  requestId: string;
  exportedAt: string;
  records: Array<{ id: string; type: string; title: string; privacy: 'general' | 'personal' | 'education' | 'worship'; data: Record<string, unknown> }>;
}

const forbiddenKey = /^(?:password|passwd|secret|token|authorization|api[_-]?key|access[_-]?key|private[_-]?key|refresh[_-]?token)$/i;
const safeId = /^[a-z0-9][a-z0-9._:-]{0,119}$/i;

function containsCredentialField(value: unknown, depth = 0): boolean {
  if (depth > 8) return true;
  if (Array.isArray(value)) return value.some((item) => containsCredentialField(item, depth + 1));
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
    forbiddenKey.test(key) || containsCredentialField(child, depth + 1));
}

/** Validates shape, privacy labels and payload safety. This does not authenticate the sender. */
export function validateBridgeEnvelope(input: unknown): BridgeEnvelope {
  const fail = (message: string): never => { throw new Error(message); };
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('Aktarım paketi geçerli bir nesne değil.');
  const value = input as Record<string, unknown>;
  if (value.protocol !== BRIDGE_PROTOCOL || value.version !== BRIDGE_VERSION) fail('Desteklenmeyen aktarım protokolü veya sürümü.');
  if (typeof value.appId !== 'string' || !safeId.test(value.appId)) fail('Kaynak uygulama kimliği geçersiz.');
  if (typeof value.requestId !== 'string' || !safeId.test(value.requestId)) fail('Aktarım kimliği geçersiz.');
  if (typeof value.exportedAt !== 'string' || !Number.isFinite(Date.parse(value.exportedAt))) fail('Dışa aktarma tarihi geçersiz.');
  if (!Array.isArray(value.records) || value.records.length === 0 || value.records.length > BRIDGE_MAX_RECORDS) fail('Aktarım 1 ile 3.000 kayıt arasında olmalıdır.');
  const appId = value.appId as string;
  const requestId = value.requestId as string;
  const exportedAt = value.exportedAt as string;
  const rawRecords = value.records as unknown[];
  const seen = new Set<string>();
  const records = rawRecords.map((raw: unknown) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('Kayıt biçimi geçersiz.');
    const row = raw as Record<string, unknown>;
    if (typeof row.id !== 'string' || !safeId.test(row.id) || seen.has(row.id)) fail('Kayıt kimliği geçersiz veya yineleniyor.');
    const recordId = row.id as string;
    seen.add(recordId);
    if (typeof row.type !== 'string' || !safeId.test(row.type)) fail('Kayıt türü geçersiz.');
    if (typeof row.title !== 'string' || !row.title.trim() || row.title.length > 240) fail('Kayıt başlığı geçersiz.');
    if (!['general', 'personal', 'education', 'worship'].includes(String(row.privacy))) fail('Gizlilik sınıfı geçersiz.');
    if (!row.data || typeof row.data !== 'object' || Array.isArray(row.data)) fail('Kayıt verisi nesne olmalıdır.');
    if (containsCredentialField(row.data)) fail('Aktarım verisi gizli anahtar veya kimlik bilgisi içeremez.');
    return { id: recordId, type: row.type as string, title: row.title as string, privacy: row.privacy as BridgeEnvelope['records'][number]['privacy'], data: row.data as Record<string, unknown> };
  });
  const envelope: BridgeEnvelope = { protocol: BRIDGE_PROTOCOL, version: BRIDGE_VERSION, appId, requestId, exportedAt, records };
  if (new TextEncoder().encode(JSON.stringify(envelope)).byteLength > BRIDGE_MAX_BYTES) fail('Aktarım paketi 5 MB sınırını aşıyor.');
  return envelope;
}
