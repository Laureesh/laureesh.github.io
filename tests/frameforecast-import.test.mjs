import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const items = JSON.parse(readFileSync(new URL('../src/data/frameForecastTasks.json', import.meta.url), 'utf8'));
function setup(boardName = 'FrameForecast') {
  const records = new Map([['task_boards/board-2', { name: boardName }]]);
  const code = ts.transpileModule(readFileSync(new URL('../src/services/importFrameForecastTasks.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const exports = {};
  const deps = {
    'firebase/firestore': { runTransaction: async (_, action) => {
      const writes = new Map();
      const result = await action({
        get: async (id) => ({ exists: () => records.has(id), data: () => records.get(id) }),
        set: (id, value) => writes.set(id, value),
      });
      writes.forEach((value, id) => records.set(id, value));
      return result;
    } },
    '../firebase/app': { db: {} },
    '../firebase/firestore': { documentRef: (collection, id) => `${collection}/${id}`, timestampNow: () => 123 },
    './adminSecurity': { assertCurrentUserCanAccessAdmin: async () => ({ currentUser: { uid: 'admin' } }) },
    './collections': { taskDocument: (id) => `tasks/${id}` },
    '../data/frameForecastTasks.json': items,
  };
  vm.runInNewContext(code, { exports, require: (name) => {
    assert(name in deps, `Unexpected dependency: ${name}`);
    return deps[name];
  } });
  return { records, run: exports.importFrameForecastTasks };
}

test('roadmap contains each of the 100 source IDs once and carries over status and priority', () => {
  assert.equal(items.length, 100);
  assert.equal(new Set(items.map(item => item.sourceId)).size, 100);
  for (const prefix of ['W', 'D']) for (let n = 1; n <= 50; n++) assert(items.some(item => item.sourceId === prefix + n));
  assert.equal(items.filter(item => item.column === 'completed').length, 4);
  assert.equal(items.filter(item => item.column === 'in_progress').length, 8);
  assert.equal(items.filter(item => item.priority === 'high').length, 10);
  assert(items.every(item => item.description.includes('Why:') && item.description.includes('Effort:')));
  assert(items.every((item, index) => !index || item.phase >= items[index - 1].phase));
});

test('import targets the chosen board and retry preserves edits and unrelated cards', async () => {
  const { records, run } = setup();
  records.set('tasks/unrelated', { boardId: 'default', title: 'Keep me' });
  assert.equal(await run('board-2', 7), 100);
  const imported = [...records].filter(([id]) => id.startsWith('tasks/frameforecast-'));
  assert.equal(imported.length, 100);
  assert(imported.every(([, task]) => task.boardId === 'board-2' && task.createdBy === 'admin' && task.order >= 7));
  imported[0][1].title = 'Edited after import';
  assert.equal(await run('board-2', 200), 0);
  assert.equal(records.get(imported[0][0]).title, 'Edited after import');
  assert.equal(records.get('tasks/unrelated').title, 'Keep me');
});

test('wrong board is rejected without writing tasks', async () => {
  const { records, run } = setup('Other board');
  await assert.rejects(run('board-2', 0), /Select the FrameForecast board/);
  assert.equal(records.size, 1);
});
