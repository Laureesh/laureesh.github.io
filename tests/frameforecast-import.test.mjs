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
  const reference = (path) => ({ path, id: path.split('/').at(-1) });
  const snapshot = (ref) => ({ id: ref.id, ref, exists: () => records.has(ref.path), data: () => records.get(ref.path) });
  const deps = {
    'firebase/firestore': {
      query: (_collection, constraint) => constraint,
      where: (_field, _op, value) => value,
      getDocs: async (boardId) => ({ docs: [...records].filter(([id, data]) => id.startsWith('tasks/') && data.boardId === boardId).map(([id]) => snapshot(reference(id))) }),
      runTransaction: async (_, action) => {
      const writes = new Map();
      const result = await action({
        get: async (ref) => snapshot(ref),
        set: (ref, value) => writes.set(ref.path, value),
        delete: (ref) => writes.set(ref.path, null),
      });
      writes.forEach((value, id) => value === null ? records.delete(id) : records.set(id, value));
      return result;
    } },
    '../firebase/app': { db: {} },
    '../firebase/firestore': { documentRef: (collection, id) => reference(`${collection}/${id}`), timestampNow: () => 123 },
    './adminSecurity': { assertCurrentUserCanAccessAdmin: async () => ({ currentUser: { uid: 'admin' } }) },
    './collections': { taskDocument: (id) => reference(`tasks/${id}`), tasksCollection: () => 'tasks' },
    '../data/frameForecastTasks.json': items,
  };
  vm.runInNewContext(code, { exports, require: (name) => {
    assert(name in deps, `Unexpected dependency: ${name}`);
    return deps[name];
  } });
  return { records, run: exports.importFrameForecastTasks };
}

test('updated roadmap contains all 120 unique IDs and supplied statuses', () => {
  assert.equal(items.length, 120);
  assert.equal(new Set(items.map(item => item.sourceId)).size, 120);
  for (const [prefix, count] of [['N', 20], ['W', 50], ['D', 50]]) {
    for (let n = 1; n <= count; n++) assert(items.some(item => item.sourceId === prefix + n));
  }
  assert.equal(items.filter(item => item.column === 'completed').length, 4);
  assert.equal(items.filter(item => item.column === 'in_progress').length, 9);
  assert.equal(items.filter(item => item.column === 'todo').length, 107);
  assert(items.every(item => item.description.includes('Goal:') && item.description.includes('Done when:')));
});

test('replacement refreshes existing cards, removes obsolete cards, and leaves other boards alone', async () => {
  const { records, run } = setup();
  const oldId = 'tasks/frameforecast-2026-12-20-board-2-W1';
  records.set(oldId, { boardId: 'board-2', title: 'Old title', createdBy: 'original-admin', createdAt: 1 });
  records.set('tasks/obsolete', { boardId: 'board-2', title: 'Remove me' });
  records.set('tasks/unrelated', { boardId: 'default', title: 'Keep me' });
  assert.equal(await run('board-2'), 120);
  const imported = [...records].filter(([id]) => id.startsWith('tasks/frameforecast-'));
  assert.equal(imported.length, 120);
  assert.equal(records.has('tasks/obsolete'), false);
  assert.equal(records.get('tasks/unrelated').title, 'Keep me');
  const updated = records.get(oldId);
  assert.equal(updated.title, items.find(item => item.sourceId === 'W1').title);
  assert.equal(updated.column, 'completed');
  assert.equal(updated.createdBy, 'original-admin');
  assert.equal(updated.createdAt, 1);
  items.forEach((item, index) => {
    const task = records.get(`tasks/frameforecast-2026-12-20-board-2-${item.sourceId}`);
    assert.equal(task.description, item.description);
    assert.equal(task.priority, item.priority);
    assert.equal(task.order, index);
  });
  assert.equal(await run('board-2'), 120);
  assert.equal([...records.values()].filter(task => task.boardId === 'board-2').length, 120);
});

test('wrong board is rejected without writing or deleting tasks', async () => {
  const { records, run } = setup('Other board');
  records.set('tasks/keep', { boardId: 'board-2', title: 'Keep me' });
  await assert.rejects(run('board-2'), /Select the FrameForecast board/);
  assert.equal(records.size, 2);
});

test('oversized replacement fails without partial changes', async () => {
  const { records, run } = setup();
  for (let i = 0; i < 381; i++) records.set(`tasks/custom-${i}`, { boardId: 'board-2' });
  await assert.rejects(run('board-2'), /too large/);
  assert.equal(records.size, 382);
});

test('a roadmap card moved to another board is not overwritten', async () => {
  const { records, run } = setup();
  const id = 'tasks/frameforecast-2026-12-20-board-2-W1';
  records.set(id, { boardId: 'board-3', title: 'Moved' });
  await assert.rejects(run('board-2'), /belongs to another board/);
  assert.equal(records.get(id).title, 'Moved');
  assert.equal(records.size, 2);
});
