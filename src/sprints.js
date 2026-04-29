import { MONTHS, WDAYS } from './constants.js';

export function currentISOWeek() {
  const d = new Date();
  const dayOfWeek = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - dayOfWeek); // move to Thursday of current week
  const year = d.getFullYear();
  const jan4 = new Date(year, 0, 4); // Jan 4 is always in ISO week 1
  const jan4Day = jan4.getDay() || 7;
  const week1Monday = new Date(year, 0, 4 - jan4Day + 1); // Monday of week 1
  return { year, week: Math.floor((d - week1Monday) / (7 * 86400000)) + 1 };
}

export function weekBounds(year, week) {
  const jan4 = new Date(year, 0, 4);
  const dow = jan4.getDay() || 7;
  const start = new Date(jan4);
  start.setDate(jan4.getDate() - dow + 1 + (week - 1) * 7);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start, end };
}

export function fmtDate(d) {
  return `${WDAYS[d.getDay() === 0 ? 6 : d.getDay() - 1]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function sprintId(y, w) { return `sp_${y}_${String(w).padStart(2, '0')}`; }
export function sprintName(y, w) { return `Sprint ${String(y).slice(2)}.${String(w).padStart(2, '0')}`; }

export function allSprints() {
  const { year: cy } = currentISOWeek();
  const list = [];
  for (let y = cy - 1; y <= cy + 2; y++)
    for (let w = 1; w <= 52; w++)
      list.push({ id: sprintId(y, w), name: sprintName(y, w), year: y, week: w });
  return list;
}

export const SPRINTS = allSprints();
export function getSprint(id) { return SPRINTS.find(s => s.id === id); }
export const { year: CY, week: CW } = currentISOWeek();
export const ACTIVE_ID = sprintId(CY, CW);
export function absWeek(y, w) { return y * 53 + w; }
export function sprintAbsWeek(sid) { const s = getSprint(sid); return s ? absWeek(s.year, s.week) : 0; }

export function recurLabel(w) {
  if (w === 1) return 'weekly';
  if (w === 2) return '2wks';
  if (w === 4) return 'monthly';
  if (w === 13) return 'quarterly';
  if (w === 52) return 'yearly';
  return `${w}wks`;
}
