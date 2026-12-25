const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createTask, decodeTasks, setStatus, getSummary, filterTasks, removeTask, makeBrief} = require('./app.js');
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
