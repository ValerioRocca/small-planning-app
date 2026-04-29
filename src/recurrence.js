import { getSprint, absWeek, sprintAbsWeek, recurLabel } from './sprints.js';
import { state } from './store.js';

export function getRecurringForSprint(sid) {
  const s = getSprint(sid);
  if (!s) return [];
  const sAbs = absWeek(s.year, s.week);
  return state.recurrenceTemplates.flatMap(tmpl => {
    const startAbs = sprintAbsWeek(tmpl.startSprintId);
    const endAbs = tmpl.endSprintId ? sprintAbsWeek(tmpl.endSprintId) : Infinity;
    if (sAbs < startAbs || sAbs > endAbs) return [];
    if ((sAbs - startAbs) % tmpl.intervalWeeks !== 0) return [];
    const key = `${tmpl.id}_${sid}`;
    const status = state.recurrenceOverrides[key] || 'todo';
    return [{
      id: key, title: tmpl.title, desc: tmpl.desc, sp: tmpl.sp,
      epicId: tmpl.epicId, status, sprintId: sid,
      isRecurring: true, templateId: tmpl.id,
      intervalLabel: recurLabel(tmpl.intervalWeeks),
    }];
  });
}

export function ticketsForSprint(sid) {
  return [
    ...state.tickets.filter(t => t.sprintId === sid),
    ...getRecurringForSprint(sid),
  ];
}
