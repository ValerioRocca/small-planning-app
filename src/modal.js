import { state, scheduleSave, uid } from './store.js';
import { getSprint, CY, CW, weekBounds, fmtDate, absWeek } from './sprints.js';
import { COLORS, COLOR_GROUPS } from './constants.js';
import { blSprintId } from './backlog.js';

let editingTicketId = null;
let editingEpicId = null;
let recurOn = false;
let selColor = COLORS[13];
let _onTicketSaved = null;
let _onEpicSaved = null;

export function setOnTicketSaved(fn) { _onTicketSaved = fn; }
export function setOnEpicSaved(fn) { _onEpicSaved = fn; }

export function closeModals() {
  document.querySelectorAll('.modal-bg').forEach(m => m.classList.remove('open'));
  document.querySelectorAll('.search-dropdown').forEach(d => d.classList.remove('open'));
  editingTicketId = null;
  editingEpicId = null;
  recurOn = false;
}

export function toggleRecur() {
  recurOn = !recurOn;
  document.getElementById('recur-track').classList.toggle('on', recurOn);
  document.getElementById('recur-opts').classList.toggle('hidden', !recurOn);
  document.getElementById('t-sprint-row').style.display = recurOn ? 'none' : '';
  document.getElementById('t-status-row').style.display = recurOn ? 'none' : '';
}

export function onIvChange() {
  document.getElementById('custom-row').classList.toggle('hidden',
    document.getElementById('t-recur-iv').value !== 'custom');
}

export function updateWeekHints() {
  [['e-start', 'e-start-year', 'e-start-hint'], ['e-end', 'e-end-year', 'e-end-hint']].forEach(([wId, yId, hId]) => {
    const w = parseInt(document.getElementById(wId).value);
    const y = parseInt(document.getElementById(yId).value);
    if (w >= 1 && w <= 52 && y >= 2020) {
      const b = weekBounds(y, w);
      document.getElementById(hId).textContent = `${fmtDate(b.start)} → ${fmtDate(b.end)}`;
    } else {
      document.getElementById(hId).textContent = '';
    }
  });
}

export function openTicketModal(id, defaultStatus) {
  editingTicketId = id;
  recurOn = false;
  const t = id ? state.tickets.find(x => x.id === id) : null;
  document.getElementById('t-modal-title').textContent = t ? 'Edit ticket' : 'New ticket';
  document.getElementById('t-title').value = t ? t.title : '';
  document.getElementById('t-desc').value = t ? t.desc : '';
  document.getElementById('t-sp').value = t ? t.sp : 1;
  document.getElementById('t-status').value = t ? t.status : (defaultStatus || 'todo');
  const spId = t ? t.sprintId : (blSprintId || state.activeSprint);
  const spObj = getSprint(spId);
  document.getElementById('t-sprint-inp').value = spObj ? spObj.name : '';
  document.getElementById('t-sprint-val').value = spId || '';
  const epObj = t ? state.epics.find(e => e.id === t.epicId) : null;
  document.getElementById('t-epic-inp').value = epObj ? epObj.name : '';
  document.getElementById('t-epic-val').value = epObj ? epObj.id : '';
  document.getElementById('recur-track').classList.remove('on');
  document.getElementById('recur-opts').classList.add('hidden');
  document.getElementById('t-sprint-row').style.display = '';
  document.getElementById('t-status-row').style.display = '';
  document.getElementById('del-t-btn').style.display = t ? '' : 'none';
  document.getElementById('ticket-modal').classList.add('open');
  setTimeout(() => document.getElementById('t-title').focus(), 50);
}

export function openRecurModal(templateId) {
  editingTicketId = '__r__' + templateId;
  const tmpl = state.recurrenceTemplates.find(r => r.id === templateId);
  if (!tmpl) return;
  recurOn = true;
  document.getElementById('t-modal-title').textContent = 'Edit recurring ticket';
  document.getElementById('t-title').value = tmpl.title;
  document.getElementById('t-desc').value = tmpl.desc || '';
  document.getElementById('t-sp').value = tmpl.sp;
  const epObj = state.epics.find(e => e.id === tmpl.epicId);
  document.getElementById('t-epic-inp').value = epObj ? epObj.name : '';
  document.getElementById('t-epic-val').value = epObj ? epObj.id : '';
  document.getElementById('t-sprint-row').style.display = 'none';
  document.getElementById('t-status-row').style.display = 'none';
  document.getElementById('recur-track').classList.add('on');
  document.getElementById('recur-opts').classList.remove('hidden');
  const known = ['1', '2', '4', '13', '52'];
  const iv = String(tmpl.intervalWeeks);
  if (known.includes(iv)) {
    document.getElementById('t-recur-iv').value = iv;
    document.getElementById('custom-row').classList.add('hidden');
  } else {
    document.getElementById('t-recur-iv').value = 'custom';
    document.getElementById('t-recur-x').value = tmpl.intervalWeeks;
    document.getElementById('custom-row').classList.remove('hidden');
  }
  const ss = getSprint(tmpl.startSprintId);
  document.getElementById('t-rs-inp').value = ss ? ss.name : '';
  document.getElementById('t-rs-val').value = tmpl.startSprintId || '';
  const es = tmpl.endSprintId ? getSprint(tmpl.endSprintId) : null;
  document.getElementById('t-re-inp').value = es ? es.name : '';
  document.getElementById('t-re-val').value = tmpl.endSprintId || '';
  document.getElementById('del-t-btn').style.display = '';
  document.getElementById('ticket-modal').classList.add('open');
  setTimeout(() => document.getElementById('t-title').focus(), 50);
}

export function saveTicket() {
  const title = document.getElementById('t-title').value.trim();
  if (!title) return;
  if (recurOn) {
    let iv = parseInt(document.getElementById('t-recur-iv').value);
    if (isNaN(iv) || document.getElementById('t-recur-iv').value === 'custom')
      iv = parseInt(document.getElementById('t-recur-x').value) || 1;
    const data = {
      title,
      desc: document.getElementById('t-desc').value.trim(),
      sp: parseFloat(document.getElementById('t-sp').value) || 1,
      epicId: document.getElementById('t-epic-val').value || null,
      intervalWeeks: iv,
      startSprintId: document.getElementById('t-rs-val').value || state.activeSprint,
      endSprintId: document.getElementById('t-re-val').value || null,
    };
    if (editingTicketId && editingTicketId.startsWith('__r__')) {
      Object.assign(state.recurrenceTemplates.find(r => r.id === editingTicketId.replace('__r__', '')), data);
    } else {
      state.recurrenceTemplates.push({ id: uid(), ...data });
    }
  } else {
    const data = {
      title,
      desc: document.getElementById('t-desc').value.trim(),
      sp: parseFloat(document.getElementById('t-sp').value) || 1,
      status: document.getElementById('t-status').value,
      sprintId: document.getElementById('t-sprint-val').value || state.activeSprint,
      epicId: document.getElementById('t-epic-val').value || null,
    };
    if (editingTicketId && !editingTicketId.startsWith('__r__'))
      Object.assign(state.tickets.find(x => x.id === editingTicketId), data);
    else
      state.tickets.push({ id: uid(), ...data });
  }
  closeModals();
  scheduleSave();
  _onTicketSaved?.();
}

export function deleteTicket() {
  if (editingTicketId && editingTicketId.startsWith('__r__')) {
    const tid = editingTicketId.replace('__r__', '');
    state.recurrenceTemplates = state.recurrenceTemplates.filter(r => r.id !== tid);
    Object.keys(state.recurrenceOverrides).forEach(k => {
      if (k.startsWith(tid + '_')) delete state.recurrenceOverrides[k];
    });
  } else {
    state.tickets = state.tickets.filter(t => t.id !== editingTicketId);
  }
  closeModals();
  scheduleSave();
  _onTicketSaved?.();
}

export function openEpicModal(id) {
  editingEpicId = id || null;
  const ep = id ? state.epics.find(e => e.id === id) : null;
  document.getElementById('e-modal-title').textContent = ep ? 'Edit epic' : 'New epic';
  document.getElementById('e-name').value = ep ? ep.name : '';
  document.getElementById('e-start').value = ep ? ep.startWeek : CW;
  document.getElementById('e-start-year').value = ep ? ep.startYear : CY;
  document.getElementById('e-end').value = ep ? ep.endWeek : CW + 1;
  document.getElementById('e-end-year').value = ep ? ep.endYear : CY;
  selColor = ep ? ep.color : COLORS[13];
  document.getElementById('color-swatches').innerHTML = COLOR_GROUPS.map(grp =>
    `<div class="color-group">${grp.map(c =>
      `<div class="color-swatch${c === selColor ? ' sel' : ''}" style="background:${c}" data-color="${c}"></div>`
    ).join('')}</div>`
  ).join('');
  document.getElementById('del-e-btn').style.display = ep ? '' : 'none';
  document.getElementById('epic-modal').classList.add('open');
  updateWeekHints();
  setTimeout(() => document.getElementById('e-name').focus(), 50);
}

export function pickColor(c, el) {
  selColor = c;
  document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('sel'));
  el.classList.add('sel');
}

export function saveEpic() {
  const name = document.getElementById('e-name').value.trim();
  if (!name) return;
  const sw = parseInt(document.getElementById('e-start').value) || CW;
  const sy = parseInt(document.getElementById('e-start-year').value) || CY;
  const ew = parseInt(document.getElementById('e-end').value) || CW + 1;
  const ey = parseInt(document.getElementById('e-end-year').value) || CY;
  const validEnd = absWeek(ey, ew) >= absWeek(sy, sw);
  const data = {
    name,
    startWeek: sw, startYear: sy,
    endWeek: validEnd ? ew : sw,
    endYear: validEnd ? ey : sy,
    color: selColor,
  };
  if (editingEpicId) Object.assign(state.epics.find(e => e.id === editingEpicId), data);
  else state.epics.push({ id: uid(), ...data });
  closeModals();
  scheduleSave();
  _onEpicSaved?.();
}

export function deleteEpic() {
  state.epics = state.epics.filter(e => e.id !== editingEpicId);
  state.tickets.forEach(t => { if (t.epicId === editingEpicId) t.epicId = null; });
  closeModals();
  scheduleSave();
  _onEpicSaved?.();
}
