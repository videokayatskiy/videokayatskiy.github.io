const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- monitor and timeline ---- */
const tracks = $('#tracks');
if (tracks) {
  const clips = [...tracks.querySelectorAll('.clip')].sort((a, b) => a.dataset.i - b.dataset.i);
  const screen = $('.screen'), still = $('#still'), head = $('#head'), ruler = $('#ruler'), scroll = $('#scroll'), toggle = $('#toggle');
  // Two players take turns: the next clip loads under the current one, then dissolves in over it.
  const [first, second] = screen.querySelectorAll('video');
  const FADE = .7, STILL_SECONDS = 4;
  let live = first, spare = second, cur = -1, playing = false, clock = 0, last = 0, frame = 0, dragging = false, turn = 0, x = null;

  const hasVideo = i => Boolean(clips[i].dataset.video);
  const wrap = i => (i + clips.length) % clips.length;
  const load = (v, i) => { if (hasVideo(i) && v.getAttribute('src') !== clips[i].dataset.video) v.src = clips[i].dataset.video; };
  const progress = () => {
    if (!hasVideo(cur)) return Math.min(1, clock / STILL_SECONDS);
    // The dissolve starts before the clip ends, so its slot on the timeline is that much shorter.
    return live.duration ? Math.min(1, live.currentTime / Math.max(.1, live.duration - FADE)) : 0;
  };
  function place(f, glide = false) {
    const c = clips[cur].dataset, to = (Number(c.left) + Number(c.width) * f) / 100 * tracks.clientWidth;
    x = glide && x !== null && !calm ? x + (to - x) * .18 : to;
    head.style.transform = `translateX(${x}px)`;
    if (playing && !dragging && scroll.scrollWidth > scroll.clientWidth + 4) {
      const seen = to - scroll.scrollLeft;
      if (seen > scroll.clientWidth * .85 || seen < 0) scroll.scrollTo({ left: to - scroll.clientWidth * .2, behavior: calm ? 'auto' : 'smooth' });
    }
  }
  const ready = v => new Promise(ok => {
    if (v.readyState >= 2) return ok();
    const done = () => { v.removeEventListener('loadeddata', done); v.removeEventListener('error', done); ok(); };
    v.addEventListener('loadeddata', done); v.addEventListener('error', done);
  });
  async function show(i, f = 0) {
    i = wrap(i);
    clock = f * STILL_SECONDS;
    if (i === cur) { if (live.duration) live.currentTime = f * (live.duration - FADE); return; }
    const mine = ++turn, d = clips[i].dataset, title = clips[i].title;
    cur = i;
    clips.forEach((c, n) => (n === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')));
    $('#now').textContent = title;
    $('#open').href = d.href;
    ruler.setAttribute('aria-valuenow', i + 1);
    ruler.setAttribute('aria-valuetext', title);
    if (!playing) place(f);
    const old = live;
    if (!hasVideo(i)) {
      still.src = d.poster;
      await still.decode().catch(() => {});
      if (mine !== turn) return;
      first.classList.remove('on'); second.classList.remove('on');
    } else {
      [live, spare] = [spare, live];
      const v = live;
      v.classList.remove('on');
      load(v, i);
      await ready(v);
      if (mine !== turn) return;
      v.currentTime = f && v.duration ? f * (v.duration - FADE) : 0;
      if (playing) await v.play().catch(() => {});
      if (mine !== turn) return;
      v.style.zIndex = 2; old.style.zIndex = 1;
      v.classList.add('on');
    }
    setTimeout(() => {
      if (mine !== turn) return;
      old.pause();
      if (old !== live) { old.classList.remove('on'); load(spare, wrap(i + 1)); }
    }, FADE * 1000 + 60);
  }
  function setPlaying(on) {
    playing = on;
    toggle.textContent = on ? toggle.dataset.pause : toggle.dataset.play;
    cancelAnimationFrame(frame);
    if (on) { last = performance.now(); frame = requestAnimationFrame(tick); if (hasVideo(cur)) live.play().catch(() => {}); } else { first.pause(); second.pause(); }
  }
  function tick(now) {
    if (!hasVideo(cur)) clock += Math.min(.1, (now - last) / 1000);
    last = now;
    if (!dragging) {
      place(progress(), true);
      const failed = hasVideo(cur) && live.error, over = progress() >= 1 && (!hasVideo(cur) || live.classList.contains('on'));
      if (over || failed) show(cur + 1);
    }
    frame = requestAnimationFrame(tick);
  }
  toggle.addEventListener('click', () => setPlaying(!playing));
  clips.forEach((c, i) => c.addEventListener('click', () => { setPlaying(true); show(i); }));

  const scrub = e => {
    const p = Math.min(99.99, Math.max(0, (e.clientX - tracks.getBoundingClientRect().left) / tracks.clientWidth * 100));
    const i = Math.max(0, clips.findLastIndex(c => Number(c.dataset.left) <= p)), c = clips[i].dataset, f = Math.min(.98, (p - c.left) / c.width);
    show(i, f);
    place(f);
  };
  ruler.addEventListener('pointerdown', e => { dragging = true; ruler.setPointerCapture(e.pointerId); scrub(e); });
  ruler.addEventListener('pointermove', e => dragging && scrub(e));
  for (const n of ['pointerup', 'pointercancel']) ruler.addEventListener(n, () => { dragging = false; });
  ruler.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) { e.preventDefault(); show(cur + step); }
  });
  addEventListener('resize', () => place(progress()));

  if (!calm && !navigator.connection?.saveData) playing = true;
  show(0);
  place(0);
  // Off screen the reel rests, and comes back unless it was paused by hand.
  let rest = false;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting && playing) { rest = true; setPlaying(false); } else if (e.isIntersecting && rest) { rest = false; setPlaying(true); }
  }).observe($('#monitor'));
  if (playing) setPlaying(true);
}

/* ---- works: filter, show more, preview on hover ---- */
const grid = $('#grid');
if (grid) {
  const PAGE = 18, cards = [...grid.children], more = $('#more'), filters = $('#filters');
  let kind = '', limit = PAGE;
  const draw = () => {
    const match = cards.filter(c => !kind || c.dataset.service === kind);
    cards.forEach(c => { c.hidden = true; });
    match.slice(0, limit).forEach(c => { c.hidden = false; });
    more.hidden = match.length <= limit;
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === kind));
  };
  const pick = k => { kind = k; limit = PAGE; draw(); };
  filters.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.filter); });
  more.addEventListener('click', () => { limit += PAGE; draw(); });
  document.querySelectorAll('a[data-filter]').forEach(a => a.addEventListener('click', () => pick(a.dataset.filter)));
  draw();
}
if (matchMedia('(hover: hover)').matches && !calm) document.querySelectorAll('.card[data-preview]').forEach(card => {
  let v;
  card.addEventListener('pointerenter', () => {
    v = Object.assign(document.createElement('video'), { src: card.dataset.preview, muted: true, loop: true, playsInline: true });
    v.style.opacity = 0;
    v.addEventListener('playing', () => { v.style.opacity = 1; }, { once: true });
    card.querySelector('.pic img').after(v);
    v.play().catch(() => {});
  });
  card.addEventListener('pointerleave', () => { v?.remove(); v = null; });
});

/* ---- videos from other sites load only after a click ---- */
document.querySelectorAll('.embed').forEach(b => b.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.className = 'shot'; f.src = b.dataset.src; f.title = b.dataset.title; f.allowFullscreen = true;
  f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
  f.style.cssText = b.style.cssText;
  b.replaceWith(f);
}));

/* ---- the offer: once a minute, but not over a video someone is watching ---- */
const promo = $('#promo');
if (promo) {
  // At the start of a visit, then a minute after each closing, also when another page is opened meanwhile.
  const FIRST = 700, EVERY = 60e3, KEY = 'promo-next';
  const store = { get: () => { try { return Number(sessionStorage.getItem(KEY)); } catch { return 0; } }, set: v => { next = v; try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } } };
  let next = store.get();
  if (!next) store.set(Date.now() + FIRST);
  // Another photo every time, remembered between visits. It is put in place beforehand, so it has loaded by the time the offer opens.
  const img = promo.querySelector('img'), shots = JSON.parse(img?.dataset.shots || '[]');
  let turnNo = 0;
  try { turnNo = Number(localStorage.getItem('promo-photo')) || 0; } catch { /* private mode */ }
  const place = () => {
    if (shots.length < 2) return;
    const [src, focus] = shots[turnNo % shots.length];
    img.loading = 'eager'; img.src = src; img.style.setProperty('--x', `${focus}%`);
  };
  const turn = () => { turnNo += 1; try { localStorage.setItem('promo-photo', turnNo); } catch { /* private mode */ } };
  place();
  const watching = () => document.fullscreenElement || $('dialog.more[open]') || $('iframe.shot') || [...document.querySelectorAll('video.shot')].some(v => !v.paused);
  // Nobody is interrupted while going to or filling in the brief or the calculator
  const counting = () => [...document.querySelectorAll('#brief, #calculator')].some(x => { const r = x.getBoundingClientRect(); return (r.top < innerHeight && r.bottom > 0) || (location.hash === `#${x.id}` && Date.now() - landed < 8000); });
  let landed = Date.now(); addEventListener('hashchange', () => { landed = Date.now(); });
  setInterval(() => { if (!promo.open && Date.now() >= next && !document.hidden && !watching() && !counting()) { promo.showModal(); turn(); } }, 500);
  promo.querySelector('.shut').addEventListener('click', () => promo.close());
  // Escape closes a dialog by itself, so the pause is set here for every way of closing.
  promo.addEventListener('close', () => { place(); if (next !== Number.MAX_SAFE_INTEGER) store.set(Date.now() + EVERY); });
  // Whoever went to the contacts has already said yes: only the strip stays.
  for (const a of document.querySelectorAll('#promo .btn, #deal .btn')) a.addEventListener('click', () => { store.set(Number.MAX_SAFE_INTEGER); promo.close(); });
}

/* ---- service details ---- */
for (const b of document.querySelectorAll('[data-more]')) b.addEventListener('click', () => document.getElementById(b.dataset.more).showModal());
for (const d of document.querySelectorAll('dialog.more')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('.shut')) d.close(); });

/* ---- monthly offers leave the page when they end ---- */
for (const m of document.querySelectorAll('[data-until]')) if (new Date() > new Date(m.dataset.until)) m.remove();

// Меню услуг в шапке: мышью открывается при наведении, на телефоне и с клавиатуры по нажатию.
const pick = document.querySelector('.pick');
if (pick) {
  const button = pick.querySelector('button'), hover = matchMedia('(hover:hover)').matches;
  const open = on => { pick.classList.toggle('open', on); button.setAttribute('aria-expanded', on); };
  if (matchMedia('(max-width:700px)').matches) for (const d of pick.querySelectorAll('details')) d.open = false;
  button.addEventListener('click', e => { pick.classList.remove('shut'); open(hover && e.detail ? true : !pick.classList.contains('open')); });
  pick.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { pick.classList.remove('shut'); open(false); } });
  pick.addEventListener('click', e => { if (e.target.closest('a')) { open(false); pick.classList.add('shut'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pick.classList.contains('open')) { open(false); button.focus(); } });
  document.addEventListener('click', e => { if (!pick.contains(e.target)) open(false); });
}
