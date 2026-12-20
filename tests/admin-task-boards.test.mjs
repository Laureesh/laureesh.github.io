import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

function setup(initial = {}) {
  const records = new Map(Object.entries(initial));
  const code = ts.transpileModule(readFileSync(new URL('../src/services/adminTaskBoards.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const dependencies = {
    'firebase/firestore': {
      runTransaction: async (_db, action) => action({
        get: async (id) => ({ exists: () => records.has(id) }),
        set: (id, value) => records.set(id, value),
      }),
      onSnapshot: (_ref, callback) => {
        callback({ docs: [...records].map(([id, data]) => ({ id, data: () => data })) });
        return () => {};
      },
    },
    '../firebase/app': { db: {} },
    '../firebase/firestore': { collectionRef: (name) => name, documentRef: (_name, id) => id },
    './adminSecurity': { assertCurrentUserCanAccessAdmin: async () => {} },
  };
  vm.runInNewContext(code, { exports, require: (name) => {
    assert(name in dependencies, `Unexpected dependency ${name}`);
    return dependencies[name];
  } });
  return { api: exports, records };
}

test('existing board is available without creating or migrating documents', () => {
  const { api, records } = setup();
  api.subscribeAdminTaskBoards((boards) => {
    assert.equal(boards.length, 1);
    assert.equal(boards[0].id, 'default');
  }, assert.fail);
  assert.equal(records.size, 0);
});

test('two additional boards fill the available slots; a fourth board is rejected', async () => {
  const { api, records } = setup();
  assert.equal((await api.createAdminTaskBoard('  Website  ')).id, 'board-2');
  assert.equal(records.get('board-2').name, 'Website');
  assert.equal((await api.createAdminTaskBoard('Personal')).id, 'board-3');
  await assert.rejects(api.createAdminTaskBoard('Extra'), /up to 3 boards/);
  assert.equal(records.size, 2);
});

test('an occupied slot is preserved, and invalid names do not write data', async () => {
  const { api, records } = setup({ 'board-2': { name: 'Existing' } });
  await assert.rejects(api.createAdminTaskBoard('   '), /board name/);
  await assert.rejects(api.createAdminTaskBoard('x'.repeat(61)), /board name/);
  assert.equal((await api.createAdminTaskBoard('New')).id, 'board-3');
  assert.equal(records.get('board-2').name, 'Existing');
});
