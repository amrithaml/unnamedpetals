// Shared by the shop and the admin: loads the live content from the server.
// If the server can't be reached, the starter content in products.js is shown instead.
(function () {
  'use strict';

  // Newest first. Products added in the admin have ids like p<timestamp>, so they sort by when
  // they were added; the starter products (s1, s2...) follow in their listed order.
  function stamp(p) { var m = /^p(\d{10,})$/.exec(String(p && p.id)); return m ? Number(m[1]) : 0; }
  function newestFirst(list) {
    return list.map(function (p, i) { return { p: p, i: i, t: stamp(p) }; })
      .sort(function (a, b) { return (b.t - a.t) || (a.i - b.i); })
      .map(function (x) { return x.p; });
  }

  function fallback() {
    return { saved: false, offline: true, products: newestFirst((window.PRODUCTS || []).slice()), testimonials: (window.TESTIMONIALS || []).slice() };
  }

  var cached;
  function load(force) {
    if (cached && !force) return cached;
    cached = new Promise(function (resolve) {
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); resolve(fallback()); }, 6000);
      fetch('/api/content', { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); })
        .then(function (d) {
          clearTimeout(timer);
          if (!d || !Array.isArray(d.products)) return resolve(fallback());
          resolve({ saved: !!d.saved, offline: false, products: newestFirst(d.products), testimonials: Array.isArray(d.testimonials) ? d.testimonials : [] });
        })
        .catch(function () { clearTimeout(timer); resolve(fallback()); });
    });
    return cached;
  }

  window.Store = { load: load, newestFirst: newestFirst };
})();
