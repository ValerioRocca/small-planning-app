import { ACTIVE_ID } from './sprints.js';

// Use the shell's storage API when available, otherwise fall back to localStorage
const storage = /** @type {any} */ (window).storage ?? {
  get: key => Promise.resolve({ value: localStorage.getItem(key) }),
  set: (key, value) => { localStorage.setItem(key, value); return Promise.resolve(true); },
};

function defaultState() {
  return {
    activeSprint: ACTIVE_ID,
    tickets: [],
    recurrenceTemplates: [],
    recurrenceOverrides: {},
    epics: [],
  };
}

export let state = defaultState();

export function uid() { return 'id' + Math.random().toString(36).slice(2, 9); }

function setStorageStatus(ok, msg) {
  document.getElementById('storage-dot').className = 'storage-dot ' + (ok ? 'ok' : 'err');
  document.getElementById('storage-status').textContent = msg;
}

function setSaveIndicator(msg) {
  document.getElementById('save-indicator').textContent = msg;
}

export async function saveState() {
  setSaveIndicator('saving...');
  document.getElementById('storage-dot').className = 'storage-dot saving';
  document.getElementById('storage-status').textContent = 'saving...';
  try {
    const payload = JSON.stringify({
      tickets: state.tickets,
      recurrenceTemplates: state.recurrenceTemplates,
      recurrenceOverrides: state.recurrenceOverrides,
      epics: state.epics,
      activeSprint: state.activeSprint,
    });
    const result = await storage.set('kanban_state', payload);
    if (result) {
      setStorageStatus(true, 'saved');
      setSaveIndicator('saved ' + new Date().toLocaleTimeString());
    } else {
      setStorageStatus(false, 'save failed');
      setSaveIndicator('save failed');
    }
  } catch (e) {
    setStorageStatus(false, 'storage error');
    setSaveIndicator('error');
    console.error('Storage error:', e);
  }
}

export async function loadState() {
  setStorageStatus(true, 'loading...');
  try {
    const result = await storage.get('kanban_state');
    if (result && result.value) {
      const parsed = JSON.parse(result.value);
      state = { ...defaultState(), ...parsed, activeSprint: ACTIVE_ID };
      setStorageStatus(true, 'loaded');
      return { ok: true, loaded: true };
    } else {
      state = defaultState();
      setStorageStatus(true, 'ready — no data yet');
      return { ok: true, loaded: false };
    }
  } catch (e) {
    state = defaultState();
    setStorageStatus(false, 'could not load data');
    console.error('Load error:', e);
    return { ok: false };
  }
}

let saveTimer = null;
export function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(saveState, 800);
}

export async function exportJSON() {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    tickets: state.tickets,
    recurrenceTemplates: state.recurrenceTemplates,
    recurrenceOverrides: state.recurrenceOverrides,
    epics: state.epics,
    activeSprint: state.activeSprint,
  };
  const json = JSON.stringify(data, null, 2);
  const filename = `planner_backup_${new Date().toISOString().slice(0, 10)}.json`;

  if ('showSaveFilePicker' in window) {
    try {
      const fh = await window.showSaveFilePicker({
        suggestedName: filename,
        startIn: 'documents',
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      });
      const w = await fh.createWritable();
      await w.write(json);
      await w.close();
    } catch { /* user cancelled */ }
    return;
  }

  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function importJSON(e) {
  return new Promise((resolve, reject) => {
    const file = e.target.files[0];
    if (!file) { resolve(false); return; }
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!data.tickets || !data.epics) throw new Error('Invalid format');
        state.tickets = data.tickets || [];
        state.recurrenceTemplates = data.recurrenceTemplates || [];
        state.recurrenceOverrides = data.recurrenceOverrides || {};
        state.epics = data.epics || [];
        if (data.activeSprint) state.activeSprint = data.activeSprint;
        await saveState();
        resolve(true);
      } catch (err) {
        console.error(err);
        reject(err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });
}
