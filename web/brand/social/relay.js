// Hands the brand images to an account settings page that this page opened (window.postMessage), for
// sites whose security policy does not let them load images from ordinalxi.com. Only these hosts.
const IMAGES = ['avatar-1080.png', 'youtube-banner-2560x1440.png', 'facebook-cover-1640x624.png', 'x-header-1500x500.png'];
const ALLOWED = ['studio.youtube.com', 'www.youtube.com', 'x.com', 'www.instagram.com', 'www.tiktok.com', 'www.threads.com', 'www.facebook.com'];
const to = new URLSearchParams(location.search).get('to') || '';
let target = null;
try { if (!ALLOWED.includes(new URL(to).host)) throw 0; } catch { document.getElementById('go').disabled = true; }
const list = document.getElementById('list');
for (const n of IMAGES) { const li = document.createElement('li'); li.textContent = n; list.append(li); }
document.getElementById('go').onclick = async () => {
  target = window.open(to, 'oxiTarget');
  const files = await Promise.all(IMAGES.map(async n => ({name: n, type: 'image/png', data: await (await fetch(n)).arrayBuffer()})));
  const origin = new URL(to).origin;
  let k = 0; const t = setInterval(() => { if (++k > 180 || !target || target.closed) return clearInterval(t);
    try { target.postMessage({oxiBrand: files}, origin); } catch {} }, 1000);
};
// In a frame on one of the allowed sites: send the images to that page, repeated for a minute.
if (window.parent !== window) (async () => {
  const files = await Promise.all(IMAGES.map(async n => ({name: n, type: 'image/png', data: await (await fetch(n)).arrayBuffer()})));
  let k = 0; const t = setInterval(() => { if (++k > 60) return clearInterval(t);
    for (const h of ALLOWED) try { window.parent.postMessage({oxiBrand: files}, 'https://' + h); } catch {} }, 1000);
})();
