import { state } from './store.js';
import { SPRINTS, sprintAbsWeek, ACTIVE_ID } from './sprints.js';
import { ticketsForSprint } from './recurrence.js';

function computeSprintStats() {
  const results = [];
  for (const sprint of SPRINTS) {
    const tickets = ticketsForSprint(sprint.id);
    if (!tickets.length) continue;
    const spDone = tickets.filter(t => t.status === 'done').reduce((s, t) => s + (t.sp || 0), 0);
    const spCanceled = tickets.filter(t => t.status === 'canceled').reduce((s, t) => s + (t.sp || 0), 0);
    results.push({
      id: sprint.id,
      name: sprint.name,
      absWeek: sprintAbsWeek(sprint.id),
      spDone,
      spCanceled,
      isActive: sprint.id === ACTIVE_ID,
    });
  }
  results.sort((a, b) => a.absWeek - b.absWeek);
  return results;
}

function computeSummary(stats) {
  const past = stats.filter(s => !s.isActive && s.spDone > 0);

  if (past.length === 0) {
    return {
      avgVelocity: null, activePlanned: null, biasRatio: null,
      biasLabel: 'Not enough data yet', biasClass: 'neutral',
      trend: null, trendDir: 'stable',
      chartSprints: stats.slice(-10),
    };
  }

  const totalDone = past.reduce((s, x) => s + x.spDone, 0);
  const avgVelocity = totalDone / past.length;

  const activeTickets = ticketsForSprint(ACTIVE_ID);
  const activePlanned = activeTickets
    .filter(t => t.status !== 'canceled')
    .reduce((s, t) => s + (t.sp || 0), 0);

  const biasRatio = activePlanned / avgVelocity;
  let biasLabel, biasClass;
  if (biasRatio > 1.4) {
    biasLabel = "You're over-committing this sprint";
    biasClass = 'warn';
  } else if (biasRatio < 0.7) {
    biasLabel = "You're taking it easy this sprint";
    biasClass = 'info';
  } else {
    biasLabel = 'On track with your usual pace';
    biasClass = 'good';
  }

  let trend = null, trendDir = 'stable';
  if (past.length >= 6) {
    const recent = past.slice(-3).reduce((s, x) => s + x.spDone, 0) / 3;
    const older = past.slice(-6, -3).reduce((s, x) => s + x.spDone, 0) / 3;
    const delta = recent - older;
    if (Math.abs(delta) >= 0.5) {
      trend = { recent: +recent.toFixed(1), older: +older.toFixed(1), delta: +delta.toFixed(1) };
      trendDir = delta > 0 ? 'up' : 'down';
    }
  }

  const chartSprints = stats.filter(s => !s.isActive && s.spDone > 0).slice(-10);

  return { avgVelocity, activePlanned, biasRatio, biasLabel, biasClass, trend, trendDir, chartSprints };
}

function renderSummaryCard({ avgVelocity, activePlanned, biasLabel, biasClass }) {
  if (avgVelocity === null) {
    return `<div class="stat-section">
      <div class="stat-card summary-card">
        <div class="summary-number summary-neutral">—</div>
        <div class="summary-label">avg SP / sprint</div>
        <div class="summary-bias summary-neutral">${biasLabel}</div>
      </div>
    </div>`;
  }
  const vel = Number.isInteger(avgVelocity) ? avgVelocity : avgVelocity.toFixed(1);
  const planned = activePlanned !== null ? activePlanned : '—';
  return `<div class="stat-section">
    <div class="stat-card summary-card">
      <div style="display:flex;gap:32px;align-items:flex-start">
        <div>
          <div class="summary-number summary-${biasClass}">${vel}</div>
          <div class="summary-label">avg SP / sprint (velocity)</div>
        </div>
        <div>
          <div class="summary-number summary-neutral">${planned}</div>
          <div class="summary-label">SP planned this sprint</div>
        </div>
      </div>
      <div class="summary-bias summary-${biasClass}">${biasLabel}</div>
    </div>
  </div>`;
}

function renderVelocityChart(chartSprints, avgVelocity) {
  if (!chartSprints.length) return '';
  const maxDone = Math.max(...chartSprints.map(s => s.spDone), 1);
  const avgPct = Math.round((avgVelocity / maxDone) * 100);

  const bars = chartSprints.map(s => {
    const h = Math.round((s.spDone / maxDone) * 100);
    const label = s.name.replace('Sprint ', '');
    return `<div class="vc-col">
      <div class="vc-bar-wrap">
        <div class="vc-bar" style="height:${h}%" title="${s.spDone} SP done"></div>
      </div>
      <div class="vc-label">${label}</div>
    </div>`;
  }).join('');

  return `<div class="stat-section">
    <div class="stat-section-title">Velocity — last ${chartSprints.length} sprint${chartSprints.length === 1 ? '' : 's'}</div>
    <div class="stat-card">
      <div class="vc-legend">
        <span class="vc-legend-done"></span> SP burned &nbsp;
        <span class="vc-legend-avg"></span> avg velocity
      </div>
      <div class="vc-chart-wrap">
        <div class="vc-chart">
          <div class="vc-avg-line" style="bottom:${avgPct}%" title="avg ${avgVelocity.toFixed(1)} SP/sprint"></div>
          ${bars}
        </div>
      </div>
    </div>
  </div>`;
}

function renderTrendNote({ trend, trendDir, avgVelocity }) {
  if (!trend) return '';
  const arrow = trendDir === 'up' ? '↑' : '↓';
  const cls = trendDir === 'up' ? 'good' : 'warn';
  const desc = trendDir === 'up' ? 'increasing' : 'decreasing';
  return `<div class="stat-section">
    <div class="stat-card trend-card">
      <span class="trend-arrow trend-${cls}">${arrow}</span>
      Your velocity is <strong>${desc}</strong> — last 3 sprints avg
      <strong>${trend.recent} SP</strong> vs <strong>${trend.older} SP</strong> before that.
    </div>
  </div>`;
}

function renderSprintTable(stats) {
  if (!stats.length) return '';
  const rows = [...stats].reverse().map(s => {
    const doneFmt = s.spDone % 1 === 0 ? s.spDone : s.spDone.toFixed(1);
    const cancelFmt = s.spCanceled % 1 === 0 ? s.spCanceled : s.spCanceled.toFixed(1);
    const activeCls = s.isActive ? ' st-row-active' : '';
    return `<tr class="st-row${activeCls}">
      <td class="st-name">${s.name}${s.isActive ? ' <span class="active-badge">active</span>' : ''}</td>
      <td class="st-num">${doneFmt}</td>
      <td class="st-num">${cancelFmt || '—'}</td>
    </tr>`;
  }).join('');

  return `<div class="stat-section">
    <div class="stat-section-title">Per-sprint breakdown</div>
    <div class="stat-card stat-card-flush">
      <table class="st-table">
        <thead>
          <tr>
            <th class="st-th st-name-th">Sprint</th>
            <th class="st-th st-num-th">SP burned</th>
            <th class="st-th st-num-th">SP canceled</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>`;
}

export function renderStatistics() {
  const container = document.getElementById('tab-statistics');
  const stats = computeSprintStats();
  const summary = computeSummary(stats);

  container.innerHTML =
    renderSummaryCard(summary) +
    renderVelocityChart(summary.chartSprints, summary.avgVelocity || 0) +
    renderTrendNote(summary) +
    renderSprintTable(stats);
}
