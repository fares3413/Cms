
(() => {
  const $ = (id) => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const fmt = (n) => {
    const f = window.HVIT_MONEY;
    if (!f) return '$' + n.toLocaleString('en-US');
    const num = (d, th, dec) => { const [i, fr] = n.toFixed(d).split('.'); const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, th); return fr ? g + dec + fr : g; };
    return f.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => ({
      amount_no_decimals: num(0, ',', '.'),
      amount_with_comma_separator: num(2, '.', ','),
      amount_no_decimals_with_comma_separator: num(0, '.', ','),
      amount_with_apostrophe_separator: num(2, "'", '.'),
    })[k] || num(2, ',', '.'));
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  document.documentElement.classList.add('js');

  // ---------- product data (in the Shopify theme this comes from the product object) ----------
  const P = window.HVIT_PRODUCT;
  const PRODUCT = P ? { name: P.title, price: P.price / 100 } : { name: 'Shag Fur Jacket', price: 490 };
  const COLOURS = {
    white: { label: 'White', thumb: window.HVIT_ASSET_BASE + 'jacket.webp', stock: { XS: 4, S: 2, M: 9, L: 6, XL: 0 } },
    black: { label: 'Black', thumb: window.HVIT_ASSET_BASE + 'coll-jacket-2.webp', stock: { XS: 0, S: 5, M: 3, L: 1, XL: 4 } },
  };
  const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
  let colour = 'white', size = null;

  // ---------- Shopify: colours, sizes and stock come from this product's options and variants ----------
  const VARIANT = {};
  const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ck = (c) => slug(c) || 'default';
  if (P && P.variants && P.variants.length) {
    const names = (P.options || []).map((o) => String(o.name || o).toLowerCase());
    const ci = names.findIndex((n) => /colou?r|couleur/.test(n));
    const si = names.findIndex((n) => /size|taille/.test(n));
    const uniq = (i) => [...new Set(P.variants.map((v) => v.options[i]))];
    const cols = ci >= 0 ? uniq(ci) : [''];
    const sizes = si >= 0 ? uniq(si) : ['One size'];
    SIZES.splice(0, SIZES.length, ...sizes);
    Object.keys(COLOURS).forEach((k) => delete COLOURS[k]);
    const fImg = (v) => v && v.featured_image && v.featured_image.src;
    cols.forEach((c) => {
      const vs = P.variants.filter((v) => ci < 0 || v.options[ci] === c);
      const stockMap = {};
      sizes.forEach((s) => {
        const m = vs.filter((v) => si < 0 || v.options[si] === s);
        const v = m.find((x) => x.available) || m[0];       // other options (finish, length…) take the first one in stock
        if (v) VARIANT[ck(c) + '|' + s] = v;
        stockMap[s] = v && v.available ? 9 : 0;
      });
      const img = fImg(vs.find(fImg));
      COLOURS[ck(c)] = { label: c, img, thumb: img || P.featured_image || '', stock: stockMap };
    });
    const HEX = { white: '#F1EFEA', black: '#141414', grey: '#8A8A8A', gray: '#8A8A8A', graphite: '#3A3A3A', charcoal: '#333', silver: '#C4C4C4',
      olive: '#59603F', khaki: '#A59B6D', green: '#3C6B47', navy: '#1D2738', blue: '#2C4F8F', cobalt: '#1F47B8', red: '#B3261E', pink: '#E7B6C4',
      orange: '#E0782F', yellow: '#ECD24A', acid: '#C8E632', purple: '#5D3F87', brown: '#5B4030', beige: '#D8C9AE', cream: '#EFE6D2',
      ecru: '#E9E2D0', sand: '#CBB994', noir: '#141414', blanc: '#F1EFEA', gris: '#8A8A8A' };
    const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    const swatch = (c) => {
      const k = ck(c), words = slug(c).split('-');
      const hex = HEX[slug(c)] || HEX[words.find((w) => HEX[w])];
      const bg = hex ? `background:${hex}` : COLOURS[k].img ? `background:#DDD url('${COLOURS[k].img}') center/cover` : `background:hsl(0 0% ${30 + (k.length * 17) % 50}%)`;
      return `<button type="button" aria-pressed="${k === colour}" aria-label="${esc(c)}" title="${esc(c)}" data-colour="${k}" style="${bg}"></button>`;
    };
    colour = Object.keys(COLOURS).find((k) => SIZES.some((s) => COLOURS[k].stock[s])) || Object.keys(COLOURS)[0];
    $('swatches').innerHTML = $('floatDots').innerHTML = cols.map(swatch).join('');
    $('colourName').textContent = COLOURS[colour].label;
    if (ci < 0) { $('swatches').closest('.opt').style.display = 'none'; $('floatDots').style.display = 'none'; }
    if (si < 0 && COLOURS[colour].stock['One size']) size = 'One size';
  }
  const hvitVariant = () => VARIANT[colour + '|' + (size || SIZES.find((s) => COLOURS[colour].stock[s]) || SIZES[0])];
  const hvitPrice = () => { const v = hvitVariant(); return v ? v.price / 100 : PRODUCT.price; };

  // ---------- 1. 3D stage: the scene tilts with the pointer (or the phone), layers sit at different depths ----------
  const stage = $('stage'), world = $('world');
  let tx = 0, ty = 0, cx = 0, cy = 0;
  if (!reduce) {
    if (finePointer) {
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - .5;
        ty = (e.clientY - r.top) / r.height - .5;
      });
      stage.addEventListener('pointerleave', () => { tx = ty = 0; });
    } else {
      addEventListener('deviceorientation', (e) => {
        if (e.gamma == null) return;
        tx = clamp(e.gamma / 40, -.5, .5); ty = clamp((e.beta - 45) / 60, -.5, .5);
      });
    }
    (function tilt() {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      const sy = Math.min(1, scrollY / innerHeight);   // the stage sinks back as you leave it
      world.style.transform = `rotateY(${cx * 14}deg) rotateX(${-cy * 9 + sy * 6}deg) translateZ(${-sy * 120}px)`;
      requestAnimationFrame(tilt);
    })();
  }

  // hotspots: a zoomed slice of the packshot, placed beside the + that was tapped
  const SPOTS = [
    ['Collar', 'A wide shawl collar that stands on its own and frames the face, even zipped to the top.', '50% 6%'],
    ['Two-way zip', 'Heavy metal zip that opens from the top or the hem, so you can sit down without it riding up.', '50% 48%'],
    ['Hidden pockets', 'Two side-seam pockets lost in the pile. Deep enough for a phone, invisible from the front.', '22% 72%'],
    ['45 mm pile', 'Long, soft modacrylic fibres with grey tips. Brushed by hand before it leaves the workshop.', '86% 88%'],
  ];
  const zoom = $('zoom'), hots = [...document.querySelectorAll('.hot')];
  let openSpot = -1;
  function showSpot(i) {
    hots.forEach((h, k) => h.setAttribute('aria-expanded', String(k === i)));
    if (i < 0 || i === openSpot) { openSpot = -1; zoom.classList.remove('on'); hots.forEach((h) => h.setAttribute('aria-expanded', 'false')); return; }
    openSpot = i;
    const [t, p, pos] = SPOTS[i];
    $('zoomT').textContent = t; $('zoomP').textContent = p;
    $('lens').style.backgroundImage = 'url(' + window.HVIT_ASSET_BASE + 'jacket.webp)';
    $('lens').style.backgroundPosition = pos;
    const hr = hots[i].getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const right = hr.left - sr.left < sr.width / 2;
    const w = Math.min(300, innerWidth * .78);
    let left = right ? hr.right - sr.left + 12 : hr.left - sr.left - w - 12;
    left = clamp(left, 12, sr.width - w - 12);
    zoom.style.left = left + 'px';
    zoom.style.top = clamp(hr.top - sr.top - 40, 90, sr.height - 360) + 'px';
    zoom.classList.add('on');
  }
  hots.forEach((h, i) => h.addEventListener('click', (e) => { e.stopPropagation(); showSpot(i); }));
  stage.addEventListener('click', (e) => { if (!e.target.closest('.zoom')) showSpot(-1); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') showSpot(-1); });

  if ($('turn')) {
  // ---------- 2. 360° turn: the walking clip is the turntable; drag scrubs it, idle it walks on its own ----------
  const spin = $('spin'), turn = $('turn');
  let lap = 0, dragX = null, idleUntil = 0, spinVisible = false, ready = false, last = performance.now();
  fetch(window.HVIT_ASSET_BASE + 'clip-turn.mp4').then((r) => r.blob()).then((b) => {   // a blob URL seeks reliably frame by frame
    turn.src = URL.createObjectURL(b);
    turn.addEventListener('loadeddata', () => { ready = true; }, { once: true });
  }).catch(() => {});
  spin.addEventListener('pointerdown', (e) => { dragX = e.clientX; spin.setPointerCapture(e.pointerId); spin.classList.add('grab'); });
  spin.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    lap += (e.clientX - dragX) / spin.clientWidth * .9;
    dragX = e.clientX;
  });
  const release = () => { dragX = null; idleUntil = performance.now() + 2200; spin.classList.remove('grab'); };
  spin.addEventListener('pointerup', release);
  spin.addEventListener('pointercancel', release);
  new IntersectionObserver(([en]) => { spinVisible = en.isIntersecting; }).observe(spin);
  (function spinTick(now) {
    requestAnimationFrame(spinTick);
    const dt = Math.min(64, now - last); last = now;
    if (!spinVisible || !ready) return;
    if (dragX === null && now > idleUntil && !reduce) lap += dt / 8000;   // one walking lap every 8s
    const l = ((lap % 1) + 1) % 1;
    const t = l * (turn.duration - .05);
    if (!turn.seeking && Math.abs(turn.currentTime - t) > .02) turn.currentTime = t;
    $('deg').textContent = String(Math.round(l * 360)).padStart(3, '0') + '°';
    $('dialDot').style.left = (l * 100) + '%';
  })(last);

  }

  // ---------- product photos (every product without the 3D showcase) ----------
  const galTrack = $('galTrack');
  if (galTrack) {
    const figs = [...galTrack.children], gn = figs.length, galN = $('galN');
    const at = () => Math.round(galTrack.scrollLeft / Math.max(1, galTrack.clientWidth));
    const count = () => { if (galN) galN.textContent = `${String(at() + 1).padStart(2, '0')} / ${String(gn).padStart(2, '0')}`; };
    const go = (i) => galTrack.scrollTo({ left: ((i + gn) % gn) * galTrack.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    galTrack.addEventListener('scroll', count, { passive: true });
    galTrack.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') go(at() - 1); if (e.key === 'ArrowRight') go(at() + 1); });
    if ($('galPrev')) $('galPrev').addEventListener('click', () => go(at() - 1));
    if ($('galNext')) $('galNext').addEventListener('click', () => go(at() + 1));
    count();
    window.hvitGalleryTo = (mediaId) => { const k = figs.findIndex((f) => f.dataset.media == mediaId); if (k >= 0) go(k); };
  }

  // ---------- sizes, stock, colour ----------
  const sizesEl = $('sizes'), stock = $('stock'), atbLbl = $('atbLbl'), floatSize = $('floatSize');
  function renderSizes() {
    const st = COLOURS[colour].stock;
    if (size && !st[size]) size = null;                 // the chosen size may not exist in the new colour
    sizesEl.innerHTML = SIZES.map((s) =>
      `<button type="button" class="size${st[s] ? '' : ' out'}" aria-pressed="${s === size}" data-size="${s}" aria-label="${s}${st[s] ? '' : ', sold out'}">${s}</button>`).join('');
    floatSize.innerHTML = '<option value="">Size</option>' + SIZES.map((s) => `<option value="${s}"${st[s] ? '' : ' disabled'}${s === size ? ' selected' : ''}>${s}${st[s] ? '' : ' — sold out'}</option>`).join('');
    updateBuy();
  }
  function updateBuy() {
    const st = COLOURS[colour].stock;
    $('sizeName').textContent = size ? `— ${size}` : '';
    $('notifyLink').style.display = 'none';
    if (!size) stock.textContent = '';
    else if (st[size] <= 2) stock.innerHTML = `<span class="dot"></span>Only ${st[size]} left in ${size}`;
    else stock.textContent = 'In stock, ready to ship';
    atbLbl.textContent = size ? `Add to bag — ${fmt(hvitPrice())}` : 'Select a size';
    if (P) document.querySelectorAll('[data-hv-price]').forEach((e) => { e.textContent = fmt(hvitPrice()); });
    floatSize.value = size || '';
    document.dispatchEvent(new Event('hvit:size'));
  }
  function pickSize(s) {
    if (!COLOURS[colour].stock[s]) {
      size = null; updateBuy();
      sizesEl.querySelectorAll('.size').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      stock.textContent = `${s} is sold out in ${COLOURS[colour].label.toLowerCase()}`;
      $('notifyLink').style.display = 'block';
      hvitRestock(s);
      return;
    }
    size = s;
    sizesEl.querySelectorAll('.size').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.size === s)));
    updateBuy();
  }
  sizesEl.addEventListener('click', (e) => { const b = e.target.closest('.size'); if (b) pickSize(b.dataset.size); });
  floatSize.addEventListener('change', () => { if (floatSize.value) pickSize(floatSize.value); });
  function setColour(c) {
    if (c === colour) return;
    colour = c;
    document.querySelectorAll('[data-colour]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.colour === c)));
    $('colourName').textContent = COLOURS[c].label;
    renderSizes();
    const v = hvitVariant();                             // photos follow the colour
    if (v && v.featured_media && window.hvitGalleryTo) hvitGalleryTo(v.featured_media.id);
    const mi = document.querySelector('.media-mode .model img');
    if (mi && COLOURS[c].img) mi.src = COLOURS[c].img;
  }
  document.querySelectorAll('[data-colour]').forEach((b) => b.addEventListener('click', () => setColour(b.dataset.colour)));

  // ---------- back-in-stock alert: a Shopify customer tagged restock-<product>-<colour>-<size> ----------
  const restock = $('notifyLink');
  function hvitRestock(s) {
    if (!restock || restock.tagName !== 'FORM') return;
    const v = VARIANT[colour + '|' + s], col = COLOURS[colour].label;
    $('restockTags').value = ['restock', ['restock', P ? P.handle : 'product', slug(col), slug(s)].filter(Boolean).join('-'), v ? 'restock-v' + v.id : ''].filter(Boolean).join(',');
    $('restockT').textContent = `${s}${col ? ' in ' + col : ''} is sold out. Get an email when it's back.`;
    $('restockOk').hidden = true;
    $('restockRow').hidden = false;
  }
  if (restock && restock.tagName === 'FORM') restock.addEventListener('submit', (e) => {
    e.preventDefault();
    const em = restock.querySelector('input[type="email"]');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em.value.trim())) { $('restockT').textContent = 'Check your email address and try again.'; em.focus(); return; }
    const b = restock.querySelector('button[type="submit"]');
    b.disabled = true;
    (window.HvitSubscribe ? HvitSubscribe(restock) : Promise.reject())
      .then(() => { $('restockOk').hidden = false; $('restockRow').hidden = true; })
      .catch(() => { $('restockT').textContent = 'Could not save that just now, try again.'; })
      .finally(() => { b.disabled = false; });
  });

  function buy() {
    if (!size) {                                         // take them to the sizes instead of failing silently
      $('buy').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      if (!reduce) sizesEl.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 320, delay: 500 });
      stock.textContent = 'Choose a size first';
      return;
    }
    const hv = hvitVariant();
    if (!hv || !window.HvitCart) { stock.textContent = 'This one is not available right now'; return; }
    $('atb').disabled = $('floatGo').disabled = true;
    HvitCart.add([{ id: hv.id, quantity: 1 }])
      .then(() => { stock.textContent = 'Added to your bag'; })
      .catch((e) => { stock.textContent = e.message; })
      .finally(() => { $('atb').disabled = $('floatGo').disabled = false; });
  }
  $('atb').addEventListener('click', buy);
  $('floatGo').addEventListener('click', buy);

  // ---------- 6. floating bar: shows once the buy panel is out of view, hides over the footer ----------
  const float = $('float');
  let panelGone = false, footIn = false;
  const syncFloat = () => float.classList.toggle('show', panelGone && !footIn);
  new IntersectionObserver(([en]) => { panelGone = !en.isIntersecting && en.boundingClientRect.top < 0; syncFloat(); }).observe($('atb'));
  new IntersectionObserver(([en]) => { footIn = en.isIntersecting; syncFloat(); }).observe(document.querySelector('.foot'));

  // ---------- 3. story: each scene wipes up over the last, its photo settling as it lands ----------
  const story = $('story'), scenes = story ? [...story.querySelectorAll('.scene')] : [];
  let storyCur = 0;
  if (story) (function storyTick() {
    requestAnimationFrame(storyTick);
    const r = story.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const target = clamp(-r.top / (r.height - innerHeight)) * (scenes.length - 1);
    storyCur = reduce ? target : storyCur + (target - storyCur) * .12;
    scenes.forEach((s, i) => {
      const k = i === 0 ? 1 : clamp(storyCur - (i - 1));             // 0 → hidden below, 1 → fully in
      const e = 1 - Math.pow(1 - k, 3);
      s.style.clipPath = `inset(${(1 - e) * 100}% 0 0 0)`;
      s.querySelector('img').style.transform = `scale(${1.18 - .18 * e}) translateY(${(1 - e) * -6}%)`;
      const cap = s.querySelector('.cap');
      cap.style.opacity = clamp(k * 2 - .6);
      cap.style.transform = `translateY(${(1 - k) * 40}px)`;
    });
    $('storyCount').textContent = `0${Math.min(scenes.length, Math.round(storyCur) + 1)} / 0${scenes.length}`;
  })();

  // ---------- 5. complete the look: the products picked in the theme editor, added to Shopify's cart ----------
  const LOOK = (window.HVIT_LOOK || []).filter(Boolean);
  const tags = [...document.querySelectorAll('.tag')];
  if (LOOK.length && $('lookAtb')) {
    const escL = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    const sizeAt = (p) => (p.options || []).findIndex((o) => /^(size|taille)$/i.test(String(o.name || o)));
    // a piece in the size picked above when it comes in that size, else its first variant in stock
    const lookVariant = (p) => {
      const i = sizeAt(p);
      const same = i >= 0 && size ? p.variants.filter((v) => v.options[i] === size && v.available) : [];
      return same[0] || p.variants.find((v) => v.available) || null;
    };
    const needsSize = (p) => sizeAt(p) >= 0 && !size;
    const renderLook = () => {
      const on = tags.map((t) => t.getAttribute('aria-pressed') === 'true');
      let sum = 0, n = 0;
      $('lookList').innerHTML = LOOK.map((p, i) => {
        const v = lookVariant(p);
        if (on[i] && v) { sum += v.price; n++; }
        const note = !v ? 'Sold out' : needsSize(p) ? 'pick your size above' : v.title === 'Default Title' ? '' : v.title;
        return `<li class="${on[i] && v ? '' : 'off'}"><span>${escL(p.title)}${note ? ` <em class="mono">${escL(note)}</em>` : ''}</span><span class="mono">${v ? fmt(v.price / 100) : '—'}</span></li>`;
      }).join('');
      $('lookTotal').textContent = fmt(sum / 100);
      $('lookLbl').textContent = n === LOOK.length && n > 1 ? 'Add the look' : n ? `Add ${n} piece${n > 1 ? 's' : ''}` : 'Pick a piece';
      tags.forEach((t, i) => { t.querySelector('.pin').textContent = on[i] ? '✓' : '+'; });
    };
    tags.forEach((t) => t.addEventListener('click', () => { t.setAttribute('aria-pressed', String(t.getAttribute('aria-pressed') !== 'true')); renderLook(); }));
    document.addEventListener('hvit:size', renderLook);
    $('lookAtb').addEventListener('click', () => {
      const picks = LOOK.filter((p, i) => tags[i].getAttribute('aria-pressed') === 'true' && lookVariant(p));
      if (!picks.length || !window.HvitCart) return;
      if (picks.some(needsSize)) { buy(); return; }          // buy() takes them to the sizes when none is chosen
      $('lookAtb').disabled = true;
      $('lookLbl').textContent = 'Adding…';
      HvitCart.add(picks.map((p) => ({ id: lookVariant(p).id, quantity: 1 })))
        .then(() => { $('lookLbl').textContent = 'Added'; })
        .catch((e) => { $('lookLbl').textContent = e.message; })
        .finally(() => setTimeout(() => { $('lookAtb').disabled = false; renderLook(); }, 1600));
    });
    renderLook();
  }

  // ---------- size guide ----------
  const guide = $('guide');
  const openGuide = (e) => {
    if (e) e.preventDefault();
    let hit = null;
    guide.querySelectorAll('tbody tr').forEach((tr) => {
      const on = !!size && tr.dataset.size.toLowerCase() === String(size).toLowerCase();
      tr.classList.toggle('on', on);
      if (on) hit = tr;
    });
    const pick = $('guidePick');
    if (pick) { pick.hidden = !hit; if (hit) pick.textContent = `Your pick: ${size}`; }
    guide.showModal();
    if (hit) hit.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  $('openGuide').addEventListener('click', openGuide);
  document.querySelectorAll('[data-guide]').forEach((a) => a.addEventListener('click', openGuide));
  $('closeGuide').addEventListener('click', () => guide.close());
  guide.addEventListener('click', (e) => { if (e.target === guide) guide.close(); });

  // ---------- header: the bar folds away, the header hides while reading down ----------
  const hdr = document.querySelector('.hdr');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    document.body.classList.toggle('scrolled', y > 40);
    if (y > 200 && y > lastY + 4) hdr.classList.add('away');
    else if (y < lastY - 4) hdr.classList.remove('away');
    lastY = y;
  }, { passive: true });

  // ---------- reveals ----------
  const rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1 });
    rvs.forEach((el) => io.observe(el));
  } else rvs.forEach((el) => el.classList.add('in'));

  // ---------- 4. touch the fur ----------
  // A low-res "flow field" remembers where and which way the pile was brushed and springs back each frame;
  // the image is then smeared along that field so the fibres look combed, with a sheen where they lie flat.
  (function furTouch() {
    const sec = $('touch'), cv = $('furGl'), palm = $('palm');
    if (!sec) return;
    const gl = !reduce && cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return;                                     // no WebGL or reduced motion: the still photo stays
    const VS = 'attribute vec2 p; varying vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
    const FLOW = `precision highp float;
      varying vec2 uv; uniform sampler2D prev; uniform vec2 mouse, vel; uniform float aspect, radius, decay;
      void main(){
        vec4 c = texture2D(prev, uv);
        vec3 f = vec3(c.rg * 2. - 1., c.b) * decay;
        vec2 d = uv - mouse; d.x *= aspect;
        float fall = exp(-dot(d, d) / (radius * radius));
        f.xy += vel * fall;
        f.z += min(1., length(vel)) * fall * .9;
        f = clamp(f, vec3(-1., -1., 0.), vec3(1.));
        gl_FragColor = vec4(f.xy * .5 + .5, f.z, 1.);
      }`;
    const SHOW = `precision highp float;
      varying vec2 uv; uniform sampler2D img, flow; uniform vec2 cover;
      void main(){
        vec4 c = texture2D(flow, uv);
        vec2 v = c.rg * 2. - 1.; float lie = c.b; float m = length(v);
        vec2 base = (uv - .5) * cover + .5;
        vec2 off = v * .05 * cover;
        vec3 col = vec3(0.);
        for (int i = 0; i < 7; i++) { col += texture2D(img, base - off * (.25 + float(i) / 6.)).rgb; }
        col /= 7.;
        vec2 dir = m > .001 ? v / m : vec2(0.);
        col += lie * .16 + max(0., dot(dir, vec2(-.6, .8))) * m * .1;
        col -= max(0., dot(dir, vec2(.6, -.8))) * m * .12;
        gl_FragColor = vec4(col, 1.);
      }`;
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const program = (fs) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
    let pFlow, pShow;
    try { pFlow = program(FLOW); pShow = program(SHOW); } catch (e) { return; }
    const u = (p, n) => gl.getUniformLocation(p, n);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const SIM = 128;
    const rest = new Uint8Array(SIM * SIM * 4);
    for (let i = 0; i < rest.length; i += 4) { rest[i] = 128; rest[i + 1] = 128; rest[i + 2] = 0; rest[i + 3] = 255; }
    const targets = [0, 1].map(() => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIM, SIM, 0, gl.RGBA, gl.UNSIGNED_BYTE, rest);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, fb };
    });
    let ping = 0;
    const img = new Image();
    let imgTex = null, imgAspect = 1376 / 768;
    img.onload = () => {
      imgAspect = img.naturalWidth / img.naturalHeight;
      imgTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, imgTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      sec.classList.add('gl');
    };
    img.src = window.HVIT_ASSET_BASE + 'fur-macro.webp';
    let W = 0, H = 0;
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = Math.round(sec.clientWidth * dpr); H = cv.height = Math.round(sec.clientHeight * dpr); };
    size();
    addEventListener('resize', size);
    const brush = { x: .5, y: .5, vx: 0, vy: 0, live: false, last: 0 };
    let prevX = null, prevY = null, used = false;
    function pointAt(e) {
      const r = sec.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      palm.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
      if (prevX !== null) { brush.vx += (x - prevX) * 22; brush.vy += (y - prevY) * 22; }
      prevX = x; prevY = y; brush.x = x; brush.y = y; brush.live = true; brush.last = performance.now();
      if (!used && Math.hypot(brush.vx, brush.vy) > .05) { used = true; sec.classList.add('used'); }
    }
    sec.addEventListener('pointermove', pointAt);
    sec.addEventListener('pointerdown', (e) => { sec.classList.add('down'); prevX = prevY = null; pointAt(e); });
    addEventListener('pointerup', () => sec.classList.remove('down'));
    sec.addEventListener('pointerleave', () => { prevX = prevY = null; brush.live = false; });
    let visible = false;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: .05 }).observe(sec);
    function ghost(t) {                                  // until someone touches it, an invisible hand strokes the fur
      const a = t * .00045;
      const x = .5 + Math.sin(a * 1.3) * .32, y = .5 + Math.sin(a * 2.1) * .22;
      if (prevX !== null) { brush.vx = (x - prevX) * 22; brush.vy = (y - prevY) * 22; }
      prevX = x; prevY = y; brush.x = x; brush.y = y;
    }
    (function frame(t) {
      requestAnimationFrame(frame);
      if (!visible || !imgTex) return;
      if (!used || (performance.now() - brush.last > 2600 && !brush.live)) ghost(t);
      const src = targets[ping], dst = targets[1 - ping];
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
      gl.viewport(0, 0, SIM, SIM);
      gl.useProgram(pFlow);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform1i(u(pFlow, 'prev'), 0);
      gl.uniform2f(u(pFlow, 'mouse'), brush.x, brush.y);
      gl.uniform2f(u(pFlow, 'vel'), clamp(brush.vx, -1, 1), clamp(brush.vy, -1, 1));
      gl.uniform1f(u(pFlow, 'aspect'), W / H);
      gl.uniform1f(u(pFlow, 'radius'), W < 700 ? .16 : .11);
      gl.uniform1f(u(pFlow, 'decay'), .972);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ping = 1 - ping;
      brush.vx *= .6; brush.vy *= .6;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pShow);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dst.t);
      gl.uniform1i(u(pShow, 'img'), 0);
      gl.uniform1i(u(pShow, 'flow'), 1);
      const ca = W / H;
      gl.uniform2f(u(pShow, 'cover'), ca > imgAspect ? 1 : ca / imgAspect, ca > imgAspect ? imgAspect / ca : 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    })(0);
  })();

  renderSizes();
})();
