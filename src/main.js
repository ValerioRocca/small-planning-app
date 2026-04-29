import './styles/base.css';
import './styles/layout.css';
import './styles/board.css';
import './styles/backlog.css';
import './styles/timeline.css';
import './styles/modal.css';
import './styles/statistics.css';

import { loadState, exportJSON, importJSON, state } from './store.js';
import { toast } from './toast.js';
import { renderBoard, toggleGroup, setOnCardClick, setOnAfterDrop } from './board.js';
import { renderBacklog, renderSprintList, renderBlTickets, blSprintId, setBlSprintId } from './backlog.js';
import { renderTimeline } from './timeline.js';
import { renderStatistics } from './statistics.js';
import { openDD, filterDD } from './dropdown.js';
import {
  closeModals, toggleRecur, onIvChange, updateWeekHints,
  openTicketModal, openRecurModal, saveTicket, deleteTicket,
  openEpicModal, saveEpic, deleteEpic, pickColor,
  setOnTicketSaved, setOnEpicSaved,
} from './modal.js';

// ── Cross-module wiring ──────────────────────────────────────────────────────

setOnCardClick(t => {
  t.isRecurring ? openRecurModal(t.templateId) : openTicketModal(t.id);
});

setOnAfterDrop(() => {
  renderBlTickets();
  renderSprintList();
});

setOnTicketSaved(() => {
  renderBoard();
  renderBlTickets();
  renderSprintList();
});

setOnEpicSaved(() => {
  renderBoard();
  renderTimeline();
});

// ── Tab management ───────────────────────────────────────────────────────────

function showTab(tab) {
  ['kanban', 'backlog', 'timeline', 'statistics'].forEach(x => {
    document.getElementById('tab-' + x).classList.toggle('hidden', x !== tab);
    document.getElementById('nav-' + x).classList.toggle('active', x === tab);
  });
  if (tab === 'kanban') renderBoard();
  if (tab === 'backlog') {
    if (!blSprintId) setBlSprintId(state.activeSprint);
    renderBacklog();
  }
  if (tab === 'timeline') renderTimeline();
  if (tab === 'statistics') renderStatistics();
}

// ── Static event listeners ───────────────────────────────────────────────────

document.getElementById('nav-kanban').addEventListener('click', () => showTab('kanban'));
document.getElementById('nav-backlog').addEventListener('click', () => showTab('backlog'));
document.getElementById('nav-timeline').addEventListener('click', () => showTab('timeline'));
document.getElementById('nav-statistics').addEventListener('click', () => showTab('statistics'));

document.getElementById('export-btn').addEventListener('click', async () => { await exportJSON(); toast('JSON exported ✓'); });
document.getElementById('import-input').addEventListener('change', async e => {
  try {
    await importJSON(e);
    renderBoard(); renderSprintList(); renderTimeline();
    toast('Data imported ✓');
  } catch {
    toast('Import failed: invalid file');
  }
});

document.getElementById('group-btn').addEventListener('click', toggleGroup);
document.querySelectorAll('[data-action="add-ticket"]').forEach(btn =>
  btn.addEventListener('click', () => openTicketModal(null, 'todo'))
);
document.querySelectorAll('[data-action="add-epic"]').forEach(btn =>
  btn.addEventListener('click', () => openEpicModal(null))
);

document.getElementById('bl-search').addEventListener('input', renderSprintList);

// Ticket modal
document.getElementById('t-sprint-inp').addEventListener('input', () => filterDD('sprint'));
document.getElementById('t-sprint-inp').addEventListener('focus', () => openDD('sprint'));
document.getElementById('t-epic-inp').addEventListener('input', () => filterDD('epic'));
document.getElementById('t-epic-inp').addEventListener('focus', () => openDD('epic'));
document.getElementById('t-rs-inp').addEventListener('input', () => filterDD('rs'));
document.getElementById('t-rs-inp').addEventListener('focus', () => openDD('rs'));
document.getElementById('t-re-inp').addEventListener('input', () => filterDD('re'));
document.getElementById('t-re-inp').addEventListener('focus', () => openDD('re'));
document.getElementById('recur-toggle').addEventListener('click', toggleRecur);
document.getElementById('t-recur-iv').addEventListener('change', onIvChange);
document.getElementById('del-t-btn').addEventListener('click', deleteTicket);
document.getElementById('cancel-ticket-btn').addEventListener('click', closeModals);
document.getElementById('save-ticket-btn').addEventListener('click', saveTicket);

// Epic modal
document.getElementById('e-start').addEventListener('input', updateWeekHints);
document.getElementById('e-start-year').addEventListener('input', updateWeekHints);
document.getElementById('e-end').addEventListener('input', updateWeekHints);
document.getElementById('e-end-year').addEventListener('input', updateWeekHints);
document.getElementById('color-swatches').addEventListener('click', e => {
  const swatch = e.target.closest('.color-swatch');
  if (swatch) pickColor(swatch.dataset.color, swatch);
});
document.getElementById('del-e-btn').addEventListener('click', deleteEpic);
document.getElementById('cancel-epic-btn').addEventListener('click', closeModals);
document.getElementById('save-epic-btn').addEventListener('click', saveEpic);

// Timeline epic edit (event delegation on dynamically built table)
document.getElementById('tl-table').addEventListener('click', e => {
  const lnk = e.target.closest('.edit-lnk');
  if (lnk) openEpicModal(lnk.dataset.epicId);
});

// Close dropdowns on outside click
document.addEventListener('click', e => {
  if (!e.target.closest('.search-select'))
    document.querySelectorAll('.search-dropdown').forEach(d => d.classList.remove('open'));
});

// Close modals on backdrop click
document.querySelectorAll('.modal-bg').forEach(m =>
  m.addEventListener('click', e => { if (e.target === m) closeModals(); })
);

// ── Theme ────────────────────────────────────────────────────────────────────

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.getElementById('theme-btn').textContent = theme === 'light' ? '☾' : '☀︎';
}

(function initTheme() {
  applyTheme(localStorage.getItem('theme') || 'dark');
})();

document.getElementById('theme-btn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem('theme', next);
  applyTheme(next);
});

// ── Init ─────────────────────────────────────────────────────────────────────

async function init() {
  const result = await loadState();
  if (result.loaded) toast('Data loaded ✓');
  renderBoard();
}

init();
