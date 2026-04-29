import { state } from './store.js';
import { CY, CW, absWeek } from './sprints.js';

export function renderTimeline() {
  if (!state.epics.length) {
    document.getElementById('tl-table').innerHTML = '<tr><td style="padding:12px;font-size:12px;color:var(--text3)">No epics yet.</td></tr>';
    document.getElementById('tl-legend').innerHTML = '';
    return;
  }
  const absNow = absWeek(CY, CW);
  let minAbs = Infinity, maxAbs = -Infinity;
  state.epics.forEach(ep => {
    minAbs = Math.min(minAbs, absWeek(ep.startYear, ep.startWeek));
    maxAbs = Math.max(maxAbs, absWeek(ep.endYear, ep.endWeek));
  });
  const cols = [];
  for (let y = 2020; y <= 2040; y++)
    for (let w = 1; w <= 52; w++) {
      const a = absWeek(y, w);
      if (a >= minAbs && a <= maxAbs) cols.push({ year: y, week: w, abs: a });
    }
  const table = document.getElementById('tl-table');
  table.innerHTML = '';
  const head = document.createElement('tr');
  head.innerHTML = `<th style="min-width:170px"></th>` + cols.map(c => {
    const isCur = c.abs === absNow;
    const lbl = c.week === 1
      ? `<span style="display:block;font-size:8px;opacity:.6">${c.year}</span>W${c.week}`
      : `W${c.week}`;
    return `<th class="tl-week-hdr${isCur ? ' tl-cur' : ''}"${isCur ? ' style="color:var(--blue);font-weight:600"' : ''}>${lbl}</th>`;
  }).join('');
  table.appendChild(head);
  state.epics.forEach(ep => {
    const ts = state.tickets.filter(t => t.epicId === ep.id);
    const totalSp = ts.reduce((a, t) => a + t.sp, 0);
    const doneSp = ts.filter(t => t.status === 'done').reduce((a, t) => a + t.sp, 0);
    const spPct = totalSp ? Math.round(doneSp / totalSp * 100) : 0;
    const epStart = absWeek(ep.startYear, ep.startWeek);
    const epEnd = absWeek(ep.endYear, ep.endWeek);
    const totalWks = epEnd - epStart + 1;
    const elapsedWks = Math.max(0, Math.min(absNow - epStart + 1, totalWks));
    const wkPct = Math.round(elapsedWks / totalWks * 100);
    let lagLabel, lagClass;
    if (absNow < epStart) { lagLabel = 'not started'; lagClass = 'lag-ok'; }
    else if (absNow > epEnd) { lagLabel = spPct === 100 ? 'complete' : 'overdue'; lagClass = spPct === 100 ? 'lag-ok' : 'lag-late'; }
    else { const d = spPct - wkPct; lagLabel = d >= 0 ? 'on track' : d >= -20 ? 'slight lag' : 'lagging'; lagClass = d >= 0 ? 'lag-ok' : d >= -20 ? 'lag-warn' : 'lag-late'; }
    const tr = document.createElement('tr');
    let cells = `<td class="tl-row-label">
      <div style="display:flex;align-items:center;gap:3px">
        <span>${ep.name}</span>
        <span class="edit-lnk" data-epic-id="${ep.id}">✎</span>
        <span class="lag-chip ${lagClass}">${lagLabel}</span>
      </div>
      <div class="prog-row"><div class="prog-bar"><div class="prog-fill-sp" style="width:${spPct}%"></div></div><span class="prog-lbl">${spPct}% SP</span></div>
      <div class="prog-row"><div class="prog-bar"><div class="prog-fill-wk" style="width:${wkPct}%"></div></div><span class="prog-lbl">${wkPct}% wks</span></div>
    </td>`;
    cols.forEach(c => {
      const inR = c.abs >= epStart && c.abs <= epEnd;
      const isCur = c.abs === absNow;
      if (inR) {
        let cls = 'tl-cell tl-filled';
        if (c.abs === epStart && c.abs === epEnd) cls += ' tl-solo';
        else if (c.abs === epStart) cls += ' tl-start';
        else if (c.abs === epEnd) cls += ' tl-end';
        const op = (0.25 + 0.75 * (spPct / 100)).toFixed(2);
        cells += `<td class="${cls}" style="background:${ep.color};opacity:${op}"></td>`;
      } else {
        cells += `<td class="tl-cell${isCur ? ' tl-cur' : ''}"></td>`;
      }
    });
    tr.innerHTML = cells;
    table.appendChild(tr);
  });
  document.getElementById('tl-legend').innerHTML = state.epics.map(ep =>
    `<div class="tl-legend-item"><div class="tl-legend-dot" style="background:${ep.color}"></div><span>${ep.name}</span></div>`
  ).join('');
}
