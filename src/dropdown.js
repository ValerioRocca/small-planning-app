import { state } from './store.js';
import { SPRINTS } from './sprints.js';

const DD_MAP = {
  sprint: ['t-sprint-inp', 't-sprint-val', 'sprint-dd'],
  epic:   ['t-epic-inp',   't-epic-val',   'epic-dd'],
  rs:     ['t-rs-inp',     't-rs-val',     'rs-dd'],
  re:     ['t-re-inp',     't-re-val',     're-dd'],
};

export function openDD(type) {
  filterDD(type);
  document.getElementById(DD_MAP[type][2]).classList.add('open');
}

export function filterDD(type) {
  const [inpId, valId, ddId] = DD_MAP[type];
  const q = document.getElementById(inpId).value.toLowerCase();
  const dd = document.getElementById(ddId);
  dd.innerHTML = '';

  if (type === 'epic') {
    const none = document.createElement('div');
    none.className = 'sd-item';
    none.textContent = '— no epic —';
    none.onclick = () => {
      document.getElementById(inpId).value = '';
      document.getElementById(valId).value = '';
      dd.classList.remove('open');
    };
    dd.appendChild(none);
    state.epics.filter(e => !q || e.name.toLowerCase().includes(q)).forEach(e => {
      const d = document.createElement('div');
      d.className = 'sd-item';
      d.innerHTML = `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${e.color};margin-right:6px;vertical-align:middle"></span>${e.name}`;
      d.onclick = () => {
        document.getElementById(inpId).value = e.name;
        document.getElementById(valId).value = e.id;
        dd.classList.remove('open');
      };
      dd.appendChild(d);
    });
  } else {
    if (type === 're') {
      const none = document.createElement('div');
      none.className = 'sd-item';
      none.textContent = 'No end (indefinite)';
      none.onclick = () => {
        document.getElementById(inpId).value = '';
        document.getElementById(valId).value = '';
        dd.classList.remove('open');
      };
      dd.appendChild(none);
    }
    SPRINTS.filter(s => !q || s.name.toLowerCase().includes(q) || String(s.week).includes(q))
      .slice(0, 30)
      .forEach(s => {
        const d = document.createElement('div');
        d.className = 'sd-item';
        d.textContent = s.name;
        d.onclick = () => {
          document.getElementById(inpId).value = s.name;
          document.getElementById(valId).value = s.id;
          dd.classList.remove('open');
        };
        dd.appendChild(d);
      });
  }
  dd.classList.add('open');
}
