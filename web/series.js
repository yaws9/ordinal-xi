// Weekly closing values; no value before the first observation or after the archive ends.
function weeklySeries(points, start, end, continuous) {
  if (!points.length) return [];
  if (!continuous) return points.filter(([w]) => w >= start && w <= end);
  const first = Math.max(start, points[0][0]);
  const last = Math.min(end, points[points.length - 1][0]);
  const result = [];
  let i = 0;
  for (let week = first; week <= last; week++) {
    while (i + 1 < points.length && points[i + 1][0] <= week) i++;
    result.push([week, points[i][1]]);
  }
  return result;
}
function profileLink(mode, id, year) {
  return '/team/?' + new URLSearchParams({type:mode, id, year, lang:atlasLocale});
}

// Bounds are the union of observed weeks visible at this archive date.
function historyWindow(histories, cutoff, range) {
  let first = Infinity, last = -Infinity;
  for (const points of histories) {
    let i = points.length - 1;
    while (i >= 0 && points[i][0] > cutoff) i--;
    const end = points[i];
    if (!end) continue;
    first = Math.min(first, points[0][0]);
    last = Math.max(last, end[0]);
  }
  if (!Number.isFinite(first)) return null;
  return {start: range === 50 ? first : Math.max(first, last - Math.round(range * 52.18)), end: last};
}
function historyTicks(start, end, count) {
  const n = Math.min(count, end - start + 1);
  return Array.from({length:n}, (_,i) => Math.round(start + (end-start)*i/Math.max(1,n-1)));
}
function historyTickLabel(iso, weeks) {
  return iso.slice(0, weeks < 16 ? 10 : weeks < 104 ? 7 : 4);
}
