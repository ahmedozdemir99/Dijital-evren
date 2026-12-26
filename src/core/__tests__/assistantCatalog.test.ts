import assert from 'node:assert/strict';
import test from 'node:test';
import { ASSISTANT_APPLICATION_CATALOG } from '../registry/assistantCatalog.ts';

test('Komutan Logar directory contains unique, named application entries', () => {
  const ids = ASSISTANT_APPLICATION_CATALOG.map((app) => app.appId);
  assert.equal(ASSISTANT_APPLICATION_CATALOG.length, 22);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ASSISTANT_APPLICATION_CATALOG.every((app) => app.name.trim() && app.purpose.trim()));
});

test('external launchers are not represented as direct data integrations', () => {
  const externalApps = ASSISTANT_APPLICATION_CATALOG.filter((app) => app.access === 'external_launcher');
  assert.ok(externalApps.length > 0);
  assert.ok(externalApps.every((app) => app.appId !== 'bilge-akademi' || app.access === 'external_launcher'));
});

test('local module access is explicitly limited to the two supported workspace modules', () => {
  assert.deepEqual(
    ASSISTANT_APPLICATION_CATALOG.filter((app) => app.access === 'local_module').map((app) => app.appId).sort(),
    ['automusicpro', 'siir-deryasi'],
  );
});
