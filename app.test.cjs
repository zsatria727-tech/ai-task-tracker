const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createTask, decodeTasks, editTask, mergeBackup, setStatus, getSummary, filterTasks, removeTask, makeBrief} = require('./app.js');
const task = createTask({title: '  Buat halaman  ', agent:'Devin', priority:'Tinggi', notes:'Uji di perangkat seluler'}, 'one', '2026-12-25');
test('adds a task, trims title and defaults its status', () => {
  assert.equal(task.title, 'Buat halaman'); assert.equal(task.status, 'todo');
  assert.equal(task.agent, 'Devin'); assert.equal(task.priority, 'Tinggi');
});
test('rejects blank input', () => assert.throws(() => createTask({title:'  '}, 'two')));
test('updates status without mutating the original', () => {
  const next = setStatus([task], 'one', 'done');
  assert.equal(next[0].status,'done'); assert.equal(task.status,'todo');
  assert.deepEqual(getSummary(next), {total:1, doing:0, done:1});
  assert.throws(() => setStatus([task], 'one', 'invalid'));
});
test('filters and removes tasks', () => {
  assert.equal(filterTasks([task], 'all').length, 1);
  assert.equal(filterTasks([task], 'done').length, 0);
  assert.deepEqual(removeTask([task], 'one'), []);
});
test('handles invalid storage and duplicate IDs', () => {
  assert.deepEqual(decodeTasks('{bad'), []);
  assert.deepEqual(decodeTasks('null'), []);
  assert.equal(decodeTasks(JSON.stringify([task, task, null])).length,1);
});
test('makes a legible prompt for the selected assistant', () => {
  assert.match(makeBrief(task), /Asisten: Devin/);
  assert.match(makeBrief(task), /Uji di perangkat seluler/);
});

test('edits task details and retains status, ID and timestamp', () => {
  const original = {...task, status:'doing'};
  const updated = editTask([original], 'one', {title:'  Judul baru ', agent:'Codex', priority:'Rendah', notes:'Catatan'});
  assert.deepEqual(updated[0], {...original, title:'Judul baru', agent:'Codex', priority:'Rendah', notes:'Catatan'});
  assert.equal(original.title, task.title);
  assert.throws(() => editTask([original], 'one', {title:' '}));
});
test('imports new tasks without overwriting or duplicating existing IDs', () => {
  const other = createTask({title:'Baru', agent:'ChatGPT'}, 'two');
  const result = mergeBackup([task], JSON.stringify([{...task, title:'Changed'}, other, other, null]));
  assert.deepEqual(result.tasks, [task, other]);
  assert.equal(result.added, 1);
  assert.equal(result.skipped, 3);
});
test('rejects malformed backups without touching local tasks', () => {
  for (const raw of ['broken', '{}', '[null]']) assert.throws(() => mergeBackup([task], raw));
  assert.deepEqual(mergeBackup([task], '[]'), {tasks:[task], added:0, skipped:0});
});

test('combines status and assistant filters with case-insensitive search', () => {
  const a = {...task, status:'doing'};
  const b = {...createTask({title:'Buat dashboard', agent:'ChatGPT', notes:'Uji di ponsel'}, 'two'), status:'doing'};
  const c = {...createTask({title:'Buat halaman', agent:'Devin'}, 'three'), status:'done'};
  assert.deepEqual(filterTasks([a,b,c], 'doing', 'Devin', '  HALAMAN uji  '), [a]);
  assert.deepEqual(filterTasks([a,b,c], 'all', 'all', 'ponsel'), [b]);
  assert.deepEqual(filterTasks([a,b,c], 'done', 'Devin', ''), [c]);
});
test('search handles empty input and returns no results for unmatched words', () => {
  assert.deepEqual(filterTasks([task], 'all', 'all', '   '), [task]);
  assert.deepEqual(filterTasks([task], 'all', 'all', 'halaman pizza'), []);
  assert.deepEqual(filterTasks([task], 'all', 'Codex', ''), []);
});
