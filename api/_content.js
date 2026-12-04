// Shared helpers for the API routes. Files starting with "_" are not exposed as routes.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { put, list, del } = require('@vercel/blob');

const CONTENT_PREFIX = 'content/';
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

// Starter content from products.js (site details, and products shown until the first save)
function loadStatic() {
  const file = [path.join(process.cwd(), 'products.js'), path.join(__dirname, '..', 'products.js')].find((f) => fs.existsSync(f));
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { timeout: 1000 });
  return { site: sandbox.window.SITE || {}, products: sandbox.window.PRODUCTS || [], testimonials: sandbox.window.TESTIMONIALS || [] };
}

// Each save is written to a new file (content/data-<time>.json); the newest one is the live content.
async function contentBlobs() {
  const { blobs } = await list({ prefix: CONTENT_PREFIX, limit: 50 });
  return blobs.slice().sort((x, y) => new Date(y.uploadedAt || 0) - new Date(x.uploadedAt || 0) || String(y.pathname).localeCompare(String(x.pathname)));
}
// Saved content from Blob, or null if nothing has been saved yet
async function loadSaved() {
  const [newest] = await contentBlobs();
  if (!newest) return null;
  const r = await fetch(newest.url, { cache: 'no-store' });
  if (!r.ok) throw new Error('content fetch ' + r.status);
  return r.json();
}

async function getContent() {
  const st = loadStatic();
  let saved = null;
  try { saved = await loadSaved(); } catch (e) { /* fall back to starter content */ }
  return {
    site: st.site,
    saved: !!saved,
    products: saved && Array.isArray(saved.products) ? saved.products : st.products,
    testimonials: saved && Array.isArray(saved.testimonials) ? saved.testimonials : st.testimonials
  };
}

function checkPasscode(given) {
  const real = process.env.ADMIN_PASSCODE || '';
  if (!real || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

const str = (v, max) => String(v == null ? '' : v).slice(0, max);
function mediaUrl(u) {
  u = String(u || '');
  return BLOB_HOST.test(u) || /^https:\/\//i.test(u) || /^assets\/[\w.\-\/]+$/.test(u) ? u.slice(0, 1000) : '';
}

// Whitelist and clamp whatever the admin sends before it is stored
function sanitize(body) {
  if (!body || !Array.isArray(body.products) || !Array.isArray(body.testimonials)) throw new Error('Bad content');
  if (body.products.length > 500 || body.testimonials.length > 200) throw new Error('Too many items');
  const products = body.products.map((p) => {
    const price = Math.round(Number(p && p.price));
    if (!p || !(price > 0) || !String(p.name || '').trim()) throw new Error('Each product needs a name and a price');
    const out = {
      id: str(p.id, 64).replace(/[^\w\-]/g, ''), category: str(p.category, 60).trim().toLowerCase() || 'gift',
      name: str(p.name, 200).trim(), price, discount: Math.min(95, Math.max(0, Math.round(Number(p.discount) || 0))),
      desc: str(p.desc, 2000).trim(), images: (Array.isArray(p.images) ? p.images : []).map(mediaUrl).filter(Boolean).slice(0, 5)
    };
    if (!out.id) throw new Error('Product is missing an id');
    const v = mediaUrl(p.video); if (v) { out.video = v; out.videoName = str(p.videoName, 200); }
    return out;
  });
  const testimonials = body.testimonials.map((t) => ({ type: t && t.type === 'video' ? 'video' : 'image', src: mediaUrl(t && t.src) })).filter((t) => t.src);
  return { products, testimonials };
}

async function saveContent(body) {
  const next = sanitize(body);
  let prev = null; try { prev = await loadSaved(); } catch (e) {}
  const old = await contentBlobs().catch(() => []);
  await put(CONTENT_PREFIX + 'data-' + Date.now() + '.json', JSON.stringify(next), { access: 'public', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 });
  if (old.length) { try { await del(old.map((b) => b.url)); } catch (e) {} }
  // Remove photos and videos that are no longer used anywhere
  if (prev) {
    const urls = (c) => [].concat(...(c.products || []).map((p) => [].concat(p.images || [], p.video || [])), (c.testimonials || []).map((t) => t.src));
    const keep = new Set(urls(next));
    const gone = urls(prev).filter((u) => BLOB_HOST.test(u) && !keep.has(u));
    if (gone.length) { try { await del(gone); } catch (e) {} }
  }
  return next;
}

module.exports = { getContent, saveContent, checkPasscode, loadStatic, sanitize };
