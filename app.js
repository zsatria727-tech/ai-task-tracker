'use strict';
const STORAGE_KEY = 'ai-task-tracker-v1';
const AGENTS = ['ChatGPT', 'Devin', 'Codex', 'Lainnya'];
const PRIORITIES = ['Normal', 'Tinggi', 'Rendah'];
const STATUSES = ['todo', 'doing', 'done'];
const STATUS_LABELS = { todo: 'Belum mulai', doing: 'Dikerjakan', done: 'Selesai' };

function createTask(input, id, now = new Date().toISOString()) {
  const title = String(input.title || '').trim().slice(0, 100);
  if (!title) throw new Error('Judul tidak boleh kosong.');
  return { id: String(id), title, agent: AGENTS.includes(input.agent) ? input.agent : 'Lainnya',
    priority: PRIORITIES.includes(input.priority) ? input.priority : 'Normal',
    notes: String(input.notes || '').trim().slice(0, 2000), status: 'todo', createdAt: now };
}
function decodeTasks(raw) {
  try {
    const items = JSON.parse(raw || '[]');
    if (!Array.isArray(items)) return [];
    const ids = new Set();
    return items.flatMap(item => {
      if (!item || typeof item.id !== 'string' || typeof item.title !== 'string' ||
          !item.title.trim() || ids.has(item.id)) return [];
      ids.add(item.id);
      return [{...createTask(item, item.id, item.createdAt || ''), status: STATUSES.includes(item.status) ? item.status : 'todo'}];
    });
  } catch { return []; }
}
function editTask(tasks, id, input) {
  return tasks.map(task => task.id === id
    ? {...createTask(input, task.id, task.createdAt), status: task.status}
    : task);
}
function mergeBackup(tasks, raw) {
  let incoming;
  try { incoming = JSON.parse(raw); }
  catch { throw new Error('File bukan JSON yang valid.'); }
  if (!Array.isArray(incoming)) throw new Error('Cadangan harus berupa daftar tugas.');
  const decoded = decodeTasks(raw);
  if (incoming.length && !decoded.length) throw new Error('Tidak ada tugas yang valid dalam cadangan.');
  const ids = new Set(tasks.map(task => task.id));
  const added = decoded.filter(task => !ids.has(task.id));
  return { tasks: [...tasks, ...added], added: added.length, skipped: incoming.length - added.length };
}
function setStatus(tasks, id, status) {
  if (!STATUSES.includes(status)) throw new Error('Status tidak valid.');
  return tasks.map(task => task.id === id ? {...task, status} : task);
}
function getSummary(tasks) {
  return { total: tasks.length, doing: tasks.filter(t => t.status === 'doing').length, done: tasks.filter(t => t.status === 'done').length };
}
function filterTasks(tasks, status, agent = 'all', query = '') {
  const terms = String(query).toLocaleLowerCase('id').trim().split(/\s+/).filter(Boolean);
  return tasks.filter(task => {
    if (status !== 'all' && task.status !== status) return false;
    if (agent !== 'all' && task.agent !== agent) return false;
    const text = [task.title, task.notes, task.agent].join(' ').toLocaleLowerCase('id');
    return terms.every(term => text.includes(term));
  });
}
function removeTask(tasks, id) { return tasks.filter(task => task.id !== id); }
function makeBrief(task) { return ['Judul: ' + task.title, 'Asisten: ' + task.agent, 'Prioritas: ' + task.priority, 'Instruksi: ' + (task.notes || 'Tambahkan detail yang diperlukan.')].join('\n'); }

function init() {
  const byId = id => document.getElementById(id);
  const form = byId('task-form'), taskList = byId('tasks'), filter = byId('filter'), message = byId('message');
  const agentFilter = byId('filter-agent'), query = byId('task-search');
  let tasks = [], editingId = null;
  try { tasks = decodeTasks(localStorage.getItem(STORAGE_KEY)); } catch { message.textContent = 'Penyimpanan browser tidak tersedia.'; }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); return true; }
    catch { message.textContent = 'Data belum tersimpan. Gunakan Export JSON sebagai cadangan.'; return false; }
  }
  function makeEl(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function resetFilters() {
    filter.value = 'all';
    agentFilter.value = 'all';
    query.value = '';
  }
  function resetEditor() {
    editingId = null;
    form.reset();
    byId('new-task').textContent = 'Tugas baru';
    byId('submit-task').textContent = '+ Tambah tugas';
    byId('cancel-edit').hidden = true;
  }
  function startEdit(task) {
    editingId = task.id;
    for (const field of ['title', 'agent', 'priority', 'notes']) byId(field).value = task[field];
    byId('new-task').textContent = 'Edit tugas';
    byId('submit-task').textContent = 'Simpan perubahan';
    byId('cancel-edit').hidden = false;
    byId('title').focus();
    message.textContent = 'Ubah detail tugas, lalu simpan.';
  }
  byId('cancel-edit').addEventListener('click', () => {
    resetEditor();
    message.textContent = 'Penyuntingan dibatalkan.';
  });
  function render() {
    const summary = getSummary(tasks);
    byId('stat-total').textContent = summary.total;
    byId('stat-progress').textContent = summary.doing;
    byId('stat-done').textContent = summary.done;
    taskList.replaceChildren();
    const visible = filterTasks(tasks, filter.value, agentFilter.value, query.value);
    byId('result-count').textContent = visible.length + ' dari ' + tasks.length + ' tugas';
    byId('empty').hidden = visible.length > 0;
    byId('empty').textContent = tasks.length ? 'Tidak ada tugas yang cocok dengan pencarian atau filter.' : 'Belum ada tugas. Mulai dengan menambahkan satu ide.';
    for (const task of visible) {
      const card = makeEl('article', undefined, 'task');
      card.append(makeEl('h3', task.title), makeEl('div', task.agent + ' · ' + task.priority, 'meta'));
      if (task.notes) card.append(makeEl('p', task.notes, 'description'));
      const actions = makeEl('div', undefined, 'actions');
      const status = document.createElement('select');
      status.setAttribute('aria-label', 'Status ' + task.title);
      for (const item of STATUSES) { const option = makeEl('option', STATUS_LABELS[item]); option.value = item; status.append(option); }
      status.value = task.status;
      status.addEventListener('change', () => { tasks = setStatus(tasks, task.id, status.value); if (save()) message.textContent = 'Status diperbarui.'; render(); });
      const copy = makeEl('button', 'Salin brief');
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(makeBrief(task)); message.textContent = 'Brief disalin.'; }
        catch { message.textContent = 'Clipboard tidak tersedia. Salin instruksi secara manual.'; }
      });
      const edit = makeEl('button', 'Edit');
      edit.setAttribute('aria-label', 'Edit ' + task.title);
      edit.addEventListener('click', () => startEdit(task));
      const remove = makeEl('button', 'Hapus', 'danger');
      remove.setAttribute('aria-label', 'Hapus ' + task.title);
      remove.addEventListener('click', () => {
        if (!window.confirm('Hapus tugas ini?')) return;
        tasks = removeTask(tasks, task.id);
        if (editingId === task.id) resetEditor();
        if (save()) message.textContent = 'Tugas dihapus.';
        render();
      });
      actions.append(status, edit, copy, remove); card.append(actions); taskList.append(card);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const data = Object.fromEntries(new FormData(form));
      const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
      const editing = editingId !== null;
      tasks = editing ? editTask(tasks, editingId, data) : [createTask(data, id), ...tasks];
      if (save()) message.textContent = editing ? 'Perubahan disimpan.' : 'Tugas berhasil ditambahkan.';
      resetEditor(); resetFilters(); render(); byId('title').focus();
    } catch (error) { message.textContent = error.message; }
  });
  filter.addEventListener('change', render);
  agentFilter.addEventListener('change', render);
  query.addEventListener('input', render);
  byId('reset-filters').addEventListener('click', () => {
    resetFilters();
    render();
    query.focus();
  });
  const importFile = byId('import-file');
  byId('import').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    const file = importFile.files[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran cadangan maksimal 5 MB.');
      const result = mergeBackup(tasks, await file.text());
      if (!result.added) { message.textContent = 'Tidak ada tugas baru untuk diimpor.'; return; }
      tasks = result.tasks;
      if (save()) message.textContent = result.added + ' tugas diimpor; ' + result.skipped + ' dilewati.';
      resetFilters(); render();
    } catch (error) { message.textContent = error.message || 'Gagal membaca cadangan.'; }
    finally { importFile.value = ''; }
  });
  byId('export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = 'ai-task-tracker.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    message.textContent = 'Cadangan JSON siap diunduh.';
  });
  render();
}
if (typeof module !== 'undefined' && module.exports) module.exports = {createTask, decodeTasks, editTask, mergeBackup, setStatus, getSummary, filterTasks, removeTask, makeBrief};
if (typeof document !== 'undefined') init();
