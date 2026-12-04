// GET  /api/content -> { saved, products, testimonials }   (public: what the shop shows)
// POST /api/content -> saves new content                    (needs the admin passcode)
const { getContent, saveContent, checkPasscode } = require('./_content');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'GET') {
    try {
      const c = await getContent();
      res.setHeader('Cache-Control', 'no-store, max-age=0');
      return res.end(JSON.stringify({ saved: c.saved, products: c.products, testimonials: c.testimonials }));
    } catch (e) { res.statusCode = 500; return res.end(JSON.stringify({ error: 'Could not load content' })); }
  }
  if (req.method === 'POST') {
    if (!checkPasscode(req.headers['x-admin-passcode'])) { res.statusCode = 401; return res.end(JSON.stringify({ error: 'Wrong passcode' })); }
    try {
      let body = req.body;
      if (typeof body === 'string') body = JSON.parse(body);
      const saved = await saveContent(body);
      res.setHeader('Cache-Control', 'no-store');
      return res.end(JSON.stringify({ ok: true, products: saved.products, testimonials: saved.testimonials }));
    } catch (e) { res.statusCode = 400; return res.end(JSON.stringify({ error: e.message || 'Could not save' })); }
  }
  res.statusCode = 405; res.setHeader('Allow', 'GET, POST'); res.end(JSON.stringify({ error: 'Method not allowed' }));
};
