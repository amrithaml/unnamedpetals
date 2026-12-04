// Product share pages for link previews (WhatsApp, iMessage, etc.).
//   /p/<id>        -> HTML with Open Graph tags, then sends the visitor to the shop page
//   /p/<id>/image  -> the product's first photo (decoded if it is embedded in products.js)
// Content comes from the online store (falling back to products.js), so edits show up in previews.
const { getContent } = require('./_content');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '₹' + Number(n).toLocaleString('en-IN');

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const origin = proto + '://' + host;
  const q = new URL(req.url, origin).searchParams;
  const id = String(q.get('id') || '');

  let content;
  try { content = await getContent(); } catch (e) { res.statusCode = 500; return res.end('Could not load products'); }
  const p = content.products.find((x) => String(x.id) === id);
  if (!p) { res.statusCode = 302; res.setHeader('Location', '/'); return res.end(); }

  const first = Array.isArray(p.images) && p.images.length ? String(p.images[0]) : '';

  if (q.get('img')) {
    const m = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(first);
    if (m) {
      res.setHeader('Content-Type', m[1]);
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
      return res.end(Buffer.from(m[2], 'base64'));
    }
    res.statusCode = 302; res.setHeader('Location', /^https?:\/\//.test(first) ? first : '/' + first.replace(/^\.?\//, ''));
    return res.end();
  }

  const disc = Math.min(95, Math.max(0, Number(p.discount) || 0));
  const now = Math.round(p.price * (1 - disc / 100));
  const brand = (content.site.name || 'Unnamed Petals') + (content.site.byline ? ' ' + content.site.byline : '');
  const title = p.name + ' · ' + (content.site.name || 'Unnamed Petals');
  const desc = money(now) + (disc ? ' (' + disc + '% off, was ' + money(p.price) + ')' : '') + (p.desc ? ' — ' + p.desc : '');
  let image = origin + '/assets/share.png';
  if (/^data:image\//.test(first)) image = origin + '/p/' + encodeURIComponent(id) + '/image';
  else if (/^https?:\/\//.test(first)) image = first;
  else if (/^(\.\/|\/)?assets\//.test(first)) image = origin + '/' + first.replace(/^\.?\//, '');
  const url = origin + '/p/' + encodeURIComponent(id);
  const dest = '/#/p/' + encodeURIComponent(id);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + '</title>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="description" content="' + esc(desc) + '">' +
    '<meta property="og:type" content="product"><meta property="og:site_name" content="' + esc(brand) + '">' +
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(desc) + '">' +
    '<meta property="og:url" content="' + esc(url) + '"><meta property="og:image" content="' + esc(image) + '">' +
    '<meta name="twitter:card" content="summary_large_image">' +
    '<meta http-equiv="refresh" content="0;url=' + esc(dest) + '">' +
    '<script>location.replace(' + JSON.stringify(dest).replace(/</g, '\\u003c') + ')</script></head>' +
    '<body><p><a href="' + esc(dest) + '">' + esc(p.name) + ' — view in the shop</a></p></body></html>');
};
