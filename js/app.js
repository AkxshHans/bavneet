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

  /* --------------------------- SCROLL ENGINE --------------------------- */
  var heroWord = $('.hero__word'), phones = $$('.hp'), tris = $$('.tri__s'), spot = $('#robot');
  var ticking = false, mx = 0;

  function onScroll() {
    var y = window.scrollY, vh = window.innerHeight;
    nav.classList.toggle('is-solid', y > hero.offsetHeight - 120);

    if (y < hero.offsetHeight + 50 && !reduce) {
      heroWord.style.transform = 'translate3d(0,' + (y * 0.22).toFixed(1) + 'px,0)';
      phones.forEach(function (p) { p.style.setProperty('--sy', (-y * 0.09 * parseFloat(p.dataset.depth)).toFixed(1) + 'px'); });
    }
    if (!reduce) tris.forEach(function (f) {
      var r = f.getBoundingClientRect();
      var off = (r.top + r.height / 2 - vh / 2);
      f.style.setProperty('--ty', (off * 0.1).toFixed(1) + 'px');
    });
    updateSpot();
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', function () { onScroll(); $$('.car').forEach(function (c) { c._update && c._update(); }); });

  // mouse parallax on hero (fine pointers only)
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches && !reduce) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5;
      phones.forEach(function (p) { p.style.setProperty('--mx', (nx * -22 * parseFloat(p.dataset.depth)).toFixed(1) + 'px'); });
    });
  }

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
  function updateSpot() {
    var r = spot.getBoundingClientRect(), span = r.height - window.innerHeight;
    var p = Math.min(.9999, Math.max(0, -r.top / span));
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

  /* ------------------------- SHELVES / CAROUSEL ------------------------- */
  function cardHTML(p) {
    var multi = p.images.length > 1;
    var price = fmt(p.price) + (p.compareAt ? '<s>' + fmt(p.compareAt) + '</s>' : '');
    return '<article class="card' + (multi ? ' card--multi' : '') + '" style="--ta:' + p.tint[0] + ';--tb:' + p.tint[1] + '">' +
      '<div class="card__media"><a class="card__img" href="#" data-open="' + esc(p.handle) + '" aria-label="' + esc(p.title) + '">' +
      (p.badge ? '<span class="badge">' + esc(p.badge) + '</span>' : '') +
      '<img src="' + esc(p.images[0]) + '" alt="' + esc(p.title) + '" loading="lazy" draggable="false">' +
      (multi ? '<img class="alt" src="' + esc(p.images[1]) + '" alt="" loading="lazy" draggable="false">' : '') +
      '</a><button class="card__add" data-add="' + esc(p.handle) + '" aria-label="Quick add ' + esc(p.title) + '"><svg class="ic"><use href="#i-plus"/></svg></button></div>' +
      '<h3 class="card__t" title="' + esc(p.title) + '">' + esc(p.title) + '</h3><p class="card__p" data-p="' + esc(p.handle) + '">' + price + '</p></article>';
  }

  function setupCarousel(section) {
    var car = $('.car', section), track = $('.car__track', section), count = $('.car__count', section),
      bar = $('i', $('.car__bar', section)), prev = $('[data-dir="-1"]', section), next = $('[data-dir="1"]', section);
    function update() {
      var cw = track.clientWidth, sw = track.scrollWidth, max = sw - cw, sl = track.scrollLeft;
      var pages = max <= 2 ? 1 : Math.ceil(sw / cw);
      var page = max <= 2 ? 1 : (sl >= max - 2 ? pages : Math.floor(sl / cw) + 1);
      count.textContent = page + ' / ' + pages;
      var w = Math.max(12, Math.min(100, cw / sw * 100));
      bar.style.width = w + '%';
      bar.style.left = (max <= 2 ? 0 : (sl / max) * (100 - w)) + '%';
      prev.disabled = sl <= 2; next.disabled = max <= 2 || sl >= max - 2;
    }
    car._update = update;
    track.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    [prev, next].forEach(function (b) { b.addEventListener('click', function () { track.scrollBy({ left: +b.dataset.dir * track.clientWidth * .92, behavior: reduce ? 'auto' : 'smooth' }); }); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') next.click(); if (e.key === 'ArrowLeft') prev.click(); });

    // mouse drag
    var down = false, moved = false, sx = 0, sl0 = 0;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.target.closest('.card__add')) return; down = true; moved = false; sx = e.clientX; sl0 = track.scrollLeft; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - sx;
      if (Math.abs(dx) > 5) { moved = true; track.style.scrollSnapType = 'none'; }
      if (moved) track.scrollLeft = sl0 - dx;
    });
    window.addEventListener('pointerup', function () { if (!down) return; down = false; track.style.scrollSnapType = ''; });
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    setTimeout(update, 50); window.addEventListener('load', update);
  }

  function renderShelves() {
    $$('[data-shelf]').forEach(function (section) {
      var handle = CFG.shelves[section.dataset.shelf];
      var handles = catalog.collections[handle] || [];
      var list = handles.map(byHandle).filter(Boolean);
      if (!list.length) list = catalog.products.slice(0, 8);
      $('.car__track', section).innerHTML = list.map(cardHTML).join('');
      setupCarousel(section);
    });
    $$('[data-price]').forEach(function (el) { var p = byHandle(el.dataset.price); if (p) el.textContent = fmt(p.price); });
  }
  function refreshPrices() {
    catalog.products.forEach(function (p) {
      $$('[data-p="' + p.handle + '"]').forEach(function (el) { el.innerHTML = fmt(p.price) + (p.compareAt ? '<s>' + fmt(p.compareAt) + '</s>' : ''); });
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
  function openQV(handle) {
    var p = byHandle(handle); if (!p) return;
    closeMega();
    qvState = { p: p, sel: {}, qty: 1, img: 0 };
    p.options.forEach(function (o) { qvState.sel[o.name] = o.values[0]; });
    var firstAvail = p.variants.filter(function (v) { return v.available; })[0];
    if (firstAvail) p.options.forEach(function (o) { qvState.sel[o.name] = firstAvail.options[o.name]; });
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
    media.innerHTML = '<img src="' + esc(p.images[s.img]) + '" alt="' + esc(p.title) + '">' +
      (p.images.length > 1 ? '<div class="qv__thumbs">' + p.images.map(function (im, i) { return '<button data-img="' + i + '" aria-label="Image ' + (i + 1) + '" aria-current="' + (i === s.img) + '"><img src="' + esc(im) + '" alt=""></button>'; }).join('') + '</div>' : '');
    $('#qvOpts').innerHTML = p.options.filter(function (o) { return o.values.length > 1; }).map(function (o) {
      return '<div class="opt"><p class="opt__l">' + esc(o.name) + ': <span style="font-weight:500">' + esc(s.sel[o.name]) + '</span></p><div class="opt__v">' +
        o.values.map(function (val) { return '<button data-opt="' + esc(o.name) + '" data-val="' + esc(val) + '" aria-pressed="' + (s.sel[o.name] === val) + '">' + esc(val) + '</button>'; }).join('') + '</div></div>';
    }).join('');
    $('#qvFeat').innerHTML = (p.features || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    var add = $('#qvAdd'); add.disabled = !v.available; add.textContent = v.available ? 'Add to cart · ' + fmt(v.price * s.qty) : 'Sold out';
  }
  qv.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.opt) { qvState.sel[t.dataset.opt] = t.dataset.val; paintQV(); }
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
    if (o) { e.preventDefault(); closeSearch(); openQV(o.dataset.open); return; }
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
    onScroll();
  }
  STORE.init().then(boot);
  window.ORBIT.ui = { openCart: openCart, openQuickView: openQV, toast: toast };
})();
