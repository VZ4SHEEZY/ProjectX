'use strict';

const MS_DAY = 86_400_000;

function seasonBounds(season) {
  const start = season?.startsAt ? new Date(season.startsAt) : null;
  const end = season?.endsAt ? new Date(season.endsAt) : null;
  const weekLengthDays = Number(season?.weekLengthDays) > 0 ? Number(season.weekLengthDays) : 7;
  return { start, end, weekLengthDays };
}

function buildCalendarWeeks(season) {
  const { start, end, weekLengthDays } = seasonBounds(season);
  if (!start || !end || end <= start) return [];
  const weekMs = weekLengthDays * MS_DAY;
  const totalWeeks = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / weekMs));
  const now = Date.now();
  const weeks = [];
  for (let i = 0; i < totalWeeks; i += 1) {
    const weekStart = new Date(start.getTime() + i * weekMs);
    const weekEnd = new Date(Math.min(end.getTime(), weekStart.getTime() + weekMs - 1));
    let status = 'scheduled';
    if (now >= weekStart.getTime() && now <= weekEnd.getTime()) status = 'active';
    else if (now > weekEnd.getTime()) status = 'closed';
    weeks.push({
      weekIndex: i + 1,
      label: season?.weekLabels?.[i] || `Week ${i + 1}`,
      startsAt: weekStart.toISOString(),
      endsAt: weekEnd.toISOString(),
      status,
    });
  }
  return weeks;
}

function resolveCurrentWeek(season) {
  const weeks = buildCalendarWeeks(season);
  const active = weeks.find(w => w.status === 'active');
  if (active) return active;
  const lastClosed = [...weeks].reverse().find(w => w.status === 'closed');
  if (lastClosed) return lastClosed;
  return weeks[0] || null;
}

module.exports = { buildCalendarWeeks, resolveCurrentWeek, seasonBounds };