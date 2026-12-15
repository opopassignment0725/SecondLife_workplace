// Decorative mobile login video only. Never modifies authentication or desktop UI.
const mobile = matchMedia('(max-width: 900px) and (hover: none) and (pointer: coarse)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = /Android|iPhone|iPod|iPad/i.test(navigator.userAgent);
const root = document.getElementById('root');
let layer, host, video, button, failed = false, userPaused = false, queued = false;
let stylesheet;
const src = '/assets/login-background-mobile-v5.mp4';
function removeLayer() {
  if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
  layer?.remove(); button?.remove(); host?.classList.remove('sl-login-video-host');
  layer = host = video = button = undefined;
}
function play() {
  if (!video || !video.getAttribute("src") || userPaused || document.hidden) return;
  video.play().catch(() => { /* Keep the white fallback until playback is allowed. */ });
}
function sync() {
  queued = false;
  const main = phone && mobile.matches && !reduced.matches && !navigator.connection?.saveData && root?.querySelector('.sl-auth-shell > main:has(.sl-login-page)');
  if (!main || failed) { removeLayer(); stylesheet?.remove(); stylesheet = undefined; return; }
  if (host === main && layer?.isConnected) { if (document.hidden) video.pause(); else play(); return; }
  removeLayer();
  if (!stylesheet) {
    const link = document.createElement('link'); stylesheet = link;
    link.rel = 'stylesheet'; link.href = '/assets/mobile-login-video-v5.css'; link.media = mobile.media;
    link.addEventListener('load', schedule, {once:true});
    link.addEventListener('error', () => { if (stylesheet === link) { failed = true; schedule(); } }, {once:true});
    document.head.append(link);
    return;
  }
  // Never insert unstyled media: a slow stylesheet must not move the form.
  if (!stylesheet.sheet) return;
  host = main; host.classList.add('sl-login-video-host');
  layer = document.createElement('div'); layer.className = 'sl-login-video-layer'; layer.setAttribute('aria-hidden', 'true');
  video = document.createElement('video'); video.autoplay = true; video.muted = true; video.defaultMuted = true; video.loop = true; video.playsInline = true; video.preload = 'none';
  for (const attr of ['autoplay','muted','loop','playsinline']) video.setAttribute(attr,'');
  const current = video;
  video.addEventListener('playing', () => { if (video === current) { layer.classList.add('sl-video-playing'); button.hidden = false; } });
  video.addEventListener('error', () => { if (video === current) { failed = true; removeLayer(); stylesheet?.remove(); stylesheet = undefined; } }, {once:true});
  button = document.createElement('button'); button.type = 'button'; button.className = 'sl-login-video-toggle'; button.hidden = true; button.textContent = userPaused ? 'Play background' : 'Pause background';
  button.addEventListener('click', () => { userPaused = !userPaused; button.textContent = userPaused ? 'Play background' : 'Pause background'; if (userPaused) video.pause(); else play(); });
  layer.append(video); host.prepend(layer); host.append(button);
  // Let the original login UI render first; the background is not a startup dependency.
  requestAnimationFrame(() => requestAnimationFrame(() => { if (video !== current || !host?.isConnected) return; current.src = src; if (!userPaused) play(); }));
}
function schedule() { if (!queued) { queued = true; queueMicrotask(sync); } }
if (phone && root) {
  new MutationObserver(schedule).observe(root,{childList:true,subtree:true});
  mobile.addEventListener('change',schedule); reduced.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
  schedule();
}
