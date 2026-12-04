// POST /api/auth  { passcode } -> 200 if it matches the ADMIN_PASSCODE server setting
const { checkPasscode } = require('./_content');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end('{}'); }
  let body = req.body; try { if (typeof body === 'string') body = JSON.parse(body); } catch (e) { body = {}; }
  if (checkPasscode(body && body.passcode)) return res.end('{"ok":true}');
  await new Promise((r) => setTimeout(r, 600));   // slow down guessing
  res.statusCode = 401; res.end('{"error":"Wrong passcode"}');
};
