
(() => {
  const $ = (id) => document.getElementById(id);
  const track = $('track'), fig = $('fig'), ghost = $('ghost');
  const arrL = $('arrL'), arrR = $('arrR'), chap = $('chap'), tl = $('tl');
  const tlFill = $('tlFill'), tlKnob = $('tlKnob'), tlNow = $('tlNow');
  const panel = $('panel');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hdr = document.querySelector('.hdr');

  // ---------- in-view reveals (armed here, so without JS everything simply shows) ----------
  document.documentElement.classList.add('js');
  const revealEls = document.querySelectorAll('.rv, .rv-line');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .1 });                               // low enough for the last line of the page to trigger
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // ---------- header: away while reading down, back on the first scroll up ----------
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (y > 160 && y > lastY + 4) hdr.classList.add('away');
    else if (y < lastY - 4 || y <= 160) hdr.classList.remove('away');
    lastY = y;
  }, { passive: true });
  hdr.addEventListener('focusin', () => hdr.classList.remove('away'));

  const RATIO = 1100 / 1800;
  const HP = ((window.HVIT_HOME || {}).pack || []).filter(Boolean);
  const CHAPTERS = [0, 1, 2].map((i) => {
    const k = Math.min(i, Math.max(0, HP.length - 1)), p = HP[k];
    return p ? { n: `0${k + 1} / 0${HP.length}`, t: p.title, p: window.HvitCart ? HvitCart.money(p.price) : '' } : { n: '', t: '', p: '' };
  });

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  let vw, vh, mobile, H0, W0, PEEK = 0;
  function layout() {
    vw = innerWidth; vh = innerHeight; mobile = vw < 768;
    if (!mobile) PEEK = 0;
    else if (!panel.classList.contains('open')) PEEK = panel.offsetHeight;   // the sheet's folded height (CSS --peek)
    H0 = mobile ? Math.min(vh * .68, vw * 1.7) : vh * .84;
    W0 = H0 * RATIO;
    fig.style.width = W0 + 'px';
    fig.style.height = H0 + 'px';
  }

  function progress() {
    const r = track.getBoundingClientRect();
    return clamp(-r.top / (r.height - vh));
  }

  // ---------- video scrubbing: each clip is cut into JPEG frames once, then drawn on demand ----------
  const once = (el, ev) => new Promise((r) => el.addEventListener(ev, r, { once: true }));
  const seekTo = (v, t) => new Promise((r) => {
    const timer = setTimeout(r, 1500);                  // safety net
    v.addEventListener('seeked', () => { clearTimeout(timer); r(); }, { once: true });
    v.currentTime = t;
  });
  // frames were cut at build time; coarse ones load first (every 16th, then 8th…), so the motion works within a second
  function frameSeq(prefix, info) {
    const set = { frames: new Array(info.n).fill(null), w: info.w, h: info.h, loaded: 0, onframe: null };
    const order = [0, info.n - 1];
    for (let step = 16; step >= 1; step >>= 1) for (let i = 0; i < info.n; i += step) if (!order.includes(i)) order.push(i);
    let k = 0;
    const next = () => {
      if (k >= order.length) return;
      const i = order[k++], img = new Image();
      img.decoding = 'async';
      img.onload = () => { set.frames[i] = img; set.loaded++; if (set.onframe) set.onframe(); next(); };
      img.onerror = next;
      img.src = window.HVIT_ASSET_BASE + prefix + '-' + String(i).padStart(3, '0') + '.webp';
    };
    for (let c = 0; c < 6; c++) next();
    return set;
  }
  // draws the loaded frame closest to the one asked for; sharper frames replace it as they arrive
  function scrubber(canvas) {
    const ctx = canvas.getContext('2d');
    let set = null, shown = -1, want = 0;
    const nearest = (i) => {
      for (let d = 0; d < set.frames.length; d++) {
        if (set.frames[i - d]) return i - d;
        if (set.frames[i + d]) return i + d;
      }
      return -1;
    };
    const paint = () => {
      if (!set) return;
      const i = nearest(want);
      if (i < 0 || i === shown) return;
      ctx.drawImage(set.frames[i], 0, 0, canvas.width, canvas.height);
      shown = i;
    };
    return {
      get ready() { return !!set && set.loaded > 0; },
      get count() { return set ? set.frames.length : 0; },
      load(s) { set = s; canvas.width = s.w; canvas.height = s.h; shown = -1; s.onframe = paint; paint(); },
      draw(t) { if (!set) return; want = Math.round(clamp(t) * (set.frames.length - 1)); paint(); },
    };
  }
  const heroScrub = scrubber($('heroVid'));
  const turnScrub = scrubber($('turnVid'));
  const mobileClip = innerWidth < 768;
  const FRAMES = {"hero": {"n": 122, "w": 720, "h": 1260}, "turn": {"n": 96, "w": 720, "h": 1260}};
  heroScrub.load(frameSeq('hero', FRAMES.hero));
  setTimeout(() => turnScrub.load(frameSeq('turn', FRAMES.turn)), 1200);   // the hero gets the bandwidth first

  // the camera holds on each garment while the model performs its gesture
  const base = fig.querySelector('.pose');
  const heroVid = $('heroVid'), turnVid = $('turnVid');
  function focusAt(p, f0) {
    const K = [[0, f0], [.10, .30], [.24, .30], [.30, .60], [.42, .60], [.50, .86], [.62, .86]];   // moves from the first pixel of scroll
    if (p <= K[0][0]) return f0;
    for (let i = 1; i < K.length; i++) {
      // the first leg eases out so the very first wheel notch already moves the camera; later legs ease in-out between holds
      const k = seg(p, K[i - 1][0], K[i][0]);
      if (p <= K[i][0]) return lerp(K[i - 1][1], K[i][1], i === 1 ? 1 - Math.pow(1 - k, 3) : ease(k));
    }
    return K[K.length - 1][1];
  }

  let cur = 0, chapIdx = -1, turnMode = false, angle = 0;
  function render(p) {
    // camera: opens tight on cap and jacket, holds on each piece, then pulls back and slides aside
    const pan = seg(p, 0, .62);
    const out = ease(seg(p, .64, .80));

    const s0 = mobile ? 1.75 : 1.9;
    const f0 = ((mobile ? .5 : .53) - (mobile ? .19 : .17)) * vh / (H0 * s0); // cap top sits just above the headline
    let s = lerp(s0, s0 * 1.1, pan);
    let f = focusAt(p, f0);
    // on phones the figure ends as large as the space above the sheet's peek allows
    const avail = vh - PEEK - 64 - 40;                  // header above, drag hint below
    s = lerp(s, mobile ? Math.min(avail / H0, 1.2) : .88, out);
    f = lerp(f, .5, out);
    const cy = lerp(vh * (mobile ? .5 : .53), mobile ? 64 + avail / 2 : vh * .54, out);
    const x = lerp(0, mobile ? 0 : -Math.min(vw * .2, 300), out);
    const ty = cy - f * H0 * s;
    fig.style.transform = `translate3d(${-W0 / 2 + x}px, ${ty}px, 0) scale(${s})`;

    // footage: jacket opens ~0-3s, hand on the cargo ~3-5.6s, squat ~5.6-10s, timed to the camera holds
    const K = [[.035, 0], [.24, .3], [.42, .55], [.62, 1]];
    let t = 0;
    for (let i = 1; i < K.length; i++) if (p > K[i - 1][0]) t = lerp(K[i - 1][1], K[i][1], seg(p, K[i - 1][0], K[i][0]));
    heroScrub.draw(t);
    // the footage has an opaque white ground, so it only replaces the transparent cut-out once the headline is gone (p = .035)
    const vidOn = heroScrub.ready ? seg(p, .035, .05) : 0;
    const turnOn = turnScrub.ready ? seg(p, .64, .72) : 0;
    const lap = (((angle / 360) % 1) + 1) % 1;
    if (turnScrub.ready) turnScrub.draw(lap);
    heroVid.style.opacity = vidOn * (1 - turnOn);
    turnVid.style.opacity = turnOn;
    base.style.opacity = 1 - Math.max(vidOn, turnOn);
    turnMode = turnOn > .5;
    fig.classList.toggle('turn', turnMode);

    // drag hint sits under the figure once it can be turned
    const spin = $('spin');
    spin.style.left = (vw / 2 + x) + 'px';
    spin.style.top = Math.min(vh - 34, cy + .5 * H0 * s + 10) + 'px';
    spin.style.opacity = seg(p, .78, .86);

    // intro layer fades away on the first scroll
    const intro = seg(p, 0, .035);                      // headline clears within the first wheel notches
    ghost.style.opacity = 1 - intro;
    ghost.style.transform = `translateY(${-intro * 80}px) scale(${1 + intro * .06})`;
    arrL.style.opacity = arrR.style.opacity = 1 - seg(p, 0, .03);

    // timecode follows the camera run
    const run = seg(p, 0, .64);
    tl.style.opacity = Math.min(seg(p, .02, .06), 1 - seg(p, .6, .66));
    tlFill.style.width = (run * 100) + '%';
    tlKnob.style.left = (run * 100) + '%';
    tlNow.textContent = '00:' + String(Math.round(run * 11)).padStart(2, '0');

    // chapter callout follows the focus point
    const idx = f < .46 ? 0 : f < .72 ? 1 : 2;
    if (idx !== chapIdx) {
      chapIdx = idx;
      $('chapN').textContent = CHAPTERS[idx].n;
      $('chapT').textContent = CHAPTERS[idx].t;
      $('chapP').textContent = CHAPTERS[idx].p;
    }
    chap.style.opacity = clamp(seg(p, .06, .12) * (1 - seg(p, .6, .65)));

    // pack panel
    const pin = ease(seg(p, .68, .84));
    panel.style.opacity = pin;
    panel.style.transform = mobile ? `translateY(${(1 - pin) * 100}%)` : `translateX(${(1 - pin) * 48}px)`;
    panel.classList.toggle('live', pin > .9);
    panel.inert = pin <= .9;
    if (pin <= .9 && sheetOpen) setSheet(false);       // scrolling back up folds the sheet away
  }

  // ---------- mobile bottom sheet: tap the handle or header, or swipe it ----------
  let sheetOpen = false;
  function setSheet(open) {
    if (!mobile) open = false;
    sheetOpen = open;
    panel.classList.toggle('open', open);
    $('grab').setAttribute('aria-expanded', String(open));
    $('grab').setAttribute('aria-label', open ? 'Hide the pack details' : 'Show the pack details');
    if (!open) panel.scrollTop = 0;
  }
  $('grab').addEventListener('click', () => setSheet(!sheetOpen));
  $('ph').addEventListener('click', () => { if (mobile) setSheet(!sheetOpen); });
  let swipeY = null;
  panel.addEventListener('pointerdown', (e) => { if (mobile && (e.target.closest('.grab') || e.target.closest('.ph'))) swipeY = e.clientY; });
  addEventListener('pointerup', (e) => {
    if (swipeY === null) return;
    const dy = e.clientY - swipeY; swipeY = null;
    if (dy < -24) setSheet(true); else if (dy > 24) setSheet(false);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetOpen) setSheet(false); });

  // 360° turn: walks round on its own, drag to take over
  let dragX = null, idleUntil = 0, last = performance.now();
  fig.addEventListener('pointerdown', (e) => {
    if (!turnMode) return;
    dragX = e.clientX;
    fig.setPointerCapture(e.pointerId);
    fig.classList.add('grabbing');
  });
  fig.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    angle += (e.clientX - dragX) * .9;
    dragX = e.clientX;
  });
  const release = () => { dragX = null; idleUntil = performance.now() + 2500; fig.classList.remove('grabbing'); };
  fig.addEventListener('pointerup', release);
  fig.addEventListener('pointercancel', release);

  function tick(now = performance.now()) {
    const dt = Math.min(64, now - last); last = now;
    if (turnMode && dragX === null && now > idleUntil && !reduce) angle += dt * .045; // real walking pace: one 8s lap
    const target = progress();
    cur = reduce ? target : cur + (target - cur) * .12;
    if (Math.abs(target - cur) < .0002) cur = target;
    render(cur);
    requestAnimationFrame(tick);
  }

  // the experience always starts at the top of the look
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  // entrance keyframes hold opacity once finished; hand control back to the scroll
  document.querySelectorAll('.rise').forEach((el) => {
    el.addEventListener('animationend', (e) => {
      if (e.animationName === 'rise') el.classList.remove('rise');
    });
  });

  layout();
  addEventListener('resize', () => { layout(); render(cur); });
  cur = progress();
  render(cur);
  requestAnimationFrame(tick);

  // ---------- pack: the pieces picked in the theme editor, added to Shopify's cart together ----------
  const H = window.HVIT_HOME || {};
  const PACK = (H.pack || []).filter(Boolean);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => window.HvitCart ? HvitCart.money(Math.round(n * 100)) : '$' + n.toLocaleString('en-US');
  const SIZE_RE = /^(size|taille)$/i, COLOUR_RE = /^(colou?r|couleur)$/i;
  const optIdx = (p, re) => (p.options || []).findIndex((o) => re.test(String(o.name || o)));
  const items = [...document.querySelectorAll('.item')];
  const total = $('total'), atb = $('atb'), atbLbl = $('atbLbl'), chipsEl = $('chips');
  // sizes offered by at least one piece, in the order they first appear
  const PACK_SIZES = [...new Set(PACK.flatMap((p) => { const i = optIdx(p, SIZE_RE); return i < 0 ? [] : p.variants.map((v) => v.options[i]); }))];
  let packSize = PACK_SIZES.includes('M') ? 'M' : (PACK_SIZES[0] || null);
  if (PACK_SIZES.length) chipsEl.innerHTML = PACK_SIZES.map((s) => `<button type="button" class="chip" aria-pressed="${s === packSize}" data-size="${esc(s)}">${esc(s)}</button>`).join('');
  else chipsEl.closest('.sizes').hidden = true;
  // a piece's variant in the chosen size: the first one in stock (colour, finish… in Shopify's order)
  function packVariant(p) {
    const i = optIdx(p, SIZE_RE);
    const pool = i < 0 || !packSize ? p.variants : p.variants.filter((v) => v.options[i] === packSize);
    return pool.find((v) => v.available) || null;
  }
  function sum() {
    let t = 0, n = 0, out = 0;
    items.forEach((li, k) => {
      const on = li.querySelector('input').checked, p = PACK[k];
      li.classList.toggle('off', !on);
      if (!p) return;
      const v = packVariant(p);
      const price = (v || p.variants[0]).price / 100;
      li.querySelector('.price').textContent = fmt(price);
      li.querySelector('.meta .mono').textContent = !v ? (p.available ? `Not in ${packSize}` : 'Sold out')
        : v.title === 'Default Title' ? li.dataset.tag : v.title.toUpperCase();
      li.classList.toggle('na', !v);
      if (on) { n++; if (v) t += price; else out++; }
    });
    total.textContent = fmt(t);
    atb.disabled = n === 0 || out > 0;
    atbLbl.textContent = n === 0 ? 'Select a piece' : out ? `Not available in ${packSize}` : n === items.length && n > 1 ? 'Add pack to bag' : `Add ${n} to bag`;
    return n;
  }
  items.forEach((li) => li.querySelector('input').addEventListener('change', sum));
  chipsEl.addEventListener('click', (e) => {
    const c = e.target.closest('.chip');
    if (!c) return;
    packSize = c.dataset.size;
    chipsEl.querySelectorAll('.chip').forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
    sum();
  });
  sum();

  atb.addEventListener('click', () => {
    if (!sum() || atb.disabled || !window.HvitCart) return;
    const lines = items.map((li, k) => li.querySelector('input').checked && PACK[k] && packVariant(PACK[k]))
      .filter(Boolean).map((v) => ({ id: v.id, quantity: 1 }));
    atb.disabled = true;
    atbLbl.textContent = 'Adding…';
    HvitCart.add(lines)
      .then(() => { atbLbl.textContent = 'Added'; hdr.classList.remove('away'); })
      .catch((e) => { atbLbl.textContent = e.message; })
      .finally(() => setTimeout(sum, 1600));
  });

  // ---------- loader ----------
  const loader = $('loader'), loadCount = $('loadCount');
  function endLoader() {
    loader.classList.add('done');
    document.body.classList.remove('loading');
  }
  if (reduce) endLoader();
  else {
    const t0 = performance.now();
    (function count(now) {
      const k = clamp((now - t0) / 1700);                // counts up while the blocks travel (last one lands ~1.7s)
      loadCount.textContent = String(Math.round(ease(k) * 100)).padStart(3, '0');
      if (k < 1) requestAnimationFrame(count);
    })(t0);
    setTimeout(endLoader, 2100);                         // a short hold on the whole picture, then it lifts away
  }

  // ---------- collection look switcher ----------
  const LOOKS = [
    { t: 'Arctic Study', p: '3 pieces' },
    { t: 'Night Shift',  p: '3 pieces' },
    { t: 'Grey Matter',  p: '3 pieces' },
  ];
  const outfits = [...document.querySelectorAll('.center .outfit')];
  const JACKETS = [window.HVIT_ASSET_BASE + 'coll-jacket-1.webp', window.HVIT_ASSET_BASE + 'coll-jacket-2.webp', window.HVIT_ASSET_BASE + 'coll-jacket-3.webp'];
  // where each flat jacket sits on the mannequin, as fractions of the mannequin box (measured from the renders)
  const LAND = [[.05, .15, .90, .40], [.05, .15, .90, .40], [.20, .15, .60, .42]];
  const sidePrev = $('sidePrev'), sideNext = $('sideNext');
  const center = $('center'), looksEl = $('looks'), flyIn = $('flyIn'), flyOut = $('flyOut');
  const nOut = outfits.length;
  let active = 0, busy = false;
  JACKETS.forEach((src) => { const i = new Image(); i.src = src; });
  function setSide(btn, i) {
    const img = btn.querySelector('img');
    btn.classList.add('fade');
    setTimeout(() => { img.src = JACKETS[i]; btn.classList.remove('fade'); }, reduce ? 0 : 300);
  }
  function placeLooks() {
    outfits.forEach((img, i) => img.classList.toggle('on', i === active));
    setSide(sidePrev, (active - 1 + nOut) % nOut);
    setSide(sideNext, (active + 1) % nOut);
    $('lookN').textContent = String(active + 1).padStart(2, '0');
    $('lookT').textContent = LOOKS[active].t;
    $('lookP').textContent = LOOKS[active].p;
  }
  // rect of an element relative to the looks container
  function rectIn(el) {
    const a = el.getBoundingClientRect(), o = looksEl.getBoundingClientRect();
    return { x: a.left - o.left, y: a.top - o.top, w: a.width, h: a.height };
  }
  function landRect(i) {
    const c = rectIn(center), [l, t, w, h] = LAND[i];
    return { x: c.x + l * c.w, y: c.y + t * c.h, w: w * c.w, h: h * c.h };
  }
  const place = (r) => `translate(${r.x}px, ${r.y}px) scale(${r.w / 100}, ${r.h / 100})`;
  function fly(img, src, from, to, o0, o1, delay) {
    img.src = src;
    return img.animate([
      { transform: place(from), opacity: o0 },
      { transform: place(to), opacity: o1 },
    ], { duration: 720, delay, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }).finished;
  }
  async function goLook(i) {
    const next = (i + nOut) % nOut;
    if (next === active || busy) return;
    const dir = i > active || (active === nOut - 1 && next === 0 && i !== active - 1) ? 1 : -1;
    const prev = active;
    active = next;
    $('lookN').textContent = String(active + 1).padStart(2, '0');
    $('lookT').textContent = LOOKS[active].t;
    $('lookP').textContent = LOOKS[active].p;
    if (reduce || !looksEl.offsetWidth) { placeLooks(); return; }
    busy = true;
    // phones hide the side ghosts: jackets then enter and leave from the screen edges
    const sideRect = (btn, side) => {
      if (getComputedStyle(btn).display !== 'none') return rectIn(btn);
      const l = landRect(next), W = looksEl.offsetWidth;
      return { x: side > 0 ? W + 10 : -l.w - 10, y: l.y, w: l.w, h: l.h };
    };
    const inFrom = dir > 0 ? sideRect(sideNext, 1) : sideRect(sidePrev, -1);
    const outTo = dir > 0 ? sideRect(sidePrev, -1) : sideRect(sideNext, 1);
    (dir > 0 ? sideNext : sidePrev).classList.add('fade');
    // the worn jacket peels off the mannequin and drifts to the far side...
    outfits[prev].classList.remove('on');
    const leaving = fly(flyOut, JACKETS[prev], landRect(prev), outTo, 1, .16, 0);
    // ...while the next one travels in from the other side and lands on the body
    await fly(flyIn, JACKETS[next], inFrom, landRect(next), .16, 1, 160);
    outfits[next].classList.add('on');
    await leaving;
    setTimeout(() => { flyIn.getAnimations().forEach((a) => a.cancel()); flyOut.getAnimations().forEach((a) => a.cancel()); }, 260);
    placeLooks();
    busy = false;
  }
  sidePrev.addEventListener('click', () => goLook(active - 1));
  sideNext.addEventListener('click', () => goLook(active + 1));
  $('prevLook').addEventListener('click', () => goLook(active - 1));
  $('nextLook').addEventListener('click', () => goLook(active + 1));
  $('coll').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') goLook(active - 1);
    if (e.key === 'ArrowRight') goLook(active + 1);
  });
  let swipeX = null;
  $('looks').addEventListener('pointerdown', (e) => { swipeX = e.clientX; });
  $('looks').addEventListener('pointerup', (e) => {
    if (swipeX !== null && Math.abs(e.clientX - swipeX) > 40) goLook(active + (e.clientX < swipeX ? 1 : -1));
    swipeX = null;
  });
  placeLooks();

  // ---------- editorial: the closed jacket parts along the zip to reveal the street shot ----------
  const edz = $('edz'), edzImg = $('edzImg'), edzTee = $('edzTee'), halfL = $('halfL'), halfR = $('halfR'), edzCap = $('edzCap');
  let edzCur = 0;
  (function edzTick() {
    const r = edz.getBoundingClientRect();
    const target = clamp(-r.top / (r.height - innerHeight));
    edzCur = reduce ? target : edzCur + (target - edzCur) * .14;
    const open = ease(seg(edzCur, .08, .62));
    // a slight push-in as the hands pull, then each half slides out past its edge
    const push = 1 + .06 * open;
    halfL.style.transform = `translateX(${-open * 112}%) scale(${push})`;   // 112% clears the 6% push-in plus the shadow
    halfR.style.transform = `translateX(${open * 112}%) scale(${push})`;
    edzTee.style.opacity = 1 - ease(seg(edzCur, .06, .22));   // the tee dissolves as the halves start to part
    edzImg.style.transform = `scale(${lerp(1.22, 1, ease(seg(edzCur, .08, .85)))})`;
    edzCap.style.opacity = seg(edzCur, .7, .9);
    requestAnimationFrame(edzTick);
  })();

  // ---------- featured piece: the product picked in the theme editor ----------
  const F = (window.HVIT_HOME || {}).featured;
  if (F && F.variants && $('pdpAtb')) {
    const pdpImg = $('pdpImg'), pdpLbl = $('pdpLbl'), qVal = $('qVal'), pdpAtb = $('pdpAtb'), pdpMsg = $('pdpMsg');
    const FC = optIdx(F, COLOUR_RE), FS = optIdx(F, SIZE_RE);
    const vals = (i) => [...new Set(F.variants.map((v) => v.options[i]))];
    const first = F.variants.find((v) => v.available) || F.variants[0];
    let qty = 1, fCol = FC < 0 ? null : first.options[FC], fSize = null;
    const match = (c, s) => F.variants.filter((v) => (FC < 0 || v.options[FC] === c) && (FS < 0 || s == null || v.options[FS] === s));
    const fVariant = () => { const m = match(fCol, FS < 0 ? null : fSize); return m.find((v) => v.available) || m[0] || first; };
    if (FC < 0) $('pdpColourOpt').hidden = true;
    else $('sw').innerHTML = vals(FC).map((c) => `<button type="button" aria-pressed="false" aria-label="${esc(c)}" title="${esc(c)}" data-name="${esc(c)}" style="background:${(window.HvitSwatch && HvitSwatch(c)) || '#C9C9C9'}"></button>`).join('');
    if (FS < 0) $('pdpSizeOpt').hidden = true;
    function fRender() {
      if (FC >= 0) {
        const swName = $('swName');
        if (swName) swName.textContent = fCol;
        $('sw').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.name === fCol)));
      }
      if (FS >= 0) {
        if (fSize && !match(fCol, fSize).some((v) => v.available)) fSize = null;   // that size is sold out in the new colour
        $('pdpChips').innerHTML = vals(FS).map((s) => {
          const ok = match(fCol, s).some((v) => v.available);
          return `<button type="button" class="chip${ok ? '' : ' out'}" aria-pressed="${s === fSize}" data-size="${esc(s)}"${ok ? '' : ' aria-disabled="true"'}>${esc(s)}</button>`;
        }).join('');
      }
      const v = fVariant();
      $('pdpPrice').textContent = fmt(v.price / 100);
      const withImg = (v.featured_image && v) || (FC >= 0 && F.variants.find((x) => x.options[FC] === fCol && x.featured_image));
      if (pdpImg && withImg) { const src = withImg.featured_image.src; pdpImg.src = src + (src.includes('?') ? '&' : '?') + 'width=1200'; }
      const needSize = FS >= 0 && !fSize;
      pdpLbl.textContent = needSize ? 'Select a size' : v.available ? `Add to bag — ${fmt(v.price / 100 * qty)}` : 'Sold out';
      pdpAtb.disabled = !needSize && !v.available;
    }
    $('sw').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { fCol = b.dataset.name; fRender(); } });
    $('pdpChips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b || b.getAttribute('aria-disabled')) return;
      fSize = b.dataset.size; pdpMsg.textContent = ''; fRender();
    });
    $('qMinus').addEventListener('click', () => { qty = Math.max(1, qty - 1); qVal.textContent = qty; fRender(); });
    $('qPlus').addEventListener('click', () => { qty = Math.min(9, qty + 1); qVal.textContent = qty; fRender(); });
    pdpAtb.addEventListener('click', () => {
      if (FS >= 0 && !fSize) { pdpMsg.textContent = 'Choose a size first'; return; }
      const v = fVariant();
      if (!v.available || !window.HvitCart) return;
      pdpAtb.disabled = true;
      pdpLbl.textContent = 'Adding…';
      HvitCart.add([{ id: v.id, quantity: qty }])
        .then(() => { pdpLbl.textContent = 'Added'; pdpMsg.textContent = ''; hdr.classList.remove('away'); })
        .catch((e) => { pdpMsg.textContent = e.message; })
        .finally(() => setTimeout(fRender, 1400));
    });
    fRender();
  }

  // ---------- announcement bar: rotates every 4.5s, folds away once the page scrolls ----------
  const notes = [...document.querySelectorAll('.topbar p')];
  let note = 0;
  if (!reduce) setInterval(() => {
    const cur = notes[note];
    note = (note + 1) % notes.length;
    cur.classList.replace('on', 'out');
    notes[note].classList.remove('out');
    notes[note].classList.add('on');
    setTimeout(() => cur.classList.remove('out'), 700);
  }, 4500);
  addEventListener('scroll', () => document.body.classList.toggle('scrolled', scrollY > 40), { passive: true });

  // ---------- new in: quick add straight into Shopify's cart (a size picker first when there is a choice) ----------
  document.querySelectorAll('#grid .dots i[data-c]').forEach((i) => {
    if (!i.style.background && window.HvitSwatch) i.style.background = HvitSwatch(i.dataset.c) || '#C9C9C9';
  });
  document.querySelectorAll('#grid .card').forEach((card) => {
    const btn = card.querySelector('button.quick');
    if (!btn) return;
    const label = btn.textContent, pick = card.querySelector('.qpick');
    const fold = () => { if (pick) { pick.hidden = true; btn.hidden = false; btn.setAttribute('aria-expanded', 'false'); } };
    const flash = (text) => { fold(); btn.textContent = text; setTimeout(() => { btn.textContent = label; }, 1800); };
    const addId = (id, el) => {
      if (!window.HvitCart) return;
      el.disabled = true;
      HvitCart.add([{ id: +id, quantity: 1 }])
        .then(() => { flash('Added ✓'); hdr.classList.remove('away'); })
        .catch((e) => flash(e.message.length < 34 ? e.message : 'Sold out'))
        .finally(() => { el.disabled = false; });
    };
    btn.addEventListener('click', () => {
      if (btn.dataset.variant) return addId(btn.dataset.variant, btn);
      if (!pick) return;
      pick.hidden = false; btn.hidden = true; btn.setAttribute('aria-expanded', 'true');
      const firstOk = pick.querySelector('button:not([disabled])');
      if (firstOk) firstOk.focus({ preventScroll: true });
    });
    if (pick) {
      pick.addEventListener('click', (e) => { const b = e.target.closest('[data-variant]'); if (b) addId(b.dataset.variant, b); });
      pick.addEventListener('keydown', (e) => { if (e.key === 'Escape') { fold(); btn.focus(); } });
      card.addEventListener('mouseleave', fold);
    }
  });

  // ---------- drop countdown (local midnight, 12 December) ----------
  const dropAt = new Date(2026, 11, 12, 0, 0, 0).getTime();
  const pad2 = (n) => String(n).padStart(2, '0');
  (function clockTick() {
    const left = Math.max(0, dropAt - Date.now());
    const s = Math.floor(left / 1000);
    $('cD').textContent = pad2(Math.floor(s / 86400));
    $('cH').textContent = pad2(Math.floor(s / 3600) % 24);
    $('cM').textContent = pad2(Math.floor(s / 60) % 60);
    $('cS').textContent = pad2(s % 60);
    if (left > 0) setTimeout(clockTick, 1000);
  })();

  // ---------- drop alert: saved as a Shopify customer tagged drop-12-12 (Customers, Shopify Email) ----------
  const notifyForm = $('notify'), notifyMsg = $('notifyMsg');
  const notifyOk = () => { notifyMsg.textContent = 'You’re on the list. See you on 12.12.'; notifyMsg.className = 'ok'; };
  if (notifyForm.querySelector('[data-posted]')) notifyOk();
  notifyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notifyMsg.textContent = 'That email doesn’t look right — check it and try again.';
      notifyMsg.className = 'ok';
      return;
    }
    const b = notifyForm.querySelector('button[type="submit"]');
    b.disabled = true;
    (window.HvitSubscribe ? HvitSubscribe(notifyForm) : Promise.reject())
      .then(() => { notifyForm.reset(); notifyOk(); })
      .catch(() => { notifyMsg.textContent = 'Could not sign you up just now, try again.'; notifyMsg.className = 'ok'; })
      .finally(() => { b.disabled = false; });
  });
})();
