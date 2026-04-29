import { state, scheduleSave } from './store.js';
import { getSprint } from './sprints.js';
import { ticketsForSprint } from './recurrence.js';

let groupByEpic = false;
let dragSrcId = null;
let dragStarted = false;
let _onCardClick = null;
let _onAfterDrop = null;

export function setOnCardClick(fn) { _onCardClick = fn; }
export function setOnAfterDrop(fn) { _onAfterDrop = fn; }

export function toggleGroup() {
  groupByEpic = !groupByEpic;
  document.getElementById('group-btn').classList.toggle('active', groupByEpic);
  renderBoard();
}

export function renderBoard() {
  const sp = getSprint(state.activeSprint);
  document.getElementById('board-sprint-lbl').textContent = sp ? sp.name : '—';
  const body = document.getElementById('board-body');
  body.innerHTML = '';
  const statuses = ['todo', 'inprog', 'done', 'canceled'];
  const spTickets = ticketsForSprint(state.activeSprint);

  const mkSwimlane = (ep, tickets) => {
    const lane = document.createElement('div');
    lane.className = 'swimlane';
    const hdr = document.createElement('div');
    hdr.className = 'swimlane-hdr';
    hdr.style.background = ep ? ep.color : '#333';
    hdr.textContent = ep ? ep.name : 'No epic';
    lane.appendChild(hdr);
    const grid = document.createElement('div');
    grid.className = 'swimlane-grid';
    statuses.forEach(st => {
      const col = document.createElement('div');
      col.className = 'swim-col';
      col.dataset.status = st;
      tickets.filter(t => t.status === st).forEach(t => col.appendChild(makeCard(t)));
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', e => { if (!col.contains(e.relatedTarget)) col.classList.remove('drag-over'); });
      col.addEventListener('drop', e => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (dragSrcId) {
          const t = spTickets.find(x => x.id === dragSrcId);
          if (t) {
            if (t.isRecurring) state.recurrenceOverrides[t.id] = col.dataset.status;
            else { const rt = state.tickets.find(x => x.id === dragSrcId); if (rt) rt.status = col.dataset.status; }
            scheduleSave();
            renderBoard();
            _onAfterDrop?.();
          }
        }
      });
      grid.appendChild(col);
    });
    lane.appendChild(grid);
    body.appendChild(lane);
  };

  if (groupByEpic) {
    const withEpic = state.epics.filter(ep => spTickets.some(t => t.epicId === ep.id));
    const noEpic = spTickets.filter(t => !t.epicId);
    withEpic.forEach(ep => mkSwimlane(ep, spTickets.filter(t => t.epicId === ep.id)));
    if (noEpic.length) mkSwimlane(null, noEpic);
    if (!spTickets.length) body.innerHTML = '<p style="font-size:12px;color:var(--text3);padding:12px">No tickets in this sprint.</p>';
  } else {
    mkSwimlane(null, spTickets);
    const hdr = body.querySelector('.swimlane-hdr');
    if (hdr) hdr.style.display = 'none';
    const lane = body.querySelector('.swimlane');
    if (lane) lane.style.border = 'none';
  }
}

function makeCard(t) {
  const epic = state.epics.find(e => e.id === t.epicId);
  const d = document.createElement('div');
  d.className = 'ticket-card' + (t.isRecurring ? ' recurrent' : '');
  d.draggable = true;
  d.innerHTML = `<div class="t-title">${t.title}</div>
  <div class="t-meta">
    ${(!groupByEpic && epic) ? `<span class="epic-pill" style="background:${epic.color}">${epic.name}</span>` : ''}
    <span class="sp-badge">${t.sp}sp</span>
    ${t.isRecurring ? `<span class="recur-badge">↻ ${t.intervalLabel}</span>` : ''}
  </div>`;
  d.addEventListener('mousedown', () => { dragStarted = false; });
  d.addEventListener('dragstart', () => { dragSrcId = t.id; dragStarted = true; d.classList.add('dragging'); });
  d.addEventListener('dragend', () => { dragSrcId = null; d.classList.remove('dragging'); });
  d.addEventListener('click', () => {
    if (!dragStarted) _onCardClick?.(t);
    dragStarted = false;
  });
  return d;
}
