(function () {
  'use strict';

  var SITE = window.SITE || {};
  var hasTms = false, DATA = { products: [], testimonials: [] };
  var $ = function (id) { return document.getElementById(id); };
  var main = $('main');

  // Flower illustration per product slot: [symbol, scale, stroke width]
  var KINDS = [
    ['peony', 1.25, 1.60], ['daisy', 1.15, 1.74], ['zinnia', 1.15, 1.74], ['sun', 1.05, 1.90],
    ['anemone', 1.05, 1.90], ['orchid', 1.02, 1.96], ['lily', 1.0, 2.0], ['carnation', 1.3, 1.54]
  ];
  var WASHES = ['#F4A6B8', '#BFE3DC', '#E346A8', '#FFC72C', '#A9D8CF', '#E9A8E8', '#6F63C4', '#F28B7A'];

  var state = { q: '' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function label(c) { var t = String(c || 'gift').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  function navLabel(c) {
    var l = String(c || '').trim().toLowerCase();
    return l === 'bouquet' ? 'Bouquets' : l === 'ornament' ? 'Ornaments' : label(c);
  }
  function money(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  // On the live site, link to /p/<id> so chat apps can show a preview card with the photo.
  // Locally (no server function) fall back to the in-page route.
  function shareUrl(id) {
    var local = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname);
    return local ? location.href.split('#')[0] + '#/p/' + id : location.origin + '/p/' + id;
  }
  function wa(text) { return 'https://wa.me/' + (SITE.phone || '') + '?text=' + encodeURIComponent(text); }
  // Only allow local paths or http(s) URLs for media
  function safeUrl(u) { return /^(https?:\/\/|assets\/|\.\/|\/|blob:|data:image\/(png|jpe?g|webp|gif);base64,)/i.test(String(u || '')) ? u : ''; }

  var items = [], byId = {};
  // Illustration slot comes from the product id (not its position), so adding a product
  // at the top doesn't change the flower on the others. Sample ids s1, s2... keep their slots.
  function slotOf(id) {
    var m = /^s(\d+)$/.exec(String(id));
    if (m) return Number(m[1]) - 1;
    var h = 0; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    return h;
  }
  function build() {
  items = DATA.products.map(function (p) {
    var i = slotOf(p.id);
    var disc = Math.min(95, Math.max(0, Number(p.discount) || 0));
    var imgs = (Array.isArray(p.images) ? p.images : []).map(safeUrl).filter(Boolean).slice(0, 5);
    var now = Math.round(p.price * (1 - disc / 100));
    return {
      id: String(p.id), category: String(p.category || '').toLowerCase(), name: p.name, desc: p.desc || '',
      price: p.price, disc: disc, now: now, imgs: imgs, video: safeUrl(p.video),
      kind: KINDS[i % 8], wash: WASHES[(i * 5 + 2) % 8],
      buy: wa('Hey, I like to purchase this product\n\nProduct: ' + p.name + '\nPrice: ' + money(now) + (disc ? ' (' + disc + '% off, was ' + money(p.price) + ')' : '') + '\nLink: ' + shareUrl(p.id))
    };
  });
  byId = {}; items.forEach(function (p) { byId[p.id] = p; });
  }

  function art(p, w) {
    if (p.imgs.length) return '<img src="' + esc(p.imgs[0]) + '" alt="' + esc(p.name) + '" loading="lazy">';
    var k = p.kind;
    return '<svg viewBox="0 0 200 200" aria-hidden="true" style="width:' + w + '%;height:auto"><g transform="translate(100 100) scale(' + k[1] + ')">' +
      '<g fill="' + p.wash + '" opacity="0.72" filter="url(#wc)" transform="translate(5 5)"><use href="#sh-' + k[0] + '"></use></g>' +
      '<g fill="none" stroke="#111111" stroke-width="' + k[2] + '" stroke-linejoin="round" stroke-linecap="round"><use href="#sh-' + k[0] + '"></use></g>' +
      '<use href="#dt-' + k[0] + '"></use></g></svg>';
  }

  var CHEV_L = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var CHEV_R = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  // Sliding photo carousel with swipe. Dots on listing cards (opts.dots); arrows on the product page (opts.arrows).
  // opts.openId makes a tap on a slide open that product (listing cards).
  function carousel(p, opts) {
    opts = opts || {};
    return '<div class="car"><div class="car-track" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Photos of ' + esc(p.name) + '">' +
      p.imgs.map(function (src, i) {
        return '<div class="car-slide"' + (opts.openId ? ' data-open="' + esc(opts.openId) + '"' : '') + ' role="group" aria-label="Photo ' + (i + 1) + ' of ' + p.imgs.length + '">' +
          '<img src="' + esc(src) + '" alt="' + (i === 0 ? esc(p.name) : '') + '"' + (i ? ' loading="lazy"' : '') + ' draggable="false"></div>';
      }).join('') + '</div>' +
      (opts.arrows ? '<button type="button" class="car-btn prev" data-car-prev aria-label="Previous photo">' + CHEV_L + '</button>' +
      '<button type="button" class="car-btn next" data-car-next aria-label="Next photo">' + CHEV_R + '</button>' : '') +
      (opts.dots ? '<div class="car-dots">' + p.imgs.map(function (x, i) { return '<button type="button" class="dot' + (i ? '' : ' on') + '" data-dot="' + i + '" aria-label="Show photo ' + (i + 1) + '"></button>'; }).join('') + '</div>' : '') + '</div>';
  }

  function card(p) {
    var badge = p.disc ? '<span class="badge">' + p.disc + '% OFF</span>' : '';
    var media = p.imgs.length > 1
      ? '<div class="thumb thumb-car">' + carousel(p, { openId: p.id, dots: true }) + badge + '</div>'
      : '<button class="thumb" data-open="' + esc(p.id) + '" aria-label="View ' + esc(p.name) + '"><div class="tile">' + art(p, 72) + '</div>' + badge + '</button>';
    return '<article class="card">' + media +
      '<div class="card-body"><div class="cat">' + esc(label(p.category)) + '</div>' +
      '<h3><button data-open="' + esc(p.id) + '">' + esc(p.name) + '</button></h3>' +
      '<p>' + esc(p.desc) + '</p>' +
      '<div class="price">' + (p.disc ? '<span class="serif was">' + money(p.price) + '</span>' : '') + '<span class="serif now">' + money(p.now) + '</span></div></div>' +
      '<a class="btn" href="' + esc(p.buy) + '" target="_blank" rel="noopener">Buy now</a></article>';
  }

  /* ---------- routing: #/ , #/c/<category> , #/corporate , #/p/<id> ---------- */
  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] === 'p' && byId[parts[1]]) return { name: 'product', id: parts[1] };
    if (parts[0] === 'corporate') return { name: 'corporate' };
    if (parts[0] === 'c' && parts[1]) return { name: 'category', cat: decodeURIComponent(parts[1]).toLowerCase() };
    return { name: 'all' };
  }

  function renderNav(r) {
    var cats = [];
    items.forEach(function (p) { if (p.category && cats.indexOf(p.category) < 0) cats.push(p.category); });
    var cur = r.name === 'all' ? 'all' : r.name === 'corporate' ? 'corporate' : r.name === 'category' ? r.cat :
      (r.name === 'product' ? null : null);
    function link(href, text, on) { return '<a class="nav" href="' + href + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(text) + '</a>'; }
    $('nav').innerHTML = link('#/', 'Shop all', cur === 'all') +
      cats.map(function (c) { return link('#/c/' + encodeURIComponent(c), navLabel(c), cur === c); }).join('') +
      link('#/corporate', 'Corporate gifting', cur === 'corporate') +
      (hasTms ? '<a class="nav" href="#testimonials" data-scroll="testimonials">Testimonials</a>' : '') +
      '<a class="nav" href="#contact" data-scroll="contact">Contact</a>';
  }

  function hero(title, showBy) {
    return '<section class="wrap hero"><h1>' + esc(title) + '</h1>' +
      (showBy ? '<p class="serif by">' + esc(SITE.byline || '') + '</p>' : '') +
      '<p class="kinds">Bouquets · Ornaments · Customised gifts</p></section>';
  }

  function filtered(r) {
    var q = state.q.trim().toLowerCase();
    return items.filter(function (p) {
      return (r.name !== 'category' || p.category === r.cat) &&
        (!q || (p.name + ' ' + p.desc + ' ' + p.category).toLowerCase().indexOf(q) >= 0);
    });
  }

  function renderShop(r) {
    var title = r.name === 'category' ? navLabel(r.cat) : (SITE.name || 'Unnamed Petals');
    main.innerHTML = hero(title, r.name === 'all') +
      '<section id="collection" class="wrap collection"><div class="toolbar"><div class="toolbar-search">' +
      '<label for="q-bar" class="sr-only">Search products</label>' +
      '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="q-bar" type="search" placeholder="Search products" autocomplete="off" value="' + esc(state.q) + '"></div></div>' +
      '<div id="results"></div></section>';
    $('q-bar').addEventListener('input', onSearch);
    renderResults(r);
  }

  function renderResults(r) {
    var list = filtered(r);
    $('results').innerHTML = list.length
      ? '<div class="grid">' + list.map(card).join('') + '</div>'
      : '<p class="empty">Nothing matches that yet. Try another word or category.</p>';
  }

  function renderCorporate() {
    main.innerHTML = hero('Corporate gifting', false) +
      '<section id="corporate" class="corp"><div class="corp-intro"><p>Thoughtful, handmade gifts for your team, clients and events. Bouquets, ornaments and custom pieces, made in the quantities and style you need.</p></div>' +
      '<div class="corp-grid"><div><h3 class="serif">Bulk orders</h3><p>Festive gifting, welcome kits and thank-you gifts in any quantity.</p></div>' +
      '<div><h3 class="serif">Made your way</h3><p>Personalised notes, colours and packaging to suit your brand and occasion.</p></div>' +
      '<div><h3 class="serif">On your timeline</h3><p>Tell us your date and budget and we will plan the rest with you.</p></div></div>' +
      '<div class="corp-cta"><a class="btn inline" target="_blank" rel="noopener" href="' +
      esc(wa('Hi Unnamed Petals! I would like a quote for corporate gifting.\nQuantity: \nBudget: \nDate needed: ')) + '">Get a quote</a>' +
      '<a class="btn inline ghost" href="#contact" data-scroll="contact">Contact us</a></div></section>';
  }

  // Compact suggestion tile for the product page: photo, name and price
  function miniCard(p) {
    return '<article class="mini"><button class="mini-img" data-open="' + esc(p.id) + '" aria-label="View ' + esc(p.name) + '"><div class="tile">' + art(p, 72) + '</div></button>' +
      '<div class="mini-name"><button data-open="' + esc(p.id) + '">' + esc(p.name) + '</button></div>' +
      '<div class="serif mini-price">' + money(p.now) + (p.disc ? ' <s>' + money(p.price) + '</s>' : '') + '</div></article>';
  }

  function renderProduct(r) {
    var p = byId[r.id];
    var related = items.filter(function (x) { return x.id !== p.id; }).sort(function (a, b) {
      return (b.category === p.category ? 1 : 0) - (a.category === p.category ? 1 : 0);
    }).slice(0, 4);

    function media() {
      var main_ = p.imgs.length > 1 ? carousel(p, { arrows: true, dots: true }) : (p.imgs.length ? '<img src="' + esc(p.imgs[0]) + '" alt="' + esc(p.name) + '">' : art(p, 78));
      return '<div class="pdp-main">' + main_ + (p.disc ? '<span class="badge">' + p.disc + '% OFF</span>' : '') + '</div>' +
        (p.imgs.length > 1 ? '<div class="thumbs">' + p.imgs.map(function (src, i) {
          return '<button data-thumb="' + i + '" aria-label="Show photo ' + (i + 1) + '" aria-pressed="' + (i === 0) + '"><img src="' + esc(src) + '" alt=""></button>';
        }).join('') + '</div>' : '') +
        (p.video ? '<video src="' + esc(p.video) + '" controls playsinline preload="metadata"></video>' : '');
    }

    main.innerHTML = '<section class="detail"><button class="back" data-back>&larr; Back to shop</button>' +
      '<div class="pdp"><div class="pdp-media" id="pdp-media">' + media() + '</div>' +
      '<div class="pdp-info"><div class="cat">' + esc(label(p.category)) + '</div><h1>' + esc(p.name) + '</h1>' +
      '<div class="pdp-price"><span class="serif now">' + money(p.now) + '</span>' +
      (p.disc ? '<span class="serif was">' + money(p.price) + '</span><span class="save">' + p.disc + '% OFF</span>' : '') + '</div>' +
      '<p class="pdp-desc">' + esc(p.desc) + '</p>' +
      '<div class="pdp-buy"><a class="btn" href="' + esc(p.buy) + '" target="_blank" rel="noopener">Buy now</a></div>' +
      '<p class="pdp-note">Orders are confirmed with you on WhatsApp before anything is packed.</p>' +
      (related.length ? '<div class="more"><h2>More like this</h2><div class="more-grid">' + related.map(miniCard).join('') + '</div></div>' : '') +
      '</div></div></section>';

  }

  function render(keepScroll) {
    var r = route();
    renderNav(r);
    if (r.name === 'product') renderProduct(r);
    else if (r.name === 'corporate') renderCorporate();
    else renderShop(r);
    // testimonials & story belong to the listing pages, not the product page
    $('testimonials').hidden = r.name === 'product' || !hasTms;
    var t = r.name === 'product' ? 'Unnamed Petals by Amritha' : (r.name === 'category' ? navLabel(r.cat) + ' · Unnamed Petals' : 'Unnamed Petals by Amritha');
    document.title = r.name === 'product' ? byId[r.id].name + ' · Unnamed Petals' : t;
    if (keepScroll !== true) window.scrollTo(0, 0);
    if (pendingScroll) {
      var target = $(pendingScroll); pendingScroll = '';
      if (target && !target.hidden) setTimeout(function () { target.scrollIntoView({ behavior: 'smooth' }); }, 60);
    }
  }

  function onSearch(e) {
    state.q = e.target.value;
    var r = route();
    if (r.name === 'product' || r.name === 'corporate') { location.hash = '#/'; return; }
    renderResults(r);
  }

  /* ---------- testimonials ---------- */
  function renderTestimonials() {
    var list = DATA.testimonials.map(function (t) { return { type: t.type === 'video' ? 'video' : 'image', src: safeUrl(t.src) }; }).filter(function (t) { return t.src; });
    hasTms = list.length > 0;
    if (!hasTms) { $('marquee-track').innerHTML = ''; return; }
    function slide(t, i, hidden) {
      return '<div class="slide"' + (hidden ? ' aria-hidden="true"' : '') + '><div>' +
        (t.type === 'video'
          ? '<video src="' + esc(t.src) + '" autoplay muted loop playsinline preload="metadata"></video>'
          : '<img src="' + esc(t.src) + '" alt="Happy customer ' + (i + 1) + '" loading="lazy">') + '</div></div>';
    }
    // One "half" must be at least as wide as the screen, or the loop shows empty space.
    // So a short list is repeated until it fills the screen; the second half is an exact copy.
    var PER = 258;                                   // slide width 240 + gap 18
    var reps = Math.max(1, Math.ceil((window.innerWidth + PER) / (PER * list.length)));
    var half = '', copy = '';
    for (var k = 0; k < reps; k++) {
      half += list.map(function (t, i) { return slide(t, i, k > 0); }).join('');
      copy += list.map(function (t, i) { return slide(t, i, true); }).join('');
    }
    $('marquee-track').innerHTML = half + copy;
    $('marquee-track').style.animationDuration = Math.max(12, Math.round(PER * list.length * reps / 50)) + 's';   // about 50px per second
  }
  var lastW = window.innerWidth;
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (Math.abs(window.innerWidth - lastW) < 150) return;
      lastW = window.innerWidth; renderTestimonials(); syncPause();
    }, 250);
  });
  var paused = false;
  var PLAY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
  function syncPause() {
    var b = $('pause'), l = (paused ? 'Play' : 'Pause') + ' customer photos and videos';
    b.innerHTML = paused ? PLAY : PAUSE; b.setAttribute('aria-label', l); b.title = l;
    $('marquee-track').style.animationPlayState = paused ? 'paused' : 'running';
  }

  /* ---------- wiring ---------- */
  var pendingScroll = '';
  // Scroll to a section. If it isn't on the current page (e.g. a product page), go to the shop first.
  function goSection(id) {
    var el = $(id);
    if (el && !el.hidden) { el.scrollIntoView({ behavior: 'smooth' }); return; }
    if (id === 'testimonials' && hasTms) {
      pendingScroll = id;
      if (location.hash === '#/' || location.hash === '' || location.hash === '#') render(); else location.hash = '#/';
    }
  }

  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open]');
    if (open) { location.hash = '#/p/' + open.getAttribute('data-open'); return; }
    if (e.target.closest('[data-back]')) {
      if (history.length > 1 && document.referrer.indexOf(location.host) >= 0) history.back(); else location.hash = '#/';
      return;
    }
    var sc = e.target.closest('[data-scroll]');
    if (sc) { e.preventDefault(); goSection(sc.getAttribute('data-scroll')); }
  });
  /* ---------- carousel behaviour ---------- */
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function trackOf(car) { return car.querySelector('.car-track'); }
  function slideIndex(t) { return Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); }
  function goTo(car, i) {
    var t = trackOf(car), n = t.children.length;
    i = (i + n) % n;                                   // wraps around at both ends
    t.scrollTo({ left: i * t.clientWidth, behavior: REDUCE ? 'auto' : 'smooth' });
  }
  function syncCarousel(t) {
    var i = slideIndex(t), car = t.closest('.car');
    Array.prototype.forEach.call(car.querySelectorAll('.dot'), function (d, k) { d.classList.toggle('on', k === i); });
    var media = t.closest('.pdp-media');
    if (media) Array.prototype.forEach.call(media.querySelectorAll('[data-thumb]'), function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
  }
  document.addEventListener('scroll', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('car-track')) syncCarousel(e.target);
  }, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target; if (!t.classList || !t.classList.contains('car-track')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(t.closest('.car'), slideIndex(t) - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(t.closest('.car'), slideIndex(t) + 1); }
  });
  document.addEventListener('click', function (e) {
    var dot = e.target.closest('[data-dot]');
    if (dot) { goTo(dot.closest('.car'), Number(dot.getAttribute('data-dot'))); e.stopPropagation(); return; }
    var b = e.target.closest('[data-car-prev],[data-car-next]');
    if (b) { var car = b.closest('.car'); goTo(car, slideIndex(trackOf(car)) + (b.hasAttribute('data-car-next') ? 1 : -1)); e.stopPropagation(); return; }
    var th = e.target.closest('[data-thumb]');
    if (th) { var c = th.closest('.pdp-media').querySelector('.car'); if (c) goTo(c, Number(th.getAttribute('data-thumb'))); }
  });

  $('pause').addEventListener('click', function () { paused = !paused; syncPause(); });
  window.addEventListener('hashchange', function () { render(); });

  var noticeItems = (SITE.notices || []).map(function (n) { return '<span>' + esc(n) + '</span>'; }).join('');
  $('notice').innerHTML = noticeItems ? '<div class="notice-run"><div class="notice-track">' + noticeItems + '</div><div class="notice-track dup" aria-hidden="true">' + noticeItems + '</div></div>' : '';
  $('story-text').innerHTML = String(SITE.story || '').split(/\n\s*\n/).map(function (t) { return '<p>' + esc(t.trim()) + '</p>'; }).join('');
  $('foot-contact').innerHTML = 'Orders &amp; enquiries: <a href="' + esc(wa('Hi! I have a question about your products.')) + '" target="_blank" rel="noopener">' + esc(SITE.contact || '') + '</a>';
  $('foot-note').textContent = SITE.contactNote || '';
  $('wa').href = wa('Hi! I have a question about your products.');
  main.innerHTML = '<p class="empty">Loading the shop…</p>';
  var lastSig = '';
  function sig(d) { return JSON.stringify([d.products, d.testimonials]); }
  // Pick up changes made in the admin without a manual refresh
  function refresh() {
    Store.load(true).then(function (d) {
      if (d.offline || sig(d) === lastSig) return;
      lastSig = sig(d); DATA = d;
      build(); renderTestimonials(); syncPause(); render(true);
    });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
  setInterval(function () { if (!document.hidden) refresh(); }, 30000);

  Store.load().then(function (d) {
    DATA = d; lastSig = sig(d);
    build();
    renderTestimonials();
    syncPause();
    render();
  });
})();
