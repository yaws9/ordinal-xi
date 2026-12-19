// One-off provider pulls for the archive split (two clubs under one archive ID).
// Each entry is one request: a whole league season, kept compact in R2 for tools/split_archive.py.
export const SOURCE_SEASONS=[...Array.from({length:32},(_,i)=>[262,1995+i]),...Array.from({length:11},(_,i)=>[16,2016+i]),[15,2018],[15,2019],[15,2020]];
export const sourceKey=([league,season])=>league+'-'+season;
export const nextSource=state=>SOURCE_SEASONS.find(s=>!state.sourceDone?.[sourceKey(s)]&&!(state.sourceRetry?.[sourceKey(s)]>Date.now()))||null;
export const compactSeason=list=>list.filter(m=>m?.fixture&&m.teams).map(m=>[m.fixture.id,m.fixture.date,m.fixture.status?.short,m.league?.round||null,
 m.teams.home.id,m.teams.home.name,m.teams.away.id,m.teams.away.name,m.goals?.home??null,m.goals?.away??null]);
