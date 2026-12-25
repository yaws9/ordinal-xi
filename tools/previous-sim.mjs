// The previous simulation of a league carries the title-chance history. Only a 404 means "none yet": any other
// failure is tried again and then reported, because going on without it would publish an empty history over the
// real one (25 Dec 2026, found in a local run: a dropped connection was read as "no previous simulation").
export async function previousSim(get, path, {tries = 3, wait = 2000} = {}) {
  for (let i = 1; ; i++) {
    try { return await get(path); } catch (e) {
      if (e.status === 404) return null;
      if (i >= tries) throw e;
      await new Promise(r => setTimeout(r, wait));
    }
  }
}
