(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var SESSION = 'petals-admin-pass';
  var CLIENT_URL = 'https://esm.sh/@vercel/blob@2.9.0/client';

  var pass = '';
  var products = [], tms = [], isStarter = false;
  var editingId = null, previewId = null, previewImg = 0;
  var draft = blank();
  var busy = 0;           // uploads in progress

  function blank() { return { images: [], video: '', videoName: '' }; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function label(c) { var t = String(c || 'gift').trim(); return t.charAt(0).toUpperCase() + t.slice(1); }
  function money(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function clampDisc(v) { return Math.min(95, Math.max(0, Math.round(Number(v) || 0))); }
  function nowPrice(p) { return Math.round(p.price * (1 - clampDisc(p.discount) / 100)); }
  function say(el, msg) { el.textContent = msg || ''; el.hidden = !msg; }
  function safe(u) { return /^(https:\/\/|assets\/)/i.test(String(u || '')) ? u : ''; }
  function byId(id) { return products.filter(function (p) { return p.id === id; })[0]; }

  /* ---------------- server calls ---------------- */
  function login(p) {
    return fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: p }) })
      .then(function (r) { return r.ok; }).catch(function () { return null; });   // null = couldn't reach the server
  }

  var statusTimer;
  function flash(msg, isError) {
    var el = $('status'); el.textContent = msg; el.hidden = !msg; el.className = isError ? 'error' : 'note';
    clearTimeout(statusTimer);
    if (msg && !isError) statusTimer = setTimeout(function () { el.hidden = true; }, 4000);
  }

  // Saves the current products and customer media. Resolves true/false.
  function saveAll() {
    flash('Saving…');
    return fetch('/api/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-passcode': pass },
      body: JSON.stringify({ products: products, testimonials: tms })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.error || 'Could not save (' + r.status + ')');
        isStarter = false; $('starter-note').hidden = true;
        flash('Saved. It now shows on every device.');
        return true;
      });
    }).catch(function (e) { flash("Couldn't save: " + e.message, true); return false; });
  }

  var clientLib;
  function uploadFile(file, folder) {
    clientLib = clientLib || import(CLIENT_URL);
    var name = folder + '/' + String(file.name || 'file').replace(/[^\w.\-]/g, '_').slice(-80);
    return clientLib.then(function (m) {
      return m.upload(name, file, { access: 'public', handleUploadUrl: '/api/upload', clientPayload: pass, contentType: file.type || undefined });
    }).then(function (b) { return b.url; });
  }

  // Resize to max 1200px JPEG before uploading, so phone photos stay small
  function resizeImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var sc = Math.min(1, 1200 / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(new File([b], String(file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })) : rej(new Error('resize')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('That file is not a readable image.')); };
      img.src = url;
    });
  }
  function uploadPhoto(file) { return resizeImage(file).then(function (f) { return uploadFile(f, 'photos'); }); }

  /* ---------------- sign-in ---------------- */
  function showLogin() { $('console').hidden = true; $('login').hidden = false; $('pw').focus(); }
  function showConsole() { $('login').hidden = true; $('console').hidden = false; init(); }

  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var p = $('pw').value, btn = e.target.querySelector('button');
    btn.disabled = true;
    login(p).then(function (ok) {
      btn.disabled = false;
      if (ok) {
        pass = p; try { sessionStorage.setItem(SESSION, p); } catch (err) {}
        $('pw').value = ''; say($('pw-error'), ''); showConsole();
      } else {
        say($('pw-error'), ok === null ? "Couldn't reach the server. Check your connection and try again." : "That passcode isn't right.");
      }
    });
  });
  $('signout').addEventListener('click', function () {
    try { sessionStorage.removeItem(SESSION); } catch (err) {}
    pass = ''; showLogin();
  });

  /* ---------------- start ---------------- */
  function init() {
    Store.load(true).then(function (d) {
      products = d.products.map(function (p) { return Object.assign({}, p); });
      tms = d.testimonials.slice();
      isStarter = !d.saved;
      $('starter-note').hidden = !isStarter;
      if (d.offline) flash("Couldn't load your saved products from the server, so the starter examples are showing. Don't save until this is fixed.", true);
      resetForm(); renderAll(); checkLegacy();
    });
  }

  /* ---------------- product form ---------------- */
  function priceAfter() {
    var pr = Math.round(Number($('f-price').value));
    $('after').textContent = pr > 0 ? money(Math.round(pr * (1 - clampDisc($('f-disc').value) / 100))) : '—';
  }
  ['f-price', 'f-disc'].forEach(function (id) { $(id).addEventListener('input', priceAfter); });

  function renderDraft() {
    $('img-count').textContent = draft.images.length;
    $('f-imgs').innerHTML = draft.images.map(function (src, i) {
      return '<div class="chip"><img src="' + esc(safe(src)) + '" alt=""><button type="button" data-rm-img="' + i + '" aria-label="Remove photo">&times;</button></div>';
    }).join('');
    $('f-video-row').hidden = !draft.video;
    $('f-video-name').textContent = draft.videoName || 'Video';
    $('form-title').textContent = editingId ? 'Edit product' : 'Add a product';
    $('save').textContent = busy ? 'Uploading…' : (editingId ? 'Save changes' : 'Add product');
    $('save').disabled = busy > 0;
    $('cancel').hidden = !editingId;
  }

  function resetForm() {
    editingId = null; draft = blank();
    ['f-name', 'f-price', 'f-disc', 'f-desc'].forEach(function (id) { $(id).value = ''; });
    $('f-cat').value = 'bouquet'; $('f-img').value = ''; $('f-video').value = '';
    say($('notice'), ''); priceAfter(); renderDraft();
  }

  function fillForm(p) {
    editingId = p.id;
    $('f-name').value = p.name; $('f-cat').value = p.category; $('f-price').value = p.price;
    $('f-disc').value = p.discount ? p.discount : ''; $('f-desc').value = p.desc || '';
    draft = { images: (p.images || []).slice(), video: p.video || '', videoName: p.videoName || '' };
    say($('notice'), ''); priceAfter(); renderDraft();
    $('f-name').focus();
    try { $('form').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  $('f-imgs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm-img]'); if (!b) return;
    draft.images.splice(Number(b.getAttribute('data-rm-img')), 1); renderDraft();
  });

  $('f-img').addEventListener('change', function (e) {
    var el = e.target, files = Array.prototype.slice.call(el.files || []);
    var take = files.slice(0, Math.max(0, 5 - draft.images.length));
    if (!take.length) { say($('notice'), files.length ? 'Up to 5 photos per product.' : ''); return; }
    busy++; renderDraft(); say($('notice'), 'Uploading photos…');
    var failed = '';
    take.reduce(function (chain, f) {
      return chain.then(function () { return uploadPhoto(f).then(function (u) { draft.images.push(u); }).catch(function (err) { failed = err.message || 'A photo could not be uploaded.'; }); });
    }, Promise.resolve()).then(function () {
      busy--; el.value = '';
      say($('notice'), failed ? "Couldn't upload a photo: " + failed : (files.length > take.length ? 'Up to 5 photos per product.' : ''));
      renderDraft();
    });
  });

  $('f-video').addEventListener('change', function (e) {
    var el = e.target, f = el.files && el.files[0]; if (!f) return;
    busy++; renderDraft(); say($('notice'), 'Uploading video… this can take a minute.');
    uploadFile(f, 'videos').then(function (u) { draft.video = u; draft.videoName = f.name; say($('notice'), ''); })
      .catch(function (err) { say($('notice'), "Couldn't upload the video: " + (err.message || 'try a smaller file.')); })
      .then(function () { busy--; el.value = ''; renderDraft(); });
  });
  $('f-video-rm').addEventListener('click', function () { draft.video = ''; draft.videoName = ''; renderDraft(); });

  $('cancel').addEventListener('click', resetForm);

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var name = $('f-name').value.trim(), price = Math.round(Number($('f-price').value));
    if (!name || !(price > 0)) { say($('notice'), 'Add a name and a price above zero.'); return; }
    var old = editingId ? byId(editingId) : null;
    var item = {
      id: editingId || ('p' + Date.now()),
      category: String($('f-cat').value || '').trim().toLowerCase() || 'gift',
      name: name, price: price, discount: clampDisc($('f-disc').value), desc: $('f-desc').value.trim(),
      images: draft.images.slice(0, 5)
    };
    if (draft.video) { item.video = draft.video; item.videoName = draft.videoName; }
    var before = products;
    products = old ? products.map(function (p) { return p.id === old.id ? item : p; }) : [item].concat(products);   // new products go first
    $('save').disabled = true;
    saveAll().then(function (ok) {
      if (!ok) { products = before; renderDraft(); say($('notice'), 'Your product was not saved. Try again.'); return; }
      resetForm(); renderAll();
    });
  });

  /* ---------------- list + preview ---------------- */
  function renderList() {
    $('count').textContent = products.length === 1 ? '1 product' : products.length + ' products';
    $('rows').innerHTML = products.length ? products.map(function (p) {
      var imgs = Array.isArray(p.images) ? p.images : [];
      var meta = label(p.category) + ' · ' + money(p.price) + (p.discount > 0 ? ' · ' + p.discount + '% off → ' + money(nowPrice(p)) : '');
      return '<div class="item"><div class="item-main">' + (imgs[0] ? '<img src="' + esc(safe(imgs[0])) + '" alt="">' : '') +
        '<div style="min-width:0"><div class="item-name"><button type="button" data-preview="' + esc(p.id) + '">' + esc(p.name) + '</button></div>' +
        '<div class="item-meta">' + esc(meta) + '</div></div></div>' +
        '<div class="row" style="gap:8px"><button type="button" class="btn outline small" data-edit="' + esc(p.id) + '">Edit</button>' +
        '<button type="button" class="btn danger small" data-del="' + esc(p.id) + '">Delete</button></div></div>';
    }).join('') : '<p class="empty">No products yet. Add your first one on the left.</p>';
  }

  function renderPreview() {
    var p = byId(previewId), box = $('preview'); box.hidden = !p; if (!p) return;
    var imgs = (Array.isArray(p.images) ? p.images : []).map(safe).filter(Boolean);
    var sel = Math.min(previewImg, Math.max(0, imgs.length - 1)), v = safe(p.video), d = clampDisc(p.discount);
    box.innerHTML = '<div class="preview-head"><div class="eyebrow">Preview</div><div class="row" style="gap:8px">' +
      '<button type="button" class="btn solid small" data-edit="' + esc(p.id) + '">Edit</button>' +
      '<button type="button" class="btn outline small" data-close-preview>Close</button></div></div>' +
      '<div class="preview-body"><div class="pv-media"><div class="pv-main">' +
      (imgs.length ? '<img src="' + esc(imgs[sel]) + '" alt="' + esc(p.name) + '">' : '<span>No photos yet</span>') + '</div>' +
      (imgs.length > 1 ? '<div class="pv-thumbs">' + imgs.map(function (s, i) {
        return '<button type="button" data-pv-img="' + i + '" aria-label="Show photo ' + (i + 1) + '" aria-pressed="' + (i === sel) + '"><img src="' + esc(s) + '" alt=""></button>';
      }).join('') + '</div>' : '') +
      (v ? '<video src="' + esc(v) + '" controls playsinline preload="metadata"></video>' : '') + '</div>' +
      '<div class="pv-info"><div class="cat">' + esc(label(p.category)) + '</div><h3 class="serif">' + esc(p.name) + '</h3>' +
      '<div class="pv-price"><span class="serif now">' + money(nowPrice(p)) + '</span>' +
      (d ? '<span class="serif was">' + money(p.price) + '</span><span class="save">' + d + '% OFF</span>' : '') + '</div>' +
      '<p>' + esc(p.desc) + '</p></div></div>';
  }

  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-edit]'))) { var p = byId(t.getAttribute('data-edit')); if (p) fillForm(p); return; }
    if ((t = e.target.closest('[data-preview]'))) { previewId = t.getAttribute('data-preview'); previewImg = 0; renderPreview(); return; }
    if (e.target.closest('[data-close-preview]')) { previewId = null; renderPreview(); return; }
    if ((t = e.target.closest('[data-pv-img]'))) { previewImg = Number(t.getAttribute('data-pv-img')); renderPreview(); return; }
    if ((t = e.target.closest('[data-del]'))) {
      var q = byId(t.getAttribute('data-del'));
      if (!q || !window.confirm('Delete "' + q.name + '"? This can\'t be undone.')) return;
      var before = products;
      products = products.filter(function (x) { return x.id !== q.id; });
      saveAll().then(function (ok) {
        if (!ok) { products = before; renderAll(); return; }
        if (editingId === q.id) resetForm();
        if (previewId === q.id) previewId = null;
        renderAll();
      });
      renderAll(); return;
    }
    if ((t = e.target.closest('[data-tm-rm]'))) {
      var i = Number(t.getAttribute('data-tm-rm')); if (!tms[i]) return;
      var prevTms = tms; tms = tms.filter(function (x, j) { return j !== i; }); renderTms();
      saveAll().then(function (ok) { if (!ok) { tms = prevTms; renderTms(); } });
    }
  });

  /* ---------------- customer photos and videos ---------------- */
  function renderTms() {
    $('tm-count').textContent = tms.length === 1 ? '1 item on the shop page' : tms.length + ' items on the shop page';
    $('tms').innerHTML = tms.map(function (m, i) {
      var src = safe(m.src);
      return '<div class="tm">' + (m.type === 'video'
        ? '<video src="' + esc(src) + '" muted playsinline preload="metadata"></video>'
        : '<img src="' + esc(src) + '" alt="">') +
        '<button type="button" data-tm-rm="' + i + '" aria-label="Remove">&times;</button></div>';
    }).join('');
  }

  function addTms(el, files, type) {
    files = Array.prototype.slice.call(files || []); if (!files.length) return;
    say($('tm-notice'), 'Uploading…'); var failed = '', added = [];
    files.reduce(function (chain, f) {
      return chain.then(function () {
        return (type === 'video' ? uploadFile(f, 'videos') : uploadPhoto(f))
          .then(function (u) { added.push({ type: type, src: u }); })
          .catch(function (err) { failed = err.message || 'try a smaller file.'; });
      });
    }, Promise.resolve()).then(function () {
      el.value = '';
      if (!added.length) { say($('tm-notice'), failed ? "Couldn't upload: " + failed : ''); return; }
      var prev = tms; tms = tms.concat(added); renderTms();
      return saveAll().then(function (ok) {
        if (!ok) { tms = prev; renderTms(); }
        say($('tm-notice'), failed ? "One file couldn't be uploaded: " + failed : '');
      });
    });
  }
  $('t-img').addEventListener('change', function (e) { addTms(e.target, e.target.files, 'image'); });
  $('t-video').addEventListener('change', function (e) { addTms(e.target, e.target.files, 'video'); });

  /* ---------------- import from the old browser-only version ---------------- */
  var LEGACY_P = 'tiny-treasures-products-v1', LEGACY_T = 'tiny-treasures-testimonials-v1';
  function legacy() {
    function rd(k) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
    var have = {}; products.forEach(function (p) { have[p.id] = 1; });
    return { products: rd(LEGACY_P).filter(function (p) { return p && p.id && !have[p.id] && !/^s\d+$/.test(p.id); }), tms: rd(LEGACY_T) };
  }
  function checkLegacy() {
    var l = legacy(), n = l.products.length + l.tms.length;
    $('import-box').hidden = !n;
    if (n) {
      $('import-text').textContent = 'Found ' + (l.products.length ? l.products.length + ' product' + (l.products.length === 1 ? '' : 's') : '') +
        (l.products.length && l.tms.length ? ' and ' : '') + (l.tms.length ? l.tms.length + ' customer item' + (l.tms.length === 1 ? '' : 's') : '') +
        ' saved only in this browser from before the online setup. Import them so they show on every device?';
    }
  }
  function dataUrlToFile(u, name) {
    return fetch(u).then(function (r) { return r.blob(); }).then(function (b) { return new File([b], name, { type: b.type || 'image/jpeg' }); });
  }
  function legacyVideo(id) {
    return new Promise(function (res) {
      try {
        var r = indexedDB.open('petals-media', 1);
        r.onerror = function () { res(null); };
        r.onsuccess = function () {
          try { var q = r.result.transaction('videos', 'readonly').objectStore('videos').get(id); q.onsuccess = function () { res(q.result || null); }; q.onerror = function () { res(null); }; }
          catch (e) { res(null); }
        };
      } catch (e) { res(null); }
    });
  }
  $('import-skip').addEventListener('click', function () { $('import-box').hidden = true; });
  $('import-go').addEventListener('click', function () {
    var l = legacy(), st = $('import-status'), btn = $('import-go'), skippedVideos = 0;
    btn.disabled = true; say(st, 'Importing… please keep this page open.');
    var addedP = [], addedT = [];
    var chain = Promise.resolve();
    l.products.forEach(function (p) {
      chain = chain.then(function () {
        var item = { id: p.id, category: p.category, name: p.name, price: p.price, discount: p.discount, desc: p.desc, images: [] };
        var imgs = (p.images || []).filter(function (u) { return /^data:image\//.test(u); }).slice(0, 5);
        return imgs.reduce(function (c, u, i) {
          return c.then(function () { return dataUrlToFile(u, 'photo' + i + '.jpg').then(function (f) { return uploadFile(f, 'photos'); }).then(function (url) { item.images.push(url); }); });
        }, Promise.resolve()).then(function () {
          if (!p.videoId) return;
          return legacyVideo(p.videoId).then(function (b) {
            if (!b) { skippedVideos++; return; }
            return uploadFile(new File([b], p.videoName || 'video.mp4', { type: b.type || 'video/mp4' }), 'videos').then(function (url) { item.video = url; item.videoName = p.videoName || ''; });
          });
        }).then(function () { addedP.push(item); });
      });
    });
    l.tms.forEach(function (t) {
      chain = chain.then(function () {
        if (t.type === 'video') {
          return legacyVideo(t.vid).then(function (b) {
            if (!b) { skippedVideos++; return; }
            return uploadFile(new File([b], t.name || 'video.mp4', { type: b.type || 'video/mp4' }), 'videos').then(function (url) { addedT.push({ type: 'video', src: url }); });
          });
        }
        if (/^data:image\//.test(t.src || '')) return dataUrlToFile(t.src, 'customer.jpg').then(function (f) { return uploadFile(f, 'photos'); }).then(function (url) { addedT.push({ type: 'image', src: url }); });
      });
    });
    chain.then(function () {
      var prevP = products, prevT = tms;
      products = Store.newestFirst(addedP.concat(products)); tms = tms.concat(addedT);
      return saveAll().then(function (ok) {
        if (!ok) { products = prevP; tms = prevT; throw new Error('save'); }
        try { localStorage.removeItem(LEGACY_P); localStorage.removeItem(LEGACY_T); } catch (e) {}
        $('import-box').hidden = true; renderAll();
        flash('Imported ' + addedP.length + ' product' + (addedP.length === 1 ? '' : 's') + (skippedVideos ? '. ' + skippedVideos + ' video' + (skippedVideos === 1 ? '' : 's') + ' could not be read and was skipped.' : '. They now show on every device.'));
      });
    }).catch(function (err) {
      btn.disabled = false; say(st, "The import didn't finish" + (err && err.message && err.message !== 'save' ? ': ' + err.message : '') + '. Nothing was lost; try again.');
    });
  });

  function renderAll() { renderList(); renderPreview(); renderTms(); renderDraft(); }

  /* ---------------- boot ---------------- */
  var remembered = ''; try { remembered = sessionStorage.getItem(SESSION) || ''; } catch (e) {}
  if (remembered) {
    login(remembered).then(function (ok) { if (ok) { pass = remembered; showConsole(); } else { showLogin(); } });
  } else { showLogin(); }
  resetForm();
})();
