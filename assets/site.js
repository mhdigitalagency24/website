// MH DIGITAL website: all movement and the WhatsApp form. No outside libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const T = JSON.parse($('#t').textContent);

  // Loading page: 3 seconds, a click or a key skips it
  if (root.classList.contains('load')) {
    const end = () => { root.classList.remove('load'); $('.boot')?.remove(); };
    $('.boot').addEventListener('animationend', e => { if (e.animationName === 'bootout') end(); });
    $('.boot').addEventListener('click', end); addEventListener('keydown', end, { once: true }); setTimeout(end, still ? 0 : 5000);
  } else $('.boot')?.remove();

  // Menu
  const nav = $('.nav'), burger = $('.burger');
  const menu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? T.close : T.menu); };
  burger.onclick = () => menu(!nav.classList.contains('open'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
  document.addEventListener('click', e => { if (!nav.contains(e.target) || e.target.closest('.drop a')) menu(false); });
  // Keep the same section when switching language
  $$('.langs a').forEach(a => { const to = a.getAttribute('href'); a.addEventListener('click', () => a.setAttribute('href', to + location.hash)); });

  // Purple crystals: triangles lit from where the pointer is, with a soft trail
  const cv = $('#crystal'), g = cv.getContext('2d');
  const ramp = [[15, 2, 23], [27, 4, 40], [58, 14, 88], [104, 34, 158], [150, 50, 212], [182, 88, 240]];
  let tri = [], W = 0, H = 0, power = 1, want = 1, moved = false, frame = 0;
  const light = { x: 0, y: 0 }, tail = { x: 0, y: 0 }, to = { x: 0, y: 0 };
  const col = v => { v = Math.max(0, Math.min(.999, v)) * (ramp.length - 1); const i = v | 0, f = v - i; return `rgb(${ramp[i].map((a, j) => a + (ramp[i + 1][j] - a) * f | 0)})`; };
  const paint = () => {
    const R = Math.max(230, Math.min(W, H) * .42);
    for (const q of tri) {
      const a = Math.hypot(q.x - light.x, q.y - light.y) / R, b = Math.hypot(q.x - tail.x, q.y - tail.y) / (R * 1.5);
      const near = Math.exp(-a * a * 1.5) * .6 + Math.exp(-b * b * 1.6) * .22;
      g.fillStyle = g.strokeStyle = col(.1 + q.n * .13 + power * near * (.8 + q.n * .75));
      g.beginPath(); g.moveTo(q.p[0][0], q.p[0][1]); g.lineTo(q.p[1][0], q.p[1][1]); g.lineTo(q.p[2][0], q.p[2][1]); g.closePath(); g.fill(); g.stroke();
    }
  };
  const mesh = () => {
    const k = Math.min(devicePixelRatio || 1, 1.5), w = innerWidth, h = innerHeight;
    if (w === W && Math.abs(h - H) < 130 && H) return;       // phone address bar moving: keep the picture
    W = w; H = h; cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); g.lineWidth = 1; g.lineJoin = 'round';
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const z = W < 700 ? 86 : Math.max(112, W / 12), nx = Math.ceil(W / z) + 2, ny = Math.ceil(H / z) + 2, pt = []; tri = [];
    for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) pt.push([(x - 1 + (y % 2) * .5) * z + (rnd() - .5) * z * .75, (y - 1) * z + (rnd() - .5) * z * .75]);
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const a = pt[y * (nx + 1) + x], b = pt[y * (nx + 1) + x + 1], c = pt[(y + 1) * (nx + 1) + x], d = pt[(y + 1) * (nx + 1) + x + 1];
      for (const p of y % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]) tri.push({ p, x: (p[0][0] + p[1][0] + p[2][0]) / 3, y: (p[0][1] + p[1][1] + p[2][1]) / 3, n: rnd() * 2 - 1 });
    }
    if (!moved) { to.x = light.x = tail.x = W * .5; to.y = light.y = tail.y = H * .3; }
    paint();
  };
  mesh(); addEventListener('resize', mesh);
  if (!still) {
    let odd = 0;
    const step = t => {
      frame = 0; if (document.hidden) return;
      if (!moved) { to.x = W * (.5 + .34 * Math.sin(t / 3700)); to.y = H * (.42 + .3 * Math.cos(t / 4900)); }
      light.x += (to.x - light.x) * .13; light.y += (to.y - light.y) * .13; tail.x += (light.x - tail.x) * .045; tail.y += (light.y - tail.y) * .045; power += (want - power) * .06;
      if (moved || (odd ^= 1)) paint();
      if (!moved || Math.abs(to.x - tail.x) + Math.abs(to.y - tail.y) + Math.abs(want - power) * 90 > 1) frame = requestAnimationFrame(step);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(step); };
    let rest = 0;
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; moved = true; to.x = e.clientX; to.y = e.clientY; wake(); }, { passive: true });
    addEventListener('touchstart', e => { moved = true; to.x = e.touches[0].clientX; to.y = e.touches[0].clientY; want = 1.35; wake(); clearTimeout(rest); rest = setTimeout(() => { moved = false; want = 1; wake(); }, 1600); }, { passive: true });
    document.addEventListener('visibilitychange', wake); wake();
    // Strong in the opening, softer behind text
    const zones = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { want = +e.target.dataset.x; wake(); } }), { rootMargin: '-49% 0px -49% 0px' });
    $$('[data-x]').forEach(e => zones.observe(e));
  }

  // Opening: the pink word keeps changing
  const w = $$('.words b'); let wi = 0;
  if (w.length && !still) setInterval(() => {
    if (document.hidden) return;
    w.forEach(b => { if (b.classList.contains('out')) { b.style.transition = 'none'; b.classList.remove('out'); b.offsetHeight; b.style.transition = ''; } });
    w[wi].classList.replace('on', 'out'); wi = (wi + 1) % w.length; w[wi].classList.add('on');
  }, 2000);

  // Reveal on scroll
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach(e => seen.observe(e));

  // Arrow that follows the pointer over projects
  const cur = $('.cursor');
  if (cur && !still && mouse) {
    let x = 0, y = 0, tx = 0, ty = 0, run = 0;
    const step = () => { x += (tx - x) * .2; y += (ty - y) * .2; cur.style.transform = `translate(${x}px,${y}px)`; run = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(step) : 0; };
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; const on = !!e.target.closest?.('.cell'); if (on && !cur.classList.contains('on')) { x = tx; y = ty; } cur.classList.toggle('on', on); if (!run) run = requestAnimationFrame(step); }, { passive: true });
    addEventListener('scroll', () => { if (cur.classList.contains('on') && !document.elementFromPoint(tx, ty)?.closest('.cell')) cur.classList.remove('on'); }, { passive: true });
    root.addEventListener('pointerleave', () => cur.classList.remove('on'));
  }

  // Films: play silently while on screen
  $$('.film .ctl').forEach(c => {
    const f = c.parentNode, v = $('video', f), [play, sound] = $$('button', c); let mine = false;
    const label = () => { play.textContent = v.paused ? T.play : T.pause; if (sound) sound.textContent = v.muted ? T.soundOn : T.soundOff; };
    play.onclick = () => { mine = true; v.paused ? v.play() : v.pause(); };
    if (sound) sound.onclick = () => { $$('video').forEach(o => { if (o !== v) o.muted = true; }); v.muted = !v.muted; if (!v.muted && v.paused) v.play(); };
    ['play', 'pause', 'volumechange'].forEach(n => v.addEventListener(n, label)); label();
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!still && !mine) v.play().catch(() => {}); } else if (!v.paused) { v.pause(); mine = false; } }, { threshold: .35 }).observe(f);
  });
  // Short silent clips and the demo: run only while on screen
  if (!still) {
    const clips = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => on ? v.play().catch(() => {}) : v.pause()), { threshold: .2 });
    $$('video.clip').forEach(v => clips.observe(v));
    $$('.dev').forEach(d => new IntersectionObserver(([e]) => d.classList.toggle('go', e.isIntersecting), { threshold: .25 }).observe(d));
  }

  // Globe: crystal lines, dotted land, Morocco as home and the countries where we are available
  const gl = $('.globe');
  if (gl) {
    const c = gl.getContext('2d'), rad = Math.PI / 180, places = JSON.parse(gl.dataset.places), keys = $$('.where button');
    const land = ['-17,21 -16,24 -13,28 -10,30 -9.5,33 -6,35.8 -2,35 3,37 10,37.3 11,34 15,32.3 20,31 22,33 29,31 33,31 35,28 37,22 39,16 43,11.5 51,12 48,5 42,-2 39,-6 40.5,-14 35,-20 35,-24 32,-28 27,-34 19,-34.5 15,-27 12,-18 13.5,-9 9,-1 9.5,4 4,6.3 -4,5 -8,4.5 -13,8.5 -17,14.5',
      '-9,37 -9,43 -2,43.5 -1.5,46 -4.5,48.3 2,51 8,53.5 8.5,57 10.5,57.5 11,54 19,54.5 22,57 24,59 30,60 28,66 40,67 60,69 60,50 50,46 48,42 41,41.5 37,45 31,46 28,42 26,40.5 23,38 22,36.5 19.5,41 14,45.3 12.5,44 18.3,40 16,38 12,42 8.5,44.3 3.5,43.3 0,40 -2,36.8 -5.5,36',
      '-5,50 1,51 0,53 -2,56 -3,58.5 -6,57 -3,54 -5,52', '-10,52 -6,52 -6,55 -9,54.5', '5.5,59 8,58 12,56 16,56.5 18,60 22,65.5 25,65.5 28,71 20,70 12,65 5,62', '26,37 36,36.5 44,37.5 44,41 36,41.5 27,41', '35,30 43,12.7 52,16.5 59.5,22.5 56,26 51,25 48,30 44,37 36,36',
      '44,37 48,30 57,27 66,25 72,20 77,8 80,15 88,22 95,16 99,8 104,1.5 105,10 109,13 108,21 117,23 122,31 119,38 127,38 129,36 130,42 140,50 143,59 160,60 178,66 178,70 140,73 110,76 70,73 60,69 60,50 50,46 50,38',
      '-168,66 -156,71 -125,70 -95,69 -82,67 -80,62 -94,59 -82,55 -78,52 -70,61 -60,55 -55,50 -66,45 -70,42 -76,35 -81,31 -80,25.5 -84,30 -97,27 -97,20 -88,21 -88,16 -83,10 -78,8 -85,10 -95,16 -105,20 -114,30 -124,40 -124,48 -135,58 -152,59 -165,55',
      '-78,8 -72,12 -60,9 -50,0 -35,-6 -39,-17 -48,-27 -57,-37 -65,-42 -69,-52 -74,-50 -72,-30 -70,-18 -81,-5', '-55,60 -43,60 -22,70 -20,80 -60,82 -70,77 -54,70', '-24,64 -18,63.5 -14,65 -18,66.5 -23,66', '114,-22 114,-34 118,-35 124,-33 131,-31.5 138,-35 141,-38 147,-39 150,-37 153,-30 153,-25 146,-19 142,-11 139,-17 136,-12 131,-11.5 126,-14 122,-18', '130,31 136,34 141,36 142,42 145,44 141,45 139,38 133,35.5', '95,5 105,-5 105,-1 98,4', '109,1 114,-4 117,0 118,7 114,4', '105,-6 114,-8 114,-9 106,-7.5', '131,-1 141,-3 148,-7 150,-10 143,-9 138,-8', '119,-5 122,-5 124,1 120,1', '120,18 122,18 126,7 122,7', '44,-24 47,-25 50,-15 48,-13 44,-18', '173,-41 178,-38 175,-37 174,-35 172,-40', '167,-46 171,-45 174,-41 172,-41'].map(p => p.split(' ').map(q => q.split(',').map(Number)));
    const inside = (x, y, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
    const vec = (lo, la) => [Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad), Math.cos(la * rad) * Math.cos(lo * rad)];
    const dots = []; for (let la = -54; la < 83; la += 1.7) { const st = 1.7 / Math.cos(la * rad); for (let lo = -180; lo < 180; lo += st) if (land.some(p => inside(lo, la, p))) { const v = vec(lo, la); v.k = places.findIndex(p => Math.hypot((((lo - p[0] + 540) % 360) - 180) * Math.cos(p[1] * rad), la - p[1]) < p[2]); dots.push(v); } }
    // crystal: an icosahedron cut twice
    const t = (1 + Math.sqrt(5)) / 2, unit = p => { const l = Math.hypot(...p); return p.map(a => a / l); };
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(f => f.map(i => V[i]));
    for (let k = 0; k < 2; k++) F = F.flatMap(([a, b, d]) => { const m = (p, q) => unit(p.map((x, i) => x + q[i])), x = m(a, b), y = m(b, d), z = m(d, a); return [[a, x, z], [b, y, x], [d, z, y], [x, y, z]]; });
    const pins = places.map(p => vec(p[0], p[1]));
    let S = 0, on = false, id = 0, now = 0, lon = places[0][0], lat = 22, from = [lon, lat], goal = [lon, lat], t0 = 0, len = 1;
    const go = (k, t) => { now = k; from = [lon, lat]; let d = ((places[k][0] - lon) % 360 + 360) % 360; if (d > 300) d -= 360; goal = [lon + d, Math.max(-14, Math.min(34, places[k][1] * .62))]; len = 900 + Math.abs(d) * 14; t0 = t; keys.forEach((b, i) => b.classList.toggle('now', i === k)); };
    const size = () => { const k = Math.min(devicePixelRatio || 1, 2); S = gl.clientWidth; gl.width = gl.height = S * k; c.setTransform(k, 0, 0, k, 0, 0); draw(0); };
    const draw = t => {
      const R = S * .455, cx = S * .5, cy = S * .5, lo = lon * rad, la = lat * rad;
      const co = Math.cos(lo), si = Math.sin(lo), cl = Math.cos(la), sl = Math.sin(la);
      const at = ([x, y, z]) => { const X = x * co - z * si, Z = x * si + z * co; return [cx + X * R, cy - (y * cl - Z * sl) * R, y * sl + Z * cl]; };
      c.clearRect(0, 0, S, S);
      const q = c.createRadialGradient(cx, cy, R * .6, cx, cy, R * 1.09); q.addColorStop(0, '#8321cc00'); q.addColorStop(.82, '#a138e166'); q.addColorStop(1, '#a138e100'); c.fillStyle = q; c.fillRect(0, 0, S, S);
      c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fillStyle = '#12011e'; c.fill(); c.lineWidth = 1; c.lineJoin = 'round';
      for (const f of F) { const p = f.map(at); if (Math.min(p[0][2], p[1][2], p[2][2]) < 0) continue; const z = (p[0][2] + p[1][2] + p[2][2]) / 3; c.beginPath(); p.forEach((a, i) => i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1])); c.closePath(); c.fillStyle = `rgba(131,33,204,${.04 + .16 * z * z * ((f[0][0] * 9 + f[1][1] * 7 + 20) % 1)})`; c.fill(); c.strokeStyle = `rgba(161,56,225,${.1 + .26 * z})`; c.stroke(); }
      for (const d of dots) { const p = at(d); if (p[2] < .02) continue; const lit = d.k >= 0; c.fillStyle = d.k === 0 ? `rgba(245,105,253,${.35 + .65 * p[2]})` : lit ? `rgba(196,120,255,${.35 + .65 * p[2]})` : `rgba(217,182,244,${.1 + .32 * p[2]})`; c.beginPath(); c.arc(p[0], p[1], S * (lit ? .0045 : .003), 0, 7); c.fill(); }
      const beat = still ? .5 : (t / 1700) % 1, big = Math.max(15, S * .042);
      const tag = (k, px) => { const p = at(pins[k]); c.font = `700 ${px}px ${getComputedStyle(gl).fontFamily}`; const wd = c.measureText(places[k][3]).width; let x = p[0] - wd / 2; x = Math.max(8, Math.min(S - wd - 8, x)); const y = p[1] - S * .05; c.textAlign = 'left'; c.direction = 'ltr'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#150220e6'; c.strokeText(places[k][3], x, y); c.fillStyle = '#fff'; c.fillText(places[k][3], x, y); };
      pins.forEach((v, k) => { const p = at(v); if (p[2] < .08) return; const r = S * (k === now ? .012 : k ? .006 : .011); c.shadowColor = k ? '#c478ff' : '#f569fd'; c.shadowBlur = 14; c.fillStyle = k ? '#ecd6ff' : '#f569fd'; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.shadowBlur = 0;
        if (k === now || !k) { c.strokeStyle = `rgba(${k ? '196,120,255' : '245,105,253'},${1 - beat})`; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], r + S * .05 * beat, 0, 7); c.stroke(); } });
      tag(now, big);
    };
    const spin = t => {
      if (!t0) go(0, t);
      const u = Math.min(1, (t - t0) / len), e = u * u * (3 - 2 * u); lon = from[0] + (goal[0] - from[0]) * e; lat = from[1] + (goal[1] - from[1]) * e;
      if (t - t0 > len + 1500) go((now + 1) % places.length, t);
      draw(t); id = on ? requestAnimationFrame(spin) : 0;
    };
    keys.forEach((b, k) => { const pick = () => { go(k, performance.now()); if (still) { [lon, lat] = goal; draw(0); } }; b.onclick = pick; if (mouse) b.onmouseenter = pick; });
    new ResizeObserver(size).observe(gl); document.fonts?.ready.then(() => draw(0));
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id && !still) id = requestAnimationFrame(spin); }).observe(gl);
  }

  // Sideways slider: drag, swipe or buttons
  $$('.slide').forEach(s => {
    const [prev, next] = $$('button', s.nextElementSibling), size = () => s.firstElementChild.offsetWidth + 12;
    const go = d => s.scrollBy({ left: (root.dir === 'rtl' ? -d : d) * size(), behavior: still ? 'auto' : 'smooth' });
    prev.onclick = () => go(-1); next.onclick = () => go(1);
    const ends = () => { const x = Math.abs(s.scrollLeft); prev.disabled = x < 8; next.disabled = x > s.scrollWidth - s.clientWidth - 8; };
    s.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(s);
    let from = null, left = 0;
    s.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { from = e.clientX; left = s.scrollLeft; } });
    addEventListener('pointermove', e => { if (from === null) return; const d = e.clientX - from; if (Math.abs(d) > 6) s.classList.add('drag'); if (s.classList.contains('drag')) s.scrollLeft = left - d; });
    addEventListener('pointerup', () => { from = null; setTimeout(() => s.classList.remove('drag')); });
    s.addEventListener('dragstart', e => e.preventDefault());
  });

  // Photo viewer
  const box = $('dialog');
  if (box) {
    const links = $$('.rows a'), img = $('img', box), [p, n, c] = $$('button', box); let i = 0;
    const show = k => { i = (k + links.length) % links.length; img.src = links[i].href; img.alt = $('img', links[i]).alt; };
    links.forEach((a, k) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); show(k); box.showModal(); }));
    p.onclick = () => show(i - 1); n.onclick = () => show(i + 1); c.onclick = () => box.close();
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    img.onclick = () => box.close();
  }

  // The form writes a WhatsApp message
  const form = $('form');
  if (form) {
    const val = k => form.elements[k].value.trim(), msg = $('.msg'), send = $('#send');
    const write = () => {
      const who = [val('name'), val('biz')].filter(Boolean).join(T.from);
      const m = [T.hello + (who ? T.iam + who + T.dot : T.dot), T.project + val('need'), val('when') && T.when + val('when'), val('money') && T.budget + val('money') + ' MAD', val('more')].filter(Boolean).join('\n');
      msg.textContent = m; msg.innerHTML = msg.innerHTML.replace('MH DIGITAL', '<span class="mh" dir="ltr">MH <i>DIGITAL</i></span>');
      send.href = 'https://wa.me/212663171453?text=' + encodeURIComponent(m); return m;
    };
    form.addEventListener('input', write); form.addEventListener('submit', e => e.preventDefault()); write();
    const copy = $('#copy'), was = copy.textContent;
    copy.onclick = async () => { try { await navigator.clipboard.writeText(write()); copy.textContent = T.copied; } catch { copy.textContent = T.select; } setTimeout(() => copy.textContent = was, 2400); };
    new IntersectionObserver(([e]) => $('.wa').classList.toggle('off', e.isIntersecting)).observe($('#contact'));
  }

  // Map: nothing is asked from Google before the tap
  const mapb = $('.mapbox');
  if (mapb) $('button', mapb).onclick = () => { const f = document.createElement('iframe'); f.src = mapb.dataset.src; f.title = mapb.dataset.name; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; mapb.replaceChildren(f); mapb.classList.add('on'); f.focus(); };

  // Cookie message. Google Analytics loads only after OK, and only on the real address.
  const store = { get: () => { try { return localStorage.mhck; } catch { return ''; } }, set: v => { try { localStorage.mhck = v; } catch {} } };
  let counting = false;
  const count = () => {
    if (counting || location.hostname !== 'mhdigital.on.ma') return; counting = true;
    window['ga-disable-' + T.ga] = false;
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('set', { cookie_domain: location.hostname }); gtag('js', new Date()); gtag('config', T.ga, { cookie_domain: location.hostname, allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + T.ga; document.head.append(s);
  };
  const stop = () => {
    window['ga-disable-' + T.ga] = true; counting = false;
    document.cookie.split('; ').map(c => c.split('=')[0]).filter(n => n.startsWith('_ga')).forEach(n => ['', ';domain=' + location.hostname, ';domain=.' + location.hostname].forEach(d => document.cookie = n + '=;max-age=0;path=/' + d));
  };
  const ask = () => {
    if ($('.ck')) return;
    const box = document.createElement('section'), p = document.createElement('p'), row = document.createElement('div');
    box.className = 'ck'; box.setAttribute('aria-label', T.ckT); p.textContent = T.ck; row.className = 'row';
    [['y', T.ckY, 'btn', count], ['n', T.ckN, 'btn line', stop]].forEach(([v, name, cls, act]) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = name; b.onclick = () => { store.set(v); act(); box.remove(); }; row.append(b); });
    box.append(p, row); document.body.append(box); return box;
  };
  $('.ckopen').onclick = () => ask()?.querySelector('button').focus();
  if (store.get() === 'y') count(); else if (store.get() !== 'n') setTimeout(ask, root.classList.contains('load') ? 3600 : 600);
  // Counts contact clicks by type only: never the link, the name or the message
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || !counting) return;
    const kind = a.href.startsWith('https://wa.me/') ? 'whatsapp' : a.href.startsWith('mailto:') ? 'email' : a.href.startsWith('https://www.instagram.com/') ? 'instagram' : a.href.startsWith('https://www.google.com/maps/dir/') ? 'directions' : '';
    if (kind) gtag('event', 'contact_click', { method: kind });
  });
})();
