import { state } from './store.js';
import { SPRINTS, getSprint, CY, CW } from './sprints.js';
import { ticketsForSprint, getRecurringForSprint } from './recurrence.js';

export let blSprintId = null;
let _onRowClick = null;

export function setOnRowClick(fn) { _onRowClick = fn; }
export function setBlSprintId(id) { blSprintId = id; }

export function renderBacklog() {
  renderSprintList();
  renderBlTickets();
}

export function renderSprintList() {
  const q = (document.getElementById('bl-search').value || '').toLowerCase();
  const hasTix = id => state.tickets.some(t => t.sprintId === id) || getRecurringForSprint(id).length > 0;
  const shown = SPRINTS.filter(s => {
    const cur = (s.year > CY) || (s.year === CY && s.week >= CW);
    return (!q || s.name.toLowerCase().includes(q) || String(s.week).includes(q)) && (cur || hasTix(s.id));
  }).slice(0, 60);
  if (!blSprintId || !shown.find(s => s.id === blSprintId)) blSprintId = shown[0]?.id || null;
  const list = document.getElementById('sprint-list');
  list.innerHTML = '';
  shown.forEach(s => {
    const ts = ticketsForSprint(s.id);
    const sp = ts.reduce((a, t) => a + t.sp, 0);
    const d = document.createElement('div');
    d.className = 'sprint-item' + (s.id === blSprintId ? ' sel' : '');
    d.innerHTML = `<div class="sprint-item-name">${s.id === state.activeSprint ? '<span class="active-dot"></span>' : ''}${s.name}</div>
    <div class="sprint-item-meta">${ts.length} · ${sp}sp</div>`;
    d.onclick = () => { blSprintId = s.id; renderSprintList(); renderBlTickets(); };
    list.appendChild(d);
  });
}

export function renderBlTickets() {
  const sprint = getSprint(blSprintId);
  document.getElementById('bl-title').textContent = sprint ? sprint.name : '—';
  const tickets = ticketsForSprint(blSprintId);
  const totalSp = tickets.reduce((a, t) => a + t.sp, 0);
  const doneSp = tickets.filter(t => t.status === 'done').reduce((a, t) => a + t.sp, 0);
  document.getElementById('bl-stats').innerHTML =
    `<span class="stat-chip"><b>${tickets.length}</b> tickets</span>
     <span class="stat-chip"><b>${totalSp}</b> sp</span>
     <span class="stat-chip"><b>${doneSp}</b> sp done</span>`;
  const cont = document.getElementById('bl-tickets');
  cont.innerHTML = '';
  if (!tickets.length) {
    cont.innerHTML = '<p style="font-size:12px;color:var(--text3);padding:6px">No tickets in this sprint.</p>';
    return;
  }
  tickets.forEach(t => {
    const epic = state.epics.find(e => e.id === t.epicId);
    const stC = { todo: 'st-todo', inprog: 'st-inprog', done: 'st-done', canceled: 'st-canceled' }[t.status];
    const stL = { todo: 'To do', inprog: 'In progress', done: 'Done', canceled: 'Canceled' }[t.status];
    const epicTag = epic
      ? `<span class="bl-epic-tag" style="background:${epic.color}" title="${epic.name}">${epic.name}</span>`
      : `<span class="bl-epic-tag" style="background:var(--bg4);color:var(--text3)">—</span>`;
    const row = document.createElement('div');
    row.className = 'bl-row' + (t.isRecurring ? ' recurrent' : '');
    row.innerHTML = `${epicTag}
      <span class="bl-title">${t.title}${t.isRecurring ? ` <span class="recur-badge" style="vertical-align:middle">↻ ${t.intervalLabel}</span>` : ''}</span>
      <span class="bl-sp">${t.sp}sp</span>
      <span class="bl-status ${stC}">${stL}</span>`;
    row.onclick = () => _onRowClick?.(t);
    cont.appendChild(row);
  });
}
