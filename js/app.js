/* ==========================================================================
   ORBIT — UI behaviour (vanilla JS, no dependencies)
   ========================================================================== */
(function () {
  'use strict';
  var CFG = window.ORBIT_CONFIG, STORE = window.ORBIT.store;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var catalog = { products: [], collections: {} };
  var cart = { lines: [], subtotal: 0, count: 0, checkoutUrl: '#' };
  var currency = CFG.currency.default;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function byHandle(h) { return catalog.products.filter(function (p) { return p.handle === h; })[0]; }

  /* ----------------------------- MONEY --------------------------------- */
  try { var saved = localStorage.getItem('orbit.currency'); if (saved && CFG.currency.rates[saved]) currency = saved; } catch (e) {}
  function fmt(n) {
    var rate = STORE.mode === 'shopify' ? 1 : (CFG.currency.rates[currency] || 1);
    var code = STORE.mode === 'shopify' ? CFG.currency.default : currency;
    try {
      return new Intl.NumberFormat(CFG.currency.symbols[code] || 'en-US', { style: 'currency', currency: code, maximumFractionDigits: code === 'INR' ? 0 : 2 }).format(n * rate);
    } catch (e) { return '$' + (n * rate).toFixed(2); }
  }

  /* ---------------------------- LAYERS --------------------------------- */
  var lastFocus = null, openLayers = [];
  function openLayer(el, focusSel) {
    lastFocus = document.activeElement;
    el.hidden = false; el.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-open'); }); });
    openLayers.push(el);
    setTimeout(function () { var f = focusSel ? $(focusSel, el) : $('button,[href],input', el); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeLayer(el) {
    if (!el || el.hidden) return;
    el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true');
    openLayers = openLayers.filter(function (l) { return l !== el; });
    setTimeout(function () { el.hidden = true; if (!openLayers.length) document.body.style.overflow = ''; }, reduce ? 0 : 420);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (openLayers.length) closeLayer(openLayers[openLayers.length - 1]);
      closeMega(); closeCur(); $('#chatPanel').hidden = true; $('#chatBtn').setAttribute('aria-expanded', 'false');
    }
    if (e.key === 'Tab' && openLayers.length) { // focus trap
      var top = openLayers[openLayers.length - 1];
      var f = $$('button:not([disabled]),[href],input,select', top).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && !openLayers.length) { e.preventDefault(); openSearch(); }
  });
  $$('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeLayer(b.closest('.qv,.cart')); }); });

  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ------------------------------- NAV --------------------------------- */
  var nav = $('#nav'), hero = $('#top'), mega = $('#mega'), shopBtn = $('#shopBtn'), burger = $('#burger');
  function openMega() { mega.hidden = false; nav.classList.add('is-open'); shopBtn.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-expanded', 'true'); }
  function closeMega() { if (mega.hidden) return; mega.hidden = true; nav.classList.remove('is-open'); shopBtn.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-expanded', 'false'); }
  function toggleMega() { mega.hidden ? openMega() : closeMega(); }
  shopBtn.addEventListener('click', toggleMega); burger.addEventListener('click', toggleMega);
  mega.addEventListener('click', function (e) { if (e.target.closest('a')) closeMega(); });
  document.addEventListener('click', function (e) { if (!mega.hidden && !e.target.closest('#nav')) closeMega(); });

  /* --------------------------- SCROLL ENGINE ---------------------------
     Products slide with CSS scroll-driven animation (styles.css). JS only keeps
     the nav colour and the robot steps in sync, from positions measured once
     per layout, so scrolling never triggers a layout read. */
  var darks = $$('.sc--clock, .spot'), spot = $('#robot'), ticking = false;
  var box = { vh: 0, hero: 0, darks: [], spotTop: 0, spotH: 0, slides: [] };
  var nativeScroll = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: entry 0% entry 100%');
  var fallback = !nativeScroll && !reduce;

  function measure() {
    var y = window.scrollY;
    function top(el) { return el.getBoundingClientRect().top + y; }
    box.vh = window.innerHeight; box.hero = hero.offsetHeight;
    box.darks = darks.map(function (d) { var t = top(d); return [t, t + d.offsetHeight]; });
    box.spotTop = top(spot); box.spotH = spot.offsetHeight;
    if (fallback) box.slides = $$('.sc').map(function (s) {
      return { top: top(s), h: s.offsetHeight, pin: s.classList.contains('sc--pair'), p: -1,
        els: $$('.sl', s).map(function (el) { return { el: el, dir: el.classList.contains('sl--l') ? -1 : 1 }; }) };
    });
  }
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-solid', y > box.hero - 60);
    nav.classList.toggle('is-dark', box.darks.some(function (d) { return d[0] < y + 40 && d[1] > y + 40; }));
    updateSpot(y);
    box.slides.forEach(function (s) {
      var t = (y + box.vh * (s.pin ? .55 : .9) - s.top) / (s.pin ? box.vh * .55 + (s.h - box.vh) * .7 : box.vh * .8);
      t = Math.max(0, Math.min(1, t)); if (t === s.p) return; s.p = t;
      var x = Math.pow(1 - t, 1.8) * 85;
      s.els.forEach(function (o) { o.el.style.transform = 'translate3d(' + (o.dir * x).toFixed(2) + 'vw,0,0)'; });
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  function relayout() { measure(); onScroll(); }
  window.addEventListener('resize', relayout);
  window.addEventListener('load', relayout);
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe($('#main'));

  /* --------------------------- SPOTLIGHT ------------------------------- */
  var STAT = [['720°', 'all-round recognition'], ['0 falls', 'from the bed edge'], ['253.7 nm', 'UV-C sanitising lamp'], ['Palm-size', 'handheld scan mode'], ['4 beds', 'per full charge'], ['Rinse', 'washable dust cup']];
  var stepEls = $$('#spotSteps li'), curStep = -1, statB = $('#statBig'), statS = $('#statSmall');
  function setStep(i) {
    if (i === curStep) return; curStep = i;
    spot.dataset.step = i;
    stepEls.forEach(function (li, k) { li.classList.toggle('is-on', k === i); });
    var st = $('.spot__stat'); st.classList.add('swap');
    setTimeout(function () { statB.textContent = STAT[i][0]; statS.textContent = STAT[i][1]; st.classList.remove('swap'); }, reduce ? 0 : 220);
  }
  function updateSpot(y) {
    var p = Math.min(.9999, Math.max(0, (y - box.spotTop) / (box.spotH - box.vh)));
    setStep(Math.min(5, Math.floor(p * 6)));
  }
  stepEls.forEach(function (li, i) {
    li.addEventListener('click', function () {
      var top = spot.getBoundingClientRect().top + window.scrollY, span = spot.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + span * ((i + .5) / 6), behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ------------------------------ REVEAL ------------------------------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* ---------------------------- COLLECTION ------------------------------ */
  function priceHTML(p) { return fmt(p.price) + (p.compareAt ? '<s>' + fmt(p.compareAt) + '</s>' : ''); }
  var TILE_PHOTOS = 6;   // how many photos a tile plays through
  function tileHTML(p) {
    var multi = p.images.length > 1, n = 1 + (multi ? 1 : 0) + Math.min(TILE_PHOTOS, (p.photos || []).length), bars = '';
    for (var i = 0; i < n; i++) bars += '<i' + (i ? '' : ' class="on"') + '></i>';
    return '<article class="tile' + (p.dark ? ' tile--dark' : '') + '" data-tile="' + esc(p.handle) + '" style="--ta:' + p.tint[0] + ';--tb:' + p.tint[1] + '">' +
      '<a class="tile__a" href="#" data-open="' + esc(p.handle) + '" aria-label="View ' + esc(p.title) + '"><div class="pic' + (p.pic ? ' pic--' + esc(p.pic) : '') + '">' +
      '<img src="' + esc(p.images[0]) + '" alt="' + esc(p.title) + '" decoding="async" draggable="false">' +
      (multi ? '<img class="alt" src="' + esc(p.images[1]) + '" alt="" decoding="async" draggable="false">' : '') + '</div></a>' +
      '<div class="tile__ph" aria-hidden="true"></div>' + (n > 1 ? '<div class="tile__bars" aria-hidden="true">' + bars + '</div>' : '') +
      '<div class="tile__b"><div><h3 class="tile__t">' + esc(p.title) + '</h3><p class="tile__p" data-p="' + esc(p.handle) + '">' + priceHTML(p) + '</p></div>' +
      '<button class="tile__add" data-add="' + esc(p.handle) + '" aria-label="Quick add ' + esc(p.title) + '"><svg class="ic"><use href="#i-plus"/></svg></button></div></article>';
  }

  /* Tile slideshow: plays the product's photos one by one while the mouse is over
     the tile (or it has keyboard focus). On touch screens it plays while the tile
     is in the middle of the screen. Photos load shortly before they are needed. */
  function setupTile(tile) {
    var p = byHandle(tile.dataset.tile), photos = (p.photos || []).slice(0, TILE_PHOTOS), lead = p.images.length > 1 ? 2 : 1;
    if (!photos.length && lead === 1) return;
    var holder = $('.tile__ph', tile), bars = $$('.tile__bars i', tile), frames = [], at = 0, timer = null;
    function load() {
      if (frames.length) return;
      var box = tile.clientWidth / tile.clientHeight;
      frames = photos.map(function (ph) {
        var d = document.createElement('div'), im = new Image();
        var k = ph.r / box;   // near the tile's shape → fill it; otherwise show the whole photo with soft edges
        d.className = 'ph' + (k > 1.16 ? ' ph--wide' : k < .9 ? ' ph--tall' : '');
        if (ph.t) d.style.backgroundImage = 'url("' + ph.t + '")';
        im.alt = ''; im.decoding = 'async'; im.draggable = false; im.src = ph.src; im.style.setProperty('--r', ph.r);
        d.appendChild(im); holder.appendChild(d); return d;
      });
    }
    function show(i) {
      if (i >= lead && !$('img', frames[i - lead]).complete) return;   // still loading: wait for the next tick
      frames.forEach(function (f, k) { f.classList.toggle('was', k === at - lead && i >= lead && k !== i - lead); f.classList.toggle('on', k === i - lead); });
      tile.classList.toggle('is-alt', lead === 2 && i === 1);
      tile.classList.toggle('is-photo', i >= lead);
      bars.forEach(function (b, k) { b.className = k === i ? 'on' : ''; });
      at = i;
    }
    function tick() { show((at + 1) % (lead + photos.length)); }
    function play(first, every) { if (timer) return; load(); tile.classList.add('is-playing'); timer = setTimeout(function go() { tick(); timer = setTimeout(go, every); }, first); }
    function stop() { clearTimeout(timer); timer = null; tile.classList.remove('is-playing'); show(0); }

    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { load(); near.disconnect(); } }, { rootMargin: '400px 0px' });
      near.observe(tile);
    }
    tile.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') play(260, 1250); });
    tile.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') stop(); });
    tile.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) play(260, 1600); });
    tile.addEventListener('focusout', function () { if (!tile.matches(':hover')) stop(); });
    if (window.matchMedia('(hover: none)').matches && !reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es[es.length - 1].isIntersecting ? play(900, 1700) : stop(); }, { rootMargin: '-30% 0px -30% 0px', threshold: .5 }).observe(tile);
    }
  }
  function renderShelves() {
    $$('[data-shelf]').forEach(function (grid) {
      var list = (catalog.collections[CFG.shelves[grid.dataset.shelf]] || []).map(byHandle).filter(Boolean);
      if (!list.length) list = catalog.products.slice(0, 8);
      grid.innerHTML = list.map(tileHTML).join('');
      $$('.tile', grid).forEach(setupTile);
    });
    $$('[data-price]').forEach(function (el) { var p = byHandle(el.dataset.price); if (p) el.textContent = fmt(p.price); });
  }
  function refreshPrices() {
    catalog.products.forEach(function (p) {
      $$('[data-p="' + p.handle + '"]').forEach(function (el) { el.innerHTML = priceHTML(p); });
    });
    $$('[data-price]').forEach(function (el) { var p = byHandle(el.dataset.price); if (p) el.textContent = fmt(p.price); });
    renderCart();
    if (qvState.p) paintQV();
  }

  /* ---------------------------- QUICK VIEW ----------------------------- */
  var qv = $('#qv'), qvState = { p: null, sel: {}, qty: 1, img: 0 };
  function variantFor(p, sel) {
    return p.variants.filter(function (v) { return p.options.every(function (o) { return v.options[o.name] === sel[o.name]; }); })[0] || p.variants[0];
  }
  function syncImg() { var m = qvState.p.optionImages; if (m) Object.keys(qvState.sel).forEach(function (k) { if (m[qvState.sel[k]] != null) qvState.img = m[qvState.sel[k]]; }); }
  function shots(p) { return p.images.map(function (u) { return { src: u, alt: p.title, cut: true }; }).concat(p.photos || []); }
  function openQV(handle, want, photo) {
    var p = byHandle(handle); if (!p) return;
    closeMega();
    qvState = { p: p, sel: {}, qty: 1, img: 0 };
    p.options.forEach(function (o) { qvState.sel[o.name] = o.values[0]; });
    var firstAvail = p.variants.filter(function (v) { return v.available; })[0];
    if (firstAvail) p.options.forEach(function (o) { qvState.sel[o.name] = firstAvail.options[o.name]; });
    if (want) p.options.forEach(function (o) { if (o.values.indexOf(want) > -1) qvState.sel[o.name] = want; });
    syncImg();
    if (photo) shots(p).forEach(function (s, i) { if (s.src.indexOf(photo) > -1) qvState.img = i; });
    paintQV();
    openLayer(qv, '.qv__add');
  }
  function paintQV() {
    var s = qvState, p = s.p, v = variantFor(p, s.sel);
    $('#qvKicker').textContent = p.kicker || '';
    $('#qvTitle').textContent = p.title;
    $('#qvPrice').innerHTML = fmt(v.price) + (p.compareAt ? '<s>' + fmt(p.compareAt) + '</s>' : '');
    $('#qvDesc').textContent = p.description;
    $('#qvQty').textContent = s.qty;
    var media = $('#qvMedia');
    media.style.setProperty('--ta', p.tint[0]); media.style.setProperty('--tb', p.tint[1]);
    var all = shots(p), cur = all[s.img] || all[0], strip = $('.qv__thumbs', media), sx = strip ? strip.scrollLeft : 0;
    media.innerHTML = '<img class="' + (cur.cut ? '' : 'qv__photo') + '" src="' + esc(cur.src) + '" alt="' + esc(cur.alt) + '">' +
      (all.length > 1 ? '<div class="qv__thumbs">' + all.map(function (im, i) { return '<button' + (im.cut ? ' class="cut"' : '') + ' data-img="' + i + '" aria-label="' + esc(im.alt) + '" aria-current="' + (i === s.img) + '"><img src="' + esc(im.src) + '" alt=""></button>'; }).join('') + '</div>' : '');
    strip = $('.qv__thumbs', media);
    if (strip) { strip.scrollLeft = sx; var b = strip.children[s.img], l = b.offsetLeft; if (l < sx || l + b.offsetWidth > sx + strip.clientWidth) strip.scrollLeft = l - strip.clientWidth / 2 + b.offsetWidth / 2; }
    $('#qvOpts').innerHTML = p.options.filter(function (o) { return o.values.length > 1; }).map(function (o) {
      return '<div class="opt"><p class="opt__l">' + esc(o.name) + ': <span style="font-weight:500">' + esc(s.sel[o.name]) + '</span></p><div class="opt__v">' +
        o.values.map(function (val) { return '<button data-opt="' + esc(o.name) + '" data-val="' + esc(val) + '" aria-pressed="' + (s.sel[o.name] === val) + '">' + esc(val) + '</button>'; }).join('') + '</div></div>';
    }).join('');
    $('#qvFeat').innerHTML = (p.features || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    var add = $('#qvAdd'); add.disabled = !v.available; add.textContent = v.available ? 'Add to cart · ' + fmt(v.price * s.qty) : 'Sold out';
  }
  qv.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.opt) { qvState.sel[t.dataset.opt] = t.dataset.val; syncImg(); paintQV(); }
    else if (t.dataset.q) { qvState.qty = Math.max(1, Math.min(10, qvState.qty + (+t.dataset.q))); paintQV(); }
    else if (t.dataset.img) { qvState.img = +t.dataset.img; paintQV(); }
  });
  $('#qvAdd').addEventListener('click', function () {
    var v = variantFor(qvState.p, qvState.sel), btn = this; btn.disabled = true;
    addToCart(v.id, qvState.qty).then(function () { closeLayer(qv); setTimeout(openCart, 250); }).finally(function () { btn.disabled = false; });
  });

  /* delegated card clicks */
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); closeSearch(); openQV(o.dataset.open, o.dataset.sel, o.dataset.photo); return; }
    var a = e.target.closest('[data-add]');
    if (a) {
      var p = byHandle(a.dataset.add); if (!p) return;
      if (p.variants.length === 1 && p.options.filter(function (x) { return x.values.length > 1; }).length === 0 && p.variants[0].available) {
        addToCart(p.variants[0].id, 1).then(openCart);
      } else openQV(p.handle);
    }
  });

  /* ------------------------------- CART -------------------------------- */
  var cartEl = $('#cart');
  function openCart() { closeMega(); renderCart(); openLayer(cartEl, '.cart__go'); }
  $('#bagBtn').addEventListener('click', openCart);
  function setCart(c) { cart = c; renderCart(); return c; }
  function addToCart(id, q) { return STORE.cart.add(id, q).then(setCart).catch(function (e) { console.error(e); toast('Could not add to cart — please retry'); }); }
  function renderCart() {
    var n = cart.count || 0, cnt = $('#bagCount');
    cnt.hidden = !n; cnt.textContent = n; $('#cartN').textContent = n ? '(' + n + ')' : '';
    var body = $('#cartBody');
    if (!cart.lines.length) {
      body.innerHTML = '<div class="cart__empty"><p>Your cart is empty.</p><button class="btn btn--dark" data-close-cart>Keep shopping</button></div>';
    } else {
      body.innerHTML = cart.lines.map(function (l) {
        return '<div class="line" data-line="' + esc(l.id) + '"><div class="line__img"><img src="' + esc(l.image) + '" alt=""></div>' +
          '<div><h4>' + esc(l.title) + '</h4><small>' + esc(l.variantTitle) + '</small><div class="qty"><button data-lq="-1" aria-label="Decrease">−</button><span>' + l.qty + '</span><button data-lq="1" aria-label="Increase">+</button></div></div>' +
          '<div class="line__r"><span>' + fmt(l.price * l.qty) + '</span><button class="line__rm" data-rm>Remove</button></div></div>';
      }).join('');
    }
    $('#cartSub').textContent = fmt(cart.subtotal || 0);
    var th = CFG.freeShippingThreshold, left = th - (cart.subtotal || 0);
    $('#shipMsg').textContent = !cart.lines.length ? 'Free shipping on orders over ' + fmt(th) : (left > 0 ? 'Add ' + fmt(left) + ' more for free shipping' : '🎉 You’ve unlocked free shipping');
    $('#shipBar').style.width = Math.min(100, (cart.subtotal || 0) / th * 100) + '%';
    var go = $('#checkoutBtn'); go.href = cart.checkoutUrl || '#'; go.classList.toggle('btn--dark', true);
    go.setAttribute('aria-disabled', cart.lines.length ? 'false' : 'true'); go.style.opacity = cart.lines.length ? 1 : .4; go.style.pointerEvents = cart.lines.length ? '' : 'none';
  }
  $('#cartBody').addEventListener('click', function (e) {
    if (e.target.closest('[data-close-cart]')) { closeLayer(cartEl); return; }
    var line = e.target.closest('.line'); if (!line) return;
    var id = line.dataset.line, l = cart.lines.filter(function (x) { return x.id === id; })[0]; if (!l) return;
    var q = e.target.closest('[data-lq]');
    if (q) STORE.cart.update(id, l.qty + (+q.dataset.lq)).then(setCart);
    if (e.target.closest('[data-rm]')) STORE.cart.remove(id).then(setCart);
  });
  $('#checkoutBtn').addEventListener('click', function (e) {
    if (STORE.mode !== 'shopify' || !cart.checkoutUrl || cart.checkoutUrl.charAt(0) === '#') {
      e.preventDefault(); toast('Demo mode — connect Shopify in js/config.js to enable checkout');
    }
  });

  /* ------------------------------ SEARCH ------------------------------- */
  var searchEl = $('#search'), searchIn = $('#searchInput');
  function openSearch() { closeMega(); searchEl.hidden = false; searchEl.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; requestAnimationFrame(function () { searchEl.classList.add('is-open'); searchIn.focus(); }); runSearch(''); }
  function closeSearch() { if (searchEl.hidden) return; searchEl.classList.remove('is-open'); setTimeout(function () { searchEl.hidden = true; if (!openLayers.length) document.body.style.overflow = ''; }, 250); }
  function runSearch(q) {
    q = q.trim().toLowerCase();
    var list = catalog.products.filter(function (p) { return !q || (p.title + ' ' + p.kicker + ' ' + p.description).toLowerCase().indexOf(q) > -1; });
    $('#searchRes').innerHTML = list.length ? list.map(function (p) {
      return '<a class="sr-card" href="#" data-open="' + esc(p.handle) + '"><div class="card__img" style="--ta:' + p.tint[0] + ';--tb:' + p.tint[1] + '"><img src="' + esc(p.images[0]) + '" alt=""></div><h4>' + esc(p.title) + '</h4><p>' + fmt(p.price) + '</p></a>';
    }).join('') : '<p class="search__none">No matches for “' + esc(q) + '”.</p>';
  }
  $('#searchBtn').addEventListener('click', openSearch);
  $('#searchClose').addEventListener('click', closeSearch);
  searchIn.addEventListener('input', function () { runSearch(searchIn.value); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSearch(); });

  /* ---------------------------- CURRENCY ------------------------------- */
  var curBtn = $('#curBtn'), curMenu = $('#curMenu');
  function closeCur() { curMenu.hidden = true; curBtn.setAttribute('aria-expanded', 'false'); }
  function paintCur() {
    $('#curCode').textContent = currency;
    $('.cur__dot').textContent = { USD: '$', INR: '₹', EUR: '€', GBP: '£' }[currency] || '';
    curMenu.innerHTML = Object.keys(CFG.currency.rates).map(function (c) { return '<li><button role="option" aria-selected="' + (c === currency) + '" data-cur="' + c + '"><span>' + c + '</span></button></li>'; }).join('');
  }
  curBtn.addEventListener('click', function () { var o = curMenu.hidden; curMenu.hidden = !o; curBtn.setAttribute('aria-expanded', String(o)); });
  curMenu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cur]'); if (!b) return;
    currency = b.dataset.cur; try { localStorage.setItem('orbit.currency', currency); } catch (x) {}
    paintCur(); closeCur(); refreshPrices();
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('#cur')) closeCur(); });

  /* ------------------------------- CHAT -------------------------------- */
  $('#chatBtn').addEventListener('click', function () {
    var p = $('#chatPanel'); p.hidden = !p.hidden; this.setAttribute('aria-expanded', String(!p.hidden));
  });
  $('#navChat').addEventListener('click', function () { $('#chatBtn').click(); });
  (function () {
    var wa = CFG.brand.whatsapp, a = $('#chatWa');
    if (wa) { a.href = 'https://wa.me/' + wa.replace(/\D/g, ''); a.target = '_blank'; a.rel = 'noopener'; } else a.hidden = true;
    $('#chatMail').href = 'mailto:' + CFG.brand.email;
    $$('[data-social]').forEach(function (el) { el.href = CFG.brand[el.dataset.social] || '#'; });
  })();

  /* ---------------------------- NEWSLETTER ----------------------------- */
  $('#newsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('#newsEmail').value.trim(), msg = $('#newsMsg');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { msg.textContent = 'Please enter a valid email address.'; return; }
    // Hook point: listen for this event to send the address to Shopify Email / Klaviyo / Mailchimp.
    document.dispatchEvent(new CustomEvent('orbit:newsletter', { detail: { email: v } }));
    msg.textContent = 'Thanks — you’re on the list.'; $('#newsEmail').value = '';
  });

  /* ------------------------------- BOOT -------------------------------- */
  function boot(c) {
    catalog = c;
    if (STORE.mode === 'shopify' && !CFG.currency.forceShow) $('#cur').hidden = true;
    paintCur(); renderShelves();
    STORE.cart.get().then(setCart).catch(function () {});
    relayout();
  }
  STORE.init().then(boot);
  window.ORBIT.ui = { openCart: openCart, openQuickView: openQV, toast: toast };
})();
