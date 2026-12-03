/*
 * Momentum, phase 1 (no login).
 * Behaviour: SRS v1.0 FR-01 to FR-07 and approved assumptions A-06 to A-14.
 * Storage: tasks are saved in this browser (localStorage). All storage access goes through
 * the `store` object below, so phase 2 can swap it for the user's account without touching the UI.
 */
(function () {
  'use strict';

  /* ---------- Storage (swap this object for an account-backed store in phase 2) ---------- */
  var STORAGE_KEY = 'momentum.tasks.v1';

  var store = {
    load: function () {
      try {
        var raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        var data = JSON.parse(raw);
        if (!Array.isArray(data)) return [];
        return data.filter(function (t) {
          return t && typeof t.id === 'string' && typeof t.text === 'string' && t.text.trim() !== '';
        }).map(function (t) {
          return { id: t.id, text: t.text, completed: t.completed === true };
        });
      } catch (e) {
        return [];
      }
    },
    save: function (tasks) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      } catch (e) {
        /* Storage unavailable or full: the app keeps working for this visit. */
      }
    }
  };

  /* ---------- State ---------- */
  var state = {
    tasks: store.load(),
    filter: 'all',          /* 'all' | 'pending' | 'completed' */
    addError: false,
    editingId: null,
    editDraft: '',
    editError: false
  };

  var TITLES = { all: 'All tasks', pending: 'Pending tasks', completed: 'Completed tasks' };

  /* ---------- Elements ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var els = {};

  function newId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return 'task-' + window.crypto.randomUUID();
    return 'task-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function announce(message) {
    /* Clear first so the same message is announced again if repeated. */
    els.announcer.textContent = '';
    window.setTimeout(function () { els.announcer.textContent = message; }, 50);
  }

  function commit() {
    store.save(state.tasks);
  }

  function visibleTasks() {
    return state.tasks.filter(function (t) {
      if (state.filter === 'pending') return !t.completed;
      if (state.filter === 'completed') return t.completed;
      return true;
    });
  }

  function findTask(id) {
    for (var i = 0; i < state.tasks.length; i++) if (state.tasks[i].id === id) return state.tasks[i];
    return null;
  }

  /* ---------- Rendering ---------- */
  function renderStats() {
    var total = state.tasks.length;
    var completed = state.tasks.filter(function (t) { return t.completed; }).length;
    els.total.textContent = String(total);
    els.pending.textContent = String(total - completed);
    els.completed.textContent = String(completed);
  }

  function renderAddError() {
    els.addError.hidden = !state.addError;
    els.addInput.classList.toggle('is-error', state.addError);
    if (state.addError) {
      els.addInput.setAttribute('aria-invalid', 'true');
      els.addInput.setAttribute('aria-describedby', 'new-task-error');
    } else {
      els.addInput.removeAttribute('aria-invalid');
      els.addInput.removeAttribute('aria-describedby');
    }
  }

  function renderFilters() {
    els.filterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-filter') === state.filter ? 'true' : 'false');
    });
    els.listTitle.textContent = TITLES[state.filter];
  }

  function buildTaskRow(task) {
    var li = els.tplTask.content.firstElementChild.cloneNode(true);
    var checkId = 'chk-' + task.id;
    li.setAttribute('data-id', task.id);
    if (task.completed) li.classList.add('is-done');
    var box = li.querySelector('input[type="checkbox"]');
    box.id = checkId;
    box.checked = task.completed;
    var label = li.querySelector('.m-task-text');
    label.htmlFor = checkId;
    label.textContent = task.text;
    li.querySelector('[data-action="edit"]').setAttribute('aria-label', 'Edit ' + task.text);
    li.querySelector('[data-action="delete"]').setAttribute('aria-label', 'Delete ' + task.text);
    return li;
  }

  function buildEditRow(task) {
    var li = els.tplEdit.content.firstElementChild.cloneNode(true);
    var inputId = 'edit-' + task.id;
    var errorId = 'edit-error-' + task.id;
    li.setAttribute('data-id', task.id);
    li.querySelector('label').htmlFor = inputId;
    var input = li.querySelector('input');
    input.id = inputId;
    input.value = state.editDraft;
    var error = li.querySelector('.m-error');
    error.id = errorId;
    error.hidden = !state.editError;
    input.classList.toggle('is-error', state.editError);
    if (state.editError) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', errorId);
    }
    return li;
  }

  function renderList() {
    var tasks = visibleTasks();
    var frag = document.createDocumentFragment();
    tasks.forEach(function (t) {
      frag.appendChild(t.id === state.editingId ? buildEditRow(t) : buildTaskRow(t));
    });
    els.list.textContent = '';
    els.list.appendChild(frag);

    var empty = tasks.length === 0;
    els.list.hidden = empty;
    els.empty.hidden = !empty;
    if (empty) {
      var total = state.tasks.length;
      var title = 'No tasks yet';
      var body = 'Add your first task above to get started.';
      if (total > 0 && state.filter === 'pending') {
        title = 'No pending tasks';
        body = "Everything on your list is completed. Add a new task when you're ready.";
      } else if (total > 0 && state.filter === 'completed') {
        title = 'No completed tasks yet';
        body = 'Tick the checkbox next to a task when it is done and it will show here.';
      }
      els.emptyTitle.textContent = title;
      els.emptyBody.textContent = body;
    }
  }

  function render() {
    renderStats();
    renderAddError();
    renderFilters();
    renderList();
  }

  /* ---------- Focus helpers (A-13) ---------- */
  function rowFor(id) {
    return els.list.querySelector('li[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
  }

  function focusRowControl(id, selector) {
    var row = rowFor(id);
    var target = row && row.querySelector(selector);
    if (target) target.focus();
    return !!target;
  }

  /* After a row leaves the view, focus the row now at its position, else the one before, else a fallback. */
  function focusNear(index, fallback) {
    var rows = els.list.querySelectorAll('li');
    var row = rows[index] || rows[index - 1];
    var target = row && row.querySelector('input[type="checkbox"]');
    if (target) { target.focus(); return; }
    fallback.focus();
  }

  function indexInView(id) {
    var list = visibleTasks();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }

  /* ---------- Actions ---------- */
  function addTask(text) {
    var value = text.trim();
    if (!value) {
      state.addError = true;
      renderAddError();
      els.addInput.focus();
      return;
    }
    state.tasks.push({ id: newId(), text: value, completed: false });   /* A-07: added to the end */
    state.addError = false;
    if (state.filter === 'completed') state.filter = 'all';            /* A-08 */
    commit();
    els.addInput.value = '';
    render();
    els.addInput.focus();
    announce('Task added: ' + value);
  }

  function toggleTask(id) {
    var task = findTask(id);
    if (!task) return;
    var before = indexInView(id);
    task.completed = !task.completed;
    commit();
    render();
    if (!focusRowControl(id, 'input[type="checkbox"]')) focusNear(before, els.listTitle);
    announce(task.text + (task.completed ? ' marked completed' : ' marked pending'));
  }

  function startEdit(id) {
    var task = findTask(id);
    if (!task) return;
    state.editingId = id;                                              /* A-10: one task at a time */
    state.editDraft = task.text;
    state.editError = false;
    renderList();
    var row = rowFor(id);
    var input = row && row.querySelector('input');
    if (input) { input.focus(); input.select(); }
  }

  function cancelEdit() {
    var id = state.editingId;
    if (!id) return;
    state.editingId = null;
    state.editDraft = '';
    state.editError = false;
    renderList();
    focusRowControl(id, '[data-action="edit"]');
    announce('Edit cancelled');
  }

  function saveEdit() {
    var id = state.editingId;
    var task = findTask(id);
    if (!task) return;
    var value = state.editDraft.trim();
    if (!value) {
      state.editError = true;
      renderList();
      focusRowControl(id, 'input');
      return;
    }
    task.text = value;
    state.editingId = null;
    state.editDraft = '';
    state.editError = false;
    commit();
    render();
    focusRowControl(id, '[data-action="edit"]');
    announce('Task updated');
  }

  function deleteTask(id) {
    var task = findTask(id);
    if (!task) return;
    var before = indexInView(id);
    state.tasks = state.tasks.filter(function (t) { return t.id !== id; });   /* A-09: instant, no undo */
    if (state.editingId === id) { state.editingId = null; state.editDraft = ''; state.editError = false; }
    commit();
    render();
    focusNear(before, els.addInput);
    announce('Deleted ' + task.text);
  }

  function setFilter(filter) {
    if (!TITLES[filter]) return;
    state.filter = filter;
    if (state.editingId) { state.editingId = null; state.editDraft = ''; state.editError = false; }
    renderFilters();
    renderList();
    announce('Showing ' + filter + ' tasks');
  }

  /* ---------- Wiring ---------- */
  function init() {
    els.total = $('stat-total');
    els.pending = $('stat-pending');
    els.completed = $('stat-completed');
    els.addForm = $('add-form');
    els.addInput = $('new-task');
    els.addError = $('new-task-error');
    els.listTitle = $('list-title');
    els.filterButtons = Array.prototype.slice.call(document.querySelectorAll('.m-filter[data-filter]'));
    els.list = $('task-list');
    els.empty = $('empty-state');
    els.emptyTitle = $('empty-title');
    els.emptyBody = $('empty-body');
    els.announcer = $('announcer');
    els.tplTask = $('tpl-task');
    els.tplEdit = $('tpl-edit');

    els.addForm.addEventListener('submit', function (e) {
      e.preventDefault();
      addTask(els.addInput.value);                                     /* FR-01.8: Enter submits */
    });

    els.addInput.addEventListener('input', function () {
      if (state.addError) { state.addError = false; renderAddError(); }  /* A-11 */
    });

    els.filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () { setFilter(btn.getAttribute('data-filter')); });
    });

    els.list.addEventListener('change', function (e) {
      if (e.target.matches('input[type="checkbox"]')) {
        var row = e.target.closest('li[data-id]');
        if (row) toggleTask(row.getAttribute('data-id'));
      }
    });

    els.list.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var row = btn.closest('li[data-id]');
      if (!row) return;
      var id = row.getAttribute('data-id');
      var action = btn.getAttribute('data-action');
      if (action === 'edit') startEdit(id);
      else if (action === 'delete') deleteTask(id);
      else if (action === 'cancel') cancelEdit();
    });

    els.list.addEventListener('submit', function (e) {
      if (e.target.matches('.m-edit-form')) { e.preventDefault(); saveEdit(); }   /* Enter saves */
    });

    els.list.addEventListener('input', function (e) {
      if (e.target.closest('.m-edit-form')) {
        state.editDraft = e.target.value;
        if (state.editError) {                                          /* A-11: clear as soon as the user types */
          state.editError = false;
          var form = e.target.closest('.m-edit-form');
          form.querySelector('.m-error').hidden = true;
          e.target.classList.remove('is-error');
          e.target.removeAttribute('aria-invalid');
          e.target.removeAttribute('aria-describedby');
        }
      }
    });

    els.list.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && e.target.closest('.m-edit-form')) { e.preventDefault(); cancelEdit(); }  /* Esc cancels */
    });

    /* Keep tabs in sync if the list changes in another tab of the same browser. */
    window.addEventListener('storage', function (e) {
      if (e.key !== STORAGE_KEY) return;
      state.tasks = store.load();
      if (state.editingId && !findTask(state.editingId)) { state.editingId = null; state.editDraft = ''; state.editError = false; }
      render();
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
