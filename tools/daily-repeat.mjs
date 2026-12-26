// The Daily Ordinal does not tell a story twice (review 25 Dec 2026: one club record led four editions in a row).
// A story told in an earlier day's edition moves to "continuing", with the day it was first told, for as long as
// it stays in the editions. It is a headline again only when there is something new: a higher record, a lower
// low, another match, another club passed.
const num = h => +String(h.figure?.value ?? '').replace(/,/g, '');
const about = h => h.id || h.href;
export function sameStory(now, told) {
  if (now.kind !== told.kind || about(now) !== about(told)) return false;
  if (now.kind === 'RECORD') return !(num(now) > num(told));
  if (now.kind === 'LOW') return !(num(now) < num(told));
  if (now.kind === 'UPSET') return now.figure?.fixture === told.figure?.fixture;
  if (now.kind === 'OVERTAKE' || now.kind === 'BIG MATCH') return now.title?.en === told.title?.en;
  return true;
}
// editions: earlier days' editions, newest first, each {date, allHeadlines, continuing}. A day without the story
// ends the run: told again later, it is news again.
export function splitRepeats(headlines, editions) {
  const fresh = [], continuing = [];
  for (const h of headlines) {
    let since = null;
    for (const e of editions) {
      const hit = [...(e.allHeadlines || e.headlines || []), ...(e.continuing || [])].find(x => sameStory(h, x));
      if (!hit) break;
      since = hit.since || e.date;
      if (hit.since) break;
    }
    if (since) continuing.push({...h, since}); else fresh.push(h);
  }
  return {fresh, continuing};
}
// Each club is told once in an edition (review 26 Dec 2026: Atlético's climb and the club they passed were two of
// four stories). A story names its clubs in `clubs`; a later one about a club already told is left out.
export function oneStoryPerClub(headlines) {
  const told = new Set();
  return headlines.filter(h => {
    if (h.id && told.has(h.id)) return false;
    for (const id of h.clubs || (h.id ? [h.id] : [])) told.add(id);
    return true;
  });
}
// The week's biggest gain and biggest fall are one story when one match made most of both.
export const sameMatch = (a, b, up, down) => !!(a && b && a.key === b.key && Math.abs(a.d) > Math.abs(up) / 2 && Math.abs(b.d) > Math.abs(down) / 2);
